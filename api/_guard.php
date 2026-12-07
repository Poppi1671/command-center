<?php
/* Desk password guard (12/07/2026, Command Center audit).
   Loaded before every script in api/ via api/.user.ini (auto_prepend_file). It changes nothing for correct passwords.
   Rule: a request that carries a desk password (X-TT-Key header, or a POST field "key") and is answered 401/403 counts
   as one failed try for that device (IP). After 10 failed tries in 15 minutes, every password attempt from that device
   gets 429 "Too many tries" until the window passes. Team keys (tm_...) are random 96-bit keys and are not counted.
   Undo: delete api/.user.ini (takes up to 5 minutes to clear) — this file then does nothing. */
(function () {
  try {
    if (PHP_SAPI === 'cli') return;
    $k = $_SERVER['HTTP_X_TT_KEY'] ?? null;
    if (!is_string($k) && isset($_POST['key']) && is_string($_POST['key'])) $k = $_POST['key'];
    if (!is_string($k) || $k === '' || strpos($k, 'tm_') === 0 || $k === 'demo-mode-sample-data') return;
    $dir = dirname(__DIR__, 2) . '/tt_data/guard';
    if (!is_dir($dir) && !@mkdir($dir, 0750, true)) return;
    $f = $dir . '/' . substr(hash('sha256', 'g|' . ($_SERVER['REMOTE_ADDR'] ?? '')), 0, 32) . '.json';
    $win = 900; $max = 10; $now = time();
    $read = function () use ($f, $now, $win) {
      $d = is_file($f) ? json_decode((string)@file_get_contents($f), true) : [];
      return array_values(array_filter(is_array($d) ? $d : [], function ($t) use ($now, $win) { return is_int($t) && $t > $now - $win; }));
    };
    if (count($read()) >= $max) {
      http_response_code(429);
      header('Content-Type: application/json; charset=utf-8');
      header('Retry-After: ' . $win);
      echo json_encode(['ok' => false, 'error' => 'Too many wrong desk passwords from this device. Wait 15 minutes, then try again.', 'err' => 'locked_out']);
      exit;
    }
    register_shutdown_function(function () use ($f, $read, $now) {
      $c = http_response_code();
      if ($c !== 401 && $c !== 403) return;
      $d = $read(); $d[] = $now;
      @file_put_contents($f, json_encode(array_slice($d, -50)), LOCK_EX);
    });
  } catch (Throwable $e) { /* never break the page */ }
})();
