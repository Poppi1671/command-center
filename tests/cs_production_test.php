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

echo "Creative Studio Phases 5, 3-board, 7, 9, 10 tests\n";
$owner = new C(); $owner->hdr = ['X-TT-Key: ' . $OWNER_KEY];
ok($owner->req('setup.owner', 'POST', ['username' => 'robert', 'password' => 'Excellence-1971!', 'display_name' => 'Dr. Robert D Graham', 'seed' => true])['code'] === 200, 'owner set up'); $owner->hdr = [];
$owner->req('auth.login', 'POST', ['username' => 'robert', 'password' => 'Excellence-1971!']);
$wsA = $owner->req('ws.create', 'POST', ['name' => 'Gods of Drip', 'type' => 'store', 'brand' => ['primary' => '#1A3A5C', 'accent' => '#C9A24E', 'taglines' => "Walk Like Royalty\nKings Don't Quit"]])['json']['id'];
$wsB = $owner->req('ws.create', 'POST', ['name' => 'Client B', 'type' => 'agency_client'])['json']['id'];
$ids = [];
$mk = function ($u, $role, $ws) use ($owner, &$ids) { $id = $owner->req('users.create', 'POST', ['username' => $u, 'password' => 'Password-' . $u . '-123', 'display_name' => $u])['json']['id']; $ids[$u] = $id; if ($ws) $owner->req('members.set', 'POST', ['ws' => $ws, 'user_id' => $id, 'role' => $role]); $c = new C(); $c->req('auth.login', 'POST', ['username' => $u, 'password' => 'Password-' . $u . '-123']); return $c; };
$viewer = $mk('viewer1', 'viewer', $wsA); $staff = $mk('staff1', 'staff', $wsA); $mgr = $mk('mgr1', 'manager', $wsA); $mgrB = $mk('mgrb', 'manager', $wsB); $loner = $mk('loner', 'staff', $wsB);
$camp = $owner->req('campaigns.save', 'POST', ['ws' => $wsA, 'name' => 'Holiday Drop', 'audience' => 'Men 25-45 who wear their faith', 'offer' => 'Kings tee $29, free shipping over $50', 'goal' => '20 orders', 'success_metric' => '20 paid orders in 14 days'])['json']['id'];
ok((bool)$camp, 'campaign made');

// files: a tiny real MP4 header is hard; finfo detects mp4 from ftyp box
$mp4 = $tmp . '/hero.mp4'; file_put_contents($mp4, hex2bin('0000001c667479706d703432000000006d7034326d70343169736000000008667265650000') . str_repeat("\0", 64));
$png = $tmp . '/p.png'; file_put_contents($png, base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='));
$up = function ($c, $ws, $path, $mime, $name) { $r = $c->req('files.upload', 'POST', null, true, ['ws' => (string)$ws, 'file' => new CURLFile($path, $mime, $name)]); return $r['json']['id'] ?? null; };
$fVid = $up($staff, $wsA, $mp4, 'video/mp4', 'crown-hero.mp4'); $fPng = $up($staff, $wsA, $png, 'image/png', 'crown-poster.png'); $fPngB = $up($mgrB, $wsB, $png, 'image/png', 'b.png');
ok($fVid && $fPng && $fPngB, 'uploaded film and posters', [$fVid, $fPng, $fPngB]);
$refTee = $staff->req('refs.save', 'POST', ['ws' => $wsA, 'kind' => 'garment', 'name' => 'Kings tee', 'locked' => 'Black tee, gold crown centered', 'avoid' => 'white tee'])['json']['id'];

echo "-- Website heroes\n";
$r = $staff->req('web.save', 'POST', ['campaign' => $camp, 'name' => 'Holiday hero']);
ok($r['code'] === 200 && !$r['json']['hero']['ready'], 'empty hero saves but is not ready', $r['json']); $hero = $r['json']['id'];
$fails = array_values(array_filter($r['json']['hero']['checks'], fn($c) => $c['level'] === 'fail'));
ok(count($fails) === 5, '5 red items on an empty hero', $fails);
ok($staff->req('web.embed&id=' . $hero)['code'] === 409, 'embed code refused until ready');
ok($staff->req('web.save', 'POST', ['id' => $hero, 'name' => 'x', 'desktop_video_id' => $fPng])['code'] === 400, 'desktop film must be a video');
ok($staff->req('web.save', 'POST', ['id' => $hero, 'name' => 'x', 'poster_id' => $fVid])['code'] === 400, 'poster must be an image');
ok($staff->req('web.save', 'POST', ['id' => $hero, 'name' => 'x', 'poster_id' => $fPngB])['code'] === 400, 'file from another client refused');
ok($staff->req('web.save', 'POST', ['id' => $hero, 'name' => 'x', 'cta_url' => 'javascript:alert(1)'])['code'] === 400, 'button link must be https or /');
ok($viewer->req('web.save', 'POST', ['campaign' => $camp, 'name' => 'v'])['code'] === 403, 'viewer cannot save a hero');
ok($mgrB->req('web.list&campaign=' . $camp)['code'] === 404, 'other client cannot see the campaign heroes');
$r = $staff->req('web.save', 'POST', ['id' => $hero, 'name' => 'Holiday hero', 'headline' => 'Walk Like Royalty <this season>', 'subline' => 'Kings tee, gold on black.', 'cta_label' => 'Shop the drop', 'cta_url' => '/shop/kings', 'alt_text' => 'A man in a black tee with a gold crown walks a rooftop at dusk', 'desktop_video_id' => $fVid, 'poster_id' => $fPng]);
ok($r['code'] === 200 && $r['json']['hero']['ready'], 'filled hero is ready', $r['json']);
$warn = array_values(array_filter($r['json']['hero']['checks'], fn($c) => $c['level'] === 'warn'));
ok(count($warn) === 1 && strpos($warn[0]['text'], 'phone film') !== false, 'warns about missing phone film', $warn);
$e = $viewer->req('web.embed&id=' . $hero);
ok($e['code'] === 200, 'viewer gets embed code', $e['json']);
$h = $e['json']['html'] ?? ''; $css = $e['json']['css'] ?? '';
ok(strpos($h, 'autoplay muted loop playsinline') !== false && strpos($h, 'poster="/media/hero-' . $hero . '-poster.png"') !== false, 'video autoplays muted with poster');
ok(strpos($h, '&lt;this season&gt;') !== false && strpos($h, '<this season>') === false, 'headline is escaped');
ok(strpos($css, 'prefers-reduced-motion: reduce') !== false, 'reduced motion hides the film');
ok(strpos($css, '#C9A24E') !== false && stripos($css, '#1B7F3B') === false, 'button is brand gold, not green');
ok(count($e['json']['files']) === 2 && $e['json']['files'][0]['upload_as'] === '/media/hero-' . $hero . '-desktop.mp4', 'file upload list', $e['json']['files']);
$r = $staff->req('web.save', 'POST', ['id' => $hero, 'name' => 'Holiday hero', 'headline' => 'Walk Like Royalty', 'cta_label' => 'Shop', 'cta_url' => '/shop', 'alt_text' => 'x', 'desktop_video_id' => $fVid, 'mobile_video_id' => $fVid, 'poster_id' => $fPng, 'mobile_poster_id' => $fPng]);
$h2 = $staff->req('web.embed&id=' . $hero)['json']['html'] ?? '';
ok(strpos($h2, 'media="(max-width: 767px)" src="/media/hero-' . $hero . '-phone.mp4"') !== false && strpos($h2, 'srcset="/media/hero-' . $hero . '-phone-poster.png"') !== false, 'phone film and phone poster used on phones');
ok($staff->req('web.archive', 'POST', ['id' => $hero])['code'] === 403, 'staff cannot archive');
$r = $staff->req('web.make', 'POST', ['campaign' => $camp, 'refs' => [$refTee]]);
ok($r['code'] === 200 && $r['json']['made'] === 4, 'website kit makes 4 drafts', $r['json']);
ok($staff->req('web.make', 'POST', ['campaign' => $camp])['json']['skipped'] === 4, 'running the kit again skips existing');
$as = $staff->req('assets.list&ws=' . $wsA . '&campaign=' . $camp)['json']['assets'];
$lp = array_values(array_filter($as, fn($a) => $a['kind'] === 'landing_page'))[0];
ok(strpos($lp['body'], 'Kings tee $29') !== false && strpos($lp['body'], 'Walk Like Royalty') !== false && strpos($lp['body'], '[real reviews or results only') !== false, 'landing copy uses real offer, tagline, no invented proof');
$film = array_values(array_filter($as, fn($a) => $a['title'] === 'Website kit · Phone hero film (9:16)'))[0];
ok(strpos($film['body'], 'Black tee, gold crown centered') !== false && strpos($film['body'], 'white tee') !== false, 'film prompt carries the reference');
ok($mgr->req('assets.review', 'POST', ['id' => $film['id'], 'decision' => 'approve'])['code'] === 409, 'film prompt needs a continuity check before approval');
ok($mgr->req('web.archive', 'POST', ['id' => $hero])['code'] === 200 && count($staff->req('web.list&campaign=' . $camp)['json']['heroes']) === 0, 'manager archives the hero');

echo "-- Hollywood board\n";
$b = $staff->req('hw.board&campaign=' . $camp);
ok($b['code'] === 200 && $b['json']['rules_loaded'] === false && $b['json']['totals']['shots'] === 0, 'empty board says bible rules not loaded');
$s1 = $staff->req('hw.scene.save', 'POST', ['campaign' => $camp, 'title' => 'Rooftop reveal', 'location' => 'City rooftop', 'time_of_day' => 'Dusk', 'action' => 'He turns to camera.', 'dialogue' => 'VO: Kings don\'t quit.']);
ok($s1['code'] === 200, 'staff adds a scene'); $s1 = $s1['json']['id'];
$s2 = $staff->req('hw.scene.save', 'POST', ['campaign' => $camp, 'title' => 'Street walk'])['json']['id'];
ok($staff->req('hw.scene.save', 'POST', ['campaign' => $camp, 'title' => ''])['code'] === 400, 'scene title required');
ok($viewer->req('hw.scene.save', 'POST', ['campaign' => $camp, 'title' => 'x'])['code'] === 403, 'viewer cannot add scenes');
ok($mgrB->req('hw.scene.save', 'POST', ['campaign' => $camp, 'title' => 'x'])['code'] === 404, 'other client cannot add scenes');
$sh1 = $staff->req('hw.shot.save', 'POST', ['scene' => $s1, 'size' => 'WS', 'movement' => 'Slow push-in', 'lens' => '35mm', 'duration_s' => 4, 'description' => 'Skyline, he stands at the edge', 'refs' => [$refTee]]);
ok($sh1['code'] === 200, 'shot added'); $sh1 = $sh1['json']['id'];
$staff->req('hw.shot.save', 'POST', ['scene' => $s1, 'size' => 'ECU', 'duration_s' => 2, 'description' => 'Gold crown print, threads catch light']);
$staff->req('hw.shot.save', 'POST', ['scene' => $s2, 'size' => 'MS', 'duration_s' => 3, 'description' => 'He walks toward camera']);
ok($staff->req('hw.shot.save', 'POST', ['scene' => $s1, 'size' => 'HUGE', 'description' => 'x'])['code'] === 400, 'unknown shot size refused');
ok($staff->req('hw.shot.save', 'POST', ['scene' => $s1, 'duration_s' => 500, 'description' => 'x'])['code'] === 400, 'shot length limited');
ok($staff->req('hw.shot.save', 'POST', ['scene' => $s1, 'description' => 'x', 'refs' => [999]])['code'] === 400, 'reference must be in the workspace');
$b = $viewer->req('hw.board&campaign=' . $camp)['json'];
ok($b['totals'] === ['scenes' => 2, 'shots' => 3, 'runtime_s' => 9] && $b['scenes'][0]['shots'][0]['num'] === 1 && $b['scenes'][0]['shots'][1]['num'] === 2, 'board totals and numbering', $b['totals']);
$sl = $viewer->req('hw.shotlist&campaign=' . $camp)['json'];
ok(strpos($sl['text'], 'SCENE 1 · Rooftop reveal · City rooftop · Dusk (6s)') !== false && strpos($sl['text'], '1.1  Wide · 4s · Slow push-in · 35mm') !== false && strpos($sl['text'], 'Keep: Garment · Kings tee') !== false, 'shot list text', $sl['text']);
ok($viewer->req('hw.prompts', 'POST', ['campaign' => $camp])['code'] === 403, 'viewer cannot make shot prompts');
$p = $staff->req('hw.prompts', 'POST', ['campaign' => $camp, 'aspect' => '9:16']);
ok($p['code'] === 200 && $p['json']['made'] === 3, 'one prompt per shot', $p['json']);
ok($staff->req('hw.prompts', 'POST', ['campaign' => $camp])['json'] === ['ok' => true, 'made' => 0, 'kept' => 3] || $staff->req('hw.prompts', 'POST', ['campaign' => $camp])['json']['made'] === 0, 'running again makes no duplicates');
$b = $staff->req('hw.board&campaign=' . $camp)['json'];
$a1 = $b['scenes'][0]['shots'][0]['asset']['id'];
$hist = $staff->req('assets.history&id=' . $a1)['json']['asset'];
ok(strpos($hist['body'], 'SHOT: Wide, 35mm') !== false && strpos($hist['body'], 'ASPECT: 9:16') !== false && strpos($hist['body'], 'KEEP EXACTLY') !== false, 'shot prompt text', $hist['body']);
ok($mgr->req('assets.review', 'POST', ['id' => $a1, 'decision' => 'approve'])['code'] === 409, 'shot with references gated by continuity');
$a2 = $b['scenes'][0]['shots'][1]['asset']['id'];
ok($mgr->req('assets.review', 'POST', ['id' => $a2, 'decision' => 'approve'])['code'] === 200, 'shot without references can be approved');
ok($staff->req('hw.scene.archive', 'POST', ['id' => $s2])['code'] === 403, 'staff cannot archive a scene');
ok($mgr->req('hw.scene.archive', 'POST', ['id' => $s2])['code'] === 200 && $staff->req('hw.board&campaign=' . $camp)['json']['totals']['shots'] === 2, 'manager archives a scene and its shots');

echo "-- Assignments\n";
$m = $mgr->req('work.members&ws=' . $wsA);
ok($m['code'] === 200 && in_array('staff1', array_column($m['json']['people'], 'name'), true) && !in_array('viewer1', array_column($m['json']['people'], 'name'), true), 'assignable people: staff and up, not viewers', $m['json']);
ok($staff->req('work.members&ws=' . $wsA)['code'] === 403, 'staff cannot list assignable people');
ok($mgr->req('work.assign', 'POST', ['id' => $lp['id'], 'user_id' => $ids['viewer1']])['code'] === 400, 'cannot assign to a viewer');
ok($mgr->req('work.assign', 'POST', ['id' => $lp['id'], 'user_id' => $ids['loner']])['code'] === 400, 'cannot assign to someone outside the workspace');
ok($staff->req('work.assign', 'POST', ['id' => $lp['id'], 'user_id' => $ids['staff1']])['code'] === 403, 'staff cannot assign');
ok($mgrB->req('work.assign', 'POST', ['id' => $lp['id'], 'user_id' => $ids['mgrb']])['code'] === 404, 'other client cannot assign');
ok($mgr->req('work.assign', 'POST', ['id' => $lp['id'], 'user_id' => $ids['staff1'], 'due_date' => '2020-01-01', 'note' => 'Tighten the hero'])['code'] === 200, 'manager assigns with a past due date');
ok($mgr->req('work.assign', 'POST', ['id' => $film['id'], 'user_id' => $ids['staff1'], 'due_date' => '2099-01-01'])['code'] === 200, 'second assignment');
$mine = $staff->req('work.mine')['json']['items'];
ok(count($mine) === 2 && $mine[0]['overdue'] === true && $mine[0]['title'] === 'Website kit · Landing page copy' && $mine[0]['camp_name'] === 'Holiday Drop', 'my work: overdue first', $mine);
ok($mgr->req('work.mine')['json']['items'] === [], 'manager has nothing assigned');
$wl = $viewer->req('work.list&campaign=' . $camp)['json']['assignments'];
ok(count($wl) === 2 && $wl[0]['who'] === 'staff1', 'campaign shows who has each piece');
$mgr->req('assets.review', 'POST', ['id' => $lp['id'], 'decision' => 'approve']);
$mine = $staff->req('work.mine')['json']['items'];
ok(end($mine)['done'] === true && end($mine)['overdue'] === false, 'approved piece is done, not overdue', $mine);
ok($mgr->req('work.assign', 'POST', ['id' => $film['id'], 'user_id' => null])['json']['assigned'] === false && count($staff->req('work.mine')['json']['items']) === 1, 'unassign');

echo "-- Report across businesses\n";
$campB = $owner->req('campaigns.save', 'POST', ['ws' => $wsB, 'name' => 'B launch'])['json']['id'];
$owner->req('results.add', 'POST', ['campaign' => $camp, 'day' => '2026-12-01', 'channel' => 'Facebook', 'spend' => 40, 'impressions' => 8000, 'clicks' => 160, 'orders' => 4, 'revenue' => 116, 'source' => 'Meta Ads Manager']);
$owner->req('results.add', 'POST', ['campaign' => $camp, 'day' => '2026-12-05', 'channel' => 'Email', 'spend' => 0, 'orders' => 2, 'revenue' => 58, 'source' => 'Klaviyo']);
$owner->req('results.add', 'POST', ['campaign' => $campB, 'day' => '2026-12-02', 'channel' => 'Facebook', 'spend' => 10, 'clicks' => 5, 'orders' => 1, 'revenue' => 30, 'source' => 'Meta Ads Manager']);
$rp = $owner->req('report.all')['json'];
ok($rp['totals']['spend_cents'] === 5000 && $rp['totals']['revenue_cents'] === 20400 && $rp['totals']['roas'] === 4.08 && $rp['totals']['orders'] === 7, 'owner totals across businesses', $rp['totals']);
ok(count($rp['workspaces']) === 2 && $rp['workspaces'][0]['name'] === 'Gods of Drip' && $rp['workspaces'][0]['revenue_cents'] === 17400, 'per business', $rp['workspaces']);
$fb = array_values(array_filter($rp['channels'], fn($c) => $c['channel'] === 'Facebook'))[0];
ok($fb['spend_cents'] === 5000 && $fb['revenue_cents'] === 14600, 'per channel', $rp['channels']);
$rm = $mgr->req('report.all')['json'];
ok(count($rm['workspaces']) === 1 && $rm['totals']['revenue_cents'] === 17400, 'manager sees only their business');
ok($loner->req('report.all')['json']['totals']['revenue_cents'] === 3000, 'client B member sees only client B');
ok($owner->req('report.all&from=2026-12-02&to=2026-12-04')['json']['totals']['revenue_cents'] === 3000, 'date range filter');
ok($owner->req('report.all&from=2026-12-05&to=2026-12-01')['code'] === 400, 'bad range refused');

echo "-- AI product knowledge and quizzes\n";
$k = $staff->req('kb.list')['json'];
ok($k['products'] === [] && $k['quizzes'] === [] && $k['can_edit'] === false, 'registry starts empty, staff cannot edit');
ok($staff->req('kb.product.save', 'POST', ['name' => 'X'])['code'] === 403, 'only owner adds products');
ok($owner->req('kb.product.save', 'POST', ['name' => 'X', 'verified_on' => '2099-01-01'])['code'] === 400, 'checked date cannot be in the future');
ok($owner->req('kb.product.save', 'POST', ['name' => 'X', 'source_url' => 'http://insecure'])['code'] === 400, 'source must be https');
$p1 = $owner->req('kb.product.save', 'POST', ['name' => 'Video tool', 'vendor' => 'Vendor A', 'category' => 'Video', 'version' => '3', 'price_note' => '$29/mo (checked)', 'source_url' => 'https://example.com/pricing', 'verified_on' => date('Y-m-d')])['json']['id'];
$p2 = $owner->req('kb.product.save', 'POST', ['name' => 'Old tool', 'verified_on' => '2026-01-01'])['json']['id'];
$k = $staff->req('kb.list')['json']['products'];
$byName = array_column($k, null, 'name');
ok($byName['Video tool']['stale'] === false && $byName['Old tool']['stale'] === true, 'stale flag after 30 days', $k);
ok($owner->req('kb.quiz.save', 'POST', ['title' => 'Q', 'questions' => [['q' => 'a?', 'options' => ['x'], 'answer' => 0]]])['code'] === 400, 'question needs 2+ choices');
ok($owner->req('kb.quiz.save', 'POST', ['title' => 'Q', 'questions' => [['q' => 'a?', 'options' => ['x', 'y'], 'answer' => 5]]])['code'] === 400, 'answer must be one of the choices');
ok($staff->req('kb.quiz.save', 'POST', ['title' => 'Q', 'questions' => [['q' => 'a?', 'options' => ['x', 'y'], 'answer' => 0]]])['code'] === 403, 'only owner writes quizzes');
$qz = $owner->req('kb.quiz.save', 'POST', ['title' => 'Video tool basics', 'product_id' => $p1, 'pass_pct' => 60, 'questions' => [
  ['q' => 'Best length for a hero loop?', 'options' => ['8-12 seconds', '60 seconds'], 'answer' => 0, 'why' => 'Short loops load fast.'],
  ['q' => 'Should the hero film have sound?', 'options' => ['Yes', 'No, muted'], 'answer' => 1, 'why' => 'Browsers block autoplay with sound.'],
  ['q' => 'Poster frame equals?', 'options' => ['Last frame', 'First frame', 'Any frame'], 'answer' => 1]]])['json']['id'];
ok((bool)$qz, 'owner writes a quiz');
$g = $staff->req('kb.quiz.get&id=' . $qz)['json']['quiz'];
ok(count($g['questions']) === 3 && !isset($g['questions'][0]['answer']) && !isset($g['questions'][0]['why']), 'answers are hidden from takers');
ok(isset($owner->req('kb.quiz.get&id=' . $qz . '&edit=1')['json']['quiz']['questions'][0]['answer']), 'owner sees answers when editing');
ok($staff->req('kb.quiz.take', 'POST', ['id' => $qz, 'answers' => [0, 1]])['code'] === 400, 'must answer every question');
$t = $staff->req('kb.quiz.take', 'POST', ['id' => $qz, 'answers' => [0, 0, 1]])['json'];
ok($t['score_pct'] === 67 && $t['passed'] === true && $t['results'][1]['correct'] === false && $t['results'][1]['why'] === 'Browsers block autoplay with sound.', 'graded on the server', $t);
$t = $staff->req('kb.quiz.take', 'POST', ['id' => $qz, 'answers' => [1, 0, 0]])['json'];
ok($t['score_pct'] === 0 && $t['passed'] === false, 'failing attempt');
$k = $staff->req('kb.list')['json']['quizzes'][0];
ok($k['my_best'] === 67 && $k['my_tries'] === 2 && $k['product'] === 'Video tool', 'best score and tries', $k);
ok(count($staff->req('kb.scores')['json']['scores']) === 2 && count($mgr->req('kb.scores')['json']['scores']) === 0 && count($owner->req('kb.scores')['json']['scores']) === 2, 'scores: own only, owner sees all');
ok($owner->req('kb.product.archive', 'POST', ['id' => $p2])['code'] === 200 && count($staff->req('kb.list')['json']['products']) === 1, 'owner archives a product');

echo "-- Signed out\n";
$anon = new C();
foreach (['web.list&campaign=' . $camp, 'hw.board&campaign=' . $camp, 'work.mine', 'report.all', 'kb.list'] as $rt) ok($anon->req($rt)['code'] === 401, 'signed out: ' . explode('&', $rt)[0]);
$audit = $owner->req('audit.list&limit=200')['json']['entries'];
$acts = array_column($audit, 'action');
ok(count(array_intersect(['web.create', 'web.make', 'hw.prompts', 'work.assign', 'kb.quiz.take', 'kb.product.create'], $acts)) === 6, 'audit entries written');

echo "\n$pass passed, $fail failed\n";
$log = (string)@file_get_contents($tmp . '/server.log');
if (preg_match('/PHP (Fatal|Warning|Deprecated|Notice)/', $log)) { echo "Server log has PHP errors:\n" . $log; $fail++; }
exit($fail ? 1 : 0);
