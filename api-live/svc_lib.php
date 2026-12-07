<?php
// Shared helpers for the site services (contact, chat, reviews, subscribe, orders, mail test).
// Reads api/config.php (checkout settings) and api/services-config.php. Does not change checkout.
if (!defined('TTS_LOADED')) define('TTS_LOADED', 1);
if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === 'svc_lib.php') { http_response_code(404); exit; }
header('X-Content-Type-Options: nosniff');
ini_set('display_errors', '0');

function tt_json($data, $code = 200) {
  http_response_code($code);
  header('Content-Type: application/json; charset=utf-8');
  header('Cache-Control: no-store');
  echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
  exit;
}
if (file_exists(__DIR__ . '/config.php')) require_once __DIR__ . '/config.php';
if (file_exists(__DIR__ . '/services-config.php')) require_once __DIR__ . '/services-config.php';

function tt_placeholder($v) { return !is_string($v) || $v === '' || stripos($v, 'PASTE') !== false || stripos($v, 'REPLACE') !== false; }
// Setting lookup: services-config.php (TTS_*) first, then config.php (TT_*), then default.
// Keys saved from the Connections page (11/21/2026) live in keys.json in the private data folder and win over the files.
const TT_PAGE_KEYS = ['TT_ADMIN_KEY', 'TT_OPENAI_KEY', 'TT_DID_KEY', 'TT_MW_KEY', 'TT_SMTP_HOST', 'TT_SMTP_PORT', 'TT_SMTP_SECURE', 'TT_SMTP_USER', 'TT_SMTP_PASS', 'TT_MAIL_FROM', 'TT_NOTIFY_EMAIL', 'TT_SITE_URL'];
function tt_page_keys() {
  static $ov = null;
  if ($ov !== null) return $ov;
  if (!defined('TTS_DATA')) return [];
  $f = TTS_DATA . '/keys.json'; $ov = is_file($f) ? (json_decode((string)@file_get_contents($f), true) ?: []) : [];
  return $ov;
}
function tt_c($name, $default = '') {
  if (in_array($name, TT_PAGE_KEYS, true)) { $ov = tt_page_keys(); if (isset($ov[$name]) && !tt_placeholder((string)$ov[$name])) return $ov[$name]; }
  $s = 'TTS_' . substr($name, 3);
  if (defined($s) && !tt_placeholder((string)constant($s))) return constant($s);
  if (defined($name) && !tt_placeholder((string)constant($name))) return constant($name);
  return $default;
}
function tt_admin_key() { $k = (string)tt_c('TT_ADMIN_KEY', ''); return strlen($k) >= 16 ? $k : ''; }
function tt_site() { return rtrim((string)tt_c('TT_SITE_URL', 'https://threadedtruthsapparelco.com'), '/'); }

// Data folder: same place checkout uses (tt_data next to public_html), falls back to api/data.
function tts_find_data() {
  $c = [];
  if (defined('TT_DATA')) $c[] = TT_DATA;
  $c[] = dirname(__DIR__, 2) . '/tt_data';
  if (preg_match('~^(/home/[^/]+)/~', __DIR__, $m)) $c[] = $m[1] . '/tt_data';
  foreach ($c as $d) if ($d && is_dir($d) && is_writable($d)) return rtrim($d, '/');
  $d = __DIR__ . '/data';
  if (!is_dir($d)) @mkdir($d, 0755, true);
  if (!file_exists($d . '/.htaccess')) @file_put_contents($d . '/.htaccess', "Require all denied\nDeny from all\n");
  return $d;
}
define('TTS_DATA', tts_find_data());

function tt_path($name) { return TTS_DATA . '/' . $name; }
function tt_update($name, callable $fn) {
  $fh = @fopen(tt_path($name), 'c+');
  if (!$fh) tt_json(['error' => 'Storage is not writable. Please email support@threadedtruthsapparelco.com.'], 500);
  flock($fh, LOCK_EX);
  $raw = stream_get_contents($fh);
  $data = $raw ? json_decode($raw, true) : [];
  if (!is_array($data)) $data = [];
  $out = $fn($data);
  ftruncate($fh, 0); rewind($fh);
  fwrite($fh, json_encode($out['data'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
  fflush($fh); flock($fh, LOCK_UN); fclose($fh);
  return $out['result'] ?? null;
}
function tt_read($name) {
  $p = tt_path($name);
  if (!file_exists($p)) return [];
  $fh = fopen($p, 'r'); flock($fh, LOCK_SH);
  $raw = stream_get_contents($fh); flock($fh, LOCK_UN); fclose($fh);
  $d = json_decode($raw, true); return is_array($d) ? $d : [];
}
// Owner = the desk password (TTS_ADMIN_KEY). Team members (11/21/2026) have their own keys in team.json (private data folder),
// stored only as salted hashes. A team key works only on the pages its role allows (tt_role_allows).
function tt_is_owner() {
  $k = $_SERVER['HTTP_X_TT_KEY'] ?? ''; $real = tt_admin_key();
  return $real !== '' && is_string($k) && strlen($k) >= 16 && hash_equals($real, $k);
}
function tt_team_user() {
  static $done = false, $user = null;
  if ($done) return $user; $done = true;
  $k = $_SERVER['HTTP_X_TT_KEY'] ?? '';
  if (!is_string($k) || strlen($k) < 16 || strpos($k, 'tm_') !== 0) return null;
  $t = tt_read('team.json');
  foreach (($t['users'] ?? []) as $u) {
    if (!empty($u['off']) || empty($u['hash']) || empty($u['salt'])) continue;
    if (hash_equals($u['hash'], hash('sha256', $u['salt'] . '|' . $k))) { $user = $u; break; }
  }
  return $user;
}
function tt_role_allows($role, $script) {
  $script = basename((string)$script);
  $ownerOnly = ['team.php', 'keys.php', 'mailtest.php', 'setup-check.php', 'tidy.php'];
  if (in_array($script, $ownerOnly, true)) return false;
  if ($role === 'manager') return true;
  if ($role === 'staff') return in_array($script, ['money.php', 'orders.php', 'stock.php', 'ship.php', 'library.php', 'reviews.php', 'contact.php', 'chat.php',
    'groups.php', 'invoices.php', 'proof.php', 'save_design.php', 'custom-upload.php', 'callcal.php', 'calendar.php', 'crm.php', 'leads.php', 'clients.php',
    'machine.php', 'outreach.php', 'sitefactory.php', 'status.php', 'seen.php', 'feed.php', 'subscribe.php'], true);
  return false;
}
function tt_is_admin() {
  if (tt_is_owner()) { tt_activity_note('Owner', 'owner'); return true; }
  $u = tt_team_user();
  $ok = $u !== null && tt_role_allows($u['role'] ?? '', $_SERVER['SCRIPT_FILENAME'] ?? '');
  if ($ok) tt_activity_note((string)$u['name'], (string)$u['role']);
  return $ok;
}
// Activity log (11/21/2026): one line per change (POST) by the owner or a team member. Reads are not logged.
// Kept in activity.jsonl in the private data folder, trimmed to the newest 5000 lines.
function tt_activity_note($who, $role) {
  static $done = false; if ($done) return; $done = true;
  if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST' || !defined('TTS_DATA')) return;
  $script = basename((string)($_SERVER['SCRIPT_FILENAME'] ?? ''));
  if (in_array($script, ['activity.php', 'seen.php', 'track.php', 'feed.php', 'status.php'], true)) return;
  $act = (string)($_GET['a'] ?? $_POST['a'] ?? $_POST['action'] ?? '');
  if ($act === '') { $raw = (string)@file_get_contents('php://input'); if ($raw !== '' && strlen($raw) < 300000 && $raw[0] === '{') { $j = json_decode($raw, true); if (is_array($j)) $act = (string)($j['action'] ?? $j['a'] ?? $j['act'] ?? ''); } }
  if (preg_match('/^(today|list|status|get|me|load|all|links|lookup|search|read|view|stats|ping|check|poll|feed|news|count|preview)$/i', $act)) return;
  $f = TTS_DATA . '/activity.jsonl';
  if (@filesize($f) > 2000000) { $lines = @file($f); if ($lines) @file_put_contents($f, implode('', array_slice($lines, -5000)), LOCK_EX); }
  @file_put_contents($f, json_encode(['t' => time(), 'who' => mb_substr($who, 0, 40), 'role' => $role, 'page' => $script, 'act' => mb_substr(preg_replace('/[^\w .:-]/u', '', $act), 0, 40)], JSON_UNESCAPED_UNICODE) . "\n", FILE_APPEND | LOCK_EX);
}
function tt_require_admin() {
  if (tt_admin_key() === '') tt_json(['error' => 'Desk password not set yet. Add it in api/services-config.php.'], 503);
  if (!tt_is_admin()) tt_json(['error' => tt_team_user() ? 'Your team role does not include this area. Ask the owner.' : 'Wrong desk password.'], 403);
}
function tt_body() { $b = json_decode(file_get_contents('php://input'), true); return is_array($b) ? $b : []; }
function tt_clean($s, $max) { $s = trim(preg_replace('/\s+/u', ' ', strip_tags((string)$s))); return mb_substr($s, 0, $max); }
function tt_ipkey() { return hash('sha256', ($_SERVER['REMOTE_ADDR'] ?? '') . '|tt-rate|' . TTS_DATA); }

$GLOBALS['TT_MAIL_ERR'] = '';
function tt_smtp($to, $subject, $body, $from, $fromName, $replyTo) {
  $host = tt_c('TT_SMTP_HOST', 'smtp.hostinger.com'); $port = (int)tt_c('TT_SMTP_PORT', 465);
  $sec = tt_c('TT_SMTP_SECURE', 'ssl'); $user = tt_c('TT_SMTP_USER', $from); $pass = (string)tt_c('TT_SMTP_PASS', '');
  $errno = 0; $errstr = '';
  $fp = @stream_socket_client(($sec === 'ssl' ? 'ssl://' : 'tcp://') . $host . ':' . $port, $errno, $errstr, 12);
  if (!$fp) { $GLOBALS['TT_MAIL_ERR'] = "connect failed: $errstr"; return false; }
  stream_set_timeout($fp, 12);
  $rd = function () use ($fp) { $o = ''; while (($l = fgets($fp, 1024)) !== false) { $o .= $l; if (strlen($l) < 4 || $l[3] === ' ') break; } return $o; };
  $cmd = function ($c, $ok) use ($fp, $rd) { if ($c !== null) fwrite($fp, $c . "\r\n"); $r = $rd(); if (strpos($r, (string)$ok) !== 0) { $GLOBALS['TT_MAIL_ERR'] = trim(($c && preg_match('/^(EHLO|MAIL|RCPT|DATA|STARTTLS)/', $c) ? $c . ' -> ' : '') . $r); return false; } return true; };
  $dom = parse_url(tt_site(), PHP_URL_HOST) ?: 'localhost';
  $ehlo = 'EHLO ' . $dom;
  if (!$cmd(null, '220') || !$cmd($ehlo, '250')) { fclose($fp); return false; }
  if ($sec === 'tls') { if (!$cmd('STARTTLS', '220') || !@stream_socket_enable_crypto($fp, true, STREAM_CRYPTO_METHOD_TLS_CLIENT) || !$cmd($ehlo, '250')) { if (!$GLOBALS['TT_MAIL_ERR']) $GLOBALS['TT_MAIL_ERR'] = 'STARTTLS failed'; fclose($fp); return false; } }
  if ($pass !== '') {
    if (!$cmd('AUTH LOGIN', '334') || !$cmd(base64_encode($user), '334') || !$cmd(base64_encode($pass), '235')) { $GLOBALS['TT_MAIL_ERR'] = 'mailbox login rejected (check the password): ' . $GLOBALS['TT_MAIL_ERR']; fclose($fp); return false; }
  }
  $hdr = "Date: " . date('r') . "\r\nFrom: =?UTF-8?B?" . base64_encode($fromName) . "?= <$from>\r\nTo: <$to>\r\nSubject: =?UTF-8?B?" . base64_encode($subject) . "?=\r\n";
  if ($replyTo && filter_var($replyTo, FILTER_VALIDATE_EMAIL)) $hdr .= "Reply-To: $replyTo\r\n";
  $hdr .= "Message-ID: <" . bin2hex(random_bytes(8)) . "@$dom>\r\nMIME-Version: 1.0\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n";
  $msg = $hdr . "\r\n" . chunk_split(base64_encode($body));
  $ok = $cmd('MAIL FROM:<' . $from . '>', '250') && $cmd('RCPT TO:<' . $to . '>', '250') && $cmd('DATA', '354');
  if ($ok) { fwrite($fp, $msg . "\r\n.\r\n"); $r = $rd(); $ok = strpos($r, '250') === 0; if (!$ok) $GLOBALS['TT_MAIL_ERR'] = trim($r); }
  @fwrite($fp, "QUIT\r\n"); fclose($fp);
  return $ok;
}
function tt_maillog($line) {
  $line = preg_replace('/[A-Za-z0-9._%+-]+@/', '***@', $line);
  @file_put_contents(tt_path('maillog.txt'), date('c') . ' ' . $line . "\n", FILE_APPEND);
}
function tt_mail($to, $subject, $body, $replyTo = '', $fromName = '') {   // 12/07/2026: optional sender name per brand
  $fromName = str_replace(["\r", "\n", '<', '>'], '', (string)$fromName) ?: 'Threaded Truths';
  $from = tt_c('TT_MAIL_FROM', 'support@threadedtruthsapparelco.com');
  $sent = false;
  foreach (array_filter(array_map('trim', explode(',', (string)$to))) as $one) {
    $ok = false;
    if (is_file('/home/u732570899/domains/3gswebsolutions.com/public_html/api/th-mailer.php')) {   // 11/27/2026: send through robert@3gswebsolutions.com (Hostinger Mail API); PHP mail() stopped delivering
      require_once '/home/u732570899/domains/3gswebsolutions.com/public_html/api/th-mailer.php';
      $ok = th_api_mail($one, (string)$subject, (string)$body . (($replyTo && filter_var($replyTo, FILTER_VALIDATE_EMAIL)) ? "\n\nReply to: $replyTo" : ''), $fromName);
      tt_maillog(($ok ? 'SENT api ' : 'FAILED api ') . $one . ' "' . mb_substr($subject, 0, 50) . '"');
    }
    if (!$ok && tt_c('TT_SMTP_PASS', '') !== '') {
      $ok = tt_smtp($one, $subject, $body, $from, $fromName, $replyTo);
      tt_maillog(($ok ? 'SENT smtp ' : 'FAILED smtp ') . $one . ' "' . mb_substr($subject, 0, 50) . '"' . ($ok ? '' : ' ' . $GLOBALS['TT_MAIL_ERR']));
    }
    if (!$ok) {
      $h = "From: Urban Canvas <$from>\r\n";
      if ($replyTo && filter_var($replyTo, FILTER_VALIDATE_EMAIL)) $h .= "Reply-To: $replyTo\r\n";
      $h .= "MIME-Version: 1.0\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: 8bit";
      $ok = @mail($one, '=?UTF-8?B?' . base64_encode($subject) . '?=', $body, $h, '-f' . $from);
      tt_maillog(($ok ? 'QUEUED mail() ' : 'FAILED mail() ') . $one . ' "' . mb_substr($subject, 0, 50) . '"');
    }
    $sent = $sent || $ok;
  }
  return $sent;
}
function tt_notify($subject, $body, $replyTo = '') {
  // only real addresses, and always Robert's Gmail (11/27/2026)
  $list = array_filter(array_map('trim', explode(',', (string)tt_c('TT_NOTIFY_EMAIL', ''))), function ($e) { return filter_var($e, FILTER_VALIDATE_EMAIL) !== false; });
  $list[] = 'robert.graham1671@gmail.com';
  return tt_mail(implode(',', array_unique(array_map('strtolower', $list))), $subject, $body, $replyTo);
}
/* 12/07/2026 audit fix: public forms send an automatic "we got it" email to the address typed in. Without a cap, anyone could
   use our forms to send our email to strangers. Rule: one auto-reply per address per kind per day ($perDay), and no more than
   40 auto-replies an hour across the whole site. Returns false when the email should be skipped (the form still works). */
function tt_autoreply_ok($email, $kind, $perDay = 1) {
  $e = strtolower(trim((string)$email)); if (!filter_var($e, FILTER_VALIDATE_EMAIL)) return false;
  $k = substr(hash('sha256', $kind . '|' . $e), 0, 24);
  return (bool)tt_update('autoreply_limits.json', function ($d) use ($k, $perDay) {
    $now = time(); $d = is_array($d) ? $d : [];
    foreach ($d as $x => $ts) { $d[$x] = array_values(array_filter((array)$ts, function ($t) use ($now) { return $now - (int)$t < 86400; })); if (!$d[$x]) unset($d[$x]); }
    $hour = 0; foreach ($d as $ts) foreach ($ts as $t) if ($now - $t < 3600) $hour++;
    if ($hour >= 40 || count($d[$k] ?? []) >= $perDay) return ['data' => $d, 'result' => false];
    $d[$k][] = $now; return ['data' => $d, 'result' => true];
  });
}
function tt_unsub_secret() { return hash('sha256', 'tt-unsub|' . TTS_DATA . '|' . (tt_admin_key() ?: 'tt')); }
function tt_unsub_link($email) {
  $e = strtolower($email); $t = substr(hash_hmac('sha256', 'unsub|' . $e, tt_unsub_secret()), 0, 20);
  return tt_site() . '/api/unsubscribe.php?e=' . rawurlencode($e) . '&t=' . $t;
}
function tt_subscribe($email, $name, $source, $word = '', $ref = '') {
  $email = strtolower(trim((string)$email));
  if (!filter_var($email, FILTER_VALIDATE_EMAIL)) return false;
  return tt_update('subscribers.json', function ($d) use ($email, $name, $source, $word, $ref) {
    $new = !isset($d[$email]);
    $s = $new ? ['email' => $email, 'name' => '', 'sources' => [], 'words' => [], 'at' => time()] : $d[$email];
    if ($name && !$s['name']) $s['name'] = mb_substr($name, 0, 60);
    if (!in_array($source, $s['sources'], true)) $s['sources'][] = $source;
    if ($word) { $wr = mb_substr(trim($word . ($ref ? ' - ' . $ref : '')), 0, 60); if (!in_array($wr, $s['words'], true)) $s['words'][] = $wr; }
    unset($s['unsub']); $s['updated'] = time(); $d[$email] = $s;
    return ['data' => $d, 'result' => $new];
  });
}
