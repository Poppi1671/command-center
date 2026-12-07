<?php
/* Shopify -> Order Desk (12/07/2026).
   Custom apparel carts that check out on Shopify (shopify_checkout.php, tag "custom-order", note "Order ref" = cart id)
   used to stay inside Shopify. This pulls those PAID orders into tt_data/orders/shopify-<id>.json in the same shape the
   Stripe webhook writes, so they show in Orders, the print queue, stock, profit and the calendar.
   Only orders tagged custom-order are imported: Gifts4us dropship sales never reach the print queue.
   Refunds become tt_data/refunds/shopify-<id>.json; cancelled orders are archived. Read-only against Shopify.
   Runs at most every 10 minutes (orders.php GET), or on demand with orders.php?sync=shopify. Never throws. */
if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === 'shopify_orders_lib.php') { http_response_code(404); exit; }
require_once __DIR__ . '/svc_lib.php';

function tt_sho_dir(): string { return dirname(__DIR__, 2) . '/tt_data/companion'; }
function tt_sho_cfg(): array { $p = tt_sho_dir() . '/shopify.json'; $j = is_file($p) ? json_decode((string)file_get_contents($p), true) : []; return is_array($j) ? $j : []; }
function tt_sho_shop_ok(string $s): bool { return (bool)preg_match('/^[a-z0-9][a-z0-9\-]*\.myshopify\.com$/', $s) || (defined('TT_SHO_TEST') && (bool)preg_match('/^127\.0\.0\.1:\d{2,5}$/', $s)); }
function tt_sho_token(array $c): string {
  $t = trim((string)($c['token'] ?? '')); if ($t !== '') return $t;
  foreach (['shopify_tok.json', 'shopify_ck_token.json'] as $f) {           // reuse a still-valid token minted by shopify.php or checkout
    $p = tt_sho_dir() . '/' . $f; $tk = is_file($p) ? json_decode((string)file_get_contents($p), true) : null;
    if (is_array($tk) && !empty($tk['access_token']) && (int)($tk['expires_at'] ?? 0) > time() + 120) return (string)$tk['access_token'];
  }
  if (is_file(__DIR__ . '/shopify_checkout.php')) { require_once __DIR__ . '/shopify_checkout.php'; if (function_exists('tt_shop_ck_token')) return tt_shop_ck_token($c); }
  return '';
}
function tt_sho_gql(array $c, string $tok, string $q, array $v): ?array {
  $base = (strpos((string)$c['shop'], '127.0.0.1:') === 0 ? 'http://' : 'https://') . $c['shop'];
  $ch = curl_init($base . '/admin/api/2025-10/graphql.json');
  curl_setopt_array($ch, [CURLOPT_POST => true, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 8, CURLOPT_CONNECTTIMEOUT => 4,
    CURLOPT_HTTPHEADER => ['Content-Type: application/json', 'X-Shopify-Access-Token: ' . $tok],
    CURLOPT_POSTFIELDS => json_encode(['query' => $q, 'variables' => $v])]);
  $b = curl_exec($ch); $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
  $j = json_decode((string)$b, true);
  return ($code === 200 && is_array($j) && empty($j['errors'])) ? $j : null;
}

/* returns ['ok'=>bool, 'skipped'=>reason] or ['ok'=>true,'new'=>n,'updated'=>n,'seen'=>n] */
function tt_shopify_import_orders(bool $force = false): array {
  try {
    $c = tt_sho_cfg();
    if (!tt_sho_shop_ok((string)($c['shop'] ?? ''))) return ['ok' => false, 'skipped' => 'not_connected'];
    $sp = TTS_DATA . '/shopify'; if (!is_dir($sp)) @mkdir($sp, 0750, true);
    $stF = $sp . '/import_state.json'; $st = is_file($stF) ? (json_decode((string)file_get_contents($stF), true) ?: []) : [];
    if (!$force && (int)($st['at'] ?? 0) > time() - 600) return ['ok' => true, 'skipped' => 'recent', 'at' => (int)$st['at']];
    $st['at'] = time(); @file_put_contents($stF, json_encode($st), LOCK_EX);   // claim the run first so parallel loads don't stack up
    $tok = tt_sho_token($c); if ($tok === '') return ['ok' => false, 'skipped' => 'no_token'];
    $since = date('Y-m-d', time() - 60 * 86400);
    $q = 'query($q:String!){ orders(first:50, query:$q, sortKey:CREATED_AT, reverse:true){ edges{ node{ id name createdAt cancelledAt displayFinancialStatus email phone tags
      totalPriceSet{shopMoney{amount}} totalShippingPriceSet{shopMoney{amount}} totalRefundedSet{shopMoney{amount}}
      customAttributes{key value} customer{firstName lastName email phone}
      shippingAddress{name address1 address2 city provinceCode zip countryCodeV2} } } } }';
    $j = tt_sho_gql($c, $tok, $q, ['q' => 'tag:custom-order created_at:>=' . $since]);
    if ($j === null) { $st['err'] = 'shopify_api'; @file_put_contents($stF, json_encode($st), LOCK_EX); return ['ok' => false, 'skipped' => 'shopify_api']; }
    $od = TTS_DATA . '/orders'; $rd = TTS_DATA . '/refunds';
    foreach ([$od, $rd] as $d) if (!is_dir($d)) @mkdir($d, 0750, true);
    $new = 0; $upd = 0; $seen = 0; $cancel = [];
    foreach (($j['data']['orders']['edges'] ?? []) as $e) {
      $n = $e['node'] ?? null; if (!is_array($n)) continue;
      if (!in_array('custom-order', array_map('strtolower', (array)($n['tags'] ?? [])), true)) continue;
      $fin = strtoupper((string)($n['displayFinancialStatus'] ?? ''));
      if (!in_array($fin, ['PAID', 'PARTIALLY_REFUNDED', 'REFUNDED'], true)) continue;   // unpaid drafts / pending never reach the print queue
      $num = preg_replace('/\D/', '', (string)substr((string)($n['id'] ?? ''), strrpos((string)($n['id'] ?? ''), '/') + 1)); if ($num === '') continue;
      $seen++;
      $key = 'shopify_' . $num; $f = $od . '/shopify-' . $num . '.json';
      $attr = []; foreach ((array)($n['customAttributes'] ?? []) as $a) if (is_array($a)) $attr[(string)($a['key'] ?? '')] = (string)($a['value'] ?? '');
      $cu = is_array($n['customer'] ?? null) ? $n['customer'] : [];
      $sa = is_array($n['shippingAddress'] ?? null) ? $n['shippingAddress'] : [];
      $spec = preg_match('/^cart_[a-f0-9]{16}$/', $attr['Order ref'] ?? '') ? $attr['Order ref'] : '';
      $rec = ['id' => $key, 'source' => 'shopify', 'shopify_name' => (string)($n['name'] ?? ''), 'shopify_id' => $num,
        'paid_at' => (string)($n['createdAt'] ?? ''), 'created' => (string)($n['createdAt'] ?? ''),
        'store' => mb_substr((string)($attr['Store'] ?? 'Shopify'), 0, 80),
        'total' => round((float)($n['totalPriceSet']['shopMoney']['amount'] ?? 0), 2),
        'shipping' => round((float)($n['totalShippingPriceSet']['shopMoney']['amount'] ?? 0), 2),
        'spec' => $spec, 'payment_intent' => $key,
        'customer' => ['name' => trim(($cu['firstName'] ?? '') . ' ' . ($cu['lastName'] ?? '')) ?: (string)($sa['name'] ?? ''),
          'email' => (string)($n['email'] ?? ($cu['email'] ?? '')), 'phone' => (string)($n['phone'] ?? ($cu['phone'] ?? ''))],
        'ship_to' => $sa ? ['name' => (string)($sa['name'] ?? ''), 'address' => ['line1' => (string)($sa['address1'] ?? ''), 'line2' => (string)($sa['address2'] ?? ''),
          'city' => (string)($sa['city'] ?? ''), 'state' => (string)($sa['provinceCode'] ?? ''), 'postal_code' => (string)($sa['zip'] ?? ''), 'country' => (string)($sa['countryCodeV2'] ?? '')]] : null];
      $old = is_file($f) ? json_decode((string)file_get_contents($f), true) : null;
      if (!is_array($old)) { @file_put_contents($f, json_encode($rec, JSON_UNESCAPED_SLASHES), LOCK_EX); $new++; }
      elseif (($old['total'] ?? null) != $rec['total'] || ($old['store'] ?? '') !== $rec['store']) { @file_put_contents($f, json_encode($rec, JSON_UNESCAPED_SLASHES), LOCK_EX); $upd++; }
      $ref = round((float)($n['totalRefundedSet']['shopMoney']['amount'] ?? 0), 2); $rf = $rd . '/shopify-' . $num . '.json';
      if ($ref > 0) @file_put_contents($rf, json_encode(['payment_intent' => $key, 'amount_refunded' => $ref, 'source' => 'shopify'], JSON_UNESCAPED_SLASHES), LOCK_EX);
      elseif (is_file($rf)) @unlink($rf);
      if (!empty($n['cancelledAt'])) $cancel[] = $key;
    }
    if ($cancel) tt_update('order_status.json', function ($d) use ($cancel) { if (!is_array($d)) $d = []; foreach ($cancel as $k) if (!isset($d[$k]) || in_array($d[$k]['status'] ?? '', ['new', 'approved'], true)) $d[$k] = ['status' => 'archived', 'at' => time()]; return ['data' => $d]; });
    $st['err'] = ''; $st['last'] = ['new' => $new, 'updated' => $upd, 'seen' => $seen]; @file_put_contents($stF, json_encode($st), LOCK_EX);
    return ['ok' => true, 'new' => $new, 'updated' => $upd, 'seen' => $seen];
  } catch (\Throwable $e) { error_log('TT shopify import: ' . $e->getMessage()); return ['ok' => false, 'skipped' => 'error']; }
}
