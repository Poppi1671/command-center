<?php
/* AI Creative Studio — API router.  /api/cs/?r=<route>
   Order on every request: headers → route lookup → method check → handler (handlers call auth + workspace guard) → JSON. */
declare(strict_types=1);
define('CS_ROOT', __DIR__);
require __DIR__ . '/lib/bootstrap.php';
require __DIR__ . '/lib/db.php';
require __DIR__ . '/lib/auth.php';
require __DIR__ . '/lib/ws.php';

$CS_ROUTES = [];
function cs_route(string $name, string $method, callable $fn): void { global $CS_ROUTES; $CS_ROUTES[$name] = [$method, $fn]; }

foreach (glob(__DIR__ . '/modules/*.php') ?: [] as $m) require $m;

cs_headers();
ini_set('display_errors', '0');
$r = (string)($_GET['r'] ?? '');
try {
  if (!isset($CS_ROUTES[$r])) cs_fail(404, 'Unknown action.');
  [$method, $fn] = $CS_ROUTES[$r];
  if (cs_method() !== $method) cs_fail(405, 'Use ' . $method . '.');
  $res = $fn();
  if ($res !== null) cs_out(['ok' => true] + $res);
} catch (CsHttpError $e) {
  cs_out(['ok' => false, 'err' => $e->getMessage()], $e->status);
} catch (Throwable $e) {
  error_log('cs ' . $r . ': ' . get_class($e) . ' ' . $e->getMessage() . ' @' . $e->getFile() . ':' . $e->getLine());
  cs_out(['ok' => false, 'err' => 'Something went wrong on the server. Nothing was changed unless it says so.'], 500);
}
