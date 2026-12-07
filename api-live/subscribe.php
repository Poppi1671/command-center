<?php
// Email list: Word List signup, "Email me my design", chat opt-in. Owner views/exports in the Order Desk.
require __DIR__ . '/svc_lib.php';
$method = $_SERVER['REQUEST_METHOD'];
if ($method === 'GET') {
  tt_require_admin();
  $all = array_values(tt_read('subscribers.json'));
  usort($all, function ($a, $b) { return ($b['at'] ?? 0) <=> ($a['at'] ?? 0); });
  tt_json(['subscribers' => $all]);
}
if ($method !== 'POST') tt_json(['error' => 'method'], 405);
$b = tt_body();
if (tt_is_admin() && ($b['action'] ?? '') === 'delete') {
  $e = strtolower((string)($b['email'] ?? ''));
  $ok = tt_update('subscribers.json', function ($d) use ($e) { if (!isset($d[$e])) return ['data' => $d, 'result' => false]; unset($d[$e]); return ['data' => $d, 'result' => true]; });
  tt_json($ok ? ['ok' => true] : ['error' => 'not_found'], $ok ? 200 : 404);
}
if (!empty($b['website'])) tt_json(['ok' => true]); // spam trap
$email = trim((string)($b['email'] ?? ''));
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) tt_json(['error' => 'Please enter a valid email.'], 400);
$ipk = tt_ipkey();
$limited = tt_update('sub_limits.json', function ($d) use ($ipk) {
  $now = time(); foreach ($d as $k => $ts) { $d[$k] = array_values(array_filter($ts, function ($t) use ($now) { return $now - $t < 600; })); if (!$d[$k]) unset($d[$k]); }
  if (isset($d[$ipk]) && count($d[$ipk]) >= 6) return ['data' => $d, 'result' => true];
  $d[$ipk][] = $now; return ['data' => $d, 'result' => false];
});
if ($limited) tt_json(['error' => 'Please wait a few minutes and try again.'], 429);
$src = in_array($b['source'] ?? '', ['wordlist', 'design', 'chat', 'footer'], true) ? $b['source'] : 'wordlist';
$name = tt_clean($b['name'] ?? '', 60);
$word = strtoupper(tt_clean($b['word'] ?? '', 24)); $ref = strtoupper(tt_clean($b['ref'] ?? '', 30));
$optin = $src === 'wordlist' || $src === 'footer' || !empty($b['optin']);
if ($optin) tt_subscribe($email, $name, $src, $word, $ref);
$site = tt_site();
$stop = "\n\nUnsubscribe anytime: " . tt_unsub_link($email) . "\n" . tt_c('TT_MAIL_ADDRESS', 'Urban Canvas Co. · 6043 17-92 N #184, Davenport, FL 33896');
if (!tt_autoreply_ok($email, 'subscribe', 3)) { /* 12/07/2026: auto-reply cap reached (spam-relay fix); signup still saved */ }
elseif ($src === 'design') {
  $link = $site . '/?word=' . rawurlencode($word) . '&ref=' . rawurlencode($ref) . '#words';
  tt_mail($email, "Your design: $word - $ref",
    "Hi" . ($name ? " $name" : '') . ",\n\nHere's the design you made on Urban Canvas:\n\n   $word\n   $ref\n\nOpen it again anytime (your word and verse are already filled in):\n$link\n\nPut it on a crewneck, hoodie, tee, the matching Jogging Suit, a hat, mug, tumbler or tote. Pressed by hand the same day in Davenport, FL USPS shipping from $7.99.\n\n- Urban Canvas Co.\n(352) 931-3768" . ($optin ? $stop : ''), '', 'Urban Canvas Co.');
} elseif ($src === 'wordlist' || $src === 'footer') {
  tt_mail($email, "You're on the Word List",
    "Welcome to the Urban Canvas Word List!\n\nYou'll be first to hear about new words, holiday drops, group and church deals, and our Christmas order deadline.\n\nShop your word: $site\n\n- Urban Canvas Co.\n(352) 931-3768" . $stop, '', 'Urban Canvas Co.');
}
tt_json(['ok' => true]);
