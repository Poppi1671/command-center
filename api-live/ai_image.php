<?php
// Urban Canvas Print Studio: AI art generator (desk password required).
// The OpenAI key is stored in the private data folder (outside the website) or in services-config.php as TTS_OPENAI_KEY.
// The key is never sent back to the browser.
require __DIR__ . '/svc_lib.php';
tt_require_admin();
@set_time_limit(200);

const AI_MODELS = ['gpt-image-1.5', 'gpt-image-1', 'gpt-image-1-mini'];   // tried in order when a model name is not available
const AI_PRICE = ['low' => 0.02, 'medium' => 0.05, 'high' => 0.17];       // rough $ per image, for the cost tracker only

function ai_settings() { $s = tt_read('ai_settings.json'); return is_array($s) ? $s : []; }
function ai_key() { $k = (string)tt_c('TT_OPENAI_KEY', ''); if ($k !== '') return $k; $s = ai_settings(); return (string)($s['key'] ?? ''); }
function ai_model() { $s = ai_settings(); $m = preg_replace('~[^A-Za-z0-9._-]~', '', (string)($s['model'] ?? '')); return $m ?: AI_MODELS[0]; }
function ai_month() { return date('Y-m'); }
function ai_usage() { $u = tt_read('ai_usage.json'); $m = ai_month(); return ['images' => (int)($u[$m]['images'] ?? 0), 'cost' => round((float)($u[$m]['cost'] ?? 0), 2), 'hour' => $u['hour'] ?? []]; }
function ai_count($n, $q) {
  tt_update('ai_usage.json', function ($d) use ($n, $q) {
    $m = ai_month(); $d[$m]['images'] = (int)($d[$m]['images'] ?? 0) + $n; $d[$m]['cost'] = (float)($d[$m]['cost'] ?? 0) + $n * (AI_PRICE[$q] ?? 0.05);
    $h = array_values(array_filter($d['hour'] ?? [], function ($t) { return $t > time() - 3600; })); for ($i = 0; $i < $n; $i++) $h[] = time(); $d['hour'] = $h;
    return ['data' => $d];
  });
}
function ai_call($path, $fields, $multipart = false) {
  $ch = curl_init(rtrim((string)tt_c('TT_OPENAI_API', 'https://api.openai.com'), '/') . '/v1/' . $path);
  $h = ['Authorization: Bearer ' . ai_key()];
  if (!$multipart) { $h[] = 'Content-Type: application/json'; $fields = json_encode($fields); }
  curl_setopt_array($ch, [CURLOPT_POST => true, CURLOPT_POSTFIELDS => $fields, CURLOPT_HTTPHEADER => $h, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 180, CURLOPT_CONNECTTIMEOUT => 15]);
  $body = curl_exec($ch); $code = curl_getinfo($ch, CURLINFO_HTTP_CODE); $err = curl_error($ch); curl_close($ch);
  if ($body === false) return [0, ['error' => ['message' => 'Could not reach OpenAI: ' . $err]]];
  $j = json_decode($body, true); return [$code, is_array($j) ? $j : ['error' => ['message' => 'Unexpected reply from OpenAI (' . $code . ').']]];
}
function ai_err($j) { return (string)($j['error']['message'] ?? 'OpenAI error'); }

$a = (string)($_GET['a'] ?? '');
if ($a === 'status') {
  $k = ai_key(); $u = ai_usage();
  tt_json(['configured' => $k !== '', 'key_end' => $k ? substr($k, -4) : '', 'model' => ai_model(), 'month' => ['images' => $u['images'], 'cost' => $u['cost']], 'from_config' => (string)tt_c('TT_OPENAI_KEY', '') !== '']);
}
if ($_SERVER['REQUEST_METHOD'] !== 'POST') tt_json(['error' => 'method'], 405);
$b = tt_body();

if ($a === 'settings') {
  tt_update('ai_settings.json', function ($d) use ($b) {
    if (isset($b['key'])) { $k = trim((string)$b['key']); if ($k === '') unset($d['key']); elseif (preg_match('~^sk-[A-Za-z0-9_\-]{20,}$~', $k)) $d['key'] = $k; }
    if (isset($b['text_model'])) { $t = preg_replace('~[^A-Za-z0-9._-]~', '', (string)$b['text_model']); if ($t) $d['text_model'] = $t; else unset($d['text_model']); }
    if (isset($b['model'])) { $m = preg_replace('~[^A-Za-z0-9._-]~', '', (string)$b['model']); if ($m) $d['model'] = $m; else unset($d['model']); }
    return ['data' => $d];
  });
  @chmod(tt_path('ai_settings.json'), 0600);
  $k = ai_key(); tt_json(['ok' => true, 'configured' => $k !== '', 'key_end' => $k ? substr($k, -4) : '', 'model' => ai_model()]);
}

if ($a === 'prompt') {
  // turn a rough idea into polished image prompts with a text model (cheap: well under 1 cent per request)
  if (ai_key() === '') tt_json(['error' => 'Add your OpenAI API key in AI art › Settings first.'], 400);
  $idea = mb_substr(trim((string)($b['idea'] ?? '')), 0, 2000); if ($idea === '') tt_json(['error' => 'Type an idea first.'], 400);
  $use = mb_substr(trim((string)($b['use'] ?? 't-shirt graphic')), 0, 80); $n = max(1, min(5, (int)($b['n'] ?? 3)));
  $sys = 'You write image-generation prompts for a custom apparel business (DTF t-shirts, hoodies, mugs) and its marketing. Return ONLY JSON: {"prompts":[{"title":"2-4 words","prompt":"...","negative":"comma list"}]}. Each prompt: 60-120 words, vivid and specific: subject, pose/action, style, composition, lighting, color palette, details. For t-shirt graphics: one centered isolated graphic on a plain background, bold clean shapes, high contrast, no text or letters, no mockup. For photos/marketing: describe camera, lens, lighting and setting. Never use brand names, logos, celebrities or copyrighted characters. Make each prompt a clearly different creative direction.';
  $user = "Use: $use\nIdea: $idea\nNumber of prompts: $n";
  $models = array_values(array_unique(array_filter([preg_replace('~[^A-Za-z0-9._-]~', '', (string)(ai_settings()['text_model'] ?? '')), 'gpt-4.1-mini', 'gpt-4o-mini'])));
  $last = 'OpenAI error';
  foreach ($models as $m) {
    [$code, $j] = ai_call('chat/completions', ['model' => $m, 'messages' => [['role' => 'system', 'content' => $sys], ['role' => 'user', 'content' => $user]], 'response_format' => ['type' => 'json_object'], 'temperature' => 0.9]);
    if ($code === 200) {
      $txt = (string)($j['choices'][0]['message']['content'] ?? ''); $d = json_decode($txt, true);
      $out = []; foreach (($d['prompts'] ?? []) as $p) { if (!empty($p['prompt'])) $out[] = ['title' => mb_substr((string)($p['title'] ?? 'Idea'), 0, 40), 'prompt' => mb_substr((string)$p['prompt'], 0, 1500), 'negative' => mb_substr((string)($p['negative'] ?? ''), 0, 300)]; }
      if ($out) tt_json(['prompts' => $out, 'model' => $m]);
      $last = 'The AI reply could not be read. Try again.'; continue;
    }
    $last = ai_err($j);
    if ($code === 401) tt_json(['error' => 'OpenAI rejected the API key. Check it in AI art › Settings.'], 400);
    if (!preg_match('~model|not found|does not exist|access~i', $last)) break;
  }
  tt_json(['error' => $last], 502);
}

if ($a === 'ipcheck') {
  // trademark / copyright risk check for a design's words (and optionally a small preview picture). Advice, not legal advice.
  if (ai_key() === '') tt_json(['error' => 'Add your OpenAI API key in AI art › Settings first.'], 400);
  $words = mb_substr(trim((string)($b['words'] ?? '')), 0, 1500);
  $img = (string)($b['image'] ?? ''); if (!preg_match('~^data:image/(jpeg|png);base64,~', $img) || strlen($img) > 1500000) $img = '';
  if ($words === '' && $img === '') tt_json(['error' => 'Nothing to check.'], 400);
  $sys = 'You check custom apparel designs (t-shirts, hoodies) for intellectual property risk before a small print shop prints or sells them. Look for registered trademarks and brand names, famous slogans owned by companies, sports leagues/teams/colleges, cartoon or movie characters and franchises, celebrities and public figures (right of publicity), song lyrics or book quotes under copyright, and logos or characters in the picture. Ordinary words, Bible verses, public-domain quotes, generic phrases and the shop\'s own brand are low risk. Return ONLY JSON: {"risk":"low|medium|high","items":[{"what":"the word, phrase or picture element","owner":"who likely owns it or why it is risky","level":"medium|high"}],"advice":"one or two plain sentences: what to change to make it safe"}. Be practical; do not flag common words just because some company uses them.';
  $content = [['type' => 'text', 'text' => "Design words:\n" . ($words !== '' ? $words : '(none)')]];
  if ($img !== '') $content[] = ['type' => 'image_url', 'image_url' => ['url' => $img, 'detail' => 'low']];
  $models = array_values(array_unique(array_filter([preg_replace('~[^A-Za-z0-9._-]~', '', (string)(ai_settings()['text_model'] ?? '')), 'gpt-4.1-mini', 'gpt-4o-mini'])));
  $last = 'OpenAI error';
  foreach ($models as $m) {
    [$code, $j] = ai_call('chat/completions', ['model' => $m, 'messages' => [['role' => 'system', 'content' => $sys], ['role' => 'user', 'content' => $content]], 'response_format' => ['type' => 'json_object'], 'temperature' => 0.1]);
    if ($code === 200) {
      $d = json_decode((string)($j['choices'][0]['message']['content'] ?? ''), true);
      if (is_array($d) && isset($d['risk'])) {
        $items = []; foreach (array_slice((array)($d['items'] ?? []), 0, 12) as $it) $items[] = ['what' => mb_substr((string)($it['what'] ?? ''), 0, 80), 'owner' => mb_substr((string)($it['owner'] ?? ''), 0, 160), 'level' => ($it['level'] ?? '') === 'high' ? 'high' : 'medium'];
        tt_json(['risk' => in_array($d['risk'], ['low', 'medium', 'high'], true) ? $d['risk'] : 'medium', 'items' => $items, 'advice' => mb_substr((string)($d['advice'] ?? ''), 0, 400), 'model' => $m]);
      }
      $last = 'The AI reply could not be read. Try again.'; continue;
    }
    $last = ai_err($j);
    if ($code === 401) tt_json(['error' => 'OpenAI rejected the API key. Check it in AI art › Settings.'], 400);
    if (!preg_match('~model|not found|does not exist|access~i', $last)) break;
  }
  tt_json(['error' => $last], 502);
}

if ($a === 'gen' || $a === 'edit') {
  if (ai_key() === '') tt_json(['error' => 'Add your OpenAI API key in AI art › Settings first.'], 400);
  $u = ai_usage(); if (count($u['hour']) >= 60) tt_json(['error' => 'Limit reached: 60 images per hour. Try again shortly.'], 429);
  if (is_file(__DIR__ . '/costs.php')) { require_once __DIR__ . '/costs.php'; if (function_exists('tt_cost_guard')) tt_cost_guard('images'); }   // 12/07/2026: monthly cap from Running Costs
  $prompt = mb_substr(trim((string)($b['prompt'] ?? '')), 0, 3000); if ($prompt === '') tt_json(['error' => 'Describe the art first.'], 400);
  $n = max(1, min(4, (int)($b['n'] ?? 1)));
  $size = in_array($b['size'] ?? '', ['1024x1024', '1024x1536', '1536x1024'], true) ? $b['size'] : '1024x1024';
  $q = in_array($b['quality'] ?? '', ['low', 'medium', 'high'], true) ? $b['quality'] : 'medium';
  $transparent = !empty($b['transparent']);
  $models = array_values(array_unique(array_merge([ai_model()], AI_MODELS)));
  $img = null;
  if ($a === 'edit') {
    $raw = (string)($b['image'] ?? ''); if (preg_match('~^data:image/\w+;base64,~', $raw)) $raw = substr($raw, strpos($raw, ',') + 1);
    $img = base64_decode($raw, true); if (!$img || strlen($img) > 20 * 1024 * 1024) tt_json(['error' => 'The photo could not be read (PNG or JPG under 20 MB).'], 400);
    $tmp = tempnam(sys_get_temp_dir(), 'ttai'); file_put_contents($tmp, $img);
  }
  $last = 'OpenAI error'; $used = '';
  foreach ($models as $m) {
    foreach ($transparent ? [true, false] : [false] as $tr) {
      if ($a === 'gen') {
        $f = ['model' => $m, 'prompt' => $prompt, 'n' => $n, 'size' => $size, 'quality' => $q, 'output_format' => 'png'];
        if ($tr) $f['background'] = 'transparent';
        [$code, $j] = ai_call('images/generations', $f);
      } else {
        $f = ['model' => $m, 'prompt' => $prompt, 'n' => (string)$n, 'size' => $size, 'quality' => $q, 'image[]' => new CURLFile($tmp, 'image/png', 'photo.png')];
        if ($tr) $f['background'] = 'transparent';
        [$code, $j] = ai_call('images/edits', $f, true);
      }
      if ($code === 200 && !empty($j['data'])) {
        $out = []; foreach ($j['data'] as $d) if (!empty($d['b64_json'])) $out[] = 'data:image/png;base64,' . $d['b64_json'];
        if (isset($tmp)) @unlink($tmp);
        if (!$out) tt_json(['error' => 'OpenAI returned no image. Try again.'], 502);
        ai_count(count($out), $q); $used = $m; if (function_exists('tt_cost_log')) tt_cost_log('images', strpos((string)$m, 'mini') !== false ? 'gpt-image-1-mini' : 'gpt-image-1-' . $q, count($out), 'images');
        tt_json(['images' => $out, 'model' => $used, 'transparent' => $tr]);
      }
      $last = ai_err($j);
      if ($code === 401) { if (isset($tmp)) @unlink($tmp); tt_json(['error' => 'OpenAI rejected the API key. Check it in AI art › Settings.'], 400); }
      if ($code === 429) { if (isset($tmp)) @unlink($tmp); tt_json(['error' => 'OpenAI says slow down or add credit to your OpenAI account: ' . $last], 429); }
      if ($code === 400 && preg_match('~safety|moderation|policy~i', $last)) { if (isset($tmp)) @unlink($tmp); tt_json(['error' => 'OpenAI blocked this prompt: ' . $last], 400); }
      if (!$tr || !preg_match('~background|transparen~i', $last)) break;   // only retry without transparency when that was the problem
    }
    if (!preg_match('~model|not found|does not exist|access~i', $last)) break;   // only try the next model when the model was the problem
  }
  if (isset($tmp)) @unlink($tmp);
  tt_json(['error' => $last], 502);
}
tt_json(['error' => 'unknown action'], 400);
