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

echo "Creative Studio API tests\n";
$anon = new C();
$r = $anon->req('setup.status');
ok($r['code'] === 200 && $r['json']['needs_setup'] === true, 'fresh install needs setup', $r);

$r = $anon->req('setup.owner', 'POST', ['username' => 'robert', 'password' => 'Excellence-1971!', 'display_name' => 'Dr. Robert D Graham', 'seed' => true]);
ok($r['code'] === 401, 'setup refused without desk key', $r['code']);

$owner = new C(); $owner->hdr = ['X-TT-Key: ' . $OWNER_KEY];
$r = $owner->req('setup.owner', 'POST', ['username' => 'robert', 'password' => 'short', 'display_name' => 'Robert']);
ok($r['code'] === 400, 'weak password refused', $r['code']);
$r = $owner->req('setup.owner', 'POST', ['username' => 'robert', 'password' => 'Excellence-1971!', 'display_name' => 'Dr. Robert D Graham', 'seed' => true]);
ok($r['code'] === 200 && $r['json']['user']['is_owner'] === true, 'owner account created with desk key', $r);
ok(isset($owner->jar['cs_sess']) && preg_match('/HttpOnly/i', $r['head']) && preg_match('/SameSite=Strict/i', $r['head']), 'session cookie is HttpOnly + SameSite=Strict', $r['head']);
$r = $owner->req('setup.owner', 'POST', ['username' => 'x2', 'password' => 'Excellence-1971!']);
ok($r['code'] === 409, 'setup cannot run twice', $r['code']);

$owner->hdr = []; // from now on, cookie only
$r = $owner->req('streams.list');
ok($r['code'] === 200 && count($r['json']['streams']) === 7, 'seven income streams seeded', $r);
$sid = $r['json']['streams'][0]['id'];
$r = $owner->req('streams.save', 'POST', ['id' => $sid, 'name' => 'Apparel & POD', 'description' => 'Tees and hoodies', 'color' => '#D4AF37', 'sort' => 1]);
ok($r['code'] === 200, 'income stream renamed', $r);
$r = $owner->req('streams.save', 'POST', ['name' => 'Eighth stream', 'sort' => 8]);
ok($r['code'] === 200, 'income streams are configurable (8th added)', $r);
$r = $owner->req('streams.save', 'POST', ['name' => 'Bad', 'color' => 'red']);
ok($r['code'] === 400, 'bad color rejected', $r['code']);

$r = $owner->req('ws.list');
ok($r['code'] === 200 && count($r['json']['workspaces']) === 12, 'owner sees 12 seeded workspaces', count($r['json']['workspaces'] ?? []));
$r = $owner->req('ws.create', 'POST', ['name' => 'Client A Bakery', 'type' => 'agency_client', 'income_stream_id' => $sid, 'brand' => ['primary' => '#1A3A5C', 'voice' => 'Warm']]);
ok($r['code'] === 200, 'create agency client A', $r); $wsA = $r['json']['id'];
$r = $owner->req('ws.create', 'POST', ['name' => 'Client B Gym', 'type' => 'agency_client']);
ok($r['code'] === 200, 'create agency client B', $r); $wsB = $r['json']['id'];
$r = $owner->req('ws.create', 'POST', ['name' => 'X', 'type' => 'galaxy']);
ok($r['code'] === 400, 'invalid workspace type rejected', $r['code']);

$r = $owner->req('users.create', 'POST', ['username' => 'staffa', 'password' => 'Staff-password-1', 'display_name' => 'Staff A']);
ok($r['code'] === 200, 'owner creates staff person', $r); $staffId = $r['json']['id'];
$r = $owner->req('users.create', 'POST', ['username' => 'mgra', 'password' => 'Manager-password-1', 'display_name' => 'Manager A']);
$mgrId = $r['json']['id'];
$owner->req('members.set', 'POST', ['ws' => $wsA, 'user_id' => $staffId, 'role' => 'staff']);
$r = $owner->req('members.set', 'POST', ['ws' => $wsA, 'user_id' => $mgrId, 'role' => 'manager']);
ok($r['code'] === 200, 'grant memberships in workspace A', $r);

$staff = new C();
$r = $staff->req('auth.login', 'POST', ['username' => 'staffa', 'password' => 'Staff-password-1']);
ok($r['code'] === 200 && $r['json']['user']['is_owner'] === false, 'staff signs in', $r);
$r = $staff->req('ws.list');
ok($r['code'] === 200 && count($r['json']['workspaces']) === 1 && $r['json']['workspaces'][0]['id'] === $wsA, 'staff sees ONLY workspace A', $r['json']);
$r = $staff->req('ws.get&id=' . $wsB);
ok($r['code'] === 404, 'ISOLATION: staff gets 404 on workspace B', $r['code']);
$r = $staff->req('files.list&ws=' . $wsB);
ok($r['code'] === 404, 'ISOLATION: staff cannot list files in B', $r['code']);
$r = $staff->req('ws.update', 'POST', ['id' => $wsA, 'name' => 'Hacked']);
ok($r['code'] === 403, 'staff cannot edit workspace (needs manager)', $r['code']);
$r = $staff->req('ws.create', 'POST', ['name' => 'Mine', 'type' => 'business']);
ok($r['code'] === 403, 'staff cannot create workspaces', $r['code']);
$r = $staff->req('users.list');
ok($r['code'] === 403, 'staff cannot list people', $r['code']);
$r = $staff->req('audit.list');
ok($r['code'] === 403, 'staff cannot read full audit log', $r['code']);
$r = $staff->req('members.set', 'POST', ['ws' => $wsB, 'user_id' => $staffId, 'role' => 'manager']);
ok($r['code'] === 403, 'staff cannot grant themselves access', $r['code']);

// File upload + isolation
$png = $tmp . '/t.png';
file_put_contents($png, base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='));
$r = $staff->req('files.upload', 'POST', null, true, ['ws' => (string)$wsA, 'file' => new CURLFile($png, 'image/png', 'logo.png')]);
ok($r['code'] === 200, 'staff uploads file to A', $r); $fileId = $r['json']['id'] ?? 0;
$php = $tmp . '/evil.php'; file_put_contents($php, '<?php echo 1;');
$r = $staff->req('files.upload', 'POST', null, true, ['ws' => (string)$wsA, 'file' => new CURLFile($php, 'image/png', 'evil.png')]);
ok($r['code'] === 415, 'disguised PHP upload rejected by content check', $r['code']);
$r = $staff->req('files.upload', 'POST', null, true, ['ws' => (string)$wsB, 'file' => new CURLFile($png, 'image/png', 'x.png')]);
ok($r['code'] === 404, 'ISOLATION: staff cannot upload into B', $r['code']);
$r = $staff->req('files.download&id=' . $fileId);
ok($r['code'] === 200 && strlen($r['raw']) > 50, 'staff downloads own workspace file', $r['code']);
$other = new C(); $other->req('auth.login', 'POST', ['username' => 'mgra', 'password' => 'Manager-password-1']);
$owner->req('members.remove', 'POST', ['ws' => $wsA, 'user_id' => $mgrId]);
$r = $other->req('files.download&id=' . $fileId);
ok($r['code'] === 404, 'ISOLATION: removed member loses file access immediately', $r['code']);
$owner->req('members.set', 'POST', ['ws' => $wsA, 'user_id' => $mgrId, 'role' => 'manager']);
$r = $other->req('ws.update', 'POST', ['id' => $wsA, 'description' => 'Bakery client', 'brand' => ['primary' => '#2E7D5E']]);
ok($r['code'] === 200, 'manager edits workspace brand kit', $r);
$r = $other->req('ws.update', 'POST', ['id' => $wsA, 'status' => 'archived']);
$r2 = $owner->req('ws.get&id=' . $wsA);
ok($r2['json']['workspace']['status'] === 'active', 'manager cannot archive (owner only field ignored)', $r2['json']);

// CSRF guard
$r = $staff->req('auth.password', 'POST', ['current' => 'Staff-password-1', 'new' => 'Another-password-2'], false);
ok($r['code'] === 403, 'POST without X-CS-Req header blocked', $r['code']);

// Lockout
$bad = new C();
for ($i = 0; $i < 5; $i++) $r = $bad->req('auth.login', 'POST', ['username' => 'staffa', 'password' => 'wrong-password-' . $i]);
$r = $bad->req('auth.login', 'POST', ['username' => 'staffa', 'password' => 'Staff-password-1']);
ok($r['code'] === 423, 'account locks after 5 wrong passwords (even right password refused)', $r['code']);

// Persistence: a brand-new client reads the same data back
$fresh = new C(); $fresh->req('auth.login', 'POST', ['username' => 'robert', 'password' => 'Excellence-1971!']);
$r = $fresh->req('ws.get&id=' . $wsA);
ok($r['code'] === 200 && $r['json']['workspace']['brand']['primary'] === '#2E7D5E' && $r['json']['workspace']['income_stream_id'] === $sid, 'data persists across sessions', $r['json']);

// Audit
$r = $fresh->req('audit.list&limit=200');
$acts = array_column($r['json']['entries'] ?? [], 'action');
ok(in_array('ws.create', $acts, true) && in_array('members.set', $acts, true) && in_array('files.upload', $acts, true) && in_array('auth.locked', $acts, true), 'audit log records writes, uploads and lockouts', $acts);

// Logout kills the session
$fresh->req('auth.logout', 'POST', []);
$r = $fresh->req('ws.list');
ok($r['code'] === 401, 'logout ends the session', $r['code']);

// Unknown route / wrong method
ok($anon->req('nope')['code'] === 404, 'unknown action → 404');
ok($anon->req('ws.create')['code'] === 405, 'wrong method → 405');
ok($anon->req('ws.list')['code'] === 401, 'signed-out → 401');

echo "\n$pass passed, $fail failed\n";
$log = (string)@file_get_contents($tmp . '/server.log');
if (preg_match('/PHP (Fatal|Warning|Deprecated|Notice)/', $log)) { echo "Server log has PHP errors:\n" . $log; $fail++; }
exit($fail ? 1 : 0);
