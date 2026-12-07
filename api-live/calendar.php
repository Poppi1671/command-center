<?php
// Command Center calendar. GET (desk password) -> JSON events + private feed link.
// GET ?feed=TOKEN -> iCalendar feed that Google Calendar / phones subscribe to (read-only, no customer emails or phone numbers).
// ?rotate=1 (desk password) makes a new feed link and turns the old one off.
require __DIR__ . '/svc_lib.php';

function cal_token($rotate = false) {
  $p = tt_path('calendar_token.txt');
  $t = is_file($p) ? trim((string)file_get_contents($p)) : '';
  if ($rotate || strlen($t) < 32) { $t = bin2hex(random_bytes(20)); @file_put_contents($p, $t); }
  return $t;
}
function cal_day($s) { $t = strtotime((string)$s); return $t ? date('Y-m-d', $t) : ''; }
function cal_add_days($day, $n) { return date('Y-m-d', strtotime($day . ' +' . $n . ' days')); }


function cal_easter($y) { $a=$y%19;$b=intdiv($y,100);$c=$y%100;$d=intdiv($b,4);$e=$b%4;$f=intdiv($b+8,25);$g=intdiv($b-$f+1,3);$h=(19*$a+$b-$d-$g+15)%30;$i=intdiv($c,4);$k=$c%4;$l=(32+2*$e+2*$i-$h-$k)%7;$m=intdiv($a+11*$h+22*$l,451);$mo=intdiv($h+$l-7*$m+114,31);$dy=(($h+$l-7*$m+114)%31)+1; return sprintf('%04d-%02d-%02d',$y,$mo,$dy); }
function cal_nth($y, $m, $dow, $n) { // nth weekday (dow: 0=Sun) of month; n=-1 for last
  if ($n < 0) { $t = strtotime("$y-$m-01 +1 month -1 day"); while ((int)date('w', $t) !== $dow) $t -= 86400; return date('Y-m-d', $t); }
  $t = strtotime("$y-$m-01"); while ((int)date('w', $t) !== $dow) $t += 86400; return date('Y-m-d', $t + 7 * 86400 * ($n - 1));
}
// Holidays and selling moments. peak = biggest apparel demand (trending), seasonal = solid themed sales, evergreen = season-long campaigns.
function cal_holidays() {
  $out = []; $from = date('Y-m-d', strtotime('-31 days')); $to = date('Y-m-d', strtotime('+430 days'));
  foreach ([(int)date('Y'), (int)date('Y') + 1] as $y) {
    $e = cal_easter($y); $tg = cal_nth($y, 11, 4, 4); $ld = cal_nth($y, 9, 1, 1);
    $list = [
      ["$y-01-01", "New Year's Day", 'seasonal'], [cal_nth($y, 1, 1, 3), 'MLK Day', 'seasonal'], ["$y-02-01", 'Black History Month begins', 'seasonal'],
      [cal_nth($y, 2, 0, 2), 'Super Bowl Sunday', 'seasonal'], ["$y-02-14", "Valentine's Day", 'peak'], [cal_nth($y, 2, 1, 3), "Presidents' Day", 'seasonal'],
      [date('Y-m-d', strtotime("$e -47 days")), 'Mardi Gras', 'seasonal'], [date('Y-m-d', strtotime("$e -46 days")), 'Ash Wednesday', 'seasonal'],
      ["$y-03-01", "Women's History Month begins", 'seasonal'], ["$y-03-01", 'Spring youth sports season', 'evergreen'], ["$y-03-17", "St. Patrick's Day", 'seasonal'],
      [date('Y-m-d', strtotime("$e -7 days")), 'Palm Sunday', 'seasonal'], [date('Y-m-d', strtotime("$e -2 days")), 'Good Friday', 'seasonal'], [$e, 'Easter Sunday', 'peak'],
      ["$y-04-22", 'Earth Day', 'seasonal'], ["$y-05-01", 'Wedding season', 'evergreen'], [cal_nth($y, 5, 4, 1), 'National Day of Prayer', 'seasonal'],
      [cal_nth($y, 5, 1, 1), 'Teacher Appreciation Week', 'seasonal'], ["$y-05-06", 'Nurses Week', 'seasonal'], [cal_nth($y, 5, 0, 2), "Mother's Day", 'peak'],
      ["$y-05-15", 'Graduation season', 'peak'], [cal_nth($y, 5, 1, -1), 'Memorial Day', 'seasonal'], [date('Y-m-d', strtotime("$e +49 days")), 'Pentecost', 'seasonal'],
      ["$y-06-01", 'Family reunion season', 'evergreen'], [cal_nth($y, 6, 0, 3), "Father's Day", 'peak'], ["$y-06-19", 'Juneteenth', 'peak'],
      ["$y-07-04", 'Independence Day', 'peak'], ["$y-08-01", 'Back to school', 'peak'], ["$y-08-25", 'Football and homecoming season', 'evergreen'],
      [$ld, 'Labor Day', 'seasonal'], [date('Y-m-d', strtotime("$ld +6 days")), 'Grandparents Day', 'seasonal'], ["$y-09-15", 'Hispanic Heritage Month begins', 'seasonal'],
      ["$y-10-01", 'Pastor Appreciation Month', 'evergreen'], ["$y-10-01", 'Breast Cancer Awareness Month', 'evergreen'], [cal_nth($y, 10, 0, 2), 'Clergy Appreciation Day', 'seasonal'],
      ["$y-10-31", 'Halloween', 'peak'], ["$y-11-11", 'Veterans Day', 'seasonal'], [$tg, 'Thanksgiving', 'peak'],
      [date('Y-m-d', strtotime("$tg +1 day")), 'Black Friday', 'peak'], [date('Y-m-d', strtotime("$tg +2 days")), 'Small Business Saturday', 'peak'],
      [date('Y-m-d', strtotime("$tg +4 days")), 'Cyber Monday', 'peak'], [date('Y-m-d', strtotime("$tg +5 days")), 'Giving Tuesday', 'peak'],
      ["$y-12-25", 'Christmas', 'peak'], ["$y-12-26", 'Kwanzaa begins', 'seasonal'], ["$y-12-31", "New Year's Eve", 'seasonal'],
    ];
    foreach ($list as $h) {
      if ($h[0] >= $from && $h[0] <= $to) $out[] = ['date' => $h[0], 'title' => $h[1], 'type' => $h[2], 'tab' => 'crm'];
      if ($h[2] === 'peak' && !in_array($h[1], ['Thanksgiving', 'Small Business Saturday', 'Cyber Monday'], true)) { $p = date('Y-m-d', strtotime($h[0] . ' -45 days')); if ($p >= $from && $p <= $to) $out[] = ['date' => $p, 'title' => 'Start promoting: ' . $h[1], 'type' => 'peak', 'tab' => 'crm']; }
    }
  }
  return $out;
}
function cal_events() {
  $ev = [];
  $year = (int)date('Y');
  // Fixed business dates
  foreach ([
    [$year . '-10-12', 'Grand Opening sale ends 11:59 PM', 'deadline'],
    [$year . '-12-12', 'Christmas order cutoff (USPS)', 'deadline'],
    [$year . '-12-31', 'Q4 ends: goal check', 'deadline'],
  ] as $f) $ev[] = ['date' => $f[0], 'title' => $f[1], 'type' => $f[2], 'tab' => 'home'];

  // Group leads follow-ups
  $leads = tt_read('leads.json');
  foreach (($leads['leads'] ?? []) as $id => $l) {
    if (!is_array($l) || empty($l['next'])) continue;
    if (preg_match('/won|lost|archived/i', (string)($l['stage'] ?? ''))) continue;
    $ev[] = ['date' => cal_day($l['next']), 'title' => 'Follow up: ' . ($l['org'] ?? 'group lead'), 'type' => 'lead', 'tab' => 'leads'];
  }

  // Outreach (GGFG / GPTS) follow-ups
  $o = tt_read('outreach.json');
  foreach (($o['contacts'] ?? []) as $id => $c) {
    if (!is_array($c)) continue;
    if (preg_match('/replied|booked|won|closed|not interested/i', (string)($c['status'] ?? ''))) continue;
    $biz = ($c['business'] ?? 'GGFG');
    foreach (['followUp1' => 'Follow-up 1', 'followUp2' => 'Follow-up 2'] as $k => $lab) {
      if (!empty($c[$k])) $ev[] = ['date' => cal_day($c[$k]), 'title' => $biz . ' ' . $lab . ': ' . ($c['orgName'] ?? ''), 'type' => 'outreach', 'tab' => 'outreach'];
    }
  }

  // Orders: print and ship-by dates (2 days after payment), real orders only
  // 12/07/2026 audit fix: the desk saves "printed / shipped / archived" in order_status.json, not in the order file,
  // so read it here too. Fully refunded orders drop off as well. Before this, Ship-by reminders never cleared.
  $ost = tt_read('order_status.json'); if (!is_array($ost)) $ost = [];
  $refd = []; $rdir = tt_path('refunds');
  if (is_dir($rdir)) foreach (glob($rdir . '/*.json') as $rf) { $r = json_decode((string)file_get_contents($rf), true); if (is_array($r) && !empty($r['payment_intent'])) $refd[(string)$r['payment_intent']] = max($refd[(string)$r['payment_intent']] ?? 0, (float)($r['amount_refunded'] ?? 0)); }
  $dir = tt_path('orders');
  if (is_dir($dir)) foreach (glob($dir . '/*.json') as $f) {
    $x = json_decode((string)file_get_contents($f), true);
    if (!is_array($x) || !empty($x['test'])) continue;
    $oid = (string)($x['id'] ?? basename($f, '.json'));
    $st = strtolower((string)(is_array($ost[$oid] ?? null) ? ($ost[$oid]['status'] ?? '') : ($x['status'] ?? '')));
    if (in_array($st, ['shipped', 'delivered', 'archived', 'refunded', 'canceled', 'cancelled'], true)) continue;
    $pi = (string)($x['payment_intent'] ?? ''); if ($pi !== '' && isset($refd[$pi]) && $refd[$pi] >= (float)($x['total'] ?? 0) && (float)($x['total'] ?? 0) > 0) continue;
    $d = cal_day($x['created'] ?? '');
    if ($d === '') continue;
    $ev[] = ['date' => cal_add_days($d, 2), 'title' => 'Ship by: ' . ($x['store'] ?? 'order') . ' order ' . substr((string)($x['id'] ?? ''), -6), 'type' => 'order', 'tab' => 'orders'];
  }
  // CRM tasks (open only)
  $crm = tt_read('crm.json');
  foreach (($crm['tasks'] ?? []) as $t) {
    if (!is_array($t) || !empty($t['done']) || empty($t['due'])) continue;
    $ev[] = ['date' => cal_day($t['due']), 'title' => 'Task: ' . ($t['title'] ?? ''), 'type' => 'task', 'tab' => 'crm'];
  }
  foreach (cal_holidays() as $h) $ev[] = $h;
  $ev = array_values(array_filter($ev, function ($e) { return $e['date'] !== ''; }));
  usort($ev, function ($a, $b) { return strcmp($a['date'], $b['date']); });
  return $ev;
}

function ics_esc($s) { return str_replace(["\\", ";", ",", "\n"], ["\\\\", "\\;", "\\,", "\\n"], (string)$s); }

if (isset($_GET['feed'])) {
  $tok = cal_token();
  if (!is_string($_GET['feed']) || !hash_equals($tok, $_GET['feed'])) { http_response_code(404); exit('Not found'); }
  header('Content-Type: text/calendar; charset=utf-8');
  header('Content-Disposition: inline; filename="command-center.ics"');
  $out = "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//3G's Apparel Group//Command Center//EN\r\nCALSCALE:GREGORIAN\r\nMETHOD:PUBLISH\r\nX-WR-CALNAME:3G's Command Center\r\nX-WR-TIMEZONE:America/New_York\r\nREFRESH-INTERVAL;VALUE=DURATION:PT1H\r\n";
  $stamp = gmdate('Ymd\THis\Z');
  foreach (cal_events() as $i => $e) {
    $d = str_replace('-', '', $e['date']);
    $out .= "BEGIN:VEVENT\r\nUID:" . md5($e['date'] . $e['title']) . "@3gs-command-center\r\nDTSTAMP:$stamp\r\nDTSTART;VALUE=DATE:$d\r\nDTEND;VALUE=DATE:" . date('Ymd', strtotime($e['date'] . ' +1 day')) . "\r\nSUMMARY:" . ics_esc($e['title']) . "\r\nCATEGORIES:" . strtoupper($e['type']) . "\r\nEND:VEVENT\r\n";
  }
  echo $out . "END:VCALENDAR\r\n";
  exit;
}

tt_require_admin();
$tok = cal_token(!empty($_GET['rotate']));
$feed = 'https://' . ($_SERVER['HTTP_HOST'] ?? 'threadedtruthsapparelco.com') . '/api/calendar.php?feed=' . $tok;
tt_json(['ok' => true, 'events' => cal_events(), 'feed' => $feed, 'today' => date('Y-m-d')]);
