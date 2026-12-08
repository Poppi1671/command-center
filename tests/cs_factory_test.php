<?php
/* Creative Studio API tests. Starts PHP's built-in server on a throwaway SQLite DB and runs real HTTP requests.
   Run: php tests/cs_api_test.php     Exit code 0 = all pass. */
declare(strict_types=1);

$root = dirname(__DIR__);
$tmp = sys_get_temp_dir() . '/cs_test_' . bin2hex(random_bytes(4));
mkdir($tmp . '/files', 0700, true);
$cfg = $tmp . '/cfg.php';
$OWNER_KEY = 'desk-owner-key-1234567890';
file_put_contents($cfg, '<?php return ' . var_export([
  'dsn' => 'sqlite:' . $tmp . '/cs.sqlite', 'files_dir' => $tmp . '/files', 'legacy' => 'key',
  'legacy_owner_key' => $OWNER_KEY, 'cookie_secure' => false,
], true) . ';');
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

echo "Creative Studio Phase 6 (Content Factory) tests\n";
$owner = new C(); $owner->hdr = ['X-TT-Key: ' . $OWNER_KEY];
$r = $owner->req('setup.owner', 'POST', ['username' => 'robert', 'password' => 'Excellence-1971!', 'display_name' => 'Dr. Robert D Graham', 'seed' => true]);
ok($r['code'] === 200, 'owner set up', $r['code']); $owner->hdr = [];
$wsA = $owner->req('ws.create', 'POST', ['name' => 'Client A', 'type' => 'agency_client', 'brand' => ['voice' => 'Warm and bold', 'taglines' => 'Built By Faith']])['json']['id'];
$wsB = $owner->req('ws.create', 'POST', ['name' => 'Client B', 'type' => 'agency_client'])['json']['id'];
$mk = function ($u, $role, $ws) use ($owner) { $id = $owner->req('users.create', 'POST', ['username' => $u, 'password' => 'Password-' . $u . '-123', 'display_name' => $u])['json']['id']; $owner->req('members.set', 'POST', ['ws' => $ws, 'user_id' => $id, 'role' => $role]); $c = new C(); $c->req('auth.login', 'POST', ['username' => $u, 'password' => 'Password-' . $u . '-123']); return $c; };
$viewer = $mk('viewer1', 'viewer', $wsA); $staff = $mk('staff1', 'staff', $wsA); $mgrB = $mk('mgrb', 'manager', $wsB);

$cid = $staff->req('campaigns.save', 'POST', ['ws' => $wsA, 'name' => 'Holiday Drop', 'goal' => 'Raise $2,000 for the youth trip', 'offer' => 'Faith tee $25. Bundle of 2 ships free.', 'success_metric' => '20 paid orders in 14 days', 'start_date' => '2026-12-10', 'end_date' => '2026-12-24'])['json']['id'];
$long = 'Walk like royalty this season. ' . str_repeat('Every stitch tells the story of a faith that does not quit. ', 12);
$src = $staff->req('assets.save', 'POST', ['ws' => $wsA, 'campaign_id' => $cid, 'kind' => 'ad_copy', 'title' => 'Royalty hook', 'body' => $long])['json']['id'];

// kits list
$r = $staff->req('factory.kits');
ok($r['code'] === 200 && isset($r['json']['channels']['x']['max']) && $r['json']['channels']['x']['max'] === 280, 'kits list has platform specs');

// social
$r = $staff->req('factory.make', 'POST', ['campaign' => $cid, 'kit' => 'social', 'source' => $src]);
ok($r['code'] === 200 && count($r['json']['made']) === 11, 'social kit makes 11 platform drafts', $r['json']);
$list = $staff->req('assets.list&ws=' . $wsA . '&campaign=' . $cid)['json']['assets'];
$by = []; foreach ($list as $a) $by[$a['title']] = $a;
$x = $by['Royalty hook · X (Twitter)'] ?? null;
ok($x && $x['status'] === 'draft' && $x['channel'] === 'X (Twitter)', 'X piece is a draft on the right channel');
foreach (['X (Twitter)' => 280, 'Threads' => 500, 'Pinterest' => 500] as $lbl => $max) {
  $bd = $by['Royalty hook · ' . $lbl]['body'] ?? '';
  preg_match("/CAPTION:\n(.*?)\n\nCALL TO ACTION: ([^\n]*)/s", $bd, $m);
  $cap = isset($m[1]) ? preg_replace('/\n\[trimmed to fit: finish this line\]/', '', $m[1]) : '';
  $len = mb_strlen($cap) + 1 + mb_strlen($m[2] ?? '');
  ok(isset($m[1]) && $len <= $max - 30 && mb_strlen($cap) > 20, $lbl . ': caption + call to action fit ' . $max . ' with room for tags', $len);
}
ok(strpos($x['body'] ?? '', '[trimmed to fit') !== false, 'trimmed text is flagged');
$sms = $by['Royalty hook · Text message (SMS)'] ?? null;
ok($sms && strpos($sms['body'], 'Reply STOP to stop.') !== false && preg_match('/LENGTH: (\d+) of 160/', $sms['body'], $mm) && (int)$mm[1] <= 160, 'SMS under 160 with STOP line');
$em = $by['Royalty hook · Email'] ?? null;
ok($em && $em['kind'] === 'email' && preg_match('/SUBJECT: (.+)/', $em['body'], $ms) && mb_strlen($ms[1]) <= 50, 'email subject under 50');
ok(($by['Royalty hook · YouTube Short']['kind'] ?? '') === 'video_script', 'YouTube Short saved as video script');
$r = $staff->req('factory.make', 'POST', ['campaign' => $cid, 'kit' => 'social', 'source' => $src]);
ok($r['code'] === 200 && count($r['json']['made']) === 0 && count($r['json']['skipped']) === 11, 'running twice makes no duplicates');
$r = $staff->req('factory.make', 'POST', ['campaign' => $cid, 'kit' => 'social', 'source' => $src, 'channels' => ['myspace']]);
ok($r['code'] === 400, 'unknown platform refused');
$empty = $staff->req('assets.save', 'POST', ['ws' => $wsA, 'campaign_id' => $cid, 'kind' => 'other', 'title' => 'Empty', 'body' => ''])['json']['id'];
ok($staff->req('factory.make', 'POST', ['campaign' => $cid, 'kit' => 'social', 'source' => $empty])['code'] === 400, 'empty source refused');

// fundraiser
$r = $staff->req('factory.make', 'POST', ['campaign' => $cid, 'kit' => 'fundraiser']);
ok($r['code'] === 200 && count($r['json']['made']) === 10, 'fundraiser kit makes 10 drafts', $r['json']);
$list = $staff->req('assets.list&ws=' . $wsA . '&campaign=' . $cid)['json']['assets']; $by = []; foreach ($list as $a) $by[$a['title']] = $a;
$oe = $by['Fundraiser · Outreach email']['body'] ?? '';
ok(strpos($oe, 'No upfront cost. Zero risk. We only succeed when you do.') !== false && strpos($oe, 'Raise $2,000 for the youth trip') !== false, 'outreach email has the GGFG promise and the real goal');
ok(strpos($by['Fundraiser · Thank-you message']['body'] ?? '', '[real total]') !== false, 'thank-you leaves the total as a bracket (nothing invented)');
ok(($by['Fundraiser · Flyer']['kind'] ?? '') === 'flyer', 'flyer saved as flyer');

// launch kit
$r = $staff->req('factory.make', 'POST', ['campaign' => $cid, 'kit' => 'launch', 'price' => '25', 'blank' => '4.50', 'print' => '3', 'ship' => '0']);
ok($r['code'] === 200 && count($r['json']['made']) === 4, 'launch kit makes 4 drafts', $r['json']);
$list = $staff->req('assets.list&ws=' . $wsA . '&campaign=' . $cid)['json']['assets']; $by = []; foreach ($list as $a) $by[$a['title']] = $a;
$li = $by['Launch · Listing']['body'] ?? '';
// 25.00 - 4.50 - 3.00 - (0.73 + 0.30 = 1.03) = 16.47 → 66%
ok(strpos($li, 'Profit per order: $16.47 (66% margin)') !== false, 'margin math is right', $li);
ok(strpos($by['Launch · Ad angles']['body'] ?? '', 'Warm and bold') !== false, 'ad angles use the brand voice');
ok($staff->req('factory.make', 'POST', ['campaign' => $cid, 'kit' => 'launch', 'price' => '-5'])['code'] === 400, 'bad price refused');

// strategy
$r = $staff->req('factory.strategy&id=' . $cid);
ok($r['code'] === 200 && strpos($r['json']['strategy'], 'Day 7 (Dec 17)') !== false && strpos($r['json']['strategy'], 'No results entered yet.') !== false, 'strategy sheet dates and empty results', $r['json']);
$mgrA = $mk('mgra', 'manager', $wsA);
$mgrA->req('results.add', 'POST', ['campaign' => $cid, 'day' => '2026-12-11', 'channel' => 'Facebook', 'spend' => '40', 'revenue' => '116', 'orders' => '4', 'source' => 'Meta Ads Manager']);
$s = $staff->req('factory.strategy&id=' . $cid)['json']['strategy'];
ok(strpos($s, 'ROAS 2.9x') !== false && strpos($s, '- Facebook: revenue $116.00') !== false, 'strategy uses real entered results');
$r = $staff->req('factory.make', 'POST', ['campaign' => $cid, 'kit' => 'strategy']);
ok($r['code'] === 200 && count($r['json']['made']) === 1, 'strategy sheet saved as a piece');

// roles and isolation
ok($viewer->req('factory.make', 'POST', ['campaign' => $cid, 'kit' => 'fundraiser'])['code'] === 403, 'viewer cannot run a kit');
ok($mgrB->req('factory.make', 'POST', ['campaign' => $cid, 'kit' => 'fundraiser'])['code'] === 404, 'other client cannot run a kit on this campaign');
ok($mgrB->req('factory.strategy&id=' . $cid)['code'] === 404, 'other client cannot read the strategy');
$cidB = $mgrB->req('campaigns.save', 'POST', ['ws' => $wsB, 'name' => 'B camp'])['json']['id'];
ok($mgrB->req('factory.make', 'POST', ['campaign' => $cidB, 'kit' => 'social', 'source' => $src])['code'] === 404, 'cannot use another client\'s piece as a source');
ok($staff->req('factory.make', 'POST', ['campaign' => $cid, 'kit' => 'nope'])['code'] === 400, 'unknown kit refused');
ok((new C())->req('factory.kits')['code'] === 401, 'signed out → 401');
ok($staff->req('factory.make', 'GET')['code'] === 405, 'wrong method → 405');
$au = $owner->req('audit.list')['json']['entries'] ?? $owner->req('audit.list')['json']['log'] ?? [];
ok((bool)array_filter((array)$au, function ($e) { return ($e['action'] ?? '') === 'factory.social'; }), 'kits are written to the audit log');

echo "\n$pass passed, $fail failed\n";
$log = (string)@file_get_contents($tmp . '/server.log');
if (preg_match('/PHP (Fatal|Warning|Deprecated|Notice)/', $log)) { echo "Server log has PHP errors:\n" . $log; $fail++; }
exit($fail ? 1 : 0);
