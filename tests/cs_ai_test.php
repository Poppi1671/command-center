<?php
/* Creative Studio API tests. Starts PHP's built-in server on a throwaway SQLite DB and runs real HTTP requests.
   Run: php tests/cs_api_test.php     Exit code 0 = all pass. */
declare(strict_types=1);

$root = dirname(__DIR__);
$tmp = sys_get_temp_dir() . '/cs_test_' . bin2hex(random_bytes(4));
mkdir($tmp . '/files', 0700, true);
$cfg = $tmp . '/cfg.php';
$OWNER_KEY = 'desk-owner-key-1234567890';
$fport = 19000 + random_int(0, 999);
$AI = ['key' => 'sk-test-key', 'base' => 'http://127.0.0.1:' . $fport, 'capped' => false];
$writeCfg = function () use ($cfg, $tmp, $OWNER_KEY, &$AI) { file_put_contents($cfg, '<?php return ' . var_export([
  'dsn' => 'sqlite:' . $tmp . '/cs.sqlite', 'files_dir' => $tmp . '/files', 'legacy' => 'key',
  'legacy_owner_key' => $OWNER_KEY, 'cookie_secure' => false, 'ai_test' => $AI, 'ai_daily_images' => 3,
], true) . ';'); };
$writeCfg();
// fake OpenAI: rejects the newest model name (tests fallback), checks the key, logs each call
$fake = $tmp . '/fake.php';
file_put_contents($fake, '<?php $b = json_decode(file_get_contents("php://input"), true); file_put_contents(__DIR__ . "/calls.log", json_encode(["auth" => $_SERVER["HTTP_AUTHORIZATION"] ?? "", "b" => $b]) . "\n", FILE_APPEND);
header("Content-Type: application/json");
if (($_SERVER["HTTP_AUTHORIZATION"] ?? "") !== "Bearer sk-test-key") { http_response_code(401); echo json_encode(["error" => ["message" => "bad key"]]); exit; }
if (($b["model"] ?? "") === "gpt-image-1.5") { http_response_code(400); echo json_encode(["error" => ["message" => "The model gpt-image-1.5 does not exist"]]); exit; }
if (strpos($b["prompt"] ?? "", "FAILME") !== false) { http_response_code(400); echo json_encode(["error" => ["message" => "Your request was rejected by the safety system"]]); exit; }
echo json_encode(["data" => [["b64_json" => "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="]]]);');
$fpid = (int)shell_exec('php -S 127.0.0.1:' . $fport . ' ' . escapeshellarg($fake) . ' > /dev/null 2>&1 & echo $!');
register_shutdown_function(function () use ($fpid) { if ($fpid) posix_kill($fpid, 15); });
$port = 18000 + random_int(0, 999);
$cmd = 'CS_CONFIG_FILE=' . escapeshellarg($cfg) . ' php -S 127.0.0.1:' . $port . ' -t ' . escapeshellarg($root) . ' > ' . escapeshellarg($tmp . '/server.log') . ' 2>&1 & echo $!';
$pid = (int)shell_exec($cmd);
register_shutdown_function(function () use ($pid) { if ($pid) posix_kill($pid, 15); });
usleep(400000);
$BASE = 'http://127.0.0.1:' . $port . '/api/cs/index.php?r=';

$pass = 0; $fail = 0;
function ok(bool $c, string $name, $extra = '') { global $pass, $fail; if ($c) { $pass++; echo "  PASS  $name\n"; } else { $fail++; echo "  FAIL  $name " . (is_string($extra) ? $extra : json_encode($extra)) . "\n"; } }

/* Simple client with its own cookie jar. */
final class C {
  public array $jar = []; public array $hdr = [];
  function req(string $route, string $method = 'GET', $body = null, bool $csrf = true, ?array $multipart = null): array {
    global $BASE;
    $ch = curl_init($BASE . $route);
    $h = $this->hdr;
    if ($csrf) $h[] = 'X-CS-Req: 1';
    if ($this->jar) $h[] = 'Cookie: ' . implode('; ', array_map(fn($k, $v) => "$k=$v", array_keys($this->jar), $this->jar));
    $opt = [CURLOPT_RETURNTRANSFER => true, CURLOPT_HEADER => true, CURLOPT_CUSTOMREQUEST => $method, CURLOPT_TIMEOUT => 20];
    if ($multipart !== null) { $opt[CURLOPT_POSTFIELDS] = $multipart; }
    elseif ($body !== null) { $opt[CURLOPT_POSTFIELDS] = json_encode($body); $h[] = 'Content-Type: application/json'; }
    $opt[CURLOPT_HTTPHEADER] = $h;
    curl_setopt_array($ch, $opt);
    $raw = (string)curl_exec($ch); $code = (int)curl_getinfo($ch, CURLINFO_RESPONSE_CODE); $hs = (int)curl_getinfo($ch, CURLINFO_HEADER_SIZE);
    curl_close($ch);
    $head = substr($raw, 0, $hs); $bodyTxt = substr($raw, $hs);
    if (preg_match_all('/^Set-Cookie:\s*([^=]+)=([^;]*)/mi', $head, $m, PREG_SET_ORDER)) foreach ($m as $c) { if ($c[2] === '' || $c[2] === 'deleted') unset($this->jar[$c[1]]); else $this->jar[$c[1]] = $c[2]; }
    return ['code' => $code, 'json' => json_decode($bodyTxt, true), 'raw' => $bodyTxt, 'head' => $head];
  }
}

echo "Creative Studio AI picture tests (fake OpenAI, no money spent)\n";
$owner = new C(); $owner->hdr = ['X-TT-Key: ' . $OWNER_KEY];
$owner->req('setup.owner', 'POST', ['username' => 'robert', 'password' => 'Excellence-1971!', 'display_name' => 'Dr. Robert D Graham', 'seed' => true]); $owner->hdr = [];
$owner->req('auth.login', 'POST', ['username' => 'robert', 'password' => 'Excellence-1971!']);
$wsA = $owner->req('ws.create', 'POST', ['name' => 'Gods of Drip', 'type' => 'store'])['json']['id'];
$wsB = $owner->req('ws.create', 'POST', ['name' => 'Client B', 'type' => 'agency_client'])['json']['id'];
$mk = function ($u, $role, $ws) use ($owner) { $id = $owner->req('users.create', 'POST', ['username' => $u, 'password' => 'Password-' . $u . '-123', 'display_name' => $u])['json']['id']; $owner->req('members.set', 'POST', ['ws' => $ws, 'user_id' => $id, 'role' => $role]); $c = new C(); $c->req('auth.login', 'POST', ['username' => $u, 'password' => 'Password-' . $u . '-123']); return $c; };
$staff = $mk('staff1', 'producer', $wsA); $mgr = $mk('mgr1', 'manager', $wsA); $mgrB = $mk('mgrb', 'manager', $wsB);
$camp = $owner->req('campaigns.save', 'POST', ['ws' => $wsA, 'name' => 'Holiday Drop'])['json']['id'];
$ref = $staff->req('refs.save', 'POST', ['ws' => $wsA, 'kind' => 'garment', 'name' => 'Kings tee', 'locked' => 'Black tee'])['json']['id'];
$pid = $staff->req('visual.prompt', 'POST', ['campaign' => $camp, 'type' => 'image', 'subject' => 'Man in a black tee on a rooftop', 'aspect' => '16:9', 'refs' => [$ref], 'save' => true, 'title' => 'Rooftop'])['json']['id'];
$copy = $staff->req('assets.save', 'POST', ['ws' => $wsA, 'campaign_id' => $camp, 'kind' => 'ad_copy', 'title' => 'Copy', 'body' => 'Buy now'])['json']['id'];
$failId = $staff->req('assets.save', 'POST', ['ws' => $wsA, 'campaign_id' => $camp, 'kind' => 'image_prompt', 'title' => 'Bad', 'body' => 'FAILME please'])['json']['id'];
$s = $staff->req('ai.status')['json'];
ok($s['configured'] === true && $s['today'] === 0 && $s['daily_limit'] === 3 && $s['prices']['medium'] === 0.042, 'status: configured, limit, prices', $s);
ok($staff->req('ai.image', 'POST', ['id' => $pid])['code'] === 403, 'producer cannot spend');
ok($mgrB->req('ai.image', 'POST', ['id' => $pid])['code'] === 404, 'other client gets 404');
ok($mgr->req('ai.image', 'POST', ['id' => $copy])['code'] === 400, 'only image prompt pieces');
ok($mgr->req('ai.image', 'POST', ['id' => $pid, 'quality' => 'ultra'])['code'] === 400, 'unknown quality refused');
$r = $mgr->req('ai.image', 'POST', ['id' => $pid, 'quality' => 'low']);
ok($r['code'] === 200 && $r['json']['model'] === 'gpt-image-1' && $r['json']['version'] === 2 && $r['json']['usd_est'] === 0.011, 'manager makes a picture (falls back to an available model)', $r['json']);
$calls = array_map(fn($l) => json_decode($l, true), array_filter(explode("\n", (string)@file_get_contents($tmp . '/calls.log'))));
$last = end($calls);
ok($last['b']['size'] === '1536x1024' && $last['b']['quality'] === 'low' && $last['b']['n'] === 1, 'sent 16:9 size, quality, one image', $last['b']);
ok(strpos($last['b']['prompt'], 'Man in a black tee on a rooftop') === 0 && strpos($last['b']['prompt'], 'Keep exactly') !== false && strpos($last['b']['prompt'], 'IMAGE PROMPT') === false, 'sends the one-line version with continuity', $last['b']['prompt']);
$h = $mgr->req('assets.history&id=' . $pid)['json'];
ok($h['asset']['status'] === 'draft' && $h['asset']['file_id'] === $r['json']['file_id'] && $h['versions'][0]['version'] === 2, 'picture attached as a new version, back to draft');
$dl = $staff->req('files.download&id=' . $r['json']['file_id']);
ok($dl['code'] === 200 && substr($dl['raw'], 0, 4) === "\x89PNG", 'picture saved privately and downloadable by the workspace');
ok($mgrB->req('files.download&id=' . $r['json']['file_id'])['code'] === 404, 'other client cannot download it');
ok($mgr->req('assets.review', 'POST', ['id' => $pid, 'decision' => 'approve'])['code'] === 409, 'new picture still needs the continuity check');
ok(!str_contains((string)json_encode($staff->req('ai.status')['json']), 'sk-test'), 'key never sent to the browser');
$r = $mgr->req('ai.image', 'POST', ['id' => $failId]);
ok($r['code'] === 502 && strpos($r['json']['err'], 'safety system') !== false, 'OpenAI refusal shown plainly', $r['json']);
ok($mgr->req('ai.status')['json']['today'] === 1, 'failed call does not count toward the limit');
$owner->req('ai.image', 'POST', ['id' => $pid]); $owner->req('ai.image', 'POST', ['id' => $pid]);
$r = $mgr->req('ai.image', 'POST', ['id' => $pid]);
ok($r['code'] === 429 && strpos($r['json']['err'], '3 AI pictures a day') !== false, 'daily limit stops the 4th', $r['json']);
$s = $mgr->req('ai.status')['json'];
ok(abs($s['month_usd'] - (0.011 + 0.042 + 0.042)) < 0.0001, 'month spend estimate adds up', $s);
$AI['capped'] = true; $writeCfg();
$p2 = $staff->req('visual.prompt', 'POST', ['campaign' => $camp, 'type' => 'image', 'subject' => 'x', 'save' => true])['json']['id'];
// raise daily limit is config; capped check comes after daily limit, so test with fresh day count impossible: check message order by making limit high
$AI['capped'] = true; file_put_contents($cfg, str_replace("'ai_daily_images' => 3", "'ai_daily_images' => 50", (string)file_get_contents($cfg)));
$r = $mgr->req('ai.image', 'POST', ['id' => $p2]);
ok($r['code'] === 429 && strpos($r['json']['err'], 'Running Costs') !== false, 'Running Costs cap stops it', $r['json']);
$AI['capped'] = false; $AI['key'] = 'sk-wrong'; $writeCfg(); file_put_contents($cfg, str_replace("'ai_daily_images' => 3", "'ai_daily_images' => 50", (string)file_get_contents($cfg)));
$r = $mgr->req('ai.image', 'POST', ['id' => $p2]);
ok($r['code'] === 400 && strpos($r['json']['err'], 'rejected the key') !== false, 'bad key explained', $r['json']);
$AI['key'] = ''; $writeCfg();
ok($mgr->req('ai.image', 'POST', ['id' => $p2])['code'] === 400 && $mgr->req('ai.status')['json']['configured'] === false, 'no key: clear message');
$AI['key'] = 'sk-test-key'; $writeCfg(); file_put_contents($cfg, str_replace("'ai_daily_images' => 3", "'ai_daily_images' => 50", (string)file_get_contents($cfg)));
$mgr->req('assets.review', 'POST', ['id' => $copy, 'decision' => 'approve']);
$imgA = $staff->req('assets.save', 'POST', ['ws' => $wsA, 'campaign_id' => $camp, 'kind' => 'image_prompt', 'title' => 'Plain', 'body' => 'A gold crown'])['json']['id'];
$mgr->req('assets.review', 'POST', ['id' => $imgA, 'decision' => 'approve']);
ok($mgr->req('ai.image', 'POST', ['id' => $imgA])['code'] === 409, 'approved pieces are locked');
ok((new C())->req('ai.status')['code'] === 401, 'signed out: 401');
$acts = array_column($owner->req('audit.list&limit=200')['json']['entries'], 'action');
ok(count(array_keys($acts, 'ai.image')) === 3, 'each picture in the audit log');

echo "\n$pass passed, $fail failed\n";
$log = (string)@file_get_contents($tmp . '/server.log');
if (preg_match('/PHP (Fatal|Warning|Deprecated|Notice)/', $log)) { echo "Server log has PHP errors:\n" . $log; $fail++; }
exit($fail ? 1 : 0);
