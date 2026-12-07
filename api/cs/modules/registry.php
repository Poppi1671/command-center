<?php
/* Business Ecosystem Registry: income streams, workspaces (with brand kit), memberships, audit, private files. */
declare(strict_types=1);

/* ---------- Income streams (configurable rows, owner edits) ---------- */
cs_route('streams.list', 'GET', function () {
  cs_require_user();
  $rows = cs_all('SELECT id, name, description, color, sort, status FROM cs_income_streams ORDER BY sort, id');
  foreach ($rows as &$r) { $r['id'] = (int)$r['id']; $r['sort'] = (int)$r['sort']; }
  return ['streams' => $rows];
});

cs_route('streams.save', 'POST', function () {
  $o = cs_require_owner();
  $b = cs_body(); $now = time();
  $name = cs_str($b['name'] ?? '', 80, true, 'Name');
  $desc = cs_str($b['description'] ?? '', 1000);
  $color = cs_color($b['color'] ?? '');
  $sort = isset($b['sort']) ? cs_int($b['sort'], 'order') : 0;
  $status = isset($b['status']) ? cs_enum($b['status'], ['active', 'archived'], 'status') : 'active';
  if (!empty($b['id'])) {
    $id = cs_int($b['id']);
    if (!cs_row('SELECT id FROM cs_income_streams WHERE id = ?', [$id])) cs_fail(404, 'Income stream not found.');
    cs_q('UPDATE cs_income_streams SET name = ?, description = ?, color = ?, sort = ?, status = ?, updated_at = ? WHERE id = ?', [$name, $desc, $color, $sort, $status, $now, $id]);
    cs_audit($o, null, 'streams.update', 'stream:' . $id, ['name' => $name, 'status' => $status]);
  } else {
    $id = cs_insert('INSERT INTO cs_income_streams (name, description, color, sort, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)', [$name, $desc, $color, $sort, $status, $now, $now]);
    cs_audit($o, null, 'streams.create', 'stream:' . $id, ['name' => $name]);
  }
  return ['id' => $id];
});

/* ---------- Workspaces ---------- */
function cs_ws_public(array $w): array {
  $brand = json_decode((string)($w['brand_json'] ?? '{}'), true);
  return ['id' => (int)$w['id'], 'name' => $w['name'], 'slug' => $w['slug'], 'type' => $w['type'], 'status' => $w['status'],
    'income_stream_id' => $w['income_stream_id'] === null ? null : (int)$w['income_stream_id'], 'description' => (string)$w['description'],
    'brand' => is_array($brand) ? $brand : new stdClass(), 'my_role' => $w['my_role'] ?? null, 'updated_at' => (int)$w['updated_at']];
}

cs_route('ws.list', 'GET', function () {
  $u = cs_require_user();
  $ids = cs_ws_visible_ids($u);
  if ($ids === null) $rows = cs_all('SELECT * FROM cs_workspaces ORDER BY status, type, name');
  elseif (!$ids) $rows = [];
  else $rows = cs_all('SELECT * FROM cs_workspaces WHERE id IN (' . implode(',', array_fill(0, count($ids), '?')) . ') ORDER BY status, type, name', $ids);
  $out = [];
  foreach ($rows as $w) { $w['my_role'] = cs_ws_role($u, (int)$w['id']); $out[] = cs_ws_public($w); }
  return ['workspaces' => $out, 'types' => CS_WS_TYPES];
});

cs_route('ws.get', 'GET', function () {
  $u = cs_require_user();
  return ['workspace' => cs_ws_public(cs_ws_require($u, cs_int($_GET['id'] ?? null)))];
});

function cs_brand_in($b): string {
  if (!is_array($b)) return '{}';
  $out = [
    'primary' => cs_color($b['primary'] ?? ''), 'secondary' => cs_color($b['secondary'] ?? ''),
    'accent' => cs_color($b['accent'] ?? ''), 'buy' => cs_color($b['buy'] ?? ''),
    'heading_font' => cs_str($b['heading_font'] ?? '', 60), 'body_font' => cs_str($b['body_font'] ?? '', 60),
    'voice' => cs_str($b['voice'] ?? '', 2000), 'audience' => cs_str($b['audience'] ?? '', 2000),
    'taglines' => cs_str($b['taglines'] ?? '', 2000), 'notes' => cs_str($b['notes'] ?? '', 4000),
  ];
  return (string)json_encode($out, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
}

function cs_stream_or_null($v): ?int {
  if ($v === null || $v === '' || $v === 0 || $v === '0') return null;
  $id = cs_int($v, 'income stream');
  if (!cs_row('SELECT id FROM cs_income_streams WHERE id = ?', [$id])) cs_fail(400, 'That income stream does not exist.');
  return $id;
}

cs_route('ws.create', 'POST', function () {
  $o = cs_require_owner();
  $b = cs_body(); $now = time();
  $name = cs_str($b['name'] ?? '', 120, true, 'Name');
  $type = cs_enum($b['type'] ?? '', CS_WS_TYPES, 'type');
  $id = cs_insert('INSERT INTO cs_workspaces (name, slug, type, status, income_stream_id, description, brand_json, created_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [$name, cs_slug($name), $type, 'active', cs_stream_or_null($b['income_stream_id'] ?? null), cs_str($b['description'] ?? '', 4000), cs_brand_in($b['brand'] ?? []), $o['id'] ?? null, $now, $now]);
  cs_audit($o, $id, 'ws.create', 'ws:' . $id, ['name' => $name, 'type' => $type]);
  return ['id' => $id];
});

cs_route('ws.update', 'POST', function () {
  $u = cs_require_user();
  $b = cs_body();
  $ws = cs_ws_require($u, cs_int($b['id'] ?? null), 'manager');
  $isOwner = $ws['my_role'] === 'owner';
  $name = isset($b['name']) ? cs_str($b['name'], 120, true, 'Name') : $ws['name'];
  $type = ($isOwner && isset($b['type'])) ? cs_enum($b['type'], CS_WS_TYPES, 'type') : $ws['type'];
  $status = ($isOwner && isset($b['status'])) ? cs_enum($b['status'], ['active', 'archived'], 'status') : $ws['status'];
  $stream = ($isOwner && array_key_exists('income_stream_id', $b)) ? cs_stream_or_null($b['income_stream_id']) : ($ws['income_stream_id'] === null ? null : (int)$ws['income_stream_id']);
  $desc = isset($b['description']) ? cs_str($b['description'], 4000) : (string)$ws['description'];
  $brand = isset($b['brand']) ? cs_brand_in($b['brand']) : (string)$ws['brand_json'];
  cs_q('UPDATE cs_workspaces SET name = ?, type = ?, status = ?, income_stream_id = ?, description = ?, brand_json = ?, updated_at = ? WHERE id = ?',
    [$name, $type, $status, $stream, $desc, $brand, time(), $ws['id']]);
  cs_audit($u, (int)$ws['id'], 'ws.update', 'ws:' . $ws['id'], ['fields' => array_values(array_intersect(array_keys($b), ['name', 'type', 'status', 'income_stream_id', 'description', 'brand']))]);
  return [];
});

/* ---------- Memberships (owner grants access per workspace) ---------- */
cs_route('members.list', 'GET', function () {
  $u = cs_require_user();
  $ws = cs_ws_require($u, cs_int($_GET['ws'] ?? null), 'manager');
  $rows = cs_all('SELECT m.user_id, m.role, u.username, u.display_name, u.status FROM cs_memberships m JOIN cs_users u ON u.id = m.user_id WHERE m.workspace_id = ? ORDER BY u.display_name', [$ws['id']]);
  return ['members' => $rows];
});

cs_route('members.set', 'POST', function () {
  $o = cs_require_owner();
  $b = cs_body();
  $ws = cs_ws_require($o, cs_int($b['ws'] ?? null));
  $uid = cs_int($b['user_id'] ?? null);
  $t = cs_row('SELECT id, is_owner FROM cs_users WHERE id = ?', [$uid]);
  if (!$t) cs_fail(404, 'Person not found.');
  if ((int)$t['is_owner'] === 1) cs_fail(400, 'The owner already has every workspace.');
  $role = cs_enum($b['role'] ?? '', array_keys(CS_ROLES), 'role');
  if (cs_row('SELECT id FROM cs_memberships WHERE workspace_id = ? AND user_id = ?', [$ws['id'], $uid])) cs_q('UPDATE cs_memberships SET role = ? WHERE workspace_id = ? AND user_id = ?', [$role, $ws['id'], $uid]);
  else cs_insert('INSERT INTO cs_memberships (workspace_id, user_id, role, created_at) VALUES (?, ?, ?, ?)', [$ws['id'], $uid, $role, time()]);
  cs_audit($o, (int)$ws['id'], 'members.set', 'user:' . $uid, ['role' => $role]);
  return [];
});

cs_route('members.remove', 'POST', function () {
  $o = cs_require_owner();
  $b = cs_body();
  $ws = cs_ws_require($o, cs_int($b['ws'] ?? null));
  $uid = cs_int($b['user_id'] ?? null);
  cs_q('DELETE FROM cs_memberships WHERE workspace_id = ? AND user_id = ?', [$ws['id'], $uid]);
  cs_audit($o, (int)$ws['id'], 'members.remove', 'user:' . $uid);
  return [];
});

/* ---------- Audit log ---------- */
cs_route('audit.list', 'GET', function () {
  $u = cs_require_user();
  $limit = min(200, max(1, (int)($_GET['limit'] ?? 50)));
  if (isset($_GET['ws']) && $_GET['ws'] !== '') {
    $ws = cs_ws_require($u, cs_int($_GET['ws']), 'manager');
    $rows = cs_all('SELECT id, at, actor, workspace_id, action, target, detail FROM cs_audit_log WHERE workspace_id = ? ORDER BY id DESC LIMIT ' . $limit, [$ws['id']]);
  } else {
    if ((int)$u['is_owner'] !== 1) cs_fail(403, 'Only the owner can see the full audit log.');
    $rows = cs_all('SELECT id, at, actor, workspace_id, action, target, detail FROM cs_audit_log ORDER BY id DESC LIMIT ' . $limit);
  }
  return ['entries' => $rows];
});

/* ---------- Private files (stored outside the web root, served only after a workspace check) ---------- */
const CS_FILE_TYPES = ['image/png' => 'png', 'image/jpeg' => 'jpg', 'image/webp' => 'webp', 'image/gif' => 'gif', 'application/pdf' => 'pdf',
  'video/mp4' => 'mp4', 'video/webm' => 'webm', 'audio/mpeg' => 'mp3', 'audio/wav' => 'wav', 'audio/x-wav' => 'wav', 'text/plain' => 'txt', 'text/markdown' => 'md'];

function cs_files_dir(int $wsId): string {
  $d = rtrim((string)cs_config()['files_dir'], '/') . '/ws' . $wsId;
  if (!is_dir($d) && !@mkdir($d, 0750, true)) cs_fail(500, 'File storage is not writable.');
  $root = dirname($d);
  if (!is_file($root . '/.htaccess')) @file_put_contents($root . '/.htaccess', "Require all denied\nDeny from all\n");
  return $d;
}

cs_route('files.list', 'GET', function () {
  $u = cs_require_user();
  $ws = cs_ws_require($u, cs_int($_GET['ws'] ?? null));
  return ['files' => cs_all('SELECT id, name, mime, size, sha256, created_at FROM cs_files WHERE workspace_id = ? AND deleted_at IS NULL ORDER BY id DESC', [$ws['id']])];
});

cs_route('files.upload', 'POST', function () {
  $u = cs_require_user();
  $ws = cs_ws_require($u, cs_int($_POST['ws'] ?? null), 'staff');
  $f = $_FILES['file'] ?? null;
  if (!is_array($f) || ($f['error'] ?? 1) !== UPLOAD_ERR_OK || !is_uploaded_file((string)$f['tmp_name'])) cs_fail(400, 'No file arrived. Try again.');
  $max = (int)cs_config()['max_upload_mb'] * 1048576;
  if ((int)$f['size'] > $max) cs_fail(413, 'File is larger than ' . cs_config()['max_upload_mb'] . ' MB.');
  $mime = (string)(new finfo(FILEINFO_MIME_TYPE))->file((string)$f['tmp_name']);
  if (!isset(CS_FILE_TYPES[$mime])) cs_fail(415, 'That file type is not allowed here.');
  $name = cs_str(basename((string)$f['name']), 180, true, 'File name');
  $stored = bin2hex(random_bytes(16)) . '.' . CS_FILE_TYPES[$mime];
  $dest = cs_files_dir((int)$ws['id']) . '/' . $stored;
  if (!move_uploaded_file((string)$f['tmp_name'], $dest)) cs_fail(500, 'Could not save the file.');
  @chmod($dest, 0640);
  $id = cs_insert('INSERT INTO cs_files (workspace_id, name, mime, size, sha256, stored_name, uploaded_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [$ws['id'], $name, $mime, (int)filesize($dest), hash_file('sha256', $dest), $stored, $u['id'] ?? null, time()]);
  cs_audit($u, (int)$ws['id'], 'files.upload', 'file:' . $id, ['name' => $name, 'mime' => $mime]);
  return ['id' => $id];
});

cs_route('files.download', 'GET', function () {
  $u = cs_require_user();
  $f = cs_row('SELECT * FROM cs_files WHERE id = ? AND deleted_at IS NULL', [cs_int($_GET['id'] ?? null)]);
  if (!$f) cs_fail(404, 'File not found.');
  cs_ws_require($u, (int)$f['workspace_id']);   // 404 if not allowed
  $path = rtrim((string)cs_config()['files_dir'], '/') . '/ws' . (int)$f['workspace_id'] . '/' . basename((string)$f['stored_name']);
  if (!is_file($path)) cs_fail(404, 'File is missing from storage.');
  header('Content-Type: ' . $f['mime']);
  header('Content-Length: ' . filesize($path));
  header('Content-Disposition: attachment; filename="' . str_replace(['"', "\r", "\n"], '', (string)$f['name']) . '"');
  header("Content-Security-Policy: default-src 'none'; sandbox");
  readfile($path);
  return null;
});

cs_route('files.delete', 'POST', function () {
  $u = cs_require_user();
  $f = cs_row('SELECT * FROM cs_files WHERE id = ? AND deleted_at IS NULL', [cs_int(cs_body()['id'] ?? null)]);
  if (!$f) cs_fail(404, 'File not found.');
  cs_ws_require($u, (int)$f['workspace_id'], 'manager');
  cs_q('UPDATE cs_files SET deleted_at = ? WHERE id = ?', [time(), $f['id']]);   // soft delete: the stored file is kept
  cs_audit($u, (int)$f['workspace_id'], 'files.delete', 'file:' . $f['id'], ['name' => $f['name']]);
  return [];
});
