<?php
/* Phase 2 (12/08/2026): Campaigns, creative assets (versions + approvals), prompt library, real results, creative brief.
   Roles per workspace: viewer reads · staff writes drafts · producer also sends for review · manager approves and enters results · owner all.
   Results are typed in from real reports (ads manager, Stripe, Shopify). Nothing here invents numbers. */
declare(strict_types=1);

const CS_CAMPAIGN_STATUS = ['planning', 'active', 'paused', 'done'];
const CS_ASSET_KINDS = ['ad_copy', 'video_script', 'image_prompt', 'video_prompt', 'social_post', 'email', 'landing_page', 'flyer', 'other'];
const CS_ASSET_STATUS = ['draft', 'in_review', 'changes', 'approved', 'published'];
const CS_LIB_CATS = ['image_prompt', 'video_prompt', 'ad_angle', 'hook', 'caption', 'email', 'script', 'scene', 'shot', 'other'];
const CS_ROLE_RANK = ['viewer' => 1, 'staff' => 2, 'producer' => 3, 'manager' => 4, 'owner' => 5];

function cs_can(array $ws, string $min): bool { return CS_ROLE_RANK[$ws['my_role']] >= CS_ROLE_RANK[$min]; }
function cs_date_in($v, string $label): string {
  $s = is_string($v) ? trim($v) : '';
  if ($s === '') return '';
  if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $s) || !checkdate((int)substr($s, 5, 2), (int)substr($s, 8, 2), (int)substr($s, 0, 4))) cs_fail(400, $label . ' must be a date like 2026-12-31.');
  return $s;
}
function cs_money_in($v, string $label): int {
  if ($v === null || $v === '') return 0;
  if (!is_numeric($v) || (float)$v < 0 || (float)$v > 100000000) cs_fail(400, $label . ' must be a dollar amount.');
  return (int)round((float)$v * 100);
}
function cs_count_in($v, string $label): int {
  if ($v === null || $v === '') return 0;
  if (!is_numeric($v) || (float)$v < 0 || (float)$v > 1e12 || floor((float)$v) != (float)$v) cs_fail(400, $label . ' must be a whole number.');
  return (int)$v;
}

/* ---------- Campaigns ---------- */
function cs_campaign_load(array $u, $id, string $min = 'viewer'): array {
  $c = cs_row('SELECT * FROM cs_campaigns WHERE id = ?', [cs_int($id, 'campaign')]);
  if (!$c) cs_fail(404, 'Campaign not found.');
  $ws = cs_ws_require($u, (int)$c['workspace_id'], $min);   // 404 when the workspace is not theirs
  $c['_ws'] = $ws;
  return $c;
}
function cs_campaign_totals(int $cid): array {
  $t = cs_row('SELECT COALESCE(SUM(spend_cents),0) s, COALESCE(SUM(impressions),0) i, COALESCE(SUM(clicks),0) c, COALESCE(SUM(orders),0) o, COALESCE(SUM(revenue_cents),0) r, COUNT(*) n FROM cs_results WHERE campaign_id = ?', [$cid]);
  $s = (int)$t['s']; $r = (int)$t['r']; $c = (int)$t['c']; $i = (int)$t['i']; $o = (int)$t['o'];
  return ['entries' => (int)$t['n'], 'spend_cents' => $s, 'impressions' => $i, 'clicks' => $c, 'orders' => $o, 'revenue_cents' => $r,
    'roas' => $s > 0 ? round($r / $s, 2) : null, 'cpc_cents' => $c > 0 ? (int)round($s / $c) : null,
    'ctr_pct' => $i > 0 ? round($c * 100 / $i, 2) : null, 'cpa_cents' => $o > 0 ? (int)round($s / $o) : null];
}
function cs_campaign_public(array $c): array {
  $out = ['id' => (int)$c['id'], 'workspace_id' => (int)$c['workspace_id'], 'name' => $c['name'], 'goal' => (string)$c['goal'], 'audience' => (string)$c['audience'],
    'offer' => (string)$c['offer'], 'channels' => (string)$c['channels'], 'budget_cents' => (int)$c['budget_cents'], 'start_date' => $c['start_date'],
    'end_date' => $c['end_date'], 'success_metric' => $c['success_metric'], 'status' => $c['status'], 'updated_at' => (int)$c['updated_at']];
  $a = cs_row("SELECT COUNT(*) n, SUM(CASE WHEN status IN ('approved','published') THEN 1 ELSE 0 END) ok, SUM(CASE WHEN status = 'in_review' THEN 1 ELSE 0 END) rv FROM cs_assets WHERE campaign_id = ?", [$c['id']]);
  $out['assets'] = ['total' => (int)$a['n'], 'approved' => (int)$a['ok'], 'in_review' => (int)$a['rv']];
  $out['results'] = cs_campaign_totals((int)$c['id']);
  return $out;
}

cs_route('campaigns.list', 'GET', function () {
  $u = cs_require_user();
  $ws = cs_ws_require($u, cs_int($_GET['ws'] ?? null));
  $rows = cs_all("SELECT * FROM cs_campaigns WHERE workspace_id = ? ORDER BY CASE status WHEN 'active' THEN 0 WHEN 'planning' THEN 1 WHEN 'paused' THEN 2 ELSE 3 END, updated_at DESC", [$ws['id']]);
  return ['campaigns' => array_map('cs_campaign_public', $rows), 'statuses' => CS_CAMPAIGN_STATUS];
});

cs_route('campaigns.get', 'GET', function () {
  $u = cs_require_user();
  $c = cs_campaign_load($u, $_GET['id'] ?? null);
  return ['campaign' => cs_campaign_public($c), 'my_role' => $c['_ws']['my_role']];
});

cs_route('campaigns.save', 'POST', function () {
  $u = cs_require_user(); $b = cs_body(); $now = time();
  if (!empty($b['id'])) { $c = cs_campaign_load($u, $b['id'], 'staff'); $ws = $c['_ws']; }
  else { $ws = cs_ws_require($u, cs_int($b['ws'] ?? null), 'staff'); $c = null; }
  $name = cs_str($b['name'] ?? '', 120, true, 'Campaign name');
  $f = [$name, cs_str($b['goal'] ?? '', 2000), cs_str($b['audience'] ?? '', 2000), cs_str($b['offer'] ?? '', 2000), cs_str($b['channels'] ?? '', 180),
    cs_money_in($b['budget'] ?? null, 'Budget'), cs_date_in($b['start_date'] ?? '', 'Start date'), cs_date_in($b['end_date'] ?? '', 'End date'), cs_str($b['success_metric'] ?? '', 180)];
  if ($f[6] !== '' && $f[7] !== '' && $f[7] < $f[6]) cs_fail(400, 'The end date is before the start date.');
  $status = $c ? (string)$c['status'] : 'planning';
  if (isset($b['status']) && $b['status'] !== $status) {
    if (!cs_can($ws, 'manager')) cs_fail(403, 'Only a manager or the owner can change a campaign\'s status.');
    $status = cs_enum($b['status'], CS_CAMPAIGN_STATUS, 'status');
  }
  if ($c) {
    cs_q('UPDATE cs_campaigns SET name = ?, goal = ?, audience = ?, offer = ?, channels = ?, budget_cents = ?, start_date = ?, end_date = ?, success_metric = ?, status = ?, updated_at = ? WHERE id = ?', array_merge($f, [$status, $now, $c['id']]));
    $id = (int)$c['id']; cs_audit($u, (int)$ws['id'], 'campaigns.update', 'campaign:' . $id, ['name' => $name, 'status' => $status]);
  } else {
    $id = cs_insert('INSERT INTO cs_campaigns (workspace_id, name, goal, audience, offer, channels, budget_cents, start_date, end_date, success_metric, status, created_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      array_merge([$ws['id']], $f, ['planning', $u['id'] ?? null, $now, $now]));
    cs_audit($u, (int)$ws['id'], 'campaigns.create', 'campaign:' . $id, ['name' => $name]);
  }
  return ['id' => $id];
});

/* Creative brief: the campaign merged with the workspace brand kit. A plain template, no AI, so nothing is made up. */
cs_route('campaigns.brief', 'GET', function () {
  $u = cs_require_user();
  $c = cs_campaign_load($u, $_GET['id'] ?? null);
  $ws = $c['_ws']; $b = json_decode((string)($ws['brand_json'] ?? '{}'), true) ?: [];
  $line = function ($label, $v) { $v = trim((string)$v); return $label . ': ' . ($v === '' ? '(not filled in yet)' : $v); };
  $colors = array_filter(['Primary ' . ($b['primary'] ?? ''), 'Secondary ' . ($b['secondary'] ?? ''), 'Accent ' . ($b['accent'] ?? ''), 'Buy button ' . ($b['buy'] ?? '')], function ($s) { return (bool)preg_match('/#/', $s); });
  $txt = implode("\n", [
    'CREATIVE BRIEF: ' . $c['name'], 'Business: ' . $ws['name'], '',
    $line('Goal', $c['goal']), $line('Success metric', $c['success_metric']), $line('Audience', $c['audience'] !== '' ? $c['audience'] : ($b['audience'] ?? '')),
    $line('Offer', $c['offer']), $line('Channels', $c['channels']),
    'Budget: ' . ((int)$c['budget_cents'] > 0 ? '$' . number_format($c['budget_cents'] / 100, 2) : '(not set)'),
    'Dates: ' . ($c['start_date'] ?: '?') . ' to ' . ($c['end_date'] ?: '?'), '',
    'BRAND', $line('Voice', $b['voice'] ?? ''), $line('Taglines', $b['taglines'] ?? ''),
    'Colors: ' . ($colors ? implode(', ', $colors) : '(not filled in yet)'),
    'Fonts: ' . trim(($b['heading_font'] ?? '') . ' / ' . ($b['body_font'] ?? ''), ' /'), $line('Notes', $b['notes'] ?? ''), '',
    'RULES', '- Use real product photos only. No generated product mockups.', '- Only buy buttons use the buy color. Every other button uses the accent color.',
    '- No invented reviews, numbers, donors or results.',
  ]);
  return ['brief' => $txt];
});

/* ---------- Results (real numbers typed in from a report) ---------- */
cs_route('results.list', 'GET', function () {
  $u = cs_require_user();
  $c = cs_campaign_load($u, $_GET['campaign'] ?? null);
  return ['results' => cs_all('SELECT id, day, channel, spend_cents, impressions, clicks, orders, revenue_cents, source, note FROM cs_results WHERE campaign_id = ? ORDER BY day DESC, id DESC', [$c['id']]), 'totals' => cs_campaign_totals((int)$c['id'])];
});
cs_route('results.add', 'POST', function () {
  $u = cs_require_user(); $b = cs_body();
  $c = cs_campaign_load($u, $b['campaign'] ?? null, 'manager');
  $day = cs_date_in($b['day'] ?? '', 'Date'); if ($day === '') cs_fail(400, 'Date is required.');
  $src = cs_str($b['source'] ?? '', 120, true, 'Where the numbers came from');
  $id = cs_insert('INSERT INTO cs_results (campaign_id, workspace_id, day, channel, spend_cents, impressions, clicks, orders, revenue_cents, source, note, added_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [$c['id'], $c['workspace_id'], $day, cs_str($b['channel'] ?? '', 60), cs_money_in($b['spend'] ?? null, 'Spend'), cs_count_in($b['impressions'] ?? null, 'Impressions'),
     cs_count_in($b['clicks'] ?? null, 'Clicks'), cs_count_in($b['orders'] ?? null, 'Orders'), cs_money_in($b['revenue'] ?? null, 'Revenue'), $src, cs_str($b['note'] ?? '', 1000), $u['id'] ?? null, time()]);
  cs_audit($u, (int)$c['workspace_id'], 'results.add', 'campaign:' . $c['id'], ['day' => $day, 'source' => $src]);
  return ['id' => $id];
});
cs_route('results.delete', 'POST', function () {
  $u = cs_require_user();
  $r = cs_row('SELECT * FROM cs_results WHERE id = ?', [cs_int(cs_body()['id'] ?? null)]);
  if (!$r) cs_fail(404, 'Entry not found.');
  cs_ws_require($u, (int)$r['workspace_id'], 'manager');
  cs_q('DELETE FROM cs_results WHERE id = ?', [$r['id']]);
  cs_audit($u, (int)$r['workspace_id'], 'results.delete', 'campaign:' . $r['campaign_id'], ['day' => $r['day'], 'spend_cents' => (int)$r['spend_cents'], 'revenue_cents' => (int)$r['revenue_cents']]);
  return [];
});

/* ---------- Creative assets: draft → in review → approved (or changes) → published. Every save keeps a version. ---------- */
function cs_asset_load(array $u, $id, string $min = 'viewer'): array {
  $a = cs_row('SELECT * FROM cs_assets WHERE id = ?', [cs_int($id, 'asset')]);
  if (!$a) cs_fail(404, 'Asset not found.');
  $a['_ws'] = cs_ws_require($u, (int)$a['workspace_id'], $min);
  return $a;
}
function cs_asset_public(array $a): array {
  return ['id' => (int)$a['id'], 'workspace_id' => (int)$a['workspace_id'], 'campaign_id' => $a['campaign_id'] === null ? null : (int)$a['campaign_id'], 'kind' => $a['kind'],
    'channel' => $a['channel'], 'title' => $a['title'], 'body' => (string)$a['body'], 'file_id' => $a['file_id'] === null ? null : (int)$a['file_id'],
    'status' => $a['status'], 'version' => (int)$a['version'], 'updated_at' => (int)$a['updated_at']];
}

cs_route('assets.list', 'GET', function () {
  $u = cs_require_user();
  $ws = cs_ws_require($u, cs_int($_GET['ws'] ?? null));
  $sql = 'SELECT * FROM cs_assets WHERE workspace_id = ?'; $args = [$ws['id']];
  if (isset($_GET['campaign']) && $_GET['campaign'] !== '') { $sql .= ' AND campaign_id = ?'; $args[] = cs_int($_GET['campaign'], 'campaign'); }
  if (isset($_GET['status']) && $_GET['status'] !== '') { $sql .= ' AND status = ?'; $args[] = cs_enum($_GET['status'], CS_ASSET_STATUS, 'status'); }
  return ['assets' => array_map('cs_asset_public', cs_all($sql . ' ORDER BY updated_at DESC, id DESC LIMIT 300', $args)), 'kinds' => CS_ASSET_KINDS, 'statuses' => CS_ASSET_STATUS];
});

cs_route('assets.save', 'POST', function () {
  $u = cs_require_user(); $b = cs_body(); $now = time();
  if (!empty($b['id'])) { $a = cs_asset_load($u, $b['id'], 'staff'); $ws = $a['_ws']; } else { $a = null; $ws = cs_ws_require($u, cs_int($b['ws'] ?? null), 'staff'); }
  $title = cs_str($b['title'] ?? '', 160, true, 'Title');
  $body = cs_str($b['body'] ?? '', 60000);
  $kind = cs_enum($b['kind'] ?? ($a['kind'] ?? ''), CS_ASSET_KINDS, 'kind');
  $channel = cs_str($b['channel'] ?? ($a['channel'] ?? ''), 60);
  $camp = ($a && !array_key_exists('campaign_id', $b) && $a['campaign_id'] !== null) ? (int)$a['campaign_id'] : null;   // not sent on an edit = keep
  if (isset($b['campaign_id']) && $b['campaign_id'] !== '' && $b['campaign_id'] !== null) {
    $camp = cs_int($b['campaign_id'], 'campaign');
    if (!cs_row('SELECT id FROM cs_campaigns WHERE id = ? AND workspace_id = ?', [$camp, $ws['id']])) cs_fail(400, 'That campaign is not in this workspace.');
  }
  $file = ($a && !array_key_exists('file_id', $b) && $a['file_id'] !== null) ? (int)$a['file_id'] : null;
  if (isset($b['file_id']) && $b['file_id'] !== '' && $b['file_id'] !== null) {
    $file = cs_int($b['file_id'], 'file');
    if (!cs_row('SELECT id FROM cs_files WHERE id = ? AND workspace_id = ? AND deleted_at IS NULL', [$file, $ws['id']])) cs_fail(400, 'That file is not in this workspace.');
  }
  if ($a) {
    if ($a['status'] === 'in_review' && !cs_can($ws, 'manager')) cs_fail(409, 'This piece is waiting for review. A manager can approve it or send it back first.');
    $changed = $title !== $a['title'] || $body !== (string)$a['body'] || $file !== ($a['file_id'] === null ? null : (int)$a['file_id']);
    $ver = (int)$a['version'] + ($changed ? 1 : 0);
    $status = $changed && in_array($a['status'], ['approved', 'published', 'changes', 'in_review'], true) ? 'draft' : $a['status'];   // edited after review → needs review again
    cs_q('UPDATE cs_assets SET campaign_id = ?, kind = ?, channel = ?, title = ?, body = ?, file_id = ?, status = ?, version = ?, updated_at = ? WHERE id = ?', [$camp, $kind, $channel, $title, $body, $file, $status, $ver, $now, $a['id']]);
    if ($changed) cs_insert('INSERT INTO cs_asset_versions (asset_id, version, title, body, file_id, saved_by, saved_at) VALUES (?, ?, ?, ?, ?, ?, ?)', [$a['id'], $ver, $title, $body, $file, $u['id'] ?? null, $now]);
    $id = (int)$a['id']; cs_audit($u, (int)$ws['id'], 'assets.update', 'asset:' . $id, ['version' => $ver, 'status' => $status]);
  } else {
    $id = cs_insert('INSERT INTO cs_assets (workspace_id, campaign_id, kind, channel, title, body, file_id, status, version, created_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [$ws['id'], $camp, $kind, $channel, $title, $body, $file, 'draft', 1, $u['id'] ?? null, $now, $now]);
    cs_insert('INSERT INTO cs_asset_versions (asset_id, version, title, body, file_id, saved_by, saved_at) VALUES (?, ?, ?, ?, ?, ?, ?)', [$id, 1, $title, $body, $file, $u['id'] ?? null, $now]);
    cs_audit($u, (int)$ws['id'], 'assets.create', 'asset:' . $id, ['kind' => $kind, 'title' => $title]);
  }
  return ['id' => $id];
});

cs_route('assets.submit', 'POST', function () {
  $u = cs_require_user();
  $a = cs_asset_load($u, cs_body()['id'] ?? null, 'producer');
  if (!in_array($a['status'], ['draft', 'changes'], true)) cs_fail(409, 'Only drafts can be sent for review.');
  cs_q('UPDATE cs_assets SET status = ?, updated_at = ? WHERE id = ?', ['in_review', time(), $a['id']]);
  cs_audit($u, (int)$a['workspace_id'], 'assets.submit', 'asset:' . $a['id'], ['version' => (int)$a['version']]);
  return [];
});

cs_route('assets.review', 'POST', function () {
  $u = cs_require_user(); $b = cs_body();
  $a = cs_asset_load($u, $b['id'] ?? null, 'manager');
  $d = cs_enum($b['decision'] ?? '', ['approve', 'changes', 'publish'], 'decision');
  $note = cs_str($b['note'] ?? '', 2000);
  if ($d === 'changes' && $note === '') cs_fail(400, 'Say what needs to change.');
  if ($d === 'publish' && $a['status'] !== 'approved') cs_fail(409, 'Approve it before marking it published.');
  if ($d !== 'publish' && !in_array($a['status'], ['in_review', 'draft', 'changes'], true)) cs_fail(409, 'This piece is already ' . $a['status'] . '.');
  if ($d === 'approve' && function_exists('cs_visual_gate')) cs_visual_gate($a);   // Phase 4: visual pieces with references need a passed continuity check
  $new = ['approve' => 'approved', 'changes' => 'changes', 'publish' => 'published'][$d];
  cs_q('UPDATE cs_assets SET status = ?, updated_at = ? WHERE id = ?', [$new, time(), $a['id']]);
  cs_insert('INSERT INTO cs_reviews (asset_id, version, decision, note, user_id, actor, at) VALUES (?, ?, ?, ?, ?, ?, ?)', [$a['id'], (int)$a['version'], $d, $note, $u['id'] ?? null, (string)($u['display_name'] ?? $u['username'] ?? 'owner'), time()]);
  cs_audit($u, (int)$a['workspace_id'], 'assets.' . $d, 'asset:' . $a['id'], ['version' => (int)$a['version']]);
  return ['status' => $new];
});

cs_route('assets.history', 'GET', function () {
  $u = cs_require_user();
  $a = cs_asset_load($u, $_GET['id'] ?? null);
  return ['asset' => cs_asset_public($a),
    'versions' => cs_all('SELECT version, title, body, file_id, saved_at FROM cs_asset_versions WHERE asset_id = ? ORDER BY version DESC', [$a['id']]),
    'reviews' => cs_all('SELECT version, decision, note, actor, at FROM cs_reviews WHERE asset_id = ? ORDER BY at DESC, id DESC', [$a['id']])];
});

/* Review queue: everything waiting on me across the workspaces I manage. */
cs_route('assets.queue', 'GET', function () {
  $u = cs_require_user();
  $rows = cs_all("SELECT a.*, w.name AS ws_name FROM cs_assets a JOIN cs_workspaces w ON w.id = a.workspace_id WHERE a.status = 'in_review' ORDER BY a.updated_at ASC LIMIT 300");
  $out = [];
  foreach ($rows as $r) { $role = cs_ws_role($u, (int)$r['workspace_id']); if ($role !== null && CS_ROLE_RANK[$role] >= CS_ROLE_RANK['manager']) $out[] = cs_asset_public($r) + ['ws_name' => $r['ws_name']]; }
  return ['queue' => $out];
});

/* ---------- Prompt & idea library: shared (owner) or per workspace ---------- */
cs_route('library.list', 'GET', function () {
  $u = cs_require_user();
  $q = cs_str($_GET['q'] ?? '', 80); $cat = isset($_GET['cat']) && $_GET['cat'] !== '' ? cs_enum($_GET['cat'], CS_LIB_CATS, 'category') : '';
  $ids = cs_ws_visible_ids($u);
  $sql = "SELECT l.*, w.name AS ws_name FROM cs_library l LEFT JOIN cs_workspaces w ON w.id = l.workspace_id WHERE l.status = 'active'"; $args = [];
  if ($ids !== null) { $sql .= ' AND (l.workspace_id IS NULL' . ($ids ? ' OR l.workspace_id IN (' . implode(',', array_fill(0, count($ids), '?')) . ')' : '') . ')'; $args = array_merge($args, $ids); }
  if (isset($_GET['ws']) && $_GET['ws'] !== '') { $w = cs_ws_require($u, cs_int($_GET['ws'])); $sql .= ' AND (l.workspace_id IS NULL OR l.workspace_id = ?)'; $args[] = $w['id']; }
  if ($cat !== '') { $sql .= ' AND l.category = ?'; $args[] = $cat; }
  if ($q !== '') { $sql .= ' AND (LOWER(l.title) LIKE ? OR LOWER(l.tags) LIKE ? OR LOWER(l.body) LIKE ?)'; $like = '%' . strtolower(addcslashes($q, '%_\\')) . '%'; array_push($args, $like, $like, $like); }
  $rows = cs_all($sql . ' ORDER BY l.uses DESC, l.updated_at DESC LIMIT 300', $args);
  foreach ($rows as &$r) { $r['id'] = (int)$r['id']; $r['uses'] = (int)$r['uses']; $r['workspace_id'] = $r['workspace_id'] === null ? null : (int)$r['workspace_id']; unset($r['created_by'], $r['status']); }
  return ['items' => $rows, 'categories' => CS_LIB_CATS];
});

cs_route('library.save', 'POST', function () {
  $u = cs_require_user(); $b = cs_body(); $now = time();
  $wsId = (isset($b['ws']) && $b['ws'] !== '' && $b['ws'] !== null) ? cs_int($b['ws']) : null;
  if (!empty($b['id'])) {
    $it = cs_row("SELECT * FROM cs_library WHERE id = ? AND status = 'active'", [cs_int($b['id'])]);
    if (!$it) cs_fail(404, 'Library item not found.');
    if ($it['workspace_id'] === null) cs_require_owner(); else cs_ws_require($u, (int)$it['workspace_id'], 'staff');
    $wsId = $it['workspace_id'] === null ? null : (int)$it['workspace_id'];
  } elseif ($wsId === null) cs_require_owner(); else cs_ws_require($u, $wsId, 'staff');
  $f = [cs_enum($b['category'] ?? '', CS_LIB_CATS, 'category'), cs_str($b['title'] ?? '', 140, true, 'Title'), cs_str($b['body'] ?? '', 20000, true, 'Text'), cs_str($b['tags'] ?? '', 180)];
  if (!empty($b['id'])) { cs_q('UPDATE cs_library SET category = ?, title = ?, body = ?, tags = ?, updated_at = ? WHERE id = ?', array_merge($f, [$now, $it['id']])); $id = (int)$it['id']; $act = 'library.update'; }
  else { $id = cs_insert('INSERT INTO cs_library (workspace_id, category, title, body, tags, created_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', array_merge([$wsId], $f, [$u['id'] ?? null, $now, $now])); $act = 'library.create'; }
  cs_audit($u, $wsId, $act, 'library:' . $id, ['title' => $f[1]]);
  return ['id' => $id];
});

cs_route('library.use', 'POST', function () {
  $u = cs_require_user();
  $it = cs_row("SELECT * FROM cs_library WHERE id = ? AND status = 'active'", [cs_int(cs_body()['id'] ?? null)]);
  if (!$it) cs_fail(404, 'Library item not found.');
  if ($it['workspace_id'] !== null) cs_ws_require($u, (int)$it['workspace_id']);
  cs_q('UPDATE cs_library SET uses = uses + 1 WHERE id = ?', [$it['id']]);
  return ['body' => (string)$it['body']];
});

cs_route('library.archive', 'POST', function () {
  $u = cs_require_user();
  $it = cs_row("SELECT * FROM cs_library WHERE id = ? AND status = 'active'", [cs_int(cs_body()['id'] ?? null)]);
  if (!$it) cs_fail(404, 'Library item not found.');
  if ($it['workspace_id'] === null) cs_require_owner(); else cs_ws_require($u, (int)$it['workspace_id'], 'manager');
  cs_q("UPDATE cs_library SET status = 'archived', updated_at = ? WHERE id = ?", [time(), $it['id']]);   // archived, never deleted
  cs_audit($u, $it['workspace_id'] === null ? null : (int)$it['workspace_id'], 'library.archive', 'library:' . $it['id'], ['title' => $it['title']]);
  return [];
});

/* ---------- Studio dashboard numbers (real counts only) ---------- */
cs_route('studio.summary', 'GET', function () {
  $u = cs_require_user();
  $ids = cs_ws_visible_ids($u);
  $in = $ids === null ? '' : ($ids ? ' WHERE workspace_id IN (' . implode(',', array_map('intval', $ids)) . ')' : ' WHERE 1 = 0');
  $and = $in === '' ? ' WHERE ' : $in . ' AND ';
  $n = function ($sql) { return (int)(cs_row($sql)['n'] ?? 0); };
  return ['campaigns_active' => $n("SELECT COUNT(*) n FROM cs_campaigns" . $and . "status = 'active'"),
    'campaigns_total' => $n('SELECT COUNT(*) n FROM cs_campaigns' . $in),
    'assets_total' => $n('SELECT COUNT(*) n FROM cs_assets' . $in),
    'assets_review' => $n("SELECT COUNT(*) n FROM cs_assets" . $and . "status = 'in_review'"),
    'assets_approved' => $n("SELECT COUNT(*) n FROM cs_assets" . $and . "status IN ('approved','published')"),
    'library' => $n("SELECT COUNT(*) n FROM cs_library WHERE status = 'active'" . ($ids === null ? '' : ' AND (workspace_id IS NULL' . ($ids ? ' OR workspace_id IN (' . implode(',', array_map('intval', $ids)) . ')' : '') . ')'))];
});
