<?php
// Command Center > Data Center PLUS: Shopify-style reports. Sales and profit, products, customers (new vs returning),
// geography, fulfillment, live view, and ad spend with ROAS. Desk password required. Cookie-free: no IP is read or stored.
require __DIR__ . '/money_lib.php';
tt_require_admin();
@set_time_limit(60);
$tz = new DateTimeZone('America/New_York');
function ap_day($t, $tz) { return (new DateTime('@' . (int)$t))->setTimezone($tz)->format('Y-m-d'); }
function ap_src($us, $rh) { $s = strtolower(trim((string)$us)); if ($s !== '') return $s; $h = preg_replace('/^(www\.|m\.|l\.|lm\.)/', '', strtolower((string)$rh));
  if ($h === '') return 'direct'; foreach (['facebook' => 'facebook', 'instagram' => 'instagram', 'tiktok' => 'tiktok', 'pinterest' => 'pinterest', 'google' => 'google', 'youtube' => 'youtube'] as $k => $v) if (strpos($h, $k) !== false) return $v; return $h; }
function ap_chg($a, $b) { return $b > 0 ? (int)round(($a - $b) / $b * 100) : null; }
$NAMES = TTS_NAMES + ['xhood' => 'Exclusive Hoodie', 'xcrew' => 'Exclusive Crewneck', 'xtee' => 'Exclusive Tee', 'xpant' => 'Exclusive Sweatpants'];
$SIDES = ['back' => 'Back', 'front' => 'Front', 'chest' => 'Left chest', 'chestback' => 'Left chest + Back'];

$m = $_SERVER['REQUEST_METHOD'];
if ($m === 'POST') {
  $b = tt_body(); $a = (string)($b['a'] ?? '');
  if ($a === 'spend_save') {
    $d = (string)($b['date'] ?? ''); if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $d)) tt_json(['error' => 'Pick a date.'], 400);
    $sp = round((float)($b['spend'] ?? 0) * 100); if ($sp < 0 || $sp > 100000000) tt_json(['error' => 'Check the spend amount.'], 400);
    $cl = function ($x, $n) { return str_replace(' ', '_', mb_substr(strtolower(trim(preg_replace('/[^\p{L}\p{N}_\-. ]/u', '', (string)$x))), 0, $n)); };
    $rec = ['id' => 's' . bin2hex(random_bytes(5)), 'date' => $d, 'platform' => $cl($b['platform'] ?? 'meta', 20), 'campaign' => $cl($b['campaign'] ?? '', 60), 'spend' => (int)$sp,
      'impressions' => max(0, (int)($b['impressions'] ?? 0)), 'clicks' => max(0, (int)($b['clicks'] ?? 0)), 'results' => max(0, (int)($b['results'] ?? 0)), 'note' => tt_clean($b['note'] ?? '', 80), 'created' => time()];
    if ($rec['campaign'] === '') tt_json(['error' => 'Campaign name is required. Use the same name as in your UTM link.'], 400);
    tt_update('ad_spend.json', function ($x) use ($rec) { $l = $x['list'] ?? []; array_unshift($l, $rec); $x['list'] = array_slice($l, 0, 3000); return ['data' => $x, 'result' => true]; });
    tt_json(['ok' => true, 'row' => $rec]);
  }
  if ($a === 'spend_del') { $id = (string)($b['id'] ?? ''); tt_update('ad_spend.json', function ($x) use ($id) { $x['list'] = array_values(array_filter($x['list'] ?? [], function ($r) use ($id) { return $r['id'] !== $id; })); return ['data' => $x, 'result' => true]; }); tt_json(['ok' => true]); }
  tt_json(['error' => 'unknown action'], 400);
}

$days = max(1, min(365, (int)($_GET['days'] ?? 30))); $storeF = (string)($_GET['store'] ?? ''); $includeTest = isset($_GET['test']);
$now = time(); $start = $now - $days * 86400; $pstart = $start - $days * 86400;

// ---------- live view + behavior from the cookie-free traffic log ----------
$vp = []; $vc = []; $campV = []; $hourEv = array_fill(0, 24, 0); $live = []; $liveV5 = []; $liveV30 = [];
for ($t = $pstart - 86400; $t <= $now + 86400; $t += 86400) {
  $f = TTS_DATA . '/analytics/' . gmdate('Y-m-d', $t) . '.jsonl'; if (!is_file($f)) continue; $h = fopen($f, 'r');
  while (($line = fgets($h)) !== false) {
    $r = json_decode($line, true); if (!$r) continue; $ts = (int)($r['t'] ?? 0); $e = $r['e'] ?? 'view';
    if ($ts >= $now - 1800 && $ts <= $now) { $liveV30[$r['v']] = 1; if ($ts >= $now - 300) $liveV5[$r['v']] = 1; $live[] = [$ts, $e, (string)($r['p'] ?? '/'), ap_src($r['us'] ?? '', $r['rh'] ?? ''), (string)($r['d'] ?? ''), (string)($r['x'] ?? '')]; }
    if ($ts < $start || $ts > $now) continue;
    $vk = ($r['v'] ?? '') . '|' . gmdate('Y-m-d', $ts);
    if ($e === 'view') { $vp[$vk] = ($vp[$vk] ?? 0) + 1; $hourEv[(int)(new DateTime('@' . $ts))->setTimezone($tz)->format('G')]++; $uc = (string)($r['uc'] ?? ''); if ($uc !== '') $campV[$uc][$vk] = 1; }
    elseif ($e === 'cart' || $e === 'checkout') $vc[$vk] = 1;
  }
  fclose($h);
}
usort($live, function ($a, $b) { return $b[0] <=> $a[0]; }); $live = array_slice($live, 0, 20);
foreach ($live as &$lv) $lv[0] = (new DateTime('@' . $lv[0]))->setTimezone($tz)->format('g:i:s a'); unset($lv);
$bounce = 0; foreach ($vp as $k => $n) if ($n === 1 && !isset($vc[$k])) $bounce++;
$nv = count($vp); $views = array_sum($vp);

// ---------- orders ----------
$L = tts_load_orders(false); $all = $L['orders'];
$first = []; foreach (array_reverse($all) as $o) { if (!empty($o['test'])) continue; $e = strtolower(trim((string)($o['email'] ?? ''))); if ($e !== '' && !isset($first[$e])) $first[$e] = (int)($o['created'] ?? 0); }
$cnt = []; foreach ($all as $o) { if (!empty($o['test'])) continue; $e = strtolower(trim((string)($o['email'] ?? ''))); if ($e !== '') $cnt[$e] = ($cnt[$e] ?? 0) + 1; }
$z = function () { return ['gross' => 0, 'ref' => 0, 'net' => 0, 'ship' => 0, 'fee' => 0, 'stripe' => 0, 'cost' => 0, 'post' => 0, 'tax' => 0, 'profit' => 0, 'orders' => 0, 'units' => 0]; };
$cur = $z(); $prv = $z(); $daily = [];
for ($i = $days - 1; $i >= 0; $i--) $daily[ap_day($now - $i * 86400, $tz)] = ['day' => '', 'net' => 0, 'profit' => 0, 'orders' => 0, 'units' => 0];
$prod = []; $design = []; $color = []; $size = []; $side = []; $state = []; $city = []; $status = []; $cust = []; $newC = 0; $retC = 0; $newO = 0; $retO = 0;
$ox = ['bundle' => 0, 'rush' => 0, 'custom' => 0, 'freemug' => 0, 'group' => 0, 'refunded' => 0, 'disputed' => 0]; $artRev = 0; $shipHrs = []; $ohm = array_fill(0, 7, array_fill(0, 24, 0)); $storeRev = []; $campO = [];
foreach ($all as $o) {
  if (!$includeTest && !empty($o['test'])) continue; if ($storeF !== '' && ($o['store'] ?? '') !== $storeF) continue;
  $t = (int)($o['created'] ?? 0); $mo = $o['money'] ?? []; $tgt = null;
  if ($t >= $start && $t <= $now) $tgt = &$cur; elseif ($t >= $pstart && $t < $start) $tgt = &$prv; else continue;
  $tgt['gross'] += (int)($mo['revenue'] ?? 0); $tgt['ref'] += (int)($mo['refunded'] ?? 0); $tgt['net'] += (int)($mo['net'] ?? 0); $tgt['ship'] += (int)($mo['shipping_collected'] ?? 0); $tgt['fee'] += (int)($mo['fee_collected'] ?? 0);
  $tgt['stripe'] += (int)($mo['stripe'] ?? 0); $tgt['cost'] += (int)($mo['cost'] ?? 0); $tgt['post'] += (int)($mo['postage'] ?? 0); $tgt['tax'] += (int)($mo['tax'] ?? 0); $tgt['profit'] += (int)($mo['profit'] ?? 0); $tgt['orders']++; $tgt['units'] += (int)($mo['pieces'] ?? 0);
  unset($tgt);
  if ($t < $start) continue;
  $d = ap_day($t, $tz); if (isset($daily[$d])) { $daily[$d]['day'] = $d; $daily[$d]['net'] += (int)($mo['net'] ?? 0); $daily[$d]['profit'] += (int)($mo['profit'] ?? 0); $daily[$d]['orders']++; $daily[$d]['units'] += (int)($mo['pieces'] ?? 0); }
  $dt = (new DateTime('@' . $t))->setTimezone($tz); $ohm[(int)$dt->format('w')][(int)$dt->format('G')]++;
  $sn = ($o['store'] ?? '') ?: 'Threaded Truths'; $storeRev[$sn] = ($storeRev[$sn] ?? 0) + (int)($mo['net'] ?? 0);
  $st = (string)($o['status'] ?? 'new'); $status[$st] = ($status[$st] ?? 0) + 1;
  if (in_array($st, ['shipped', 'delivered', 'archived'], true) && !empty($o['status_at'])) { $sa = tts_ts($o['status_at']); if ($sa > $t) $shipHrs[] = ($sa - $t) / 3600; }
  if (($mo['refunded'] ?? 0) > 0) $ox['refunded']++; if (!empty($o['disputed'])) $ox['disputed']++; if (!empty($o['free_mug'])) $ox['freemug']++;
  $c = $o['cart'] ?? []; if (!empty($c['bundles'])) $ox['bundle']++; if (!empty($c['rush'])) $ox['rush']++; if (!empty($c['camp'])) $ox['group']++;
  foreach ($c['art_fees'] ?? [] as $af) $artRev += (int)($af['cents'] ?? 0);
  $items = $c['items'] ?? []; $pcs = 0; foreach ($items as $it) $pcs += max(1, (int)($it['qty'] ?? 1));
  $itemsRev = max(0, (int)($mo['revenue'] ?? 0) - (int)($mo['shipping_collected'] ?? 0) - (int)($mo['fee_collected'] ?? 0)); $isCustom = false;
  foreach ($items as $it) {
    $q = max(1, (int)($it['qty'] ?? 1)); $est = $pcs ? $itemsRev * $q / $pcs : 0; $g = (string)($it['g'] ?? ''); $nm = $NAMES[$g] ?? ($g ?: 'Other');
    $w = (string)($it['w'] ?? ''); if (strpos($w, 'CUSTOM DESIGN') === 0) { $w = 'Customer upload (custom)'; $isCustom = true; } if ($w === '') $w = '(no word)';
    $col = ucfirst((string)($it['color'] ?? '')) ?: '(none)'; $sz = (string)($it['size'] ?? '') ?: 'One size'; $sd = $SIDES[(string)($it['side'] ?? '')] ?? '(none)';
    foreach ([[&$prod, $nm], [&$design, $w], [&$color, $col], [&$size, $sz], [&$side, $sd]] as $p) { if (!isset($p[0][$p[1]])) $p[0][$p[1]] = ['units' => 0, 'rev' => 0]; $p[0][$p[1]]['units'] += $q; $p[0][$p[1]]['rev'] += $est; }
  }
  if ($isCustom) $ox['custom']++;
  $sh = $o['ship_to'] ?? []; $ad = is_array($sh['address'] ?? null) ? $sh['address'] : (is_array($sh) ? $sh : []); $stt = strtoupper(substr(trim((string)($ad['state'] ?? '')), 0, 2)); $cty = ucwords(strtolower(trim((string)($ad['city'] ?? ''))));
  if ($stt === '') $stt = '??'; $state[$stt] = ($state[$stt] ?? ['orders' => 0, 'rev' => 0]); $state[$stt]['orders']++; $state[$stt]['rev'] += (int)($mo['net'] ?? 0);
  if ($cty !== '') { $ck = $cty . ', ' . $stt; $city[$ck] = ($city[$ck] ?? ['orders' => 0, 'rev' => 0]); $city[$ck]['orders']++; $city[$ck]['rev'] += (int)($mo['net'] ?? 0); }
  $em = strtolower(trim((string)($o['email'] ?? '')));
  if ($em !== '') { $isNew = ($first[$em] ?? 0) >= $start; if (!isset($cust[$em])) { $cust[$em] = ['name' => (string)($o['name'] ?? ''), 'email' => $em, 'orders' => 0, 'net' => 0, 'new' => $isNew, 'ever' => $cnt[$em] ?? 1]; if ($isNew) $newC++; else $retC++; } $cust[$em]['orders']++; $cust[$em]['net'] += (int)($mo['net'] ?? 0); if ($isNew && $cust[$em]['orders'] === 1) $newO++; else $retO++; }
  $at = $c['attrib'] ?? null; if ($at && !empty($at['c'])) { $ck = strtolower(str_replace(' ', '_', (string)$at['c'])); $campO[$ck] = $campO[$ck] ?? ['orders' => 0, 'rev' => 0, 'profit' => 0]; $campO[$ck]['orders']++; $campO[$ck]['rev'] += (int)($mo['net'] ?? 0); $campO[$ck]['profit'] += (int)($mo['profit'] ?? 0); }
}
$rank = function ($a, $n, $key) { uasort($a, function ($x, $y) use ($key) { return [$y[$key], $y['units'] ?? $y['orders']] <=> [$x[$key], $x['units'] ?? $x['orders']]; }); $o = []; foreach (array_slice($a, 0, $n, true) as $k => $v) { $v['name'] = $k; $v['rev'] = (int)round($v['rev']); $o[] = $v; } return $o; };
usort($cust, function ($a, $b) { return $b['net'] <=> $a['net']; }); $topC = array_slice($cust, 0, 10);
$everRepeat = 0; foreach ($cnt as $n) if ($n >= 2) $everRepeat++;
$lifetime = 0; foreach ($all as $o) if (empty($o['test'])) $lifetime += (int)($o['money']['net'] ?? 0);
$dOut = []; foreach ($daily as $k => $v) { $v['day'] = $k; $dOut[] = $v; }
$ful = $shipHrs ? round(array_sum($shipHrs) / count($shipHrs) / 24, 1) : null;

// ---------- ad spend + ROAS ----------
$sd = tt_read('ad_spend.json'); $sl = array_values($sd['list'] ?? []); $ads = []; $adTot = ['spend' => 0, 'impr' => 0, 'clicks' => 0, 'results' => 0]; $adList = [];
foreach ($sl as $r) { if (($r['date'] ?? '') < ap_day($start, $tz) || ($r['date'] ?? '') > ap_day($now, $tz)) continue; $adList[] = $r; $k = $r['campaign'];
  if (!isset($ads[$k])) $ads[$k] = ['name' => $k, 'platform' => $r['platform'], 'spend' => 0, 'impressions' => 0, 'clicks' => 0, 'results' => 0];
  $ads[$k]['spend'] += $r['spend']; $ads[$k]['impressions'] += $r['impressions']; $ads[$k]['clicks'] += $r['clicks']; $ads[$k]['results'] += $r['results'];
  $adTot['spend'] += $r['spend']; $adTot['impr'] += $r['impressions']; $adTot['clicks'] += $r['clicks']; $adTot['results'] += $r['results']; }
$adRows = []; $adRev = 0; $adProfit = 0;
foreach ($ads as $k => $a) { $co = $campO[$k] ?? ['orders' => 0, 'rev' => 0, 'profit' => 0]; $v = count($campV[$k] ?? []); $adRev += $co['rev']; $adProfit += $co['profit'];
  $a['visitors'] = $v; $a['orders'] = $co['orders']; $a['revenue'] = $co['rev']; $a['profit'] = $co['profit']; $a['ctr'] = $a['impressions'] ? round($a['clicks'] / $a['impressions'] * 100, 2) : null; $a['cpc'] = $a['clicks'] ? (int)round($a['spend'] / $a['clicks']) : null;
  $a['cpm'] = $a['impressions'] ? (int)round($a['spend'] / $a['impressions'] * 1000) : null; $a['cpr'] = $a['results'] ? (int)round($a['spend'] / $a['results']) : null; $a['cpv'] = $v ? (int)round($a['spend'] / $v) : null;
  $a['roas'] = $a['spend'] ? round($co['rev'] / $a['spend'], 2) : null; $a['cpa'] = $co['orders'] ? (int)round($a['spend'] / $co['orders']) : null; $a['after'] = $co['profit'] - $a['spend']; $adRows[] = $a; }
usort($adRows, function ($x, $y) { return $y['spend'] <=> $x['spend']; });
$margin = $cur['net'] > 0 ? $cur['profit'] / $cur['net'] : null;
$adSum = ['spend' => $adTot['spend'], 'impressions' => $adTot['impr'], 'clicks' => $adTot['clicks'], 'results' => $adTot['results'], 'revenue' => $adRev, 'profit' => $adProfit, 'roas' => $adTot['spend'] ? round($adRev / $adTot['spend'], 2) : null,
  'cpa' => ($adTot['spend'] && array_sum(array_column($adRows, 'orders'))) ? (int)round($adTot['spend'] / array_sum(array_column($adRows, 'orders'))) : null, 'ctr' => $adTot['impr'] ? round($adTot['clicks'] / $adTot['impr'] * 100, 2) : null,
  'cpc' => $adTot['clicks'] ? (int)round($adTot['spend'] / $adTot['clicks']) : null, 'after' => $adProfit - $adTot['spend'], 'mer' => $adTot['spend'] ? round($cur['net'] / $adTot['spend'], 2) : null, 'breakeven' => ($margin && $margin > 0) ? round(1 / $margin, 2) : null];

$avg = function ($t) { return $t['orders'] ? (int)round($t['net'] / $t['orders']) : 0; };
$ordersN = $cur['orders'];
tt_json(['days' => $days, 'now' => $now,
  'sales' => ['cur' => $cur, 'prev' => $prv, 'aov' => $avg($cur), 'itemsPerOrder' => $ordersN ? round($cur['units'] / $ordersN, 2) : 0, 'margin' => $margin !== null ? round($margin * 100, 1) : null, 'lifetime' => $lifetime,
    'change' => ['net' => ap_chg($cur['net'], $prv['net']), 'gross' => ap_chg($cur['gross'], $prv['gross']), 'profit' => ap_chg($cur['profit'], $prv['profit']), 'orders' => ap_chg($cur['orders'], $prv['orders']), 'units' => ap_chg($cur['units'], $prv['units']), 'aov' => ap_chg($avg($cur), $avg($prv))]],
  'daily' => $dOut, 'products' => $rank($prod, 15, 'units'), 'designs' => $rank($design, 15, 'units'), 'colors' => $rank($color, 10, 'units'), 'sizes' => $rank($size, 10, 'units'), 'sides' => $rank($side, 6, 'units'),
  'customers' => ['new' => $newC, 'returning' => $retC, 'newOrders' => $newO, 'retOrders' => $retO, 'total' => count($cust), 'repeatRate' => count($cnt) ? round($everRepeat / count($cnt) * 100, 1) : 0, 'ltv' => count($cnt) ? (int)round($lifetime / count($cnt)) : 0, 'top' => $topC],
  'geo' => ['states' => $rank($state, 15, 'rev'), 'cities' => $rank($city, 10, 'rev')], 'stores' => $storeRev,
  'fulfil' => ['status' => $status, 'avgDaysToShip' => $ful, 'extras' => $ox, 'artRevenue' => $artRev, 'heat' => $ohm],
  'behavior' => ['visitors' => $nv, 'views' => $views, 'pagesPerVisit' => $nv ? round($views / $nv, 2) : 0, 'bounce' => $nv ? round($bounce / $nv * 100, 1) : 0, 'cartRate' => $nv ? round(count($vc) / $nv * 100, 1) : 0, 'hours' => $hourEv],
  'live' => ['now5' => count($liveV5), 'now30' => count($liveV30), 'feed' => $live],
  'ads' => ['sum' => $adSum, 'rows' => $adRows, 'log' => array_slice($adList, 0, 60)]]);
