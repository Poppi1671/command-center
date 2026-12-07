<?php
/* Tax & Ledger (12/07/2026). Owner / desk password.
   GET ?a=summary&year=YYYY  -> month-by-month sales, refunds, shipping, taxable sales, Florida sales tax, fees, costs, profit + quarter totals
   GET ?a=csv&year=YYYY      -> ledger CSV: every paid order and every paid invoice that is not already an order
   Sales tax: prices already include it (Settings -> tax_absorbed, sales_tax_pct; Polk County 7%). Apparel only;
   digital downloads, Academy memberships and 3GS web services carry none. Partial refunds reduce tax in proportion.
   Test orders are left out. Everything is computed from the real orders; nothing is estimated except where labeled. */
require __DIR__ . '/money_lib.php';
tt_require_admin();
header('Cache-Control: no-store');

$year = (int)($_GET['year'] ?? date('Y')); if ($year < 2020 || $year > 2100) $year = (int)date('Y');
$set = tts_settings();
$rows = [];
foreach (tts_load_orders(true)['orders'] as $o) {
  if (!empty($o['test'])) continue;
  $t = (int)($o['created'] ?? 0); if ((int)date('Y', $t) !== $year) continue;
  $m = $o['money'] ?? tts_profit($o, $set);
  $total = (int)$m['revenue']; $net = (int)$m['net'];
  $share = $total > 0 ? max(0, $net) / $total : 0;            // partial refund: tax and taxable sales shrink in proportion
  $rows[] = ['date' => date('Y-m-d', $t), 'month' => (int)date('n', $t), 'type' => 'order', 'ref' => (string)$o['key'],
    'store' => (string)($o['store'] ?? ''), 'customer' => (string)($o['name'] ?? ''), 'kind' => (string)($o['kind'] ?? 'apparel'),
    'gross' => $total, 'refunded' => (int)$m['refunded'], 'net' => $net, 'shipping' => (int)$m['shipping_collected'],
    'taxable' => (int)round(($m['taxable'] ?? 0) * $share), 'tax' => $tx = (int)round($m['tax'] * $share),
    'fees' => (int)$m['stripe'], 'cogs' => (int)$m['cost'], 'postage' => (int)$m['postage'], 'profit' => (int)$m['profit'] + ((int)$m['tax'] - $tx),   // tax only on what was kept
    'status' => (string)($o['status'] ?? '')];
}
// paid invoices that were not made from an order (those are already counted above)
foreach ((tt_read('invoices.json')['invoices'] ?? []) as $iv) {
  if (!is_array($iv) || strtolower((string)($iv['status'] ?? '')) !== 'paid' || !empty($iv['order'])) continue;
  $t = strtotime((string)($iv['date'] ?? '')) ?: strtotime((string)($iv['created'] ?? '')); if (!$t || (int)date('Y', $t) !== $year) continue;
  $tt = $iv['totals'] ?? []; $tot = (int)round(((float)($tt['total'] ?? 0)) * 100);
  $rows[] = ['date' => date('Y-m-d', $t), 'month' => (int)date('n', $t), 'type' => 'invoice', 'ref' => (string)($iv['number'] ?? ''),
    'store' => (string)($iv['brand'] ?? 'Invoice'), 'customer' => (string)($iv['customer'] ?? ''), 'kind' => 'invoice',
    'gross' => $tot, 'refunded' => 0, 'net' => $tot, 'shipping' => (int)round(((float)($iv['shipping'] ?? 0)) * 100),
    'taxable' => (int)round(((float)($tt['subtotal'] ?? 0)) * 100 * (((float)($tt['tax'] ?? 0)) > 0 ? 1 : 0)), 'tax' => (int)round(((float)($tt['tax'] ?? 0)) * 100),
    'fees' => 0, 'cogs' => 0, 'postage' => 0, 'profit' => $tot - (int)round(((float)($tt['tax'] ?? 0)) * 100), 'status' => 'paid'];
}
usort($rows, function ($a, $b) { return strcmp($a['date'], $b['date']); });
$F = ['gross', 'refunded', 'net', 'shipping', 'taxable', 'tax', 'fees', 'cogs', 'postage', 'profit'];

$a = (string)($_GET['a'] ?? 'summary');
if ($a === 'csv') {
  header('Content-Type: text/csv; charset=utf-8');
  header('Content-Disposition: attachment; filename="ledger-' . $year . '.csv"');
  $out = fopen('php://output', 'w');
  fputcsv($out, ['Date', 'Type', 'Reference', 'Store', 'Customer', 'Kind', 'Gross', 'Refunded', 'Net', 'Shipping collected', 'Taxable sales', 'Sales tax (FL)', 'Card fees (est.)', 'Blanks cost (est.)', 'Postage', 'Profit', 'Status']);
  $safe = function ($v) { $v = (string)$v; return preg_match('/^[=+\-@\t\r]/', $v) ? "'" . $v : $v; };   // no spreadsheet formulas from customer names
  foreach ($rows as $r) {
    $line = [$r['date'], $r['type'], $safe($r['ref']), $safe($r['store']), $safe($r['customer']), $r['kind']];
    foreach ($F as $f) $line[] = number_format($r[$f] / 100, 2, '.', '');
    $line[] = $r['status']; fputcsv($out, $line);
  }
  fclose($out); exit;
}

$months = []; for ($i = 1; $i <= 12; $i++) { $months[$i] = ['month' => $i, 'name' => date('F', mktime(0, 0, 0, $i, 1, $year)), 'orders' => 0]; foreach ($F as $f) $months[$i][$f] = 0; }
foreach ($rows as $r) { $mm = &$months[$r['month']]; $mm['orders']++; foreach ($F as $f) $mm[$f] += $r[$f]; unset($mm); }
$q = []; for ($i = 1; $i <= 4; $i++) { $q[$i] = ['quarter' => 'Q' . $i, 'orders' => 0]; foreach ($F as $f) $q[$i][$f] = 0; }
foreach ($months as $mm) { $k = intdiv($mm['month'] - 1, 3) + 1; $q[$k]['orders'] += $mm['orders']; foreach ($F as $f) $q[$k][$f] += $mm[$f]; }
$tot = ['orders' => 0]; foreach ($F as $f) $tot[$f] = 0; foreach ($months as $mm) { $tot['orders'] += $mm['orders']; foreach ($F as $f) $tot[$f] += $mm[$f]; }
tt_json(['ok' => true, 'year' => $year, 'cents' => true, 'tax_pct' => (float)$set['sales_tax_pct'], 'tax_included' => !empty($set['tax_absorbed']),
  'months' => array_values($months), 'quarters' => array_values($q), 'total' => $tot, 'lines' => count($rows),
  'note' => 'Sales tax is figured from your Settings (tax included in prices). Apparel only. Card fees and blanks cost are estimates from your settings. Confirm with your accountant before filing.']);
