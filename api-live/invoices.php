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

// 12/07/2026: one-tap invoice from a paid order. Uses only what the order holds; totals always equal what the customer paid.
// Re-tapping returns the same invoice (no duplicates).
if ($op === 'from_order') {
  require_once __DIR__ . '/money_lib.php';
  $key = (string)($b['order'] ?? '');
  if ($key === '' || strlen($key) > 120) tt_json(['error' => 'bad_id'], 400);
  $o = null; foreach (tts_load_orders(true)['orders'] as $x) if (($x['key'] ?? '') === $key) { $o = $x; break; }
  if (!$o) tt_json(['error' => 'Order not found.'], 404);
  foreach ((tt_read($FILE)['invoices'] ?? []) as $x) if (($x['order'] ?? '') === $key) tt_json(['ok' => true, 'id' => $x['id'], 'number' => $x['number'], 'token' => $x['token'], 'existing' => true]);
  $c = is_array($o['cart'] ?? null) ? $o['cart'] : [];
  $total = (int)($o['total'] ?? 0); $ship = (int)($o['shipping'] ?? ($c['shipping'] ?? 0));
  $fee = (int)($c['fee'] ?? 0); $rush = (int)($c['rush_fee'] ?? 0);
  $pieces = []; $n = 0;
  foreach ((array)($c['items'] ?? []) as $i) { $q = max(1, (int)($i['qty'] ?? 1)); $n += $q;
    $pieces[] = $q . ' x ' . trim(trim(($i['w'] ?? '') . ' ' . ($i['r'] ?? '')) . ' (' . implode(', ', array_filter([TTS_NAMES[$i['g'] ?? ''] ?? ($i['g'] ?? 'Item'), ucfirst((string)($i['color'] ?? '')), $i['size'] ?? ''])) . ')'); }
  if (!empty($o['free_mug'])) $pieces[] = '1 x Free mug (gift)';
  $merch = isset($c['subtotal']) ? (int)$c['subtotal'] : max(0, $total - $ship - $fee - $rush);
  $lines = [];
  $lines[] = ['desc' => ($n ? "Custom apparel, $n piece" . ($n > 1 ? 's' : '') . ': ' : 'Order items') . implode('; ', $pieces), 'qty' => 1, 'price' => $merch / 100];
  if ($rush > 0) $lines[] = ['desc' => 'Rush: printed first + USPS Priority Mail', 'qty' => 1, 'price' => $rush / 100];
  if ($fee > 0) $lines[] = ['desc' => 'Order processing', 'qty' => 1, 'price' => $fee / 100];
  if ($ship > 0) $lines[] = ['desc' => 'Shipping', 'qty' => 1, 'price' => $ship / 100];
  $diff = $total - ($merch + $rush + $fee + $ship); $disc = 0;
  if ($diff > 0) $lines[] = ['desc' => 'Sales tax', 'qty' => 1, 'price' => $diff / 100];
  elseif ($diff < 0) $disc = -$diff / 100;
  $store = (string)($o['store'] ?? ''); $brand = ($store === '' || $store === 'Threaded Truths') ? 'Urban Canvas Co.' : $store;
  $data = ['customer' => (string)($o['name'] ?? ''), 'email' => (string)($o['email'] ?? ''), 'phone' => (string)($o['phone'] ?? ''), 'brand' => $brand,
    'status' => ((int)($o['refunded'] ?? 0) >= $total && $total > 0) ? 'Refunded' : 'Paid', 'date' => date('Y-m-d', (int)($o['created'] ?? time()) ?: time()), 'due' => '',
    'items' => $lines, 'discountAmt' => $disc, 'discountLabel' => $disc ? 'Discount' : '', 'waiveProcessing' => false, 'waiveShipping' => false,
    'memo' => 'Made from order ' . $key . ((int)($o['refunded'] ?? 0) > 0 ? ' · refunded $' . number_format((int)$o['refunded'] / 100, 2) : ''),
    'notes' => 'Paid in full online. Thank you for your order.'];
  $res = tt_update($FILE, function ($all) use ($data, $key) {
    if (!is_array($all)) $all = [];
    foreach (($all['invoices'] ?? []) as $x) if (($x['order'] ?? '') === $key) return ['data' => $all, 'result' => ['ok' => true, 'id' => $x['id'], 'number' => $x['number'], 'token' => $x['token'], 'existing' => true]];
    $inv = clean_inv($data); $day = date('Ymd'); $n = 1;
    foreach (($all['invoices'] ?? []) as $x) if (preg_match('/^3G-' . $day . '-(\d+)$/', (string)($x['number'] ?? ''), $mm)) $n = max($n, (int)$mm[1] + 1);
    $id = 'i' . base_convert((string)time(), 10, 36) . bin2hex(random_bytes(3));
    $inv += ['number' => sprintf('3G-%s-%03d', $day, $n), 'token' => bin2hex(random_bytes(16)), 'created' => date('c')];
    $inv['id'] = $id; $inv['order'] = $key; $inv['updated'] = date('c');
    $all['invoices'][$id] = $inv;
    return ['data' => $all, 'result' => ['ok' => true, 'id' => $id, 'number' => $inv['number'], 'token' => $inv['token'], 'totals' => $inv['totals']]];
  });
  tt_json($res);
}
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
    if (!empty($all['invoices'][$id]['order'])) $inv['order'] = $all['invoices'][$id]['order'];   // keep the link to its order
  }
  $inv['id'] = $id; $inv['updated'] = date('c');
  if ($inv['date'] === '') $inv['date'] = date('Y-m-d');
  if ($inv['status'] === '') $inv['status'] = 'Draft';
  $all['invoices'][$id] = $inv;
  return ['data' => $all, 'result' => ['ok' => true, 'id' => $id, 'number' => $inv['number'], 'token' => $inv['token'], 'totals' => $inv['totals']]];
});
tt_json($res);
