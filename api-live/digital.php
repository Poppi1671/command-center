<?php
/* Crown Digital Store: sell ebooks, courses, journals and other digital products.
   Paid: Stripe Checkout, then the payment is checked with Stripe before any download link is made.
   Free (lead magnet): email in, download link out, and the person lands in the Outreach Engine contacts.
   Files live in the private data folder, never in public_html. Products are managed in Crown Publish. */
declare(strict_types=1);
error_reporting(E_ALL & ~E_DEPRECATED);
ini_set('display_errors', '0');
require __DIR__ . '/_lib.php';
date_default_timezone_set('America/New_York');

$DD = tt_data_dir() . '/digital';
if (!is_dir("$DD/files")) @mkdir("$DD/files", 0750, true);

function dload(string $n, $def = []) { global $DD; $f = "$DD/$n.json"; if (!is_file($f)) return $def; $j = json_decode((string)file_get_contents($f), true); return is_array($j) ? $j : $def; }
function dsave(string $n, $v): void { global $DD; $f = "$DD/$n.json"; $t = $f . '.tmp' . getmypid(); file_put_contents($t, json_encode($v, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE)); rename($t, $f); }
function dlock(callable $fn) { global $DD; $h = fopen("$DD/lock", 'c'); flock($h, LOCK_EX); try { return $fn(); } finally { flock($h, LOCK_UN); fclose($h); } }
function h($s): string { return htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8'); }
function self_url(): string { $s = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http'; return $s . '://' . ($_SERVER['HTTP_HOST'] ?? 'localhost') . strtok($_SERVER['REQUEST_URI'] ?? '/api/digital.php', '?'); }
function money(int $c): string { return '$' . number_format($c / 100, 2); }
function product(string $id): ?array { $p = dload('products'); $id = preg_replace('/[^a-f0-9]/', '', $id); return isset($p[$id]) && !empty($p[$id]['active']) ? $p[$id] : null; }
function newToken(array $prod, string $email, string $how, string $ref = ''): string {
  return dlock(function () use ($prod, $email, $how, $ref) {
    $t = dload('tokens');
    if ($ref !== '') foreach ($t as $k => $x) if (($x['ref'] ?? '') === $ref) return $k; // same purchase, same link
    $k = bin2hex(random_bytes(20));
    $t[$k] = ['p' => $prod['id'], 'email' => $email, 'how' => $how, 'ref' => $ref, 'exp' => time() + 14 * 86400, 'left' => 10, 'at' => time()];
    dsave('tokens', $t); return $k;
  });
}
function addLead(string $email, string $first, array $prod): void { // into the Outreach Engine contacts
  $f = tt_data_dir() . '/oe/contacts.json'; if (!is_dir(dirname($f))) return;
  $h = fopen(dirname($f) . '/contacts.lock', 'c'); flock($h, LOCK_EX);
  $c = is_file($f) ? (json_decode((string)file_get_contents($f), true) ?: []) : [];
  $biz = preg_replace('/[^A-Za-z0-9_-]/', '', (string)($prod['biz'] ?? 'BA')) ?: 'BA'; $tag = 'download:' . substr(preg_replace('/[^a-z0-9]+/', '-', strtolower($prod['title'])), 0, 30);
  $found = false; foreach ($c as &$x) if (strtolower($x['email'] ?? '') === $email && ($x['biz'] ?? '') === $biz) { $found = true; if (!in_array($tag, $x['tags'] ?? [], true)) $x['tags'][] = $tag; $x['upd'] = time(); } unset($x);
  if (!$found) $c[] = ['id' => bin2hex(random_bytes(8)), 'biz' => $biz, 'email' => $email, 'first' => mb_substr($first, 0, 60), 'org' => '', 'city' => '', 'tags' => ['signup', $tag], 'status' => 'new', 'src' => 'free download', 'conf' => 'opt-in', 'add' => time(), 'upd' => time()];
  $tmp = $f . '.tmp' . getmypid(); file_put_contents($tmp, json_encode($c, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE)); rename($tmp, $f);
  flock($h, LOCK_UN); fclose($h);
}
function sendLink(string $email, array $prod, string $tok): void {
  $u = self_url() . '?a=dl&t=' . $tok;
  tt_mail($email, 'Your download: ' . $prod['title'], "Thank you!\n\nHere is your download for \"" . $prod['title'] . "\":\n$u\n\nThe link works for 14 days (up to 10 downloads). Save the file to your device.\n\nQuestions? Just reply to this email.\n\nDr. Robert D. Graham\nExcellence Is A Habit", 'Dr. Robert D. Graham');
}
function page(string $title, string $body): void {
  header('Content-Type: text/html; charset=utf-8'); header('Cache-Control: no-store');
  echo '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' . h($title) . '</title><style>
:root{--ink:#14110F;--gold:#C9A24E;--cream:#F7F2E8;--mut:#5d5a55;--buy:#22C55E}
*{box-sizing:border-box}body{margin:0;background:var(--cream);color:var(--ink);font:18px/1.55 system-ui,-apple-system,Segoe UI,sans-serif;padding:0 16px}
.wrap{max-width:980px;margin:0 auto;padding:28px 0 60px}.top{font:700 15px Georgia,serif;letter-spacing:.08em;color:var(--gold);text-transform:uppercase;margin-bottom:18px}
.grid{display:grid;grid-template-columns:minmax(0,380px) minmax(0,1fr);gap:32px;align-items:start}@media(max-width:760px){.grid{grid-template-columns:1fr}}
.cover{width:100%;border-radius:10px;box-shadow:0 14px 40px rgba(0,0,0,.25);background:#fff}
h1{font:800 34px/1.15 Georgia,serif;margin:0 0 8px;text-wrap:balance}.subt{font:italic 19px Georgia,serif;color:var(--mut);margin:0 0 16px}
.price{font:800 30px Georgia,serif;margin:14px 0}.desc{margin:0 0 18px}.desc ul{padding-left:22px}
.buy{display:block;width:100%;text-align:center;background:var(--buy);color:#0F1A12;border:2px solid var(--ink);border-radius:999px;font:800 21px system-ui;padding:16px;cursor:pointer;text-decoration:none}
.gold{background:var(--gold);color:var(--ink)}input{width:100%;padding:14px;border:1.5px solid #cdbf9f;border-radius:12px;font:inherit;margin:6px 0}
.seals{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:14px;font-size:13px;text-align:center;color:var(--mut)}.seals div{border:1px solid #d9cdb2;border-radius:10px;padding:8px 4px;background:#fff}
.card{background:#fff;border:1px solid #e3d8c2;border-radius:16px;padding:22px}.shop{display:grid;gap:18px;grid-template-columns:repeat(auto-fill,minmax(230px,1fr))}.shop a{color:inherit;text-decoration:none}.shop b{display:block;font:700 18px Georgia,serif;margin-top:8px}
.small{font-size:14px;color:var(--mut)}
</style></head><body><div class="wrap">' . $body . '</div></body></html>'; exit;
}

$a = $_GET['a'] ?? 'shop';

if ($a === 'cover') { $p = product((string)($_GET['p'] ?? '')); if (!$p || empty($p['cover']) || !is_file("$DD/files/" . $p['cover'])) { http_response_code(404); exit; } $f = "$DD/files/" . $p['cover']; header('Content-Type: ' . (preg_match('/\.png$/', $f) ? 'image/png' : 'image/jpeg')); header('Cache-Control: public, max-age=86400'); readfile($f); exit; }

if ($a === 'shop') {
  $all = array_filter(dload('products'), fn($x) => !empty($x['active']));
  usort($all, fn($x, $y) => ($y['add'] ?? 0) <=> ($x['add'] ?? 0));
  $cards = ''; foreach ($all as $p) $cards .= '<a href="?a=page&p=' . h($p['id']) . '"><img class="cover" src="?a=cover&p=' . h($p['id']) . '" alt="' . h($p['title']) . ' cover" loading="lazy"><b>' . h($p['title']) . '</b><span class="small">' . ($p['price'] > 0 ? money((int)$p['price']) : 'Free download') . '</span></a>';
  page('Digital Library', '<div class="top">The Blueprint Academy · Digital Library</div><h1>Guides, journals and courses</h1><p class="subt">Instant download. Built to help you take action.</p>' . ($cards ? '<div class="shop">' . $cards . '</div>' : '<p>New products are coming soon.</p>'));
}

if ($a === 'page') {
  $p = product((string)($_GET['p'] ?? '')); if (!$p) { http_response_code(404); page('Not found', '<h1>This product is not available.</h1><p><a href="?a=shop">See all products</a></p>'); }
  $free = (int)$p['price'] <= 0; $err = isset($_GET['e']) ? '<p style="color:#B3261E;font-weight:700">' . h((string)$_GET['e']) . '</p>' : '';
  $form = $free
    ? '<form method="post" action="?a=free">' . $err . '<input type="hidden" name="p" value="' . h($p['id']) . '"><input name="first" placeholder="First name" autocomplete="given-name"><input name="email" type="email" required placeholder="Email address" autocomplete="email"><input name="website_hp" style="display:none" tabindex="-1" autocomplete="off"><button class="buy gold">Send me the free download</button><p class="small">We will email you the link. You can unsubscribe anytime.</p></form>'
    : '<form method="post" action="?a=buy">' . $err . '<input type="hidden" name="p" value="' . h($p['id']) . '"><button class="buy">Buy now · ' . money((int)$p['price']) . '</button></form><div class="seals"><div><b>Instant</b><br>download</div><div><b>Secure</b><br>Stripe checkout</div><div><b>Yours</b><br>to keep</div></div>';
  page($p['title'], '<div class="top">' . h($p['brand'] ?? 'The Blueprint Academy') . '</div><div class="grid"><div><img class="cover" src="?a=cover&p=' . h($p['id']) . '" alt="' . h($p['title']) . ' cover"></div><div><h1>' . h($p['title']) . '</h1>' . (!empty($p['subtitle']) ? '<p class="subt">' . h($p['subtitle']) . '</p>' : '') . '<div class="desc">' . nl2br(h($p['desc'] ?? '')) . '</div><div class="price">' . ($free ? 'Free' : money((int)$p['price'])) . '</div>' . $form . '<p class="small" style="margin-top:14px">' . h($p['format'] ?? 'PDF') . ' · instant download</p></div></div>');
}

if ($a === 'buy' && $_SERVER['REQUEST_METHOD'] === 'POST') {
  $p = product((string)($_POST['p'] ?? '')); if (!$p || (int)$p['price'] <= 0) { http_response_code(400); exit('Not available'); }
  $base = self_url();
  $params = ['mode' => 'payment', 'success_url' => $base . '?a=thanks&s={CHECKOUT_SESSION_ID}', 'cancel_url' => $base . '?a=page&p=' . $p['id'],
    'line_items' => [['quantity' => 1, 'price_data' => ['currency' => 'usd', 'unit_amount' => (int)$p['price'], 'product_data' => ['name' => mb_substr($p['title'], 0, 200), 'description' => mb_substr(($p['format'] ?? 'Digital download') . ' · instant download', 0, 200)]]]],
    'metadata' => ['digital' => $p['id'], 'kind' => 'digital'], 'payment_intent_data' => ['metadata' => ['digital' => $p['id'], 'kind' => 'digital']], 'customer_creation' => 'if_required', 'allow_promotion_codes' => 'true'];
  [$code, $res] = tt_stripe('POST', '/v1/checkout/sessions', $params);
  if ($code === 200 && !empty($res['url'])) { header('Location: ' . $res['url'], true, 303); exit; }
  error_log('Digital checkout error ' . $code . ': ' . ($res['error']['message'] ?? ''));
  header('Location: ' . $base . '?a=page&p=' . $p['id'] . '&e=' . rawurlencode('Checkout did not open. Please try again in a minute.'), true, 303); exit;
}

// ---- Digital Store Builder stores: a cart with several programs, one Stripe checkout (JSON in, JSON out)
if ($a === 'cart' && $_SERVER['REQUEST_METHOD'] === 'POST') {
  header('Content-Type: application/json; charset=utf-8'); header('Cache-Control: no-store');
  $in = json_decode((string)file_get_contents('php://input'), true); if (!is_array($in)) $in = [];
  $seen = []; $items = [];
  foreach ((array)($in['items'] ?? []) as $raw) {
    $id = preg_replace('/[^a-f0-9]/', '', (string)$raw); if ($id === '' || isset($seen[$id])) continue;
    $p = product($id); if (!$p || (int)$p['price'] <= 0) continue;
    $seen[$id] = 1; $items[] = $p; if (count($items) >= 12) break;
  }
  if (!$items) { echo json_encode(['error' => 'Your cart is empty.']); exit; }
  $back = (string)($in['back'] ?? ''); if (!preg_match('~^/[a-z0-9-]+/$~', $back)) $back = '/';
  $base = self_url(); $origin = preg_replace('~/api/digital\.php$~', '', $base);
  $li = [];
  foreach ($items as $p) $li[] = ['quantity' => 1, 'price_data' => ['currency' => 'usd', 'unit_amount' => (int)$p['price'], 'product_data' => ['name' => mb_substr($p['title'], 0, 200), 'description' => mb_substr(($p['format'] ?? 'Digital download') . ' · instant download', 0, 200)]]];
  $list = implode(',', array_keys($seen));
  $store = mb_substr(preg_replace('/[^\w .&\'-]/u', '', (string)($in['store'] ?? '')), 0, 60);
  $params = ['mode' => 'payment', 'success_url' => $base . '?a=thanks&s={CHECKOUT_SESSION_ID}&b=' . rawurlencode($back), 'cancel_url' => $origin . $back . '#shop',
    'line_items' => $li, 'metadata' => ['digital' => $list, 'kind' => 'digital', 'store' => $store], 'payment_intent_data' => ['metadata' => ['digital' => $list, 'kind' => 'digital', 'store' => $store]],
    'customer_creation' => 'if_required', 'allow_promotion_codes' => 'true'];
  [$code, $res] = tt_stripe('POST', '/v1/checkout/sessions', $params);
  if ($code === 200 && !empty($res['url'])) { echo json_encode(['url' => $res['url']]); exit; }
  error_log('Digital cart checkout error ' . $code . ': ' . ($res['error']['message'] ?? ''));
  echo json_encode(['error' => 'Checkout did not open. Please try again in a minute.']); exit;
}

if ($a === 'thanks') {
  $sid = preg_replace('/[^A-Za-z0-9_]/', '', (string)($_GET['s'] ?? ''));
  if ($sid === '') page('Thank you', '<h1>Missing order number.</h1>');
  [$code, $s] = tt_stripe('GET', '/v1/checkout/sessions/' . $sid);
  if ($code !== 200 || ($s['payment_status'] ?? '') !== 'paid' || empty($s['metadata']['digital'])) page('Payment not confirmed', '<div class="card"><h1>We could not confirm the payment yet.</h1><p>If you were charged, refresh this page in a minute. Still stuck? Reply to your Stripe receipt and we will send your file.</p></div>');
  $all = dload('products');
  $pids = array_values(array_unique(array_filter(array_map(function ($x) { return preg_replace('/[^a-f0-9]/', '', $x); }, explode(',', (string)$s['metadata']['digital'])))));
  $multi = count($pids) > 1;
  $email = strtolower((string)($s['customer_details']['email'] ?? $s['customer_email'] ?? ''));
  $back = (string)($_GET['b'] ?? ''); if (!preg_match('~^/[a-z0-9-]+/$~', $back)) $back = '';
  $got = [];
  foreach ($pids as $pid) {
    $p = $all[$pid] ?? null; if (!$p) continue;
    $ref = $multi ? $sid . '|' . $pid : $sid;   // single-item orders keep the original one-link-per-session rule
    $tok = dlock(function () use ($ref) { $t = dload('tokens'); foreach ($t as $k => $x) if (($x['ref'] ?? '') === $ref) return $k; return ''; });
    $new = false;
    if ($tok === '') {
      $tok = newToken($p, $email, 'paid', $ref); $new = true;
      $amt = $multi ? (int)$p['price'] : (int)($s['amount_total'] ?? $p['price']);
      dlock(function () use ($p, $email, $sid, $amt) { $sl = dload('sales'); $sl[] = ['p' => $p['id'], 'title' => $p['title'], 'email' => $email, 'amount' => $amt, 'session' => $sid, 'at' => time()]; dsave('sales', $sl); });
    }
    $got[] = [$p, $tok, $new];
  }
  if (!$got) page('Thank you', '<h1>Thank you!</h1><p>Your order is confirmed. Reply to your receipt and we will send your file.</p>');
  $fresh = array_values(array_filter($got, function ($g) { return $g[2]; }));
  if ($email && $fresh) {
    if (count($fresh) === 1) sendLink($email, $fresh[0][0], $fresh[0][1]);
    else {
      $lines = ''; foreach ($fresh as $g) $lines .= '- ' . $g[0]['title'] . ":\n" . self_url() . '?a=dl&t=' . $g[1] . "\n\n";
      tt_mail($email, 'Your downloads (' . count($fresh) . ' programs)', "Thank you!\n\nHere are your downloads:\n\n" . $lines . "Each link works for 14 days (up to 10 downloads). Save the files to your device.\n\nQuestions? Just reply to this email.\n\nDr. Robert D. Graham\nExcellence Is A Habit", 'Dr. Robert D. Graham');
    }
  }
  $rows = ''; foreach ($got as $g) $rows .= '<p style="margin:16px 0 6px"><b>' . h($g[0]['title']) . '</b></p><p style="margin:0"><a class="buy" href="?a=dl&t=' . h($g[1]) . '">Download now</a></p>';
  page('Thank you', '<div class="card"><div class="top">Order confirmed</div><h1>Thank you! ' . (count($got) > 1 ? 'Your downloads are ready.' : 'Your download is ready.') . '</h1>' . $rows . '<p class="small" style="margin-top:16px">We also emailed ' . (count($got) > 1 ? 'these links' : 'this link') . ($email ? ' to ' . h($email) : '') . '. Each link works for 14 days (up to 10 downloads).</p>' . ($back ? '<p class="small"><a href="' . h($back) . '?ordered=1">&larr; Back to the store</a></p>' : '') . '</div>');
}

if ($a === 'free' && $_SERVER['REQUEST_METHOD'] === 'POST') {
  $p = product((string)($_POST['p'] ?? '')); if (!$p || (int)$p['price'] > 0) { http_response_code(400); exit('Not available'); }
  $email = strtolower(trim((string)($_POST['email'] ?? ''))); $first = trim((string)($_POST['first'] ?? ''));
  if (!empty($_POST['website_hp'])) { header('Location: ?a=page&p=' . $p['id'], true, 303); exit; }
  if (!filter_var($email, FILTER_VALIDATE_EMAIL)) { header('Location: ' . self_url() . '?a=page&p=' . $p['id'] . '&e=' . rawurlencode('Please enter a valid email.'), true, 303); exit; }
  $rl = dlock(function () use ($email) { $r = dload('free_limits'); $k = date('Y-m-d') . '|' . $email; $r[$k] = ($r[$k] ?? 0) + 1; foreach ($r as $kk => $v) if (strpos($kk, date('Y-m-d')) !== 0) unset($r[$kk]); dsave('free_limits', $r); return $r[$k]; });
  if ($rl > 5) { if (!empty($_POST['json'])) { header('Content-Type: application/json; charset=utf-8'); echo json_encode(['ok' => false, 'error' => 'We already sent your link today. Check your email.']); exit; } page('Check your email', '<div class="card"><h1>Check your email</h1><p>We already sent your link today.</p></div>'); }
  $tok = newToken($p, $email, 'free'); addLead($email, $first, $p); sendLink($email, $p, $tok);
  dlock(function () use ($p, $email) { $sl = dload('sales'); $sl[] = ['p' => $p['id'], 'title' => $p['title'], 'email' => $email, 'amount' => 0, 'session' => 'free', 'at' => time()]; dsave('sales', $sl); });
  if (!empty($_POST['json'])) { header('Content-Type: application/json; charset=utf-8'); header('Cache-Control: no-store'); echo json_encode(['ok' => true, 'url' => self_url() . '?a=dl&t=' . $tok, 'title' => $p['title']]); exit; }
  page('Your download', '<div class="card"><div class="top">It\'s on the way</div><h1>Your free download is ready.</h1><p><b>' . h($p['title']) . '</b></p><p><a class="buy gold" href="?a=dl&t=' . h($tok) . '">Download now</a></p><p class="small">We also emailed the link to ' . h($email) . '.</p></div>');
}

if ($a === 'dl') {
  $tk = preg_replace('/[^a-f0-9]/', '', (string)($_GET['t'] ?? ''));
  $res = dlock(function () use ($tk) { $t = dload('tokens'); if (!$tk || !isset($t[$tk])) return 'This download link is not valid.'; $x = $t[$tk]; if ($x['exp'] < time()) return 'This download link has expired. Reply to your email and we will send a new one.'; if ($x['left'] <= 0) return 'This link has been used the maximum number of times. Reply to your email for a new one.'; $t[$tk]['left']--; dsave('tokens', $t); return $x; });
  if (is_string($res)) page('Download', '<div class="card"><h1>' . h($res) . '</h1></div>');
  $all = dload('products'); $p = $all[$res['p']] ?? null; $f = $p ? "$DD/files/" . ($p['file'] ?? '') : '';
  if (!$p || !is_file($f)) page('Download', '<div class="card"><h1>The file is being updated. Please try again soon.</h1></div>');
  $name = preg_replace('/[^A-Za-z0-9._-]+/', '-', (string)($p['fname'] ?? basename($f)));
  $type = ['pdf' => 'application/pdf', 'epub' => 'application/epub+zip', 'zip' => 'application/zip', 'txt' => 'text/plain', 'mp3' => 'audio/mpeg', 'mp4' => 'video/mp4', 'png' => 'image/png'][strtolower(pathinfo($name, PATHINFO_EXTENSION))] ?? 'application/octet-stream';
  header('Content-Type: ' . $type); header('Content-Length: ' . filesize($f)); header('Content-Disposition: attachment; filename="' . $name . '"'); header('Cache-Control: no-store'); header('X-Content-Type-Options: nosniff');
  readfile($f); exit;
}

http_response_code(404); page('Not found', '<h1>Page not found.</h1><p><a href="?a=shop">See all products</a></p>');
