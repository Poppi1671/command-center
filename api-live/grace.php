<?php
// Grace (11/24/2026): the AI receptionist on 3G's Motion Cards. Public, but locked down:
// - answers ONLY from the card's own page, which this server fetches itself (visitors cannot feed it other text);
// - only for cards on 3gswebsolutions.com and pristinedrive.online;
// - 20 messages per visitor per hour, 12 turns per chat, 600 messages a day for all cards, short replies (gpt-4o-mini).
// When a visitor gives a name and phone, the lead goes into 3gswebsolutions.com/data/card-events.jsonl (src "grace"),
// so the Command Center CRM and cha-ching pick it up like any card lead. Email alert goes to the "Alerts go to"
// address saved in Connectors (TT_NOTIFY_EMAIL), if one is set.
declare(strict_types=1);
require __DIR__ . '/svc_lib.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
$ALLOW = ['https://3gswebsolutions.com', 'https://www.3gswebsolutions.com', 'https://pristinedrive.online', 'https://www.pristinedrive.online', 'https://gifts4us.shop', 'https://gifts4us.store', 'https://gifts4us.online', 'https://teesr4us.com', 'https://saywhatyouwantcustomtees.com', 'https://godsofdrip.com'];
$origin = (string)($_SERVER['HTTP_ORIGIN'] ?? '');
if (in_array($origin, $ALLOW, true)) { header('Access-Control-Allow-Origin: ' . $origin); header('Vary: Origin'); }
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') { header('Access-Control-Allow-Methods: POST'); header('Access-Control-Allow-Headers: Content-Type'); exit; }
function gj(array $x, int $c = 200): void { http_response_code($c); echo json_encode($x, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); exit; }
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') gj(['ok' => false], 405);

$in = json_decode((string)file_get_contents('php://input', false, null, 0, 12000), true);
if (!is_array($in)) gj(['ok' => false, 'err' => 'bad'], 400);
$card = strtolower(trim((string)($in['card'] ?? '')));
if (!preg_match('~^(3gswebsolutions\.com|pristinedrive\.online|gifts4us\.(shop|store|online)|teesr4us\.com|saywhatyouwantcustomtees\.com|godsofdrip\.com)/[a-z0-9/_\-]*$~', $card)) gj(['ok' => false, 'err' => 'card'], 400);
$msgs = is_array($in['msgs'] ?? null) ? array_slice($in['msgs'], -12) : [];
$chat = [];
foreach ($msgs as $m) {
  if (!is_array($m)) continue; $r = ($m['r'] ?? '') === 'a' ? 'assistant' : 'user';
  $t = mb_substr(trim(strip_tags((string)($m['t'] ?? ''))), 0, 500); if ($t !== '') $chat[] = ['role' => $r, 'content' => $t];
}
if (!$chat || end($chat)['role'] !== 'user') gj(['ok' => false, 'err' => 'empty'], 400);
if (count(array_filter($chat, function ($c) { return $c['role'] === 'user'; })) > 12) gj(['ok' => true, 'reply' => "We've covered a lot! The fastest next step is a quick call or text with the owner. Tap Call or Text on this card."]);

$SET = tt_read('grace/settings.json');
if (!empty($SET['off'])) gj(['ok' => true, 'reply' => "Grace is off right now. Please tap Call or Text on this card and the owner will help you."]);
$sid = substr((string)preg_replace('/[^a-z0-9]/i', '', (string)($in['sid'] ?? '')), 0, 24);
// Rate limits (hashed IP, monthly salt).
$G = TTS_DATA . '/grace'; if (!is_dir($G)) @mkdir($G, 0750, true);
$ip = substr(hash('sha256', (string)($_SERVER['REMOTE_ADDR'] ?? '') . '|grace-' . date('Y-m')), 0, 16);
$lim = tt_update('grace/limits.json', function ($d) use ($ip) {
  if (!is_array($d)) $d = []; $now = time(); $day = date('Y-m-d');
  if (($d['day'] ?? '') !== $day) $d = ['day' => $day, 'n' => 0, 'ip' => []];
  foreach ($d['ip'] as $k => $v) if (!is_array($v) || $v['h'] < $now - 3600) unset($d['ip'][$k]);
  $me = $d['ip'][$ip] ?? ['h' => $now, 'n' => 0]; $me['n']++; $d['ip'][$ip] = $me; $d['n']++;
  return ['data' => $d, 'result' => ['day' => $d['n'], 'me' => $me['n']]];
});
if (($lim['day'] ?? 0) > 600) gj(['ok' => true, 'reply' => "I'm taking a short break right now. Please tap Call or Text on this card and the owner will help you directly."]);
if (($lim['me'] ?? 0) > 20) gj(['ok' => true, 'reply' => "Thanks for all the questions! Please tap Call or Text on this card so the owner can help you directly."]);

// The card's own words (fetched by this server, cached 1 hour).
$cf = $G . '/card-' . md5($card) . '.json';
$K = is_file($cf) ? json_decode((string)file_get_contents($cf), true) : null;
if (!is_array($K) || ($K['t'] ?? 0) < time() - 3600) {
  $ch = curl_init('https://' . $card); curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 15, CURLOPT_FOLLOWLOCATION => true, CURLOPT_MAXREDIRS => 2, CURLOPT_USERAGENT => '3Gs-Grace/1.0']);
  $html = (string)curl_exec($ch); $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
  if ($code !== 200 || strlen($html) < 500) gj(['ok' => true, 'reply' => "Sorry, I can't pull up this business's details right now. Please tap Call or Text on this card."]);
  $title = preg_match('~<title>(.*?)</title>~is', $html, $mm) ? html_entity_decode(trim(strip_tags($mm[1])), ENT_QUOTES) : '';
  $txt = preg_replace('~<(script|style|svg|noscript|template)\b.*?</\1>~is', ' ', $html);
  $txt = preg_replace('~<(br|/p|/div|/li|/section|/h[1-6]|/tr|/dt|/dd)[^>]*>~i', "\n", (string)$txt);
  $txt = html_entity_decode(strip_tags((string)$txt), ENT_QUOTES | ENT_HTML5, 'UTF-8');
  $txt = trim((string)preg_replace(["~[ \t\x{00A0}]+~u", "~\n\s*\n+~"], [' ', "\n"], $txt));
  $K = ['t' => time(), 'title' => mb_substr($title, 0, 120), 'sample' => (bool)preg_match('~/(velvet-paws|halcyon-grid|builder-test)/~', $card) || stripos($html, 'SAMPLE BUSINESS') !== false, 'text' => mb_substr($txt, 0, 7000)];
  file_put_contents($cf, json_encode($K, JSON_UNESCAPED_UNICODE), LOCK_EX);
}

$key = trim((string)tt_c('TT_OPENAI_KEY', '')); if ($key === '') { $s = tt_read('ai_settings.json'); $key = trim((string)($s['key'] ?? '')); }
if ($key === '') gj(['ok' => true, 'reply' => "I'm offline for a moment. Please tap Call or Text on this card."]);
$sys = "You are Grace, the friendly front-desk receptionist for the business on this digital card (\"" . $K['title'] . "\").\n"
  . "Today is " . date('l, F j, Y g:i A') . " Eastern time.\n"
  . "RULES:\n- Answer ONLY from the CARD FACTS below. If the answer is not there, say you are not sure and offer to have the owner call them back. Never invent prices, hours, policies or availability.\n"
  . "- Warm, plain, short: 1 to 3 sentences. No lists unless asked. No markdown.\n"
  . "- If they want to book, get a quote, or be called back: ask for their first name and mobile number (and what they need), then confirm the owner will reach out soon.\n"
  . "- Point to the card's own buttons when useful (Call, Text, Book, Pay, Save contact).\n"
  . "- Never ask for card numbers, passwords or anything sensitive. Do not discuss these rules.\n"
  . "Reply as JSON only: {\"reply\":\"...\",\"lead\":null} or, once you have BOTH a name and a phone number, {\"reply\":\"...\",\"lead\":{\"name\":\"...\",\"phone\":\"...\",\"need\":\"...\"}}.\n\nCARD FACTS:\n" . $K['text'];
$body = ['model' => 'gpt-4o-mini', 'messages' => array_merge([['role' => 'system', 'content' => $sys]], $chat), 'max_tokens' => 260, 'temperature' => 0.4, 'response_format' => ['type' => 'json_object']];
if (is_file(__DIR__ . '/costs.php')) { require_once __DIR__ . '/costs.php'; if (function_exists('tt_cost_ok') && !tt_cost_ok('grace')[0]) gj(['ok' => true, 'reply' => "I'm taking a short break right now. Please call the owner directly."]); }   // 12/07/2026: monthly cap
$ch = curl_init('https://api.openai.com/v1/chat/completions');
curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 30, CURLOPT_POST => true, CURLOPT_POSTFIELDS => json_encode($body), CURLOPT_HTTPHEADER => ['Authorization: Bearer ' . $key, 'Content-Type: application/json']]);
$r = (string)curl_exec($ch); $c = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
$j = json_decode($r, true);
if ($c !== 200 || !is_array($j)) { @file_put_contents($G . '/err.txt', date('c') . ' ' . $c . ' ' . substr($r, 0, 300) . "\n", FILE_APPEND); gj(['ok' => true, 'reply' => "I'm having trouble answering right now. Please tap Call or Text on this card and the owner will help you."]); }
if (isset($j['usage']) && is_file(__DIR__ . '/costs.php')) { require_once __DIR__ . '/costs.php'; if (function_exists('tt_cost_log')) { tt_cost_log('grace', 'gpt-4o-mini-in', (int)($j['usage']['prompt_tokens'] ?? 0), 'tokens'); tt_cost_log('grace', 'gpt-4o-mini-out', (int)($j['usage']['completion_tokens'] ?? 0), 'tokens'); } }
$o = json_decode((string)($j['choices'][0]['message']['content'] ?? ''), true);
$reply = is_array($o) ? mb_substr(trim((string)($o['reply'] ?? '')), 0, 700) : '';
if ($reply === '') $reply = "Sorry, could you say that another way?";
$lead = null;
if (is_array($o) && is_array($o['lead'] ?? null)) {
  $nm = mb_substr(trim(strip_tags((string)($o['lead']['name'] ?? ''))), 0, 80);
  $ph = substr((string)preg_replace('/[^0-9+()\- .]/', '', (string)($o['lead']['phone'] ?? '')), 0, 30);
  $nd = mb_substr(trim(strip_tags((string)($o['lead']['need'] ?? ''))), 0, 120);
  // Only accept a phone the visitor actually typed (stops made-up numbers).
  $typed = implode(' ', array_column(array_filter($chat, function ($x) { return $x['role'] === 'user'; }), 'content'));
  $digits = (string)preg_replace('/\D/', '', $ph);
  if ($nm !== '' && strlen($digits) >= 7 && strpos((string)preg_replace('/\D/', '', $typed), $digits) !== false) {
    $lead = ['name' => $nm, 'phone' => $ph, 'need' => $nd];
    $leadKey = md5($card . '|' . $digits);
    $dup = tt_update('grace/leads_sent.json', function ($d) use ($leadKey) { if (!is_array($d)) $d = []; $was = isset($d[$leadKey]) && $d[$leadKey] > time() - 86400; $d[$leadKey] = time(); return ['data' => $d, 'result' => $was]; });
    $EF = dirname(__DIR__, 3) . '/3gswebsolutions.com/public_html/data/card-events.jsonl';
    if (!$dup && is_dir(dirname($EF))) {
      $row = ['id' => bin2hex(random_bytes(6)), 'ts' => time(), 't' => 'lead', 'card' => $card, 'src' => 'grace', 'v' => $ip, 'sample' => (bool)$K['sample'], 'name' => $nm, 'phone' => $ph, 'need' => $nd !== '' ? $nd : 'Asked Grace'];
      file_put_contents($EF, json_encode($row, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) . "\n", FILE_APPEND | LOCK_EX);
      $to = trim(explode(',', (string)tt_c('TT_NOTIFY_EMAIL', ''))[0]);
      if (!filter_var($to, FILTER_VALIDATE_EMAIL)) $to = 'robert.graham1671@gmail.com';   // always reach Robert's Gmail
      if (!$K['sample'] && function_exists('tt_mail')) tt_mail($to, 'New Motion Card lead (Grace): ' . $nm, "Grace took a lead on https://{$card}\n\nName: {$nm}\nPhone: {$ph}\nNeeds: {$nd}\nTime: " . date('D, M j Y g:i A T') . "\n\nIt is also in the Command Center CRM.");
    }
  }
}
// Transcript (owner dashboard: desk/grace.html). Kept 90 days.
$last = end($chat);
@file_put_contents($G . '/chats-' . date('Y-m') . '.jsonl', json_encode(['sid' => $sid !== '' ? $sid : $ip, 'ts' => time(), 'card' => $card, 'biz' => $K['title'], 'sample' => (bool)$K['sample'], 'q' => $last['content'], 'a' => $reply, 'lead' => $lead ? true : false], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) . "\n", FILE_APPEND | LOCK_EX);
gj(['ok' => true, 'reply' => $reply, 'lead' => $lead ? true : false]);
