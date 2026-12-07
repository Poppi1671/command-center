<?php
// Customer reviews. Anyone can read approved reviews and send one; the owner approves or removes them.
// Photo reviews (Oct 2026): a customer can add one photo. The review text goes live as before; the photo
// shows only after the owner taps "Show photo" in the Command Center (Reviews tab).
require __DIR__ . '/svc_lib.php';
function rv_photo_dir() { $d = TTS_DATA . '/review_photos'; if (!is_dir($d)) @mkdir($d, 0750, true); return $d; }
function rv_id($s) { return preg_match('~^r[a-f0-9]{12}$~', (string)$s) ? $s : ''; }
$method = $_SERVER['REQUEST_METHOD'];
if ($method === 'GET' && isset($_GET['photo'])) {
  $id = rv_id($_GET['photo']); $all = tt_read('reviews.json'); $r = $id ? ($all[$id] ?? null) : null;
  $f = $id ? rv_photo_dir() . "/$id.jpg" : '';
  $ok = $r && is_file($f) && (tt_is_admin() || (($r['photo'] ?? '') === 'ok' && ($r['status'] ?? '') === 'approved'));
  if (!$ok) { http_response_code(404); exit; }
  header('Content-Type: image/jpeg'); header('Cache-Control: ' . (tt_is_admin() ? 'private, no-store' : 'public, max-age=86400'));
  header('Content-Length: ' . filesize($f)); readfile($f); exit;
}
if ($method === 'GET') {
  $all = array_values(tt_read('reviews.json'));
  // each store shows only its own reviews (older reviews belong to Urban Canvas); the desk sees all
  if (!(tt_is_admin() && isset($_GET['all']))) { $sf = trim((string)($_GET['store'] ?? 'Threaded Truths')); $all = array_values(array_filter($all, function ($r) use ($sf) { return ($r['store'] ?? 'Threaded Truths') === $sf; })); }
  usort($all, function ($a, $b) { return ($b['at'] ?? 0) <=> ($a['at'] ?? 0); });
  if (tt_is_admin() && isset($_GET['all'])) tt_json(['reviews' => $all]);
  $pub = array_values(array_map(function ($r) {
    return ['id' => $r['id'], 'name' => $r['name'], 'rating' => $r['rating'], 'text' => $r['text'], 'word' => $r['word'], 'product' => $r['product'], 'at' => $r['at'], 'photo' => ($r['photo'] ?? '') === 'ok'];
  }, array_filter($all, function ($r) { return ($r['status'] ?? '') === 'approved'; })));
  // reviews with a photo first, then newest
  usort($pub, function ($a, $b) { return [$b['photo'], $b['at']] <=> [$a['photo'], $a['at']]; });
  $n = count($pub); $avg = $n ? round(array_sum(array_column($pub, 'rating')) / $n, 1) : 0;
  header('Cache-Control: public, max-age=30');
  tt_json(['reviews' => $pub, 'count' => $n, 'average' => $avg]);
}
if ($method !== 'POST') tt_json(['error' => 'method'], 405);
$b = tt_body();
if (tt_is_admin() && isset($b['action'])) {
  $id = (string)($b['id'] ?? ''); $act = $b['action'];
  $ok = tt_update('reviews.json', function ($d) use ($id, $act) {
    if (!isset($d[$id])) return ['data' => $d, 'result' => false];
    if ($act === 'approve') $d[$id]['status'] = 'approved';
    elseif ($act === 'hide') $d[$id]['status'] = 'hidden';
    elseif ($act === 'photo_ok' && !empty($d[$id]['photo'])) $d[$id]['photo'] = 'ok';
    elseif ($act === 'photo_no' && !empty($d[$id]['photo'])) $d[$id]['photo'] = 'hidden';
    elseif ($act === 'delete') { @unlink(rv_photo_dir() . '/' . rv_id($id) . '.jpg'); unset($d[$id]); }
    else return ['data' => $d, 'result' => false];
    return ['data' => $d, 'result' => true];
  });
  tt_json($ok ? ['ok' => true] : ['error' => 'not_found'], $ok ? 200 : 404);
}
// new review from a customer
if (!empty($b['website'])) tt_json(['ok' => true]); // spam trap
$name = tt_clean($b['name'] ?? '', 40);
$text = tt_clean($b['text'] ?? '', 600);
$word = strtoupper(tt_clean($b['word'] ?? '', 24));
$product = tt_clean($b['product'] ?? '', 30);
$store = tt_clean($b['store'] ?? '', 40); if ($store === '') $store = 'Threaded Truths';
$rating = (int)($b['rating'] ?? 0);
if ($name === '' || mb_strlen($text) < 10 || $rating < 1 || $rating > 5) tt_json(['error' => 'Please add your name, a star rating and at least a sentence.'], 400);
// optional photo: a JPEG the page already shrank (max ~4 MB)
$photo = null;
if (!empty($b['photo'])) {
  $p = (string)$b['photo'];
  if (!preg_match('~^data:image/jpeg;base64,~', $p)) tt_json(['error' => 'Please use a JPG or phone photo.'], 400);
  $bin = base64_decode(substr($p, strpos($p, ',') + 1), true);
  $info = $bin ? @getimagesizefromstring($bin) : false;
  if (!$bin || strlen($bin) > 4 * 1024 * 1024 || !$info || $info[2] !== IMAGETYPE_JPEG || $info[0] > 4000 || $info[1] > 4000) tt_json(['error' => 'That photo did not upload. Please try a different one.'], 400);
  $photo = $bin;
}
$ipk = tt_ipkey();
$limited = tt_update('review_limits.json', function ($d) use ($ipk) {
  $now = time(); foreach ($d as $k => $t) { if ($now - $t > 3600) unset($d[$k]); }
  if (isset($d[$ipk]) && $now - $d[$ipk] < 300) return ['data' => $d, 'result' => true];
  $d[$ipk] = $now; return ['data' => $d, 'result' => false];
});
if ($limited) tt_json(['error' => 'Thanks! Please wait a few minutes before sending another review.'], 429);
// Reviews go live right away. Ones with links (usually spam) wait for the owner.
$status = 'pending';   // 12/07/2026 audit: every new review waits for the owner's OK (anyone can post; no fake praise or attacks go live). Old rule: live unless it had a link.
$id = 'r' . bin2hex(random_bytes(6));
$hasPhoto = $photo !== null && @file_put_contents(rv_photo_dir() . "/$id.jpg", $photo) !== false;
tt_update('reviews.json', function ($d) use ($id, $name, $text, $word, $product, $rating, $status, $store, $hasPhoto) {
  $d[$id] = ['id' => $id, 'store' => $store, 'name' => $name, 'rating' => $rating, 'text' => $text, 'word' => $word, 'product' => $product, 'at' => time(), 'status' => $status];
  if ($hasPhoto) $d[$id]['photo'] = 'pending';
  return ['data' => $d];
});
$to = tt_c('TT_NOTIFY_EMAIL', 'robert.graham1671@gmail.com');
if ($to) tt_mail($to, 'New ' . $rating . '-star review from ' . $name . ($hasPhoto ? ' (with a PHOTO to OK)' : '') . ($status === 'pending' ? ' (needs your OK)' : ''),
  "New review on the website\n\nName: $name\nRating: $rating/5\nWord: $word\nProduct: $product\nStatus: " . ($status === 'pending' ? 'WAITING for your approval (it has a link)' : 'live on the site') . ($hasPhoto ? "\nPhoto: waiting for your OK (Command Center > Reviews > Show photo)" : '') . "\n\n$text\n\nManage it in your Command Center > Reviews.");
tt_json(['ok' => true, 'live' => $status === 'approved', 'photo' => $hasPhoto]);
