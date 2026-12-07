<?php
/* Sign-in, first-time owner setup, self password change, people management (owner only). */
declare(strict_types=1);

cs_route('setup.status', 'GET', function () {
  $n = (int)cs_row('SELECT COUNT(*) AS n FROM cs_users')['n'];
  return ['needs_setup' => $n === 0, 'desk_key_ok' => cs_legacy_owner()];
});

/* First run only: the holder of the desk owner key creates the owner account. Seeds editable starter data. */
cs_route('setup.owner', 'POST', function () {
  if (($_SERVER['HTTP_X_CS_REQ'] ?? '') !== '1') cs_fail(403, 'Request blocked.');
  if ((int)cs_row('SELECT COUNT(*) AS n FROM cs_users')['n'] > 0) cs_fail(409, 'Setup is already done. Sign in instead.');
  if (!cs_legacy_owner()) cs_fail(401, 'Open this from the Command Center with your desk password first.');
  $b = cs_body();
  $username = strtolower(cs_str($b['username'] ?? '', 40, true, 'Username'));
  if (!preg_match('/^[a-z0-9._-]{3,40}$/', $username)) cs_fail(400, 'Username: 3–40 letters, numbers, dot, dash or underscore.');
  $pass = (string)($b['password'] ?? ''); cs_password_ok($pass);
  $name = cs_str($b['display_name'] ?? 'Owner', 80, true, 'Name');
  $now = time();
  $pdo = cs_db(); $pdo->beginTransaction();
  try {
    $id = cs_insert('INSERT INTO cs_users (username, display_name, pass_hash, is_owner, status, created_at) VALUES (?, ?, ?, 1, ?, ?)', [$username, $name, cs_hash_password($pass), 'active', $now]);
    if (!empty($b['seed'])) cs_seed_starter($id);
    $pdo->commit();
  } catch (Throwable $e) { $pdo->rollBack(); throw $e; }
  $u = cs_row('SELECT * FROM cs_users WHERE id = ?', [$id]);
  cs_audit($u, null, 'setup.owner', 'user:' . $id);
  cs_start_session($u);
  return ['user' => cs_public_user($u)];
});

/* Starter rows come from the owner's own business list. All of them are ordinary editable records. */
function cs_seed_starter(int $ownerId): void {
  $now = time();
  for ($i = 1; $i <= 7; $i++) {
    cs_insert('INSERT INTO cs_income_streams (name, description, color, sort, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      ['Income Stream ' . $i, 'Rename this stream and describe how it earns.', '', $i, 'active', $now, $now]);
  }
  $ws = [
    ['The Blueprint Academy', 'business'], ['Grahams Global Fundraising Group (GGFG)', 'business'],
    ['Grahams Rainbows Blessing Hands (GRBH)', 'nonprofit'], ['Graham & Hall AI Implementation Partners', 'business'],
    ["3G's Built By Faith", 'store'], ['Urban Canvas Co.', 'store'], ['DigiVault Creatives', 'store'],
    ['Say What You Want Custom Tees', 'store'], ['Gods of Drip', 'store'], ['Tees R 4 Us', 'store'],
    ["3G's Web Solutions", 'web_project'], ['Transportation Businesses', 'business'],
  ];
  foreach ($ws as [$n, $t]) {
    cs_insert('INSERT INTO cs_workspaces (name, slug, type, status, description, brand_json, created_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [$n, cs_slug($n), $t, 'active', '', '{}', $ownerId, $now, $now]);
  }
}

cs_route('auth.login', 'POST', function () {
  if (($_SERVER['HTTP_X_CS_REQ'] ?? '') !== '1') cs_fail(403, 'Request blocked.');
  $b = cs_body();
  $u = cs_login(cs_str($b['username'] ?? '', 40, true, 'Username'), (string)($b['password'] ?? ''));
  return ['user' => cs_public_user($u)];
});

cs_route('auth.logout', 'POST', function () {
  $u = cs_current_user();
  cs_end_session();
  if ($u) cs_audit($u, null, 'auth.logout', 'user:' . ($u['id'] ?? ''));
  return [];
});

cs_route('auth.me', 'GET', function () {
  $u = cs_current_user();
  if (!$u) cs_fail(401, 'Please sign in.');
  return ['user' => cs_public_user($u)];
});

cs_route('auth.password', 'POST', function () {
  $u = cs_require_user();
  if (empty($u['id'])) cs_fail(400, 'Create your owner account first.');
  $b = cs_body();
  $row = cs_row('SELECT pass_hash FROM cs_users WHERE id = ?', [$u['id']]);
  if (!password_verify((string)($b['current'] ?? ''), (string)$row['pass_hash'])) cs_fail(403, 'Current password is wrong.');
  $new = (string)($b['new'] ?? ''); cs_password_ok($new);
  cs_q('UPDATE cs_users SET pass_hash = ? WHERE id = ?', [cs_hash_password($new), $u['id']]);
  cs_q('DELETE FROM cs_sessions WHERE user_id = ?', [$u['id']]);
  cs_audit($u, null, 'auth.password', 'user:' . $u['id']);
  cs_start_session($u);
  return [];
});

/* ---- People (owner only). No public sign-up and no client logins: the owner creates every account. ---- */
cs_route('users.list', 'GET', function () {
  cs_require_owner();
  $rows = cs_all('SELECT id, username, display_name, is_owner, status, last_login, created_at FROM cs_users ORDER BY is_owner DESC, display_name');
  foreach ($rows as &$r) { $r['id'] = (int)$r['id']; $r['is_owner'] = (int)$r['is_owner'] === 1; $r['memberships'] = cs_all('SELECT m.workspace_id, m.role, w.name FROM cs_memberships m JOIN cs_workspaces w ON w.id = m.workspace_id WHERE m.user_id = ? ORDER BY w.name', [$r['id']]); }
  return ['users' => $rows, 'roles' => array_keys(CS_ROLES)];
});

cs_route('users.create', 'POST', function () {
  $o = cs_require_owner();
  $b = cs_body();
  $username = strtolower(cs_str($b['username'] ?? '', 40, true, 'Username'));
  if (!preg_match('/^[a-z0-9._-]{3,40}$/', $username)) cs_fail(400, 'Username: 3–40 letters, numbers, dot, dash or underscore.');
  if (cs_row('SELECT id FROM cs_users WHERE username = ?', [$username])) cs_fail(409, 'That username is taken.');
  $pass = (string)($b['password'] ?? ''); cs_password_ok($pass);
  $id = cs_insert('INSERT INTO cs_users (username, display_name, pass_hash, is_owner, status, created_at) VALUES (?, ?, ?, 0, ?, ?)',
    [$username, cs_str($b['display_name'] ?? $username, 80, true, 'Name'), cs_hash_password($pass), 'active', time()]);
  cs_audit($o, null, 'users.create', 'user:' . $id, ['username' => $username]);
  return ['id' => $id];
});

cs_route('users.update', 'POST', function () {
  $o = cs_require_owner();
  $b = cs_body();
  $id = cs_int($b['id'] ?? null);
  $t = cs_row('SELECT * FROM cs_users WHERE id = ?', [$id]);
  if (!$t) cs_fail(404, 'Person not found.');
  if ((int)$t['is_owner'] === 1 && isset($b['status']) && $b['status'] !== 'active') cs_fail(400, 'The owner account cannot be switched off.');
  $name = isset($b['display_name']) ? cs_str($b['display_name'], 80, true, 'Name') : $t['display_name'];
  $status = isset($b['status']) ? cs_enum($b['status'], ['active', 'off'], 'status') : $t['status'];
  cs_q('UPDATE cs_users SET display_name = ?, status = ? WHERE id = ?', [$name, $status, $id]);
  if ($status === 'off') cs_q('DELETE FROM cs_sessions WHERE user_id = ?', [$id]);
  if (!empty($b['password'])) { cs_password_ok((string)$b['password']); cs_q('UPDATE cs_users SET pass_hash = ?, failed_count = 0, locked_until = 0 WHERE id = ?', [cs_hash_password((string)$b['password']), $id]); cs_q('DELETE FROM cs_sessions WHERE user_id = ?', [$id]); }
  cs_audit($o, null, 'users.update', 'user:' . $id, ['status' => $status, 'password_reset' => !empty($b['password'])]);
  return [];
});
