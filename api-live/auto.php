<?php
// Automations: nightly data backup, review-request email after shipping, Monday money report,
// come-back email (with a one-use code) for checkouts that were started but not paid.
// Runs when the owner opens the Command Center, and from a Hostinger cron job using the secret cron link.
// Settings + state: tt_data/auto.json. Backups: tt_library/4_Site_Backups/data_backups/
require __DIR__ . '/money_lib.php';

$cronKey = substr(hash_hmac('sha256', 'tt-cron', tt_admin_key() . '|' . TTS_DATA), 0, 32);
$isCron = PHP_SAPI === 'cli' || isset($_GET['cron']) && tt_admin_key() !== '' && hash_equals($cronKey, (string)$_GET['cron']);
if (!$isCron) tt_require_admin();

$tz = new DateTimeZone('America/New_York');
function tta_defaults() { return ['on' => ['backup' => true, 'review' => true, 'monday' => true, 'comeback' => false], 'review_days' => 7, 'report_to' => 'robert.graham1671@gmail.com', 'started' => time(), 'last' => [], 'reviewed' => [], 'log' => [],
  'comeback_code' => '', 'comeback_offer' => '10% off', 'comeback_started' => 0, 'comeback' => []]; }
function tta_get() { $d = tt_read('auto.json'); $def = tta_defaults(); foreach ($def as $k => $v) if (!isset($d[$k])) $d[$k] = $v; foreach ($def['on'] as $k => $v) if (!isset($d['on'][$k])) $d['on'][$k] = $v; return $d; }
function tta_log(&$d, $job, $msg) { $d['log'][] = ['at' => time(), 'job' => $job, 'msg' => $msg]; $d['log'] = array_slice($d['log'], -80); }
function tta_libdir() { return strpos(TTS_DATA, '/public_html/') === false ? dirname(TTS_DATA) . '/tt_library' : TTS_DATA . '/library'; }
function tta_bdir() { $d = tta_libdir() . '/4_Site_Backups/data_backups'; if (!is_dir($d)) @mkdir($d, 0755, true); return $d; }
function tta_backups() {
  $out = [];
  foreach (glob(tta_bdir() . '/tt_data_*') ?: [] as $f) $out[] = ['name' => basename($f), 'size' => filesize($f), 'at' => filemtime($f)];
  usort($out, function ($a, $b) { return $b['at'] <=> $a['at']; });
  return $out;
}

// ---- job: backup ----
function tta_backup() {
  $dir = tta_bdir(); $stamp = date('Y-m-d_His');
  $files = [];
  $it = new RecursiveIteratorIterator(new RecursiveDirectoryIterator(TTS_DATA, FilesystemIterator::SKIP_DOTS));
  foreach ($it as $f) {
    if (!$f->isFile()) continue;
    $rel = substr($f->getPathname(), strlen(TTS_DATA) + 1);
    if (strpos($rel, 'library/') === 0 || $f->getSize() > 20 * 1048576) continue;
    $files[$rel] = $f->getPathname();
  }
  if (class_exists('ZipArchive')) {
    $path = "$dir/tt_data_$stamp.zip"; $z = new ZipArchive();
    if ($z->open($path, ZipArchive::CREATE | ZipArchive::OVERWRITE) !== true) return 'Could not create the backup file.';
    foreach ($files as $rel => $abs) $z->addFile($abs, $rel);
    $z->close();
  } else {
    $path = "$dir/tt_data_$stamp.json"; $bundle = [];
    foreach ($files as $rel => $abs) $bundle[$rel] = base64_encode((string)file_get_contents($abs));
    file_put_contents($path, json_encode($bundle));
  }
  $all = tta_backups();
  foreach (array_slice($all, 14) as $old) @unlink($dir . '/' . $old['name']);   // keep the newest 14
  return 'Saved ' . basename($path) . ' (' . count($files) . ' files, ' . round(filesize($path) / 1024) . ' KB).';
}

// ---- job: review requests ----
/* 12/07/2026 audit fix: one opt-out check across every list we keep, plus the unsubscribe link and mailing address
   that every marketing email must carry (CAN-SPAM). */
function tta_optout($email) {
  $e = strtolower(trim((string)$email)); if ($e === '') return true;
  $s = tt_read('subscribers.json'); if (!empty($s[$e]['unsub'])) return true;
  $f = TTS_DATA . '/reach/contacts.json'; if (is_file($f)) { $r = json_decode((string)@file_get_contents($f), true); if (!empty($r[$e]['unsub']) || !empty($r[$e]['bounced'])) return true; }
  $f = TTS_DATA . '/oe/suppress.json'; if (is_file($f)) { $x = json_decode((string)@file_get_contents($f), true) ?: []; if (isset($x[$e]) || in_array($e, array_map('strtolower', array_filter($x, 'is_string')), true)) return true; }
  return false;
}
function tta_footer($email, $brand) {
  return "\n--\nDon't want these emails? Unsubscribe in one click: " . tt_unsub_link($email) . "\n" . $brand . " · 6043 U.S. Highway 17-92 North, Suite 184 · Davenport, FL 33896\n";
}
function tta_store_url($store) {
  if ($store === '' || $store === 'Threaded Truths') return tt_site() . '/';
  foreach (tt_read('stores.json') as $path => $name) if ($name === $store) return tt_site() . $path;
  return tt_site() . '/';
}
function tta_review_email($o) {
  $store = $o['store'] ?: 'Threaded Truths';
  $brand = $store === 'Threaded Truths' ? 'Urban Canvas Co.' : $store;
  $first = trim(explode(' ', trim((string)($o['name'] ?? '')))[0] ?? '');
  $words = [];
  foreach (($o['cart']['items'] ?? []) as $i) if (!empty($i['w']) && strpos($i['w'], 'CUSTOM DESIGN') !== 0) $words[] = $i['w'];
  $words = array_values(array_unique($words));
  $url = tta_store_url($store) . '#reviews';
  $body = 'Hi' . ($first !== '' ? " $first" : '') . ",\n\n"
    . 'Your ' . ($words ? implode(' and ', array_slice($words, 0, 2)) . ' ' : '') . "order should be with you by now. We hope you love wearing it.\n\n"
    . "Would you take 30 seconds to leave a quick review? It helps a small, hand-pressed shop more than you know, and it helps the next person find their word.\n\n"
    . "Leave a review: $url\n\n"
    . "If anything is not right with your order, just reply to this email and we will make it right.\n\n"
    . "Thank you for wearing the truth.\n\n$brand\nsupport@threadedtruthsapparelco.com\n" . tta_footer((string)($o['email'] ?? ''), $brand);
  return ['subject' => 'How is your ' . $brand . ' order?', 'body' => $body, 'brand' => $brand];
}
function tta_review(&$d, $orders, $dry = false) {
  $ship = tt_read('shipments.json'); $days = max(1, (int)$d['review_days']);
  $byKey = []; foreach ($orders as $o) $byKey[$o['key']] = $o;
  $sent = 0; $due = [];
  foreach ($ship as $id => $s) {
    if (!empty($d['reviewed'][$id]) || empty($byKey[$id])) continue;
    $o = $byKey[$id];
    if (!empty($o['test']) || ($s['carrier'] ?? '') === 'Hand delivered') continue;
    if ((int)($s['at'] ?? 0) < (int)$d['started']) continue;                 // never email orders shipped before automations started
    if ((int)($s['at'] ?? 0) > time() - $days * 86400) continue;              // not yet
    if (($o['refunded'] ?? 0) > 0 || !empty($o['disputed'])) { $d['reviewed'][$id] = -1; continue; }
    if (!filter_var($o['email'] ?? '', FILTER_VALIDATE_EMAIL) || tta_optout($o['email'])) { $d['reviewed'][$id] = -1; continue; }
    $due[] = $o['name'] ?: $o['email'];
    if ($dry || $sent >= 20) continue;
    $e = tta_review_email($o);
    if (tt_mail($o['email'], $e['subject'], $e['body'], 'support@threadedtruthsapparelco.com', $e['brand'] ?? '')) { $d['reviewed'][$id] = time(); $sent++; }
  }
  return $dry ? $due : $sent;
}

// ---- job: come-back email for unpaid checkouts ----
// Stripe sends checkout.session.expired about 24 h after a shopper leaves checkout. The webhook saves
// their email, their marketing consent and Stripe's recovery link (it reopens the same cart).
function tta_abandoned() {
  $out = [];
  foreach (glob(TTS_DATA . '/abandoned/*.json') ?: [] as $f) { $a = json_decode((string)@file_get_contents($f), true); if (is_array($a) && !empty($a['id'])) $out[$a['id']] = $a; }
  return $out;
}
function tta_comeback_email($a, $code, $offer) {
  $store = (string)($a['store'] ?? '') ?: 'Threaded Truths';
  $brand = $store === 'Threaded Truths' ? 'Urban Canvas Co.' : $store;
  $first = trim(explode(' ', trim((string)($a['name'] ?? '')))[0] ?? '');
  $body = 'Hi' . ($first !== '' ? " $first" : '') . ",\n\n"
    . "You picked out something good and did not get to finish checking out. We saved your cart for you.\n\n"
    . "Finish your order here: " . ($a['recovery'] ?? '') . "\n\n"
    . ($code !== '' ? "Use code $code at checkout for $offer. It works once.\n\n" : '')
    . "Every piece is pressed by hand in Davenport, Florida and ships with tracking.\n\n"
    . "Questions? Just reply to this email.\n\n$brand\nsupport@threadedtruthsapparelco.com\n\n"
    . "You are getting this one email because you started a checkout with us. We will not email you about this cart again.\n" . tta_footer((string)($a['email'] ?? ''), $brand);
  return ['subject' => 'You left something in your cart' . ($code !== '' ? " ($offer inside)" : ''), 'body' => $body, 'brand' => $brand];
}
function tta_comeback(&$d, $orders, $dry = false) {
  $code = trim((string)$d['comeback_code']); $offer = trim((string)$d['comeback_offer']) ?: '10% off';
  $paid = []; foreach ($orders as $o) { $e = strtolower((string)($o['email'] ?? '')); if ($e !== '') $paid[$e] = max($paid[$e] ?? 0, (int)($o['created'] ?? 0)); }
  $sent = 0; $due = [];
  foreach (tta_abandoned() as $id => $a) {
    if (!empty($d['comeback'][$id])) continue;
    $at = strtotime((string)($a['at'] ?? '')) ?: 0; $email = strtolower(trim((string)($a['email'] ?? '')));
    if ($at < (int)$d['comeback_started'] || $at < time() - 4 * 86400) continue;                      // only checkouts left after this was turned on, and recent
    if (!filter_var($email, FILTER_VALIDATE_EMAIL) || empty($a['recovery']) || ($a['consent'] ?? '') === 'opt_out' || tta_optout($email)) { $d['comeback'][$id] = -1; continue; }
    if (($paid[$email] ?? 0) >= $at - 86400 * 2) { $d['comeback'][$id] = -1; continue; }              // they came back and bought
    foreach ($d['comeback'] as $k => $v) if (is_array($v) && ($v['email'] ?? '') === $email && $v['at'] > time() - 14 * 86400) { $d['comeback'][$id] = -1; continue 2; } // one per person per 2 weeks
    $due[] = $a['name'] ?: $email;
    if ($dry || $sent >= 20) continue;
    $e = tta_comeback_email($a, $code, $offer);
    if (tt_mail($email, $e['subject'], $e['body'], 'support@threadedtruthsapparelco.com', $e['brand'] ?? '')) { $d['comeback'][$id] = ['at' => time(), 'email' => $email]; $sent++; }
  }
  return $dry ? $due : $sent;
}

// ---- job: Monday money report ----
function tta_report($orders, $tz, $from, $to) {
  $n = 0; $net = 0; $profit = 0; $ref = 0; $pcs = 0; $words = []; $stores = [];
  foreach ($orders as $o) {
    if (!empty($o['test'])) continue;
    $c = (int)($o['created'] ?? 0); if ($c < $from || $c >= $to) continue;
    $m = $o['money'] ?? []; $n++; $net += (int)($m['net'] ?? 0); $profit += (int)($m['profit'] ?? 0); $ref += (int)($m['refunded'] ?? 0); $pcs += (int)($m['pieces'] ?? 0);
    $s = $o['store'] ?: 'Threaded Truths'; $stores[$s] = ($stores[$s] ?? 0) + (int)($m['net'] ?? 0);
    foreach (($o['cart']['items'] ?? []) as $i) if (!empty($i['w']) && strpos($i['w'], 'CUSTOM DESIGN') !== 0) $words[$i['w']] = ($words[$i['w']] ?? 0) + max(1, (int)($i['qty'] ?? 1));
  }
  arsort($words);
  $open = 0; $ready = 0;
  foreach ($orders as $o) { if (!empty($o['test'])) continue; if (in_array($o['status'], ['new', 'approved'], true)) $open++; if ($o['status'] === 'printed') $ready++; }
  $leads = tt_read('leads.json')['leads'] ?? []; $due = 0; $hot = 0; $today = (new DateTime('now', $tz))->format('Y-m-d');
  foreach ($leads as $l) { if (!empty($l['archived']) || in_array($l['stage'] ?? '', ['won', 'lost'], true)) continue; if (!empty($l['next']) && $l['next'] <= $today) $due++; if (in_array($l['stage'] ?? '', ['interested', 'quote'], true)) $hot++; }
  $st = tt_read('stock.json'); $low = 0; foreach (($st['items'] ?? []) as $it) if (!empty($it['low']) && $it['qty'] <= $it['low']) $low++;
  $set = tts_settings(); $goal = (float)($set['q4_goal'] ?? 0);
  $q4 = 0; $q4s = (new DateTime((new DateTime('now', $tz))->format('Y') . '-10-01 00:00', $tz))->getTimestamp();
  foreach ($orders as $o) if (empty($o['test']) && (int)($o['created'] ?? 0) >= $q4s) $q4 += (int)($o['money']['net'] ?? 0);
  $money = function ($c) { return '$' . number_format($c / 100, 2); };
  // one action for the week
  if ($ready) $act = "Ship the $ready order" . ($ready > 1 ? 's' : '') . " waiting in the Ship tab today.";
  elseif ($open) $act = "Press the $open open order" . ($open > 1 ? 's' : '') . " in the Print queue first thing Monday.";
  elseif ($due) $act = "Call the $due group lead" . ($due > 1 ? 's' : '') . " due for a follow-up (Group leads tab).";
  elseif (!$n) $act = 'No sales last week: post the store link in 3 places today (Facebook, church group, TikTok) using the Analytics link builder, and call 5 churches or teams.';
  elseif ($low) $act = "Reorder: $low blank stock item" . ($low > 1 ? 's are' : ' is') . ' at or under the alert level.';
  else $act = 'Double down on your top design: post it 3 times this week and make one short press video of it.';
  $lines = [
    'Week of ' . (new DateTime('@' . $from))->setTimezone($tz)->format('M j') . ' to ' . (new DateTime('@' . ($to - 1)))->setTimezone($tz)->format('M j, Y'),
    '',
    "Orders: $n   Pieces: $pcs",
    'Sales (after refunds): ' . $money($net) . ($ref ? '   Refunds: ' . $money($ref) : ''),
    'True profit: ' . $money($profit),
    $goal > 0 ? 'Q4 so far: ' . $money($q4) . ' of $' . number_format($goal) . ' goal (' . round($q4 / ($goal * 100) * 100) . '%)' : 'Q4 so far: ' . $money($q4),
  ];
  if (count($stores) > 1) { $lines[] = ''; $lines[] = 'By store:'; foreach ($stores as $s => $v) $lines[] = "  $s: " . $money($v); }
  if ($words) { $lines[] = ''; $lines[] = 'Top designs: ' . implode(', ', array_map(function ($w, $q) { return "$w ($q)"; }, array_slice(array_keys($words), 0, 5), array_slice(array_values($words), 0, 5))); }
  $lines[] = ''; $lines[] = "Right now: $open to press, $ready to ship, $due lead follow-ups due, $hot hot leads, $low stock alerts.";
  $lines[] = ''; $lines[] = 'YOUR ONE ACTION THIS WEEK: ' . $act;
  $lines[] = ''; $lines[] = 'Open the Command Center: ' . tt_site() . '/desk/';
  return ['subject' => 'Monday money report: ' . $money($net) . ' sales, ' . $money($profit) . ' profit', 'body' => implode("\n", $lines) . "\n"];
}
function tta_week_bounds($tz) {   // last full Mon-Sun week
  $mon = new DateTime('monday this week', $tz); $mon->setTime(0, 0);
  $to = $mon->getTimestamp(); $from = (clone $mon)->modify('-7 days')->getTimestamp();
  return [$from, $to, $mon->format('o-\WW')];
}

// ---- run due jobs ----
function tta_run($tz, $force = '') {
  $d = tta_get(); $done = [];
  $orders = null; $ld = function () use (&$orders) { if ($orders === null) $orders = tts_load_orders(true)['orders']; return $orders; };
  if (($d['on']['backup'] && time() - (int)($d['last']['backup'] ?? 0) > 20 * 3600) || $force === 'backup') {
    $msg = tta_backup(); $d['last']['backup'] = time(); tta_log($d, 'backup', $msg); $done[] = 'backup';
  }
  if (($d['on']['review'] && time() - (int)($d['last']['review'] ?? 0) > 3 * 3600) || $force === 'review') {
    $n = tta_review($d, $ld()); $d['last']['review'] = time(); if ($n) tta_log($d, 'review', "Sent $n review request" . ($n > 1 ? 's' : '') . '.'); $done[] = 'review';
  }
  if (($d['on']['comeback'] && time() - (int)($d['last']['comeback'] ?? 0) > 3000) || $force === 'comeback') {
    $n = tta_comeback($d, $ld()); $d['last']['comeback'] = time(); if ($n) tta_log($d, 'comeback', "Sent $n come-back email" . ($n > 1 ? 's' : '') . '.'); $done[] = 'comeback';
  }
  $now = new DateTime('now', $tz); list($from, $to, $wk) = tta_week_bounds($tz);
  if (($d['on']['monday'] && $now->format('N') === '1' && (int)$now->format('G') >= 7 && ($d['last']['monday'] ?? '') !== $wk) || $force === 'monday') {
    $r = tta_report($ld(), $tz, $from, $to);
    $to_ = (string)$d['report_to'];
    $ok = filter_var($to_, FILTER_VALIDATE_EMAIL) && tt_mail($to_, ($force === 'monday' ? '[Preview] ' : '') . $r['subject'], $r['body']);
    if ($force !== 'monday') $d['last']['monday'] = $wk;
    tta_log($d, 'monday', $ok ? 'Money report emailed.' : 'Money report could not be emailed: ' . ($GLOBALS['TT_MAIL_ERR'] ?? 'check the address'));
    $done[] = 'monday';
  }
  if ($done) tt_update('auto.json', function ($cur) use ($d) { $cur = array_merge($cur, $d); return ['data' => $cur]; });
  return $done;
}

if ($isCron) { $done = tta_run($tz); tt_json(['ok' => true, 'ran' => $done]); }

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
  $b = tt_body(); $act = (string)($b['action'] ?? '');
  if ($act === 'run') {
    $force = in_array($b['job'] ?? '', ['backup', 'review', 'monday', 'comeback'], true) ? $b['job'] : '';
    $done = tta_run($tz, $force);
    tt_json(['ok' => true, 'ran' => $done]);
  }
  if ($act === 'settings') {
    tt_update('auto.json', function ($d) use ($b) {
      $def = tta_defaults(); foreach ($def as $k => $v) if (!isset($d[$k])) $d[$k] = $v;
      foreach (['backup', 'review', 'monday', 'comeback'] as $j) if (isset($b['on'][$j])) $d['on'][$j] = (bool)$b['on'][$j];
      if (!empty($b['on']['comeback']) && empty($d['comeback_started'])) $d['comeback_started'] = time();
      if (isset($b['comeback_code'])) $d['comeback_code'] = strtoupper(preg_replace('/[^A-Za-z0-9]/', '', (string)$b['comeback_code']));
      if (isset($b['comeback_offer'])) $d['comeback_offer'] = mb_substr(trim(strip_tags((string)$b['comeback_offer'])), 0, 40);
      if (isset($b['review_days'])) $d['review_days'] = max(3, min(30, (int)$b['review_days']));
      if (isset($b['report_to']) && filter_var($b['report_to'], FILTER_VALIDATE_EMAIL)) $d['report_to'] = $b['report_to'];
      return ['data' => $d];
    });
    tt_json(['ok' => true]);
  }
  if ($act === 'preview') {
    $job = (string)($b['job'] ?? '');
    $orders = tts_load_orders(true)['orders'];
    if ($job === 'monday') { list($f, $t) = tta_week_bounds($tz); tt_json(tta_report($orders, $tz, $f, $t)); }
    if ($job === 'review') {
      $d = tta_get(); $due = tta_review($d, $orders, true);
      $sample = null; foreach ($orders as $o) if (empty($o['test'])) { $sample = $o; break; }
      $e = tta_review_email($sample ?: ['name' => 'Jane', 'store' => 'Threaded Truths', 'cart' => ['items' => [['w' => 'REDEEMED']]]]);
      tt_json($e + ['due' => $due]);
    }
    if ($job === 'comeback') {
      $d = tta_get(); $due = tta_comeback($d, $orders, true);
      $e = tta_comeback_email(['name' => 'Jane Smith', 'store' => 'Threaded Truths', 'recovery' => '(Stripe link that reopens their cart)'], trim((string)$d['comeback_code']) ?: 'YOURCODE', trim((string)$d['comeback_offer']) ?: '10% off');
      tt_json($e + ['due' => $due]);
    }
    tt_json(['error' => 'unknown_job'], 400);
  }
  tt_json(['error' => 'unknown_action'], 400);
}

$d = tta_get();
list($f, $t, $wk) = tta_week_bounds($tz);
$ab = tta_abandoned(); $abE = count(array_filter($ab, function ($a) { return !empty($a['email']); }));
tt_json(['on' => $d['on'], 'review_days' => $d['review_days'], 'comeback_code' => $d['comeback_code'], 'comeback_offer' => $d['comeback_offer'],
  'comeback_sent' => count(array_filter($d['comeback'], 'is_array')), 'abandoned' => count($ab), 'abandoned_email' => $abE, 'report_to' => $d['report_to'], 'last' => $d['last'], 'started' => $d['started'],
  'reviewed' => count(array_filter($d['reviewed'], function ($v) { return $v > 0; })), 'log' => array_reverse($d['log']),
  'backups' => array_slice(tta_backups(), 0, 14), 'zip' => class_exists('ZipArchive'),
  'cron_url' => tt_site() . '/api/auto.php?cron=' . $cronKey, 'now' => time()]);
