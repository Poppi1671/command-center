<?php
// Money Hub: totals by period and store, profit, refunds, abandoned carts, settings and dated costs. Desk password required.
// Oct 2026: group / fundraiser page orders subtract the group's share from profit; Grand Opening sale ends Mon Oct 19.
require __DIR__ . '/money_lib.php';
tt_require_admin();
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
  $b = tt_body(); $act = (string)($b['action'] ?? '');
  if ($act === 'settings') {
    $in = is_array($b['settings'] ?? null) ? $b['settings'] : [];
    $res = tt_update('money_settings.json', function ($d) use ($in) {
      foreach (['q4_goal', 'stripe_pct', 'stripe_fixed', 'sales_tax_pct', 'income_tax_pct', 'margin_floor', 'box_wt'] as $k)
        if (isset($in[$k]) && is_numeric($in[$k]) && $in[$k] >= 0) $d[$k] = (float)$in[$k];
      if (isset($in['tax_absorbed'])) $d['tax_absorbed'] = (bool)$in['tax_absorbed'];
      if (isset($in['postage']) && is_array($in['postage'])) {
        $p = [];
        foreach ($in['postage'] as $t) if (is_array($t) && count($t) === 2 && is_numeric($t[0]) && is_numeric($t[1]) && $t[0] > 0 && $t[1] >= 0) $p[] = [(float)$t[0], round((float)$t[1], 2)];
        usort($p, function ($a, $b) { return $a[0] <=> $b[0]; });
        if ($p) $d['postage'] = $p;
      }
      if (isset($in['stores']) && is_array($in['stores'])) $d['stores'] = array_values(array_slice(array_filter(array_map(function ($x) { return tt_clean($x, 40); }, $in['stores'])), 0, 12));
      return ['data' => $d, 'result' => true];
    });
    tt_json(['ok' => true]);
  }
  if ($act === 'costs') {   // new dated cost entry; old orders keep the costs that applied when they were placed
    $items = is_array($b['items'] ?? null) ? $b['items'] : [];
    $clean = [];
    foreach (array_keys(TTS_NAMES) as $g) if (isset($items[$g]) && is_numeric($items[$g]) && $items[$g] >= 0) $clean[$g] = round((float)$items[$g], 2);
    if (count($clean) !== count(TTS_NAMES)) tt_json(['error' => 'Fill in a cost for every item.'], 400);
    $from = preg_match('/^\d{4}-\d{2}-\d{2}$/', (string)($b['from'] ?? '')) ? $b['from'] : gmdate('Y-m-d');
    $note = tt_clean($b['note'] ?? '', 120);
    tt_update('money_settings.json', function ($d) use ($clean, $from, $note) {
      if (!isset($d['costs_history'])) $d['costs_history'] = tts_default_settings()['costs_history'];
      $d['costs_history'] = array_values(array_filter($d['costs_history'], function ($h) use ($from) { return $h['from'] !== $from; }));
      $d['costs_history'][] = ['from' => $from, 'note' => $note, 'items' => $clean, 'saved' => time()];
      usort($d['costs_history'], function ($a, $b) { return strcmp($a['from'], $b['from']); });
      return ['data' => $d];
    });
    tt_json(['ok' => true]);
  }
  if ($act === 'label') {   // record the real label cost for an order
    $id = (string)($b['id'] ?? ''); $c = (float)($b['cost'] ?? -1);
    if ($id === '' || $c < 0 || $c > 500) tt_json(['error' => 'bad_label'], 400);
    tt_update('labels.json', function ($d) use ($id, $c) { $d[$id] = (int)round($c * 100); return ['data' => $d]; });
    tt_json(['ok' => true]);
  }
  tt_json(['error' => 'unknown_action'], 400);
}

$set = tts_settings();
if (!isset($_GET['fast']) && is_file(__DIR__ . '/shopify_orders_lib.php')) { require_once __DIR__ . '/shopify_orders_lib.php'; tt_shopify_import_orders(false); }   // 12/07/2026: Shopify custom orders join the desk
$data = tts_load_orders(!isset($_GET['fast']));
$labels = tt_read('labels.json');
$includeTest = isset($_GET['test']);
$store = (string)($_GET['store'] ?? '');
$tz = new DateTimeZone('America/New_York');
$now = new DateTime('now', $tz);
$starts = [
  'today' => (clone $now)->setTime(0, 0)->getTimestamp(),
  'week' => (clone $now)->modify('monday this week')->setTime(0, 0)->getTimestamp(),
  'month' => (clone $now)->modify('first day of this month')->setTime(0, 0)->getTimestamp(),
  'q4' => (new DateTime($now->format('Y') . '-10-01 00:00', $tz))->getTimestamp(),
];
$blank = function () { return ['orders' => 0, 'revenue' => 0, 'refunded' => 0, 'net' => 0, 'stripe' => 0, 'cost' => 0, 'postage' => 0, 'tax' => 0, 'shipping_collected' => 0, 'profit' => 0, 'pieces' => 0]; };
$periods = []; foreach ($starts as $k => $_) $periods[$k] = $blank();
$byStore = []; $byProduct = []; $low = [];
foreach ($data['orders'] as &$o) {
  if (isset($labels[$o['key']])) { $o['label_cost'] = $labels[$o['key']]; $o['money'] = tts_profit($o, $set); }
  // group / fundraiser pages: the group's share is money owed, not profit
  $po = 0; foreach (($o['cart']['items'] ?? []) as $it) $po += (int)($it['po'] ?? 0) * max(1, (int)($it['qty'] ?? 1));
  if ($po > 0 && !(($o['refunded'] ?? 0) >= ($o['total'] ?? 0) && ($o['total'] ?? 0) > 0)) { $o['money']['payout'] = $po; $o['money']['profit'] -= $po; }
  if (!$includeTest && !empty($o['test'])) continue;
  if ($store !== '' && $o['store'] !== $store) continue;
  $m = $o['money']; $t = (int)$o['created'];
  foreach ($starts as $k => $s) if ($t >= $s) {
    $periods[$k]['orders']++;
    foreach (['revenue', 'refunded', 'net', 'stripe', 'cost', 'postage', 'tax', 'shipping_collected', 'profit', 'pieces'] as $f) $periods[$k][$f] += $m[$f];
  }
  if ($t >= $starts['q4']) {
    $s = $o['store']; if (!isset($byStore[$s])) $byStore[$s] = $blank();
    $byStore[$s]['orders']++; foreach (['revenue', 'net', 'profit', 'refunded'] as $f) $byStore[$s][$f] += $m[$f];
    foreach (($o['cart']['items'] ?? []) as $it) { $g = $it['g'] ?? '?'; $byProduct[$g] = ($byProduct[$g] ?? 0) + max(1, (int)($it['qty'] ?? 1)); }
  }
  if ($m['net'] > 0 && $m['profit'] < $set['margin_floor'] * 100) $low[] = $o['key'];
}
unset($o);
$ab = array_values(tts_json_dir('abandoned'));
usort($ab, function ($a, $b) { return tts_ts($b['at'] ?? 0) <=> tts_ts($a['at'] ?? 0); });
$ab = array_slice(array_map(function ($a) { $c = tts_cart($a['spec'] ?? ''); return ['id' => $a['id'] ?? '', 'at' => tts_ts($a['at'] ?? 0), 'total' => (int)round(((float)($a['total'] ?? 0)) * 100), 'items' => $c['items'] ?? []]; }, $ab), 0, 30);
$stores = $set['stores'];
foreach ($data['orders'] as $o) if (!in_array($o['store'], $stores, true)) $stores[] = $o['store'];
tt_json(['now' => time(), 'stripe' => $data['stripe'], 'periods' => $periods, 'by_store' => $byStore, 'by_product' => $byProduct,
  'low_margin' => $low, 'abandoned' => $ab, 'orders' => $data['orders'], 'stores' => $stores, 'settings' => $set,
  'cost_now' => tts_cost_table($set, time()), 'names' => TTS_NAMES,
  'dates' => ['sale_end' => 1792468799, 'black_friday' => (new DateTime('2026-11-27 00:00', $tz))->getTimestamp(), 'xmas_cutoff' => (new DateTime('2026-12-12 23:59', $tz))->getTimestamp()]]);
