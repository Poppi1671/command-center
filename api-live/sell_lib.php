<?php
/* 3GS Checkout engine (11/27/2026). Our own SamCart-style system.
   Products, checkouts (Express, Full-page, Slide-out, Embedded), order bumps, one-click upsells/downsells,
   one-time / payment plan / subscription / free trial / pay-what-you-want pricing, coupons, affiliates,
   automatic delivery, Customer Hub, cart recovery and analytics.
   Payments: Stripe (cards, Apple Pay, Google Pay, Cash App Pay, Link, Affirm/Afterpay where allowed). Money goes to your Stripe.
   Data: tt_data/sell/ (never web-reachable). Shared by api/sell.php (web) and api/growth_cron.php (every 15 min). */
if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === 'sell_lib.php') { http_response_code(404); exit; }
require_once __DIR__ . '/svc_lib.php';
date_default_timezone_set('America/New_York');

const SL_BRAND = ['name' => "3GS", 'navy' => '#142A4F', 'gold' => '#C9A227'];
const SL_TYPES = ['digital' => 'Digital download', 'course' => 'Course', 'membership' => 'Membership', 'service' => 'Coaching / service', 'event' => 'Webinar / event', 'physical' => 'Physical product'];
const SL_STRUCT = ['one_time' => 'One-time', 'plan' => 'Payment plan', 'subscription' => 'Subscription', 'pwyw' => 'Pay what you want'];
const SL_TEMPLATES = ['express' => 'Express', 'full' => 'Full-page', 'slideout' => 'Slide-out', 'embedded' => 'Embedded'];
const SL_MAILER = '/home/u732570899/domains/3gswebsolutions.com/public_html/api/th-mailer.php';
const SL_ADDRESS = "3G's Built By Faith · 6043 U.S. Highway 17-92 North, Suite 184 · Davenport, FL 33896";

function sl_dir(string $sub = ''): string { $d = TTS_DATA . '/sell' . ($sub !== '' ? '/' . $sub : ''); if (!is_dir($d)) @mkdir($d, 0750, true); return $d; }
function sl_load(string $n, $def = []) { $f = sl_dir() . "/$n.json"; if (!is_file($f)) return $def; $j = json_decode((string)file_get_contents($f), true); return is_array($j) ? $j : $def; }
function sl_save(string $n, $v): void { $f = sl_dir() . "/$n.json"; $t = $f . '.tmp' . getmypid(); file_put_contents($t, json_encode($v, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT)); rename($t, $f); }
/** Read-modify-write one store under a lock. $fn gets the data and returns [newData, result]. */
function sl_tx(string $n, callable $fn) {
  $h = fopen(sl_dir() . "/$n.lock", 'c'); flock($h, LOCK_EX);
  try { [$d, $r] = $fn(sl_load($n)); sl_save($n, $d); return $r; } finally { flock($h, LOCK_UN); fclose($h); }
}
function sl_id(int $n = 6): string { return bin2hex(random_bytes($n)); }
function sl_h($s): string { return htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8'); }
function sl_money(int $c): string { return '$' . number_format($c / 100, 2); }
function sl_site(): string { return function_exists('tt_site') ? tt_site() : 'https://threadedtruthsapparelco.com'; }
function sl_pay_url(string $slug, array $q = []): string { return sl_site() . '/pay/?p=' . rawurlencode($slug) . ($q ? '&' . http_build_query($q) : ''); }
function sl_slug(string $s): string { $s = strtolower(trim(preg_replace('/[^A-Za-z0-9]+/', '-', $s), '-')); return substr($s, 0, 48) ?: 'product'; }
function sl_cents($v): int { return max(0, (int)round(((float)$v) * 100)); }
function sl_email_ok(string $e): bool { return filter_var($e, FILTER_VALIDATE_EMAIL) !== false && strlen($e) <= 160; }

/* ---------------- checkout designer ---------------- */
const SL_THEMES = ['navy' => '3GS Navy', 'gold' => 'Royal Gold', 'light' => 'Clean Light', 'dark' => 'Dark Luxe', 'faith' => 'Built By Faith', 'minimal' => 'Minimal White', 'bold' => 'Bold Launch'];
const SL_FONTS = ['georgia' => 'Georgia (classic)', 'playfair' => 'Playfair (elegant)', 'inter' => 'Inter (modern)', 'montserrat' => 'Montserrat (bold)', 'merriweather' => 'Merriweather (book)'];
const SL_BADGES = ['ssl' => '🔒 256-bit SSL', 'guarantee' => '🛡 Guarantee', 'instant' => '⚡ Instant access', 'secure' => '✅ Secure payment', 'support' => '💬 Real human support', 'private' => '🙈 Your info stays private'];
function sl_design_defaults(): array {
  return ['theme' => 'navy', 'logo' => '', 'accent' => '#C9A227', 'header' => '#142A4F', 'font' => 'georgia', 'layout' => 'right', 'button_text' => '', 'headline' => '',
    'countdown_until' => '', 'countdown_text' => 'This price ends in', 'scarcity' => '', 'badges' => ['ssl', 'guarantee', 'instant'], 'fields' => [], 'show_wallets' => true];
}
function sl_hex(string $v, string $def): string { return preg_match('/^#[0-9a-fA-F]{6}$/', trim($v)) ? strtoupper(trim($v)) : $def; }
function sl_clean_design(array $in): array {
  $d = sl_design_defaults();
  return ['theme' => isset(SL_THEMES[$in['theme'] ?? '']) ? $in['theme'] : $d['theme'], 'logo' => filter_var($in['logo'] ?? '', FILTER_VALIDATE_URL) ?: '',
    'accent' => sl_hex((string)($in['accent'] ?? ''), $d['accent']), 'header' => sl_hex((string)($in['header'] ?? ''), $d['header']),
    'font' => isset(SL_FONTS[$in['font'] ?? '']) ? $in['font'] : $d['font'], 'layout' => ($in['layout'] ?? '') === 'left' ? 'left' : 'right',
    'button_text' => tt_clean($in['button_text'] ?? '', 40), 'headline' => tt_clean($in['headline'] ?? '', 140),
    'countdown_until' => preg_match('/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/', (string)($in['countdown_until'] ?? '')) ? substr((string)$in['countdown_until'], 0, 16) : '',
    'countdown_text' => tt_clean($in['countdown_text'] ?? $d['countdown_text'], 60), 'scarcity' => tt_clean($in['scarcity'] ?? '', 120),
    'badges' => array_values(array_filter((array)($in['badges'] ?? []), fn($b) => is_string($b) && isset(SL_BADGES[$b]))),
    'fields' => array_values(array_slice(array_filter(array_map(fn($f) => ['label' => tt_clean($f['label'] ?? '', 80), 'required' => !empty($f['required'])], (array)($in['fields'] ?? [])), fn($f) => $f['label'] !== ''), 0, 6)),
    'show_wallets' => !array_key_exists('show_wallets', $in) || !empty($in['show_wallets'])];
}

/* ---------------- products ---------------- */
function sl_product_defaults(): array {
  return ['id' => '', 'slug' => '', 'name' => '', 'tagline' => '', 'description' => '', 'bullets' => [], 'image' => '', 'type' => 'digital',
    'brand' => "3GS", 'active' => false, 'template' => 'full',
    'price' => ['structure' => 'one_time', 'amount' => 0, 'plan_count' => 3, 'interval' => 'month', 'trial_days' => 0, 'pwyw_min' => 0, 'compare_at' => 0, 'setup' => 0],
    'bump' => ['on' => false, 'title' => '', 'text' => '', 'amount' => 0],
    'upsell' => ['on' => false, 'title' => '', 'text' => '', 'amount' => 0, 'image' => '', 'delivery_url' => '',
                 'down_on' => false, 'down_title' => '', 'down_text' => '', 'down_amount' => 0],
    'delivery' => ['kind' => 'link', 'url' => '', 'file' => '', 'note' => ''],
    'thanks' => 'Thank you! Your order is confirmed. Check your email for your receipt and access.',
    'guarantee' => '30-day money-back guarantee', 'testimonials' => [], 'collect_phone' => false, 'collect_address' => false,
    'sms_optin' => true, 'calendar_url' => '', 'created' => 0, 'updated' => 0,
    'design' => sl_design_defaults()];
}
function sl_products(): array { return sl_load('products'); }
function sl_product_by_slug(string $slug): ?array { foreach (sl_products() as $p) if (($p['slug'] ?? '') === $slug) return array_replace_recursive(sl_product_defaults(), $p); return null; }
function sl_product(string $id): ?array { $all = sl_products(); return isset($all[$id]) ? array_replace_recursive(sl_product_defaults(), $all[$id]) : null; }
/** The numbers a buyer sees, computed only on the server. */
function sl_price_label(array $p): string {
  $pr = $p['price']; $a = (int)$pr['amount'];
  switch ($pr['structure']) {
    case 'plan': return (int)$pr['plan_count'] . ' payments of ' . sl_money($a);
    case 'subscription': $t = sl_money($a) . '/' . ($pr['interval'] === 'year' ? 'year' : ($pr['interval'] === 'week' ? 'week' : 'month')); $t = (int)($pr['setup'] ?? 0) > 0 ? sl_money((int)$pr['setup']) . ' setup + ' . $t : $t; return (int)$pr['trial_days'] > 0 ? (int)$pr['trial_days'] . '-day free trial, then ' . $t : $t;
    case 'pwyw': return 'Pay what you want' . ((int)$pr['pwyw_min'] > 0 ? ' (from ' . sl_money((int)$pr['pwyw_min']) . ')' : '');
    default: return sl_money($a);
  }
}
function sl_public_product(array $p): array {
  return ['slug' => $p['slug'], 'name' => $p['name'], 'tagline' => $p['tagline'], 'description' => $p['description'], 'bullets' => array_values($p['bullets']),
    'image' => $p['image'], 'type' => $p['type'], 'brand' => $p['brand'], 'template' => $p['template'],
    'price' => ['structure' => $p['price']['structure'], 'amount' => (int)$p['price']['amount'], 'plan_count' => (int)$p['price']['plan_count'], 'interval' => $p['price']['interval'],
      'trial_days' => (int)$p['price']['trial_days'], 'pwyw_min' => (int)$p['price']['pwyw_min'], 'compare_at' => (int)$p['price']['compare_at'], 'setup' => (int)($p['price']['setup'] ?? 0), 'label' => sl_price_label($p)],
    'bump' => $p['bump']['on'] ? ['title' => $p['bump']['title'], 'text' => $p['bump']['text'], 'amount' => (int)$p['bump']['amount']] : null,
    'guarantee' => $p['guarantee'], 'testimonials' => array_values($p['testimonials']), 'collect_phone' => !empty($p['collect_phone']),
    'collect_address' => !empty($p['collect_address']), 'sms_optin' => !empty($p['sms_optin']), 'calendar_url' => (string)$p['calendar_url'],
    'design' => array_replace(sl_design_defaults(), (array)($p['design'] ?? [])), 'badge_labels' => SL_BADGES];
}

/* ---------------- coupons & affiliates ---------------- */
function sl_coupon(string $code): ?array {
  $code = strtoupper(trim($code)); if ($code === '') return null;
  $c = sl_load('coupons')[$code] ?? null; if (!$c || empty($c['active'])) return null;
  if (!empty($c['expires']) && strtotime($c['expires'] . ' 23:59:59') < time()) return null;
  if ((int)($c['max_uses'] ?? 0) > 0 && (int)($c['uses'] ?? 0) >= (int)$c['max_uses']) return null;
  return $c + ['code' => $code];
}
function sl_apply_coupon(int $cents, ?array $c, string $productId): int {
  if (!$c) return $cents;
  if (!empty($c['products']) && !in_array($productId, (array)$c['products'], true)) return $cents;
  $off = ($c['kind'] ?? 'pct') === 'pct' ? (int)round($cents * min(100, max(0, (float)$c['amount'])) / 100) : sl_cents($c['amount']);
  return max(0, $cents - $off);
}
function sl_affiliate(string $code): ?array { $code = strtolower(preg_replace('/[^a-z0-9_-]/i', '', $code)); if ($code === '') return null; $a = sl_load('affiliates')[$code] ?? null; return ($a && !empty($a['active'])) ? $a + ['code' => $code] : null; }

/* ---------------- Stripe ---------------- */
function sl_stripe(string $method, string $path, array $params = [], string $idem = ''): array {   // 12/07/2026: optional Idempotency-Key
  $key = defined('TT_STRIPE_KEY') ? TT_STRIPE_KEY : (string)tt_c('TT_STRIPE_KEY', '');
  $base = defined('TT_STRIPE_API') ? TT_STRIPE_API : 'https://api.stripe.com';      // only changed for local tests
  if ($key === '' || tt_placeholder($key)) return [0, ['error' => ['message' => 'Stripe is not connected.']]];
  $ch = curl_init(); $url = $base . $path;
  $o = [CURLOPT_RETURNTRANSFER => true, CURLOPT_USERPWD => $key . ':', CURLOPT_TIMEOUT => 30, CURLOPT_HTTPHEADER => array_merge(['Stripe-Version: 2024-06-20'], $idem !== '' ? ['Idempotency-Key: ' . $idem] : [])];
  if ($method === 'POST') { $o[CURLOPT_POST] = true; $o[CURLOPT_POSTFIELDS] = http_build_query($params); }
  elseif ($params) $url .= '?' . http_build_query($params);
  $o[CURLOPT_URL] = $url; curl_setopt_array($ch, $o);
  $b = curl_exec($ch); $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
  return [$code, $b === false ? ['error' => ['message' => 'Network error']] : (json_decode((string)$b, true) ?: [])];
}
function sl_pk(): string { $k = (string)(sl_load('settings')['pk'] ?? (defined('TT_STRIPE_PK') ? TT_STRIPE_PK : '')); return preg_match('/^pk_(live|test)_[A-Za-z0-9]{20,}$/', $k) ? $k : ''; }
function sl_interval(string $i): string { return in_array($i, ['week', 'month', 'year'], true) ? $i : 'month'; }

/**
 * Start a checkout: server prices everything, saves an "attempt" (used for cart recovery), returns the Stripe URL.
 * $in: email, name, phone, sms_ok, bump(bool), coupon, amount (pwyw, dollars), ref (affiliate), src, template
 */
function sl_start(array $p, array $in): array {
  $email = strtolower(trim((string)($in['email'] ?? '')));
  if (!sl_email_ok($email)) return ['ok' => false, 'err' => 'Please enter a valid email.'];
  $name = tt_clean($in['name'] ?? '', 80); $phone = tt_clean($in['phone'] ?? '', 30);
  $pr = $p['price']; $st = $pr['structure'];
  $base = (int)$pr['amount'];
  if ($st === 'pwyw') { $base = sl_cents($in['amount'] ?? 0); if ($base < max(50, (int)$pr['pwyw_min'])) return ['ok' => false, 'err' => 'Please enter at least ' . sl_money(max(50, (int)$pr['pwyw_min'])) . '.']; }
  if ($base < 50 && !($st === 'subscription' && (int)$pr['trial_days'] > 0)) return ['ok' => false, 'err' => 'This product is not priced yet.'];
  $coupon = sl_coupon((string)($in['coupon'] ?? '')); if (($in['coupon'] ?? '') !== '' && !$coupon) return ['ok' => false, 'err' => 'That coupon code is not valid.'];
  $unit = sl_apply_coupon($base, $coupon, $p['id']);
  $bump = !empty($in['bump']) && $p['bump']['on'] && (int)$p['bump']['amount'] >= 50;
  $answers = []; foreach ((array)($p['design']['fields'] ?? []) as $i => $f) { $v = tt_clean(((array)($in['answers'] ?? []))[$i] ?? '', 200); if ($f['required'] && $v === '') return ['ok' => false, 'err' => 'Please answer: ' . $f['label']]; if ($v !== '') $answers[$f['label']] = $v; }
  $aff = sl_affiliate((string)($in['ref'] ?? ''));
  $aid = 'ck_' . sl_id(8);
  $back = sl_site() . '/pay/thanks.html?a=' . $aid . '&s={CHECKOUT_SESSION_ID}';
  $cancel = sl_pay_url($p['slug'], ['back' => 1]);
  $embedded = !empty($in['embedded']) && sl_pk() !== '';
  $q = ($embedded ? ['ui_mode' => 'embedded', 'return_url' => $back] : ['success_url' => $back, 'cancel_url' => $cancel]) + ['customer_email' => $email, 'client_reference_id' => $aid,
        'metadata[sell]' => '1', 'metadata[attempt]' => $aid, 'metadata[product]' => $p['id'], 'allow_promotion_codes' => 'false',
        'billing_address_collection' => !empty($p['collect_address']) || $p['type'] === 'physical' ? 'required' : 'auto'];
  if ($p['type'] === 'physical') $q['shipping_address_collection[allowed_countries][0]'] = 'US';
  $li = 0;
  if ($st === 'one_time' || $st === 'pwyw') {
    $q['mode'] = 'payment'; $q['customer_creation'] = 'always';
    $q["line_items[$li][quantity]"] = 1; $q["line_items[$li][price_data][currency]"] = 'usd'; $q["line_items[$li][price_data][unit_amount]"] = $unit; $q["line_items[$li][price_data][product_data][name]"] = $p['name']; $li++;
    if ($p['upsell']['on']) $q['payment_intent_data[setup_future_usage]'] = 'off_session';      // lets the one-click upsell charge the same card
    $q['payment_intent_data[metadata][sell]'] = '1'; $q['payment_intent_data[metadata][attempt]'] = $aid;
  } else {
    $q['mode'] = 'subscription';
    $iv = $st === 'plan' ? 'month' : sl_interval($pr['interval']);
    $q["line_items[$li][quantity]"] = 1; $q["line_items[$li][price_data][currency]"] = 'usd'; $q["line_items[$li][price_data][unit_amount]"] = $unit;
    $q["line_items[$li][price_data][recurring][interval]"] = $iv; $q["line_items[$li][price_data][product_data][name]"] = $p['name'] . ($st === 'plan' ? ' (' . (int)$pr['plan_count'] . ' payments)' : ''); $li++;
    if ($st === 'subscription' && (int)$pr['trial_days'] > 0) $q['subscription_data[trial_period_days]'] = min(90, (int)$pr['trial_days']);
    if ($st === 'subscription' && (int)($pr['setup'] ?? 0) >= 50) { $q["line_items[$li][quantity]"] = 1; $q["line_items[$li][price_data][currency]"] = 'usd'; $q["line_items[$li][price_data][unit_amount]"] = (int)$pr['setup']; $q["line_items[$li][price_data][product_data][name]"] = $p['name'] . ' (one-time setup)'; $li++; }
    $q['subscription_data[metadata][sell]'] = '1'; $q['subscription_data[metadata][attempt]'] = $aid;
    if ($st === 'plan') $q['subscription_data[metadata][plan_count]'] = (int)$pr['plan_count'];
  }
  if ($bump) { $q["line_items[$li][quantity]"] = 1; $q["line_items[$li][price_data][currency]"] = 'usd'; $q["line_items[$li][price_data][unit_amount]"] = (int)$p['bump']['amount']; $q["line_items[$li][price_data][product_data][name]"] = $p['bump']['title'] ?: 'Add-on'; $li++; }
  [$code, $s] = sl_stripe('POST', '/v1/checkout/sessions', $q);
  if ($code !== 200 || (empty($s['url']) && empty($s['client_secret']))) return ['ok' => false, 'err' => 'Checkout could not start. Please try again in a minute.', 'why' => $s['error']['message'] ?? ''];
  $att = ['id' => $aid, 'session' => $s['id'], 'product' => $p['id'], 'slug' => $p['slug'], 'email' => $email, 'name' => $name, 'phone' => $phone,
    'sms_ok' => !empty($in['sms_ok']) && $phone !== '', 'sms_consent' => !empty($in['sms_ok']) ? 'Checked the text box at checkout: "Text me order updates and offers. Msg & data rates may apply. Reply STOP to stop."' : '',
    'bump' => $bump, 'answers' => $answers, 'coupon' => $coupon['code'] ?? '', 'ref' => $aff['code'] ?? '', 'src' => tt_clean($in['src'] ?? '', 40), 'template' => tt_clean($in['template'] ?? '', 12),
    'amount' => $unit + ($bump ? (int)$p['bump']['amount'] : 0) + ($st === 'subscription' ? (int)($pr['setup'] ?? 0) : 0), 'base' => $base, 'structure' => $st, 'mode' => $q['mode'],
    'status' => 'open', 'created' => time(), 'recover' => [], 'url' => (string)($s['url'] ?? '')];
  sl_tx('attempts', function ($d) use ($att) { $d[$att['id']] = $att; return [$d, true]; });
  return ['ok' => true, 'url' => (string)($s['url'] ?? ''), 'client_secret' => $embedded ? (string)$s['client_secret'] : '', 'attempt' => $aid];
}

/**
 * Check one attempt with Stripe; when paid, record the order and deliver (once). Safe to call many times.
 * Returns the order or null.
 */
function sl_reconcile(string $aid): ?array {
  $att = sl_load('attempts')[$aid] ?? null; if (!$att) return null;
  $orders = sl_load('orders'); if (isset($orders[$aid])) return $orders[$aid];
  [$code, $s] = sl_stripe('GET', '/v1/checkout/sessions/' . rawurlencode($att['session']), ['expand' => ['payment_intent', 'subscription']]);
  if ($code !== 200) return null;
  $paid = ($s['payment_status'] ?? '') === 'paid' || (($s['status'] ?? '') === 'complete' && ($s['mode'] ?? '') === 'subscription');
  if (!$paid) { if (($s['status'] ?? '') === 'expired') sl_tx('attempts', function ($d) use ($aid) { if (isset($d[$aid]) && $d[$aid]['status'] === 'open') $d[$aid]['status'] = 'expired'; return [$d, true]; }); return null; }
  $p = sl_product($att['product']) ?? sl_product_defaults();
  $pi = is_array($s['payment_intent'] ?? null) ? $s['payment_intent'] : null; $sub = is_array($s['subscription'] ?? null) ? $s['subscription'] : null;
  // payment plan: stop after N payments
  if ($sub && $att['structure'] === 'plan' && empty($sub['cancel_at'])) {
    $n = max(1, (int)($p['price']['plan_count'] ?? 3)); $start = (int)($sub['current_period_start'] ?? time());
    sl_stripe('POST', '/v1/subscriptions/' . rawurlencode($sub['id']), ['cancel_at' => strtotime('+' . $n . ' months', $start) - 3600]);
  }
  $o = ['id' => $aid, 'number' => strtoupper('3G-' . date('ymd') . '-' . substr($aid, -4)), 'product' => $att['product'], 'name_p' => $p['name'], 'email' => $att['email'],
    'name' => $att['name'] ?: (string)($s['customer_details']['name'] ?? ''), 'phone' => $att['phone'], 'total' => (int)($s['amount_total'] ?? $att['amount']),
    'base' => (int)$att['base'], 'bump' => $att['bump'], 'bump_amount' => $att['bump'] ? (int)$p['bump']['amount'] : 0, 'coupon' => $att['coupon'], 'ref' => $att['ref'],
    'structure' => $att['structure'], 'session' => $s['id'], 'customer' => (string)($s['customer'] ?? ''), 'pi' => $pi['id'] ?? '', 'pm' => $pi['payment_method'] ?? '',
    'subscription' => $sub['id'] ?? '', 'sub_status' => $sub['status'] ?? '', 'src' => $att['src'], 'template' => $att['template'],
    'answers' => (array)($att['answers'] ?? []), 'upsell' => null, 'downsell' => null, 'refunded' => false, 'at' => time(), 'recovered' => !empty($att['recover']), 'sms_ok' => $att['sms_ok']];
  $saved = sl_tx('orders', function ($d) use ($o) { if (isset($d[$o['id']])) return [$d, false]; $d[$o['id']] = $o; return [$d, true]; });
  if (!$saved) return sl_load('orders')[$aid] ?? $o;
  sl_tx('attempts', function ($d) use ($aid) { if (isset($d[$aid])) $d[$aid]['status'] = 'paid'; return [$d, true]; });
  if ($o['coupon'] !== '') sl_tx('coupons', function ($d) use ($o) { if (isset($d[$o['coupon']])) $d[$o['coupon']]['uses'] = (int)($d[$o['coupon']]['uses'] ?? 0) + 1; return [$d, true]; });
  sl_deliver($o, $p);
  if (function_exists('rc_on_purchase')) rc_on_purchase($o, $p, $att);
  return $o;
}

/* ---------------- delivery ---------------- */
function sl_token(array $o, string $what = 'main'): string {
  return sl_tx('tokens', function ($d) use ($o, $what) {
    foreach ($d as $k => $t) if ($t['order'] === $o['id'] && $t['what'] === $what) return [$d, $k];
    $k = sl_id(20); $d[$k] = ['order' => $o['id'], 'what' => $what, 'email' => $o['email'], 'exp' => time() + 30 * 86400, 'left' => 20, 'at' => time()]; return [$d, $k];
  });
}
function sl_access_url(array $o, string $what = 'main'): string { return sl_site() . '/api/sell.php?a=get&t=' . sl_token($o, $what); }
function sl_hub_url(): string { return sl_site() . '/pay/hub.html'; }

/** Branded email (navy header, white body, Georgia headline, one gold button). Used by Checkout and Reach. */
function sl_email_html(string $headline, string $bodyHtml, string $btnText = '', string $btnUrl = '', string $brand = '3GS', string $foot = ''): string {
  $btn = $btnText !== '' && $btnUrl !== '' ? '<tr><td style="padding:8px 32px 28px"><a href="' . sl_h($btnUrl) . '" style="display:inline-block;background:#C9A227;color:#142A4F;font:700 17px Arial,sans-serif;text-decoration:none;padding:15px 30px;border-radius:8px">' . sl_h($btnText) . '</a></td></tr>' : '';
  return '<!doctype html><html><body style="margin:0;background:#EEF1F6"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#EEF1F6;padding:24px 0"><tr><td align="center">'
    . '<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#fff;border-radius:12px;overflow:hidden">'
    . '<tr><td style="background:#142A4F;padding:20px 32px;font:700 20px Georgia,serif;color:#fff;letter-spacing:.04em">' . sl_h($brand) . '<span style="display:block;height:3px;width:56px;background:#C9A227;margin-top:10px"></span></td></tr>'
    . '<tr><td style="padding:28px 32px 6px;font:700 26px/1.25 Georgia,serif;color:#142A4F">' . sl_h($headline) . '</td></tr>'
    . '<tr><td style="padding:8px 32px 14px;font:16px/1.6 Arial,sans-serif;color:#24324a">' . $bodyHtml . '</td></tr>' . $btn
    . '<tr><td style="padding:18px 32px 26px;border-top:1px solid #E3E7EE;font:12px/1.6 Arial,sans-serif;color:#6b7790">' . $foot . sl_h(SL_ADDRESS) . '</td></tr>'
    . '</table></td></tr></table></body></html>';
}
function sl_send(string $to, string $subject, string $text, string $html = '', string $from = "3GS"): bool {
  if (defined('SL_MAIL_LOG') && SL_MAIL_LOG !== '') { @file_put_contents(SL_MAIL_LOG, json_encode(['to' => $to, 'subject' => $subject, 'text' => $text, 'html' => $html], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) . "\n", FILE_APPEND); return true; }   // tests only
  if (!is_file(SL_MAILER)) return function_exists('tt_mail') ? tt_mail($to, $subject, $text) : false;
  require_once SL_MAILER;
  return th_api_mail($to, $subject, $text, $from, $html);
}
function sl_deliver(array $o, array $p): void {
  $first = trim(explode(' ', (string)$o['name'])[0] ?? '') ?: 'there';
  $access = in_array($p['delivery']['kind'], ['link', 'file'], true) && ($p['delivery']['url'] !== '' || $p['delivery']['file'] !== '') ? sl_access_url($o) : '';
  $lines = [sl_h($p['name']) . ': ' . sl_money((int)$o['base'])];
  if ($o['bump']) $lines[] = sl_h($p['bump']['title']) . ': ' . sl_money((int)$o['bump_amount']);
  $body = '<p>Hi ' . sl_h($first) . ',</p><p>Your order <b>' . sl_h($o['number']) . '</b> is confirmed.</p><p>' . implode('<br>', $lines) . '<br><b>Total: ' . sl_money((int)$o['total']) . '</b>'
    . ($o['structure'] === 'plan' ? '<br>Payment plan: ' . sl_h(sl_price_label($p)) : '') . ($o['structure'] === 'subscription' ? '<br>Subscription: ' . sl_h(sl_price_label($p)) : '') . '</p>'
    . ($p['delivery']['note'] !== '' ? '<p>' . nl2br(sl_h($p['delivery']['note'])) . '</p>' : '')
    . '<p>Everything you buy is always in your <a href="' . sl_h(sl_hub_url()) . '">Customer Hub</a>.</p>';
  $text = "Hi $first,\n\nYour order {$o['number']} is confirmed. Total: " . sl_money((int)$o['total']) . "\n" . ($access !== '' ? "\nGet it here: $access\n" : '') . "\nCustomer Hub: " . sl_hub_url() . "\n\n" . SL_ADDRESS;
  sl_send($o['email'], 'Your order is confirmed: ' . $p['name'], $text, sl_email_html('You\'re in. Thank you!', $body, $access !== '' ? 'Get your ' . ($p['type'] === 'course' ? 'course' : 'access') : '', $access, $p['brand'] ?: '3GS'));
  // tell Robert (cha-ching email)
  $note = 'New sale: ' . sl_money((int)$o['total']) . ' · ' . $p['name'];
  sl_send('robert.graham1671@gmail.com', '💰 ' . $note, $note . "\nCustomer: {$o['name']} <{$o['email']}>\nOrder: {$o['number']}" . ($o['ref'] ? "\nAffiliate: {$o['ref']}" : '') . implode('', array_map(fn($k, $v) => "\n$k: $v", array_keys((array)$o['answers']), (array)$o['answers'])) . ($o['recovered'] ? "\nRecovered by cart-recovery email" : '') . "\n\nCommand Center: " . sl_site() . '/desk/checkout.html');
}

/* ---------------- one-click upsell / downsell ---------------- */
function sl_upsell(string $aid, string $which): array {
  $o = sl_load('orders')[$aid] ?? null; if (!$o) return ['ok' => false, 'err' => 'Order not found.'];
  $p = sl_product($o['product']); if (!$p || !$p['upsell']['on']) return ['ok' => false, 'err' => 'No offer.'];
  $isDown = $which === 'down'; if ($isDown && !$p['upsell']['down_on']) return ['ok' => false, 'err' => 'No offer.'];
  /* 12/07/2026 audit fix: the one-click offer only works for 2 hours after the purchase, never on a refunded order, and only once:
     the order is claimed under the lock before Stripe is called, and Stripe gets an idempotency key, so a double click cannot charge twice. */
  if (time() - (int)($o['at'] ?? 0) > 7200 || !empty($o['refunded'])) return ['ok' => false, 'err' => 'This offer has ended.', 'expired' => true];
  $slot = $isDown ? 'downsell' : 'upsell';
  $claim = sl_tx('orders', function ($d) use ($aid, $slot) { $x = $d[$aid][$slot] ?? null;
    if (is_array($x) && !empty($x['ok'])) return [$d, 'done'];
    if (is_array($x) && (int)($x['pending'] ?? 0) > time() - 120) return [$d, 'busy'];
    $d[$aid][$slot] = ['ok' => false, 'pending' => time(), 'amount' => 0, 'title' => '', 'pi' => '', 'at' => time()]; return [$d, 'go']; });
  if ($claim === 'done') return ['ok' => true, 'already' => true];
  if ($claim === 'busy') return ['ok' => false, 'err' => 'Still working on it. One moment, then refresh.'];
  $amt = (int)$p['upsell'][$isDown ? 'down_amount' : 'amount']; $title = (string)$p['upsell'][$isDown ? 'down_title' : 'title'];
  if ($amt < 50 || $o['pm'] === '' || $o['customer'] === '') return ['ok' => false, 'err' => 'Card on file not available.', 'fallback' => true];
  [$code, $pi] = sl_stripe('POST', '/v1/payment_intents', ['amount' => $amt, 'currency' => 'usd', 'customer' => $o['customer'], 'payment_method' => $o['pm'], 'off_session' => 'true', 'confirm' => 'true',
    'description' => $title, 'receipt_email' => $o['email'], 'metadata[sell]' => '1', 'metadata[order]' => $aid, 'metadata[kind]' => $isDown ? 'downsell' : 'upsell'], 'sl-' . $aid . '-' . $slot);
  $ok = $code === 200 && ($pi['status'] ?? '') === 'succeeded';
  sl_tx('orders', function ($d) use ($aid, $isDown, $ok, $amt, $title, $pi) { if (isset($d[$aid])) { $d[$aid][$isDown ? 'downsell' : 'upsell'] = ['ok' => $ok, 'amount' => $ok ? $amt : 0, 'title' => $title, 'pi' => $pi['id'] ?? '', 'at' => time()]; if ($ok) $d[$aid]['total'] += $amt; } return [$d, true]; });
  if ($ok) {
    $o2 = sl_load('orders')[$aid];
    $url = $p['upsell']['delivery_url'] !== '' ? sl_access_url($o2, $isDown ? 'down' : 'up') : '';
    sl_send($o['email'], 'Added to your order: ' . $title, "Added: $title (" . sl_money($amt) . ")" . ($url ? "\nGet it: $url" : '') . "\n\n" . SL_ADDRESS,
      sl_email_html('Added to your order', '<p><b>' . sl_h($title) . '</b>: ' . sl_money($amt) . '</p><p>Charged to the same card. It is in your Customer Hub too.</p>', $url ? 'Get it now' : '', $url, $p['brand'] ?: '3GS'));
    sl_send('robert.graham1671@gmail.com', '💰 Upsell: ' . sl_money($amt) . ' · ' . $title, "One-click " . ($isDown ? 'downsell' : 'upsell') . " on order {$o['number']} ({$o['email']}).");
  }
  return $ok ? ['ok' => true] : ['ok' => false, 'err' => 'Your bank needs you to confirm this one. No charge was made.', 'fallback' => true];
}
