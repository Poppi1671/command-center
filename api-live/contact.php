<?php
// Customer contact form. Customers send a message; the owner reads, marks handled, or deletes it in the Order Desk.
require __DIR__ . '/svc_lib.php';
$method = $_SERVER['REQUEST_METHOD'];
if ($method === 'GET') {
  if (!tt_is_admin()) tt_json(['error' => 'forbidden'], 403);
  $all = array_values(tt_read('messages.json'));
  usort($all, function ($a, $b) { return ($b['at'] ?? 0) <=> ($a['at'] ?? 0); });
  tt_json(['messages' => $all]);
}
if ($method !== 'POST') tt_json(['error' => 'method'], 405);
$b = tt_body();
if (tt_is_admin() && isset($b['action'])) {
  $id = (string)($b['id'] ?? ''); $act = $b['action'];
  $ok = tt_update('messages.json', function ($d) use ($id, $act) {
    if (!isset($d[$id])) return ['data' => $d, 'result' => false];
    if ($act === 'done') $d[$id]['status'] = 'done';
    elseif ($act === 'open') $d[$id]['status'] = 'new';
    elseif ($act === 'delete') unset($d[$id]);
    else return ['data' => $d, 'result' => false];
    return ['data' => $d, 'result' => true];
  });
  tt_json($ok ? ['ok' => true] : ['error' => 'not_found'], $ok ? 200 : 404);
}
if (!empty($b['website'])) tt_json(['ok' => true]); // spam trap
$name = tt_clean($b['name'] ?? '', 60);
$email = trim((string)($b['email'] ?? ''));
$order = tt_clean($b['order'] ?? '', 40);
$topic = tt_clean($b['topic'] ?? '', 40);
$msg = tt_clean($b['message'] ?? '', 2000);
if ($name === '' || !filter_var($email, FILTER_VALIDATE_EMAIL) || mb_strlen($msg) < 5)
  tt_json(['error' => 'Please add your name, a valid email and your message.'], 400);
$ipk = tt_ipkey();
$limited = tt_update('contact_limits.json', function ($d) use ($ipk) {
  $now = time(); foreach ($d as $k => $t) { if ($now - $t > 3600) unset($d[$k]); }
  if (isset($d[$ipk]) && $now - $d[$ipk] < 60) return ['data' => $d, 'result' => true];
  $d[$ipk] = $now; return ['data' => $d, 'result' => false];
});
if ($limited) tt_json(['error' => 'Thanks! Please wait a minute before sending another message.'], 429);
$id = 'm' . bin2hex(random_bytes(6));
tt_update('messages.json', function ($d) use ($id, $name, $email, $order, $topic, $msg) {
  $d[$id] = ['id' => $id, 'name' => $name, 'email' => substr($email, 0, 120), 'order' => $order, 'topic' => $topic, 'message' => $msg, 'at' => time(), 'status' => 'new'];
  return ['data' => $d];
});
$to = tt_c('TT_NOTIFY_EMAIL', 'robert.graham1671@gmail.com');
if (tt_autoreply_ok($email, 'contact')) tt_mail($email, 'We got your message - Urban Canvas Co.',   // 12/07/2026: capped, and no longer repeats the typed message (spam-relay fix)
  "Hi $name,\n\nThanks for reaching out. We got your message and we'll reply personally, usually within a few hours.\n\n- Urban Canvas Co.\n(352) 931-3768", '', 'Urban Canvas Co.');
$to = trim($to . ',support@threadedtruthsapparelco.com', ','); // also keep a copy in the store mailbox so no customer message is ever missed
if ($to) tt_mail($to, 'Customer note from ' . $name . ' - ' . mb_substr(preg_replace('/\s+/', ' ', $msg), 0, 50),
  "A customer wrote to you on Urban Canvas.\n\n$name wrote:\n\"$msg\"\n\nEmail: $email\nTopic: " . ($topic ?: '-') . "\nOrder #: " . ($order ?: '-') . "\n\nHOW TO REPLY\n- Just hit Reply to this email. It goes straight to $email.\n- Or open your Order Desk > Messages: " . tt_site() . "/desk/\n", $email);
tt_json(['ok' => true]);
