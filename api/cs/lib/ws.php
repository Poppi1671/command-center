<?php
/* AI Creative Studio — workspace guard and audit log.
   Rule: every read or write of workspace data calls cs_ws_require() first. The owner sees every workspace.
   Everyone else sees only workspaces where they hold a membership, and only up to their role. */
declare(strict_types=1);

const CS_ROLES = ['viewer' => 1, 'staff' => 2, 'producer' => 3, 'manager' => 4];
const CS_WS_TYPES = ['business', 'income_stream', 'store', 'nonprofit', 'web_project', 'agency_client', 'experimental'];

function cs_ws_role(array $u, int $wsId): ?string {
  if ((int)$u['is_owner'] === 1) return 'owner';
  if (empty($u['id'])) return null;
  $m = cs_row('SELECT role FROM cs_memberships WHERE workspace_id = ? AND user_id = ?', [$wsId, $u['id']]);
  return $m ? (string)$m['role'] : null;
}

/* Returns the workspace row with 'my_role'. Missing and forbidden both answer 404, so IDs of other clients do not leak. */
function cs_ws_require(array $u, int $wsId, string $min = 'viewer'): array {
  $ws = cs_row('SELECT * FROM cs_workspaces WHERE id = ?', [$wsId]);
  $role = $ws ? cs_ws_role($u, $wsId) : null;
  if (!$ws || $role === null) cs_fail(404, 'Workspace not found.');
  if ($role !== 'owner' && CS_ROLES[$role] < CS_ROLES[$min]) cs_fail(403, 'Your role in this workspace cannot do that.');
  $ws['my_role'] = $role;
  return $ws;
}

/* Workspace ids the user may see. */
function cs_ws_visible_ids(array $u): ?array {
  if ((int)$u['is_owner'] === 1) return null; // null = all
  if (empty($u['id'])) return [];
  return array_map('intval', array_column(cs_all('SELECT workspace_id FROM cs_memberships WHERE user_id = ?', [$u['id']]), 'workspace_id'));
}

function cs_audit(?array $u, ?int $wsId, string $action, string $target = '', $detail = null): void {
  $actor = $u ? (string)($u['username'] ?? 'unknown') . (isset($u['via']) && $u['via'] === 'desk_key' ? ' (desk key)' : '') : 'anonymous';
  $d = $detail === null ? null : json_encode($detail, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
  if ($d !== null && strlen($d) > 4000) $d = substr($d, 0, 4000);
  cs_q('INSERT INTO cs_audit_log (at, user_id, actor, workspace_id, action, target, detail, ip) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [time(), $u['id'] ?? null, $actor, $wsId, $action, $target, $d, cs_ip()]);
}

function cs_slug(string $name): string {
  $s = strtolower(trim(preg_replace('/[^a-zA-Z0-9]+/', '-', $name) ?? '', '-'));
  $s = $s === '' ? 'workspace' : substr($s, 0, 60);
  $base = $s; $i = 2;
  while (cs_row('SELECT id FROM cs_workspaces WHERE slug = ?', [$s])) $s = $base . '-' . $i++;
  return $s;
}
