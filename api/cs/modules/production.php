<?php
/* Phase 5 + Phase 3 board (12/08/2026).
   - Cinematic Website: per campaign, hero experiences built from REAL uploaded films and poster frames (desktop + phone),
     a readiness check (sizes, poster, alt text, call to action), and copy-paste embed code that autoplays muted on desktop,
     uses the phone film on phones and shows the still poster to anyone who turns motion off (prefers-reduced-motion).
     "Make website kit" writes 4 drafts: landing page copy, desktop and phone hero film prompts and the poster frame prompt.
   - Hollywood production board: scenes and shots per campaign, a shot list, and one video prompt per shot with its
     continuity references linked (so the Phase 4 continuity check gates approval). The Scene Director RULES from the four
     Hollywood bibles are not here: they will be added only after those documents are read. Nothing is invented. */
declare(strict_types=1);

const CS_SHOT_SIZES = ['EWS', 'WS', 'MWS', 'MS', 'MCU', 'CU', 'ECU', 'OTS', 'POV', 'INSERT'];
const CS_SHOT_SIZE_LABEL = ['EWS' => 'Extreme wide', 'WS' => 'Wide', 'MWS' => 'Medium wide', 'MS' => 'Medium', 'MCU' => 'Medium close-up', 'CU' => 'Close-up',
  'ECU' => 'Extreme close-up', 'OTS' => 'Over the shoulder', 'POV' => 'Point of view', 'INSERT' => 'Insert (detail)'];
const CS_WEB_DESKTOP_MB = 8;
const CS_WEB_PHONE_MB = 4;

function cs_plural(int $n, string $w): string { return $n . ' ' . $w . ($n === 1 ? '' : 's'); }
function cs_file_in_ws($id, array $ws, string $kind, string $label): ?int {
  if ($id === null || $id === '' || $id === 0 || $id === '0') return null;
  $fid = cs_int($id, 'file');
  $f = cs_row('SELECT mime FROM cs_files WHERE id = ? AND workspace_id = ? AND deleted_at IS NULL', [$fid, $ws['id']]);
  if (!$f) cs_fail(400, $label . ' is not in this workspace\'s Private files.');
  $ok = $kind === 'video' ? in_array($f['mime'], ['video/mp4', 'video/webm'], true) : strpos((string)$f['mime'], 'image/') === 0;
  if (!$ok) cs_fail(400, $label . ($kind === 'video' ? ' must be an MP4 or WebM film.' : ' must be a photo (PNG, JPG, WebP or GIF).'));
  return $fid;
}
function cs_url_in($v, string $label, bool $allowPath): string {
  $s = cs_str($v ?? '', 500);
  if ($s === '') return '';
  if (preg_match('#^https://[^\s<>"\']+$#i', $s) || ($allowPath && preg_match('#^/[^\s<>"\']*$#', $s))) return $s;
  cs_fail(400, $label . ' must start with https://' . ($allowPath ? ' or /' : '') . '.');
  return '';
}
function cs_file_meta($id): ?array {
  if ($id === null) return null;
  $f = cs_row('SELECT id, name, mime, size FROM cs_files WHERE id = ? AND deleted_at IS NULL', [$id]);
  return $f ? ['id' => (int)$f['id'], 'name' => $f['name'], 'mime' => $f['mime'], 'size' => (int)$f['size']] : null;
}
function cs_hero_load(array $u, $id, string $min = 'viewer'): array {
  $h = cs_row("SELECT * FROM cs_web_heroes WHERE id = ? AND status = 'active'", [cs_int($id, 'hero')]);
  if (!$h) cs_fail(404, 'Hero not found.');
  $h['_ws'] = cs_ws_require($u, (int)$h['workspace_id'], $min);
  return $h;
}
/* Readiness: fail = cannot ship, warn = can ship but should fix. */
function cs_hero_checks(array $h): array {
  $d = cs_file_meta($h['desktop_video_id']); $m = cs_file_meta($h['mobile_video_id']); $p = cs_file_meta($h['poster_id']); $mp = cs_file_meta($h['mobile_poster_id']);
  $mb = function ($f) { return $f['size'] < 1048576 ? max(1, (int)round($f['size'] / 1024)) . ' KB' : round($f['size'] / 1048576, 1) . ' MB'; };
  $c = [];
  $c[] = !$d ? ['fail', 'Desktop film: upload an MP4 or WebM (16:9) and pick it.'] : ($d['size'] > CS_WEB_DESKTOP_MB * 1048576 ? ['warn', 'Desktop film is ' . $mb($d) . '. Aim for under ' . CS_WEB_DESKTOP_MB . ' MB so the page loads fast.'] : ['ok', 'Desktop film ' . $mb($d) . '.']);
  $c[] = !$p ? ['fail', 'Poster frame: pick a still photo. It shows while the film loads and for visitors who turn motion off.'] : ['ok', 'Poster frame set.'];
  $c[] = $m ? ($m['size'] > CS_WEB_PHONE_MB * 1048576 ? ['warn', 'Phone film is ' . $mb($m) . '. Aim for under ' . CS_WEB_PHONE_MB . ' MB.'] : ['ok', 'Phone film (9:16) ' . $mb($m) . '.'])
    : ['warn', 'No phone film. Phones will get the desktop film, which is wider and heavier.'];
  $c[] = $mp || !$m ? ['ok', $mp ? 'Phone poster set.' : 'Phones use the main poster.'] : ['warn', 'Add a phone poster (9:16) to match the phone film.'];
  $hl = trim((string)$h['headline']);
  $c[] = $hl === '' ? ['fail', 'Headline is empty.'] : (mb_strlen($hl) > 70 ? ['warn', 'Headline is ' . mb_strlen($hl) . ' characters. Under 70 reads at a glance.'] : ['ok', 'Headline ' . mb_strlen($hl) . ' characters.']);
  $c[] = trim((string)$h['cta_label']) === '' || trim((string)$h['cta_url']) === '' ? ['fail', 'Button: add the button words and where it goes.'] : ['ok', 'Button: ' . $h['cta_label'] . ' → ' . $h['cta_url']];
  $c[] = trim((string)$h['alt_text']) === '' ? ['fail', 'Describe the film in one sentence for people using screen readers.'] : ['ok', 'Film description set.'];
  $c[] = ['ok', 'Motion off: the code shows the still poster instead of the film (built in).'];
  return $c;
}
function cs_hero_public(array $h): array {
  $checks = cs_hero_checks($h);
  $ready = !array_filter($checks, function ($x) { return $x[0] === 'fail'; });
  return ['id' => (int)$h['id'], 'campaign_id' => (int)$h['campaign_id'], 'name' => $h['name'], 'page_url' => $h['page_url'], 'headline' => $h['headline'], 'subline' => (string)$h['subline'],
    'cta_label' => $h['cta_label'], 'cta_url' => $h['cta_url'], 'alt_text' => (string)$h['alt_text'],
    'desktop_video' => cs_file_meta($h['desktop_video_id']), 'mobile_video' => cs_file_meta($h['mobile_video_id']), 'poster' => cs_file_meta($h['poster_id']), 'mobile_poster' => cs_file_meta($h['mobile_poster_id']),
    'checks' => array_map(function ($x) { return ['level' => $x[0], 'text' => $x[1]]; }, $checks), 'ready' => $ready, 'updated_at' => (int)$h['updated_at']];
}
function cs_media_name(array $h, string $slot, ?array $f): string {
  if (!$f) return '';
  $ext = strtolower(pathinfo((string)$f['name'], PATHINFO_EXTENSION));
  if (!preg_match('/^[a-z0-9]{2,5}$/', $ext)) $ext = $f['mime'] === 'video/webm' ? 'webm' : (strpos($f['mime'], 'video/') === 0 ? 'mp4' : 'jpg');
  return 'hero-' . (int)$h['id'] . '-' . $slot . '.' . $ext;
}

/* ---------- Website heroes ---------- */
cs_route('web.list', 'GET', function () {
  $u = cs_require_user();
  $c = cs_campaign_load($u, $_GET['campaign'] ?? null);
  $files = cs_all('SELECT id, name, mime, size FROM cs_files WHERE workspace_id = ? AND deleted_at IS NULL AND (mime LIKE ? OR mime LIKE ?) ORDER BY id DESC', [$c['workspace_id'], 'video/%', 'image/%']);
  return ['heroes' => array_map('cs_hero_public', cs_all("SELECT * FROM cs_web_heroes WHERE campaign_id = ? AND status = 'active' ORDER BY id", [$c['id']])),
    'files' => array_map(function ($f) { return ['id' => (int)$f['id'], 'name' => $f['name'], 'mime' => $f['mime'], 'size' => (int)$f['size']]; }, $files)];
});

cs_route('web.save', 'POST', function () {
  $u = cs_require_user(); $b = cs_body(); $now = time();
  if (!empty($b['id'])) { $h = cs_hero_load($u, $b['id'], 'staff'); $ws = $h['_ws']; $cid = (int)$h['campaign_id']; }
  else { $c = cs_campaign_load($u, $b['campaign'] ?? null, 'staff'); $ws = $c['_ws']; $h = null; $cid = (int)$c['id']; }
  $f = [cs_str($b['name'] ?? '', 120, true, 'Name'), cs_url_in($b['page_url'] ?? '', 'Page address', false), cs_str($b['headline'] ?? '', 160), cs_str($b['subline'] ?? '', 400),
    cs_str($b['cta_label'] ?? '', 40), cs_url_in($b['cta_url'] ?? '', 'Button link', true), cs_str($b['alt_text'] ?? '', 400),
    cs_file_in_ws($b['desktop_video_id'] ?? null, $ws, 'video', 'Desktop film'), cs_file_in_ws($b['mobile_video_id'] ?? null, $ws, 'video', 'Phone film'),
    cs_file_in_ws($b['poster_id'] ?? null, $ws, 'image', 'Poster frame'), cs_file_in_ws($b['mobile_poster_id'] ?? null, $ws, 'image', 'Phone poster')];
  if ($h) {
    cs_q('UPDATE cs_web_heroes SET name = ?, page_url = ?, headline = ?, subline = ?, cta_label = ?, cta_url = ?, alt_text = ?, desktop_video_id = ?, mobile_video_id = ?, poster_id = ?, mobile_poster_id = ?, updated_at = ? WHERE id = ?', array_merge($f, [$now, $h['id']]));
    $id = (int)$h['id']; $act = 'web.update';
  } else {
    $id = cs_insert('INSERT INTO cs_web_heroes (name, page_url, headline, subline, cta_label, cta_url, alt_text, desktop_video_id, mobile_video_id, poster_id, mobile_poster_id, workspace_id, campaign_id, status, created_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      array_merge($f, [$ws['id'], $cid, 'active', $u['id'] ?? null, $now, $now]));
    $act = 'web.create';
  }
  cs_audit($u, (int)$ws['id'], $act, 'hero:' . $id, ['name' => $f[0]]);
  return ['id' => $id, 'hero' => cs_hero_public(cs_row('SELECT * FROM cs_web_heroes WHERE id = ?', [$id]))];
});

cs_route('web.archive', 'POST', function () {
  $u = cs_require_user();
  $h = cs_hero_load($u, cs_body()['id'] ?? null, 'manager');
  cs_q("UPDATE cs_web_heroes SET status = 'archived', updated_at = ? WHERE id = ?", [time(), $h['id']]);   // archived, never deleted
  cs_audit($u, (int)$h['workspace_id'], 'web.archive', 'hero:' . $h['id'], ['name' => $h['name']]);
  return [];
});

cs_route('web.embed', 'GET', function () {
  $u = cs_require_user();
  $h = cs_hero_load($u, $_GET['id'] ?? null);
  $pub = cs_hero_public($h);
  if (!$pub['ready']) cs_fail(409, 'Fix the red items on the readiness check first.');
  $e = function ($s) { return htmlspecialchars((string)$s, ENT_QUOTES | ENT_HTML5, 'UTF-8'); };
  $brand = json_decode((string)($h['_ws']['brand_json'] ?? '{}'), true) ?: [];
  $gold = preg_match('/^#[0-9a-fA-F]{6}$/', (string)($brand['accent'] ?? '')) ? $brand['accent'] : '#C9A24E';
  $dir = '/media/';
  $n = ['d' => cs_media_name($h, 'desktop', $pub['desktop_video']), 'm' => cs_media_name($h, 'phone', $pub['mobile_video']), 'p' => cs_media_name($h, 'poster', $pub['poster']), 'mp' => cs_media_name($h, 'phone-poster', $pub['mobile_poster'])];
  $cls = 'cs-hero-' . (int)$h['id'];
  $type = function ($f) { return $f['mime'] === 'video/webm' ? 'video/webm' : 'video/mp4'; };
  $src = [];
  if ($pub['mobile_video']) $src[] = '    <source media="(max-width: 767px)" src="' . $dir . $n['m'] . '" type="' . $type($pub['mobile_video']) . '">';
  $src[] = '    <source src="' . $dir . $n['d'] . '" type="' . $type($pub['desktop_video']) . '">';
  $picture = ['  <picture class="' . $cls . '__still">'];
  if ($pub['mobile_poster']) $picture[] = '    <source media="(max-width: 767px)" srcset="' . $dir . $n['mp'] . '">';
  $picture[] = '    <img src="' . $dir . $n['p'] . '" alt="' . $e($h['alt_text']) . '" width="1920" height="1080" fetchpriority="high">';
  $picture[] = '  </picture>';
  $html = implode("\n", array_merge([
    '<section class="' . $cls . '" aria-label="' . $e($h['headline']) . '">'],
    $picture,
    ['  <video class="' . $cls . '__film" autoplay muted loop playsinline preload="metadata" poster="' . $dir . $n['p'] . '" aria-hidden="true">'],
    $src,
    ['  </video>',
    '  <div class="' . $cls . '__copy">',
    '    <h1>' . $e($h['headline']) . '</h1>',
    trim((string)$h['subline']) !== '' ? '    <p>' . $e($h['subline']) . '</p>' : null,
    '    <a class="' . $cls . '__btn" href="' . $e($h['cta_url']) . '">' . $e($h['cta_label']) . '</a>',
    '  </div>',
    '</section>']));
  $html = implode("\n", array_filter(explode("\n", $html), function ($l) { return $l !== ''; }));
  $css = implode("\n", [
    '.' . $cls . '{position:relative;min-height:88vh;display:grid;align-items:end;overflow:hidden;background:#0D1F2D;color:#F9F5EF}',
    '.' . $cls . '__still img,.' . $cls . '__film{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}',
    '.' . $cls . '__film{z-index:1}',
    '.' . $cls . '::after{content:"";position:absolute;inset:0;z-index:2;background:linear-gradient(180deg,rgba(8,20,30,0) 35%,rgba(8,20,30,.82))}',
    '.' . $cls . '__copy{position:relative;z-index:3;padding:clamp(24px,6vw,80px);max-width:880px}',
    '.' . $cls . '__copy h1{font-size:clamp(34px,6vw,72px);line-height:1.05;margin:0 0 12px}',
    '.' . $cls . '__copy p{font-size:clamp(17px,2vw,22px);margin:0 0 22px;opacity:.92}',
    '.' . $cls . '__btn{display:inline-block;padding:14px 26px;border-radius:10px;background:' . $gold . ';color:#1b1405;font-weight:700;text-decoration:none;min-height:44px}',
    '.' . $cls . '__btn:focus-visible{outline:3px solid #fff;outline-offset:3px}',
    '@media (prefers-reduced-motion: reduce){.' . $cls . '__film{display:none}}',
  ]);
  $files = [];
  foreach ([['desktop_video', 'd', 'Desktop film'], ['mobile_video', 'm', 'Phone film'], ['poster', 'p', 'Poster frame'], ['mobile_poster', 'mp', 'Phone poster']] as $x)
    if ($pub[$x[0]]) $files[] = ['label' => $x[2], 'file_id' => $pub[$x[0]]['id'], 'your_file' => $pub[$x[0]]['name'], 'upload_as' => $dir . $n[$x[1]]];
  cs_audit($u, (int)$h['workspace_id'], 'web.embed', 'hero:' . $h['id']);
  return ['html' => $html, 'css' => $css, 'files' => $files, 'note' => 'Download each file below, rename it as shown, and upload it to your site\'s /media/ folder. Then paste the CSS and HTML into the page.'];
});

cs_route('web.make', 'POST', function () {
  $u = cs_require_user(); $b = cs_body();
  $c = cs_campaign_load($u, $b['campaign'] ?? null, 'staff'); $ws = $c['_ws'];
  $ids = cs_ref_ids($ws, $b['refs'] ?? []);
  $refs = $ids ? cs_all('SELECT * FROM cs_refs WHERE id IN (' . implode(',', array_fill(0, count($ids), '?')) . ') ORDER BY kind, name', $ids) : [];
  $brand = json_decode((string)($ws['brand_json'] ?? '{}'), true) ?: [];
  $v = function ($x, $ph) { $x = trim((string)$x); return $x === '' ? '[' . $ph . ']' : $x; };
  $offer = $v($c['offer'], 'offer: who, pain, promise, price, guarantee'); $aud = $v($c['audience'], 'audience'); $goal = $v($c['goal'], 'goal');
  $tag = trim((string)(preg_split('/\r?\n/', trim((string)($brand['taglines'] ?? '')))[0] ?? '')); $voice = trim((string)($brand['voice'] ?? ''));
  $keep = array_map(function ($r) { return '- ' . CS_REF_LABEL[$r['kind']] . ' · ' . $r['name'] . ': ' . trim(preg_replace('/\s+/u', ' ', (string)$r['locked']) ?? ''); }, $refs);
  $avoid = array_filter(array_map(function ($r) { return trim(preg_replace('/\s+/u', ' ', (string)$r['avoid']) ?? ''); }, $refs));
  $neg = 'NEGATIVE: ' . implode('; ', array_merge($avoid, [CS_DEFAULT_NEG, 'no text burned into the film (the headline is live text on the page)']));
  $keepBlock = $keep ? "\nKEEP EXACTLY (continuity):\n" . implode("\n", $keep) . "\n" : '';
  $film = function (string $aspect, string $where) use ($ws, $c, $keepBlock, $neg) {
    return implode("\n", ['VIDEO PROMPT · website hero film · ' . $where . ' · ' . $ws['name'] . ' · ' . $c['name'], '',
      'PURPOSE: silent background loop behind the page headline. Muted, no dialogue.',
      'LENGTH: 8 to 12 seconds. The last frame must match the first frame so the loop is seamless.',
      'ASPECT: ' . $aspect . ($aspect === '9:16' ? ' (phone). Keep the subject in the middle third; the headline sits at the bottom.' : ' (desktop). Keep the left or bottom third calm for the headline.'),
      'SUBJECT: [who or what, doing what]', 'SETTING: [where]', 'LIGHTING: [light source, time of day]',
      'CAMERA: slow, steady movement only (slow push-in or slow drift). No fast cuts or flashes.',
      'FIRST FRAME: must work as the still poster (see the poster frame piece).', $keepBlock, $neg]);
  };
  $pieces = [
    ['landing_page', 'Website', 'Website kit · Landing page copy', implode("\n", [
      'LANDING PAGE · ' . $ws['name'] . ' · ' . $c['name'], '',
      'HERO (over the film)', 'Headline (under 70 characters): [headline that names the result for ' . $aud . ']',
      'Subline: ' . ($tag !== '' ? $tag : '[one sentence: the promise]'), 'Button: [button words, 2 to 4] → [link]', '',
      'SECTION 2 · The problem', '[the pain ' . $aud . ' feels, in their words]', '',
      'SECTION 3 · The offer', $offer, '',
      'SECTION 4 · Proof', '[real reviews or results only. Leave this out until you have them.]', '',
      'SECTION 5 · Guarantee and the ask', '[guarantee]', 'Button: [same button words as the hero]', '',
      'GOAL: ' . $goal, 'SUCCESS METRIC: ' . $v($c['success_metric'], 'one number'),
      $voice !== '' ? 'VOICE: ' . $voice : 'VOICE: [brand voice]',
      'RULE: only buy buttons are green. Every other button uses the brand gold.'])],
    ['video_prompt', 'Website 16:9', 'Website kit · Desktop hero film (16:9)', $film('16:9', 'desktop')],
    ['video_prompt', 'Website 9:16', 'Website kit · Phone hero film (9:16)', $film('9:16', 'phone')],
    ['image_prompt', 'Website 16:9', 'Website kit · Poster frame (16:9)', implode("\n", ['IMAGE PROMPT · website poster frame · ' . $ws['name'] . ' · ' . $c['name'], '',
      'PURPOSE: the still shown while the film loads and to visitors who turn motion off. It must equal the first frame of the desktop film.',
      'ASPECT: 16:9, at least 1920 × 1080. Save as JPG or WebP under 300 KB.', 'SUBJECT: [same as the film]', 'Leave calm space for the headline.', $keepBlock, $neg])],
  ];
  $now = time(); $made = 0; $skipped = 0;
  foreach ($pieces as $p) {
    if (cs_row('SELECT id FROM cs_assets WHERE campaign_id = ? AND title = ?', [$c['id'], $p[2]])) { $skipped++; continue; }
    $id = cs_insert('INSERT INTO cs_assets (workspace_id, campaign_id, kind, channel, title, body, file_id, status, version, created_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, NULL, ?, 1, ?, ?, ?)',
      [$c['workspace_id'], $c['id'], $p[0], $p[1], $p[2], $p[3], 'draft', $u['id'] ?? null, $now, $now]);
    cs_insert('INSERT INTO cs_asset_versions (asset_id, version, title, body, file_id, saved_by, saved_at) VALUES (?, 1, ?, ?, NULL, ?, ?)', [$id, $p[2], $p[3], $u['id'] ?? null, $now]);
    if ($p[0] !== 'landing_page' && $ids) cs_link_refs($id, $ids);
    $made++;
  }
  cs_audit($u, (int)$c['workspace_id'], 'web.make', 'campaign:' . $c['id'], ['made' => $made, 'skipped' => $skipped]);
  return ['made' => $made, 'skipped' => $skipped];
});

/* ---------- Hollywood production board ---------- */
function cs_scene_load(array $u, $id, string $min): array {
  $s = cs_row("SELECT * FROM cs_scenes WHERE id = ? AND status = 'active'", [cs_int($id, 'scene')]);
  if (!$s) cs_fail(404, 'Scene not found.');
  $s['_ws'] = cs_ws_require($u, (int)$s['workspace_id'], $min);
  return $s;
}
function cs_shot_load(array $u, $id, string $min): array {
  $s = cs_row("SELECT * FROM cs_shots WHERE id = ? AND status = 'active'", [cs_int($id, 'shot')]);
  if (!$s) cs_fail(404, 'Shot not found.');
  $s['_ws'] = cs_ws_require($u, (int)$s['workspace_id'], $min);
  return $s;
}
function cs_shot_ref_ids(array $s): array { return array_values(array_filter(array_map('intval', explode(',', (string)$s['refs'])))); }
function cs_board(int $cid): array {
  $scenes = cs_all("SELECT * FROM cs_scenes WHERE campaign_id = ? AND status = 'active' ORDER BY num, id", [$cid]);
  $out = []; $shots = 0; $secs = 0;
  foreach ($scenes as $s) {
    $rows = cs_all("SELECT * FROM cs_shots WHERE scene_id = ? AND status = 'active' ORDER BY num, id", [$s['id']]);
    $sh = [];
    foreach ($rows as $r) {
      $a = $r['asset_id'] === null ? null : cs_row('SELECT id, status, version FROM cs_assets WHERE id = ?', [$r['asset_id']]);
      $sh[] = ['id' => (int)$r['id'], 'num' => (int)$r['num'], 'size' => $r['size'], 'angle' => $r['angle'], 'movement' => $r['movement'], 'lens' => $r['lens'],
        'duration_s' => (int)$r['duration_s'], 'description' => (string)$r['description'], 'refs' => cs_shot_ref_ids($r),
        'asset' => $a ? ['id' => (int)$a['id'], 'status' => $a['status'], 'version' => (int)$a['version']] : null];
      $shots++; $secs += (int)$r['duration_s'];
    }
    $out[] = ['id' => (int)$s['id'], 'num' => (int)$s['num'], 'title' => $s['title'], 'location' => $s['location'], 'time_of_day' => $s['time_of_day'],
      'action' => (string)$s['action'], 'dialogue' => (string)$s['dialogue'], 'shots' => $sh, 'runtime_s' => array_sum(array_column($sh, 'duration_s'))];
  }
  return ['scenes' => $out, 'totals' => ['scenes' => count($out), 'shots' => $shots, 'runtime_s' => $secs]];
}

cs_route('hw.board', 'GET', function () {
  $u = cs_require_user();
  $c = cs_campaign_load($u, $_GET['campaign'] ?? null);
  return cs_board((int)$c['id']) + ['sizes' => CS_SHOT_SIZE_LABEL, 'rules_loaded' => false,
    'rules_note' => 'Scene Director rules from your four Hollywood bibles are not loaded yet. This board stores your scenes and shots exactly as you write them.'];
});

cs_route('hw.scene.save', 'POST', function () {
  $u = cs_require_user(); $b = cs_body(); $now = time();
  if (!empty($b['id'])) { $s = cs_scene_load($u, $b['id'], 'staff'); $ws = $s['_ws']; $cid = (int)$s['campaign_id']; }
  else { $c = cs_campaign_load($u, $b['campaign'] ?? null, 'staff'); $ws = $c['_ws']; $s = null; $cid = (int)$c['id']; }
  $num = isset($b['num']) && $b['num'] !== '' && $b['num'] !== null ? cs_int($b['num'], 'scene number') : ($s ? (int)$s['num'] : (int)(cs_row("SELECT COALESCE(MAX(num),0) n FROM cs_scenes WHERE campaign_id = ? AND status = 'active'", [$cid])['n']) + 1);
  if ($num < 1 || $num > 999) cs_fail(400, 'Scene number must be 1 to 999.');
  $f = [$num, cs_str($b['title'] ?? '', 120, true, 'Scene title'), cs_str($b['location'] ?? '', 120), cs_str($b['time_of_day'] ?? '', 40), cs_str($b['action'] ?? '', 4000), cs_str($b['dialogue'] ?? '', 4000)];
  if ($s) { cs_q('UPDATE cs_scenes SET num = ?, title = ?, location = ?, time_of_day = ?, action = ?, dialogue = ?, updated_at = ? WHERE id = ?', array_merge($f, [$now, $s['id']])); $id = (int)$s['id']; $act = 'hw.scene.update'; }
  else { $id = cs_insert('INSERT INTO cs_scenes (num, title, location, time_of_day, action, dialogue, workspace_id, campaign_id, status, created_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', array_merge($f, [$ws['id'], $cid, 'active', $u['id'] ?? null, $now, $now])); $act = 'hw.scene.create'; }
  cs_audit($u, (int)$ws['id'], $act, 'scene:' . $id, ['num' => $num, 'title' => $f[1]]);
  return ['id' => $id];
});

cs_route('hw.scene.archive', 'POST', function () {
  $u = cs_require_user();
  $s = cs_scene_load($u, cs_body()['id'] ?? null, 'manager'); $now = time();
  cs_q("UPDATE cs_scenes SET status = 'archived', updated_at = ? WHERE id = ?", [$now, $s['id']]);
  cs_q("UPDATE cs_shots SET status = 'archived', updated_at = ? WHERE scene_id = ?", [$now, $s['id']]);   // archived, never deleted
  cs_audit($u, (int)$s['workspace_id'], 'hw.scene.archive', 'scene:' . $s['id'], ['title' => $s['title']]);
  return [];
});

cs_route('hw.shot.save', 'POST', function () {
  $u = cs_require_user(); $b = cs_body(); $now = time();
  if (!empty($b['id'])) { $sh = cs_shot_load($u, $b['id'], 'staff'); $ws = $sh['_ws']; $sid = (int)$sh['scene_id']; }
  else { $sc = cs_scene_load($u, $b['scene'] ?? null, 'staff'); $ws = $sc['_ws']; $sh = null; $sid = (int)$sc['id']; }
  $num = isset($b['num']) && $b['num'] !== '' && $b['num'] !== null ? cs_int($b['num'], 'shot number') : ($sh ? (int)$sh['num'] : (int)(cs_row("SELECT COALESCE(MAX(num),0) n FROM cs_shots WHERE scene_id = ? AND status = 'active'", [$sid])['n']) + 1);
  if ($num < 1 || $num > 999) cs_fail(400, 'Shot number must be 1 to 999.');
  $dur = isset($b['duration_s']) && $b['duration_s'] !== '' ? cs_int($b['duration_s'], 'length') : 3;
  if ($dur < 1 || $dur > 120) cs_fail(400, 'Shot length must be 1 to 120 seconds.');
  $refs = cs_ref_ids($ws, $b['refs'] ?? []);
  $f = [$num, cs_enum($b['size'] ?? 'MS', CS_SHOT_SIZES, 'shot size'), cs_str($b['angle'] ?? '', 80), cs_str($b['movement'] ?? '', 80), cs_str($b['lens'] ?? '', 40), $dur,
    cs_str($b['description'] ?? '', 2000, true, 'What we see'), implode(',', $refs)];
  if ($sh) { cs_q('UPDATE cs_shots SET num = ?, size = ?, angle = ?, movement = ?, lens = ?, duration_s = ?, description = ?, refs = ?, updated_at = ? WHERE id = ?', array_merge($f, [$now, $sh['id']])); $id = (int)$sh['id']; $act = 'hw.shot.update';
    if ($sh['asset_id'] !== null) cs_link_refs((int)$sh['asset_id'], $refs); }   // keep the shot's prompt piece linked to the same references
  else { $id = cs_insert('INSERT INTO cs_shots (num, size, angle, movement, lens, duration_s, description, refs, scene_id, workspace_id, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', array_merge($f, [$sid, $ws['id'], 'active', $now, $now])); $act = 'hw.shot.create'; }
  cs_audit($u, (int)$ws['id'], $act, 'shot:' . $id, ['scene' => $sid, 'num' => $num]);
  return ['id' => $id];
});

cs_route('hw.shot.archive', 'POST', function () {
  $u = cs_require_user();
  $s = cs_shot_load($u, cs_body()['id'] ?? null, 'manager');
  cs_q("UPDATE cs_shots SET status = 'archived', updated_at = ? WHERE id = ?", [time(), $s['id']]);
  cs_audit($u, (int)$s['workspace_id'], 'hw.shot.archive', 'shot:' . $s['id']);
  return [];
});

cs_route('hw.shotlist', 'GET', function () {
  $u = cs_require_user();
  $c = cs_campaign_load($u, $_GET['campaign'] ?? null);
  $bd = cs_board((int)$c['id']);
  $names = [];
  foreach (cs_all('SELECT id, kind, name FROM cs_refs WHERE workspace_id = ?', [$c['workspace_id']]) as $r) $names[(int)$r['id']] = CS_REF_LABEL[$r['kind']] . ' · ' . $r['name'];
  $L = ['SHOT LIST · ' . $c['_ws']['name'] . ' · ' . $c['name'], cs_plural($bd['totals']['scenes'], 'scene') . ' · ' . cs_plural($bd['totals']['shots'], 'shot') . ' · ' . cs_plural($bd['totals']['runtime_s'], 'second'), ''];
  foreach ($bd['scenes'] as $s) {
    $L[] = 'SCENE ' . $s['num'] . ' · ' . $s['title'] . ($s['location'] !== '' ? ' · ' . $s['location'] : '') . ($s['time_of_day'] !== '' ? ' · ' . $s['time_of_day'] : '') . ' (' . $s['runtime_s'] . 's)';
    if ($s['action'] !== '') $L[] = '  Action: ' . preg_replace('/\s+/u', ' ', $s['action']);
    if ($s['dialogue'] !== '') $L[] = '  Dialogue / voice-over: ' . preg_replace('/\s+/u', ' ', $s['dialogue']);
    foreach ($s['shots'] as $x) {
      $L[] = '  ' . $s['num'] . '.' . $x['num'] . '  ' . CS_SHOT_SIZE_LABEL[$x['size']] . ' · ' . $x['duration_s'] . 's' . ($x['angle'] !== '' ? ' · ' . $x['angle'] : '') . ($x['movement'] !== '' ? ' · ' . $x['movement'] : '') . ($x['lens'] !== '' ? ' · ' . $x['lens'] : '');
      $L[] = '       ' . preg_replace('/\s+/u', ' ', $x['description']);
      if ($x['refs']) $L[] = '       Keep: ' . implode(', ', array_filter(array_map(function ($i) use ($names) { return $names[$i] ?? null; }, $x['refs'])));
    }
    $L[] = '';
  }
  return ['text' => implode("\n", $L)] + $bd['totals'];
});

cs_route('hw.prompts', 'POST', function () {
  $u = cs_require_user(); $b = cs_body();
  $c = cs_campaign_load($u, $b['campaign'] ?? null, 'staff'); $ws = $c['_ws'];
  $aspect = cs_enum($b['aspect'] ?? '16:9', CS_ASPECTS, 'aspect ratio');
  $bd = cs_board((int)$c['id']); $now = time(); $made = 0; $kept = 0;
  foreach ($bd['scenes'] as $s) foreach ($s['shots'] as $x) {
    if ($x['asset']) { $kept++; continue; }
    $refs = $x['refs'] ? cs_all("SELECT * FROM cs_refs WHERE status = 'active' AND workspace_id = ? AND id IN (" . implode(',', array_fill(0, count($x['refs']), '?')) . ') ORDER BY kind, name', array_merge([$ws['id']], $x['refs'])) : [];
    $keep = array_map(function ($r) { return '- ' . CS_REF_LABEL[$r['kind']] . ' · ' . $r['name'] . ': ' . trim(preg_replace('/\s+/u', ' ', (string)$r['locked']) ?? ''); }, $refs);
    $avoid = array_filter(array_map(function ($r) { return trim(preg_replace('/\s+/u', ' ', (string)$r['avoid']) ?? ''); }, $refs));
    $t = array_filter(['VIDEO PROMPT · shot ' . $s['num'] . '.' . $x['num'] . ' · ' . $ws['name'] . ' · ' . $c['name'], '',
      'SCENE ' . $s['num'] . ': ' . $s['title'] . ($s['location'] !== '' ? ' · ' . $s['location'] : '') . ($s['time_of_day'] !== '' ? ' · ' . $s['time_of_day'] : ''),
      $s['action'] !== '' ? 'SCENE ACTION: ' . preg_replace('/\s+/u', ' ', $s['action']) : null,
      'SHOT: ' . CS_SHOT_SIZE_LABEL[$x['size']] . ($x['angle'] !== '' ? ', ' . $x['angle'] : '') . ($x['lens'] !== '' ? ', ' . $x['lens'] : ''),
      'MOVEMENT: ' . ($x['movement'] !== '' ? $x['movement'] : 'locked off'),
      'LENGTH: ' . $x['duration_s'] . ' seconds', 'ASPECT: ' . $aspect,
      'WE SEE: ' . preg_replace('/\s+/u', ' ', $x['description']),
      $keep ? "\nKEEP EXACTLY (continuity):\n" . implode("\n", $keep) : null,
      '', 'NEGATIVE: ' . implode('; ', array_merge($avoid, [CS_DEFAULT_NEG]))], function ($l) { return $l !== null; });
    $title = 'Shot ' . $s['num'] . '.' . $x['num'] . ' · ' . mb_substr($s['title'], 0, 100);
    $text = implode("\n", $t);
    $id = cs_insert('INSERT INTO cs_assets (workspace_id, campaign_id, kind, channel, title, body, file_id, status, version, created_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, NULL, ?, 1, ?, ?, ?)',
      [$c['workspace_id'], $c['id'], 'video_prompt', 'Shot ' . $aspect, $title, $text, 'draft', $u['id'] ?? null, $now, $now]);
    cs_insert('INSERT INTO cs_asset_versions (asset_id, version, title, body, file_id, saved_by, saved_at) VALUES (?, 1, ?, ?, NULL, ?, ?)', [$id, $title, $text, $u['id'] ?? null, $now]);
    cs_link_refs($id, array_map(function ($r) { return (int)$r['id']; }, $refs));
    cs_q('UPDATE cs_shots SET asset_id = ?, updated_at = ? WHERE id = ?', [$id, $now, $x['id']]);
    $made++;
  }
  cs_audit($u, (int)$c['workspace_id'], 'hw.prompts', 'campaign:' . $c['id'], ['made' => $made, 'kept' => $kept]);
  return ['made' => $made, 'kept' => $kept];
});
