<?php
/* AI Creative Studio — sign-in.
   - People sign in with username + password. Session token lives in an HttpOnly, Secure, SameSite=Strict cookie;
     only its SHA-256 hash is stored.
   - The existing desk owner key (X-TT-Key) is also accepted as the owner, so the desk keeps working during the move.
   - Lockout: N wrong passwords lock the account for M minutes; 20 failed tries per IP per 15 minutes are throttled.
   - Writes (POST) require the X-CS-Req header, which a cross-site form cannot send. */
declare(strict_types=1);

const CS_COOKIE = 'cs_sess';

function cs_ip(): string { return substr((string)($_SERVER['REMOTE_ADDR'] ?? ''), 0, 64); }

function cs_legacy_owner(): bool {
  $c = cs_config();
  $k = $_SERVER['HTTP_X_TT_KEY'] ?? '';
  if (!is_string($k) || strlen($k) < 16 || strpos($k, 'tm_') === 0) return false;
  if ($c['legacy'] === 'key') return $c['legacy_owner_key'] !== '' && strlen($c['legacy_owner_key']) >= 16 && hash_equals($c['legacy_owner_key'], $k);
  if ($c['legacy'] === 'svc_lib') {
    $lib = dirname(CS_ROOT) . '/svc_lib.php';
    if (!is_file($lib)) return false;
    require_once $lib;
    return function_exists('tt_is_owner') && tt_is_owner();
  }
  return false;
}

/* Returns the signed-in user row (with 'via' = session|desk_key) or null. */
function cs_current_user(): ?array {
  static $done = false, $user = null;
  if ($done) return $user;
  $done = true;
  $tok = $_COOKIE[CS_COOKIE] ?? '';
  if (is_string($tok) && preg_match('/^[a-f0-9]{64}$/', $tok)) {
    $row = cs_row('SELECT u.*, s.expires_at FROM cs_sessions s JOIN cs_users u ON u.id = s.user_id WHERE s.token_hash = ?', [hash('sha256', $tok)]);
    if ($row && (int)$row['expires_at'] > time() && $row['status'] === 'active') { $row['via'] = 'session'; return $user = $row; }
  }
  if (cs_legacy_owner()) {
    $row = cs_row('SELECT * FROM cs_users WHERE is_owner = 1 AND status = ? ORDER BY id LIMIT 1', ['active']);
    $user = $row ? $row + ['via' => 'desk_key'] : ['id' => null, 'username' => 'owner', 'display_name' => 'Owner (desk key)', 'is_owner' => 1, 'status' => 'active', 'via' => 'desk_key'];
    return $user;
  }
  return null;
}

function cs_require_user(): array {
  $u = cs_current_user();
  if (!$u) cs_fail(401, 'Please sign in.');
  if (cs_method() !== 'GET' && ($_SERVER['HTTP_X_CS_REQ'] ?? '') !== '1') cs_fail(403, 'Request blocked (missing X-CS-Req header).');
  return $u;
}
function cs_require_owner(): array {
  $u = cs_require_user();
  if ((int)$u['is_owner'] !== 1) cs_fail(403, 'Only the owner can do this.');
  return $u;
}

function cs_password_ok(string $p): void {
  if (strlen($p) < 12) cs_fail(400, 'Passwords need at least 12 characters.');
  if (strlen($p) > 200) cs_fail(400, 'Password is too long.');
}
function cs_hash_password(string $p): string { return password_hash($p, PASSWORD_DEFAULT); }

function cs_start_session(array $u): void {
  $tok = bin2hex(random_bytes(32));
  $exp = time() + 3600 * (int)cs_config()['session_hours'];
  cs_q('INSERT INTO cs_sessions (token_hash, user_id, created_at, expires_at, ip) VALUES (?, ?, ?, ?, ?)', [hash('sha256', $tok), $u['id'], time(), $exp, cs_ip()]);
  cs_q('DELETE FROM cs_sessions WHERE expires_at < ?', [time()]);
  setcookie(CS_COOKIE, $tok, ['expires' => $exp, 'path' => '/', 'secure' => (bool)cs_config()['cookie_secure'], 'httponly' => true, 'samesite' => 'Strict']);
}

function cs_end_session(): void {
  $tok = $_COOKIE[CS_COOKIE] ?? '';
  if (is_string($tok) && $tok !== '') cs_q('DELETE FROM cs_sessions WHERE token_hash = ?', [hash('sha256', $tok)]);
  setcookie(CS_COOKIE, '', ['expires' => time() - 3600, 'path' => '/', 'secure' => (bool)cs_config()['cookie_secure'], 'httponly' => true, 'samesite' => 'Strict']);
}

function cs_login(string $username, string $password): array {
  $c = cs_config();
  $ip = cs_ip();
  $window = time() - 900;
  $n = (int)cs_row('SELECT COUNT(*) AS n FROM cs_login_attempts WHERE ip = ? AND at > ?', [$ip, $window])['n'];
  if ($n >= 20) cs_fail(429, 'Too many tries from this device. Wait 15 minutes.');
  $u = cs_row('SELECT * FROM cs_users WHERE username = ?', [strtolower($username)]);
  $now = time();
  if ($u && (int)$u['locked_until'] > $now) cs_fail(423, 'This account is locked for a few minutes after wrong passwords. Try again later.');
  $ok = $u && $u['status'] === 'active' && password_verify($password, (string)$u['pass_hash']);
  if (!$ok) {
    cs_q('INSERT INTO cs_login_attempts (ip, at) VALUES (?, ?)', [$ip, $now]);
    cs_q('DELETE FROM cs_login_attempts WHERE at < ?', [$now - 86400]);
    if ($u) {
      $fails = (int)$u['failed_count'] + 1;
      $lock = $fails >= (int)$c['lockout_attempts'] ? $now + 60 * (int)$c['lockout_minutes'] : 0;
      cs_q('UPDATE cs_users SET failed_count = ?, locked_until = ? WHERE id = ?', [$lock ? 0 : $fails, $lock, $u['id']]);
      cs_audit(['id' => $u['id'], 'username' => $u['username']], null, $lock ? 'auth.locked' : 'auth.fail', 'user:' . $u['id']);
    }
    cs_fail(401, 'Wrong username or password.');
  }
  if (password_needs_rehash((string)$u['pass_hash'], PASSWORD_DEFAULT)) cs_q('UPDATE cs_users SET pass_hash = ? WHERE id = ?', [cs_hash_password($password), $u['id']]);
  cs_q('UPDATE cs_users SET failed_count = 0, locked_until = 0, last_login = ? WHERE id = ?', [$now, $u['id']]);
  cs_start_session($u);
  cs_audit($u, null, 'auth.login', 'user:' . $u['id']);
  return $u;
}

function cs_public_user(array $u): array {
  return ['id' => isset($u['id']) ? (int)$u['id'] : null, 'username' => (string)$u['username'], 'display_name' => (string)$u['display_name'],
    'is_owner' => (int)$u['is_owner'] === 1, 'status' => (string)$u['status'], 'via' => $u['via'] ?? null];
}
