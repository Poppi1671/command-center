<?php
/* 12/08/2026: "Make image (AI)" on an image prompt piece. This one SPENDS MONEY on the owner's OpenAI account, so:
   - managers and the owner only; the screen shows the estimated price and asks before every call;
   - Studio limit: ai_daily_images per day (default 20) across the whole Studio;
   - the Command Center's Running Costs cap for "Pictures" is checked first, and every image is logged there;
   - the OpenAI key stays on the server (the same key AI art uses); it is never sent to the browser.
   The picture is saved in the workspace's Private files and attached to the piece as a NEW VERSION, so it goes back
   to Draft and needs review (and its continuity check) like any other change. */
declare(strict_types=1);

const CS_AI_QUALITY_USD = ['low' => 0.011, 'medium' => 0.042, 'high' => 0.167];   // estimates, same as Running Costs
const CS_AI_MODELS = ['gpt-image-1.5', 'gpt-image-1', 'gpt-image-1-mini'];
const CS_AI_SIZE = ['1:1' => '1024x1024', '4:5' => '1024x1536', '2:3' => '1024x1536', '9:16' => '1024x1536', '16:9' => '1536x1024'];

/* Where the key, the API address, the cap check and the cost log come from. Tests set 'ai_test' in the config. */
function cs_ai_env(): array {
  $t = cs_config()['ai_test'] ?? null;
  if (is_array($t)) return ['key' => (string)($t['key'] ?? ''), 'base' => (string)($t['base'] ?? ''),
    'cap' => function () use ($t) { return empty($t['capped']) ? [true, ''] : [false, 'The monthly limit for Pictures is used up. Raise it in Running Costs or wait for next month.']; },
    'log' => function ($model, $n) {}];
  $root = dirname(CS_ROOT);
  if (!is_file($root . '/svc_lib.php')) return ['key' => '', 'base' => '', 'cap' => function () { return [true, '']; }, 'log' => function ($m, $n) {}];
  require_once $root . '/svc_lib.php';
  if (is_file($root . '/costs.php')) require_once $root . '/costs.php';
  $key = function_exists('tt_c') ? (string)tt_c('TT_OPENAI_KEY', '') : '';
  if ($key === '' && function_exists('tt_read')) { $s = tt_read('ai_settings.json'); $key = is_array($s) ? (string)($s['key'] ?? '') : ''; }
  return ['key' => $key, 'base' => function_exists('tt_c') ? (string)tt_c('TT_OPENAI_API', 'https://api.openai.com') : 'https://api.openai.com',
    'cap' => function () { return function_exists('tt_cost_ok') ? tt_cost_ok('images') : [true, '']; },
    'log' => function ($model, $n) { if (function_exists('tt_cost_log')) tt_cost_log('images', $model, $n, 'images'); }];
}
function cs_ai_limit(): int { return max(0, (int)(cs_config()['ai_daily_images'] ?? 20)); }
function cs_ai_today(): int { return (int)(cs_row('SELECT COUNT(*) n FROM cs_ai_runs WHERE ok = 1 AND at >= ?', [strtotime('today')])['n'] ?? 0); }
function cs_ai_month_usd(): float {
  $s = 0.0; foreach (cs_all('SELECT usd_est FROM cs_ai_runs WHERE ok = 1 AND at >= ?', [strtotime(date('Y-m-01'))]) as $r) $s += (float)$r['usd_est'];
  return round($s, 3);
}

cs_route('ai.status', 'GET', function () {
  cs_require_user();
  $env = cs_ai_env();
  return ['configured' => $env['key'] !== '', 'today' => cs_ai_today(), 'daily_limit' => cs_ai_limit(), 'month_usd' => cs_ai_month_usd(), 'prices' => CS_AI_QUALITY_USD];
});

cs_route('ai.image', 'POST', function () {
  $u = cs_require_user(); $b = cs_body();
  $a = cs_asset_load($u, $b['id'] ?? null, 'manager');
  if ($a['kind'] !== 'image_prompt') cs_fail(400, 'Only image prompt pieces can make a picture.');
  if (in_array($a['status'], ['approved', 'published'], true)) cs_fail(409, 'This piece is ' . $a['status'] . '. Make a new piece to try another picture.');
  $q = cs_enum($b['quality'] ?? 'medium', array_keys(CS_AI_QUALITY_USD), 'quality');
  $env = cs_ai_env();
  if ($env['key'] === '') cs_fail(400, 'No OpenAI key on the server yet. Add it in the Command Center: AI art › Settings.');
  if (cs_ai_today() >= cs_ai_limit()) cs_fail(429, 'The Studio limit of ' . cs_ai_limit() . ' AI pictures a day is reached. Try again tomorrow.');
  [$okCap, $msg] = ($env['cap'])();
  if (!$okCap) cs_fail(429, $msg);
  $body = (string)$a['body'];
  $prompt = preg_match('/ONE-LINE VERSION:\s*\n(.+)/u', $body, $m) ? trim($m[1]) : trim($body);
  if ($prompt === '') cs_fail(400, 'The piece has no prompt text.');
  $prompt = mb_substr($prompt, 0, 3000);
  $aspect = preg_match('/(1:1|4:5|2:3|9:16|16:9)/', (string)$a['channel'] . ' ' . $body, $mm) ? $mm[1] : '1:1';
  $size = CS_AI_SIZE[$aspect];
  $png = null; $used = ''; $last = 'OpenAI did not answer.';
  foreach (CS_AI_MODELS as $model) {
    $ch = curl_init(rtrim($env['base'], '/') . '/v1/images/generations');
    curl_setopt_array($ch, [CURLOPT_POST => true, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 180, CURLOPT_CONNECTTIMEOUT => 15,
      CURLOPT_HTTPHEADER => ['Authorization: Bearer ' . $env['key'], 'Content-Type: application/json'],
      CURLOPT_POSTFIELDS => json_encode(['model' => $model, 'prompt' => $prompt, 'n' => 1, 'size' => $size, 'quality' => $q, 'output_format' => 'png'])]);
    $raw = curl_exec($ch); $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
    $j = is_string($raw) ? json_decode($raw, true) : null;
    if ($code === 200 && !empty($j['data'][0]['b64_json'])) { $png = base64_decode((string)$j['data'][0]['b64_json'], true); $used = $model; break; }
    $last = (string)($j['error']['message'] ?? ('OpenAI answered ' . $code . '.'));
    if ($code === 401) cs_fail(400, 'OpenAI rejected the key. Check it in the Command Center: AI art › Settings.');
    if (!preg_match('~model|not found|does not exist|access~i', $last)) break;   // only a missing model tries the next one
  }
  if (!$png || substr($png, 0, 8) !== "\x89PNG\r\n\x1a\n") {
    cs_insert('INSERT INTO cs_ai_runs (workspace_id, asset_id, user_id, actor, model, quality, usd_est, file_id, ok, at) VALUES (?, ?, ?, ?, ?, ?, ?, NULL, 0, ?)',
      [$a['workspace_id'], $a['id'], $u['id'] ?? null, (string)($u['display_name'] ?? 'owner'), $used, $q, '0', time()]);
    cs_fail(502, 'No picture came back: ' . mb_substr($last, 0, 200));
  }
  $usd = CS_AI_QUALITY_USD[$q];
  ($env['log'])(strpos($used, 'mini') !== false ? 'gpt-image-1-mini' : 'gpt-image-1-' . $q, 1);
  // save privately in the workspace, then attach as a new version
  $now = time();
  $stored = bin2hex(random_bytes(16)) . '.png';
  $dest = cs_files_dir((int)$a['workspace_id']) . '/' . $stored;
  if (file_put_contents($dest, $png) === false) cs_fail(500, 'Could not save the picture.');
  @chmod($dest, 0640);
  $name = mb_substr(preg_replace('/[^\w .-]+/u', '', (string)$a['title']) ?: 'ai-picture', 0, 80) . ' v' . ((int)$a['version'] + 1) . '.png';
  $fid = cs_insert('INSERT INTO cs_files (workspace_id, name, mime, size, sha256, stored_name, uploaded_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [$a['workspace_id'], $name, 'image/png', strlen($png), hash('sha256', $png), $stored, $u['id'] ?? null, $now]);
  $ver = (int)$a['version'] + 1;
  cs_q('UPDATE cs_assets SET file_id = ?, version = ?, status = ?, updated_at = ? WHERE id = ?', [$fid, $ver, 'draft', $now, $a['id']]);
  cs_insert('INSERT INTO cs_asset_versions (asset_id, version, title, body, file_id, saved_by, saved_at) VALUES (?, ?, ?, ?, ?, ?, ?)', [$a['id'], $ver, $a['title'], $body, $fid, $u['id'] ?? null, $now]);
  cs_insert('INSERT INTO cs_ai_runs (workspace_id, asset_id, user_id, actor, model, quality, usd_est, file_id, ok, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?)',
    [$a['workspace_id'], $a['id'], $u['id'] ?? null, (string)($u['display_name'] ?? 'owner'), $used, $q, (string)$usd, $fid, $now]);
  cs_audit($u, (int)$a['workspace_id'], 'ai.image', 'asset:' . $a['id'], ['model' => $used, 'quality' => $q, 'usd_est' => $usd, 'file' => $fid, 'version' => $ver]);
  return ['file_id' => $fid, 'version' => $ver, 'usd_est' => $usd, 'model' => $used, 'today' => cs_ai_today(), 'daily_limit' => cs_ai_limit()];
});
