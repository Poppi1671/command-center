<?php
// 3G's Vitals Lite - settings, analytics, reviews, leads. Public: cfg, ev, review, reviews, lead. Admin (desk key): admin, save, review_set, leads
require_once __DIR__ . '/svc_lib.php';
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Headers: Content-Type, X-TT-Key');
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') { http_response_code(204); exit; }
$D = __DIR__ . '/data/vitals';
if (!is_dir($D)) { @mkdir($D, 0750, true); }
if (!is_file($D . '/.htaccess')) { @file_put_contents($D . '/.htaccess', "Require all denied\nDeny from all\n"); }
function vj($p, $d) { if (!is_file($p)) return $d; $x = json_decode(file_get_contents($p), true); return is_array($x) ? $x : $d; }
function vs($p, $d) { file_put_contents($p, json_encode($d, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE), LOCK_EX); }
function vclean($s, $n) { $s = trim(strip_tags((string)$s)); return mb_substr($s, 0, $n); }
function vlimit($D, $key, $max) {
  $f = $D . '/rl-' . md5($key . date('YmdH')) . '.txt';
  $c = is_file($f) ? (int)file_get_contents($f) : 0;
  if ($c >= $max) return false;
  @file_put_contents($f, (string)($c + 1), LOCK_EX);
  foreach (glob($D . '/rl-*.txt') ?: [] as $o) { if (filemtime($o) < time() - 7200) @unlink($o); }
  return true;
}
$in = json_decode(file_get_contents('php://input'), true);
if (!is_array($in)) $in = [];
$a = $_GET['a'] ?? ($in['a'] ?? '');
$ip = $_SERVER['REMOTE_ADDR'] ?? '0';
$TOOLS = ['shipbar','trust','countdown','sticky','lowstock','bundle','wishlist','popup_email','popup_exit','reviews','recent','backinstock','social','spin','carttimer','volume','bogo','tabmsg','favdot'];
function vdefault() {
  return ['tools' => [
    'shipbar' => ['on' => false, 'threshold' => 75, 'text' => 'You are {left} away from FREE shipping', 'done' => 'You unlocked FREE shipping'],
    'trust' => ['on' => false, 'items' => ['Secure checkout', 'Made to order in Florida', 'Easy returns', 'Built By Faith']],
    'countdown' => ['on' => false, 'label' => 'Sale ends in', 'ends' => '', 'daily' => true],
    'sticky' => ['on' => false, 'label' => 'Add to cart'],
    'lowstock' => ['on' => false, 'text' => 'Only {n} left at this price', 'n' => 6],
    'bundle' => ['on' => false, 'title' => 'Add a matching piece and save', 'discount' => 10, 'items' => []],
    'wishlist' => ['on' => false],
    'popup_email' => ['on' => false, 'title' => 'Join the Kingdom', 'text' => 'Get new drops and member offers.', 'code' => '', 'delay' => 20],
    'popup_exit' => ['on' => false, 'title' => 'Before you go', 'text' => 'Get a reminder for your cart.', 'code' => ''],
    'reviews' => ['on' => false, 'title' => 'What customers say'],
    'recent' => ['on' => false, 'text' => '{name} from {place} bought {item}', 'days' => 14, 'delay' => 12],
    'backinstock' => ['on' => false, 'title' => 'Sold out? Get notified when it is back', 'text' => 'Leave your email and we will tell you the moment it is back.'],
    'social' => ['on' => false, 'text' => 'Join our community', 'items' => [['name' => 'Facebook', 'count' => '', 'url' => ''], ['name' => 'Instagram', 'count' => '', 'url' => '']]]
 , 'spin' => ['on' => false, 'title' => 'Spin to win', 'text' => 'Spin once for a member offer.', 'delay' => 15, 'prizes' => [['label' => '10% OFF', 'code' => ''], ['label' => '15% OFF', 'code' => ''], ['label' => 'FREE SHIPPING', 'code' => ''], ['label' => '5% OFF', 'code' => '']]], 'carttimer' => ['on' => false, 'minutes' => 10, 'text' => 'Your cart is saved for {t}', 'ended' => 'Still available - check out now'], 'volume' => ['on' => false, 'title' => 'Buy more, save more', 'code' => '', 'tiers' => [['qty' => 2, 'pct' => 10], ['qty' => 3, 'pct' => 15]]], 'bogo' => ['on' => false, 'title' => 'Buy one, get one', 'text' => 'Buy 2 and get 50% off the second', 'code' => ''], 'tabmsg' => ['on' => false, 'text' => 'Your cart is waiting - come back!'], 'favdot' => ['on' => false] ], 'sites' => new stdClass()];
}
function vcfg($D) { $d = vdefault(); $c = vj($D . '/config.json', []); if (isset($c['tools'])) { foreach ($d['tools'] as $k => $v) { if (isset($c['tools'][$k]) && is_array($c['tools'][$k])) $d['tools'][$k] = array_merge($v, $c['tools'][$k]); } } if (isset($c['sites']) && $c['sites']) $d['sites'] = $c['sites']; return $d; }
if ($a === 'cfg') {
  $c = vcfg($D); $site = vclean($_GET['site'] ?? '', 80); $off = [];
  $sts = (array)($c['sites'] ?? []); if ($site && isset($sts[$site]['off']) && is_array($sts[$site]['off'])) $off = $sts[$site]['off'];
  /* Per-site tool sets (11/26): data/vitals/sites-override.json gives a store its own tools and settings. Not touched by the Command Center Save. */
  $ov = vj($D . '/sites-override.json', []);
  if ($site && isset($ov[$site]['tools']) && is_array($ov[$site]['tools'])) {
    $dt = vdefault()['tools']; $out = [];
    foreach ($ov[$site]['tools'] as $k => $v) { if (isset($dt[$k]) && is_array($v)) { $m = array_merge($dt[$k], $v); if (!empty($m['on'])) $out[$k] = $m; } }
    header('Cache-Control: public, max-age=60');
    tt_json(['ok' => true, 'tools' => $out]);
  }
  $out = [];
  foreach ($c['tools'] as $k => $v) { if (!empty($v['on']) && !in_array($k, $off)) $out[$k] = $v; }
  header('Cache-Control: public, max-age=60');
  tt_json(['ok' => true, 'tools' => $out]);
}
if ($a === 'ev') {
  if (!vlimit($D, 'ev' . $ip, 400)) { http_response_code(204); exit; }
  $t = vclean($in['tool'] ?? '', 20); $e = vclean($in['ev'] ?? '', 20); $s = vclean($in['site'] ?? '', 80);
  if (!in_array($t, $TOOLS) || !$e) { http_response_code(204); exit; }
  @file_put_contents($D . '/events-' . date('Ym') . '.jsonl', json_encode(['t' => time(), 's' => $s, 'k' => $t, 'e' => $e]) . "\n", FILE_APPEND | LOCK_EX);
  http_response_code(204); exit;
}
if ($a === 'review') {
  if (!empty($in['website'])) { tt_json(['ok' => true]); }
  if (!vlimit($D, 'rv' . $ip, 5)) tt_json(['ok' => false, 'error' => 'Too many tries. Please try later.'], 429);
  $r = (int)($in['rating'] ?? 0); $txt = vclean($in['text'] ?? '', 800); $nm = vclean($in['name'] ?? '', 60);
  if ($r < 1 || $r > 5 || strlen($txt) < 5 || !$nm) tt_json(['ok' => false, 'error' => 'Please add your name, a star rating and a few words.'], 400);
  $all = vj($D . '/reviews.json', []);
  $all[] = ['id' => bin2hex(random_bytes(6)), 'site' => vclean($in['site'] ?? '', 80), 'product' => vclean($in['product'] ?? '', 120), 'name' => $nm, 'rating' => $r, 'text' => $txt, 'status' => 'pending', 'ts' => time()];
  vs($D . '/reviews.json', array_slice($all, -2000));
  tt_json(['ok' => true, 'msg' => 'Thank you. Your review will show after it is approved.']);
}
if ($a === 'reviews') {
  $site = vclean($_GET['site'] ?? '', 80); $prod = vclean($_GET['product'] ?? '', 120); $out = []; $sum = 0; $n = 0;
  foreach (vj($D . '/reviews.json', []) as $r) {
    if (($r['status'] ?? '') !== 'approved') continue;
    if ($site && ($r['site'] ?? '') !== $site) continue;
    if ($prod && ($r['product'] ?? '') !== $prod) continue;
    $n++; $sum += (int)$r['rating']; $out[] = ['name' => $r['name'], 'rating' => $r['rating'], 'text' => $r['text'], 'ts' => $r['ts']];
  }
  header('Cache-Control: public, max-age=60');
  tt_json(['ok' => true, 'count' => $n, 'avg' => $n ? round($sum / $n, 1) : 0, 'reviews' => array_slice(array_reverse($out), 0, 20)]);
}
if ($a === 'lead') {
  if (!vlimit($D, 'ld' . $ip, 8)) tt_json(['ok' => false], 429);
  $em = vclean($in['email'] ?? '', 120);
  if (!filter_var($em, FILTER_VALIDATE_EMAIL)) tt_json(['ok' => false, 'error' => 'Please enter a valid email.'], 400);
  $all = vj($D . '/leads.json', []);
  $all[] = ['email' => $em, 'kind' => vclean($in['kind'] ?? 'popup', 20), 'site' => vclean($in['site'] ?? '', 80), 'product' => vclean($in['product'] ?? '', 120), 'ts' => time()];
  vs($D . '/leads.json', array_slice($all, -5000));
  tt_json(['ok' => true]);
}
if ($a === 'recent') { try {
  $od = ''; foreach ([function_exists('tt_cfg') && tt_cfg('TT_DATA') ? rtrim(tt_cfg('TT_DATA'), '/') : '', dirname(__DIR__, 2) . '/tt_data', __DIR__ . '/data'] as $cd) { if ($cd !== '' && is_dir($cd . '/orders')) { $od = $cd . '/orders'; break; } } $out = []; $site = preg_replace('/[^a-z0-9.\-]/', '', strtolower($_GET['site'] ?? ''));
  $cfg = vcfg($D); $days = max(1, (int)(($cfg['tools']['recent']['days'] ?? 14)));
  if (empty($cfg['tools']['recent']['on'])) tt_json(['ok' => true, 'orders' => []]);   // 12/07/2026 audit: share buyers only when the owner turned the widget on
  $fl = ($od !== '' && is_dir($od)) ? glob($od . '/*.json') : [];
  usort($fl, function ($x, $y) { return filemtime($y) <=> filemtime($x); });
  foreach (array_slice($fl, 0, 60) as $f) {
    $o = json_decode(@file_get_contents($f), true); if (!is_array($o)) continue;
    if (!empty($o['test']) || !empty($o['refunded'])) continue;   // 12/07/2026: the webhook saves test as true, not '1'
    $t = strtotime($o['paid_at'] ?? ($o['created'] ?? '')); if (!$t || $t < time() - $days * 86400) continue;
    $nm = trim(explode(' ', trim($o['customer']['name'] ?? ''))[0]); if ($nm === '') continue;
    $st = $o['ship_to'] ?? []; $city = is_array($st) ? ($st['city'] ?? ($st['address']['city'] ?? '')) : '';
    $it = $o['items'][0] ?? []; $item = is_array($it) ? ($it['name'] ?? ($it['title'] ?? '')) : '';
    if ($item === '') continue;
    $out[] = ['name' => vclean($nm, 20), 'place' => vclean($city, 30), 'item' => vclean($item, 60), 'ago' => max(1, (int)((time() - $t) / 60))];
    if (count($out) >= 8) break;
  }
  tt_json(['ok' => true, 'orders' => $out]);
} catch (Throwable $e) { tt_json(['ok' => false, 'err' => $e->getMessage()]); } }
if ($a === 'notify') {
  $em = strtolower(vclean($in['email'] ?? '', 120));
  if (!filter_var($em, FILTER_VALIDATE_EMAIL)) tt_json(['ok' => false, 'error' => 'Enter a valid email'], 400);
  if (!empty($in['website'])) tt_json(['ok' => true]);
  $all = vj($D . '/notify.json', []);
  $all[] = ['email' => $em, 'site' => vclean($in['site'] ?? '', 80), 'product' => vclean($in['product'] ?? '', 120), 'ts' => time()];
  vs($D . '/notify.json', array_slice($all, -5000));
  tt_json(['ok' => true]);
}
tt_require_admin();
if ($a === 'admin') {
  $stats = []; $since = time() - 30 * 86400;
  foreach ([date('Ym'), date('Ym', strtotime('-1 month'))] as $m) {
    $f = $D . '/events-' . $m . '.jsonl';
    if (!is_file($f)) continue;
    foreach (file($f, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $ln) {
      $e = json_decode($ln, true);
      if (!$e || $e['t'] < $since) continue;
      $stats[$e['k']][$e['e']] = ($stats[$e['k']][$e['e']] ?? 0) + 1;
      $stats['_site'][$e['s']][$e['k']] = ($stats['_site'][$e['s']][$e['k']] ?? 0) + 1;
    }
  }
  $rv = vj($D . '/reviews.json', []); $ld = vj($D . '/leads.json', []);
  tt_json(['ok' => true, 'cfg' => vcfg($D), 'stats' => $stats, 'reviews' => array_slice(array_reverse($rv), 0, 200), 'leads' => count($ld)]);
}
if ($a === 'save') {
  $c = $in['cfg'] ?? null;
  if (!is_array($c) || !isset($c['tools'])) tt_json(['ok' => false, 'error' => 'bad config'], 400);
  $d = vdefault(); $clean = ['tools' => [], 'sites' => (isset($c['sites']) && is_array($c['sites'])) ? $c['sites'] : new stdClass()];
  foreach ($d['tools'] as $k => $v) { $clean['tools'][$k] = isset($c['tools'][$k]) && is_array($c['tools'][$k]) ? array_merge($v, $c['tools'][$k]) : $v; }
  vs($D . '/config.json', $clean);
  tt_json(['ok' => true]);
}
if ($a === 'review_set') {
  $id = vclean($in['id'] ?? '', 20); $st = in_array($in['status'] ?? '', ['approved', 'hidden', 'pending', 'delete']) ? $in['status'] : 'pending';
  $all = vj($D . '/reviews.json', []); $out = [];
  foreach ($all as $r) { if (($r['id'] ?? '') === $id) { if ($st === 'delete') continue; $r['status'] = $st; } $out[] = $r; }
  vs($D . '/reviews.json', $out);
  tt_json(['ok' => true]);
}
if ($a === 'leads') { tt_json(['ok' => true, 'leads' => array_reverse(vj($D . '/leads.json', []))]); }
tt_json(['ok' => false, 'error' => 'unknown'], 400);
