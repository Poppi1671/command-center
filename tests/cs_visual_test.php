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

echo "Creative Studio Phase 4 (Visual Production & Continuity) tests\n";
$owner = new C(); $owner->hdr = ['X-TT-Key: ' . $OWNER_KEY];
ok($owner->req('setup.owner', 'POST', ['username' => 'robert', 'password' => 'Excellence-1971!', 'display_name' => 'Dr. Robert D Graham', 'seed' => true])['code'] === 200, 'owner set up'); $owner->hdr = [];
$wsA = $owner->req('ws.create', 'POST', ['name' => 'Gods of Drip', 'type' => 'store', 'brand' => ['primary' => '#1A3A5C', 'accent' => '#C9A24E']])['json']['id'];
$wsB = $owner->req('ws.create', 'POST', ['name' => 'Client B', 'type' => 'agency_client'])['json']['id'];
$mk = function ($u, $role, $ws) use ($owner) { $id = $owner->req('users.create', 'POST', ['username' => $u, 'password' => 'Password-' . $u . '-123', 'display_name' => $u])['json']['id']; $owner->req('members.set', 'POST', ['ws' => $ws, 'user_id' => $id, 'role' => $role]); $c = new C(); $c->req('auth.login', 'POST', ['username' => $u, 'password' => 'Password-' . $u . '-123']); return $c; };
$viewer = $mk('viewer1', 'viewer', $wsA); $staff = $mk('staff1', 'staff', $wsA); $mgr = $mk('mgr1', 'manager', $wsA); $mgrB = $mk('mgrb', 'manager', $wsB);

// files: a real PNG and a text file
$png = $tmp . '/tee.png'; file_put_contents($png, base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='));
$txt = $tmp . '/notes.txt'; file_put_contents($txt, 'hello');
$fPng = $staff->req('files.upload', 'POST', null, true, ['ws' => (string)$wsA, 'file' => new CURLFile($png, 'image/png', 'kings-tee-front.png')])['json']['id'] ?? null;
$fTxt = $staff->req('files.upload', 'POST', null, true, ['ws' => (string)$wsA, 'file' => new CURLFile($txt, 'text/plain', 'notes.txt')])['json']['id'] ?? null;
ok($fPng && $fTxt, 'uploaded a photo and a text file');

// references
$r = $staff->req('refs.save', 'POST', ['ws' => $wsA, 'kind' => 'garment', 'name' => "Kings Don't Quit tee", 'locked' => 'Black heavyweight tee, gold crown print centered on chest, 10 inches wide', 'avoid' => 'white tee, crown off-center', 'file_id' => $fPng]);
ok($r['code'] === 200, 'staff adds a garment reference with a photo', $r); $refTee = $r['json']['id'];
$refLogo = $staff->req('refs.save', 'POST', ['ws' => $wsA, 'kind' => 'logo', 'name' => '3G crest', 'locked' => 'Gold #C9A24E crest, never stretched'])['json']['id'];
ok($staff->req('refs.save', 'POST', ['ws' => $wsA, 'kind' => 'logo', 'name' => 'X', 'locked' => 'y', 'file_id' => $fTxt])['code'] === 400, 'reference photo must be an image');
ok($staff->req('refs.save', 'POST', ['ws' => $wsA, 'kind' => 'person', 'name' => 'Model', 'locked' => ''])['code'] === 400, 'what must stay the same is required');
ok($staff->req('refs.save', 'POST', ['ws' => $wsA, 'kind' => 'alien', 'name' => 'X', 'locked' => 'y'])['code'] === 400, 'unknown kind refused');
ok($viewer->req('refs.save', 'POST', ['ws' => $wsA, 'kind' => 'logo', 'name' => 'X', 'locked' => 'y'])['code'] === 403, 'viewer cannot add references');
$l = $viewer->req('refs.list&ws=' . $wsA);
ok($l['code'] === 200 && count($l['json']['refs']) === 2 && ($l['json']['refs'][0]['file']['name'] ?? $l['json']['refs'][1]['file']['name'] ?? '') !== '', 'viewer can see references with photo info');
ok($mgrB->req('refs.list&ws=' . $wsA)['code'] === 404, 'other client cannot see references');
$fB = $mgrB->req('files.upload', 'POST', null, true, ['ws' => (string)$wsB, 'file' => new CURLFile($png, 'image/png', 'b.png')])['json']['id'];
ok($staff->req('refs.save', 'POST', ['ws' => $wsA, 'kind' => 'logo', 'name' => 'X', 'locked' => 'y', 'file_id' => $fB])['code'] === 400, 'cannot use another client\'s photo');

// prompt builder
$cid = $staff->req('campaigns.save', 'POST', ['ws' => $wsA, 'name' => 'Holiday Drop'])['json']['id'];
$r = $staff->req('visual.prompt', 'POST', ['campaign' => $cid, 'subject' => 'Man in his 40s wearing the tee on a city rooftop', 'lighting' => 'golden hour backlight', 'camera' => '85mm, chest-up', 'refs' => [$refTee, $refLogo], 'aspect' => '4:5']);
$p = $r['json']['prompt'] ?? '';
ok($r['code'] === 200 && $r['json']['id'] === null, 'preview does not save');
ok(strpos($p, "- Garment · Kings Don't Quit tee: Black heavyweight tee, gold crown print centered") !== false && strpos($p, '- Logo · 3G crest: Gold #C9A24E') !== false, 'locked details written into the prompt');
ok(strpos($p, 'REFERENCE PHOTOS (attach these real photos): kings-tee-front.png') !== false, 'reference photo named in the prompt');
ok(strpos($p, 'NEGATIVE: white tee, crown off-center; no generated or fake product mockups') !== false, 'avoid list + default negatives');
ok(strpos($p, 'SETTING: [where it happens]') !== false && strpos($p, 'brand colors: primary #1A3A5C, accent #C9A24E') !== false, 'empty fields stay brackets; brand colors added');
ok(strpos($p, 'MOTION:') === false && strpos($p, 'ONE-LINE VERSION:') !== false, 'image prompt has no motion line, has one-line version');
$r = $staff->req('visual.prompt', 'POST', ['campaign' => $cid, 'type' => 'video', 'subject' => 'Crown print lifts off the tee', 'motion' => 'slow push-in, print rises at 2s', 'refs' => [$refTee], 'aspect' => '9:16', 'save' => true, 'title' => 'Crown breakout']);
ok($r['code'] === 200 && $r['json']['id'] > 0 && strpos($r['json']['prompt'], 'MOTION: slow push-in') !== false, 'video prompt saved as a piece');
$vid = $r['json']['id'];
$a = $staff->req('assets.list&ws=' . $wsA . '&campaign=' . $cid)['json']['assets'][0];
ok($a['kind'] === 'video_prompt' && $a['status'] === 'draft' && $a['channel'] === 'Visual 9:16', 'saved piece is a video prompt draft');
ok($staff->req('visual.prompt', 'POST', ['campaign' => $cid, 'subject' => 'x', 'aspect' => '3:7'])['code'] === 400, 'bad aspect refused');
ok($staff->req('visual.prompt', 'POST', ['campaign' => $cid, 'subject' => ''])['code'] === 400, 'subject required');
$refB = $mgrB->req('refs.save', 'POST', ['ws' => $wsB, 'kind' => 'logo', 'name' => 'B', 'locked' => 'b'])['json']['id'];
ok($staff->req('visual.prompt', 'POST', ['campaign' => $cid, 'subject' => 'x', 'refs' => [$refB]])['code'] === 400, 'cannot use another client\'s reference');
ok($viewer->req('visual.prompt', 'POST', ['campaign' => $cid, 'subject' => 'x'])['code'] === 403, 'viewer cannot build prompts');

// continuity check and approval gate
$lk = $staff->req('visual.links&id=' . $vid)['json'];
ok(count($lk['refs']) === 1 && count($lk['checklist']) === 2 + 4 && $lk['current_passed'] === false, 'checklist: 1 match + 1 avoid + 4 standard items', $lk['checklist'] ?? '');
ok($mgr->req('assets.review', 'POST', ['id' => $vid, 'decision' => 'approve'])['code'] === 409, 'cannot approve before a continuity check');
ok($staff->req('visual.check', 'POST', ['id' => $vid, 'results' => array_fill(0, 6, ['ok' => true])])['code'] === 403, 'staff cannot run the check');
ok($mgr->req('visual.check', 'POST', ['id' => $vid, 'results' => array_fill(0, 5, ['ok' => true])])['code'] === 400, 'every item must be answered');
$res = array_fill(0, 6, ['ok' => true]); $res[0] = ['ok' => false, 'note' => 'crown is off-center'];
$r = $mgr->req('visual.check', 'POST', ['id' => $vid, 'results' => $res]);
ok($r['code'] === 200 && $r['json']['passed'] === false && $r['json']['status'] === 'changes', 'failed check sends it back');
$h = $staff->req('assets.history&id=' . $vid)['json'];
ok(strpos($h['reviews'][0]['note'] ?? '', 'Continuity check failed') !== false && strpos($h['reviews'][0]['note'], 'crown is off-center') !== false, 'failed items become the review note');
// fix: edit makes v2; check passes; approve works
$staff->req('assets.save', 'POST', ['id' => $vid, 'title' => 'Crown breakout', 'body' => 'v2 prompt with crown centered']);
ok($mgr->req('visual.check', 'POST', ['id' => $vid, 'results' => array_fill(0, 6, ['ok' => true])])['json']['passed'] === true, 'passing check on version 2');
ok($mgr->req('assets.review', 'POST', ['id' => $vid, 'decision' => 'approve'])['code'] === 200, 'approve works after a passing check');
// an edit after approval needs a new check
$staff->req('assets.save', 'POST', ['id' => $vid, 'title' => 'Crown breakout', 'body' => 'v3 changed']);
ok($mgr->req('assets.review', 'POST', ['id' => $vid, 'decision' => 'approve'])['code'] === 409, 'new version needs a new check');
// pieces without references approve as before
$plain = $staff->req('assets.save', 'POST', ['ws' => $wsA, 'campaign_id' => $cid, 'kind' => 'ad_copy', 'title' => 'Plain ad', 'body' => 'text'])['json']['id'];
ok($mgr->req('assets.review', 'POST', ['id' => $plain, 'decision' => 'approve'])['code'] === 200, 'pieces without references approve as before');
// link refs onto an existing piece
ok($staff->req('visual.link', 'POST', ['id' => $plain, 'refs' => [$refLogo]])['code'] === 200, 'staff links a reference to a piece');
ok($mgrB->req('visual.link', 'POST', ['id' => $plain, 'refs' => []])['code'] === 404, 'other client cannot change links');
ok($mgrB->req('visual.links&id=' . $vid)['code'] === 404, 'other client cannot read links');
// archive
ok($staff->req('refs.archive', 'POST', ['id' => $refLogo])['code'] === 403, 'staff cannot archive');
ok($mgr->req('refs.archive', 'POST', ['id' => $refLogo])['code'] === 200 && count($mgr->req('refs.list&ws=' . $wsA)['json']['refs']) === 1, 'manager archives (hidden, not deleted)');
ok((new C())->req('refs.list&ws=' . $wsA)['code'] === 401, 'signed out → 401');
$au = $owner->req('audit.list')['json']['entries'] ?? [];
ok((bool)array_filter((array)$au, function ($e) { return ($e['action'] ?? '') === 'visual.check'; }), 'checks are in the audit log');

echo "\n$pass passed, $fail failed\n";
$log = (string)@file_get_contents($tmp . '/server.log');
if (preg_match('/PHP (Fatal|Warning|Deprecated|Notice)/', $log)) { echo "Server log has PHP errors:\n" . $log; $fail++; }
exit($fail ? 1 : 0);
