<?php
/* Device passes for "remember me" (12/07/2026).
   The desk password is no longer kept on devices. Instead the desk asks for a random DEVICE PASS (dvt_…, 30 days) and keeps that.
   POST ?a=issue        (desk password in X-TT-Key)  -> {token, exp}. Owner only; team keys keep their own login.
   POST ?a=redeem       {token}                       -> {key} for this tab's session, or 403 if cancelled/expired.
   POST ?a=revoke       {token}                       -> cancels one pass (Lock button).
   GET  ?a=list | POST ?a=revoke_all (desk password)  -> see / cancel every pass ("Sign out all devices").
   Passes are stored only as SHA-256 hashes in tt_data/device_passes.json. Redeem is limited to 30 tries per device per 10 minutes. */
require __DIR__ . '/svc_lib.php';
header('Cache-Control: no-store');
$F = 'device_passes.json';
$a = (string)($_GET['a'] ?? '');
$b = tt_body();
$h = function ($t) { return hash('sha256', 'dvt|' . $t . '|' . TTS_DATA); };
$prune = function ($d) { $now = time(); $o = []; foreach ((array)($d['p'] ?? []) as $k => $v) if (is_array($v) && (int)($v['exp'] ?? 0) > $now) $o[$k] = $v; return ['p' => $o]; };

if ($a === 'redeem' || $a === 'revoke') {
  if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') tt_json(['error' => 'POST only'], 405);
  $ipk = tt_ipkey();
  $lim = tt_update('device_limits.json', function ($d) use ($ipk) {
    if (!is_array($d)) $d = []; $now = time();
    foreach ($d as $k => $ts) { $d[$k] = array_values(array_filter((array)$ts, function ($t) use ($now) { return $now - (int)$t < 600; })); if (!$d[$k]) unset($d[$k]); }
    if (isset($d[$ipk]) && count($d[$ipk]) >= 30) return ['data' => $d, 'result' => true];
    $d[$ipk][] = $now; return ['data' => $d, 'result' => false];
  });
  if ($lim) tt_json(['error' => 'Too many tries. Wait a few minutes.'], 429);
  $t = (string)($b['token'] ?? '');
  if (!preg_match('/^dvt_[a-f0-9]{48}$/', $t)) tt_json(['error' => 'not_found'], 403);
  $hk = $h($t);
  if ($a === 'revoke') { tt_update($F, function ($d) use ($hk, $prune) { $d = $prune(is_array($d) ? $d : []); unset($d['p'][$hk]); return ['data' => $d]; }); tt_json(['ok' => true]); }
  $p = (tt_read($F)['p'] ?? [])[$hk] ?? null;
  $key = tt_admin_key();
  if (!is_array($p) || (int)($p['exp'] ?? 0) <= time() || $key === '') tt_json(['error' => 'not_found'], 403);
  tt_update($F, function ($d) use ($hk) { if (isset($d['p'][$hk])) $d['p'][$hk]['used'] = time(); return ['data' => $d]; });
  tt_json(['ok' => true, 'key' => $key]);
}

if (!tt_is_owner()) tt_json(['error' => 'Wrong desk password.'], 403);
if ($a === 'issue') {
  if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') tt_json(['error' => 'POST only'], 405);
  $t = 'dvt_' . bin2hex(random_bytes(24)); $exp = time() + 30 * 86400;
  $ua = mb_substr(preg_replace('/[^\w .;:\/()-]/', '', (string)($_SERVER['HTTP_USER_AGENT'] ?? '')), 0, 120);
  tt_update($F, function ($d) use ($t, $exp, $ua, $h, $prune) {
    $d = $prune(is_array($d) ? $d : []);
    if (count($d['p']) >= 25) { uasort($d['p'], function ($x, $y) { return ($x['made'] ?? 0) <=> ($y['made'] ?? 0); }); $d['p'] = array_slice($d['p'], -24, null, true); }
    $d['p'][$h($t)] = ['made' => time(), 'exp' => $exp, 'ua' => $ua, 'used' => 0];
    return ['data' => $d];
  });
  tt_json(['ok' => true, 'token' => $t, 'exp' => $exp]);
}
if ($a === 'list') { $d = $prune(tt_read($F)); $o = []; foreach ($d['p'] as $v) $o[] = ['made' => $v['made'] ?? 0, 'exp' => $v['exp'] ?? 0, 'used' => $v['used'] ?? 0, 'device' => $v['ua'] ?? '']; tt_json(['ok' => true, 'devices' => $o]); }
if ($a === 'revoke_all') { tt_update($F, function ($d) { return ['data' => ['p' => []]]; }); tt_json(['ok' => true]); }
tt_json(['error' => 'Unknown action.'], 400);
