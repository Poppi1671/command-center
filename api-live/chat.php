<?php
// Live chat. Customers chat from the website bubble; every message is emailed to the owner
// (Reply-To = customer, so replying from Gmail answers them), and owner replies from the
// Order Desk show up live in the customer's chat window and are emailed to the customer.
require __DIR__ . '/svc_lib.php';

function tt_owner_email($c, $text, $first) {
  $to = tt_c('TT_NOTIFY_EMAIL', 'robert.graham1671@gmail.com');
  if (!$to) return;
  $site = tt_site();
  $subject = ($first ? 'New chat: ' : 'Chat reply from ') . $c['name'] . ' - ' . mb_substr($text, 0, 60);
  $body = ($first ? "New live chat on Urban Canvas.\n\n" : "New message in your chat with {$c['name']}.\n\n")
    . $c['name'] . " wrote:\n\"" . $text . "\"\n\n"
    . "Email: {$c['email']}\n" . ($c['phone'] ? "Phone: {$c['phone']}\n" : '')
    . ($first && !empty($c['page']) ? "Was looking at: {$c['page']}\n" : '')
    . ($first && !empty($c['cart']) ? "Cart: {$c['cart']}\n" : '')
    . "\nHOW TO REPLY\n"
    . "- Just hit Reply to this email. It goes straight to {$c['email']}.\n"
    . "- Or reply in the Order Desk (Chats tab) so it pops up in their chat window too: $site/desk/\n";
  tt_mail($to, $subject, $body, $c['email']);
}
function tt_public($c) {
  return ['id' => $c['id'], 'name' => $c['name'], 'msgs' => array_map(function ($m) { return ['from' => $m['from'], 'text' => $m['text'], 'at' => $m['at']]; }, $c['msgs'])];
}

$method = $_SERVER['REQUEST_METHOD'];

// ---- owner (Order Desk)
if (tt_is_admin()) {
  if ($method === 'GET') {
    $all = array_values(tt_read('chats.json'));
    foreach ($all as &$c) unset($c['token']);
    usort($all, function ($a, $b) { return ($b['updated'] ?? 0) <=> ($a['updated'] ?? 0); });
    tt_json(['chats' => $all]);
  }
  $b = tt_body(); $id = (string)($b['id'] ?? ''); $act = (string)($b['action'] ?? '');
  if ($act === 'reply') {
    $text = trim(mb_substr(strip_tags((string)($b['text'] ?? '')), 0, 2000));
    if ($text === '') tt_json(['error' => 'empty'], 400);
    $c = tt_update('chats.json', function ($d) use ($id, $text) {
      if (!isset($d[$id])) return ['data' => $d, 'result' => null];
      $d[$id]['msgs'][] = ['from' => 'owner', 'text' => $text, 'at' => time()];
      $d[$id]['status'] = 'answered'; $d[$id]['updated'] = time();
      return ['data' => $d, 'result' => $d[$id]];
    });
    if (!$c) tt_json(['error' => 'not_found'], 404);
    $site = tt_site();
    tt_mail($c['email'], 'Urban Canvas Co. replied to your message',
      "Hi {$c['name']},\n\n" . $text . "\n\n- Urban Canvas Co.\n\nYou can reply to this email, or keep chatting on our site: $site\n(352) 931-3768",
      '', 'Urban Canvas Co.');
    tt_json(['ok' => true]);
  }
  if (in_array($act, ['done', 'open', 'delete'], true)) {
    $ok = tt_update('chats.json', function ($d) use ($id, $act) {
      if (!isset($d[$id])) return ['data' => $d, 'result' => false];
      if ($act === 'delete') unset($d[$id]); else $d[$id]['status'] = $act === 'done' ? 'done' : 'new';
      return ['data' => $d, 'result' => true];
    });
    tt_json($ok ? ['ok' => true] : ['error' => 'not_found'], $ok ? 200 : 404);
  }
  if ($method === 'POST' && !isset($b['token']) && !isset($b['message'])) tt_json(['error' => 'unknown_action'], 400);
}

// ---- customer: read own thread (polling for replies)
if ($method === 'GET') {
  $id = (string)($_GET['id'] ?? ''); $tok = (string)($_GET['token'] ?? '');
  $d = tt_read('chats.json');
  if (!isset($d[$id]) || !hash_equals($d[$id]['token'], $tok)) tt_json(['error' => 'not_found'], 404);
  tt_json(tt_public($d[$id]));
}
if ($method !== 'POST') tt_json(['error' => 'method'], 405);
$b = tt_body();
if (!empty($b['website'])) tt_json(['ok' => true]); // spam trap
$text = trim(mb_substr(strip_tags((string)($b['message'] ?? '')), 0, 2000));
if (mb_strlen($text) < 2) tt_json(['error' => 'Please type a message.'], 400);

// rate limit per visitor: 8 messages / minute
$ipk = tt_ipkey();
$limited = tt_update('chat_limits.json', function ($d) use ($ipk) {
  $now = time(); foreach ($d as $k => $ts) { $d[$k] = array_values(array_filter($ts, function ($t) use ($now) { return $now - $t < 60; })); if (!$d[$k]) unset($d[$k]); }
  $n = isset($d[$ipk]) ? count($d[$ipk]) : 0;
  if ($n >= 8) return ['data' => $d, 'result' => true];
  $d[$ipk][] = $now; return ['data' => $d, 'result' => false];
});
if ($limited) tt_json(['error' => 'You are sending messages fast. Please wait a moment.'], 429);

// follow-up message in an existing chat
if (!empty($b['id'])) {
  $id = (string)$b['id']; $tok = (string)($b['token'] ?? '');
  $c = tt_update('chats.json', function ($d) use ($id, $tok, $text) {
    if (!isset($d[$id]) || !hash_equals($d[$id]['token'], $tok)) return ['data' => $d, 'result' => null];
    $d[$id]['msgs'][] = ['from' => 'customer', 'text' => $text, 'at' => time()];
    $d[$id]['status'] = 'new'; $d[$id]['updated'] = time();
    return ['data' => $d, 'result' => $d[$id]];
  });
  if (!$c) tt_json(['error' => 'expired'], 404);
  tt_owner_email($c, $text, false);
  tt_json(tt_public($c));
}

// new chat
$name = tt_clean($b['name'] ?? '', 60);
$email = trim((string)($b['email'] ?? ''));
$phone = tt_clean($b['phone'] ?? '', 30);
if ($name === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) tt_json(['error' => 'Please add your first name and a valid email so we can reply.'], 400);
$id = 'c' . bin2hex(random_bytes(6)); $tok = bin2hex(random_bytes(16));
$c = ['id' => $id, 'token' => $tok, 'name' => $name, 'email' => substr($email, 0, 120), 'phone' => $phone,
  'page' => tt_clean($b['page'] ?? '', 120), 'cart' => tt_clean($b['cart'] ?? '', 400),
  'at' => time(), 'updated' => time(), 'status' => 'new', 'msgs' => [['from' => 'customer', 'text' => $text, 'at' => time()]]];
tt_update('chats.json', function ($d) use ($c) { $d[$c['id']] = $c; return ['data' => $d]; });
if (!empty($b['optin'])) tt_subscribe($c['email'], $c['name'], 'chat');
tt_owner_email($c, $text, true);
$site = tt_site();
if (tt_autoreply_ok($c['email'], 'chat')) tt_mail($c['email'], 'We got your message - Urban Canvas Co.',   // 12/07/2026: capped, and no longer repeats the typed message (spam-relay fix)
  "Hi $name,\n\nThanks for reaching out! We got your message.\n\nA real person will reply shortly, right in the chat on our site and by email.\n\n- Urban Canvas Co.\n$site\n(352) 931-3768",
  '', 'Urban Canvas Co.');
$out = tt_public($c); $out['token'] = $tok;
tt_json($out);
