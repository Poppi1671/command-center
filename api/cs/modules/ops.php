<?php
/* Phase 7 + Phase 10 (12/08/2026).
   - Assignments: a manager gives a creative piece to one person in that workspace with a due date and a note.
     "My work" lists what is on my plate across every workspace, overdue first.
   - Report across businesses: real entered results only (cs_results), per workspace and per channel, for the
     workspaces the person may see, with an optional date range. No estimates. */
declare(strict_types=1);

function cs_assignee_ok(array $ws, int $userId): bool {
  $usr = cs_row("SELECT id, is_owner, status FROM cs_users WHERE id = ?", [$userId]);
  if (!$usr || ($usr['status'] ?? 'active') !== 'active') return false;
  if ((int)$usr['is_owner'] === 1) return true;
  $m = cs_row('SELECT role FROM cs_memberships WHERE workspace_id = ? AND user_id = ?', [$ws['id'], $userId]);
  return $m && CS_ROLE_RANK[$m['role']] >= CS_ROLE_RANK['staff'];
}
function cs_assign_public(array $r): array {
  $today = date('Y-m-d');
  $done = in_array($r['a_status'] ?? '', ['approved', 'published'], true);
  return ['asset_id' => (int)$r['asset_id'], 'user_id' => (int)$r['user_id'], 'who' => (string)($r['display_name'] ?? ''), 'due_date' => $r['due_date'], 'note' => (string)$r['note'],
    'assigned_by' => $r['assigned_by'], 'at' => (int)$r['at'], 'done' => $done, 'overdue' => !$done && $r['due_date'] !== '' && $r['due_date'] < $today];
}

cs_route('work.members', 'GET', function () {
  $u = cs_require_user();
  $ws = cs_ws_require($u, cs_int($_GET['ws'] ?? null), 'manager');
  $rows = cs_all("SELECT u.id, u.display_name, m.role FROM cs_memberships m JOIN cs_users u ON u.id = m.user_id WHERE m.workspace_id = ? AND u.status = 'active' AND m.role IN ('staff','producer','manager') ORDER BY u.display_name", [$ws['id']]);
  $own = cs_all("SELECT id, display_name FROM cs_users WHERE is_owner = 1 AND status = 'active'");
  $out = array_map(function ($o) { return ['id' => (int)$o['id'], 'name' => $o['display_name'], 'role' => 'owner']; }, $own);
  foreach ($rows as $r) $out[] = ['id' => (int)$r['id'], 'name' => $r['display_name'], 'role' => $r['role']];
  return ['people' => $out];
});

cs_route('work.assign', 'POST', function () {
  $u = cs_require_user(); $b = cs_body();
  $a = cs_asset_load($u, $b['id'] ?? null, 'manager');
  $to = (isset($b['user_id']) && $b['user_id'] !== '' && $b['user_id'] !== null && $b['user_id'] !== 0) ? cs_int($b['user_id'], 'person') : null;
  cs_q('DELETE FROM cs_assignments WHERE asset_id = ?', [$a['id']]);   // one person per piece; the audit log keeps the history
  if ($to === null) { cs_audit($u, (int)$a['workspace_id'], 'work.unassign', 'asset:' . $a['id']); return ['assigned' => false]; }
  if (!cs_assignee_ok($a['_ws'], $to)) cs_fail(400, 'That person is not on this workspace with a role that can work on pieces.');
  $due = cs_date_in($b['due_date'] ?? '', 'Due date');
  $note = cs_str($b['note'] ?? '', 1000);
  cs_insert('INSERT INTO cs_assignments (asset_id, workspace_id, user_id, due_date, note, assigned_by, at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [$a['id'], $a['workspace_id'], $to, $due, $note, (string)($u['display_name'] ?? $u['username'] ?? 'owner'), time()]);
  cs_audit($u, (int)$a['workspace_id'], 'work.assign', 'asset:' . $a['id'], ['to' => $to, 'due' => $due]);
  return ['assigned' => true];
});

/* Assignments for the pieces of one campaign (anyone who can see the campaign). */
cs_route('work.list', 'GET', function () {
  $u = cs_require_user();
  $c = cs_campaign_load($u, $_GET['campaign'] ?? null);
  $rows = cs_all('SELECT s.*, us.display_name, a.status AS a_status FROM cs_assignments s JOIN cs_assets a ON a.id = s.asset_id LEFT JOIN cs_users us ON us.id = s.user_id WHERE a.campaign_id = ?', [$c['id']]);
  return ['assignments' => array_map('cs_assign_public', $rows)];
});

cs_route('work.mine', 'GET', function () {
  $u = cs_require_user();
  if (empty($u['id'])) return ['items' => [], 'note' => 'Sign in with your own account to see work given to you.'];
  $rows = cs_all('SELECT s.*, us.display_name, a.status AS a_status, a.title, a.kind, a.campaign_id, a.version, w.name AS ws_name, c.name AS camp_name FROM cs_assignments s JOIN cs_assets a ON a.id = s.asset_id JOIN cs_workspaces w ON w.id = s.workspace_id LEFT JOIN cs_campaigns c ON c.id = a.campaign_id LEFT JOIN cs_users us ON us.id = s.user_id WHERE s.user_id = ?', [$u['id']]);
  $out = [];
  foreach ($rows as $r) {
    if (cs_ws_role($u, (int)$r['workspace_id']) === null) continue;   // removed from the workspace since
    $out[] = cs_assign_public($r) + ['title' => $r['title'], 'kind' => $r['kind'], 'status' => $r['a_status'], 'version' => (int)$r['version'], 'campaign_id' => $r['campaign_id'] === null ? null : (int)$r['campaign_id'],
      'ws_name' => $r['ws_name'], 'camp_name' => (string)$r['camp_name']];
  }
  usort($out, function ($x, $y) { return [$x['done'], !$x['overdue'], $x['due_date'] === '' ? '9999' : $x['due_date']] <=> [$y['done'], !$y['overdue'], $y['due_date'] === '' ? '9999' : $y['due_date']]; });
  return ['items' => $out];
});

cs_route('report.all', 'GET', function () {
  $u = cs_require_user();
  $from = cs_date_in($_GET['from'] ?? '', 'From date'); $to = cs_date_in($_GET['to'] ?? '', 'To date');
  if ($from !== '' && $to !== '' && $to < $from) cs_fail(400, 'The end date is before the start date.');
  $ids = cs_ws_visible_ids($u);
  $where = []; $args = [];
  if ($ids !== null) { if (!$ids) return ['workspaces' => [], 'channels' => [], 'totals' => cs_report_totals(['s' => 0, 'i' => 0, 'c' => 0, 'o' => 0, 'r' => 0, 'n' => 0])]; $where[] = 'r.workspace_id IN (' . implode(',', array_fill(0, count($ids), '?')) . ')'; $args = $ids; }
  if ($from !== '') { $where[] = 'r.day >= ?'; $args[] = $from; }
  if ($to !== '') { $where[] = 'r.day <= ?'; $args[] = $to; }
  $w = $where ? ' WHERE ' . implode(' AND ', $where) : '';
  $sum = 'COALESCE(SUM(r.spend_cents),0) s, COALESCE(SUM(r.impressions),0) i, COALESCE(SUM(r.clicks),0) c, COALESCE(SUM(r.orders),0) o, COALESCE(SUM(r.revenue_cents),0) r, COUNT(*) n';
  $byWs = cs_all('SELECT r.workspace_id, w.name, ' . $sum . ', COUNT(DISTINCT r.campaign_id) camps FROM cs_results r JOIN cs_workspaces w ON w.id = r.workspace_id' . $w . ' GROUP BY r.workspace_id, w.name ORDER BY r DESC', $args);
  $byCh = cs_all("SELECT CASE WHEN r.channel = '' THEN '(no channel)' ELSE r.channel END ch, " . $sum . ' FROM cs_results r' . $w . " GROUP BY CASE WHEN r.channel = '' THEN '(no channel)' ELSE r.channel END ORDER BY r DESC", $args);
  $all = cs_row('SELECT ' . $sum . ' FROM cs_results r' . $w, $args);
  return ['workspaces' => array_map(function ($x) { return ['id' => (int)$x['workspace_id'], 'name' => $x['name'], 'campaigns' => (int)$x['camps']] + cs_report_totals($x); }, $byWs),
    'channels' => array_map(function ($x) { return ['channel' => $x['ch']] + cs_report_totals($x); }, $byCh),
    'totals' => cs_report_totals($all), 'from' => $from, 'to' => $to];
});
function cs_report_totals(array $t): array {
  $s = (int)$t['s']; $r = (int)$t['r']; $c = (int)$t['c']; $i = (int)$t['i']; $o = (int)$t['o'];
  return ['entries' => (int)$t['n'], 'spend_cents' => $s, 'revenue_cents' => $r, 'impressions' => $i, 'clicks' => $c, 'orders' => $o,
    'roas' => $s > 0 ? round($r / $s, 2) : null, 'cpa_cents' => $o > 0 ? (int)round($s / $o) : null, 'ctr_pct' => $i > 0 ? round($c * 100 / $i, 2) : null];
}
