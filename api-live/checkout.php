<?php
// Urban Canvas - cart checkout (rebuilt Oct 4, 2026; free shipping on bundles added Oct 2026)
// The page POSTs {items:[{g,color,side,size,qty,w,r,set,sid,ps}]} and gets back {url} (Stripe Checkout) or {error}.
// The SERVER sets every price. Keep these numbers matched with the cart on the page (app.js / index.html).
require __DIR__ . '/_lib.php';

// ---------- prices (dollars). Index 0 = S-XL, 1 = 2XL, 2 = 3XL ----------
$UNIT = [
    'crew' => [54.50, 57.50, 59.50],
    'hood' => [73.50, 76.50, 78.50],
    'tee'  => [35.50, 38.50, 40.00],
    'hat'  => [37.50],
    'mug'  => [32.50],
    'tum'  => [40.00],
    'tote' => [32.50],
    'jog'  => [52.50, 55.50, 57.50],
    'sock' => [19.50],
];
$NAME = [
    'crew' => 'Crewneck', 'hood' => 'Hoodie', 'tee' => 'T-shirt', 'hat' => 'Dad hat',
    'mug' => 'Mug, 15 oz', 'tum' => 'Skinny tumbler, 20 oz', 'tote' => 'Tote bag',
    'jog' => 'Joggers', 'sock' => 'Crew socks',
];
$TOPS = ['crew' => 1, 'hood' => 1, 'tee' => 1];                 // tops unlock add-on savings
$ADDON_OFF = ['hat' => 6, 'mug' => 5, 'tum' => 10, 'jog' => 6, 'sock' => 5, 'tote' => 5]; // $ off per add-on paired with a top
// group price for 12-23 / 24+ of the SAME item (sizes and colors mixed)
$GROUP = [
    'crew' => [50.00, 47.00], 'hood' => [67.50, 63.50], 'tee' => [32.50, 30.50],
    'hat' => [34.50, 32.50], 'mug' => [29.50, 28.00], 'tum' => [36.50, 34.50],
    'tote' => [29.50, 28.00], 'jog' => [48.00, 45.50], 'sock' => [18.00, 17.00],
];
$FREE_MUG_AT = 4;              // one free mug with 4+ crewnecks
$FEE = 199;                    // order processing fee, cents (page: PROC_FEE = 1.99)
$SALE_END = 1792468799;        // Grand Opening 10% off ends Mon Oct 19 2026 11:59:59 PM ET
$SALE_PCT = 10;
$CHESTBACK = 8;                 // Left chest + Back = two prints: +$8 per shirt (crewneck, hoodie, tee)
$SIDES = ['back' => 'Back', 'front' => 'Front', 'chest' => 'Left chest', 'chestback' => 'Left chest + Back'];
$SLEEVE = 5;                    // sleeve print: +$5 per shirt
$NAMENUM = 8;                   // team name + number on the back: +$8 per shirt
$RUSH = [1000, 1500];           // rush + USPS Priority Mail, cents per order: box up to 4.5 lb / heavier
// shipping by box weight (lb)
$WT = ['tee' => 0.5, 'crew' => 1.3, 'hood' => 1.9, 'hat' => 0.5, 'mug' => 1.6, 'tum' => 1.5, 'tote' => 0.5, 'jog' => 1.4, 'sock' => 0.3];
$BOX_WT = 0.3;
$SHIP_TIERS = [[2.5, 799], [4.5, 1199], [8, 1599], [16, 2299], [22, 2899], [30, 3499], [INF, 4999]];
// FREE SHIPPING ON BUNDLES: a bundle ships free; its shipping is built into the bundle price by box weight.
// Must match BUNDLE_SETS / bundleSur() / bundleCalc() on the store pages. Loose items still ship by weight.
$BUNDLE_SETS = ['sunday' => ['hat'], 'full' => ['hat', 'mug'], 'coffee' => ['mug'], 'walk' => ['jog', 'sock'], 'go' => ['tum', 'hat'],
    'gift' => ['mug', 'tote'], 'legacy' => ['hat', 'mug', 'tum'], 'suit' => ['jog', 'sock'], 'armor' => ['jog', 'sock', 'hat', 'mug', 'tum']];
function tt_bundle_sur($lb) { return $lb <= 4.5 ? 1299 : ($lb <= 8 ? 1999 : 2999); } // cents per set
// ---- CUSTOM DESIGNS (Oct 2026): uploaded art = line w 'CUSTOM DESIGN CD-...'. Must match custom/index.html + fix/custom-pricing.js
$CUSTOM_PROMO_END = 1798779599;   // Dec 31 2026 11:59:59 PM ET: limited-time custom price ends
$CUSTOM_UP = time() <= $CUSTOM_PROMO_END ? 15 : 25;   // custom-design apparel, per piece: $15 limited time, then $25 regular; waived at 12+ of the same item
$CUSTOM_APP = ['crew' => 1, 'hood' => 1, 'tee' => 1, 'jog' => 1, 'hat' => 1, 'sock' => 1];
$ART = ['asis' => [1500, 'Custom setup: your print-ready file'], 'clean' => [3500, 'Art cleanup'], 'text' => [4900, 'Custom text design (1 revision)'],
    'design' => [12500, 'Custom design (2 revisions)'], 'detail' => [25000, 'Detailed art: photo redraw, portrait or memorial']];
$ART_RANK = ['asis' => 1, 'clean' => 2, 'text' => 3, 'design' => 4, 'detail' => 5];
$ART_RUSH = 3500;                // art proof in 24 hours, per design
$ART_FREE_AT = 24;               // art fee waived at 24+ pieces of the same design
$COLORS = ['black' => 'Black', 'gray' => 'Heather gray', 'white' => 'White', 'sand' => 'Sand', 'natural' => 'Natural', 'navy' => 'Navy', 'cream' => 'Cream'];
// ---- EXCLUSIVE FEATURE COLLECTION (Oct 2026): made to order by Tapstitch, flagged by item keys starting with x.
// Must match assets/feature.js and the store page maps (UNIT, WT, GAR, BUNDLE_REQ, bundleCalc TOPS).
$UNIT += ['xhood' => [89.00, 92.00], 'xcrew' => [79.00, 82.00], 'xtee' => [49.00, 52.00], 'xpant' => [69.00, 72.00]];
$NAME += ['xhood' => 'Exclusive Heavyweight Hoodie', 'xcrew' => 'Exclusive Oversized Crewneck', 'xtee' => 'Exclusive Oversized Tee', 'xpant' => 'Exclusive Straight-Leg Sweatpants'];
$WT += ['xhood' => 1.9, 'xcrew' => 1.4, 'xtee' => 0.6, 'xpant' => 1.4];
$GROUP += ['xhood' => [89.00, 89.00], 'xcrew' => [79.00, 79.00], 'xtee' => [49.00, 49.00], 'xpant' => [69.00, 69.00]];
$BUNDLE_SETS += ['xset' => ['xpant'], 'xduo' => ['xcrew'], 'xfull' => ['xcrew', 'xtee', 'xpant']];
$XTOPS = ['xhood' => 1];
$BUNDLE_SETS += ['xcset' => ['xpant'], 'xtset' => ['xpant'], 'xlayer' => ['xtee']];
$XTOP_OF = ['xset' => 'xhood', 'xduo' => 'xhood', 'xfull' => 'xhood', 'xlayer' => 'xhood', 'xcset' => 'xcrew', 'xtset' => 'xtee'];   // the hoodie is the "top" that anchors a feature set
$COLORS += ['washed' => 'Washed black'];

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$ready = $TT_CONFIG_OK && !tt_is_placeholder(tt_cfg('TT_STRIPE_KEY'));

if ($method === 'GET') {
    tt_json(['ok' => true, 'service' => 'Threaded Truths checkout', 'ready' => $ready,
        'note' => $ready ? 'Checkout is connected.' : 'api/config.php is missing or the Stripe key is not filled in yet.']);
}
if ($method !== 'POST') tt_json(['error' => 'Method not allowed'], 405);
if (!$ready) tt_json(['error' => 'Checkout is being set up. Please call or text (352) 931-3768 or email support@threadedtruthsapparelco.com and we will take your order.'], 503);

// 12/07/2026 audit fix: at most 20 checkouts per visitor per 10 minutes (each one writes a cart file and opens a Stripe session)
(function () {
    $p = tt_data_dir() . '/checkout_limits.json'; $fh = @fopen($p, 'c+'); if (!$fh) return;
    flock($fh, LOCK_EX); $d = json_decode((string)stream_get_contents($fh), true); if (!is_array($d)) $d = [];
    $now = time(); $k = hash('sha256', ($_SERVER['REMOTE_ADDR'] ?? '') . '|tt-ck|' . __DIR__);
    foreach ($d as $i => $ts) { $d[$i] = array_values(array_filter((array)$ts, function ($t) use ($now) { return $now - (int)$t < 600; })); if (!$d[$i]) unset($d[$i]); }
    $over = isset($d[$k]) && count($d[$k]) >= 20; if (!$over) $d[$k][] = $now;
    ftruncate($fh, 0); rewind($fh); fwrite($fh, json_encode($d)); fflush($fh); flock($fh, LOCK_UN); fclose($fh);
    if ($over) tt_json(['error' => 'Too many checkout tries. Please wait a few minutes, or call or text (352) 931-3768 and we will take your order.'], 429);
})();
$in = json_decode(file_get_contents('php://input'), true);
// marketing attribution from the store (utm source / medium / campaign / content / term + landing page), saved with the cart
$ATTR = null;
if (is_array($in) && is_array($in['attrib'] ?? null)) { $ac = function ($v, $n) { return mb_substr(strtolower(trim(preg_replace('/[^\p{L}\p{N}_\-.\/ ]/u', '', (string)$v))), 0, $n); };
  $ATTR = ['s' => $ac($in['attrib']['s'] ?? '', 60), 'm' => $ac($in['attrib']['m'] ?? '', 40), 'c' => $ac($in['attrib']['c'] ?? '', 60), 'ct' => $ac($in['attrib']['ct'] ?? '', 60), 'tm' => $ac($in['attrib']['tm'] ?? '', 60), 'l' => $ac($in['attrib']['l'] ?? '', 120), 'fs' => $ac($in['attrib']['fs'] ?? '', 60), 'fc' => $ac($in['attrib']['fc'] ?? '', 60)];
  if ($ATTR['s'] === '' && $ATTR['fs'] === '') $ATTR = null; }
$items = is_array($in['items'] ?? null) ? $in['items'] : [];
if (!$items) tt_json(['error' => 'Your cart is empty.'], 400);
if (count($items) > 90) tt_json(['error' => 'Too many lines in the cart. Please call us for a large order.'], 400);

function clean($s, $max = 60) {
    $s = preg_replace('/[\x00-\x1F\x7F<>]/u', '', (string)$s);
    return mb_substr(trim($s), 0, $max);
}
function cents($dollars) { return (int)round($dollars * 100); }

$saleOn = time() <= $SALE_END;
$sp = function ($c) use ($saleOn, $SALE_PCT) { return $saleOn ? (int)round($c * (100 - $SALE_PCT) / 100) : $c; };

// normalise + validate
$lines = [];
$countBy = [];
$tops = 0;
foreach ($items as $it) {
    $g = (string)($it['g'] ?? '');
    if (!isset($UNIT[$g])) tt_json(['error' => 'One item in your cart is no longer available. Please remove it and try again.'], 400);
    $qty = max(1, min(99, (int)($it['qty'] ?? 1)));
    $size = strtoupper(clean($it['size'] ?? '', 6));
    $line = [
        'g' => $g, 'qty' => $qty, 'size' => $size,
        'color' => clean($it['color'] ?? '', 20), 'side' => isset($SIDES[$sd = strtolower(clean($it['side'] ?? '', 10))]) ? $sd : '',
        'w' => clean($it['w'] ?? '', 60), 'r' => clean($it['r'] ?? '', 60),
        'set' => clean($it['set'] ?? '', 12), 'sid' => clean($it['sid'] ?? '', 40),
        'ps' => in_array($ps = (string)($it['ps'] ?? 'std'), ['std', 'dist', 'reg'], true) ? $ps : 'std',   // print style (desk/print-files.html)
    ];
    // extras on shirts only: sleeve text, team name + number
    if (isset($TOPS[$g])) {
        $sl = mb_substr(trim(preg_replace('/\s+/', ' ', preg_replace("~[^A-Z0-9 .,'&#/-]~", '', strtoupper((string)($it['sl'] ?? ''))))), 0, 14);
        if ($sl !== '') $line['sl'] = $sl;
        if (is_array($it['nn'] ?? null)) {
            $nm = mb_substr(trim(preg_replace('/\s+/', ' ', preg_replace("~[^A-Z .'-]~", '', strtoupper((string)($it['nn']['n'] ?? ''))))), 0, 14);
            $nu = substr(preg_replace('/[^0-9]/', '', (string)($it['nn']['num'] ?? '')), 0, 3);
            if ($nm !== '' && $nu !== '') $line['nn'] = ['n' => $nm, 'num' => $nu];
        }
    }
    if (strpos($line['w'], 'CUSTOM DESIGN ') === 0) {
        $line['art'] = isset($ART[$at = (string)($it['art'] ?? 'asis')]) ? $at : 'asis';
        if (!empty($it['artrush'])) $line['artrush'] = 1;
        $an = mb_substr(trim(preg_replace('/\s+/u', ' ', preg_replace('/[\x00-\x08\x0B-\x1F\x7F<>]/u', '', (string)($it['an'] ?? '')))), 0, 500);
        if ($an !== '') $line['an'] = $an;
    }
    $cp = strtolower((string)($it['camp'] ?? ''));
    if ($cp !== '') $line['camp'] = preg_match('~^[a-z0-9][a-z0-9-]{2,48}$~', $cp) ? $cp : 'x';
    $lines[] = $line;
    $countBy[$g] = ($countBy[$g] ?? 0) + $qty;
    if (isset($TOPS[$g])) $tops += $qty;
}

// ---------- group order / fundraiser pages (api/campaign.php): their own prices, every line must belong to the same page ----------
$campIds = array_values(array_unique(array_filter(array_map(function ($L) { return $L['camp'] ?? ''; }, $lines))));
if ($campIds) {
    $C = count($campIds) === 1 ? tt_load('campaigns', $campIds[0]) : null;
    if (!$C || count(array_filter($lines, function ($L) { return empty($L['camp']); }))) tt_json(['error' => 'Please order from one group page at a time.'], 400);
    if (($C['status'] ?? 'open') !== 'open' || (($C['ends'] ?? '') !== '' && $C['ends'] < date('Y-m-d'))) tt_json(['error' => 'This group order has closed. Please contact your organizer.'], 400);
    $CUP = ['tee' => [0, 300, 450], 'crew' => [0, 300, 500], 'hood' => [0, 300, 500]];   // 2XL / 3XL, cents (api/campaign.php CP_UP)
    $CSIDE = ['back' => 'Back', 'front' => 'Front', 'chest' => 'Left chest', 'chestback' => 'Left chest + Back'];
    $line_items = []; $sub = 0; $w8 = $BOX_WT;
    foreach ($lines as &$L) {
        $g = $L['g']; $ci = $C['items'][$g] ?? null;
        if (!$ci || empty($ci['on'])) tt_json(['error' => 'One item is not part of this group order.'], 400);
        if (!in_array($L['color'], (array)$C['colors'], true)) tt_json(['error' => 'Please pick one of the colors on this page.'], 400);
        if (!in_array($L['size'], ['S', 'M', 'L', 'XL', '2XL', '3XL'], true)) tt_json(['error' => 'Please pick a size.'], 400);
        $t = $L['size'] === '2XL' ? 1 : ($L['size'] === '3XL' ? 2 : 0);
        $c = cents($ci['price']) + $CUP[$g][$t];
        $L['side'] = $C['side'] ?? 'back'; $L['w'] = mb_substr((string)$C['title'], 0, 60); $L['r'] = mb_substr((string)$C['org'], 0, 60); $L['set'] = ''; $L['sid'] = ''; unset($L['sl'], $L['nn']);
        $L['pc'] = $c; $L['po'] = ($C['type'] ?? 'fund') === 'fund' ? cents($ci['payout']) : 0;
        $line_items[] = ['price_data' => ['currency' => 'usd', 'unit_amount' => $c, 'product_data' => ['name' => $NAME[$g] . ' · ' . $C['title'],
            'description' => 'Size ' . $L['size'] . ' · ' . ($COLORS[$L['color']] ?? $L['color']) . ' · ' . ($CSIDE[$L['side']] ?? 'Back') . ' print · ' . $C['org']]], 'quantity' => $L['qty']];
        $sub += $c * $L['qty']; $w8 += $WT[$g] * $L['qty'];
    }
    unset($L);
    $line_items[] = ['price_data' => ['currency' => 'usd', 'unit_amount' => $FEE, 'product_data' => ['name' => 'Order processing']], 'quantity' => 1];
    $toGroup = ($C['delivery'] ?? 'group') !== 'ship';
    $ship = 0;
    if (!$toGroup) { $ship = end($SHIP_TIERS)[1]; foreach ($SHIP_TIERS as $tier) { if ($w8 <= $tier[0]) { $ship = $tier[1]; break; } } }
    $spec = 'cart_' . bin2hex(random_bytes(8));
    tt_save('carts', $spec, ['spec' => $spec, 'created' => date('c'), 'attrib' => $ATTR, 'items' => $lines, 'subtotal' => $sub, 'fee' => $FEE, 'shipping' => $ship, 'weight_lb' => round($toGroup ? 0.3 + ($w8 - $BOX_WT) * 0.6 : $w8, 2), 'sale' => false, 'camp' => $C['id']]);
    $site = rtrim(tt_cfg('TT_SITE_URL', 'https://threadedtruthsapparelco.com'), '/');
    $page = $site . '/fundraiser/?c=' . rawurlencode($C['id']);
    $params = [
        'mode' => 'payment', 'line_items' => $line_items,
        'success_url' => $page . '&thanks=1', 'cancel_url' => $page,
        'phone_number_collection' => ['enabled' => 'true'], 'billing_address_collection' => 'auto',
        'customer_creation' => 'always', 'consent_collection' => ['promotions' => 'auto'],
        'custom_text' => ['submit' => ['message' => $toGroup ? 'Your order is printed with the whole group and delivered together to ' . $C['org'] . ' after the order closes.' : 'Printed by hand in Davenport, FL and shipped by USPS after the group order closes.']],
        'metadata' => ['source' => 'group-page', 'utm' => $ATTR ? mb_substr(implode(' / ', array_filter([$ATTR['s'], $ATTR['m'], $ATTR['c'], $ATTR['ct']])), 0, 300) : '', 'spec' => $spec, 'store' => (string)($C['brand'] ?? 'Grahams Global Fundraising Group'), 'camp' => $C['id'], 'free_mug' => 'no', 'bundle' => 'no', 'rush' => 'no'],
        'payment_intent_data' => ['metadata' => ['spec' => $spec, 'store' => (string)($C['brand'] ?? 'Grahams Global Fundraising Group'), 'camp' => $C['id']]],
    ];
    if (!$toGroup) {
        $params['shipping_address_collection'] = ['allowed_countries' => ['US']];
        $params['shipping_options'] = [['shipping_rate_data' => ['type' => 'fixed_amount', 'display_name' => 'USPS Ground Advantage (ships after the order closes)', 'fixed_amount' => ['amount' => $ship, 'currency' => 'usd']]]];
    }
    [$code, $res] = tt_stripe('POST', '/v1/checkout/sessions', $params);
    if ($code === 200 && !empty($res['url'])) tt_json(['url' => $res['url']]);
    error_log('TT campaign checkout Stripe error ' . $code . ': ' . ($res['error']['message'] ?? 'unknown'));
    tt_json(['error' => 'Checkout did not open. Please try again in a minute, or call/text (352) 931-3768.'], 502);
}

// bundles: complete sets (one top + every required piece, same set id) ship free at the bundle price
$cover = [];   // line index => units shipped inside a bundle
$extra = [];   // top line index => ['k' => sets, 'c' => cents built into each set]
$grp = [];
foreach ($lines as $i => $L) {
    if ($L['sid'] !== '' && isset($BUNDLE_SETS[$L['set']])) { $grp[$L['sid']]['set'] = $L['set']; $grp[$L['sid']]['idx'][] = $i; }
}
foreach ($grp as $G) {
    $topIdx = [];
    foreach ($G['idx'] as $i) if (isset($XTOP_OF[$G['set']]) ? $lines[$i]['g'] === $XTOP_OF[$G['set']] : (isset($TOPS[$lines[$i]['g']]) || isset($XTOPS[$lines[$i]['g']]))) $topIdx[] = $i;
    if (count($topIdx) !== 1) continue;
    $ti = $topIdx[0];
    $k = $lines[$ti]['qty'];
    foreach ($BUNDLE_SETS[$G['set']] as $need) {
        $q = 0;
        foreach ($G['idx'] as $i) if ($lines[$i]['g'] === $need) $q += $lines[$i]['qty'];
        $k = min($k, $q);
    }
    if ($k < 1) continue;
    $w = $BOX_WT + $WT[$lines[$ti]['g']];
    foreach ($G['idx'] as $i) {
        if ($i === $ti) continue;
        if ($lines[$i]['qty'] >= $k) { $cover[$i] = $k; $w += $WT[$lines[$i]['g']]; }
    }
    $cover[$ti] = $k;
    $extra[$ti] = ['k' => $k, 'c' => tt_bundle_sur($w), 'set' => $G['set']];
}

// price every line
$pairs = [];
foreach ($ADDON_OFF as $k => $v) $pairs[$k] = $tops;
$freeMug = ($countBy['crew'] ?? 0) >= $FREE_MUG_AT ? 1 : 0;
$freeMugUsed = false;
$line_items = [];
$weight = $BOX_WT;       // loose items only: this is what shipping is charged on
$fullWeight = $BOX_WT;   // the whole box, for the profit dashboard
$looseQty = 0;
$sub = 0;
foreach ($lines as $li => $L) {
    $g = $L['g'];
    $t = $L['size'] === '2XL' ? 1 : ($L['size'] === '3XL' ? 2 : 0);
    $reg = $UNIT[$g][$t] ?? $UNIT[$g][0];
    $unit = $reg;
    $n = $countBy[$g];
    if ($n >= 12) $unit = min($unit, $n >= 24 ? $GROUP[$g][1] : $GROUP[$g][0]);
    if ($L['side'] === 'chestback' && (isset($TOPS[$g]) || in_array($g, ['xhood', 'xcrew', 'xtee'], true))) { $unit += $CHESTBACK; $reg += $CHESTBACK; }   // second print
    if (!empty($L['sl'])) { $unit += $SLEEVE; $reg += $SLEEVE; }
    if (!empty($L['nn'])) { $unit += $NAMENUM; $reg += $NAMENUM; }
    if (isset($L['art']) && isset($CUSTOM_APP[$g]) && $n < 12) { $unit += $CUSTOM_UP; $reg += $CUSTOM_UP; }   // custom design upcharge
    $inBundle = $cover[$li] ?? 0;
    $weight += $WT[$g] * ($L['qty'] - $inBundle);
    $fullWeight += $WT[$g] * $L['qty'];
    $looseQty += $L['qty'] - $inBundle;

    // label shown on Stripe and on the order
    $label = $NAME[$g] . ($L['w'] !== '' ? ' · ' . $L['w'] : '');
    $bits = [];
    if ($L['size']) $bits[] = 'Size ' . $L['size'];
    if ($L['color']) $bits[] = $COLORS[$L['color']] ?? ucfirst($L['color']);
    $XS = in_array($g, ['xhood', 'xcrew', 'xtee'], true);
    if ($L['side'] && (isset($TOPS[$g]) || $XS || !in_array($L['side'], ['chest', 'chestback'], true))) $bits[] = $SIDES[$L['side']] . ' print' . ($L['side'] === 'chestback' && (isset($TOPS[$g]) || $XS) ? ' (2 prints)' : '');
    if ($L['r']) $bits[] = $L['r'];
    if (!empty($L['sl'])) $bits[] = 'Sleeve: ' . $L['sl'];
    if (!empty($L['nn'])) $bits[] = 'Back: ' . $L['nn']['n'] . ' #' . $L['nn']['num'];
    if (isset($L['art'])) $bits[] = 'Artwork: ' . $ART[$L['art']][1] . (!empty($L['an']) ? ' - ' . mb_substr($L['an'], 0, 120) : '');
    if ($g !== 'tum') $bits[] = 'Print style: ' . ['std' => 'As store', 'dist' => 'Distressed', 'reg' => 'Regular (clean)'][$L['ps']];
    $desc = implode(' · ', $bits);

    $left = $L['qty'];
    $groups = []; // unit cents => qty
    if ($g === 'mug' && $freeMug && $left > 0) { $groups[0] = ($groups[0] ?? 0) + 1; $left--; $freeMug = 0; $freeMugUsed = true; }
    if (isset($ADDON_OFF[$g]) && $left > 0 && $pairs[$g] > 0) {
        $k = min($pairs[$g], $left);
        $pairs[$g] -= $k;
        $u = min($unit, $reg - $ADDON_OFF[$g]);           // bigger deal wins, never stacked
        $c = $sp(cents($u));
        $groups[$c] = ($groups[$c] ?? 0) + $k;
        $left -= $k;
    }
    if ($left > 0) { $c = $sp(cents($unit)); $groups[$c] = ($groups[$c] ?? 0) + $left; }

    // bundle tops carry the built-in shipping (the bundle ships free)
    $bundleCents = -1;
    if (isset($extra[$li])) {
        $k = $extra[$li]['k']; $c0 = $sp(cents($unit));
        if (($groups[$c0] ?? 0) >= $k) {
            $groups[$c0] -= $k;
            if ($groups[$c0] <= 0) unset($groups[$c0]);
            $bundleCents = $c0 + $extra[$li]['c'];
            $groups[$bundleCents] = ($groups[$bundleCents] ?? 0) + $k;
        }
    }

    foreach ($groups as $c => $q) {
        $pd = ['name' => $c === 0 ? $label . ' (FREE with 4 crewnecks)' : ($c === $bundleCents ? $label . ' (bundle, ships free)' : $label)];
        if ($desc) $pd['description'] = $desc;
        $line_items[] = ['price_data' => ['currency' => 'usd', 'unit_amount' => $c, 'product_data' => $pd], 'quantity' => $q];
        $sub += $c * $q;
    }
}
// artwork service: charged once per uploaded design, waived at 24+ pieces of that design
$designs = [];
foreach ($lines as $L) {
    if (!isset($L['art'])) continue;
    $id = trim(substr($L['w'], 14));
    if (!isset($designs[$id])) $designs[$id] = ['art' => $L['art'], 'rush' => 0, 'qty' => 0, 'an' => ''];
    if ($ART_RANK[$L['art']] > $ART_RANK[$designs[$id]['art']]) $designs[$id]['art'] = $L['art'];
    if (!empty($L['artrush'])) $designs[$id]['rush'] = 1;
    if (!empty($L['an']) && $designs[$id]['an'] === '') $designs[$id]['an'] = $L['an'];
    $designs[$id]['qty'] += $L['qty'];
}
$artFees = [];
foreach ($designs as $id => $D) {
    if ($D['qty'] >= $ART_FREE_AT) { $artFees[] = ['id' => $id, 'art' => $D['art'], 'cents' => 0, 'waived' => true]; continue; }
    $c = $ART[$D['art']][0];
    $pd = ['name' => 'Artwork · ' . $ART[$D['art']][1], 'description' => mb_substr('Design ' . $id . ($D['an'] !== '' ? ' - ' . $D['an'] : ''), 0, 300)];
    $line_items[] = ['price_data' => ['currency' => 'usd', 'unit_amount' => $c, 'product_data' => $pd], 'quantity' => 1];
    $sub += $c;
    if ($D['rush']) { $line_items[] = ['price_data' => ['currency' => 'usd', 'unit_amount' => $ART_RUSH, 'product_data' => ['name' => 'Artwork rush: proof in 24 hours', 'description' => 'Design ' . $id]], 'quantity' => 1]; $sub += $ART_RUSH; $c += $ART_RUSH; }
    $artFees[] = ['id' => $id, 'art' => $D['art'], 'rush' => $D['rush'], 'cents' => $c];
}
// Stripe will not accept a $0 line: turn a free mug into a note on the order instead
$line_items = array_values(array_filter($line_items, function ($li) { return $li['price_data']['unit_amount'] > 0; }));
if (!$line_items) tt_json(['error' => 'Your cart total is $0. Please add an item.'], 400);
$line_items[] = ['price_data' => ['currency' => 'usd', 'unit_amount' => $FEE, 'product_data' => ['name' => 'Order processing']], 'quantity' => 1];
$rush = !empty($in['rush']);
$rushCents = $rush ? ($fullWeight > 4.5 ? $RUSH[1] : $RUSH[0]) : 0;
if ($rush) $line_items[] = ['price_data' => ['currency' => 'usd', 'unit_amount' => $rushCents, 'product_data' => ['name' => 'RUSH: printed first + USPS Priority Mail', 'description' => 'Ships the next business day by USPS Priority Mail (1-3 days)']], 'quantity' => 1];

$ship = end($SHIP_TIERS)[1];
foreach ($SHIP_TIERS as $tier) { if ($weight <= $tier[0]) { $ship = $tier[1]; break; } }
if ($looseQty <= 0) $ship = 0;   // everything in the box is a bundle: free shipping
$bundled = !empty($extra);

// save the full cart so the webhook can attach every line (word, verse, side) to the paid order
$spec = 'cart_' . bin2hex(random_bytes(8));
tt_save('carts', $spec, ['spec' => $spec, 'created' => date('c'), 'attrib' => $ATTR, 'items' => $lines, 'subtotal' => $sub, 'fee' => $FEE, 'rush' => $rush, 'rush_fee' => $rushCents, 'shipping' => $ship, 'weight_lb' => round($fullWeight, 2), 'sale' => $saleOn, 'bundles' => array_values($extra), 'art_fees' => $artFees]);

$site = rtrim(tt_cfg('TT_SITE_URL', 'https://threadedtruthsapparelco.com'), '/');
// ---------- which store sent this cart (registry written by the Store Builder: tt_data/stores.json) ----------
$STORES = ['/' => 'Threaded Truths'];
$reg = @json_decode((string)@file_get_contents(tt_data_dir() . '/stores.json'), true);
if (is_array($reg)) $STORES += $reg;
$storePath = is_string($in['store_path'] ?? null) ? $in['store_path'] : '/';
if (!isset($STORES[$storePath])) $storePath = '/';
$storeName = (string)$STORES[$storePath];

$params = [
    'mode' => 'payment',
    'line_items' => $line_items,
    'success_url' => $site . $storePath . '?order=success',
    'cancel_url' => $site . $storePath . '#cart',
    'shipping_address_collection' => ['allowed_countries' => ['US']],
    'phone_number_collection' => ['enabled' => 'true'],
    'billing_address_collection' => 'auto',
    'allow_promotion_codes' => 'true',
    // come-back emails: Stripe keeps a link that reopens this cart after it expires, and asks for marketing consent
    'after_expiration' => ['recovery' => ['enabled' => 'true', 'allow_promotion_codes' => 'true']],
    'consent_collection' => ['promotions' => 'auto'],
    'customer_creation' => 'always',
    'shipping_options' => [[
        'shipping_rate_data' => [
            'type' => 'fixed_amount',
            'display_name' => ($rush ? 'RUSH · USPS Priority Mail' . ($ship === 0 ? ' (bundle ships free)' : '') : ($ship === 0 ? 'FREE shipping (bundle) · USPS Ground Advantage' : ($bundled ? 'USPS Ground Advantage (bundle ships free; other items by weight)' : 'USPS Ground Advantage'))),
            'fixed_amount' => ['amount' => $ship, 'currency' => 'usd'],
            'delivery_estimate' => $rush ? ['minimum' => ['unit' => 'business_day', 'value' => 2], 'maximum' => ['unit' => 'business_day', 'value' => 4]] : ['minimum' => ['unit' => 'business_day', 'value' => 3], 'maximum' => ['unit' => 'business_day', 'value' => 7]],
        ],
    ]],
    'custom_text' => ['submit' => ['message' => (count(array_filter($lines, function ($L) { return strpos((string)$L['g'], 'x') === 0; })) ? 'Exclusive pieces are made to order and ship in 7–14 days. Everything else is pressed by hand in Davenport, FL and ships in 1–2 business days by USPS.' : 'Pressed by hand in Davenport, FL. Most orders ship in 1–2 business days by USPS.') . ' Bundles ship free; single items ship by box weight from $7.99. Made to order: no returns, but if we make a mistake we fix it free.']],
    'metadata' => ['source' => 'site-cart', 'utm' => $ATTR ? mb_substr(implode(' / ', array_filter([$ATTR['s'], $ATTR['m'], $ATTR['c'], $ATTR['ct']])), 0, 300) : '', 'spec' => $spec, 'store' => $storeName, 'free_mug' => $freeMugUsed ? 'yes - include 1 free mug' : 'no', 'bundle' => $bundled ? 'yes' : 'no', 'rush' => $rush ? 'yes' : 'no'],
    'payment_intent_data' => ['metadata' => ['spec' => $spec, 'store' => $storeName]],
];
/* Shopify checkout (11/26): same priced cart as a Shopify checkout when switched on. Falls back to Stripe on any problem. */
require_once __DIR__ . '/shopify_checkout.php';
$shUrl = tt_shopify_draft($line_items, (int)$ship, (string)$params['shipping_options'][0]['shipping_rate_data']['display_name'], (string)$spec, (string)$storeName, $ATTR);
if ($shUrl) tt_json(['url' => $shUrl]);
[$code, $res] = tt_stripe('POST', '/v1/checkout/sessions', $params);
if ($code === 200 && !empty($res['url'])) tt_json(['url' => $res['url']]);

$msg = $res['error']['message'] ?? 'unknown';
error_log('TT checkout Stripe error ' . $code . ': ' . $msg);
if ($code === 401 || $code === 403) tt_json(['error' => 'Checkout is being set up (payment key problem). Please call or text (352) 931-3768 and we will take your order.'], 502);
tt_json(['error' => 'Checkout did not open. Please try again in a minute, or call/text (352) 931-3768.'], 502);
