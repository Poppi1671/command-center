<?php
/* AI Creative Studio — bootstrap: config, JSON responses, security headers, request helpers.
   Config is read from api/cs/.cs-config.php (server only, never committed) or from CS_CONFIG_FILE (tests). */
declare(strict_types=1);

if (!defined('CS_ROOT')) define('CS_ROOT', dirname(__DIR__));

final class CsHttpError extends Exception {
  public int $status;
  public function __construct(int $status, string $msg) { parent::__construct($msg); $this->status = $status; }
}

function cs_fail(int $status, string $msg): void { throw new CsHttpError($status, $msg); }

function cs_config(): array {
  static $cfg = null;
  if ($cfg !== null) return $cfg;
  $file = getenv('CS_CONFIG_FILE') ?: (CS_ROOT . '/.cs-config.php');
  $cfg = is_file($file) ? (array)(require $file) : [];
  $cfg += [
    'dsn' => '', 'db_user' => '', 'db_pass' => '',
    'files_dir' => dirname(CS_ROOT, 3) . '/tt_data/cs_files',
    'legacy' => 'svc_lib',          // 'svc_lib' = trust the desk owner key via api/svc_lib.php; 'key' = compare legacy_owner_key; 'off'
    'legacy_owner_key' => '',
    'session_hours' => 12,
    'cookie_secure' => true,
    'max_upload_mb' => 25,
    'lockout_attempts' => 5,
    'lockout_minutes' => 15,
  ];
  return $cfg;
}

function cs_headers(): void {
  header('Content-Type: application/json; charset=utf-8');
  header('Cache-Control: no-store');
  header('X-Content-Type-Options: nosniff');
  header('X-Frame-Options: DENY');
  header('Referrer-Policy: same-origin');
}

function cs_out($data, int $code = 200): void {
  http_response_code($code);
  echo json_encode($data, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
}

function cs_method(): string { return strtoupper((string)($_SERVER['REQUEST_METHOD'] ?? 'GET')); }

function cs_body(): array {
  static $b = null;
  if ($b !== null) return $b;
  $raw = (string)file_get_contents('php://input');
  if (strlen($raw) > 1_000_000) cs_fail(413, 'Request is too large.');
  $j = $raw === '' ? [] : json_decode($raw, true);
  if (!is_array($j)) $j = [];
  return $b = $j;
}

/* Input validation helpers. Everything from the browser is untrusted. */
function cs_str($v, int $max, bool $required = false, string $label = 'Field'): string {
  $s = is_scalar($v) ? trim((string)$v) : '';
  $s = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', $s) ?? '';
  if ($required && $s === '') cs_fail(400, $label . ' is required.');
  if (mb_strlen($s) > $max) cs_fail(400, $label . ' is too long (max ' . $max . ').');
  return $s;
}
function cs_int($v, string $label = 'id'): int {
  if (is_int($v)) return $v;
  if (is_string($v) && preg_match('/^\d{1,12}$/', $v)) return (int)$v;
  cs_fail(400, 'Bad ' . $label . '.');
  return 0;
}
function cs_enum($v, array $allowed, string $label): string {
  $s = is_string($v) ? $v : '';
  if (!in_array($s, $allowed, true)) cs_fail(400, 'Pick a valid ' . $label . '.');
  return $s;
}
function cs_color($v): string {
  $s = is_string($v) ? trim($v) : '';
  if ($s === '') return '';
  if (!preg_match('/^#[0-9a-fA-F]{6}$/', $s)) cs_fail(400, 'Colors must look like #D4AF37.');
  return strtoupper($s);
}
