<?php
/* AI Creative Studio — database: PDO for MySQL (server) and SQLite (tests), plus a migration runner. */
declare(strict_types=1);

function cs_db(): PDO {
  static $pdo = null;
  if ($pdo !== null) return $pdo;
  $c = cs_config();
  if ($c['dsn'] === '') cs_fail(503, 'The Creative Studio database is not configured yet.');
  try {
    $pdo = new PDO($c['dsn'], $c['db_user'] ?: null, $c['db_pass'] ?: null, [
      PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
      PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
      PDO::ATTR_EMULATE_PREPARES => false,
    ]);
  } catch (PDOException $e) {
    error_log('cs_db connect: ' . $e->getMessage());
    cs_fail(503, 'The Creative Studio database is not reachable.');
  }
  if (cs_db_driver($pdo) === 'sqlite') { $pdo->exec('PRAGMA foreign_keys = ON'); $pdo->exec('PRAGMA busy_timeout = 5000'); }
  else { $pdo->exec("SET NAMES utf8mb4"); }
  cs_migrate($pdo);
  return $pdo;
}

function cs_db_driver(PDO $pdo): string { return (string)$pdo->getAttribute(PDO::ATTR_DRIVER_NAME); }

function cs_q(string $sql, array $args = []): PDOStatement {
  $st = cs_db()->prepare($sql);
  $st->execute($args);
  return $st;
}
function cs_row(string $sql, array $args = []): ?array { $r = cs_q($sql, $args)->fetch(); return $r === false ? null : $r; }
function cs_all(string $sql, array $args = []): array { return cs_q($sql, $args)->fetchAll(); }
function cs_insert(string $sql, array $args = []): int { cs_q($sql, $args); return (int)cs_db()->lastInsertId(); }

/* Migrations: files in migrations/NNN_name.sql. Tokens make one file work on both engines. */
function cs_migrate(PDO $pdo): void {
  $drv = cs_db_driver($pdo);
  $tok = $drv === 'sqlite'
    ? ['{PK}' => 'INTEGER PRIMARY KEY AUTOINCREMENT', '{ENGINE}' => '', '{BIG}' => 'INTEGER', '{TXT}' => 'TEXT', '{VC}' => 'TEXT']
    : ['{PK}' => 'BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY', '{ENGINE}' => ' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci', '{BIG}' => 'BIGINT UNSIGNED', '{TXT}' => 'MEDIUMTEXT', '{VC}' => 'VARCHAR(191)'];
  $pdo->exec('CREATE TABLE IF NOT EXISTS cs_migrations (name ' . $tok['{VC}'] . ' PRIMARY KEY, applied_at ' . $tok['{BIG}'] . ' NOT NULL)' . $tok['{ENGINE}']);
  $done = array_flip($pdo->query('SELECT name FROM cs_migrations')->fetchAll(PDO::FETCH_COLUMN));
  $files = glob(CS_ROOT . '/migrations/*.sql') ?: [];
  sort($files);
  foreach ($files as $f) {
    $name = basename($f);
    if (isset($done[$name])) continue;
    $sql = preg_replace('/^\s*--.*$/m', '', strtr((string)file_get_contents($f), $tok)) ?? '';
    // MySQL DDL auto-commits, so each statement runs on its own; a failed migration stops here and is retried next request.
    // Statements must be idempotent (IF NOT EXISTS) so a retry after a partial failure is safe.
    foreach (array_filter(array_map('trim', explode(';', $sql))) as $stmt) {
      if ($drv !== 'sqlite' && stripos($stmt, 'CREATE INDEX IF NOT EXISTS') === 0) {
        // MySQL has no CREATE INDEX IF NOT EXISTS: run plain, ignore "duplicate key name" (1061) on retry.
        try { $pdo->exec(preg_replace('/IF NOT EXISTS /i', '', $stmt, 1)); }
        catch (PDOException $e) { if ((int)($e->errorInfo[1] ?? 0) !== 1061) throw $e; }
        continue;
      }
      $pdo->exec($stmt);
    }
    $st = $pdo->prepare('INSERT INTO cs_migrations (name, applied_at) VALUES (?, ?)');
    $st->execute([$name, time()]);
  }
}
