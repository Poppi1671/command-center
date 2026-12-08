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

echo "Creative Studio Phase 2 tests\n";
$owner = new C(); $owner->hdr = ['X-TT-Key: ' . $OWNER_KEY];
$r = $owner->req('setup.owner', 'POST', ['username' => 'robert', 'password' => 'Excellence-1971!', 'display_name' => 'Dr. Robert D Graham', 'seed' => true]);
ok($r['code'] === 200, 'owner set up', $r['code']); $owner->hdr = [];
$wsA = $owner->req('ws.create', 'POST', ['name' => 'Client A', 'type' => 'agency_client', 'brand' => ['primary' => '#1A3A5C', 'voice' => 'Warm and bold', 'accent' => '#D4AF37', 'buy' => '#2E7D5E']])['json']['id'];
$wsB = $owner->req('ws.create', 'POST', ['name' => 'Client B', 'type' => 'agency_client'])['json']['id'];
$mk = function ($u, $role) use ($owner, $wsA) { $id = $owner->req('users.create', 'POST', ['username' => $u, 'password' => 'Password-' . $u . '-123', 'display_name' => $u])['json']['id']; $owner->req('members.set', 'POST', ['ws' => $wsA, 'user_id' => $id, 'role' => $role]); $c = new C(); $c->req('auth.login', 'POST', ['username' => $u, 'password' => 'Password-' . $u . '-123']); return $c; };
$viewer = $mk('viewer1', 'viewer'); $staff = $mk('staff1', 'staff'); $prod = $mk('prod1', 'producer'); $mgr = $mk('mgr1', 'manager');

// Campaigns
$r = $staff->req('campaigns.save', 'POST', ['ws' => $wsA, 'name' => 'Holiday Drop', 'goal' => '20 orders in 14 days', 'budget' => '150', 'start_date' => '2026-12-10', 'end_date' => '2026-12-24', 'channels' => 'Facebook, Instagram']);
ok($r['code'] === 200, 'staff creates a campaign', $r); $cid = $r['json']['id'];
ok($viewer->req('campaigns.save', 'POST', ['ws' => $wsA, 'name' => 'X'])['code'] === 403, 'viewer cannot create a campaign');
ok($staff->req('campaigns.save', 'POST', ['id' => $cid, 'name' => 'Holiday Drop', 'status' => 'active'])['code'] === 403, 'staff cannot change campaign status');
ok($mgr->req('campaigns.save', 'POST', ['id' => $cid, 'name' => 'Holiday Drop', 'goal' => '20 orders in 14 days', 'budget' => '150', 'status' => 'active'])['code'] === 200, 'manager activates campaign');
ok($staff->req('campaigns.save', 'POST', ['ws' => $wsA, 'name' => 'Bad', 'start_date' => '2026-12-10', 'end_date' => '2026-12-01'])['code'] === 400, 'end before start rejected');
ok($staff->req('campaigns.save', 'POST', ['ws' => $wsA, 'name' => 'Bad', 'budget' => '-5'])['code'] === 400, 'negative budget rejected');
ok($staff->req('campaigns.list&ws=' . $wsB)['code'] === 404, 'ISOLATION: no campaign list in B');
$cB = $owner->req('campaigns.save', 'POST', ['ws' => $wsB, 'name' => 'B secret'])['json']['id'];
ok($mgr->req('campaigns.get&id=' . $cB)['code'] === 404, 'ISOLATION: manager of A gets 404 on B campaign');
ok($mgr->req('campaigns.save', 'POST', ['id' => $cB, 'name' => 'hijack'])['code'] === 404, 'ISOLATION: cannot edit B campaign');
$r = $viewer->req('campaigns.list&ws=' . $wsA);
ok($r['code'] === 200 && count($r['json']['campaigns']) === 1 && $r['json']['campaigns'][0]['status'] === 'active' && $r['json']['campaigns'][0]['budget_cents'] === 15000, 'viewer reads campaign list', $r['json']);
$r = $viewer->req('campaigns.brief&id=' . $cid);
ok($r['code'] === 200 && strpos($r['json']['brief'], 'Warm and bold') !== false && strpos($r['json']['brief'], '$150.00') !== false && strpos($r['json']['brief'], 'real product photos') !== false, 'brief merges campaign + brand kit', $r['json']);

// Assets
$r = $staff->req('assets.save', 'POST', ['ws' => $wsA, 'campaign_id' => $cid, 'kind' => 'ad_copy', 'title' => 'Hook A', 'body' => 'Walk like royalty.']);
ok($r['code'] === 200, 'staff drafts an asset', $r); $aid = $r['json']['id'];
ok($staff->req('assets.save', 'POST', ['ws' => $wsA, 'campaign_id' => $cB, 'kind' => 'ad_copy', 'title' => 'x'])['code'] === 400, 'ISOLATION: asset cannot attach to B campaign');
ok($staff->req('assets.save', 'POST', ['ws' => $wsA, 'kind' => 'hologram', 'title' => 'x'])['code'] === 400, 'bad asset kind rejected');
ok($staff->req('assets.submit', 'POST', ['id' => $aid])['code'] === 403, 'staff cannot send for review (producer+)');
ok($prod->req('assets.submit', 'POST', ['id' => $aid])['code'] === 200, 'producer sends for review');
ok($staff->req('assets.save', 'POST', ['id' => $aid, 'title' => 'Hook A', 'body' => 'changed'])['code'] === 409, 'locked while in review');
$r = $mgr->req('assets.queue');
ok($r['code'] === 200 && count($r['json']['queue']) === 1 && $r['json']['queue'][0]['ws_name'] === 'Client A', 'manager review queue shows it', $r['json']);
ok(count($prod->req('assets.queue')['json']['queue']) === 0, 'producer has no review queue');
ok($prod->req('assets.review', 'POST', ['id' => $aid, 'decision' => 'approve'])['code'] === 403, 'producer cannot approve');
ok($mgr->req('assets.review', 'POST', ['id' => $aid, 'decision' => 'changes'])['code'] === 400, 'send-back needs a note');
ok($mgr->req('assets.review', 'POST', ['id' => $aid, 'decision' => 'changes', 'note' => 'Add the price'])['json']['status'] === 'changes', 'manager sends back with a note');
$staff->req('assets.save', 'POST', ['id' => $aid, 'title' => 'Hook A', 'body' => 'Walk like royalty. $29.']);
$prod->req('assets.submit', 'POST', ['id' => $aid]);
ok($mgr->req('assets.review', 'POST', ['id' => $aid, 'decision' => 'approve'])['json']['status'] === 'approved', 'manager approves v2');
ok($mgr->req('assets.review', 'POST', ['id' => $aid, 'decision' => 'publish'])['json']['status'] === 'published', 'manager marks published');
$staff->req('assets.save', 'POST', ['id' => $aid, 'title' => 'Hook A', 'body' => 'Walk like royalty. $25.']);
$r = $viewer->req('assets.history&id=' . $aid);
ok($r['code'] === 200 && $r['json']['asset']['status'] === 'draft' && $r['json']['asset']['version'] === 3 && count($r['json']['versions']) === 3 && count($r['json']['reviews']) === 3, 'editing a published piece makes v3 draft; history kept', $r['json']['asset'] ?? $r);
$aB = $owner->req('assets.save', 'POST', ['ws' => $wsB, 'kind' => 'email', 'title' => 'B email'])['json']['id'];
ok($mgr->req('assets.history&id=' . $aB)['code'] === 404 && $mgr->req('assets.review', 'POST', ['id' => $aB, 'decision' => 'approve'])['code'] === 404, 'ISOLATION: B asset hidden from A manager');
$r = $staff->req('assets.list&ws=' . $wsA . '&campaign=' . $cid);
ok($r['code'] === 200 && count($r['json']['assets']) === 1, 'asset list by campaign', $r['json']);

// Results
ok($staff->req('results.add', 'POST', ['campaign' => $cid, 'day' => '2026-12-11', 'source' => 'Meta Ads Manager', 'spend' => '40'])['code'] === 403, 'staff cannot enter results');
ok($mgr->req('results.add', 'POST', ['campaign' => $cid, 'day' => '2026-12-11', 'spend' => '40'])['code'] === 400, 'results need a source');
$mgr->req('results.add', 'POST', ['campaign' => $cid, 'day' => '2026-12-11', 'source' => 'Meta Ads Manager', 'channel' => 'Facebook', 'spend' => '40', 'impressions' => '8000', 'clicks' => '160', 'orders' => '4', 'revenue' => '116']);
$mgr->req('results.add', 'POST', ['campaign' => $cid, 'day' => '2026-12-12', 'source' => 'Meta Ads Manager', 'spend' => '40', 'impressions' => '2000', 'clicks' => '40', 'orders' => '1', 'revenue' => '29']);
$r = $viewer->req('results.list&campaign=' . $cid); $t = $r['json']['totals'] ?? [];
ok(($t['spend_cents'] ?? 0) === 8000 && $t['revenue_cents'] === 14500 && $t['roas'] === 1.81 && $t['cpc_cents'] === 40 && $t['ctr_pct'] == 2 && $t['cpa_cents'] === 1600, 'totals: ROAS 1.81, CPC $0.40, CTR 2%, CPA $16', $t);
ok($mgr->req('results.add', 'POST', ['campaign' => $cB, 'day' => '2026-12-11', 'source' => 'x'])['code'] === 404, 'ISOLATION: no results into B');
ok($mgr->req('results.add', 'POST', ['campaign' => $cid, 'day' => '2026-02-30', 'source' => 'x'])['code'] === 400, 'impossible date rejected');

// Library
ok($staff->req('library.save', 'POST', ['category' => 'hook', 'title' => 'Shared', 'body' => 'x'])['code'] === 403, 'only owner writes the shared library');
$r = $owner->req('library.save', 'POST', ['category' => 'image_prompt', 'title' => 'Hero shirt shot', 'body' => 'Real product photo on model, golden hour', 'tags' => 'apparel, hero']);
ok($r['code'] === 200, 'owner adds shared library item'); $libShared = $r['json']['id'];
$libA = $staff->req('library.save', 'POST', ['ws' => $wsA, 'category' => 'hook', 'title' => 'A hook', 'body' => 'Kings do not quit'])['json']['id'] ?? 0;
ok($libA > 0, 'staff adds workspace library item');
$owner->req('library.save', 'POST', ['ws' => $wsB, 'category' => 'hook', 'title' => 'B private hook', 'body' => 'secret']);
$r = $staff->req('library.list');
$titles = array_column($r['json']['items'] ?? [], 'title');
ok(in_array('Hero shirt shot', $titles, true) && in_array('A hook', $titles, true) && !in_array('B private hook', $titles, true), 'ISOLATION: library shows shared + A only', $titles);
$r = $staff->req('library.list&q=golden');
ok(count($r['json']['items']) === 1, 'library search works');
$r = $staff->req('library.list&q=%25');
ok(count($r['json']['items']) === 0, 'library search escapes wildcards', count($r['json']['items']));
ok($staff->req('library.use', 'POST', ['id' => $libShared])['json']['body'] === 'Real product photo on model, golden hour', 'use returns text');
ok($staff->req('library.list&cat=image_prompt')['json']['items'][0]['uses'] === 1, 'use count goes up');
ok($staff->req('library.archive', 'POST', ['id' => $libA])['code'] === 403 && $mgr->req('library.archive', 'POST', ['id' => $libA])['code'] === 200, 'only manager archives workspace items');

// Summary + audit
$r = $mgr->req('studio.summary');
ok($r['code'] === 200 && $r['json']['campaigns_total'] === 1 && $r['json']['assets_total'] === 1, 'summary counts only visible workspaces', $r['json']);
$r = $owner->req('studio.summary');
ok($r['json']['campaigns_total'] === 2 && $r['json']['assets_total'] === 2, 'owner summary counts all', $r['json']);
$acts = array_column($owner->req('audit.list&limit=200')['json']['entries'] ?? [], 'action');
ok(count(array_intersect(['campaigns.create', 'assets.submit', 'assets.approve', 'assets.changes', 'assets.publish', 'results.add', 'library.create', 'library.archive'], $acts)) === 8, 'audit records every Phase 2 action', $acts);
ok($anon = (new C())->req('campaigns.list&ws=' . $wsA)['code'] === 401, 'signed-out → 401');

echo "\n$pass passed, $fail failed\n";
$log = (string)@file_get_contents($tmp . '/server.log');
if (preg_match('/PHP (Fatal|Warning|Deprecated|Notice)/', $log)) { echo "Server log has PHP errors:\n" . $log; $fail++; }
exit($fail ? 1 : 0);
