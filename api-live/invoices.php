<?php
// 3G's Apparel Group invoices. Desk password for list/save/delete.
// Public read of ONE invoice needs its private token: invoices.php?id=ID&t=TOKEN (used by /invoice/).
require __DIR__ . '/svc_lib.php';
$FILE = 'invoices.json';
function sid($s) { return preg_replace('/[^A-Za-z0-9_\-]/', '', (string)$s); }
function clean_inv($d) {
  $o = [];
  foreach (['customer', 'org', 'email', 'phone', 'brand', 'notes', 'payLink', 'status', 'date', 'due', 'discountLabel', 'memo'] as $k) $o[$k] = mb_substr(trim((string)($d[$k] ?? '')), 0, ($k === 'notes' || $k === 'memo') ? 3000 : 300);
  foreach (['discountPct', 'discountAmt', 'taxRate', 'processing', 'shipping'] as $k) $o[$k] = round((float)($d[$k] ?? 0), 4);
  foreach (['waiveProcessing', 'waiveShipping', 'showStores', 'showGgfg'] as $k) $o[$k] = !empty($d[$k]);
  $o['items'] = [];
  foreach (array_slice((array)($d['items'] ?? []), 0, 40) as $it) {
    if (!is_array($it)) continue;
    $q = max(0, (int)($it['qty'] ?? 0)); $p = max(0, round((float)($it['price'] ?? 0), 2));
    $desc = mb_substr(trim((string)($it['desc'] ?? '')), 0, 400);
    if ($desc === '' && !$q) continue;
    $o['items'][] = ['desc' => $desc, 'qty' => $q, 'price' => $p];
  }
  // Server-side totals so the customer page can trust them
  $sub = 0; foreach ($o['items'] as $it) $sub += $it['qty'] * $it['price'];
  $tax = round($sub * $o['taxRate'] / 100, 2);
  $proc = $o['processing']; $ship = $o['shipping'];
  $regular = round($sub + $tax + $proc + $ship, 2);
  $charged = round($sub + $tax + ($o['waiveProcessing'] ? 0 : $proc) + ($o['waiveShipping'] ? 0 : $ship), 2);
  $disc = $o['discountAmt'] > 0 ? min($charged, round($o['discountAmt'], 2)) : round($charged * $o['discountPct'] / 100, 2);
  $o['totals'] = ['subtotal' => round($sub, 2), 'tax' => $tax, 'regular' => $regular, 'waived' => round($regular - $charged, 2), 'discount' => $disc, 'total' => round($charged - $disc, 2), 'savings' => round($regular - ($charged - $disc), 2)];
  return $o;
}

if ($_SERVER['REQUEST_METHOD'] === 'GET' && isset($_GET['id'])) {
  $all = tt_read($FILE); $id = sid($_GET['id']); $inv = $all['invoices'][$id] ?? null;
  if (!$inv || !is_string($_GET['t'] ?? null) || !hash_equals((string)$inv['token'], $_GET['t'])) tt_json(['error' => 'Invoice not found.'], 404);
  unset($inv['token'], $inv['memo']); // memo is private to the desk
  tt_json(['ok' => true, 'invoice' => $inv]);
}

tt_require_admin();
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
  $all = tt_read($FILE); $list = array_values($all['invoices'] ?? []);
  usort($list, function ($a, $b) { return strcmp($b['created'] ?? '', $a['created'] ?? ''); });
  tt_json(['ok' => true, 'invoices' => $list]);
}
$b = tt_body(); $op = (string)($b['op'] ?? '');
$res = tt_update($FILE, function ($all) use ($b, $op) {
  if (!is_array($all)) $all = [];
  $id = sid($b['id'] ?? '');
  if ($op === 'delete' && $id !== '') { unset($all['invoices'][$id]); return ['data' => $all, 'result' => ['ok' => true]]; }
  if ($op !== 'save') return ['data' => $all, 'result' => ['error' => 'Unknown action.']];
  $inv = clean_inv($b['data'] ?? []);
  if ($id === '' || !isset($all['invoices'][$id])) {
    $day = date('Ymd'); $n = 1;
    // 12/07/2026 audit fix: next number = highest used today + 1 (counting reused numbers after a delete)
    foreach (($all['invoices'] ?? []) as $x) if (preg_match('/^3G-' . $day . '-(\d+)$/', (string)($x['number'] ?? ''), $mm)) $n = max($n, (int)$mm[1] + 1);
    $id = 'i' . base_convert((string)time(), 10, 36) . bin2hex(random_bytes(3));
    $inv['number'] = sprintf('3G-%s-%03d', $day, $n);
    // Keep an existing invoice number when importing one already sent (e.g. 3G-20261007-001)
    $want = (string)($b['data']['number'] ?? '');
    if (preg_match('/^3G-\d{8}-\d{3}$/', $want)) { $used = false; foreach (($all['invoices'] ?? []) as $x) if (($x['number'] ?? '') === $want) $used = true; if (!$used) $inv['number'] = $want; }
    $inv['token'] = bin2hex(random_bytes(16));
    $inv['created'] = date('c');
  } else {
    foreach (['number', 'token', 'created'] as $k) $inv[$k] = $all['invoices'][$id][$k];
  }
  $inv['id'] = $id; $inv['updated'] = date('c');
  if ($inv['date'] === '') $inv['date'] = date('Y-m-d');
  if ($inv['status'] === '') $inv['status'] = 'Draft';
  $all['invoices'][$id] = $inv;
  return ['data' => $all, 'result' => ['ok' => true, 'id' => $id, 'number' => $inv['number'], 'token' => $inv['token'], 'totals' => $inv['totals']]];
});
tt_json($res);
