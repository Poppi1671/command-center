<?php
// Urban Canvas Ambassadors + Fundraisers (affiliate program).
// Public:  GET  ?a=go&c=CODE            counts a click, forwards to the store tagged utm_source=ambassador&utm_campaign=code
//          POST {a:'join', ...}          sign up, returns code + private page key
//          POST {a:'me', code, key}      an ambassador's own stats
// Desk:    GET  ?a=list  (X-TT-Key)      everyone + stats + settings
//          POST {a:'settings'|'status'|'rate'|'paid'|'add'} (X-TT-Key)
// Credit:  paid, non-test, non-refunded orders whose saved cart attribution is ambassador/<code>
//          (last touch, else first touch). Checkout and the Stripe webhook are not changed.
require __DIR__ . '/svc_lib.php';

const AMB_FILE = 'ambassadors.json';

function amb_defaults() {
  return ['rate' => 5.0, 'mode' => 'flat', 'fund_rate' => 10.0, 'fund_mode' => 'percent',
          'min_payout' => 10.0, 'hold_days' => 21, 'open' => true];
}
function amb_all() {
  $d = tt_read(AMB_FILE);
  if (!is_array($d)) $d = [];
  $d['settings'] = array_merge(amb_defaults(), is_array($d['settings'] ?? null) ? $d['settings'] : []);
  if (!is_array($d['list'] ?? null)) $d['list'] = [];
  if (!is_array($d['payouts'] ?? null)) $d['payouts'] = [];
  if (!is_array($d['rl'] ?? null)) $d['rl'] = [];
  return $d;
}
function amb_norm($d) { if (!is_array($d)) $d = []; $d['settings'] = array_merge(amb_defaults(), is_array($d['settings'] ?? null) ? $d['settings'] : []); foreach (['list','payouts','rl'] as $k) if (!is_array($d[$k] ?? null)) $d[$k] = []; return $d; }   // no file read here: tt_update already holds the lock
function amb_code($s) { return strtoupper(substr(preg_replace('/[^A-Za-z0-9]/', '', (string)$s), 0, 16)); }
function amb_link($code) { return tt_site() . '/r/' . $code; }

// Orders credited to each code.
function amb_orders() {
  $dir = TTS_DATA;
  $refunded = [];
  foreach (glob($dir . '/refunds/*.json') ?: [] as $f) {
    $r = json_decode((string)@file_get_contents($f), true);
    if (is_array($r) && !empty($r['payment_intent']) && ($r['amount_refunded'] ?? 0) > 0) $refunded[$r['payment_intent']] = 1;
  }
  $out = [];
  foreach (glob($dir . '/orders/*.json') ?: [] as $f) {
    $o = json_decode((string)@file_get_contents($f), true);
    if (!is_array($o) || !empty($o['test'])) continue;
    $spec = preg_replace('/[^A-Za-z0-9_\-]/', '', (string)($o['spec'] ?? ''));
    if ($spec === '') continue;
    $cart = json_decode((string)@file_get_contents($dir . '/carts/' . $spec . '.json'), true);
    $a = is_array($cart['attrib'] ?? null) ? $cart['attrib'] : null;
    if (!$a) continue;
    $code = '';
    if (($a['s'] ?? '') === 'ambassador' && ($a['c'] ?? '') !== '') $code = $a['c'];
    elseif (($a['fs'] ?? '') === 'ambassador' && ($a['fc'] ?? '') !== '') $code = $a['fc'];
    $code = amb_code($code);
    if ($code === '') continue;
    $id = (string)($o['id'] ?? basename($f, '.json'));
    $out[$code][] = [
      'id' => $id,
      'at' => (string)($o['paid_at'] ?? $o['created'] ?? ''),
      'total' => round((float)($o['total'] ?? 0), 2),
      'shipping' => round((float)($o['shipping'] ?? 0), 2),
      'tax' => round((float)($o['tax'] ?? 0), 2),
      'store' => (string)($o['store'] ?? ''),
      'refunded' => isset($refunded[(string)($o['payment_intent'] ?? '')]),
    ];
  }
  return $out;
}
function amb_commission($o, $m, $set) {
  $type = $m['type'] ?? 'ambassador';
  $rate = isset($m['rate']) && $m['rate'] !== null && $m['rate'] !== '' ? (float)$m['rate'] : (float)($type === 'fundraiser' ? $set['fund_rate'] : $set['rate']);
  $mode = $m['mode'] ?? ($type === 'fundraiser' ? $set['fund_mode'] : $set['mode']);
  if ($mode === 'percent') {
    $base = max(0, $o['total'] - $o['shipping'] - $o['tax']);   // product subtotal only
    $c = round($base * $rate / 100, 2); $min = isset($m['min']) ? (float)$m['min'] : (($rate >= 15 && $type !== 'fundraiser') ? 7.0 : 0.0); return max($c, $min);
  }
  return round($rate, 2);
}
function amb_stats($code, $m, $orders, $d) {
  $set = $d['settings'];
  $paidIds = []; $clawedIds = []; $clawList = [];
  $paidTotal = 0;
  foreach ($d['payouts'] as $p) if (($p['code'] ?? '') === $code) { $paidTotal += (float)$p['amount']; foreach (($p['orders'] ?? []) as $i) $paidIds[$i] = $p['amounts'][$i] ?? null; foreach (($p['clawed'] ?? []) as $ci) $clawedIds[$ci] = 1; }
  $hold = time() - max(21, (int)$set['hold_days']) * 86400;
  $rows = []; $claw = 0; $earned = 0; $pending = 0; $ready = 0; $count = 0;
  foreach (($orders[$code] ?? []) as $o) {
    $isPaid = array_key_exists($o['id'], $paidIds);
    $c = $o['refunded'] ? 0 : (($isPaid && $paidIds[$o['id']] !== null) ? (float)$paidIds[$o['id']] : amb_commission($o, $m, $set));
    $state = $o['refunded'] ? 'refunded' : ($isPaid ? 'paid' : (strtotime($o['at']) && strtotime($o['at']) <= $hold ? 'ready' : 'pending'));
    if (!$o['refunded']) { $count++; $earned += $c; }
    if ($o['refunded'] && $isPaid && !isset($clawedIds[$o['id']])) { $claw += (float)($paidIds[$o['id']] ?? 0); $clawList[] = $o['id']; }
    if ($state === 'pending') $pending += $c;
    if ($state === 'ready') $ready += $c;
    $rows[] = ['id' => $o['id'], 'at' => substr($o['at'], 0, 10), 'total' => $o['total'], 'commission' => $c, 'state' => $state, 'store' => $o['store']];
  }
  usort($rows, function ($a, $b) { return strcmp($b['at'], $a['at']); });
  return ['clicks' => (int)($m['clicks'] ?? 0), 'orders' => $count, 'earned' => round($earned, 2), 'paid' => round($paidTotal, 2),
          'clawback' => round($claw, 2), 'claw_ids' => $clawList, 'pending' => round($pending, 2), 'ready' => round($ready, 2), 'rows' => $rows];
}
function amb_public($m) {
  return ['code' => $m['code'], 'name' => $m['name'], 'type' => $m['type'] ?? 'ambassador', 'status' => $m['status'] ?? 'active', 'campaign' => $m['campaign'] ?? 'all', 'link' => amb_link($m['code'])];
}

$a = $_GET['a'] ?? '';
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

// ---- click + forward -------------------------------------------------------
if ($method === 'GET' && $a === 'go') {
  $code = amb_code($_GET['c'] ?? '');
  $dest = tt_site() . '/';
  $d = amb_all();
  $m = $d['list'][$code] ?? null;
  if ($m && ($m['status'] ?? 'active') === 'active') {
    tt_update(AMB_FILE, function ($d) use ($code) {
      $d = amb_norm($d);
      if (isset($d['list'][$code])) { $d['list'][$code]['clicks'] = (int)($d['list'][$code]['clicks'] ?? 0) + 1; $d['list'][$code]['last_click'] = date('c'); }
      return ['data' => $d];
    });
    $to = (($_GET['to'] ?? '') === 'swyw') ? 'say-what-you-want/' : ((($_GET['to'] ?? '') === 'custom') ? 'custom/' : '');
    $dest = tt_site() . '/' . $to . '?utm_source=ambassador&utm_medium=referral&utm_campaign=' . rawurlencode(strtolower($code));
    if (($_GET['to'] ?? '') === 'digital') { $dest = 'https://digivault-creatives.com/?utm_source=ambassador&utm_medium=referral&utm_campaign=' . rawurlencode(strtolower($code)); }
  }
  header('Cache-Control: no-store');
  header('Location: ' . $dest, true, 302);
  exit;
}

// ---- desk: list ------------------------------------------------------------
if ($method === 'GET' && $a === 'list') {
  tt_require_admin();
  $d = amb_all();
  $orders = amb_orders();
  $people = []; $tot = ['clicks' => 0, 'orders' => 0, 'earned' => 0, 'paid' => 0, 'ready' => 0, 'pending' => 0, 'sales' => 0];
  foreach ($d['list'] as $code => $m) {
    $s = amb_stats($code, $m, $orders, $d);
    foreach (['clicks','orders','earned','paid','ready','pending'] as $k) $tot[$k] += $s[$k];
    foreach (($orders[$code] ?? []) as $o) if (!$o['refunded']) $tot['sales'] += $o['total'];
    $people[] = array_merge(amb_public($m), [
      'email' => $m['email'] ?? '', 'phone' => $m['phone'] ?? '', 'pay_method' => $m['pay_method'] ?? '', 'pay_handle' => $m['pay_handle'] ?? '',
      'where' => $m['where'] ?? '', 'joined' => $m['joined'] ?? '', 'rate' => $m['rate'] ?? null, 'mode' => $m['mode'] ?? null, 'stats' => $s]);
  }
  usort($people, function ($a, $b) { return $b['stats']['earned'] <=> $a['stats']['earned'] ?: strcmp($b['joined'], $a['joined']); });
  foreach ($tot as $k => $v) $tot[$k] = round($v, 2);
  tt_json(['ok' => true, 'settings' => $d['settings'], 'people' => $people, 'totals' => $tot, 'payouts' => array_slice(array_reverse($d['payouts']), 0, 50)]);
}

if ($method !== 'POST') tt_json(['error' => 'Method not allowed'], 405);
$b = tt_body();
$a = (string)($b['a'] ?? $a);

// ---- public: join ----------------------------------------------------------
if ($a === 'join') {
  if (!empty($b['website'])) tt_json(['ok' => true, 'code' => 'THANKS']);   // honeypot
  $d0 = amb_all();
  if (empty($d0['settings']['open'])) tt_json(['error' => 'Sign-ups are paused right now. Please check back soon.'], 403);
  $name = tt_clean($b['name'] ?? '', 80);
  $email = strtolower(tt_clean($b['email'] ?? '', 120));
  $phone = tt_clean($b['phone'] ?? '', 30);
  $code = amb_code($b['code'] ?? '');
  $pm = in_array(($b['pay_method'] ?? ''), ['CashApp', 'PayPal'], true) ? $b['pay_method'] : 'CashApp';
  $ph = tt_clean($b['pay_handle'] ?? '', 120);
  $where = tt_clean($b['where'] ?? '', 60);
  $type = (($b['type'] ?? '') === 'fundraiser') ? 'fundraiser' : 'ambassador';
  $org = tt_clean($b['org'] ?? '', 120);
  $camp = in_array(($b['campaign'] ?? ''), ['urban','swyw','digital','academy','all'], true) ? $b['campaign'] : 'all';
  if (mb_strlen($name) < 2) tt_json(['error' => 'Please enter your name.'], 400);
  if (!filter_var($email, FILTER_VALIDATE_EMAIL)) tt_json(['error' => 'Please enter a real email address.'], 400);
  if (strlen($code) < 3) tt_json(['error' => 'Pick a code with at least 3 letters or numbers, like MARIA.'], 400);
  if ($ph === '') tt_json(['error' => 'Please enter your CashApp $tag or PayPal email so we can pay you.'], 400);
  if (empty($b['agree_ad']) || empty($b['agree_age'])) tt_json(['error' => 'Please check both boxes to join.'], 400);
  $reserved = ['ADMIN','DESK','TEST','STORE','SHOP','THREADEDTRUTHS','THREADED','TRUTHS','SUPPORT','OWNER','STAFF','FREE','SALE','THANKS'];
  if (in_array($code, $reserved, true)) tt_json(['error' => 'That code is reserved. Please pick another one.'], 400);
  $key = bin2hex(random_bytes(12));
  $ip = tt_ipkey();
  $res = tt_update(AMB_FILE, function ($d) use ($code, $email, $name, $phone, $pm, $ph, $where, $type, $org, $key, $ip) {
    $d = amb_norm($d);
    $now = time();
    $hits = array_values(array_filter($d['rl'][$ip] ?? [], function ($t) use ($now) { return $t > $now - 3600; }));
    if (count($hits) >= 5) return ['data' => $d, 'result' => ['error' => 'Too many sign-ups from here. Please try again in an hour.']];
    foreach ($d['list'] as $m) if (strtolower($m['email'] ?? '') === $email) return ['data' => $d, 'result' => ['error' => 'This email already has a code: ' . $m['code'] . '. Check your email for your private page link, or contact us.']];
    if (isset($d['list'][$code])) return ['data' => $d, 'result' => ['error' => 'That code is taken. Try adding a number, like ' . $code . '2.']];
    $hits[] = $now; $d['rl'][$ip] = $hits;
    foreach ($d['rl'] as $k => $v) if (!array_filter($v, function ($t) use ($now) { return $t > $now - 3600; })) unset($d['rl'][$k]);
    $d['list'][$code] = ['code' => $code, 'name' => $name, 'email' => $email, 'phone' => $phone, 'pay_method' => $pm, 'pay_handle' => $ph,
      'where' => $where, 'campaign' => $camp, 'type' => $type, 'org' => $org, 'status' => 'active', 'joined' => date('c'), 'clicks' => 0, 'key' => hash('sha256', $key)];
    return ['data' => $d, 'result' => ['ok' => true]];
  });
  if (!empty($res['error'])) tt_json(['error' => $res['error']], 400);
  $link = amb_link($code);
  $page = tt_site() . '/share/?c=' . $code . '&k=' . $key;
  $first = explode(' ', $name)[0];
  if (tt_autoreply_ok($email, 'ambassador', 2)) @tt_mail($email, 'Welcome to Urban Canvas Ambassadors, ' . $first . '!',
    "Welcome to the team, $first!\n\nYour code: $code\nYour link: $link\n\nYour private page (stats, today's post, payouts):\n$page\nKeep this link private. It's how you see your earnings.\n\nHow to earn:\n1. Open your private page and tap today's post.\n2. Share it. Your link is already in the words.\n3. Add #ad or #ambassador to every post.\n4. Every paid order through your link earns you money. Payouts go out every Friday.\n\nQuestions? Reply to this email or call 352-931-3768.\n\nUrban Canvas Co.\nBuilt By Faith. Excellence Is A Habit.");
  @tt_notify('New ambassador: ' . $name . ' (' . $code . ')', "Name: $name\nEmail: $email\nPhone: $phone\nCode: $code\nType: $type" . ($org ? "\nGroup: $org" : '') . "\nPaid by: $pm $ph\nShares on: $where\n\nSee them in the Command Center, Ambassadors tab.");
  tt_json(['ok' => true, 'code' => $code, 'key' => $key, 'link' => $link, 'name' => $name]);
}

// ---- public: my stats ------------------------------------------------------
if ($a === 'me') {
  $code = amb_code($b['code'] ?? '');
  $key = (string)($b['key'] ?? '');
  $d = amb_all();
  $m = $d['list'][$code] ?? null;
  if (!$m || $key === '' || !hash_equals((string)($m['key'] ?? ''), hash('sha256', $key))) tt_json(['error' => 'That private link is not valid. Please use the link in your welcome email.'], 403);
  $s = amb_stats($code, $m, amb_orders(), $d);
  foreach ($s['rows'] as &$r) unset($r['id']); unset($r);
  $set = $d['settings'];
  $type = $m['type'] ?? 'ambassador';
  tt_json(['ok' => true, 'me' => amb_public($m) + ['pay_method' => $m['pay_method'] ?? '', 'pay_handle' => $m['pay_handle'] ?? ''], 'stats' => $s,
    'rate' => ['rate' => $m['rate'] ?? ($type === 'fundraiser' ? $set['fund_rate'] : $set['rate']), 'mode' => $m['mode'] ?? ($type === 'fundraiser' ? $set['fund_mode'] : $set['mode'])],
    'posts' => array_values(array_filter($d['posts'] ?? [], function ($p) use ($code) { return ($p['code'] ?? '') === $code; })), 'min_payout' => $set['min_payout'], 'hold_days' => $set['hold_days']]);
}

if ($a === 'post') {   // ambassador checks in a post
  $code = amb_code($b['code'] ?? '');
  $key = (string)($b['key'] ?? '');
  $d = amb_all();
  $m = $d['list'][$code] ?? null;
  if (!$m || $key === '' || !hash_equals((string)($m['key'] ?? ''), hash('sha256', $key))) tt_json(['error' => 'That private link is not valid.'], 403);
  $url = trim((string)($b['url'] ?? ''));
  if (!preg_match('#^https?://[^\s]{6,300}$#i', $url)) tt_json(['error' => 'Please paste the full link to your post (starting with https://).'], 400);
  $plat = tt_clean((string)($b['platform'] ?? ''), 30);
  $pid = bin2hex(random_bytes(6));
  tt_update(AMB_FILE, function ($d) use ($code, $url, $plat, $pid) {
    $d = amb_norm($d);
    if (!isset($d['posts']) || !is_array($d['posts'])) $d['posts'] = [];
    foreach ($d['posts'] as $p) if (($p['code'] ?? '') === $code && ($p['url'] ?? '') === $url) return ['data' => $d, 'result' => false];
    $d['posts'][] = ['id' => $pid, 'code' => $code, 'url' => $url, 'platform' => $plat, 'at' => date('c'), 'status' => 'pending'];
    if (count($d['posts']) > 5000) $d['posts'] = array_slice($d['posts'], -5000);
    return ['data' => $d, 'result' => true];
  });
  tt_json(['ok' => true]);
}

// ---- desk actions ----------------------------------------------------------
tt_require_admin();

if ($a === 'posts') {
  $d = amb_all();
  tt_json(['ok' => true, 'posts' => array_slice(array_reverse($d['posts'] ?? []), 0, 300)]);
}
if ($a === 'postreview') {
  $pid = preg_replace('/[^a-f0-9]/', '', (string)($b['id'] ?? ''));
  $st = in_array(($b['status'] ?? ''), ['approved', 'rejected'], true) ? $b['status'] : '';
  if ($pid === '' || $st === '') tt_json(['error' => 'Bad request.'], 400);
  tt_update(AMB_FILE, function ($d) use ($pid, $st, $b) {
    $d = amb_norm($d);
    foreach (($d['posts'] ?? []) as $i => $p) if (($p['id'] ?? '') === $pid) { $d['posts'][$i]['status'] = $st; $d['posts'][$i]['note'] = tt_clean((string)($b['note'] ?? ''), 120); $d['posts'][$i]['reviewed'] = date('c'); }
    return ['data' => $d];
  });
  tt_json(['ok' => true]);
}

if ($a === 'settings') {
  $res = tt_update(AMB_FILE, function ($d) use ($b) {
    $d = amb_norm($d); $s = $d['settings'];
    if (isset($b['rate'])) $s['rate'] = max(0, min(100, (float)$b['rate']));
    if (isset($b['mode'])) $s['mode'] = $b['mode'] === 'percent' ? 'percent' : 'flat';
    if (isset($b['fund_rate'])) $s['fund_rate'] = max(0, min(100, (float)$b['fund_rate']));
    if (isset($b['fund_mode'])) $s['fund_mode'] = $b['fund_mode'] === 'flat' ? 'flat' : 'percent';
    if (isset($b['min_payout'])) $s['min_payout'] = max(0, (float)$b['min_payout']);
    if (isset($b['hold_days'])) $s['hold_days'] = max(0, min(60, (int)$b['hold_days']));
    if (isset($b['open'])) $s['open'] = (bool)$b['open'];
    $d['settings'] = $s;
    return ['data' => $d, 'result' => $s];
  });
  tt_json(['ok' => true, 'settings' => $res]);
}

if ($a === 'status' || $a === 'rate') {
  $code = amb_code($b['code'] ?? '');
  $res = tt_update(AMB_FILE, function ($d) use ($code, $b, $a) {
    $d = amb_norm($d);
    if (!isset($d['list'][$code])) return ['data' => $d, 'result' => false];
    if ($a === 'status') $d['list'][$code]['status'] = (($b['status'] ?? '') === 'paused') ? 'paused' : 'active';
    if ($a === 'rate') {
      $d['list'][$code]['rate'] = ($b['rate'] ?? '') === '' ? null : max(0, min(100, (float)$b['rate']));
      $d['list'][$code]['mode'] = in_array(($b['mode'] ?? ''), ['flat', 'percent'], true) ? $b['mode'] : null;
      if (isset($b['type'])) $d['list'][$code]['type'] = $b['type'] === 'fundraiser' ? 'fundraiser' : 'ambassador';
    }
    return ['data' => $d, 'result' => true];
  });
  if (!$res) tt_json(['error' => 'Code not found.'], 404);
  tt_json(['ok' => true]);
}

if ($a === 'add') {   // owner adds someone by hand (church, school, family)
  $code = amb_code($b['code'] ?? '');
  $name = tt_clean($b['name'] ?? '', 80);
  if (strlen($code) < 3 || mb_strlen($name) < 2) tt_json(['error' => 'Name and a 3+ letter code are needed.'], 400);
  $key = bin2hex(random_bytes(12));
  $ok = tt_update(AMB_FILE, function ($d) use ($code, $name, $b, $key) {
    $d = amb_norm($d);
    if (isset($d['list'][$code])) return ['data' => $d, 'result' => false];
    $d['list'][$code] = ['code' => $code, 'name' => $name, 'email' => strtolower(tt_clean($b['email'] ?? '', 120)), 'phone' => tt_clean($b['phone'] ?? '', 30),
      'pay_method' => in_array(($b['pay_method'] ?? ''), ['CashApp', 'PayPal', 'Check'], true) ? $b['pay_method'] : 'CashApp', 'pay_handle' => tt_clean($b['pay_handle'] ?? '', 120),
      'where' => 'Added by owner', 'type' => (($b['type'] ?? '') === 'fundraiser') ? 'fundraiser' : 'ambassador', 'org' => tt_clean($b['org'] ?? '', 120),
      'status' => 'active', 'joined' => date('c'), 'clicks' => 0, 'key' => hash('sha256', $key)];
    return ['data' => $d, 'result' => true];
  });
  if (!$ok) tt_json(['error' => 'That code is taken.'], 400);
  tt_json(['ok' => true, 'code' => $code, 'link' => amb_link($code), 'page' => tt_site() . '/share/?c=' . $code . '&k=' . $key]);
}

if ($a === 'paid') {   // record a payout of everything currently "ready"
  $code = amb_code($b['code'] ?? '');
  $d = amb_all();
  $m = $d['list'][$code] ?? null;
  if (!$m) tt_json(['error' => 'Code not found.'], 404);
  $s = amb_stats($code, $m, amb_orders(), $d);
  $ids = []; $amts = []; $amt = 0;
  foreach ($s['rows'] as $r) if ($r['state'] === 'ready') { $ids[] = $r['id']; $amts[$r['id']] = $r['commission']; $amt += $r['commission']; }
  if (!$ids) tt_json(['error' => 'Nothing is ready to pay yet.'], 400);
  $claw = (float)($s['clawback'] ?? 0); $amt = round($amt - $claw, 2); if ($amt <= 0) tt_json(['error' => 'Nothing to pay: refunds of $' . number_format($claw, 2) . ' are still owed back.'], 400);
  tt_update(AMB_FILE, function ($d) use ($code, $ids, $amts, $amt, $m, $b, $s) {
    $d = amb_norm($d);
    $d['payouts'][] = ['code' => $code, 'amount' => $amt, 'clawback' => round((float)($s['clawback'] ?? 0), 2), 'clawed' => ($s['claw_ids'] ?? []), 'orders' => $ids, 'amounts' => $amts, 'at' => date('c'), 'method' => $m['pay_method'] ?? '', 'to' => $m['pay_handle'] ?? '', 'note' => tt_clean($b['note'] ?? '', 120)];
    return ['data' => $d];
  });
  tt_json(['ok' => true, 'amount' => $amt, 'orders' => count($ids)]);
}

tt_json(['error' => 'Unknown action'], 400);
