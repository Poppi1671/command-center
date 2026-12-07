<?php
/* 3GS Reach web API (11/27/2026).
   Public: ?a=o (open pixel) · ?a=c (click) · ?a=u (unsubscribe) · ?a=stay (win-back keep me) · POST ?a=join (signup form) · POST ?a=sms_in (Twilio replies: STOP/HELP)
   Desk:   ?a=admin · POST ?a=save_flow|reset_flows|save_campaign|del_campaign|send_campaign|test|settings|import|save_contact|del_contact */
declare(strict_types=1);
error_reporting(E_ALL & ~E_DEPRECATED); ini_set('display_errors', '0');
require __DIR__ . '/reach_lib.php';
header('Cache-Control: no-store');
$a = (string)($_GET['a'] ?? '');
$post = ($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST';
function rc_page(string $title, string $msg): void { header('Content-Type: text/html; charset=utf-8'); echo '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>' . sl_h($title) . '</title><body style="margin:0;background:#EEF1F6;font:18px/1.6 system-ui,sans-serif;color:#142A4F"><div style="max-width:520px;margin:40px auto;background:#fff;border-radius:14px;overflow:hidden"><div style="background:#142A4F;color:#fff;padding:18px 24px;font:700 20px Georgia,serif">3GS<span style="display:block;height:3px;width:50px;background:#C9A227;margin-top:8px"></span></div><div style="padding:24px"><h1 style="font:700 26px Georgia,serif;margin:0 0 10px">' . sl_h($title) . '</h1><p>' . $msg . '</p></div></div>'; exit; }

/* ================= PUBLIC ================= */
if ($a === 'o') {
  $m = preg_replace('/[^a-f0-9]/', '', (string)($_GET['m'] ?? ''));
  if ($m !== '' && hash_equals(rc_sig('o|' . $m), (string)($_GET['s'] ?? ''))) rc_tx('opens', function ($d) use ($m) { $d[$m] = $d[$m] ?? time(); return [$d, true]; });
  header('Content-Type: image/gif'); echo base64_decode('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'); exit;
}
if ($a === 'c') {
  $m = preg_replace('/[^a-f0-9]/', '', (string)($_GET['m'] ?? '')); $u = (string)($_GET['u'] ?? '');
  if (!preg_match('~^https?://~i', $u) || !hash_equals(rc_sig($m . '|' . $u), (string)($_GET['s'] ?? ''))) rc_page('Link not found', 'This link is not valid.');
  rc_tx('clicks', function ($d) use ($m) { if (!isset($d[$m])) { $e = ''; $f = rc_dir() . '/messages.jsonl'; if (is_file($f)) foreach (array_reverse(file($f) ?: []) as $l) { if (strpos($l, '"' . $m . '"') !== false) { $e = (string)(json_decode($l, true)['e'] ?? ''); break; } } $d[$m] = ['t' => time(), 'e' => $e]; } return [$d, true]; });
  $e = rc_load('clicks')[$m]['e'] ?? ''; if ($e !== '') rc_tx('contacts', function ($d) use ($e) { if (isset($d[$e])) { $d[$e]['last_click'] = time(); $d[$e]['last_open'] = max($d[$e]['last_open'] ?? 0, time()); } return [$d, true]; });
  header('Location: ' . $u, true, 302); exit;
}
if ($a === 'u' || $a === 'stay') {
  $e = strtolower((string)($_GET['e'] ?? ''));
  if (!sl_email_ok($e) || !hash_equals(rc_sig(($a === 'u' ? 'u|' : 'stay|') . $e), (string)($_GET['s'] ?? ''))) rc_page('Link not valid', 'Please use the link from your email.');
  if ($a === 'u') {
    rc_tx('contacts', function ($d) use ($e) { $d[$e] = ($d[$e] ?? []) + rc_contact_defaults($e); $d[$e]['unsub'] = time(); return [$d, true]; });
    rc_tx('queue', function ($d) use ($e) { foreach ($d as &$q) if ($q['email'] === $e && $q['state'] === 'live' && $q['flow'] !== 'purchase') $q['state'] = 'unsub'; return [$d, true]; });
    rc_page('You are unsubscribed', 'You will not get marketing emails from us again. Order receipts still come if you buy.');
  }
  rc_tx('contacts', function ($d) use ($e) { if (isset($d[$e])) { $d[$e]['last_click'] = time(); $d[$e]['last_open'] = time(); } return [$d, true]; });
  rc_exit_flow($e, 'winback'); rc_page('You are staying. Thank you!', 'Glad to keep you. The next email is a good one.');
}
if ($a === 'join') { header('Access-Control-Allow-Origin: *'); header('Access-Control-Allow-Headers: Content-Type'); if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') exit; }
if ($a === 'join' && $post) {
  $b = $_POST ?: tt_body();
  if (!empty($b['company'])) tt_json(['ok' => true]);
  $okRate = sl_tx('rate', function ($d) { $k = 'join|' . substr(hash('sha256', ($_SERVER['REMOTE_ADDR'] ?? '') . '|j'), 0, 16); $v = $d[$k] ?? ['t' => time(), 'n' => 0]; if ($v['t'] < time() - 3600) $v = ['t' => time(), 'n' => 0]; $v['n']++; $d[$k] = $v; return [$d, $v['n'] <= 10]; });
  if (!$okRate) tt_json(['ok' => false, 'err' => 'Too many tries. Please wait a while.'], 429);
  $e = strtolower(trim((string)($b['email'] ?? ''))); if (!sl_email_ok($e)) tt_json(['ok' => false, 'err' => 'Please enter a valid email.'], 400);
  $list = preg_replace('/[^a-z0-9_-]/', '', strtolower((string)($b['list'] ?? 'main'))) ?: 'main';
  $phone = tt_clean($b['phone'] ?? '', 30); $sms = !empty($b['sms_ok']) && $phone !== '';
  $isNew = !isset(rc_load('contacts')[$e]);
  rc_capture($e, (string)($b['name'] ?? ''), $phone, $sms, 'signup:' . $list, true, ['list:' . $list]);
  if ($isNew || empty(rc_load('contacts')[$e]['welcomed'])) { rc_tx('contacts', function ($d) use ($e) { $d[$e]['welcomed'] = time(); return [$d, true]; }); rc_enroll($e, 'welcome', ['list' => $list]); }
  if (isset($_POST['email']) && !empty($_SERVER['HTTP_REFERER']) && empty($_SERVER['HTTP_X_REQUESTED_WITH'])) rc_page('You are in!', 'Check your email. Your free gift is on the way.');
  tt_json(['ok' => true]);
}
if ($a === 'sms_in' && $post) {   // Twilio sends replies here. STOP / HELP are honored.
  $from = preg_replace('/[^\d+]/', '', (string)($_POST['From'] ?? '')); $body = strtoupper(trim((string)($_POST['Body'] ?? '')));
  $d10 = substr(preg_replace('/\D/', '', $from), -10);
  if (in_array($body, ['STOP', 'STOPALL', 'UNSUBSCRIBE', 'CANCEL', 'END', 'QUIT'], true))
    rc_tx('contacts', function ($d) use ($d10) { foreach ($d as &$c) if ($d10 !== '' && substr(preg_replace('/\D/', '', (string)($c['phone'] ?? '')), -10) === $d10) { $c['sms_ok'] = false; $c['sms_stop'] = time(); } return [$d, true]; });
  @file_put_contents(rc_dir() . '/sms_in.jsonl', json_encode(['t' => time(), 'from' => $from, 'body' => mb_substr((string)($_POST['Body'] ?? ''), 0, 300)]) . "\n", FILE_APPEND | LOCK_EX);
  header('Content-Type: text/xml'); echo '<?xml version="1.0" encoding="UTF-8"?><Response>' . ($body === 'HELP' ? '<Message>3GS: Reply STOP to stop texts. Questions: robert@3gswebsolutions.com</Message>' : '') . '</Response>'; exit;
}

/* ================= DESK ================= */
if (!tt_is_admin()) tt_json(['ok' => false, 'err' => 'locked'], 401);

/** Opens, clicks, revenue per campaign / flow step, and by month. */
function rc_report(): array {
  $opens = rc_load('opens'); $clicks = rc_load('clicks'); $rev = []; foreach (rc_load('revenue') as $r) $rev[$r['m']] = ($rev[$r['m']] ?? 0) + $r['amount'];
  $by = []; $months = []; $f = rc_dir() . '/messages.jsonl';
  if (is_file($f)) foreach (file($f) ?: [] as $l) {
    $x = json_decode($l, true); if (!$x || empty($x['ok'])) continue;
    $k = $x['k'] . ':' . $x['r'] . ($x['v'] !== '' && $x['v'] !== null ? ':' . $x['v'] : '');
    $by[$k] = $by[$k] ?? ['kind' => $x['k'], 'ref' => $x['r'], 'variant' => $x['v'] ?? '', 'subject' => $x['subj'], 'channel' => $x['ch'], 'sent' => 0, 'opens' => 0, 'clicks' => 0, 'revenue' => 0];
    $by[$k]['sent']++; if (isset($opens[$x['m']])) $by[$k]['opens']++; if (isset($clicks[$x['m']])) $by[$k]['clicks']++; $by[$k]['revenue'] += $rev[$x['m']] ?? 0;
    $mo = date('Y-m', (int)$x['t']); $months[$mo] = $months[$mo] ?? ['sent' => 0, 'opens' => 0, 'clicks' => 0, 'revenue' => 0, 'sms' => 0];
    if ($x['ch'] === 'sms') $months[$mo]['sms']++; else $months[$mo]['sent']++;
    if (isset($opens[$x['m']])) $months[$mo]['opens']++; if (isset($clicks[$x['m']])) $months[$mo]['clicks']++; $months[$mo]['revenue'] += $rev[$x['m']] ?? 0;
  }
  $c = rc_load('contacts'); $growth = [];
  foreach ($c as $x) { $mo = date('Y-m', (int)($x['created'] ?? time())); $growth[$mo] = ($growth[$mo] ?? 0) + 1; }
  $un = 0; foreach ($c as $x) if (!empty($x['unsub'])) $un++;
  krsort($months);
  return ['by' => array_values($by), 'months' => $months, 'growth' => $growth, 'unsubs' => $un];
}

if ($a === 'admin') {
  $contacts = array_values(rc_load('contacts')); usort($contacts, fn($x, $y) => ($y['created'] ?? 0) <=> ($x['created'] ?? 0));
  $segs = []; foreach (RC_SEGMENTS as $k => $lbl) $segs[$k] = ['label' => $lbl, 'count' => count(rc_segment($k))];
  foreach (sl_products() as $p) $segs['product:' . $p['slug']] = ['label' => 'Owns: ' . $p['name'], 'count' => count(rc_segment('product:' . $p['slug']))];
  $q = rc_load('queue'); $live = []; foreach ($q as $x) if ($x['state'] === 'live') $live[$x['flow']] = ($live[$x['flow']] ?? 0) + 1;
  $st = rc_settings(); $st['twilio_token'] = $st['twilio_token'] !== '' ? '••••saved' : ''; unset($st['secret']);
  [$d, $h] = rc_sent_today();
  tt_json(['ok' => true, 'contacts' => array_slice($contacts, 0, 2000), 'total' => count($contacts), 'segments' => $segs, 'flows' => rc_flows(), 'in_flow' => $live,
    'campaigns' => rc_load('campaigns'), 'report' => rc_report(), 'settings' => $st, 'sent_today' => $d, 'sent_hour' => $h, 'site' => sl_site(),
    'join_url' => sl_site() . '/api/reach.php?a=join', 'address' => SL_ADDRESS]);
}
if (!$post) tt_json(['ok' => false, 'err' => 'Unknown action.'], 400);
$b = tt_body();
$cleanStep = function (array $s): array {
  $ch = in_array($s['channel'] ?? '', ['email', 'sms', 'suppress'], true) ? $s['channel'] : 'email';
  return ['delay' => max(0, min(2160, (float)($s['delay'] ?? 0))), 'channel' => $ch, 'subject' => tt_clean($s['subject'] ?? '', 150), 'headline' => tt_clean($s['headline'] ?? '', 150),
    'body' => mb_substr(trim(strip_tags((string)($s['body'] ?? ''))), 0, 6000), 'button' => tt_clean($s['button'] ?? '', 60), 'url' => tt_clean($s['url'] ?? '', 500),
    'style' => ($s['style'] ?? '') === 'letter' ? 'letter' : 'designed', 'text' => mb_substr(tt_clean($s['text'] ?? '', 200), 0, 160)];
};
if ($a === 'save_flow') {
  $id = preg_replace('/[^a-z_]/', '', (string)($b['id'] ?? '')); $all = rc_flows(); if (!isset($all[$id])) tt_json(['ok' => false, 'err' => 'Unknown flow.'], 400);
  $all[$id]['active'] = !empty($b['active']); $all[$id]['steps'] = array_values(array_map($cleanStep, array_slice((array)($b['steps'] ?? []), 0, 12)));
  rc_save('flows', $all); tt_json(['ok' => true]);
}
if ($a === 'reset_flows') { rc_save('flows', rc_default_flows()); tt_json(['ok' => true]); }
if ($a === 'save_campaign') {
  $id = preg_replace('/[^a-f0-9]/', '', (string)($b['id'] ?? '')) ?: sl_id(); $old = rc_load('campaigns')[$id] ?? [];
  if (($old['status'] ?? 'draft') === 'sent' || ($old['status'] ?? '') === 'sending') tt_json(['ok' => false, 'err' => 'This campaign already went out.'], 400);
  $seg = (string)($b['segment'] ?? 'subscribers');
  $c = ['id' => $id, 'name' => tt_clean($b['name'] ?? 'Campaign', 100), 'segment' => $seg, 'channel' => ($b['channel'] ?? '') === 'sms' ? 'sms' : 'email',
    'subjectA' => tt_clean($b['subjectA'] ?? '', 150), 'subjectB' => tt_clean($b['subjectB'] ?? '', 150), 'headline' => tt_clean($b['headline'] ?? '', 150),
    'body' => mb_substr(trim(strip_tags((string)($b['body'] ?? ''))), 0, 8000), 'button' => tt_clean($b['button'] ?? '', 60), 'url' => tt_clean($b['url'] ?? '', 500),
    'style' => ($b['style'] ?? '') === 'letter' ? 'letter' : 'designed', 'sms' => mb_substr(tt_clean($b['sms'] ?? '', 200), 0, 160),
    'send_at' => (string)($b['send_at'] ?? ''), 'status' => 'draft', 'created' => $old['created'] ?? time(), 'updated' => time(), 'sent' => 0, 'targets' => 0];
  rc_tx('campaigns', function ($d) use ($c) { $d[$c['id']] = $c; return [$d, true]; }); tt_json(['ok' => true, 'id' => $id]);
}
if ($a === 'del_campaign') { $id = (string)($b['id'] ?? ''); rc_tx('campaigns', function ($d) use ($id) { if (($d[$id]['status'] ?? '') !== 'sending') unset($d[$id]); return [$d, true]; }); tt_json(['ok' => true]); }
if ($a === 'send_campaign') {   // queues it; growth_cron.php sends in batches within the hourly/daily caps
  $id = (string)($b['id'] ?? ''); $c = rc_load('campaigns')[$id] ?? null; if (!$c) tt_json(['ok' => false, 'err' => 'Not found.'], 404);
  if ($c['channel'] === 'email' && ($c['subjectA'] === '' || $c['body'] === '')) tt_json(['ok' => false, 'err' => 'Add a subject and a message first.'], 400);
  $targets = array_map(fn($x) => $x['email'], rc_segment($c['channel'] === 'sms' ? 'sms' : $c['segment']));
  if (!$targets) tt_json(['ok' => false, 'err' => 'Nobody is in that segment yet.'], 400);
  $when = strtotime((string)($b['when'] ?? ($c['send_at'] ?? ''))) ?: time();   // 12/07/2026: honor the saved send time
  rc_tx('campaigns', function ($d) use ($id, $targets, $when) { $d[$id]['status'] = 'sending'; $d[$id]['queue'] = $targets; $d[$id]['targets'] = count($targets); $d[$id]['start'] = $when; $d[$id]['sent'] = 0; return [$d, true]; });
  tt_json(['ok' => true, 'targets' => count($targets)]);
}
if ($a === 'test') {   // send any message (flow step or campaign) to Robert only
  $m = (array)($b['msg'] ?? []); $c = rc_contact_defaults('robert.graham1671@gmail.com'); $c['first'] = 'Robert';
  $m['subject'] = 'TEST: ' . ($m['subject'] ?? $m['subjectA'] ?? 'Message');
  $ok = rc_send_email($c, $m + ['body' => '', 'headline' => ''], ['product' => 'Your Product', 'cart' => sl_site() . '/pay/', 'order' => 'TEST'], 'test', 'test');
  tt_json(['ok' => $ok]);
}
if ($a === 'settings') {
  $in = (array)($b['settings'] ?? []);
  rc_tx('settings', function ($d) use ($in) {
    foreach (['from_name' => 60, 'gift_url' => 500, 'offer_url' => 500, 'twilio_sid' => 64, 'twilio_from' => 20] as $k => $n) if (isset($in[$k])) $d[$k] = tt_clean($in[$k], $n);
    if (isset($in['twilio_token']) && $in['twilio_token'] !== '' && strpos((string)$in['twilio_token'], '••') === false) $d['twilio_token'] = tt_clean($in['twilio_token'], 80);
    foreach (['daily_cap' => [10, 2000], 'hourly_cap' => [5, 500]] as $k => [$lo, $hi]) if (isset($in[$k])) $d[$k] = max($lo, min($hi, (int)$in[$k]));
    if (isset($in['sms_on'])) $d['sms_on'] = !empty($in['sms_on']);
    return [$d, true];
  });
  tt_json(['ok' => true]);
}
if ($a === 'import') {   // pull everyone we already have: email list signups, digital-store leads, 3GS Checkout buyers
  $n = 0;
  // 12/07/2026 audit fix: one do-not-email list from every opt-out we keep, so an import never re-subscribes anyone.
  $stop = [];
  foreach ([TTS_DATA . '/subscribers.json', TTS_DATA . '/subscribe.json'] as $f) if (is_file($f)) foreach ((json_decode((string)file_get_contents($f), true) ?: []) as $k => $x) {
    $e = strtolower((string)(is_array($x) ? ($x['email'] ?? (is_string($k) ? $k : '')) : '')); if ($e !== '' && is_array($x) && !empty($x['unsub'])) $stop[$e] = 1; }
  $sf = TTS_DATA . '/oe/suppress.json'; if (is_file($sf)) foreach ((json_decode((string)file_get_contents($sf), true) ?: []) as $k => $v) {
    foreach ([is_string($k) ? $k : '', is_string($v) ? $v : '', is_array($v) ? (string)($v['email'] ?? '') : ''] as $e) { $e = strtolower(trim($e)); if (strpos($e, '@') !== false) $stop[$e] = 1; } }
  $oeAll = TTS_DATA . '/oe/contacts.json'; if (is_file($oeAll)) foreach ((json_decode((string)file_get_contents($oeAll), true) ?: []) as $x) {
    $e = strtolower((string)($x['email'] ?? '')); if ($e !== '' && in_array((string)($x['status'] ?? ''), ['unsubscribed', 'bounced', 'complained'], true)) $stop[$e] = 1; }
  foreach (rc_load('contacts') as $e => $x) if (!empty($x['unsub'])) $stop[strtolower((string)$e)] = 1;
  if ($stop) rc_tx('contacts', function ($d) use ($stop) { foreach ($stop as $e => $_) if (isset($d[$e]) && empty($d[$e]['unsub'])) $d[$e]['unsub'] = time(); return [$d, true]; });
  $skipped = 0;
  $sub = TTS_DATA . '/subscribers.json'; foreach ([$sub, TTS_DATA . '/subscribe.json'] as $f) if (is_file($f)) foreach ((json_decode((string)file_get_contents($f), true) ?: []) as $k => $x) {
    $e = strtolower((string)($x['email'] ?? (is_string($k) ? $k : ''))); if (sl_email_ok($e)) { if (isset($stop[$e]) || !empty($x['unsub'])) { $skipped++; continue; } rc_capture($e, (string)($x['name'] ?? ''), '', false, 'site-signup', true); $n++; } }
  $oe = TTS_DATA . '/oe/contacts.json'; if (is_file($oe)) foreach ((json_decode((string)file_get_contents($oe), true) ?: []) as $x) {
    $e = strtolower((string)($x['email'] ?? '')); if (sl_email_ok($e) && in_array('signup', (array)($x['tags'] ?? []), true)) { if (isset($stop[$e])) { $skipped++; continue; } rc_capture($e, (string)($x['first'] ?? ''), '', false, 'digital-signup', true); $n++; } }
  foreach (sl_load('orders') as $o) { $p = sl_product($o['product']) ?? sl_product_defaults(); rc_capture($o['email'], (string)$o['name'], (string)$o['phone'], !empty($o['sms_ok']), 'order:' . $p['slug'], false, ['buyer', 'product:' . $p['slug']]); $n++; }
  if ($stop) rc_tx('contacts', function ($d) use ($stop) { foreach ($stop as $e => $_) if (isset($d[$e]) && empty($d[$e]['unsub'])) $d[$e]['unsub'] = time(); return [$d, true]; });
  tt_json(['ok' => true, 'seen' => $n, 'skipped_unsubscribed' => $skipped, 'total' => count(rc_load('contacts'))]);
}
if ($a === 'save_contact') {
  $e = strtolower(trim((string)($b['email'] ?? ''))); if (!sl_email_ok($e)) tt_json(['ok' => false, 'err' => 'Enter a valid email.'], 400);
  rc_capture($e, (string)($b['first'] ?? ''), (string)($b['phone'] ?? ''), false, 'added-by-hand', !empty($b['email_ok']), array_filter(array_map('trim', explode(',', (string)($b['tags'] ?? '')))));
  tt_json(['ok' => true]);
}
if ($a === 'del_contact') { $e = strtolower((string)($b['email'] ?? '')); rc_tx('contacts', function ($d) use ($e) { unset($d[$e]); return [$d, true]; }); tt_json(['ok' => true]); }
tt_json(['ok' => false, 'err' => 'Unknown action.'], 400);
