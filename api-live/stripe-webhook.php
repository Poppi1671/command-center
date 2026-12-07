<?php
// Urban Canvas - Stripe webhook (rebuilt Oct 4, 2026)
// Stripe endpoint: https://threadedtruthsapparelco.com/api/stripe-webhook.php
// Events: checkout.session.completed, checkout.session.async_payment_succeeded,
//         checkout.session.expired, charge.refunded, charge.dispute.created
require __DIR__ . '/_lib.php';
// AI Web Solutions payment links (added Oct 22, 2026): tag their sales to the AI Web Solutions store.
function tt_ai_store($o) {
  $ai = ['plink_1UTOlFHt4DUaGumFGAy56oTf', 'plink_1UTOnTHt4DUaGumF4SaSDKjQ', 'plink_1UTOp0Ht4DUaGumFksWQFk86', 'plink_1UTOq9Ht4DUaGumFAiGoiKOY', 'plink_1UTOrGHt4DUaGumFMkwkz9Rg'];
  $p = $o['payment_link'] ?? '';
  if (is_string($p) && in_array($p, $ai, true)) return 'AI Web Solutions';
  return $o['metadata']['store'] ?? '';
}

/* 12/07/2026 audit fix: deliver digital downloads from the webhook, not only when the buyer returns to the thank-you page.
   Uses the same files, lock and link rule as digital.php ?a=thanks, so whichever runs first makes the link and the other reuses it. */
function tt_digital_fulfill(array $s, string $owner): void {
  $DD = tt_data_dir() . '/digital'; if (!is_dir($DD)) return;
  $load = function ($n) use ($DD) { $f = "$DD/$n.json"; if (!is_file($f)) return []; $j = json_decode((string)file_get_contents($f), true); return is_array($j) ? $j : []; };
  $save = function ($n, $v) use ($DD) { $f = "$DD/$n.json"; $t = $f . '.tmp' . getmypid(); file_put_contents($t, json_encode($v, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE)); rename($t, $f); };
  $sid = preg_replace('/[^A-Za-z0-9_]/', '', (string)($s['id'] ?? '')); if ($sid === '') return;
  $email = strtolower((string)($s['customer_details']['email'] ?? ($s['customer_email'] ?? '')));
  $all = $load('products');
  $pids = array_values(array_unique(array_filter(array_map(function ($x) { return preg_replace('/[^a-f0-9]/', '', $x); }, explode(',', (string)($s['metadata']['digital'] ?? ''))))));
  $multi = count($pids) > 1; $fresh = []; $titles = [];
  $h = fopen("$DD/lock", 'c'); flock($h, LOCK_EX);
  try {
    $tok = $load('tokens'); $sales = $load('sales'); $changed = false;
    foreach ($pids as $pid) {
      $p = $all[$pid] ?? null; if (!$p) continue; $titles[] = (string)$p['title'];
      $ref = $multi ? $sid . '|' . $pid : $sid; $k = '';
      foreach ($tok as $kk => $x) if (($x['ref'] ?? '') === $ref) { $k = $kk; break; }
      if ($k !== '') continue;   // already delivered (thank-you page or an earlier webhook retry)
      $k = bin2hex(random_bytes(20));
      $tok[$k] = ['p' => $p['id'], 'email' => $email, 'how' => 'paid', 'ref' => $ref, 'pi' => (string)($s['payment_intent'] ?? ''), 'exp' => time() + 14 * 86400, 'left' => 10, 'at' => time()];
      $sales[] = ['p' => $p['id'], 'title' => $p['title'], 'email' => $email, 'amount' => $multi ? (int)$p['price'] : (int)($s['amount_total'] ?? $p['price']), 'session' => $sid, 'at' => time(), 'via' => 'webhook'];
      $fresh[] = [$p, $k]; $changed = true;
    }
    if ($changed) { $save('tokens', $tok); $save('sales', $sales); }
  } finally { flock($h, LOCK_UN); fclose($h); }
  if (!$fresh) return;
  $base = 'https://threadedtruthsapparelco.com/api/digital.php';
  if ($email !== '') {
    if (count($fresh) === 1) {
      tt_mail($email, 'Your download: ' . $fresh[0][0]['title'], "Thank you!\n\nHere is your download for \"" . $fresh[0][0]['title'] . "\":\n" . $base . '?a=dl&t=' . $fresh[0][1] . "\n\nThe link works for 14 days (up to 10 downloads). Save the file to your device.\n\nQuestions? Just reply to this email.\n\nDr. Robert D. Graham\nExcellence Is A Habit", 'Dr. Robert D. Graham');
    } else {
      $lines = ''; foreach ($fresh as $g) $lines .= '- ' . $g[0]['title'] . ":\n" . $base . '?a=dl&t=' . $g[1] . "\n\n";
      tt_mail($email, 'Your downloads (' . count($fresh) . ' programs)', "Thank you!\n\nHere are your downloads:\n\n" . $lines . "Each link works for 14 days (up to 10 downloads). Save the files to your device.\n\nQuestions? Just reply to this email.\n\nDr. Robert D. Graham\nExcellence Is A Habit", 'Dr. Robert D. Graham');
    }
  }
  $store = (string)($s['metadata']['store'] ?? '') ?: 'DigiVault Creatives';
  tt_mail($owner, 'New digital sale $' . number_format(($s['amount_total'] ?? 0) / 100, 2) . ' · ' . $store, 'Digital order ' . $sid . "\nProducts: " . implode(', ', $titles) . "\nCustomer: " . $email . "\nDownload link emailed automatically: " . ($email !== '' ? 'yes' : 'NO EMAIL ON ORDER - send by hand') . "\nStripe: https://dashboard.stripe.com/payments/" . ($s['payment_intent'] ?? '') . "\n");
}


$secret = tt_cfg('TT_WEBHOOK_SECRET');
if (!$TT_CONFIG_OK || tt_is_placeholder($secret)) tt_json(['error' => 'not configured'], 503); // Stripe retries for 3 days

$payload = file_get_contents('php://input');
$sigHeader = $_SERVER['HTTP_STRIPE_SIGNATURE'] ?? '';

// verify signature (t=..., v1=...)
$t = null; $sigs = [];
foreach (explode(',', $sigHeader) as $part) {
    $kv = explode('=', trim($part), 2);
    if (count($kv) !== 2) continue;
    if ($kv[0] === 't') $t = $kv[1];
    if ($kv[0] === 'v1') $sigs[] = $kv[1];
}
$expected = $t ? hash_hmac('sha256', $t . '.' . $payload, $secret) : '';
$valid = false;
foreach ($sigs as $s) { if (hash_equals($expected, $s)) { $valid = true; break; } }
if (!$valid || abs(time() - (int)$t) > 600) tt_json(['error' => 'bad signature'], 400);

$event = json_decode($payload, true);
$type = $event['type'] ?? '';
$obj = $event['data']['object'] ?? [];
$owner = tt_cfg('TT_NOTIFY_EMAIL');

if ($type === 'checkout.session.completed' || $type === 'checkout.session.async_payment_succeeded') {
    if (($obj['payment_status'] ?? '') !== 'paid') tt_json(['ok' => true, 'note' => 'not paid yet']);
    // 12/07/2026 audit fix: route by checkout type so course and digital sales do not become apparel print orders.
    $md = is_array($obj['metadata'] ?? null) ? $obj['metadata'] : [];
    if (($md['sell'] ?? '') === '1') tt_json(['ok' => true, 'note' => '3GS checkout order: recorded by sell.php / growth_cron']);
    if (($md['kind'] ?? '') === 'academy') {   // 12/07/2026: Academy memberships are recorded by academy.php; never an apparel order
        $cd = $obj['customer_details'] ?? [];
        tt_mail($owner, 'New Blueprint Academy member $' . number_format(($obj['amount_total'] ?? 0) / 100, 2), "A new monthly member paid.\nName: " . ($cd['name'] ?? ($md['first'] ?? '')) . "\nEmail: " . ($cd['email'] ?? '') . "\nThey get access when they reach the welcome page. If they write in, check the Academy members list.\nStripe: https://dashboard.stripe.com/subscriptions/" . (is_string($obj['subscription'] ?? null) ? $obj['subscription'] : '') . "\n");
        tt_json(['ok' => true, 'note' => 'academy membership: recorded by academy.php']);
    }
    if (($md['kind'] ?? '') === 'digital') { tt_digital_fulfill($obj, $owner); tt_json(['ok' => true, 'note' => 'digital order fulfilled']); }
    $sid = $obj['id'];
    $existing = tt_load('orders', $sid);
    $spec = $obj['metadata']['spec'] ?? '';
    $cart = $spec ? tt_load('carts', $spec) : null;
    $cd = $obj['customer_details'] ?? [];
    $shipTo = $obj['collected_information']['shipping_details'] ?? ($obj['shipping_details'] ?? null);
    $order = [
        'id' => $sid,
        'created' => date('c', $obj['created'] ?? time()),
        'paid_at' => date('c'),
        'status' => $existing['status'] ?? 'New',
        'store' => tt_ai_store($obj) ?: 'Threaded Truths',
        'source' => $obj['metadata']['source'] ?? '',
        'test' => ($obj['metadata']['test'] ?? '') === '1',
        'free_mug' => $obj['metadata']['free_mug'] ?? 'no',
        'total' => ($obj['amount_total'] ?? 0) / 100,
        'shipping' => ($obj['total_details']['amount_shipping'] ?? 0) / 100,
        'tax' => ($obj['total_details']['amount_tax'] ?? 0) / 100,
        'customer' => ['name' => $cd['name'] ?? '', 'email' => $cd['email'] ?? '', 'phone' => $cd['phone'] ?? ''],
        'ship_to' => $shipTo,
        'items' => $cart['items'] ?? [],
        'payment_intent' => $obj['payment_intent'] ?? '',
        'spec' => $spec,
    ];
    tt_save('orders', $sid, $order);

    if (!$existing) { // email only once, even if Stripe retries
        $lines = [];
        foreach ($order['items'] as $i) {
            $lines[] = '- ' . $i['qty'] . ' x ' . $i['g'] . ($i['size'] ? ' ' . $i['size'] : '') . ($i['color'] ? ' ' . $i['color'] : '') . ($i['side'] ? ' (' . $i['side'] . ')' : '') . ($i['w'] ? ' "' . $i['w'] . '"' : '') . ($i['r'] ? ' ' . $i['r'] : '') . (!empty($i['art']) ? ' [ARTWORK: ' . $i['art'] . (!empty($i['artrush']) ? ', 24h proof' : '') . ']' : '') . (!empty($i['an']) ? "\n    Customer notes: " . $i['an'] : '');
        }
        if ($order['free_mug'] !== 'no') $lines[] = '- 1 FREE mug (4+ crewnecks)';
        $addr = $shipTo['address'] ?? [];
        $text = "New paid order: $" . number_format($order['total'], 2) . "\n\n" . implode("\n", $lines) .
            "\n\nShip to: " . ($shipTo['name'] ?? '') . ', ' . ($addr['line1'] ?? '') . ' ' . ($addr['line2'] ?? '') . ', ' . ($addr['city'] ?? '') . ', ' . ($addr['state'] ?? '') . ' ' . ($addr['postal_code'] ?? '') .
            "\nCustomer: " . $order['customer']['name'] . ' ' . $order['customer']['email'] . ' ' . $order['customer']['phone'] .
            "\nStripe: https://dashboard.stripe.com/payments/" . $order['payment_intent'] . "\n";
        tt_mail($owner, ($order['test'] ? '[TEST] ' : '') . 'Cha-ching! New Urban Canvas order $' . number_format($order['total'], 2), $text);
        // 12/07/2026 audit fix: confirm the order to the customer (once).
        $ce = $order['customer']['email']; $brand = ($order['store'] === 'Threaded Truths' || $order['store'] === '') ? 'Urban Canvas Co.' : $order['store'];
        if ($ce && filter_var($ce, FILTER_VALIDATE_EMAIL) && !$order['test']) {
            tt_mail($ce, 'Order confirmed - ' . $brand . ' ($' . number_format($order['total'], 2) . ')', "Thank you for your order" . ($order['customer']['name'] ? ', ' . $order['customer']['name'] : '') . "!\n\nWe received your payment of $" . number_format($order['total'], 2) . " and your order is in line for production.\n\n" . implode("\n", $lines) . "\n\nOrder number: " . substr($sid, -10) . "\nWe will email you the tracking number as soon as it ships.\n\nQuestions? Just reply to this email.\n\n" . $brand . "\nExcellence Is A Habit", $brand);
        }
    }
    tt_json(['ok' => true]);
}

if ($type === 'checkout.session.expired') {
    $cd = $obj['customer_details'] ?? [];
    tt_save('abandoned', $obj['id'], ['id' => $obj['id'], 'at' => date('c'), 'spec' => $obj['metadata']['spec'] ?? '', 'total' => ($obj['amount_total'] ?? 0) / 100,
        'store' => tt_ai_store($obj) ?: '', 'email' => $cd['email'] ?? ($obj['customer_email'] ?? ''), 'name' => $cd['name'] ?? '',
        'consent' => $obj['consent']['promotions'] ?? '', 'recovery' => $obj['after_expiration']['recovery']['url'] ?? '']);
    tt_json(['ok' => true]);
}
if ($type === 'charge.refunded') {
    tt_save('refunds', $obj['id'], ['charge' => $obj['id'], 'payment_intent' => $obj['payment_intent'] ?? '', 'amount_refunded' => ($obj['amount_refunded'] ?? 0) / 100, 'at' => date('c')]);
    // 12/07/2026 audit fix: a full refund switches off digital download links bought with this payment.
    $pi = (string)($obj['payment_intent'] ?? ''); $off = 0;
    if ($pi !== '' && !empty($obj['refunded']) && is_dir(tt_data_dir() . '/digital')) {
        $DD = tt_data_dir() . '/digital'; $h = fopen("$DD/lock", 'c'); flock($h, LOCK_EX);
        try { $f = "$DD/tokens.json"; $tk = is_file($f) ? (json_decode((string)file_get_contents($f), true) ?: []) : [];
            foreach ($tk as $k => $x) if (($x['pi'] ?? '') === $pi && (int)($x['left'] ?? 0) > 0) { $tk[$k]['left'] = 0; $tk[$k]['refunded'] = time(); $off++; }
            if ($off) { $tmp = $f . '.tmp' . getmypid(); file_put_contents($tmp, json_encode($tk, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE)); rename($tmp, $f); }
        } finally { flock($h, LOCK_UN); fclose($h); }
    }
    tt_mail($owner, 'Refund issued: $' . number_format(($obj['amount_refunded'] ?? 0) / 100, 2), 'Charge ' . $obj['id'] . ' was refunded.' . ($off ? "\nDigital download links switched off: " . $off : ''));
    tt_json(['ok' => true]);
}
if ($type === 'charge.dispute.created') {
    tt_save('disputes', $obj['id'], ['dispute' => $obj['id'], 'charge' => $obj['charge'] ?? '', 'payment_intent' => $obj['payment_intent'] ?? '', 'amount' => ($obj['amount'] ?? 0) / 100, 'reason' => $obj['reason'] ?? '', 'at' => date('c')]);
    tt_mail($owner, 'ACTION NEEDED: payment dispute $' . number_format(($obj['amount'] ?? 0) / 100, 2), 'A customer disputed a charge. Respond in Stripe: https://dashboard.stripe.com/disputes/' . $obj['id']);
    tt_json(['ok' => true]);
}
tt_json(['ok' => true, 'ignored' => $type]);
