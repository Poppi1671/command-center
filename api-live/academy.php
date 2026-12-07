<?php
/* The Blueprint Academy: member area.
   Monthly membership through Stripe Checkout (subscription). Members sign in with a one-time email link (no passwords).
   Courses come from Crown Publish (published in the Academy desk tab). Lessons unlock in order. Worksheets save answers.
   Community feed for members. Data lives in the private data folder (tt_data/academy), never in public_html. */
declare(strict_types=1);
error_reporting(E_ALL & ~E_DEPRECATED);
ini_set('display_errors', '0');
require __DIR__ . '/_lib.php';
date_default_timezone_set('America/New_York');

$AD = tt_data_dir() . '/academy';
if (!is_dir($AD)) @mkdir($AD, 0750, true);

function aload(string $n, $def = []) { global $AD; $f = "$AD/$n.json"; if (!is_file($f)) return $def; $j = json_decode((string)file_get_contents($f), true); return is_array($j) ? $j : $def; }
function asave(string $n, $v): void { global $AD; $f = "$AD/$n.json"; $t = $f . '.tmp' . getmypid(); file_put_contents($t, json_encode($v, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE)); rename($t, $f); }
function alock(callable $fn) { global $AD; $h = fopen("$AD/lock", 'c'); flock($h, LOCK_EX); try { return $fn(); } finally { flock($h, LOCK_UN); fclose($h); } }
function out($x, int $c = 200): void { http_response_code($c); header('Content-Type: application/json; charset=utf-8'); header('Cache-Control: no-store'); echo json_encode($x, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE); exit; }
function h($s): string { return htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8'); }
function base(): string { $s = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http'; return $s . '://' . ($_SERVER['HTTP_HOST'] ?? 'localhost'); }
function api(): string { return base() . strtok($_SERVER['REQUEST_URI'] ?? '/api/academy.php', '?'); }
function clip($s, int $n): string { return mb_substr(trim(str_replace("\0", '', (string)$s)), 0, $n); }
function settings(): array { return aload('settings', []) + ['name' => 'The Blueprint Academy', 'tagline' => 'Practical courses, real tools and a community that helps you take action.', 'price' => 2700, 'perks' => "Every course in the Academy\nPrintable worksheets for each lesson\nMember community with Dr. Robert D. Graham\nNew lessons added every month\nCancel anytime", 'open' => true, 'brand' => 'Dr. Robert D. Graham',
  // 11/22/2026: About page + host photo for the school community
  'bio' => "Dr. Robert D. Graham is a business owner, teacher and mentor. He builds companies, writes courses and helps people help themselves. Excellence Is A Habit.", 'inside' => '', 'host_img' => '/desk/host-face-default.jpg']; }
function money(int $c): string { return '$' . number_format($c / 100, 2); }
function lk(string $c, int $m, int $l): string { return preg_replace('/[^a-f0-9]/', '', $c) . ':' . $m . ':' . $l; }

/* ---------- school community: categories, points, levels (added 11/22/2026) ----------
   Points are computed from the feed and progress files every time (cached by file signature), never stored per member, so they cannot drift.
   points = posts x5 + comments x2 + likes received from other people x1 + lessons completed x10 */
const AC_LEVELS = [[1, 'Seed', 0], [2, 'Builder', 10], [3, 'Doer', 40], [4, 'Achiever', 100], [5, 'Leader', 200], [6, 'Mentor', 400], [7, 'Champion', 800], [8, 'Royalty', 1500], [9, 'Kingdom Builder', 3000]];
function levelFor(int $pts): array { $l = AC_LEVELS[0]; $next = null; foreach (AC_LEVELS as $x) { if ($pts >= $x[2]) $l = $x; elseif ($next === null) $next = $x; }
  return ['n' => $l[0], 'name' => $l[1], 'min' => $l[2], 'next' => $next ? ['n' => $next[0], 'name' => $next[1], 'min' => $next[2]] : null]; }
function defCats(): array { return [['id' => 'intro', 'name' => 'Introductions', 'owner' => false], ['id' => 'wins', 'name' => 'Wins', 'owner' => false], ['id' => 'questions', 'name' => 'Questions', 'owner' => false], ['id' => 'lesson', 'name' => 'Lesson Talk', 'owner' => false], ['id' => 'news', 'name' => 'Announcements', 'owner' => true]]; }
function cats(): array { // the 5 defaults always exist (the owner can rename them); the owner can add more in the desk
  $saved = aload('settings', [])['cats'] ?? []; $saved = is_array($saved) ? $saved : []; $by = []; foreach ($saved as $c) if (is_array($c) && isset($c['id'])) $by[(string)$c['id']] = $c;
  $out = []; $ids = [];
  foreach (defCats() as $d) { $n = clip($by[$d['id']]['name'] ?? '', 40); $out[] = ['id' => $d['id'], 'name' => $n !== '' ? $n : $d['name'], 'owner' => $d['owner'], 'def' => true]; $ids[$d['id']] = 1; }
  foreach ($saved as $c) { $id = preg_replace('/[^a-z0-9]/', '', (string)($c['id'] ?? '')); $n = clip($c['name'] ?? '', 40); if ($id === '' || $id === 'general' || isset($ids[$id]) || $n === '' || count($out) >= 15) continue; $out[] = ['id' => $id, 'name' => $n, 'owner' => !empty($c['owner']), 'def' => false]; $ids[$id] = 1; }
  return $out;
}
function catOf(array $p): string { $c = (string)($p['cat'] ?? ''); return $c !== '' ? $c : 'general'; } // posts made before categories show under General
function scores(): array {
  global $AD; static $memo = null; if ($memo !== null) return $memo; clearstatcache();
  $sig = ''; foreach (['feed', 'progress'] as $n) { $f = "$AD/$n.json"; $sig .= $n . (is_file($f) ? filemtime($f) . ':' . filesize($f) : '0') . '|'; }
  $c = aload('score_cache'); if (($c['sig'] ?? '') === $sig && (int)($c['at'] ?? 0) > time() - 600 && is_array($c['s'] ?? null)) return $memo = $c['s'];
  $cut = time() - 30 * 86400; $S = [];
  $add = function (string $e, string $k, int $pts, int $at) use (&$S, $cut) { if ($e === '' || $e === 'host') return; $S[$e] ??= ['all' => 0, 'm30' => 0, 'posts' => 0, 'comments' => 0, 'likes' => 0, 'lessons' => 0]; $S[$e][$k]++; $S[$e]['all'] += $pts; if ($at >= $cut) $S[$e]['m30'] += $pts; };
  foreach (aload('feed') as $p) { $e = (string)($p['email'] ?? ''); $add($e, 'posts', 5, (int)($p['at'] ?? 0));
    foreach ((array)($p['likes'] ?? []) as $le) if (is_string($le) && $le !== $e) $add($e, 'likes', 1, (int)($p['likes_at'][$le] ?? $p['at'] ?? 0)); // older likes have no time: count them at the post time
    foreach ((array)($p['comments'] ?? []) as $cm) $add((string)($cm['email'] ?? ''), 'comments', 2, (int)($cm['at'] ?? 0)); }
  foreach (aload('progress') as $e => $ls) foreach ((array)$ls as $t) $add((string)$e, 'lessons', 10, (int)$t);
  if (count($S) < 20000) alock(function () use ($sig, $S) { asave('score_cache', ['sig' => $sig, 'at' => time(), 's' => $S]); });
  return $memo = $S;
}
function pointsOf(string $e): int { return (int)(scores()[$e]['all'] ?? 0); }
function levelOf(string $e): array { return levelFor(pointsOf($e)); }
function lockLevel(array $c, int $lvl): int { $req = max(0, min(9, (int)($c['level'] ?? 0))); return ($req > 1 && $lvl < $req) ? $req : 0; } // 0 = open
function activeMembers(): array { $o = []; foreach (aload('members') as $e => $m) { if (!empty($m['removed'])) continue; if (($m['plan'] ?? '') !== 'comp' && !in_array($m['status'] ?? '', ['active', 'trialing'], true)) continue; $o[(string)$e] = $m; } return $o; }
function pubName(array $m): string { $f = clip($m['first'] ?? '', 60); return $f !== '' ? $f : 'Member'; } // directory + leaderboard never show any part of an email
function hostInfo(): array { $S = settings(); return ['name' => $S['brand'], 'img' => (string)($S['host_img'] ?? '')]; }
function narrationOut(array $l): ?array { // lesson narration saved by the owner: a narrator.php project id, or a direct audio link
  $n = $l['narration'] ?? null; if (!is_array($n)) return null;
  $u = (string)($n['url'] ?? ''); if ($u !== '' && preg_match('#^(https://[A-Za-z0-9]|/(?!/))[A-Za-z0-9/_.\-~%?=&:+]*$#', $u)) return ['parts' => [$u], 'voice' => ''];
  $pid = preg_replace('/[^a-z0-9-]/', '', (string)($n['id'] ?? '')); $k = max(0, min(120, (int)($n['parts'] ?? 0))); if ($pid === '' || $k < 1) return null;
  $parts = []; for ($i = 0; $i < $k; $i++) $parts[] = '/api/narrator.php?a=play&p=' . rawurlencode($pid) . '&i=' . $i;
  return ['parts' => $parts, 'voice' => clip($n['voice'] ?? '', 20)];
}
function icsText(string $s): string { return str_replace(["\\", ';', ',', "\r\n", "\n", "\r"], ["\\\\", '\;', '\,', '\n', '\n', ''], $s); }
function icsFold(string $line): string { $o = ''; while (strlen($line) > 74) { $cut = 74; while ($cut > 1 && (ord($line[$cut]) & 0xC0) === 0x80) $cut--; $o .= substr($line, 0, $cut) . "\r\n "; $line = substr($line, $cut); } return $o . $line . "\r\n"; }
function eventPub(array $x): array { $st = (int)$x['start']; $en = $st + 60 * max(15, (int)($x['dur'] ?? 60));
  return ['id' => $x['id'], 'title' => $x['title'], 'start' => $st, 'end' => $en, 'when' => date('l, F j, Y', $st) . ' at ' . date('g:i A', $st) . ' Eastern', 'mon' => date('M', $st), 'day' => date('j', $st), 'desc' => $x['desc'] ?? '', 'link' => $x['link'] ?? '', 'past' => $en < time()]; }

/* ---------- sessions ---------- */
function newSession(string $email): void {
  $tok = bin2hex(random_bytes(24));
  alock(function () use ($tok, $email) { $s = aload('sessions'); foreach ($s as $k => $x) if ($x['exp'] < time()) unset($s[$k]); $s[hash('sha256', $tok)] = ['email' => $email, 'exp' => time() + 30 * 86400]; asave('sessions', $s); });
  setcookie('tt_ac', $tok, ['expires' => time() + 30 * 86400, 'path' => '/', 'secure' => !empty($_SERVER['HTTPS']), 'httponly' => true, 'samesite' => 'Lax']);
}
function who(): ?string { $t = (string)($_COOKIE['tt_ac'] ?? ''); if (!preg_match('/^[a-f0-9]{48}$/', $t)) return null; $s = aload('sessions'); $x = $s[hash('sha256', $t)] ?? null; return ($x && $x['exp'] > time()) ? $x['email'] : null; }
/* member is active when comped, or when Stripe says the subscription is active/trialing (re-checked every 12 hours) */
function member(string $email, bool $fresh = false): ?array {
  $all = aload('members'); $m = $all[$email] ?? null; if (!$m || !empty($m['removed'])) return null;
  if (($m['plan'] ?? '') === 'comp') { $m['active'] = true; return $m; }
  if (!empty($m['sub']) && ($fresh || time() - (int)($m['checked'] ?? 0) > 43200)) {
    [$c, $s] = tt_stripe('GET', '/v1/subscriptions/' . rawurlencode($m['sub']));
    if ($c === 200) { $st = (string)($s['status'] ?? ''); alock(function () use ($email, $st) { $a = aload('members'); if (isset($a[$email])) { $a[$email]['status'] = $st; $a[$email]['checked'] = time(); asave('members', $a); } }); $m['status'] = $st; $m['checked'] = time(); }
  }
  $m['active'] = in_array($m['status'] ?? '', ['active', 'trialing'], true);
  return $m;
}
function need(): array { $e = who(); if (!$e) out(['ok' => false, 'err' => 'login'], 401); $m = member($e); if (!$m) out(['ok' => false, 'err' => 'login'], 401); if (!$m['active']) out(['ok' => false, 'err' => 'inactive', 'msg' => 'Your membership is not active. Rejoin to get back in.'], 402); $m['email'] = $e; return $m; }
function displayName(array $m): string { $f = trim((string)($m['first'] ?? '')); return $f !== '' ? $f : ucfirst(strtok($m['email'], '@')); }

function sendLogin(string $email): void {
  $code = bin2hex(random_bytes(20));
  alock(function () use ($code, $email) { $t = aload('magic'); foreach ($t as $k => $x) if ($x['exp'] < time()) unset($t[$k]); $t[hash('sha256', $code)] = ['email' => $email, 'exp' => time() + 1800]; asave('magic', $t); });
  $S = settings();
  tt_mail($email, 'Your sign-in link: ' . $S['name'], "Welcome back!\n\nTap this link to sign in to " . $S['name'] . ":\n" . api() . '?a=magic&t=' . $code . "\n\nThe link works once and expires in 30 minutes.\nDid not ask for it? You can ignore this email.\n\n" . $S['brand'] . "\nExcellence Is A Habit", (string)$S['brand']);
}

$a = $_GET['a'] ?? '';
$in = json_decode((string)file_get_contents('php://input'), true) ?: [];

/* ---------- public ---------- */
if ($a === 'info') {
  $S = settings(); $cs = array_values(array_filter(aload('courses'), fn($c) => !empty($c['active'])));
  usort($cs, fn($x, $y) => ($x['order'] ?? 99) <=> ($y['order'] ?? 99));
  out(['ok' => true, 'name' => $S['name'], 'tagline' => $S['tagline'], 'price' => (int)$S['price'], 'priceText' => money((int)$S['price']) . '/month', 'perks' => array_values(array_filter(array_map('trim', explode("\n", $S['perks'])))), 'open' => !empty($S['open']), 'brand' => $S['brand'],
    'courses' => array_map(fn($c) => ['title' => $c['title'], 'subtitle' => $c['subtitle'] ?? '', 'modules' => count($c['modules'] ?? []), 'lessons' => array_sum(array_map(fn($m) => count($m['lessons'] ?? []), $c['modules'] ?? []))], $cs), 'me' => (bool)who()]);
}

if ($a === 'join' && $_SERVER['REQUEST_METHOD'] === 'POST') {
  $S = settings(); if (empty($S['open'])) { header('Location: /academy/?e=' . rawurlencode('Enrollment is closed right now.'), true, 303); exit; }
  $email = strtolower(trim((string)($_POST['email'] ?? '')));
  if (!empty($_POST['website_hp'])) { header('Location: /academy/', true, 303); exit; }
  $p = ['mode' => 'subscription', 'success_url' => api() . '?a=welcome&s={CHECKOUT_SESSION_ID}', 'cancel_url' => base() . '/academy/',
    'line_items' => [['quantity' => 1, 'price_data' => ['currency' => 'usd', 'unit_amount' => (int)$S['price'], 'recurring' => ['interval' => 'month'], 'product_data' => ['name' => clip($S['name'] . ' membership', 200)]]]],
    'metadata' => ['kind' => 'academy', 'first' => clip($_POST['first'] ?? '', 60)], 'subscription_data' => ['metadata' => ['kind' => 'academy']], 'allow_promotion_codes' => 'true'];
  if (filter_var($email, FILTER_VALIDATE_EMAIL)) $p['customer_email'] = $email;
  [$c, $r] = tt_stripe('POST', '/v1/checkout/sessions', $p);
  if ($c === 200 && !empty($r['url'])) { header('Location: ' . $r['url'], true, 303); exit; }
  error_log('Academy checkout ' . $c . ': ' . ($r['error']['message'] ?? ''));
  header('Location: /academy/?e=' . rawurlencode('Checkout did not open. Please try again in a minute.'), true, 303); exit;
}

if ($a === 'welcome') {
  $sid = preg_replace('/[^A-Za-z0-9_]/', '', (string)($_GET['s'] ?? ''));
  [$c, $s] = $sid !== '' ? tt_stripe('GET', '/v1/checkout/sessions/' . $sid) : [0, []];
  if ($c !== 200 || ($s['status'] ?? '') !== 'complete' || ($s['metadata']['kind'] ?? '') !== 'academy' || empty($s['subscription'])) { header('Location: /academy/?e=' . rawurlencode('We could not confirm your membership yet. Refresh in a minute, or reply to your Stripe receipt.'), true, 303); exit; }
  $email = strtolower((string)($s['customer_details']['email'] ?? $s['customer_email'] ?? ''));
  if (!filter_var($email, FILTER_VALIDATE_EMAIL)) { header('Location: /academy/?e=' . rawurlencode('Missing email on the order. Reply to your receipt and we will set you up.'), true, 303); exit; }
  $sub = is_array($s['subscription']) ? (string)$s['subscription']['id'] : (string)$s['subscription'];
  $isNew = alock(function () use ($email, $s, $sub, $sid) { $a = aload('members'); $new = !isset($a[$email]) || ($a[$email]['sess'] ?? '') !== $sid;
    $a[$email] = array_merge($a[$email] ?? ['joined' => time()], ['first' => clip($s['metadata']['first'] ?? ($a[$email]['first'] ?? ''), 60) ?: ($a[$email]['first'] ?? ''), 'plan' => 'monthly', 'sub' => $sub, 'cus' => (string)($s['customer'] ?? ''), 'status' => 'active', 'checked' => time(), 'sess' => $sid, 'removed' => false]);
    asave('members', $a); return $new; });
  if ($isNew) { $S = settings(); tt_mail($email, 'Welcome to ' . $S['name'], "Welcome to " . $S['name'] . "!\n\nYour membership is active. Start here:\n" . base() . "/academy/app.html\n\nTo sign in on another device, go to " . base() . "/academy/ and tap Member sign-in. We will email you a one-time link.\n\nLet's get to work.\n" . $S['brand'] . "\nExcellence Is A Habit", (string)$S['brand']); }
  newSession($email); header('Location: /academy/app.html?welcome=1', true, 303); exit;
}

if ($a === 'login' && $_SERVER['REQUEST_METHOD'] === 'POST') {
  $email = strtolower(trim((string)($in['email'] ?? ''))); if (!filter_var($email, FILTER_VALIDATE_EMAIL)) out(['ok' => false, 'err' => 'Please type a valid email.']);
  $n = alock(function () use ($email) { $r = aload('login_limits'); $k = date('Y-m-d') . '|' . $email; $r[$k] = ($r[$k] ?? 0) + 1; foreach ($r as $kk => $v) if (strpos($kk, date('Y-m-d')) !== 0) unset($r[$kk]); asave('login_limits', $r); return $r[$k]; });
  if ($n <= 5 && member($email)) sendLogin($email);
  out(['ok' => true, 'msg' => 'If that email has a membership, a sign-in link is on its way. Check your inbox (and spam).']);
}

if ($a === 'magic') {
  $t = preg_replace('/[^a-f0-9]/', '', (string)($_GET['t'] ?? ''));
  $email = alock(function () use ($t) { $m = aload('magic'); $k = hash('sha256', $t); $x = $m[$k] ?? null; unset($m[$k]); asave('magic', $m); return ($x && $x['exp'] > time()) ? $x['email'] : ''; });
  if ($email === '') { header('Location: /academy/?e=' . rawurlencode('That sign-in link expired. Ask for a new one below.'), true, 303); exit; }
  newSession($email); header('Location: /academy/app.html', true, 303); exit;
}

if ($a === 'logout') { $t = (string)($_COOKIE['tt_ac'] ?? ''); if ($t) alock(function () use ($t) { $s = aload('sessions'); unset($s[hash('sha256', $t)]); asave('sessions', $s); }); setcookie('tt_ac', '', ['expires' => 1, 'path' => '/']); out(['ok' => true]); }

/* ---------- members ---------- */
if ($a === 'me') {
  $e = who(); if (!$e) out(['ok' => false, 'err' => 'login'], 401); $m = member($e); if (!$m) out(['ok' => false, 'err' => 'login'], 401);
  $S = settings();
  out(['ok' => true, 'email' => $e, 'name' => displayName($m + ['email' => $e]), 'active' => $m['active'], 'plan' => $m['plan'] ?? '', 'status' => $m['status'] ?? '', 'academy' => $S['name'], 'canManage' => !empty($m['cus']),
    'points' => pointsOf($e), 'level' => levelOf($e), 'host' => hostInfo()]); // 11/22/2026: level + host for the school community
}

if ($a === 'courses') {
  $m = need(); $pr = aload('progress')[$m['email']] ?? []; $lv = levelOf($m['email'])['n'];
  $cs = array_values(array_filter(aload('courses'), fn($c) => !empty($c['active']))); usort($cs, fn($x, $y) => ($x['order'] ?? 99) <=> ($y['order'] ?? 99));
  out(['ok' => true, 'level' => $lv, 'courses' => array_map(function ($c) use ($pr, $lv) { $tot = 0; $done = 0; foreach ($c['modules'] ?? [] as $mi => $md) foreach ($md['lessons'] ?? [] as $li => $l) { $tot++; if (isset($pr[lk($c['id'], $mi, $li)])) $done++; }
    return ['id' => $c['id'], 'title' => $c['title'], 'subtitle' => $c['subtitle'] ?? '', 'outcome' => $c['outcome'] ?? '', 'total' => $tot, 'done' => $done,
      'level' => max(0, min(9, (int)($c['level'] ?? 0))), 'locked' => lockLevel($c, $lv)]; }, $cs)]); // 11/22/2026: level locks
}

if ($a === 'course') {
  $m = need(); $id = preg_replace('/[^a-f0-9]/', '', (string)($in['id'] ?? $_GET['id'] ?? ''));
  $c = aload('courses')[$id] ?? null; if (!$c || empty($c['active'])) out(['ok' => false, 'err' => 'Course not found.']);
  if ($req = lockLevel($c, levelOf($m['email'])['n'])) out(['ok' => false, 'err' => 'Reach Level ' . $req . ' to unlock this course.', 'locked' => $req]); // 11/22/2026
  $pr = aload('progress')[$m['email']] ?? []; $ans = aload('answers')[$m['email']] ?? [];
  $prevDone = true; $mods = [];
  foreach ($c['modules'] ?? [] as $mi => $md) { $ls = [];
    foreach ($md['lessons'] ?? [] as $li => $l) { $k = lk($id, $mi, $li); $done = isset($pr[$k]); $open = $prevDone || !empty($c['free_order']);
      $b = is_array($l['body'] ?? null) ? $l['body'] : [];
      $ls[] = ['title' => $l['title'], 'summary' => $l['summary'] ?? '', 'done' => $done, 'open' => $open, 'video' => $open ? ($l['video'] ?? '') : '',
        'script' => $open ? (string)($b['script'] ?? '') : '', 'keypoints' => $open ? array_values((array)($b['keypoints'] ?? [])) : [], 'worksheet' => $open ? array_values((array)($b['worksheet'] ?? [])) : [],
        'quiz' => $open ? array_values((array)($b['quiz'] ?? [])) : [], 'answers' => $open ? ($ans[$k] ?? []) : [],
        'narration' => $open ? narrationOut($l) : null]; // 11/22/2026: "Listen" player
      $prevDone = $done; }
    $mods[] = ['title' => $md['title'], 'goal' => $md['goal'] ?? '', 'lessons' => $ls]; }
  out(['ok' => true, 'course' => ['id' => $id, 'title' => $c['title'], 'subtitle' => $c['subtitle'] ?? '', 'outcome' => $c['outcome'] ?? '', 'modules' => $mods], 'host' => hostInfo()]);
}

if ($a === 'done' && $_SERVER['REQUEST_METHOD'] === 'POST') {
  $m = need(); $id = preg_replace('/[^a-f0-9]/', '', (string)($in['id'] ?? '')); $mi = (int)($in['m'] ?? -1); $li = (int)($in['l'] ?? -1);
  $c = aload('courses')[$id] ?? null; if (!$c || !isset($c['modules'][$mi]['lessons'][$li])) out(['ok' => false, 'err' => 'Lesson not found.']);
  if ($req = lockLevel($c, levelOf($m['email'])['n'])) out(['ok' => false, 'err' => 'Reach Level ' . $req . ' to unlock this course.']); // 11/22/2026
  $k = lk($id, $mi, $li); $on = !isset($in['undo']);
  if ($on && empty($c['free_order'])) { // lessons unlock in order: the lesson before must be done
    $pr = aload('progress')[$m['email']] ?? []; $prev = null;
    foreach ($c['modules'] as $a2 => $md) foreach ($md['lessons'] ?? [] as $b2 => $x) { if ($a2 === $mi && $b2 === $li) break 2; $prev = lk($id, $a2, $b2); }
    if ($prev !== null && !isset($pr[$prev])) out(['ok' => false, 'err' => 'Finish the lesson before this one first.']);
  }
  alock(function () use ($m, $k, $on) { $p = aload('progress'); if ($on) $p[$m['email']][$k] = time(); else unset($p[$m['email']][$k]); asave('progress', $p); });
  out(['ok' => true]);
}

if ($a === 'answers' && $_SERVER['REQUEST_METHOD'] === 'POST') {
  $m = need(); $id = preg_replace('/[^a-f0-9]/', '', (string)($in['id'] ?? '')); $mi = (int)($in['m'] ?? -1); $li = (int)($in['l'] ?? -1);
  $c = aload('courses')[$id] ?? null; if (!$c || !isset($c['modules'][$mi]['lessons'][$li])) out(['ok' => false, 'err' => 'Lesson not found.']);
  if ($req = lockLevel($c, levelOf($m['email'])['n'])) out(['ok' => false, 'err' => 'Reach Level ' . $req . ' to unlock this course.']); // 11/22/2026
  $vals = array_map(fn($v) => clip($v, 3000), array_slice(array_values((array)($in['answers'] ?? [])), 0, 20));
  alock(function () use ($m, $id, $mi, $li, $vals) { $x = aload('answers'); $x[$m['email']][lk($id, $mi, $li)] = $vals; asave('answers', $x); });
  out(['ok' => true]);
}

/* ---------- community ---------- */
function feedPub(array $p, string $me): array {
  $lv = function ($e) { $e = (string)$e; if ($e === '' || $e === 'host') return null; $l = levelOf($e); return ['n' => $l['n'], 'name' => $l['name']]; }; // 11/22/2026: level badge + category
  return ['id' => $p['id'], 'name' => $p['name'], 'admin' => !empty($p['admin']), 'text' => $p['text'], 'cat' => catOf($p), 'level' => $lv($p['email'] ?? ''), 'at' => $p['at'], 'pinned' => !empty($p['pinned']), 'likes' => count($p['likes'] ?? []), 'liked' => in_array($me, $p['likes'] ?? [], true), 'mine' => ($p['email'] ?? '') === $me,
    'comments' => array_map(fn($c) => ['id' => $c['id'], 'name' => $c['name'], 'admin' => !empty($c['admin']), 'text' => $c['text'], 'at' => $c['at'], 'mine' => ($c['email'] ?? '') === $me, 'level' => $lv($c['email'] ?? '')], $p['comments'] ?? [])];
}
function rate(string $email, int $max): bool { return alock(function () use ($email, $max) { $r = aload('post_limits'); $k = date('Y-m-d') . '|' . $email; $r[$k] = ($r[$k] ?? 0) + 1; foreach ($r as $kk => $v) if (strpos($kk, date('Y-m-d')) !== 0) unset($r[$kk]); asave('post_limits', $r); return $r[$k] <= $max; }); }

if ($a === 'feed') {
  $m = need(); $f = aload('feed'); usort($f, fn($x, $y) => [!empty($y['pinned']), $y['at']] <=> [!empty($x['pinned']), $x['at']]);
  $cat = preg_replace('/[^a-z0-9]/', '', (string)($_GET['cat'] ?? '')); if ($cat !== '') $f = array_values(array_filter($f, fn($p) => catOf($p) === $cat)); // 11/22/2026: category filter
  out(['ok' => true, 'cats' => cats(), 'cat' => $cat, 'posts' => array_map(fn($p) => feedPub($p, $m['email']), array_slice($f, 0, 100))]);
}
if ($a === 'post' && $_SERVER['REQUEST_METHOD'] === 'POST') {
  $m = need(); $t = clip($in['text'] ?? '', 2000); if (mb_strlen($t) < 2) out(['ok' => false, 'err' => 'Write something first.']);
  // 11/22/2026: every post has a category. Owner-only categories (Announcements) are refused here.
  $cat = preg_replace('/[^a-z0-9]/', '', (string)($in['cat'] ?? '')); $ok = $cat === '' || $cat === 'general'; $ownerOnly = false;
  foreach (cats() as $c) if ($c['id'] === $cat) { $ok = true; $ownerOnly = $c['owner']; }
  if (!$ok) out(['ok' => false, 'err' => 'Pick a category.']);
  if ($ownerOnly) out(['ok' => false, 'err' => 'Only the host posts in that category.']);
  if ($cat === 'general') $cat = '';
  if (!rate($m['email'], 30)) out(['ok' => false, 'err' => 'You have posted a lot today. Try again tomorrow.']);
  alock(function () use ($m, $t, $cat) { $f = aload('feed'); array_unshift($f, ['id' => bin2hex(random_bytes(6)), 'email' => $m['email'], 'name' => displayName($m), 'text' => $t, 'cat' => $cat, 'at' => time(), 'likes' => [], 'comments' => []]); asave('feed', array_slice($f, 0, 1500)); });
  out(['ok' => true]);
}
if ($a === 'comment' && $_SERVER['REQUEST_METHOD'] === 'POST') {
  $m = need(); $t = clip($in['text'] ?? '', 1000); $pid = preg_replace('/[^a-f0-9]/', '', (string)($in['post'] ?? '')); if (mb_strlen($t) < 1) out(['ok' => false, 'err' => 'Write something first.']);
  if (!rate($m['email'], 30)) out(['ok' => false, 'err' => 'You have posted a lot today. Try again tomorrow.']);
  $ok = alock(function () use ($m, $t, $pid) { $f = aload('feed'); foreach ($f as &$p) if ($p['id'] === $pid) { if (count($p['comments'] ?? []) >= 200) return false; $p['comments'][] = ['id' => bin2hex(random_bytes(6)), 'email' => $m['email'], 'name' => displayName($m), 'text' => $t, 'at' => time()]; asave('feed', $f); return true; } return false; });
  out($ok ? ['ok' => true] : ['ok' => false, 'err' => 'Post not found.']);
}
if ($a === 'like' && $_SERVER['REQUEST_METHOD'] === 'POST') {
  $m = need(); $pid = preg_replace('/[^a-f0-9]/', '', (string)($in['post'] ?? ''));
  alock(function () use ($m, $pid) { $f = aload('feed'); foreach ($f as &$p) if ($p['id'] === $pid) { $l = $p['likes'] ?? []; $i = array_search($m['email'], $l, true); if ($i === false) { $l[] = $m['email']; $p['likes_at'][$m['email']] = time(); } else { array_splice($l, $i, 1); unset($p['likes_at'][$m['email']]); } $p['likes'] = $l; } unset($p); asave('feed', $f); });
  out(['ok' => true]);
}
if ($a === 'delete' && $_SERVER['REQUEST_METHOD'] === 'POST') { // members can remove their own post or comment
  $m = need(); $pid = preg_replace('/[^a-f0-9]/', '', (string)($in['post'] ?? '')); $cid = preg_replace('/[^a-f0-9]/', '', (string)($in['comment'] ?? ''));
  alock(function () use ($m, $pid, $cid) { $f = aload('feed'); $n = count($f);
    for ($i = 0; $i < $n; $i++) { if ($f[$i]['id'] !== $pid) continue;
      if ($cid === '') { if (($f[$i]['email'] ?? '') === $m['email']) unset($f[$i]); break; }
      $f[$i]['comments'] = array_values(array_filter($f[$i]['comments'] ?? [], fn($c) => !($c['id'] === $cid && ($c['email'] ?? '') === $m['email']))); break; }
    asave('feed', array_values($f)); });
  out(['ok' => true]);
}

/* ---------- calendar, members, leaderboard, about (added 11/22/2026) ---------- */
if ($a === 'events') {
  need(); $ev = array_map('eventPub', array_values(array_filter(aload('events'), fn($x) => is_array($x) && !empty($x['id']) && !empty($x['start']))));
  usort($ev, fn($x, $y) => $x['start'] <=> $y['start']);
  $up = array_values(array_filter($ev, fn($x) => !$x['past'])); $past = array_reverse(array_values(array_filter($ev, fn($x) => $x['past'])));
  out(['ok' => true, 'upcoming' => array_slice($up, 0, 50), 'past' => array_slice($past, 0, 10)]);
}
if ($a === 'ics') { // "Add to my calendar": one event as an .ics download
  need(); $id = preg_replace('/[^a-f0-9]/', '', (string)($_GET['id'] ?? '')); $x = null;
  foreach (aload('events') as $e) if (is_array($e) && ($e['id'] ?? '') === $id && $id !== '') $x = $e;
  if (!$x) out(['ok' => false, 'err' => 'Event not found.'], 404);
  $p = eventPub($x); $S = settings(); $z = fn($t) => gmdate('Ymd\THis\Z', $t);
  $desc = trim($p['desc'] . ($p['link'] !== '' ? "\n\nJoin: " . $p['link'] : ''));
  $ics = "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//" . icsText($S['name']) . "//Calendar//EN\r\nCALSCALE:GREGORIAN\r\nMETHOD:PUBLISH\r\nBEGIN:VEVENT\r\n"
    . icsFold('UID:' . $p['id'] . '@' . (preg_replace('/[^A-Za-z0-9.\-]/', '', (string)strtok((string)($_SERVER['HTTP_HOST'] ?? 'academy'), ':')) ?: 'academy')) . icsFold('DTSTAMP:' . $z(time())) . icsFold('DTSTART:' . $z($p['start'])) . icsFold('DTEND:' . $z($p['end']))
    . icsFold('SUMMARY:' . icsText($p['title'])) . ($desc !== '' ? icsFold('DESCRIPTION:' . icsText($desc)) : '') . ($p['link'] !== '' ? icsFold('URL:' . $p['link']) . icsFold('LOCATION:' . icsText($p['link'])) : '')
    . "BEGIN:VALARM\r\nACTION:DISPLAY\r\nDESCRIPTION:" . icsText($p['title']) . "\r\nTRIGGER:-PT30M\r\nEND:VALARM\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n";
  $fn = trim(preg_replace('/[^A-Za-z0-9]+/', '-', $p['title']), '-') ?: 'event';
  header('Content-Type: text/calendar; charset=utf-8'); header('Cache-Control: no-store'); header('Content-Disposition: attachment; filename="' . substr($fn, 0, 60) . '.ics"'); echo $ics; exit;
}
if ($a === 'members') { // directory: name, joined month, level. No emails.
  $m = need(); $o = [];
  foreach (activeMembers() as $e => $x) { $l = levelOf($e); $j = (int)($x['joined'] ?? 0); $o[] = ['name' => pubName($x), 'joined' => $j ? date('F Y', $j) : '', 'at' => $j, 'level' => ['n' => $l['n'], 'name' => $l['name']], 'me' => $e === $m['email']]; }
  usort($o, fn($x, $y) => [$y['level']['n'], $x['at']] <=> [$x['level']['n'], $y['at']]);
  out(['ok' => true, 'count' => count($o), 'members' => array_map(function ($x) { unset($x['at']); return $x; }, array_slice($o, 0, 1000))]);
}
if ($a === 'leaders') {
  $m = need(); $S = scores(); $all = []; $m30 = [];
  foreach (activeMembers() as $e => $x) { $s = $S[$e] ?? ['all' => 0, 'm30' => 0]; $l = levelFor((int)$s['all']); $row = ['name' => pubName($x), 'level' => ['n' => $l['n'], 'name' => $l['name']], 'me' => $e === $m['email']];
    $all[] = $row + ['points' => (int)$s['all']]; $m30[] = $row + ['points' => (int)$s['m30']]; }
  $rank = function (array $r) { usort($r, fn($x, $y) => [$y['points'], $x['name']] <=> [$x['points'], $y['name']]); $o = []; $prev = null; $rk = 0; foreach ($r as $i => $x) { if ($x['points'] !== $prev) { $rk = $i + 1; $prev = $x['points']; } $x['rank'] = $rk; $o[] = $x; } return $o; };
  $mine = $S[$m['email']] ?? ['all' => 0, 'm30' => 0, 'posts' => 0, 'comments' => 0, 'likes' => 0, 'lessons' => 0];
  $lockCourses = []; foreach (aload('courses') as $c) if (!empty($c['active']) && (int)($c['level'] ?? 0) > 1) $lockCourses[] = ['title' => $c['title'], 'level' => (int)$c['level']];
  out(['ok' => true, 'all' => array_slice($rank($all), 0, 50), 'm30' => array_slice(array_values(array_filter($rank($m30), fn($x) => $x['points'] > 0 || $x['me'])), 0, 50), 'me' => $mine + ['level' => levelFor((int)$mine['all'])],
    'levels' => array_map(fn($x) => ['n' => $x[0], 'name' => $x[1], 'min' => $x[2]], AC_LEVELS), 'unlocks' => $lockCourses, 'formula' => ['post' => 5, 'comment' => 2, 'like' => 1, 'lesson' => 10]]);
}
if ($a === 'about') {
  need(); $S = settings(); $cs = array_values(array_filter(aload('courses'), fn($c) => !empty($c['active']))); usort($cs, fn($x, $y) => ($x['order'] ?? 99) <=> ($y['order'] ?? 99));
  $inside = trim((string)($S['inside'] ?? '')) !== '' ? $S['inside'] : $S['perks'];
  out(['ok' => true, 'name' => $S['name'], 'tagline' => $S['tagline'], 'brand' => $S['brand'], 'bio' => (string)($S['bio'] ?? ''), 'host' => hostInfo(),
    'inside' => array_values(array_filter(array_map('trim', explode("\n", (string)$inside)))), 'members' => count(activeMembers()),
    'courses' => array_map(fn($c) => ['title' => $c['title'], 'subtitle' => $c['subtitle'] ?? '', 'level' => (int)($c['level'] ?? 0)], $cs)]);
}

if ($a === 'manage') { // Stripe billing portal: update card or cancel
  $e = who(); if (!$e) out(['ok' => false, 'err' => 'login'], 401); $m = aload('members')[$e] ?? null;
  if (!$m || empty($m['cus'])) out(['ok' => false, 'err' => 'There is no card on file for this membership.']);
  [$c, $r] = tt_stripe('POST', '/v1/billing_portal/sessions', ['customer' => $m['cus'], 'return_url' => base() . '/academy/app.html']);
  if ($c === 200 && !empty($r['url'])) out(['ok' => true, 'url' => $r['url']]);
  out(['ok' => false, 'err' => 'Billing page is not ready yet. Reply to your receipt email and we will help right away.']);
}

out(['ok' => false, 'err' => 'unknown'], 404);
