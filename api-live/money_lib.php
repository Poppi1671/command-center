<?php
// Command Center data layer: orders (webhook files + Stripe), refunds, abandoned carts,
// dated cost history and profit per order. Used by orders.php and money.php.
if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === 'money_lib.php') { http_response_code(404); exit; }
require_once __DIR__ . '/svc_lib.php';

const TTS_WT = ['tee' => 0.5, 'crew' => 1.3, 'hood' => 1.9, 'hat' => 0.5, 'mug' => 1.6, 'tum' => 1.5, 'tote' => 0.5, 'jog' => 1.4, 'sock' => 0.3];
const TTS_NAMES = ['tee' => 'T-shirt', 'crew' => 'Crewneck', 'hood' => 'Hoodie', 'hat' => 'Dad hat', 'mug' => 'Mug', 'tum' => 'Tumbler', 'tote' => 'Tote', 'jog' => 'Joggers', 'sock' => 'Crew socks'];

function tts_default_settings() {
  return [
    'q4_goal' => 25000,
    'stores' => ['Threaded Truths', 'Say What You Want', 'Tees R 4 Us', 'Gods of Drip'],
    'stripe_pct' => 3.5, 'stripe_fixed' => 0.30,        // modeled cushion (real 2.9% + 30c)
    'sales_tax_pct' => 7, 'tax_absorbed' => true,         // Polk County, absorbed until Stripe Tax is on
    'income_tax_pct' => 30,                               // set-aside shown, not subtracted from profit
    'margin_floor' => 10,                                  // alert when an order earns less than this
    'box_wt' => 0.3,
    // USPS Ground Advantage label cost by box weight (lb -> $). First two are real zone-4 rates; the rest are estimates to edit.
    'postage' => [[1, 7.46], [2, 8.51], [3, 9.75], [5, 11.90], [10, 17.50], [20, 27.00], [30, 37.00], [70, 60.00]],
    'costs_history' => [['from' => '2026-09-01', 'note' => 'Starting numbers (tumbler, joggers, socks are estimates)',
      'items' => ['tee' => 10, 'crew' => 15, 'hood' => 18, 'jog' => 18, 'tote' => 9, 'hat' => 15, 'tum' => 21, 'mug' => 14, 'sock' => 9]]],
  ];
}
function tts_settings() {
  $s = tt_read('money_settings.json');
  $d = tts_default_settings();
  foreach ($d as $k => $v) if (!array_key_exists($k, $s)) $s[$k] = $v;
  return $s;
}
function tts_cost_table($settings, $ts) {
  $day = gmdate('Y-m-d', $ts ?: time()); $best = null;
  foreach ($settings['costs_history'] as $h) if ($h['from'] <= $day && (!$best || $h['from'] >= $best['from'])) $best = $h;
  if (!$best) $best = $settings['costs_history'][0];
  return $best['items'];
}
function tts_postage($settings, $lb) {
  foreach ($settings['postage'] as $t) if ($lb <= $t[0] + 1e-9) return (float)$t[1];
  $l = end($settings['postage']); return (float)$l[1];
}
function tts_stripe_get($path) {
  $key = defined('TT_STRIPE_KEY') ? TT_STRIPE_KEY : '';
  if (tt_placeholder($key) || !function_exists('curl_init')) return null;
  $ch = curl_init('https://api.stripe.com' . $path);
  curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_USERPWD => $key . ':', CURLOPT_TIMEOUT => 20]);
  $r = curl_exec($ch); $code = curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
  if ($code !== 200) return null;
  $j = json_decode($r, true); return is_array($j) ? $j : null;
}
function tts_cart($spec) {
  if (!preg_match('/^cart_[a-f0-9]{16}$/', (string)$spec)) return null;
  foreach ([TTS_DATA . '/carts/' . $spec . '.json', __DIR__ . '/data/carts/' . $spec . '.json'] as $p)
    if (file_exists($p)) { $c = json_decode(file_get_contents($p), true); if (is_array($c)) return $c; }
  return null;
}
function tts_ts($v) { return is_numeric($v) ? (int)$v : (int)strtotime((string)$v); }
function tts_json_dir($dir) {
  $out = [];
  foreach (glob(TTS_DATA . '/' . $dir . '/*.json') ?: [] as $f) { $j = json_decode((string)file_get_contents($f), true); if (is_array($j)) $out[basename($f, '.json')] = $j; }
  return $out;
}

// All orders, newest first, each with money breakdown (amounts in cents).
function tts_load_orders($withStripe = true) {
  $out = [];
  foreach (tt_read('orders.json') as $k => $o) {   // older single-file format
    if (!is_array($o)) continue;
    $sid = (string)($o['session'] ?? $o['session_id'] ?? $o['id'] ?? $k);
    $o['key'] = $sid; $o['from'] = 'webhook';
    if (!isset($o['cart'])) { $c = tts_cart($o['spec'] ?? ($o['metadata']['spec'] ?? '')); if ($c) $o['cart'] = $c; }
    $out[$sid] = $o;
  }
  foreach (tts_json_dir('orders') as $fn => $o) {  // webhook: one file per order, dollars
    $sid = (string)($o['id'] ?? $fn);
    $cu = is_array($o['customer'] ?? null) ? $o['customer'] : [];
    $n = ['key' => $sid, 'session' => $sid, 'from' => 'webhook',
      'created' => tts_ts($o['paid_at'] ?? $o['created'] ?? 0),
      'total' => (int)round(((float)($o['total'] ?? 0)) * 100),
      'shipping' => (int)round(((float)($o['shipping'] ?? 0)) * 100),
      'name' => $cu['name'] ?? '', 'email' => $cu['email'] ?? '', 'phone' => $cu['phone'] ?? '',
      'ship_to' => $o['ship_to'] ?? null, 'store' => $o['store'] ?? '', 'test' => !empty($o['test']),
      'spec' => $o['spec'] ?? '', 'payment_intent' => $o['payment_intent'] ?? '',
      'free_mug' => in_array($o['free_mug'] ?? '', ['yes', true, 1, '1'], true)];
    $c = tts_cart($o['spec'] ?? '');
    if ($c) $n['cart'] = $c; elseif (!empty($o['items']) && is_array($o['items'])) $n['cart'] = ['items' => $o['items']];
    $out[$sid] = $n;
  }
  $stripeOk = false;
  if ($withStripe) {
    $list = tts_stripe_get('/v1/checkout/sessions?limit=100&status=complete&expand[]=data.line_items');
    if ($list && isset($list['data'])) {
      $stripeOk = true;
      foreach ($list['data'] as $s) {
        if (($s['payment_status'] ?? '') !== 'paid') continue;
        $sid = $s['id']; $cd = $s['customer_details'] ?? [];
        $md = $s['metadata'] ?? [];
        $o = $out[$sid] ?? ['key' => $sid, 'from' => 'stripe'];
        $o += ['session' => $sid, 'created' => $s['created'], 'total' => $s['amount_total'], 'shipping' => $s['total_details']['amount_shipping'] ?? 0,
          'name' => $cd['name'] ?? '', 'email' => $cd['email'] ?? '', 'phone' => $cd['phone'] ?? '',
          'ship_to' => $s['collected_information']['shipping_details'] ?? ($s['shipping_details'] ?? null),
          'store' => $md['store'] ?? '', 'test' => !empty($md['test']), 'spec' => $md['spec'] ?? '',
          'payment_intent' => $s['payment_intent'] ?? '', 'free_mug' => ($md['free_mug'] ?? '') === 'yes'];
        $o['lines'] = array_map(function ($li) { return ['desc' => $li['description'] ?? '', 'qty' => $li['quantity'] ?? 1, 'amount' => $li['amount_total'] ?? 0]; }, $s['line_items']['data'] ?? []);
        if (!isset($o['cart'])) { $c = tts_cart($md['spec'] ?? ''); if ($c) $o['cart'] = $c; }
        /* 12/07/2026 audit fix: course, download and 3GS Checkout sales are money, not shirts. Keep them for the totals,
           name their store, and keep them out of the print queue. */
        $kind = ($md['sell'] ?? '') === '1' ? '3gs' : (in_array($md['kind'] ?? '', ['digital', 'academy'], true) ? $md['kind'] : '');
        if ($kind !== '') { $o['kind'] = $kind; if (($o['store'] ?? '') === '') $o['store'] = ['3gs' => '3GS Checkout', 'digital' => 'Digital store', 'academy' => 'Blueprint Academy'][$kind]; }
        $out[$sid] = $o;
      }
    }
  }
  // refunds (webhook files, dollars) matched by payment intent
  $ref = [];
  foreach (tts_json_dir('refunds') as $r) { $pi = (string)($r['payment_intent'] ?? ''); if ($pi !== '') $ref[$pi] = max($ref[$pi] ?? 0, (int)round(((float)($r['amount_refunded'] ?? 0)) * 100)); }
  $disp = [];
  foreach (tts_json_dir('disputes') as $d) { $pi = (string)($d['payment_intent'] ?? ''); if ($pi !== '') $disp[$pi] = true; }
  $st = tt_read('order_status.json');
  $set = tts_settings();
  foreach ($out as $k => &$o) {
    if (isset($st[$k])) { $o['status'] = $st[$k]['status']; $o['status_at'] = $st[$k]['at']; }
    else $o['status'] = !empty($o['kind']) ? 'archived' : 'new';   // 12/07/2026: non-apparel sales never wait to be printed
    if ($o['store'] === '' || $o['store'] === null) $o['store'] = 'Threaded Truths';
    $pi = (string)($o['payment_intent'] ?? '');
    $o['refunded'] = $pi !== '' && isset($ref[$pi]) ? $ref[$pi] : (int)($o['refunded_amount'] ?? 0);
    $o['disputed'] = ($pi !== '' && isset($disp[$pi])) || !empty($o['disputed']);
    if ($o['refunded'] > 0 && $o['refunded'] >= (int)($o['total'] ?? 0) && in_array($o['status'], ['new', 'approved'], true)) $o['status'] = 'refunded'; // refunded before printing: off the to-do list
    $o['money'] = tts_profit($o, $set);
  }
  unset($o);
  $all = array_values($out);
  usort($all, function ($a, $b) { return ($b['created'] ?? 0) <=> ($a['created'] ?? 0); });
  return ['orders' => $all, 'stripe' => $stripeOk];
}

// Profit for one order. Everything in cents. Fully refunded orders lose the Stripe fee and any label already bought.
function tts_profit($o, $set) {
  $total = (int)($o['total'] ?? 0); $ship = (int)($o['shipping'] ?? 0);
  $items = $o['cart']['items'] ?? [];
  $fee = isset($o['cart']['fee']) ? (int)$o['cart']['fee'] : ($items ? 199 : 0);
  $costT = tts_cost_table($set, (int)($o['created'] ?? 0));
  $cost = 0; $wt = 0; $pieces = 0;
  foreach ($items as $it) { $q = max(1, (int)($it['qty'] ?? 1)); $g = $it['g'] ?? ''; $cost += (float)($costT[$g] ?? 0) * 100 * $q; $wt += (TTS_WT[$g] ?? 0.5) * $q; $pieces += $q; }
  if (!empty($o['free_mug'])) { $cost += (float)($costT['mug'] ?? 0) * 100; $wt += TTS_WT['mug']; $pieces++; }
  if (isset($o['cart']['weight_lb'])) $wt = (float)$o['cart']['weight_lb']; elseif ($pieces) $wt += (float)$set['box_wt'];
  $postage = $pieces ? (int)round(tts_postage($set, $wt) * 100) : 0;
  if (!empty($o['label_cost'])) $postage = (int)$o['label_cost'];
  $stripe = $total > 0 ? (int)round($total * $set['stripe_pct'] / 100 + $set['stripe_fixed'] * 100) : 0;
  $itemsRev = max(0, $total - $ship - $fee);
  // 12/07/2026: digital downloads, Academy memberships and 3GS web services are not taxed like apparel in Florida, so no sales tax on them
  $taxable = empty($o['kind']) ? $itemsRev : 0;
  $tax = !empty($set['tax_absorbed']) ? (int)round($taxable * $set['sales_tax_pct'] / (100 + $set['sales_tax_pct'])) : 0;
  $refunded = (int)($o['refunded'] ?? 0);
  $full = $refunded >= $total && $total > 0;
  $st = $o['status'] ?? 'new';
  $printed = in_array($st, ['printed', 'shipped', 'delivered', 'archived'], true);
  $shipped = in_array($st, ['shipped', 'delivered', 'archived'], true);
  if ($full) { $tax = 0; $taxable = 0; if (!$printed) $cost = 0; if (!$shipped) $postage = 0; }
  $net = $total - $refunded;
  $profit = $net - $stripe - (int)round($cost) - $postage - $tax;
  return ['revenue' => $total, 'refunded' => $refunded, 'net' => $net, 'stripe' => $stripe, 'cost' => (int)round($cost), 'postage' => $postage,
    'tax' => $tax, 'taxable' => $taxable, 'shipping_collected' => $ship, 'fee_collected' => $fee, 'profit' => $profit, 'weight_lb' => round($wt, 2), 'pieces' => $pieces];
}
