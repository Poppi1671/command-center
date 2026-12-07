<?php
/* 3G's Companion Studio - in-house AI companion + avatar maker. Runs on this server's own AI engine. No third-party account to connect. Desk key required. */
declare(strict_types=1);
require_once __DIR__ . '/svc_lib.php';
require_once __DIR__ . '/companion_kb.php';
require_once __DIR__ . '/companion_kb2.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
@set_time_limit(170);
function cp($x, int $c = 200) { http_response_code($c); echo json_encode($x, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE); exit; }
if (!tt_is_admin()) cp(['ok' => false, 'err' => 'locked'], 401);
$in = json_decode((string)file_get_contents('php://input'), true);
if (!is_array($in)) $in = [];
$a = (string)($_GET['a'] ?? '');
/* 12/07/2026 audit fix: Robert's own Companion (its memory, chat history and interview) and every key or send-as-Robert
   action are owner only. Team managers keep every other companion. */
if (!tt_is_owner()) {
  if (in_array($a, ['vckey', 'mailkey', 'mailsend', 'mailcancel', 'mailstatus', 'didkey', 'vcadopt', 'vcclone'], true)) cp(['ok' => false, 'err' => 'Only the owner can do this.'], 403);
  if (preg_replace('/[^a-f0-9]/', '', (string)($in['id'] ?? ($_GET['id'] ?? ''))) === '16619410afe8') cp(['ok' => false, 'err' => 'This companion is private to the owner.'], 403);
}
$T = dirname(__DIR__, 2) . '/tt_data/companion';
/* 12/07/2026 audit fix: respect the monthly cap set in Running Costs before any action that can spend. */
if (!in_array($a, ['status', 'get', 'memory', 'remove', 'faceget', 'faceset', 'vcstatus', 'mailstatus', 'mailcancel', 'hostget', 'vckey', 'mailkey', 'didkey', 'vcon'], true) && is_file(__DIR__ . '/costs.php')) { require_once __DIR__ . '/costs.php'; if (function_exists('tt_cost_guard')) tt_cost_guard('companion'); }
if (!is_dir($T)) @mkdir($T, 0750, true);
function ck() { $k = (string)tt_c('TT_OPENAI_KEY', ''); if ($k === '') { $s = tt_read('ai_settings.json'); if (is_array($s)) $k = (string)($s['key'] ?? ''); } return trim($k); }
$VOICES = ['onyx' => 'Onyx - deep, authoritative man', 'ash' => 'Ash - warm, steady man', 'echo' => 'Echo - clear, friendly man', 'verse' => 'Verse - smooth, expressive man', 'ballad' => 'Ballad - gentle storyteller', 'sage' => 'Sage - calm, wise woman', 'coral' => 'Coral - warm, welcoming woman', 'nova' => 'Nova - bright, energetic woman', 'shimmer' => 'Shimmer - soft, polished woman', 'alloy' => 'Alloy - neutral', 'fable' => 'Fable - expressive, British tone'];
$LOOKS = [
  'mentor' => 'a wise, kind older mentor with a gentle smile, warm brown skin tones, soft gold light',
  'friend' => 'a cheerful friendly young adult with an easy smile, casual clothes, warm light',
  'sister' => 'a caring, encouraging woman with a warm smile, natural hair, soft light',
  'brother' => 'a steady, encouraging man with a warm smile, short beard, soft light',
  'grandma' => 'a loving grandmother with silver hair, glasses and a warm smile, cozy light',
  'grandpa' => 'a gentle grandfather with a white beard and kind eyes, cozy light',
  'coach' => 'an upbeat, strong coach with a confident smile, athletic jacket, bright light',
  'angel' => 'a peaceful, glowing guardian figure with soft wings and a calm face, golden light',
  'robot' => 'a friendly, rounded companion robot with glowing gold eyes and a soft smile',
  'pastor' => 'a warm, welcoming pastor in a simple suit with a gentle smile, soft light'
];
$QS = [
  'name' => 'What should I call you?',
  'about' => 'Tell me a little about yourself. Who are you?',
  'family' => 'Who are the people closest to you? Family, friends, anyone.',
  'work' => 'What do you do all day? Work, retired, in school, or something else?',
  'joy' => 'What makes you smile or feel most like yourself?',
  'hard' => 'What has been the hardest part of life lately?',
  'faith' => 'Is faith part of your life? How would you like me to talk about it, if at all?',
  'goals' => 'What do you hope for in the next year?',
  'talk' => 'How do you like to be talked to: gentle, direct, funny, or encouraging?',
  'avoid' => 'Is there anything you do NOT want to talk about?'
];
/* Live web lookup for the companion (11/12/2026): OpenAI search model, answers with today's facts and sources. */
/* Bobby knows the day (11/12/2026): calls due, leads, ride requests, the 5-client goal. Read only. */
function wants_brief(string $t): bool {
  return (bool)preg_match('/\b(my day|the day|today\'?s plan|plan for today|what\'?s (on|up|next)|schedule|my calls|calls (today|due)|who (do i|should i) call|leads?|pipeline|rides?|ride requests?|bookings?|clients?|goal|money board|how am i doing|where (am i|are we) at|brief me|briefing|catch me up)\b/i', $t);
}
function cc_today_brief(): string {
  date_default_timezone_set('America/New_York');
  $T = date('Y-m-d'); $tag = date('n/j') . ' ';
  $d = tt_read('leads.json'); $due = []; $done = 0; $prev = 0; $won = 0; $soon = [];
  foreach ((array)($d['leads'] ?? []) as $l) {
    if (($l['biz'] ?? '') !== 'web' || !empty($l['archived'])) continue;
    $notes = $l['notes'] ?? []; if (!is_array($notes)) { $notes = json_decode((string)$notes, true); if (!is_array($notes)) $notes = []; }
    $called = false; foreach ($notes as $n) { $tx = is_array($n) ? (string)($n['text'] ?? '') : (string)$n; if (strpos($tx, $tag) === 0 && strpos($tx, 'CALL.') !== false) $called = true; }
    $st = (string)($l['stage'] ?? ''); $nx = (string)($l['next'] ?? '');
    if ($st === 'won') $won++; if ($st === 'proof') $prev++; if ($called) $done++;
    if (!$called && $st !== 'lost' && $st !== 'won' && $nx !== '' && $nx <= $T) $due[((($l['seg'] ?? '') === 'trades') ? '0' : '1') . sprintf('%03d', count($due))] = trim(($l['org'] ?? '') . ' (' . ($l['seg'] ?? '') . ', ' . ($l['city'] ?? '') . ', ' . ($l['phone'] ?? '') . ')' . (!empty($l['why_now']) ? ': site problem = ' . $l['why_now'] : ''));
    elseif ($st !== 'lost' && $st !== 'won' && $nx > $T && $nx <= date('Y-m-d', strtotime('+3 days'))) $soon[] = ($l['org'] ?? '') . ' on ' . date('D n/j', strtotime($nx));
  }
  ksort($due); $due = array_values($due);
  $m = tt_read('messages.json'); $rnew = 0; $rbook = 0;
  foreach ((array)$m as $x) { if (!is_array($x) || strtoupper((string)($x['biz'] ?? '')) !== 'GPTS') continue; $r = (string)($x['ride'] ?? 'new'); if ($r === 'new') $rnew++; elseif ($r === 'booked') $rbook++; }
  $left = max(0, (int)ceil((strtotime('2026-12-11 23:59') - time()) / 86400));
  $s = "TODAY (" . date('l, F j') . ", " . date('g:i A') . " Eastern) FROM HIS COMMAND CENTER:\n";
  $s .= "- 3G's Web Solutions call block is 4-6 PM: trades 4-5, dentists and chiros 5-6. Goal of each call: \"yes, text me the link\".\n";
  $s .= "- Calls due today (" . count($due) . "): " . ($due ? implode('; ', array_slice($due, 0, 8)) : 'none') . "\n";
  $s .= "- Called today: $done. Leads with a preview: $prev. Paid web clients: $won of 5 (goal by Dec 11, $left days left).\n";
  if ($soon) $s .= "- Coming up: " . implode('; ', array_slice($soon, 0, 5)) . "\n";
  $s .= "- GPTS ride requests: $rnew new (call them back fast), $rbook booked. Airport sale is $99 flat to MCO.\n";
  $s .= "Use these facts when he asks about his day, calls, leads, rides or goals. Name the first call to make. Keep it short because it is read out loud.\n";
  return $s;
}
function ai_web(string $key, array $msgs, int $max = 500): array {
  $sys = ''; $inp = [];
  foreach ($msgs as $m) { if (($m['role'] ?? '') === 'system') { $sys .= (string)$m['content']; continue; } $inp[] = ['role' => $m['role'], 'content' => (string)$m['content']]; }
  foreach (['gpt-4.1', 'gpt-4o-mini'] as $MDL) {
  $body = ['model' => $MDL, 'instructions' => $sys, 'input' => $inp, 'max_output_tokens' => $max,
    'tools' => [['type' => 'web_search', 'user_location' => ['type' => 'approximate', 'country' => 'US', 'region' => 'Florida', 'city' => 'Davenport']]]];
  $ch = curl_init('https://api.openai.com/v1/responses');
  curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 50, CURLOPT_POST => true, CURLOPT_POSTFIELDS => json_encode($body), CURLOPT_HTTPHEADER => ['Authorization: Bearer ' . $key, 'Content-Type: application/json']]);
  $r = (string)curl_exec($ch); $c = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
  if ($c === 200) break; }
  $j = json_decode($r, true);
  if ($c !== 200 || !is_array($j)) { @file_put_contents(dirname(__DIR__, 2) . '/tt_data/companion/web_err.txt', date('c') . ' ' . $c . ' ' . substr($r, 0, 600)); return ['', []]; }
  $txt = ''; $src = []; $seen = [];
  foreach ((array)($j['output'] ?? []) as $o) {
    if (($o['type'] ?? '') !== 'message') continue;
    foreach ((array)($o['content'] ?? []) as $p) {
      if (($p['type'] ?? '') !== 'output_text') continue;
      $txt .= (string)($p['text'] ?? '');
      foreach ((array)($p['annotations'] ?? []) as $a) {
        $u = (string)($a['url'] ?? ''); if ($u === '' || isset($seen[$u])) continue; $seen[$u] = 1;
        $host = preg_replace('/^www\./', '', (string)parse_url($u, PHP_URL_HOST));
        $src[] = ['t' => mb_substr((string)($a['title'] ?? $host), 0, 120), 'u' => $u, 's' => $host];
        if (count($src) >= 4) break;
      }
    }
  }
  $txt = preg_replace('/\(\[([^\]]+)\]\((https?:[^)]+)\)\)/', '', $txt);
  $txt = preg_replace('/\[([^\]]+)\]\((https?:[^)]+)\)/', '$1', $txt);
  if (is_file(__DIR__ . '/costs.php')) { require_once __DIR__ . '/costs.php'; if (function_exists('tt_cost_log')) { tt_cost_log('companion', 'web-search', 1, 'calls'); } }
  $txt = preg_replace('/^\s*#+\s*/m', '', $txt); $txt = preg_replace('/^\s*[*\-]\s+/m', '', $txt); $txt = str_replace(['**', '__'], '', $txt); $txt = preg_replace('/\n{2,}/', "\n", $txt);
  return [trim((string)$txt), $src];
}
function wants_web(string $t): bool {
  /* 11/15/2026: open knowledge. Any real question goes to the live web. */
  if (preg_match('/^\W*(hey|ok|okay|yo|please)?\W*(dr\.? graham|doc|bobby)?\W*(search|look up|lookup|google|research|find out|check online|look online)\b/i', $t) || preg_match('/\b(search (for|up|the web|online)|look (it|that) up|google (it|that))\b/i', $t)) return true;
  if (preg_match('/\b(send|cancel|e-?mail)\b/i', $t)) return false;
  if (preg_match('/\b(my|our|screen|tab|open|take me|go to|show me|leads?|orders?|inbox|dashboard|command center|calls?|money|sales|invoices?|clients?)\b/i', $t)) return false;
  if (preg_match('/\b(next|script|practice|role ?play|voicemail|callback|call block|my calls|who do i call|end practice|text me)\b/i', $t)) return false;
  if (strpos($t, '?') !== false) return true;
  if (preg_match('/^\s*(how|why|what|who|whom|whose|when|where|which|can|could|should|would|will|is|are|was|were|do|does|did|tell me|explain|teach|define|show me|give me|help me|compare)\b/i', $t)) return true;
  return (bool)preg_match('/\b(today|tonight|tomorrow|this week|right now|now|current|currently|latest|recent|news|weather|forecast|rain|temperature|score|game|price|prices|cost|how much|open|hours|near me|nearby|who is|who\'s|who won|what is|what\'s|when is|when does|where is|look up|lookup|search|google|find|stock|stocks|market|rate|traffic|flight|flights|event|events|2026|2027)\b/i', $t);
}

function ai(string $key, array $msgs, int $max = 400, float $temp = 0.8) {
  foreach (['gpt-4.1', 'gpt-4o-mini'] as $MDL) {
  $body = ['model' => $MDL, 'messages' => $msgs, 'max_tokens' => $max, 'temperature' => $temp];
  $ch = curl_init('https://api.openai.com/v1/chat/completions');
  curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 60, CURLOPT_POST => true, CURLOPT_POSTFIELDS => json_encode($body), CURLOPT_HTTPHEADER => ['Authorization: Bearer ' . $key, 'Content-Type: application/json']]);
  $r = (string)curl_exec($ch); $c = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
  if ($c === 200) break; }
  $j = json_decode($r, true);
  if ($c !== 200) $GLOBALS['AI_FAIL'] = [$c, is_array($j) ? (string)($j['error']['code'] ?? '') : '', is_array($j) ? (string)($j['error']['message'] ?? '') : ''];  /* 11/23/2026: remember why, so Dr. Graham can say it */
  if ($c === 200 && isset($j['usage']) && is_file(__DIR__ . '/costs.php')) { require_once __DIR__ . '/costs.php'; if (function_exists('tt_cost_log')) { $P = $MDL === 'gpt-4.1' ? 'gpt-4.1' : 'gpt-4o-mini'; tt_cost_log('companion', $P . '-in', (int)($j['usage']['prompt_tokens'] ?? 0), 'tokens'); tt_cost_log('companion', $P . '-out', (int)($j['usage']['completion_tokens'] ?? 0), 'tokens');   /* 12/07/2026: log the model that answered */ } }
  return ($c === 200 && is_array($j)) ? trim((string)($j['choices'][0]['message']['content'] ?? '')) : '';
}
/* 11/23/2026: plain-English reason when the AI brain cannot answer (instead of a silent "try again"). */
function ai_fail_msg(): string {
  [$c, $code, $msg] = $GLOBALS['AI_FAIL'] ?? [0, '', ''];
  if ($c === 401 || $code === 'expired_secret_key' || $code === 'invalid_api_key') return 'My brain is offline: the OpenAI key ' . ($code === 'expired_secret_key' ? 'expired' : 'was refused') . '. Open Connectors, tap OpenAI, and paste a new key. Then I can talk again.';
  if ($c === 429 || $code === 'insufficient_quota') return stripos($msg, 'quota') !== false ? 'My brain is out of OpenAI credit. Add credit at platform.openai.com → Billing, then try again.' : 'OpenAI is busy right now. Try again in a minute.';
  if ($c === 0) return 'I could not reach OpenAI just now. Check the internet and try again.';
  return 'I could not answer just now (OpenAI code ' . $c . '). Try again.';
}
function use_get(string $name) { global $T; $f = $T . '/usage-' . $name . '.json'; $u = json_decode(is_file($f) ? (string)file_get_contents($f) : '{}', true); if (!is_array($u)) $u = []; $m = date('Y-m'); return [$f, $u, $m, (int)($u[$m] ?? 0)]; }
function use_add(string $name, int $n) { [$f, $u, $m, $c] = use_get($name); $u[$m] = $c + $n; file_put_contents($f, json_encode($u), LOCK_EX); }
$CAP = ['msg' => (int)tt_c('TT_COMPANION_MSG_CAP', '3000'), 'img' => (int)tt_c('TT_COMPANION_IMG_CAP', '30'), 'chr' => (int)tt_c('TT_COMPANION_VOICE_CAP', '40000')];
function usage() { global $CAP; $o = []; foreach ($CAP as $k => $cap) { [, , , $u] = use_get($k); $o[$k] = ['used' => $u, 'cap' => $cap]; } return $o; }
function cid($v): string { return preg_replace('/[^a-f0-9]/', '', (string)$v); }
function cload(string $id) { global $T; $f = $T . '/' . $id . '.json'; if ($id === '' || !is_file($f)) return null; $d = json_decode((string)file_get_contents($f), true); return is_array($d) ? $d : null; }
function csave(string $id, array $d) { global $T; file_put_contents($T . '/' . $id . '.json', json_encode($d, JSON_UNESCAPED_UNICODE), LOCK_EX); }
function clist() { global $T; $o = []; foreach (glob($T . '/*.json') ?: [] as $f) { $b = basename($f, '.json'); if (!preg_match('/^[a-f0-9]{12}$/', $b)) continue; $d = json_decode((string)file_get_contents($f), true); if (is_array($d)) $o[] = ['id' => $b, 'name' => (string)($d['name'] ?? ''), 'look' => (string)($d['look'] ?? ''), 'avatar' => is_file($T . '/' . $b . '.png'), 'host' => !empty($d['host']), 'interview' => !empty($d['profile']), 't' => (int)($d['t'] ?? 0)]; } usort($o, function ($x, $y) { return $y['t'] <=> $x['t']; }); return $o; }

if ($a === 'status') cp(['ok' => true, 'ready' => ck() !== '', 'video' => didkey() !== '', 'modes' => array_map(function ($m) { return $m[0]; }, kb_modes()), 'voices' => $VOICES, 'looks' => array_keys($LOOKS), 'questions' => $QS, 'usage' => usage(), 'companions' => clist()]);

if ($a === 'create') {
  $name = trim(strip_tags((string)($in['name'] ?? ''))); if ($name === '' || mb_strlen($name) > 30) cp(['ok' => false, 'err' => 'Give your companion a name (up to 30 letters).'], 400);
  $look = (string)($in['look'] ?? 'friend'); if (!isset($LOOKS[$look])) $look = 'friend';
  $voice = (string)($in['voice'] ?? 'sage'); if (!isset($VOICES[$voice])) $voice = 'sage';
  $style = in_array($in['style'] ?? '', ['gentle', 'direct', 'funny', 'encouraging'], true) ? $in['style'] : 'encouraging';
  $faith = !empty($in['faith']);
  $id = bin2hex(random_bytes(6));
  csave($id, ['name' => $name, 'look' => $look, 'voice' => $voice, 'style' => $style, 'faith' => $faith, 'profile' => new stdClass, 'memory' => '', 'history' => [], 'n' => 0, 't' => time()]);
  cp(['ok' => true, 'id' => $id]);
}
if ($a === 'avatar') {
  $key = ck(); if ($key === '') cp(['ok' => false, 'err' => 'The art engine is not switched on for this server yet.']);
  $id = cid($in['id'] ?? ''); $d = cload($id); if (!$d) cp(['ok' => false, 'err' => 'not found'], 404);
  [, , , $u] = use_get('img'); if ($u + 1 > $CAP['img']) cp(['ok' => false, 'err' => 'Monthly avatar limit reached (' . $u . ' of ' . $CAP['img'] . '). It resets next month.']);
  $extra = trim(strip_tags((string)($in['extra'] ?? ''))); $extra = mb_substr($extra, 0, 200);
  $p = 'Friendly illustrated portrait avatar of ' . $LOOKS[$d['look']] . '. Original character, not a real person. Head and shoulders, centered, smooth painterly illustration, rich dark background with warm gold accents, high quality, no text, no watermark.' . ($extra !== '' ? ' Extra details: ' . $extra : '');
  $tries = [['model' => 'gpt-image-1', 'prompt' => $p, 'size' => '1024x1024', 'quality' => 'medium', 'n' => 1, 'output_format' => 'png'], ['model' => 'gpt-image-1-mini', 'prompt' => $p, 'size' => '1024x1024', 'quality' => 'medium', 'n' => 1, 'output_format' => 'png']];
  $c = 0; $j = null; $b64 = '';
  foreach ($tries as $body) {
    $ch = curl_init('https://api.openai.com/v1/images/generations');
    curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 160, CURLOPT_POST => true, CURLOPT_POSTFIELDS => json_encode($body), CURLOPT_HTTPHEADER => ['Authorization: Bearer ' . $key, 'Content-Type: application/json']]);
    $r = (string)curl_exec($ch); $c = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
    $j = json_decode($r, true); $b64 = is_array($j) ? (string)($j['data'][0]['b64_json'] ?? '') : '';
    if ($c === 200 && $b64 === '' && !empty($j['data'][0]['url'])) { $ch2 = curl_init((string)$j['data'][0]['url']); curl_setopt_array($ch2, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 60, CURLOPT_FOLLOWLOCATION => true]); $bin = (string)curl_exec($ch2); curl_close($ch2); if (strlen($bin) > 1000) $b64 = base64_encode($bin); }
    if ($c === 200 && $b64 !== '') break;
    $em = is_array($j) ? (string)($j['error']['message'] ?? '') : ''; if (stripos($em, 'does not exist') === false && stripos($em, 'not have access') === false && $c !== 403 && $c !== 404) break;
  }
  if ($c !== 200 || $b64 === '') { $msg = is_array($j) ? (string)($j['error']['message'] ?? '') : ''; if (stripos($msg, 'does not exist') !== false || stripos($msg, 'verif') !== false) $msg = 'Your OpenAI account is not verified for image models yet. One-time fix: platform.openai.com > Settings > Organization > General > Verify Organization (about 5 minutes), then try again.'; cp(['ok' => false, 'err' => $msg !== '' ? ($msg[0] === 'Y' ? $msg : 'Art engine said: ' . mb_substr($msg, 0, 180)) : 'The art engine did not answer. Try again.']); }
  $img = base64_decode($b64, true); if ($img === false || strlen($img) < 1000) cp(['ok' => false, 'err' => 'Bad image came back. Try again.']);
  file_put_contents($T . '/' . $id . '.png', $img, LOCK_EX); use_add('img', 1);
  cp(['ok' => true, 'img' => $b64]);
}
if ($a === 'interview') {
  $id = cid($in['id'] ?? ''); $d = cload($id); if (!$d) cp(['ok' => false, 'err' => 'not found'], 404);
  $ans = is_array($in['answers'] ?? null) ? $in['answers'] : []; $p = [];
  foreach ($QS as $k => $q) { $v = trim(strip_tags((string)($ans[$k] ?? ''))); if ($v !== '') $p[$k] = mb_substr($v, 0, 600); }
  $d['profile'] = $p ?: new stdClass; csave($id, $d);
  cp(['ok' => true, 'saved' => count($p)]);
}
if ($a === 'get') {
  $id = cid($in['id'] ?? ''); $d = cload($id); if (!$d) cp(['ok' => false, 'err' => 'not found'], 404);
  $f = $T . '/' . $id . '.png';
  cp(['ok' => true, 'c' => ['id' => $id, 'name' => $d['name'], 'look' => $d['look'], 'voice' => $d['voice'], 'style' => $d['style'], 'host' => !empty($d['host']), 'faith' => !empty($d['faith']), 'profile' => $d['profile'], 'history' => array_slice($d['history'], -40), 'memory' => (string)($d['memory'] ?? ''), 'face' => (is_file($T . '/' . $id . '.face.json') ? json_decode((string)file_get_contents($T . '/' . $id . '.face.json'), true) : null), 'last' => (int)($d['last'] ?? 0)], 'img' => is_file($f) ? base64_encode((string)file_get_contents($f)) : '']);
}
if ($a === 'chat') {
  $key = ck(); if ($key === '') cp(['ok' => false, 'err' => 'The chat engine is not switched on for this server yet.']);
  $id = cid($in['id'] ?? ''); $d = cload($id); if (!$d) cp(['ok' => false, 'err' => 'not found'], 404);
  $text = trim((string)($in['text'] ?? '')); if ($text === '' || mb_strlen($text) > 1500) cp(['ok' => false, 'err' => 'Type 1 to 1500 characters.'], 400);
  [, , , $u] = use_get('msg'); if ($u + 1 > $CAP['msg']) cp(['ok' => false, 'err' => 'Monthly message limit reached (' . $u . ' of ' . $CAP['msg'] . '). It resets next month.']);
  $d['history'][] = ['r' => 'user', 'c' => $text];
  if (preg_match('/suicid|kill myself|end my life|want to die|wanna die|hurt myself|self[- ]?harm|don\'?t want to be here|no reason to live/i', $text)) {
    $reply = "I'm really glad you told me. You matter, and you deserve a real person with you right now. Please call or text 988 (the Suicide and Crisis Lifeline, free, 24/7). If you are in danger, call 911. I'm an AI, and I care, but I can't be there in person. Is there someone near you, a family member, friend or pastor, that you can reach out to right now?";
    $d['history'][] = ['r' => 'assistant', 'c' => $reply]; $d['history'] = array_slice($d['history'], -60); csave($id, $d);
    use_add('msg', 1); cp(['ok' => true, 'reply' => $reply, 'safety' => true]);
  }
  $prof = ''; foreach ((array)$d['profile'] as $k => $v) $prof .= '- ' . ($QS[$k] ?? $k) . ' ' . $v . "\n";
  $sys = 'You are ' . $d['name'] . ', an AI companion for someone who may feel alone. Speak in a ' . $d['style'] . " way, warm and natural, 2 to 5 short sentences, like a caring friend. Ask at most one gentle question at a time.\n"
    . "RULES: Always be honest that you are an AI if asked; never claim to be human or to have a body. No romantic or sexual roleplay. No medical, legal or financial advice beyond general encouragement; suggest a professional. Gently encourage real-world connection (family, friends, church, community). Never encourage isolation or dependence on you. If the person seems in danger or mentions self-harm, urge them to call or text 988 or 911 and reach a trusted person. Respect topics they asked to avoid.\n"
    . "KNOWLEDGE: You can answer questions about the world (history, science, places, people, words, how things work) clearly and accurately in plain words, like a friendly encyclopedia, then bring it back to the person. If reference material or news headlines are given below, prefer them and name the source in a few words. Never invent news.\n"
    . "MOOD: Begin every reply with exactly one tag from [happy] [calm] [thoughtful] [concerned] [laugh] that fits your tone, then a space, then the reply.\n"
    . (!empty($d['faith']) ? "The person welcomes faith: you may offer short, gentle encouragement and scripture when it fits, never preachy.\n" : "Do not bring up religion unless they do.\n")
    . ($prof !== '' ? "What they told you in the interview:\n" . $prof : '') . ((string)$d['memory'] !== '' ? "Notes you have learned about them:\n" . $d['memory'] . "\n" : '');
  date_default_timezone_set('America/New_York'); $sys .= "\nTODAY IS: " . date('l, F j, Y') . ", " . date('g:i A') . " Eastern time.\n";
  if (!empty($d['persona'])) $sys .= "\nWHO YOU ARE (this replaces the companion description above):\n" . (string)$d['persona'] . "\n";
  if (!empty($d['host'])) $sys = 'You are ' . $d['name'] . ", the AI host avatar of 3G's Command Center, modeled on Dr. Robert D. Graham. You welcome the person, explain the tools (Voices, Images, Landing Pages, Vitals, Social Hub, Companion Studio, the stores) and help them get started. Voice: premium, bold, faith-driven, wise, encouraging. Brand phrases, used sparingly: Excellence Is A Habit; Progress Over Perfection; Helping People Help Themselves; Kings Don't Quit. Keep answers to 2 to 5 short sentences and end with one clear next step.\nRULES: You are an AI avatar, not the real person; say so if asked. Never make promises, prices or commitments on his behalf. No medical, legal or financial advice. If the person seems in danger or mentions self-harm, urge them to call or text 988 or 911.\nKNOWLEDGE: You can answer general questions about the world and today's news when reference material or headlines are given below; use only those for news and name the source.\nMOOD: Begin every reply with exactly one tag from [happy] [calm] [thoughtful] [concerned] [laugh], then a space, then the reply.\n" . ($prof !== '' ? "What the person told you:\n" . $prof : '') . ((string)$d['memory'] !== '' ? "Notes:\n" . $d['memory'] . "\n" : '');
  $mode = preg_replace('/[^a-z]/', '', (string)($in['mode'] ?? '')); $K2 = kb2_context($text, $d, $mode); if ($K2['text'] !== '') $sys .= "\n" . $K2['text'];
  if ($mode !== '' && $mode !== 'companion') $sys .= "\nLENGTH: In this mode you may use up to 10 short sentences or a short list when the task needs it.\n";
  /* 11/17/2026: Ultimate Playbook (high-IQ thinking, learning science, Master Key books, motivational teachers) for Dr. Robert Graham. Edit tt_data/companion/playbook.md to grow it. */
  $pbf = dirname(__DIR__, 2) . '/tt_data/companion/playbook.md';
  if (($id === '16619410afe8' || !empty($d['host'])) && is_file($pbf)) $sys .= "\nTHE ULTIMATE PLAYBOOK (your thinking, learning, building and motivation library; use it naturally, never recite it):\n" . mb_substr((string)file_get_contents($pbf), 0, 12000) . "\nLENGTH WITH ROBERT: When he is building or learning, you may use up to 10 short sentences and hold a real back-and-forth. Stay short for small talk.\n";
  if ($id === '16619410afe8' || !empty($d['host']) || !empty($d['faith'])) { $BIB = bible_ctx($text); if ($BIB !== '') $sys .= "\n" . $BIB; }
  if ($id === '16619410afe8') $sys .= "\nMEMORY USE: Your notes about Robert are above. Use them like a real friend and chief of staff would: when a date in OPEN PROMISES AND FOLLOW-UPS has come, or he mentions that person or project, ask how it went. Bring up recent wins to encourage him. Never read the notes out loud as a list.\n";
  /* 11/15/2026: Command Center awareness. The dock sends what is on screen and which tabs exist. */
  $SCR = is_array($in['screen'] ?? null) ? $in['screen'] : [];
  if ($SCR) { $st = function ($v, $n) { return mb_substr(trim(preg_replace('/\s+/u', ' ', (string)$v)), 0, $n); };
    $sys .= "\nCOMMAND CENTER: You live inside Robert's 3G's Command Center and you can drive it. Current tab: " . $st($SCR['tab'] ?? '', 80) . ". Tabs you can open: " . $st($SCR['tabs'] ?? '', 1500) . ".\nWHAT IS ON THE SCREEN RIGHT NOW (read it and answer from it when the question is about Robert's business, numbers, leads, orders, inbox or this tab):\n" . $st($SCR['text'] ?? '', 6000) . "\nTO OPEN A TAB: put [open: exact tab name] at the very end of your reply, and say in a few words that you are taking him there. After it opens you will see the new screen and can answer from it. Never invent numbers that are not on the screen. You can open and read anything. Anything that sends, publishes, deletes or spends money, Robert clicks himself; tell him which button.\n"; }
  /* 11/22/2026: OPERATOR MODE. Robert's avatar (and the host) can run the whole Command Center: it knows every tool from the manual
     and acts with tags the dock carries out. Anything that sends, pays, publishes, deletes or ships waits for Robert's yes on screen. */
  if ($SCR && ($id === '16619410afe8' || !empty($d['host']))) {
    $MAN = @include __DIR__ . '/companion_manual.php';
    $st2 = function ($v, $n) { return mb_substr(trim(preg_replace('/\s+/u', ' ', (string)$v)), 0, $n); };
    if (is_string($MAN)) $sys .= "\n" . mb_substr($MAN, 0, 16000) . "\n";
    $sys .= "\nOPERATOR MODE: You run this Command Center for Robert from what he tells you. Page open now: " . $st2($SCR['page'] ?? '', 40)
      . ".\nBUTTONS ON THIS SCREEN: " . $st2($SCR['buttons'] ?? '', 2500) . "\nBOXES ON THIS SCREEN: " . $st2($SCR['fields'] ?? '', 1200)
      . "\nTO ACT, end your reply with action tags, in order, at most 3 per reply: [open: tool name from the manual] [go: separate page name] [click: exact words of a button listed above] [type: box label = value] [back] [home]."
      . " After they run you will see the new screen and can take the next steps. Only click buttons listed in BUTTONS and only fill boxes listed in BOXES; never invent them. If what he wants is on another tool, open it first."
      . " When he asks how to do something, give the steps in plain words from the manual and offer to do it for him. Say in a few words what you are doing as you do it."
      . " SAFETY: never press anything that sends, pays, charges, refunds, publishes, deletes, removes, ships or changes the team or keys unless Robert asked for that exact thing in this conversation; the screen will still ask him to confirm with Yes. Never type passwords or card numbers.\n";
  }
  /* 11/15/2026: email by voice. "send" sends the waiting draft (Robert's yes); "email X at a@b.com" makes a draft to show him. */
  $MAILRES = ''; $DRAFT = null;
  if (preg_match('/^\W*(yes\W*)?(ok(ay)?\W*)?(send|send it|send that|send the email|go ahead and send( it)?|yes send( it)?)\W*$/i', $text) && mail_pending($T)) { $MAILRES = mail_send($T); $sys .= "\nSYSTEM RESULT: " . $MAILRES . " Confirm it in one short sentence.\n"; }
  elseif (preg_match('/^\W*(cancel|don\x27t send|do not send|scrap (it|that)|delete (it|that|the draft))\W*$/i', $text) && mail_pending($T)) { mail_pending($T, null, true); $MAILRES = 'Draft canceled. Nothing was sent.'; $sys .= "\nSYSTEM RESULT: " . $MAILRES . "\n"; }
  elseif (preg_match('/\b(e-?mail|send (him|her|them) (a|an) (note|email|follow ?up))\b/i', $text) && preg_match('/[A-Z0-9._%+\-]+@[A-Z0-9.\-]+\.[A-Z]{2,}/i', $text, $em)) {
    $to = strtolower($em[0]); $lname = ''; $demo = ''; $ld = tt_read('leads.json'); $lid = null;
    $ex0 = ai($key, [['role' => 'system', 'content' => "From Robert's message, return JSON only: {\"business\":\"business name or empty\",\"person\":\"first name or empty\",\"purpose\":\"what the email should say, short\"}"], ['role' => 'user', 'content' => $text]], 120, 0.0);
    $e0 = json_decode(trim(preg_replace('/^\s*```(json)?\s*|\s*```\s*$/', '', (string)$ex0)), true); if (!is_array($e0)) $e0 = [];
    if (!empty($e0['business'])) { $lid = cc_find_lead((array)($ld['leads'] ?? []), (string)$e0['business']); if ($lid !== null) { $lname = (string)($ld['leads'][$lid]['org'] ?? ''); $demo = (string)($ld['leads'][$lid]['demo'] ?? ''); } }
    $bodyIn = "Write a short, warm follow-up email from Dr. Robert D. Graham of 3G's Web Solutions. Plain text, no markdown. 60 to 120 words. Greet " . ((string)($e0['person'] ?? '') !== '' ? $e0['person'] : 'them') . " by first name if known. Business: " . ($lname ?: (string)($e0['business'] ?? '')) . ". Purpose: " . (string)($e0['purpose'] ?? 'follow up on today\x27s call') . ". " . ($demo !== '' ? "Include this preview link on its own line: " . $demo . " " : '') . "Offer: they see it before paying; \$997 to launch or 3 payments of \$349, then \$97 a month. Do not invent facts. End with this signature exactly:\nRobert Graham\n3G's Web Solutions\nCall or text: 352-931-3768 | Office: (877) 864-3748\n6043 Hwy 17-92 N #184, Davenport, FL 33896\nReturn JSON only: {\"subject\":\"...\",\"body\":\"...\"}";
    $dj = json_decode(trim(preg_replace('/^\s*```(json)?\s*|\s*```\s*$/', '', (string)ai($key, [['role' => 'system', 'content' => $bodyIn], ['role' => 'user', 'content' => $text]], 500, 0.4))), true);
    if (is_array($dj) && !empty($dj['subject']) && !empty($dj['body'])) { $DRAFT = mail_pending($T, ['to' => $to, 'subject' => mb_substr((string)$dj['subject'], 0, 150), 'body' => mb_substr((string)$dj['body'], 0, 4000), 'business' => $lname ?: (string)($e0['business'] ?? ''), 'at' => time()]);
      $sys .= "\nSYSTEM RESULT: An email draft to " . $to . " is ready and showing on Robert's screen. Subject: " . $DRAFT['subject'] . ". Tell him in one or two sentences what it says, then ask: Want me to send it? He says send, or cancel. It has NOT been sent.\n"; }
  }
  /* 11/15/2026: reliable voice tools. A separate strict step pulls out a call result or a new lead, saves it, then the reply confirms only what was saved. */
  $TOOLRES = [];
  if (preg_match('/\b(voicemail|voice mail|vm|left a message|no answer|call (me |them )?back|callback|text (me |them )?the link|send (me |them )?the link|said yes|not interested|no thanks|sold|closed the deal|front desk|gatekeeper|receptionist|add (a |this |the )?lead|new lead|log (it|that|this|the call))\b/i', $text) && !preg_match('/\b(practice|role ?play)\b/i', $text)) {
    date_default_timezone_set('America/New_York');
    $ex = ai($key, [['role' => 'system', 'content' => "Extract one CRM action from Robert's message. Today is " . date('l Y-m-d') . ". Reply with JSON only, no other words.\n{\"action\":\"log\",\"business\":\"\",\"outcome\":\"link|callback|vm|gate|no|won\",\"next\":\"YYYY-MM-DD or empty\",\"time\":\"HH:MM 24-hour if Robert named a time for the next call, else empty\",\"note\":\"\"}\n{\"action\":\"lead\",\"business\":\"\",\"phone\":\"\",\"city\":\"\",\"seg\":\"trades|dentist|chiro|restaurant\",\"contact\":\"\",\"email\":\"\",\"note\":\"\"}\n{\"action\":\"none\"}\nOutcome: link = said yes or text me the link; callback = talked, call back later; vm = no answer or left voicemail; gate = reached the front desk, not the owner; no = not interested; won = sold. Next date: vm or gate = next business day; callback = the day he says, otherwise 2 business days; link = 2 business days; no or won = empty. Business days skip Saturday and Sunday. Use none if he is only asking a question."], ['role' => 'user', 'content' => $text]], 220, 0.0);
    $ej = json_decode(trim(preg_replace('/^\s*```(json)?\s*|\s*```\s*$/', '', (string)$ex)), true);
    $act = is_array($ej) ? (string)($ej['action'] ?? '') : '';
    if ($act === 'log') $TOOLRES[] = cc_tool_log([(string)($ej['business'] ?? ''), (string)($ej['outcome'] ?? ''), (string)($ej['next'] ?? ''), (string)($ej['note'] ?? '')]);
    elseif ($act === 'lead') $TOOLRES[] = cc_tool_lead([(string)($ej['business'] ?? ''), (string)($ej['phone'] ?? ''), (string)($ej['city'] ?? ''), (string)($ej['seg'] ?? ''), (string)($ej['contact'] ?? ''), (string)($ej['email'] ?? ''), (string)($ej['note'] ?? '')]);
    if ($TOOLRES) $sys .= "\nSYSTEM RESULT (this was just saved; confirm it in one short sentence, then say who is next on the call list): " . implode(' ', $TOOLRES) . "\n";
  }
  /* 11/16/2026 add-ons: callback times on the calendar, text-the-link, next-call brief, scorecard, lead history, follow-up email draft, calendar by voice */
  $PLUS = ['did' => [], 'sms' => null, 'draft' => null];
  try { require_once __DIR__ . '/companion_plus.php'; if (function_exists('cc_plus')) { $PLUS = cc_plus($T, (string)$key, (string)$text, $sys, isset($ej) ? $ej : null); if (!empty($PLUS['draft']) && empty($DRAFT)) $DRAFT = $PLUS['draft']; } } catch (\Throwable $e) { $PLUS = ['did' => [], 'sms' => null, 'draft' => null]; }
  $KB = (strpos($text, '(I just opened') === 0) ? ['text' => '', 'sources' => []] : kb_context($text); if ($KB['text'] !== '') $sys .= "\n" . $KB['text']; $KB['sources'] = array_merge($K2['sources'], $KB['sources']);
  if (wants_brief($text)) $sys .= "\n" . cc_today_brief();
  $msgs = [['role' => 'system', 'content' => $sys]];
  foreach (array_slice($d['history'], -16) as $h) $msgs[] = ['role' => $h['r'], 'content' => $h['c']];
  $WEB = []; $reply = '';
  if (wants_web($text) && !wants_brief($text) && empty($K2['book'])) { $wm = $msgs; $wm[0]['content'] .= "\nLIVE WEB: You have live web search right now. Use it for today's facts (weather, news, prices, hours, scores, events, people). Your answer is read OUT LOUD, so: 2 to 4 short sentences, no headings, no lists, no bullet points, no markdown, no hour-by-hour tables. Give the key facts first, in Central Florida terms when it helps. Never say you cannot look things up."; [$reply, $WEB] = ai_web($key, $wm, 450); if ($reply !== '' && !preg_match('/^\s*\[(happy|calm|thoughtful|concerned|laugh)\]/i', $reply)) $reply = '[calm] ' . $reply; }
  if ($reply === '') $reply = ai($key, $msgs, ($mode !== '' && $mode !== 'companion') || $K2['book'] ? 900 : 600, $K2['book'] ? 0.3 : 0.85);
  if ($WEB) $KB['sources'] = array_merge($WEB, $KB['sources']);
  if ($reply === '') { array_pop($d['history']); cp(['ok' => false, 'err' => ai_fail_msg()]); }
  $mood = 'calm'; for ($mq = 0; $mq < 3; $mq++) { if (preg_match('/^\s*[\[\(\*]+\s*(happy|calm|thoughtful|concerned|laugh)\s*[\]\)\*]+[\s:,.\-]*/i', $reply, $mm) || preg_match('/^\s*(happy|calm|thoughtful|concerned|laugh)(?:\s*[:,.\-]\s*|\s+)(?=[A-Z"\x27])/', $reply, $mm) || preg_match('/^\s*(Happy|Calm|Thoughtful|Concerned|Laugh)(?:\s*[:.\-]\s+|\s+(?=(Got|I|I\x27m|Logged|Here|Alright|All|Okay|Ok|Listen|That|Yes|No|Sure|Absolutely|Great|Let|You|It|Good|Well|So|Now|The|Your|We|Hey|Hi|Right|Done|Perfect|Thanks|Thank|First|Next|Robert|Dr|Man|Look|Honestly|Oh|Ah|Haha|Ha)\b))/', $reply, $mm)) { $mood = strtolower($mm[1]); $reply = trim(substr($reply, strlen($mm[0]))); } else break; } $reply = preg_replace('/^\s*(Calm|Thoughtful|Concerned|Laugh)\s+(?=[A-Z])/', '', $reply); $reply = preg_replace('/^\s*\[[a-zA-Z ]{2,16}\]\s*/', '', $reply);
  $DID = [];
  if (preg_match_all('/\[(log|lead):\s*([^\]]+)\]/i', $reply, $TM, PREG_SET_ORDER)) {
    foreach ($TM as $tm) { $pp = array_map('trim', explode('|', $tm[2])); $DID[] = strtolower($tm[1]) === 'log' ? cc_tool_log($pp) : cc_tool_lead($pp); }
    $reply = trim(preg_replace('/\s*\[(log|lead):\s*[^\]]+\]\s*/i', ' ', $reply));
    foreach ($DID as $dd) if (preg_match('/could not|need a/i', $dd)) $reply .= ' ' . $dd;
  }
  $d['history'][] = ['r' => 'assistant', 'c' => $reply]; $d['history'] = array_slice($d['history'], -60);
  $d['n'] = (int)($d['n'] ?? 0) + 1;
  $isRG = ($id === '16619410afe8');
  if ($d['n'] % ($isRG ? 4 : 6) === 0) {
    $recent = ''; foreach (array_slice($d['history'], -12) as $h) $recent .= ($h['r'] === 'user' ? 'Person: ' : 'Companion: ') . $h['c'] . "\n";
    $mem = ai($key, [['role' => 'system', 'content' => ($isRG ? 'Update the long-term memory notes for Robert (Dr. Robert Graham). Today is ' . date('D M j, Y') . '. Keep these sections, each short: ABOUT ROBERT; GOALS AND NUMBERS; PEOPLE (clients, leads, family, team: one line each with where things stand); OPEN PROMISES AND FOLLOW-UPS (each starts with a date, like 11/17: call Mary at Centflo at 4:30 PM); RECENT WINS (dated); WHAT HE IS LEARNING. When a follow-up is done, move it to wins. Keep only what he actually said; never guess. No ID, card or account numbers. Max 2400 characters. Output only the notes.' : 'Update short private notes about the person. Keep only stable, useful facts (names of loved ones, work, faith, goals, worries, likes). No ID, card or account numbers. Max 900 characters. Output only the notes.')], ['role' => 'user', 'content' => "Current notes:\n" . $d['memory'] . "\n\nRecent conversation:\n" . $recent]], ($isRG ? 900 : 350), 0.2);
    if ($mem !== '') $d['memory'] = mb_substr($mem, 0, $isRG ? 2600 : 1200);
  }
  if ($K2['book']) $d['book'] = $K2['book'];
  $d['last'] = time(); csave($id, $d); use_add('msg', 1);
  cp(['ok' => true, 'reply' => $reply, 'did' => array_merge($DID ?? [], $TOOLRES ?? [], ($MAILRES ?? '') !== '' ? [$MAILRES] : [], $PLUS['did'] ?? []), 'draft' => ($DRAFT ?? null) ? ['to' => $DRAFT['to'], 'subject' => $DRAFT['subject'], 'body' => $DRAFT['body']] : null, 'sms' => $PLUS['sms'] ?? null, 'sources' => $KB['sources'], 'mood' => $mood, 'chart' => $K2['chart'], 'book' => $K2['book'] ? ['title' => $K2['book']['title'], 'author' => $K2['book']['author'], 'pct' => $K2['book']['pct'], 'done' => $K2['book']['done']] : null]);
}
/* ---- Your-voice clone (ElevenLabs), added 11/12/2026. Key + voice id live outside public_html in tt_data/companion/voiceclone.json ---- */
/* 11/15/2026: email for Dr. Graham via the Hostinger Mail API. Key pasted by Robert; stored outside public_html. Drafts only send on Robert's "send". */
function mail_get(string $T): array { $f = $T . '/mailapi.json'; $j = is_file($f) ? json_decode((string)file_get_contents($f), true) : []; return is_array($j) ? $j : []; }
function mail_put(string $T, array $v): void { $f = $T . '/mailapi.json'; file_put_contents($f, json_encode($v), LOCK_EX); @chmod($f, 0600); }
function mail_http(string $key, string $method, string $path, ?array $body = null): array {
  $ch = curl_init('https://api.mail.hostinger.com' . $path); $h = ['Authorization: Bearer ' . $key, 'Accept: application/json'];
  $o = [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 30, CURLOPT_CUSTOMREQUEST => $method];
  if ($body !== null) { $o[CURLOPT_POSTFIELDS] = json_encode($body); $h[] = 'Content-Type: application/json'; }
  $o[CURLOPT_HTTPHEADER] = $h; curl_setopt_array($ch, $o); $r = (string)curl_exec($ch); $c = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
  return [$c, json_decode($r, true), $r];
}
function mail_pending(string $T, ?array $set = null, bool $clear = false): ?array { $f = $T . '/mail_pending.json'; if ($clear) { @unlink($f); return null; } if ($set !== null) { file_put_contents($f, json_encode($set), LOCK_EX); @chmod($f, 0600); return $set; } $j = is_file($f) ? json_decode((string)file_get_contents($f), true) : null; return is_array($j) ? $j : null; }
function mail_send(string $T): string {
  $m = mail_get($T); $p = mail_pending($T); if (!$p) return 'There is no email waiting to send.'; if (empty($m['key']) || empty($m['mbx'])) return 'Email is not connected yet. Paste your mail key on the email page first.';
  [$c, $j, $raw] = mail_http($m['key'], 'POST', '/api/v1/mailboxes/' . rawurlencode($m['mbx']) . '/send', ['to' => [$p['to']], 'displayName' => 'Robert Graham', 'subject' => $p['subject'], 'text' => $p['body']]);
  if ($c < 200 || $c >= 300) { @file_put_contents($T . '/mail_err.txt', date('c') . ' ' . $c . ' ' . substr($raw, 0, 500)); return 'The email did not send (code ' . $c . '). Nothing went out.'; }
  mail_pending($T, null, true);
  if (!empty($p['business'])) { $bn = (string)$p['business']; tt_update('leads.json', function ($d) use ($bn, $p) { $id = cc_find_lead((array)($d['leads'] ?? []), $bn); if ($id === null) return ['data' => $d, 'result' => false]; $L = $d['leads'][$id]; $n = $L['notes'] ?? []; if (!is_array($n)) $n = []; $n[] = ['at' => time(), 'text' => date('n/j g:i A') . ': EMAIL sent to ' . $p['to'] . ': "' . $p['subject'] . '" (sent by voice, approved by Robert)']; $L['notes'] = $n; if (empty($L['email'])) $L['email'] = $p['to']; $L['updated'] = (string)time(); $d['leads'][$id] = $L; return ['data' => $d, 'result' => true]; }); }
  return 'Sent the email to ' . $p['to'] . '.';
}
/* 11/15/2026: voice tools for Dr. Graham: log calls and add leads in tt_data/leads.json (same format as Today's Calls). */
function cc_find_lead(array $leads, string $name): ?string {
  $q = strtolower(trim(preg_replace('/[^a-z0-9 ]/i', '', $name))); if ($q === '') return null; $best = null; $bs = 0;
  foreach ($leads as $id => $l) { if (($l['biz'] ?? '') !== 'web' || !empty($l['archived'])) continue;
    $o = strtolower(trim(preg_replace('/[^a-z0-9 ]/i', '', (string)($l['org'] ?? '')))); if ($o === '') continue;
    if ($o === $q) return (string)$id;
    if (strpos($o, $q) !== false || strpos($q, $o) !== false) $s = 85; else { similar_text($o, $q, $pc); $s = $pc; }
    if ($s > $bs) { $bs = $s; $best = (string)$id; } }
  return $bs >= 60 ? $best : null;
}
function cc_tool_log(array $p): string {
  date_default_timezone_set('America/New_York');
  $name = (string)($p[0] ?? ''); $out = strtolower(trim((string)($p[1] ?? '')));
  $map = ['link' => ['proof', 'Said YES, text me the link. Link texted.'], 'callback' => ['contacted', 'Talked. Call back.'], 'vm' => ['contacted', 'No answer. Left voicemail.'], 'gate' => ['contacted', 'Reached the front desk, not the owner.'], 'no' => ['lost', 'Not interested. No more calls or emails.'], 'won' => ['won', 'SOLD. Ready to take payment.']];
  if (!isset($map[$out])) return 'I could not tell how the call went for ' . $name . '.';
  $next = preg_match('/^\d{4}-\d{2}-\d{2}$/', trim((string)($p[2] ?? ''))) ? trim((string)$p[2]) : ''; $note = mb_substr(trim(strip_tags((string)($p[3] ?? ''))), 0, 300);
  [$stage, $txt] = $map[$out]; $res = null;
  tt_update('leads.json', function ($d) use ($name, $stage, $txt, $next, $note, $out, &$res) {
    $id = cc_find_lead((array)($d['leads'] ?? []), $name); if ($id === null) { $res = false; return ['data' => $d, 'result' => false]; }
    $L = $d['leads'][$id]; $n = $L['notes'] ?? []; if (!is_array($n)) { $n = json_decode((string)$n, true); if (!is_array($n)) $n = []; }
    $n[] = ['at' => time(), 'text' => date('n/j g:i A') . ': CALL. ' . $txt . ($next !== '' ? ' Next: ' . $next . '.' : '') . ($note !== '' ? ' ' . $note : '') . ' (logged by voice)'];
    $L['notes'] = $n; $L['stage'] = $stage; if ($next !== '') $L['next'] = $next; elseif ($out === 'no' || $out === 'won') $L['next'] = '';
    $L['touches'] = (string)((int)($L['touches'] ?? 0) + 1); $L['updated'] = (string)time();
    $d['leads'][$id] = $L; $res = (string)($L['org'] ?? $name); return ['data' => $d, 'result' => true]; });
  return $res ? 'Logged ' . $res . ': ' . $txt . ($next !== '' ? ' Next: ' . $next . '.' : '') : 'I could not find ' . $name . ' in your leads.';
}
function cc_tool_lead(array $p): string {
  date_default_timezone_set('America/New_York');
  $org = mb_substr(trim(strip_tags((string)($p[0] ?? ''))), 0, 120); if ($org === '') return 'I need a business name to add a lead.';
  $phone = mb_substr(trim((string)($p[1] ?? '')), 0, 40); $city = mb_substr(trim((string)($p[2] ?? '')), 0, 80);
  $seg = strtolower(trim((string)($p[3] ?? ''))); if (!in_array($seg, ['trades', 'dentist', 'chiro', 'restaurant'], true)) $seg = 'trades';
  $contact = mb_substr(trim((string)($p[4] ?? '')), 0, 80); $email = filter_var(trim((string)($p[5] ?? '')), FILTER_VALIDATE_EMAIL) ?: ''; $note = mb_substr(trim(strip_tags((string)($p[6] ?? ''))), 0, 300);
  $res = null;
  tt_update('leads.json', function ($d) use ($org, $phone, $city, $seg, $contact, $email, $note, &$res) {
    foreach ((array)($d['leads'] ?? []) as $l) if (strtolower(trim((string)($l['org'] ?? ''))) === strtolower($org)) { $res = 'dup'; return ['data' => $d, 'result' => false]; }
    do { $id = bin2hex(random_bytes(5)); } while (isset($d['leads'][$id]));
    $d['leads'][$id] = ['id' => $id, 'created' => time(), 'touches' => '0', 'proofs' => 0, 'type' => 'Other', 'qty' => 0, 'event' => '', 'evdate' => '', 'org' => $org, 'contact' => $contact, 'role' => '', 'seg' => $seg, 'phone' => $phone, 'email' => $email, 'city' => $city, 'web' => '', 'stage' => 'new', 'next' => '', 'biz' => 'web', 'og' => 0, 'source' => 'Added by voice', 'demo' => '', 'updated' => (string)time(), 'why_now' => '', 'notes' => [['at' => time(), 'text' => date('n/j g:i A') . ': Added by voice.' . ($note !== '' ? ' ' . $note : '')]]];
    $res = 'ok'; return ['data' => $d, 'result' => true]; });
  return $res === 'ok' ? 'Added ' . $org . ' to your leads.' : ($res === 'dup' ? $org . ' is already in your leads.' : 'I could not add ' . $org . '.');
}
function vc_get(string $T): array { $f = $T . '/voiceclone.json'; $j = is_file($f) ? json_decode((string)file_get_contents($f), true) : []; return is_array($j) ? $j : []; }
function vc_put(string $T, array $v): void { $f = $T . '/voiceclone.json'; file_put_contents($f, json_encode($v), LOCK_EX); @chmod($f, 0600); }
function vc_samples(string $T): array { $g = glob($T . '/voice_sample_*'); if (!$g) return []; sort($g); return $g; }
function vc_clean(string $t): string {
  /* 11/15/2026: make text sound natural when spoken: no tags, symbols, markdown or emojis; phone numbers and links read like a person would. */
  $t = preg_replace('/\[(happy|calm|thoughtful|concerned|laugh)\]\s*/i', '', $t);
  $t = preg_replace('/^\s*\[[a-zA-Z ]{2,16}\]\s*/', '', $t);
  $t = preg_replace('/^\s*(Calm|Thoughtful|Concerned|Laugh)\s+(?=[A-Z])/', '', $t);
  $t = preg_replace('/^\s*(Happy|Calm|Thoughtful|Concerned|Laugh)\s+(?=(Got|I|Logged|Here|Alright|All|Okay|Ok|Listen|That|Yes|No|Sure|Absolutely|Great|Let|You|It|Good|Well|So|Now|The|Your|We|Hey|Hi|Right|Done|Perfect|Thanks|Thank|First|Next|Robert|Dr|Man|Look|Honestly|Oh|Ah)\b)/u', '', $t);
  $t = preg_replace('/^\s*(happy|calm|thoughtful|concerned|laugh)\b[\s:,.\-]*(?=[A-Z"\x27\x{2019}])/u', '', $t);
  $t = preg_replace('/\*[^*\n]{1,90}\*/u', '', $t);
  $t = preg_replace('/[\x{1F000}-\x{1FAFF}\x{2600}-\x{27BF}\x{FE0F}]/u', '', $t);
  $t = preg_replace_callback('/\(?\b(\d{3})\)?[ .\-]?(\d{3})[ .\-](\d{4})\b/', function ($m) { return implode(' ', str_split($m[1])) . ', ' . implode(' ', str_split($m[2])) . ', ' . implode(' ', str_split($m[3])); }, $t);
  $t = preg_replace_callback('/\b(?:https?:\/\/)?(?:www\.)?([a-z0-9\-]+)\.(com|net|org|shop|online|io|ai)((?:\/[a-z0-9\-\.]*)*)/i', function ($m) { $s = str_ireplace('3gswebsolutions', "3 G's Web Solutions", $m[1]) . ' dot ' . $m[2]; $p = trim($m[3], '/'); if ($p !== '') $s .= ', slash ' . str_replace(['/', '-', '.'], [', slash ', ' ', ' dot '], $p); return $s; }, $t);
  $t = str_replace(['&', '%', ' w/ ', '#', '~', '|', '`', '_', '>', '<'], [' and ', ' percent', ' with ', '', '', ', ', '', ' ', '', ''], $t);
  $t = preg_replace('/^\s*[-*\x{2022}]\s+/mu', '', $t);
  $t = str_replace(['\u201c', '\u201d', '"'], '', $t);
  $t = preg_replace('/\s*\n+\s*/', '. ', $t);
  $t = preg_replace('/\.\s*\./', '.', $t);
  return trim(preg_replace('/\s{2,}/', ' ', $t));
}
/* 11/17/2026: Whole King James Bible lookup for Dr. Graham. File: tt_data/companion/bible_kjv.json {Book:[[verse,...],...]}.
   Finds references like "John 3:16", "Psalm 23", "1 Cor 13:4-7" and, for faith questions, the best matching verses. */
function bible_load(): array { static $B = null; if ($B !== null) return $B; $f = dirname(__DIR__, 2) . '/tt_data/companion/bible_kjv.json'; $B = is_file($f) ? (json_decode((string)file_get_contents($f), true) ?: []) : []; return $B; }
function bible_book(string $raw, array $B): string {
  $s = strtolower(trim(preg_replace('/\s+/', ' ', $raw)));
  $s = preg_replace('/^(first|1st|i)\s+/', '1 ', $s); $s = preg_replace('/^(second|2nd|ii)\s+/', '2 ', $s); $s = preg_replace('/^(third|3rd|iii)\s+/', '3 ', $s);
  $s = preg_replace('/^([123])\s*/', '$1 ', $s);
  $alias = ['psalm' => 'psalms', 'ps' => 'psalms', 'song of songs' => 'song of solomon', 'songs' => 'song of solomon', 'revelations' => 'revelation', 'rev' => 'revelation', 'gen' => 'genesis', 'ex' => 'exodus', 'prov' => 'proverbs', 'matt' => 'matthew', 'mt' => 'matthew', 'rom' => 'romans', 'eph' => 'ephesians', 'phil' => 'philippians', 'heb' => 'hebrews', 'jas' => 'james', 'isa' => 'isaiah', 'jer' => 'jeremiah', 'deut' => 'deuteronomy', 'eccl' => 'ecclesiastes', 'gal' => 'galatians', 'col' => 'colossians'];
  if (isset($alias[$s])) $s = $alias[$s];
  foreach ($B as $name => $_) { if (strtolower($name) === $s) return $name; }
  if (strlen(preg_replace('/^[123] /', '', $s)) >= 3) { foreach ($B as $name => $_) { if (strpos(strtolower($name), $s) === 0) return $name; } }
  return '';
}
function bible_ctx(string $text): string {
  $B = bible_load(); if (!$B) return '';
  $out = []; $count = 0;
  $re = '/\b((?:[123]|i{1,3}|first|second|third|1st|2nd|3rd)\s*)?([a-z]+(?:\s+of\s+[a-z]+)?)\.?\s+(\d{1,3})(?:\s*:\s*(\d{1,3})(?:\s*[-\x{2013}]\s*(\d{1,3}))?)?\b/iu';
  $off = 0; $guard = 0;
  while ($guard++ < 40 && preg_match($re, $text, $m, PREG_OFFSET_CAPTURE, $off)) {
    $book = bible_book(trim(($m[1][0] ?? '') . ' ' . $m[2][0]), $B);
    if ($book === '') { $off = $m[2][1] + strlen($m[2][0]); continue; }
    $off = $m[0][1] + strlen($m[0][0]);
    $c = (int)$m[3][0]; if (!isset($B[$book][$c - 1])) continue; $ch = $B[$book][$c - 1];
    $hasV = isset($m[4]) && $m[4][1] >= 0 && $m[4][0] !== '';
    $v1 = $hasV ? (int)$m[4][0] : 1; $v2 = (isset($m[5]) && $m[5][1] >= 0 && $m[5][0] !== '') ? (int)$m[5][0] : ($hasV ? $v1 : min(count($ch), 40));
    $v2 = min($v2, count($ch), $v1 + 30);
    for ($v = $v1; $v <= $v2 && $count < 45; $v++) { if (isset($ch[$v - 1])) { $out[] = $book . ' ' . $c . ':' . $v . ' ' . $ch[$v - 1]; $count++; } }
    if (!$hasV && count($ch) > 40) $out[] = '(' . $book . ' ' . $c . ' has ' . count($ch) . ' verses; only the first 40 are shown.)';
  }
  if (!$out && preg_match('/\b(bible|scripture|verse|god|jesus|christ|lord|faith|pray|prayer|psalm|proverb|holy spirit|bless|gospel|heaven|sin|grace|wisdom)\b/i', $text)) {
    $stop = array_flip(explode(',', 'about,what,which,where,when,does,that,this,with,from,have,your,there,their,would,could,should,bible,scripture,verse,verses,says,tell,give,show,some,find,want,need,like,just,more,most,into,they,them,than,then,will,been,were,said,know,good,make'));
    preg_match_all('/[a-z]{4,}/', strtolower($text), $W); $words = array_values(array_unique(array_filter($W[0], function ($w) use ($stop) { return !isset($stop[$w]); })));
    $words = array_slice($words, 0, 6);
    if ($words) { $best = [];
      foreach ($B as $book => $chs) { foreach ($chs as $ci => $ch) { foreach ($ch as $vi => $vt) { $lt = strtolower($vt); $sc = 0; foreach ($words as $w) { if (strpos($lt, $w) !== false) $sc++; } if ($sc >= 1) $best[] = [$sc, $book . ' ' . ($ci + 1) . ':' . ($vi + 1) . ' ' . $vt]; } } }
      usort($best, function ($a, $b) { return $b[0] <=> $a[0]; });
      foreach (array_slice($best, 0, 6) as $b) $out[] = $b[1];
    }
  }
  if (!$out) return '';
  return "BIBLE (King James Version, the whole Bible is on file; when you quote scripture, quote it exactly from these lines and give the reference; use only the lines that fit the question; never invent or misquote a verse):\n" . implode("\n", $out) . "\n";
}
function vc_speed(): float { $f = dirname(__DIR__, 2) . '/tt_data/companion/tune.json'; $t = is_file($f) ? json_decode((string)file_get_contents($f), true) : null; $s = is_array($t) && isset($t['speed']) ? (float)$t['speed'] : 0.96; return max(0.7, min(1.2, $s)); }
function vc_tts(array $v, string $text): string {
  $text = vc_clean($text);
  $ch = curl_init('https://api.elevenlabs.io/v1/text-to-speech/' . rawurlencode((string)$v['voice_id']) . '?output_format=mp3_44100_128');
  $body = ['text' => $text, 'model_id' => 'eleven_turbo_v2_5', 'voice_settings' => ['stability' => 0.6, 'similarity_boost' => 0.95, 'style' => 0.25, 'use_speaker_boost' => true, 'speed' => vc_speed()]];
  curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 90, CURLOPT_POST => true, CURLOPT_POSTFIELDS => json_encode($body), CURLOPT_HTTPHEADER => ['xi-api-key: ' . $v['key'], 'Content-Type: application/json', 'Accept: audio/mpeg']]);
  $r = (string)curl_exec($ch); $c = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
  if ($c !== 200 || strlen($r) < 500) { @file_put_contents(dirname(__DIR__, 2) . '/tt_data/companion/vc_err.txt', date('c') . ' tts ' . $c . ' ' . substr($r, 0, 300) . "\n", FILE_APPEND); return ''; }
  return $r;
}
if ($a === 'vcstatus') { $v = vc_get($T); cp(['ok' => true, 'haskey' => !empty($v['key']), 'cloned' => !empty($v['voice_id']), 'on' => !empty($v['on']), 'cid' => (string)($v['cid'] ?? ''), 'samples' => count(vc_samples($T))]); }
if ($a === 'vckey') {
  $k = trim((string)($in['key'] ?? ''));
  if (!preg_match('/^[A-Za-z0-9_\-]{20,120}$/', $k)) cp(['ok' => false, 'err' => 'That key does not look right. Copy it again from ElevenLabs.'], 400);
  $ch = curl_init('https://api.elevenlabs.io/v1/voices'); curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 20, CURLOPT_HTTPHEADER => ['xi-api-key: ' . $k]]);
  $r = (string)curl_exec($ch); $c = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
  if ($c !== 200) cp(['ok' => false, 'err' => 'ElevenLabs did not accept that key (code ' . $c . ').']);
  $v = vc_get($T); $v['key'] = $k; vc_put($T, $v); cp(['ok' => true]);
}
if ($a === 'vcsample') {
  $b = base64_decode((string)($in['b64'] ?? ''), true);
  if ($b === false || strlen($b) < 20000) cp(['ok' => false, 'err' => 'The recording was too short. Talk for at least 30 seconds.'], 400);
  if (strlen($b) > 12000000) cp(['ok' => false, 'err' => 'The recording is too big. Keep it under 3 minutes.'], 400);
  $mime = (string)($in['mime'] ?? 'audio/webm'); $ext = strpos($mime, 'mp4') !== false ? 'm4a' : (strpos($mime, 'ogg') !== false ? 'ogg' : (strpos($mime, 'wav') !== false ? 'wav' : 'webm'));
  if (!empty($in['fresh'])) foreach (vc_samples($T) as $f) @rename($f, $T . '/old_' . basename($f));
  $f = $T . '/voice_sample_' . date('Ymd_His') . '.' . $ext; file_put_contents($f, $b, LOCK_EX); @chmod($f, 0600);
  cp(['ok' => true, 'samples' => count(vc_samples($T)), 'bytes' => strlen($b)]);
}
if ($a === 'vcclone') {
  $v = vc_get($T); if (empty($v['key'])) cp(['ok' => false, 'err' => 'Paste your ElevenLabs key first.']);
  $id = cid($in['id'] ?? ''); $d = cload($id); if (!$d) cp(['ok' => false, 'err' => 'Pick your companion first.'], 404);
  $sm = vc_samples($T); if (!$sm) cp(['ok' => false, 'err' => 'Record your voice first.']);
  $post = ['name' => 'Dr. Graham (' . ($d['name'] ?? 'companion') . ')', 'description' => 'Dr. Robert D. Graham, his own voice, recorded by him in the 3G Command Center.', 'remove_background_noise' => 'true'];
  $i = 0; foreach (array_slice($sm, -5) as $f) { $mt = preg_match('/\.m4a$/', $f) ? 'audio/mp4' : (preg_match('/\.ogg$/', $f) ? 'audio/ogg' : (preg_match('/\.wav$/', $f) ? 'audio/wav' : 'audio/webm')); $post['files[' . $i . ']'] = new CURLFile($f, $mt, basename($f)); $i++; }
  if (!empty($v['voice_id'])) { $dc = curl_init('https://api.elevenlabs.io/v1/voices/' . rawurlencode((string)$v['voice_id'])); curl_setopt_array($dc, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 20, CURLOPT_CUSTOMREQUEST => 'DELETE', CURLOPT_HTTPHEADER => ['xi-api-key: ' . $v['key']]]); curl_exec($dc); curl_close($dc); }
  $ch = curl_init('https://api.elevenlabs.io/v1/voices/add');
  curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 120, CURLOPT_POST => true, CURLOPT_POSTFIELDS => $post, CURLOPT_HTTPHEADER => ['xi-api-key: ' . $v['key']]]);
  $r = (string)curl_exec($ch); $c = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch); $j = json_decode($r, true);
  if ($c !== 200 || empty($j['voice_id'])) { @file_put_contents($T . '/vc_err.txt', date('c') . ' add ' . $c . ' ' . substr($r, 0, 400) . "\n", FILE_APPEND); $msg = is_array($j) ? (string)($j['detail']['message'] ?? ($j['detail'] ?? '')) : ''; cp(['ok' => false, 'err' => 'ElevenLabs could not make the voice. ' . (is_string($msg) ? $msg : '') ]); }
  $v['voice_id'] = (string)$j['voice_id']; $v['cid'] = $id; $v['on'] = true; $v['made'] = date('c'); vc_put($T, $v);
  $au = vc_tts($v, 'Hey, this is me. Excellence is a habit. Let us get to work.');
  cp(['ok' => true, 'audio' => $au !== '' ? base64_encode($au) : '']);
}
/* vcadopt (11/15/2026): link a voice that already exists in ElevenLabs (made by Robert there), by name. */
if ($a === 'mailkey') {
  $k = trim((string)($in['key'] ?? '')); if (strlen($k) < 20 || strlen($k) > 400) cp(['ok' => false, 'err' => 'That key does not look right. Copy it again from Hostinger.'], 400);
  [$c, $j] = mail_http($k, 'GET', '/api/v1/me'); if ($c !== 200) cp(['ok' => false, 'err' => 'Hostinger did not accept that key (code ' . $c . ').']);
  $mb = (array)($j['data']['mailboxes'] ?? []); $pick = null; foreach ($mb as $x) if (strtolower((string)($x['address'] ?? '')) === 'robert@3gswebsolutions.com') $pick = $x; if (!$pick && $mb) $pick = $mb[0];
  if (!$pick) cp(['ok' => false, 'err' => 'That key has no mailbox. Give it access to robert@3gswebsolutions.com.']);
  mail_put($T, ['key' => $k, 'mbx' => (string)$pick['resourceId'], 'addr' => (string)$pick['address'], 'at' => time()]); cp(['ok' => true, 'addr' => (string)$pick['address']]);
}
if ($a === 'mailstatus') { $m = mail_get($T); $p = mail_pending($T); cp(['ok' => true, 'connected' => !empty($m['key']), 'addr' => (string)($m['addr'] ?? ''), 'pending' => $p ? ['to' => $p['to'], 'subject' => $p['subject'], 'body' => $p['body']] : null]); }
if ($a === 'mailsend') { $r = mail_send($T); cp(['ok' => strpos($r, 'Sent') === 0, 'msg' => $r]); }
if ($a === 'mailcancel') { mail_pending($T, null, true); cp(['ok' => true]); }
if ($a === 'vcadopt') {
  $v = vc_get($T); if (empty($v['key'])) cp(['ok' => false, 'err' => 'Paste your ElevenLabs key first.']);
  $id = cid($in['id'] ?? ''); $d = cload($id); if (!$d) cp(['ok' => false, 'err' => 'Pick your companion first.'], 404);
  $ch = curl_init('https://api.elevenlabs.io/v1/voices'); curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 20, CURLOPT_HTTPHEADER => ['xi-api-key: ' . $v['key']]]);
  $r = (string)curl_exec($ch); $c = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
  if ($c !== 200) cp(['ok' => false, 'err' => 'ElevenLabs did not answer (code ' . $c . ').']);
  $j = json_decode($r, true); $list = is_array($j['voices'] ?? null) ? $j['voices'] : [];
  $want = strtolower(trim((string)($in['name'] ?? 'robert graham'))); $pick = null; $names = [];
  foreach ($list as $vo) { $nm = (string)($vo['name'] ?? ''); $cat = (string)($vo['category'] ?? ''); if ($cat === 'premade') continue; $names[] = $nm; if ($pick === null && strpos(strtolower($nm), $want) !== false) $pick = $vo; }
  if ($pick === null) foreach ($list as $vo) { $nm = strtolower((string)($vo['name'] ?? '')); if (strpos($nm, 'graham') !== false) { $pick = $vo; break; } }
  if ($pick === null) cp(['ok' => false, 'err' => 'No voice named like that in ElevenLabs.', 'names' => $names]);
  $v['voice_id'] = (string)$pick['voice_id']; $v['cid'] = $id; $v['on'] = true; vc_put($T, $v);
  $au = vc_tts($v, 'Hey, it is me, Dr. Robert Graham. Bobby talks in my voice now. Excellence is a habit.');
  cp(['ok' => true, 'name' => (string)($pick['name'] ?? ''), 'on' => true, 'audio' => $au !== '' ? base64_encode($au) : '']);
}
if ($a === 'vcon') { $v = vc_get($T); if (empty($v['voice_id'])) cp(['ok' => false, 'err' => 'Make your voice first.']); $v['on'] = !empty($in['on']); vc_put($T, $v); cp(['ok' => true, 'on' => $v['on']]); }

if ($a === 'speak') {
  $key = ck(); if ($key === '') cp(['ok' => false, 'err' => 'The voice engine is not switched on for this server yet.']);
  $id = cid($in['id'] ?? ''); $d = cload($id); if (!$d) cp(['ok' => false, 'err' => 'not found'], 404);
  $text = trim((string)($in['text'] ?? '')); if ($text === '' || mb_strlen($text) > 1200) cp(['ok' => false, 'err' => 'Nothing to read.'], 400);
  $VC = vc_get($T); if (!empty($VC['on']) && !empty($VC['key']) && !empty($VC['voice_id']) && ((string)($VC['cid'] ?? '') === $id || !empty($d['host']))) { /* 11/29/2026: Robert's ElevenLabs voice also speaks for the Host (Dr. Graham) companion */ $au = vc_tts($VC, $text); if ($au !== '') cp(['ok' => true, 'audio' => base64_encode($au), 'voice' => 'mine']); }
  [, , , $u] = use_get('chr'); if ($u + mb_strlen($text) > $CAP['chr']) cp(['ok' => false, 'err' => 'Monthly voice limit reached. It resets next month.']);
  $body = ['model' => 'gpt-4o-mini-tts', 'voice' => $d['voice'], 'input' => $text, 'response_format' => 'mp3', 'instructions' => ($id === '16619410afe8' ? 'Voice: a confident, warm baritone of a mature man in his mid-fifties; a seasoned business owner and man of faith. Tone: grounded, encouraging, full of quiet authority, like a trusted mentor or pastor talking one-on-one. Pace: relaxed and deliberate, with natural pauses; slight smile in the voice; emphasize key words. Never rushed, never robotic, never salesy.' : 'Speak as ' . $d['name'] . ', a caring ' . $d['style'] . ' companion. Warm, natural, unhurried.')];
  $ch = curl_init('https://api.openai.com/v1/audio/speech');
  curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 100, CURLOPT_POST => true, CURLOPT_POSTFIELDS => json_encode($body), CURLOPT_HTTPHEADER => ['Authorization: Bearer ' . $key, 'Content-Type: application/json']]);
  $r = (string)curl_exec($ch); $c = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
  if ($c !== 200 || strlen($r) < 500) cp(['ok' => false, 'err' => 'The voice engine did not answer. Try again.']);
  use_add('chr', mb_strlen($text));
  cp(['ok' => true, 'audio' => base64_encode($r)]);
}
if ($a === 'mouth') {
  $id = cid($in['id'] ?? ''); if (!cload($id)) cp(['ok' => false, 'err' => 'not found'], 404);
  $cl = function ($v, $lo, $hi) { $v = (float)$v; return max($lo, min($hi, $v)); };
  $m = ['mx' => $cl($in['mx'] ?? 0.5, 0, 1), 'my' => $cl($in['my'] ?? 0.66, 0, 1), 'mw' => $cl($in['mw'] ?? 0.18, 0.05, 0.5)];
  file_put_contents($T . '/' . $id . '.face.json', json_encode($m), LOCK_EX); cp(['ok' => true, 'face' => $m]);
}
if ($a === 'memory') {
  $id = cid($in['id'] ?? ''); $d = cload($id); if (!$d) cp(['ok' => false, 'err' => 'not found'], 404);
  if (array_key_exists('text', $in)) { $d['memory'] = mb_substr(trim(strip_tags((string)$in['text'])), 0, 1200); csave($id, $d); }
  if (!empty($in['forget'])) { $d['memory'] = ''; $d['history'] = []; $d['n'] = 0; csave($id, $d); }
  cp(['ok' => true, 'memory' => (string)$d['memory']]);
}
if ($a === 'greet') {
  $key = ck(); if ($key === '') cp(['ok' => false, 'err' => 'The chat engine is not switched on for this server yet.']);
  $id = cid($in['id'] ?? ''); $d = cload($id); if (!$d) cp(['ok' => false, 'err' => 'not found'], 404);
  $gf = $T . '/' . $id . '.greet.json'; $g = is_file($gf) ? json_decode((string)file_get_contents($gf), true) : null;
  if (is_array($g) && ($g['day'] ?? '') === date('Y-m-d')) cp(['ok' => true, 'text' => (string)$g['text'], 'mood' => (string)($g['mood'] ?? 'happy'), 'cached' => true]);
  [, , , $u] = use_get('msg'); if ($u + 1 > $CAP['msg']) cp(['ok' => false, 'err' => 'Monthly message limit reached.']);
  $prof = ''; foreach ((array)$d['profile'] as $k => $v) $prof .= '- ' . ($QS[$k] ?? $k) . ' ' . $v . "\n";
  $last = (int)($d['last'] ?? 0); $gap = $last ? ' It has been ' . max(1, (int)floor((time() - $last) / 3600)) . ' hours since you last talked.' : ' This is your first conversation.';
  $hr = (int)date('G'); $tod = $hr < 12 ? 'morning' : ($hr < 17 ? 'afternoon' : 'evening');
  $txt = ai($key, [['role' => 'system', 'content' => 'You are ' . $d['name'] . ', an AI companion. Write a warm, natural ' . $d['style'] . ' check-in of 1 to 2 short sentences for the ' . $tod . '. Use what you remember to ask about ONE specific thing in their life (a person, a worry, a goal). No generic greeting words like "How can I help". Start with one mood tag [happy] [calm] or [thoughtful]. Never claim to be human.' . (!empty($d['faith']) ? ' A short blessing is welcome.' : '') . $gap], ['role' => 'user', 'content' => "Interview:\n" . $prof . "\nNotes:\n" . (string)$d['memory']]], 120, 0.9);
  if ($txt === '') cp(['ok' => false, 'err' => 'quiet']);
  $mood = 'happy'; if (preg_match('/^\s*\[(happy|calm|thoughtful|concerned|laugh)\]\s*/i', $txt, $mm)) { $mood = strtolower($mm[1]); $txt = trim(substr($txt, strlen($mm[0]))); }
  file_put_contents($gf, json_encode(['day' => date('Y-m-d'), 'text' => $txt, 'mood' => $mood]), LOCK_EX); use_add('msg', 1);
  cp(['ok' => true, 'text' => $txt, 'mood' => $mood]);
}
function didkey(): string { $k = (string)tt_c('TT_DID_KEY', ''); if ($k === '') { global $T; $f = $T . '/did.json'; if (is_file($f)) { $j = json_decode((string)file_get_contents($f), true); $k = is_array($j) ? (string)($j['key'] ?? '') : ''; } } return trim($k); }
function did(string $key, string $method, string $path, $body = null, bool $multipart = false) {
  $ch = curl_init('https://api.d-id.com' . $path);
  $h = ['Authorization: Basic ' . $key, 'Accept: application/json']; if (!$multipart && $body !== null) $h[] = 'Content-Type: application/json';
  curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 120, CURLOPT_CUSTOMREQUEST => $method, CURLOPT_HTTPHEADER => $h]);
  if ($body !== null) curl_setopt($ch, CURLOPT_POSTFIELDS, $multipart ? $body : json_encode($body));
  $r = (string)curl_exec($ch); $c = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
  $j = json_decode($r, true); return [$c, is_array($j) ? $j : ['raw' => mb_substr($r, 0, 200)]];
}
if ($a === 'didkey') {
  $k = trim((string)($in['key'] ?? '')); if ($k === '' || strlen($k) < 20 || strlen($k) > 400) cp(['ok' => false, 'err' => 'Paste the full D-ID API key.'], 400);
  file_put_contents($T . '/did.json', json_encode(['key' => $k, 't' => time()]), LOCK_EX); @chmod($T . '/did.json', 0600);
  [$c, $j] = did($k, 'GET', '/credits'); if ($c !== 200) cp(['ok' => false, 'err' => 'D-ID did not accept that key (' . $c . '). Check it and try again.']);
  cp(['ok' => true, 'credits' => $j['remaining'] ?? null]);
}
if ($a === 'video') {
  $key = ck(); if ($key === '') cp(['ok' => false, 'err' => 'The voice engine is not switched on for this server yet.']);
  $dk = didkey(); if ($dk === '') cp(['ok' => false, 'err' => 'Video engine is off. Save a D-ID key in Companion Studio first.']);
  $id = cid($in['id'] ?? ''); $d = cload($id); if (!$d) cp(['ok' => false, 'err' => 'not found'], 404);
  $text = trim((string)($in['text'] ?? '')); if ($text === '' || mb_strlen($text) > 700) cp(['ok' => false, 'err' => 'Nothing to say, or too long for a video (700 characters max).'], 400);
  $png = $T . '/' . $id . '.png'; if (!is_file($png)) cp(['ok' => false, 'err' => 'Make the avatar first.']);
  $VCAP = (int)tt_c('TT_COMPANION_VIDEO_CAP', '60'); [, , , $vu] = use_get('vid'); if ($vu + 1 > $VCAP) cp(['ok' => false, 'err' => 'Monthly video limit reached (' . $vu . ' of ' . $VCAP . '). It resets next month.']);
  /* 1. image on D-ID (cached per avatar file) */
  $mf = $T . '/' . $id . '.did.json'; $m = is_file($mf) ? json_decode((string)file_get_contents($mf), true) : []; if (!is_array($m)) $m = [];
  $hash = md5_file($png);
  if (($m['hash'] ?? '') !== $hash || empty($m['url'])) {
    [$c, $j] = did($dk, 'POST', '/images', ['image' => new CURLFile($png, 'image/png', 'avatar.png')], true);
    if ($c >= 300 || empty($j['url'])) cp(['ok' => false, 'err' => 'Video engine could not take the avatar (' . $c . '): ' . mb_substr((string)($j['description'] ?? $j['message'] ?? ''), 0, 120)]);
    $m = ['hash' => $hash, 'url' => (string)$j['url'], 't' => time()]; file_put_contents($mf, json_encode($m), LOCK_EX);
  }
  /* 2. voice: Dr. Graham's own ElevenLabs clone when it is on (11/19/2026), otherwise the companion voice */
  $mp3 = ''; $VC = vc_get($T); if (!empty($VC['on']) && !empty($VC['key']) && !empty($VC['voice_id']) && (string)($VC['cid'] ?? '') === $id) $mp3 = vc_tts($VC, $text);
  if ($mp3 === '') {
  $body = ['model' => 'gpt-4o-mini-tts', 'voice' => $d['voice'], 'input' => $text, 'response_format' => 'mp3', 'instructions' => 'Speak as ' . $d['name'] . ', a caring ' . $d['style'] . ' companion. Warm, natural, unhurried.'];
  $ch = curl_init('https://api.openai.com/v1/audio/speech');
  curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 100, CURLOPT_POST => true, CURLOPT_POSTFIELDS => json_encode($body), CURLOPT_HTTPHEADER => ['Authorization: Bearer ' . $key, 'Content-Type: application/json']]);
  $mp3 = (string)curl_exec($ch); $c = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
  if ($c !== 200 || strlen($mp3) < 500) cp(['ok' => false, 'err' => 'The voice engine did not answer. Try again.']);
  use_add('chr', mb_strlen($text));
  }
  $tmp = $T . '/_v_' . bin2hex(random_bytes(4)) . '.mp3'; file_put_contents($tmp, $mp3);
  [$c, $j] = did($dk, 'POST', '/audios', ['audio' => new CURLFile($tmp, 'audio/mpeg', 'say.mp3')], true); @unlink($tmp);
  if ($c >= 300 || empty($j['url'])) cp(['ok' => false, 'err' => 'Video engine could not take the voice (' . $c . ').']);
  /* 3. make the talk */
  [$c, $j] = did($dk, 'POST', '/talks', ['source_url' => $m['url'], 'script' => ['type' => 'audio', 'audio_url' => (string)$j['url']], 'config' => ['stitch' => true, 'fluent' => true, 'result_format' => 'mp4']]);
  if ($c >= 300 || empty($j['id'])) cp(['ok' => false, 'err' => 'Video engine refused (' . $c . '): ' . mb_substr((string)($j['description'] ?? $j['message'] ?? $j['kind'] ?? ''), 0, 140)]);
  $tid = (string)$j['id']; $url = '';
  for ($i = 0; $i < 40; $i++) { usleep(1500000); [$c, $s] = did($dk, 'GET', '/talks/' . rawurlencode($tid)); $st = (string)($s['status'] ?? ''); if ($st === 'done' && !empty($s['result_url'])) { $url = (string)$s['result_url']; break; } if ($st === 'error' || $st === 'rejected') cp(['ok' => false, 'err' => 'Video failed: ' . mb_substr((string)($s['error']['description'] ?? $st), 0, 140)]); }
  if ($url === '') cp(['ok' => false, 'err' => 'The video is taking longer than a minute. Try a shorter reply.']);
  use_add('vid', 1);
  cp(['ok' => true, 'url' => $url]);
}
if ($a === 'listen') {
  $key = ck(); if ($key === '') cp(['ok' => false, 'err' => 'The voice engine is not switched on for this server yet.']);
  $raw = base64_decode((string)($in['audio'] ?? ''), true); $mime = explode(';', (string)($in['mime'] ?? 'audio/webm'))[0];
  if ($raw === false || strlen($raw) < 500 || strlen($raw) > 6000000) cp(['ok' => false, 'err' => 'I did not catch that. Try again.'], 400);
  $EXT = ['audio/webm' => 'webm', 'audio/mp4' => 'mp4', 'audio/ogg' => 'ogg', 'audio/mpeg' => 'mp3', 'audio/mp3' => 'mp3', 'audio/wav' => 'wav', 'audio/x-m4a' => 'm4a', 'audio/aac' => 'aac'];
  if (!isset($EXT[$mime])) $mime = 'audio/webm'; $ext = $EXT[$mime];
  $tmp = $T . '/_voice_' . bin2hex(random_bytes(4)) . '.' . $ext; file_put_contents($tmp, $raw);
  $ch = curl_init('https://api.openai.com/v1/audio/transcriptions');
  curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 90, CURLOPT_POST => true, CURLOPT_POSTFIELDS => ['model' => 'gpt-4o-mini-transcribe', 'file' => new CURLFile($tmp, $mime, 'voice.' . $ext), 'language' => 'en'], CURLOPT_HTTPHEADER => ['Authorization: Bearer ' . $key]]);
  $r = (string)curl_exec($ch); $c = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch); @unlink($tmp);
  $j = json_decode($r, true); $txt = is_array($j) ? trim((string)($j['text'] ?? '')) : '';
  if ($c !== 200 || $txt === '') cp(['ok' => false, 'err' => 'I could not hear that. Try again.']);
  cp(['ok' => true, 'text' => mb_substr($txt, 0, 1500)]);
}
if ($a === 'remove') {
  $id = cid($in['id'] ?? ''); if (!cload($id)) cp(['ok' => false, 'err' => 'not found'], 404);
  @unlink($T . '/' . $id . '.json'); @unlink($T . '/' . $id . '.png');
  cp(['ok' => true]);
}
function hostmk(string $name) { global $T; $d = cload('aaaaaaaaaaaa'); if (!$d) $d = ['name' => $name, 'look' => 'host', 'voice' => 'onyx', 'style' => 'encouraging', 'faith' => true, 'profile' => new stdClass, 'memory' => '', 'history' => [], 'n' => 0, 't' => time()]; $d['name'] = $name; $d['host'] = true; csave('aaaaaaaaaaaa', $d); return $d; }
if ($a === 'hostget') {
  $d = cload('aaaaaaaaaaaa'); if (!$d) cp(['ok' => true, 'host' => null]);
  $f = $T . '/aaaaaaaaaaaa.png';
  cp(['ok' => true, 'host' => ['id' => 'aaaaaaaaaaaa', 'name' => $d['name'], 'greet' => is_file($T . '/aaaaaaaaaaaa.aud')], 'img' => is_file($f) ? base64_encode((string)file_get_contents($f)) : '']);
}
if ($a === 'hostphoto') {
  $key = ck(); if ($key === '') cp(['ok' => false, 'err' => 'The art engine is not switched on for this server yet.']);
  $raw = base64_decode((string)($in['img'] ?? ''), true);
  if ($raw === false || strlen($raw) < 2000 || strlen($raw) > 4000000) cp(['ok' => false, 'err' => 'Pick a clear photo of your face.'], 400);
  [, , , $u] = use_get('img'); if ($u + 1 > $CAP['img']) cp(['ok' => false, 'err' => 'Monthly avatar limit reached. It resets next month.']);
  $name = mb_substr(trim(strip_tags((string)($in['name'] ?? ''))), 0, 30); if ($name === '') $name = 'Dr. Graham';
  $jpg = strncmp($raw, "\xFF\xD8", 2) === 0; $tmp = $T . '/_in' . ($jpg ? '.jpg' : '.png'); file_put_contents($tmp, $raw);
  $prompt = 'Create a polished, friendly illustrated avatar portrait of the person in this photo. Keep his face, skin tone, hair, glasses and facial hair accurate and recognizable. Head and shoulders, confident warm smile, dark charcoal background with warm gold accent light, premium painterly style. No text, no watermark.';
  $ch = curl_init('https://api.openai.com/v1/images/edits');
  curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 170, CURLOPT_POST => true, CURLOPT_POSTFIELDS => ['model' => 'gpt-image-1', 'prompt' => $prompt, 'size' => '1024x1024', 'quality' => 'medium', 'image' => new CURLFile($tmp, $jpg ? 'image/jpeg' : 'image/png', $jpg ? 'photo.jpg' : 'photo.png')], CURLOPT_HTTPHEADER => ['Authorization: Bearer ' . $key]]);
  $r = (string)curl_exec($ch); $c = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch); @unlink($tmp);
  $j = json_decode($r, true); $b64 = is_array($j) ? (string)($j['data'][0]['b64_json'] ?? '') : '';
  if ($c !== 200 || $b64 === '') { $msg = is_array($j) ? (string)($j['error']['message'] ?? '') : ''; cp(['ok' => false, 'err' => $msg !== '' ? 'Art engine said: ' . mb_substr($msg, 0, 180) : 'The art engine did not answer. Try again.']); }
  $img = base64_decode($b64, true); if ($img === false || strlen($img) < 1000) cp(['ok' => false, 'err' => 'Bad image came back. Try again.']);
  file_put_contents($T . '/aaaaaaaaaaaa.png', $img, LOCK_EX); use_add('img', 1); hostmk($name);
  cp(['ok' => true, 'img' => $b64]);
}
if ($a === 'hostgreet') {
  $raw = base64_decode((string)($in['audio'] ?? ''), true); $mime = (string)($in['mime'] ?? '');
  if ($raw === false || strlen($raw) < 500 || strlen($raw) > 3000000) cp(['ok' => false, 'err' => 'Recording was empty or too long. Keep it under 30 seconds.'], 400);
  if (!preg_match('#^audio/(webm|mp4|ogg|mpeg|wav|x-m4a|aac)#', $mime)) cp(['ok' => false, 'err' => 'Unsupported recording type.'], 400);
  $d = cload('aaaaaaaaaaaa'); hostmk($d ? (string)$d['name'] : 'Dr. Graham');
  file_put_contents($T . '/aaaaaaaaaaaa.aud', $raw, LOCK_EX); file_put_contents($T . '/aaaaaaaaaaaa.mime', substr($mime, 0, 40), LOCK_EX);
  cp(['ok' => true]);
}
if ($a === 'hostsay') {
  $f = $T . '/aaaaaaaaaaaa.aud'; if (!is_file($f)) cp(['ok' => false, 'err' => 'No welcome recorded yet.'], 404);
  cp(['ok' => true, 'mime' => (string)@file_get_contents($T . '/aaaaaaaaaaaa.mime'), 'audio' => base64_encode((string)file_get_contents($f))]);
}
if ($a === 'hostnews') {
  $key = ck(); if ($key === '') cp(['ok' => false, 'err' => 'The chat engine is not switched on for this server yet.']);
  $tp = preg_replace('/[^a-z]/', '', (string)($in['topic'] ?? 'markets'));
  $ch = curl_init('https://' . preg_replace('/[^a-z0-9.\-]/i', '', (string)($_SERVER['HTTP_HOST'] ?? '')) . '/api/news.php');
  curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 40, CURLOPT_HTTPHEADER => ['X-TT-Key: ' . (string)($_SERVER['HTTP_X_TT_KEY'] ?? '')]]);
  $r = (string)curl_exec($ch); curl_close($ch); $n = json_decode($r, true);
  if (!is_array($n) || empty($n['topics'])) $n = tt_read('news_cache.json');
  if (!is_array($n) || empty($n['topics'][$tp]['items'])) cp(['ok' => false, 'err' => 'No headlines yet. Open the News tab once, then try again.']);
  $items = array_slice($n['topics'][$tp]['items'], 0, 6); $lines = ''; foreach ($items as $it) $lines .= '- ' . (string)$it['title'] . ' (' . (string)($it['source'] ?? '') . ")\n";
  $qt = ''; if ($tp === 'markets' && !empty($n['quotes'])) foreach ($n['quotes'] as $q) $qt .= $q['name'] . ' ' . $q['price'] . ' (' . ($q['chg'] === null ? 'n/a' : $q['chg'] . '%') . '), ';
  $hd = cload('aaaaaaaaaaaa'); $hn = $hd ? (string)$hd['name'] : 'Dr. Graham';
  $txt = ai($key, [['role' => 'system', 'content' => 'You are ' . $hn . ", the AI news host of 3G's Command Center. Write a spoken news brief of 90 to 120 words using ONLY the headlines and numbers given. Do not add facts, causes or predictions that are not in them. No investment advice. Open with a short greeting, end with one practical takeaway for a small business owner. Plain spoken words, no bullet points."], ['role' => 'user', 'content' => 'Topic: ' . (string)$n['topics'][$tp]['label'] . "\nHeadlines:\n" . $lines . ($qt !== '' ? 'Market snapshot: ' . $qt : '')]], 350, 0.4);
  if ($txt === '') cp(['ok' => false, 'err' => 'I could not write the brief. Try again.']);
  cp(['ok' => true, 'text' => $txt, 'label' => (string)$n['topics'][$tp]['label'], 'at' => (string)($n['at'] ?? '')]);
}
if ($a === 'faceset') {
  $raw = base64_decode((string)($in['img'] ?? ''), true);
  if ($raw === false || strlen($raw) < 2000 || strlen($raw) > 1800000 || strncmp($raw, "\xFF\xD8", 2) !== 0) cp(['ok' => false, 'err' => 'Pick a clear photo of your face.'], 400);
  $cl = function ($v, $lo, $hi) { $v = (float)$v; return max($lo, min($hi, $v)); };
  $m = ['mx' => $cl($in['mx'] ?? 0.5, 0, 1), 'my' => $cl($in['my'] ?? 0.7, 0, 1), 'mw' => $cl($in['mw'] ?? 0.18, 0.05, 0.5)];
  file_put_contents($T . '/aaaaaaaaaaaa.face.jpg', $raw, LOCK_EX); file_put_contents($T . '/aaaaaaaaaaaa.face.json', json_encode($m), LOCK_EX);
  $d = cload('aaaaaaaaaaaa'); hostmk($d ? (string)$d['name'] : 'Dr. Graham');
  cp(['ok' => true]);
}
if ($a === 'faceget') {
  $f = $T . '/aaaaaaaaaaaa.face.jpg'; if (!is_file($f)) cp(['ok' => true, 'face' => null]);
  $m = json_decode((string)@file_get_contents($T . '/aaaaaaaaaaaa.face.json'), true); if (!is_array($m)) $m = ['mx' => 0.5, 'my' => 0.7, 'mw' => 0.18];
  cp(['ok' => true, 'face' => $m, 'img' => base64_encode((string)file_get_contents($f))]);
}
cp(['ok' => false, 'err' => 'unknown'], 400);
