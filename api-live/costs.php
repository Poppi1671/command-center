<?php
/* RUNNING COSTS (Oct 31 2026) - what it actually costs to run the machine, measured not guessed.
   Every AI call in the Command Center can log one line here; the rates are his to edit because
   model prices move. Fixed costs (hosting, domains, blanks, film) sit beside the AI spend so the
   number on the screen is the real number.
   Desk:  GET ?a=now|month&m=YYYY-MM     POST {a:rates|caps|fixed|note}
   Other tools: require_once this file, then tt_cost_log('voices','tts-1', $chars, 'chars');
   Data:  tt_data/costs.json */
declare(strict_types=1);
require_once __DIR__ . '/svc_lib.php';

/* Starting rates, in US dollars. Checked Oct 31 2026. He can change every one of these.
   unit: what we count. per: how many units the price covers. */
const CO_RATES = [
  'tts-1'            => ['usd' => 15.00, 'per' => 1000000, 'unit' => 'chars', 'name' => 'Voice (tts-1)'],
  'tts-1-hd'         => ['usd' => 30.00, 'per' => 1000000, 'unit' => 'chars', 'name' => 'Voice HD (tts-1-hd)'],
  'gpt-4o-mini-tts'  => ['usd' => 12.00, 'per' => 1000000, 'unit' => 'chars', 'name' => 'Voice (4o-mini-tts)'],
  'gpt-4.1-mini-in'  => ['usd' =>  0.40, 'per' => 1000000, 'unit' => 'tokens', 'name' => 'Research in'],
  'gpt-4.1-mini-out' => ['usd' =>  1.60, 'per' => 1000000, 'unit' => 'tokens', 'name' => 'Research out'],
  'gpt-4o-mini-in'   => ['usd' =>  0.15, 'per' => 1000000, 'unit' => 'tokens', 'name' => 'Chat in'],
  'gpt-4o-mini-out'  => ['usd' =>  0.60, 'per' => 1000000, 'unit' => 'tokens', 'name' => 'Chat out'],
  'gpt-image-1-mini' => ['usd' =>  0.011, 'per' => 1,      'unit' => 'images', 'name' => 'Picture (mini)'],
  'gpt-image-1-low'  => ['usd' =>  0.011, 'per' => 1,      'unit' => 'images', 'name' => 'Picture (low)'],
  'gpt-image-1-medium'=>['usd' =>  0.042, 'per' => 1,      'unit' => 'images', 'name' => 'Picture (medium)'],
  'gpt-image-1-high' => ['usd' =>  0.167, 'per' => 1,      'unit' => 'images', 'name' => 'Picture (high)'],
  'dataforseo'       => ['usd' =>  0.003, 'per' => 1,      'unit' => 'calls',  'name' => 'SEO lookup'],
  /* 12/07/2026: the Companion answers with gpt-4.1 first and searches the web; these were logged at the cheaper rate or $0. List prices, estimates. */
  'gpt-4.1-in'       => ['usd' =>  2.00, 'per' => 1000000, 'unit' => 'tokens', 'name' => 'Smart chat in (4.1)'],
  'gpt-4.1-out'      => ['usd' =>  8.00, 'per' => 1000000, 'unit' => 'tokens', 'name' => 'Smart chat out (4.1)'],
  'web-search'       => ['usd' =>  0.025, 'per' => 1,      'unit' => 'calls',  'name' => 'Web search'],
];
/* The tools that can spend, and the friendly name he sees. */
const CO_TOOLS = [
  'voices'    => 'Voices',
  'narrator'  => 'The Narrator',
  'research'  => 'Product Research',
  'companion' => 'The Companion',
  'images'    => 'Pictures',
  'machine'   => 'The Outreach Machine',
  'lab'       => 'The Product Lab',
  'grace'     => 'Grace (website assistant)',
  'lounge'    => 'The Lounge',
  'other'     => 'Everything else',
];
/* Tools whose code calls tt_cost_log today. The rest show as not wired yet rather than
   as "$0 spent", because a zero you cannot trust is worse than no number at all. */
const CO_WIRED = ['voices', 'narrator', 'research', 'companion', 'images', 'grace', 'lounge'];
const CO_FIXED_DEFAULT = [
  ['what' => 'Domain names (18 of them)',      'usd' => 545.39, 'every' => 'year',  'note' => 'read from the real Hostinger bill'],
  ['what' => 'Business Web Hosting',           'usd' => 167.88, 'every' => 'year',  'note' => 'paid up to Sept 2029'],
  ['what' => 'KVM 2 server (Ollama)',          'usd' => 17.99,  'every' => 'month', 'note' => 'running since Sept 2025 - is it earning?'],
  ['what' => 'Business email (monthly one)',   'usd' => 5.98,   'every' => 'month', 'note' => ''],
  ['what' => 'Business email (3 more)',        'usd' => 21.24,  'every' => 'year',  'note' => 'after the trial'],
  ['what' => 'Hostinger Reach 100',            'usd' => 17.88,  'every' => 'year',  'note' => 'in trial'],
];

function co_all()   { $d = tt_read('costs.json'); return is_array($d) ? $d : []; }
function co_month() { return date('Y-m'); }
function co_rates() {
  $d = co_all(); $out = CO_RATES;
  foreach ((array)($d['rates'] ?? []) as $k => $r) {
    if (!isset($out[$k])) continue;
    if (isset($r['usd'])) $out[$k]['usd'] = max(0, (float)$r['usd']);
    if (isset($r['per'])) $out[$k]['per'] = max(1, (int)$r['per']);
  }
  return $out;
}
function co_caps()  { $d = co_all(); return (array)($d['caps'] ?? []); }
function co_fixed() { $d = co_all(); $f = (array)($d['fixed'] ?? []); return $f ?: CO_FIXED_DEFAULT; }

/* ---- the one line every spending tool calls ---- */
function tt_cost_log($tool, $model, $units, $unitName = '') {
  $tool  = preg_replace('/[^a-z0-9_]/', '', strtolower((string)$tool));
  $model = preg_replace('/[^a-zA-Z0-9._-]/', '', (string)$model);
  $units = (float)$units;
  if ($tool === '' || $units <= 0) return;
  if (!isset(CO_TOOLS[$tool])) $tool = 'other';
  $R = co_rates();
  $r = $R[$model] ?? null;
  $usd = $r ? ($units / $r['per']) * $r['usd'] : 0.0;
  $m = co_month();
  @tt_update('costs.json', function ($d) use ($m, $tool, $model, $units, $usd, $unitName) {
    $row = (array)($d['months'][$m]['tools'][$tool] ?? ['calls' => 0, 'units' => 0, 'usd' => 0, 'models' => []]);
    $row['calls'] = (int)$row['calls'] + 1;
    $row['units'] = (float)$row['units'] + $units;
    $row['usd']   = round((float)$row['usd'] + $usd, 6);
    $mr = (array)($row['models'][$model] ?? ['calls' => 0, 'units' => 0, 'usd' => 0, 'unit' => $unitName]);
    $mr['calls'] = (int)$mr['calls'] + 1;
    $mr['units'] = (float)$mr['units'] + $units;
    $mr['usd']   = round((float)$mr['usd'] + $usd, 6);
    if ($unitName) $mr['unit'] = $unitName;
    $row['models'][$model] = $mr;
    $d['months'][$m]['tools'][$tool] = $row;
    $d['months'][$m]['usd'] = round((float)($d['months'][$m]['usd'] ?? 0) + $usd, 6);
    $d['months'][$m]['calls'] = (int)($d['months'][$m]['calls'] ?? 0) + 1;
    /* keep 18 months, no more */
    if (count((array)($d['months'] ?? [])) > 18) { ksort($d['months']); $d['months'] = array_slice($d['months'], -18, null, true); }
    return ['data' => $d];
  });
}
/* ---- a tool asks "am I still allowed to spend?" ---- */
function tt_cost_ok($tool) {
  $caps = co_caps();
  $cap = (float)($caps[$tool] ?? 0);
  if ($cap <= 0) return [true, ''];
  $d = co_all();
  $spent = (float)($d['months'][co_month()]['tools'][$tool]['usd'] ?? 0);
  if ($spent < $cap) return [true, ''];
  return [false, 'The monthly limit for ' . (CO_TOOLS[$tool] ?? $tool) . ' ($' . number_format($cap, 2) . ') is used up. Raise it in Running Costs or wait for next month.'];
}

/* 12/07/2026 audit fix: the caps set in Running Costs were shown but never checked. Spending tools call this first;
   it stops the request with a plain message once the month's cap for that tool is used up. No cap set = no limit. */
function tt_cost_guard($tool) {
  [$ok, $msg] = tt_cost_ok($tool);
  if ($ok) return;
  http_response_code(429); header('Content-Type: application/json; charset=utf-8');
  echo json_encode(['ok' => false, 'err' => $msg, 'error' => $msg, 'capped' => true]); exit;
}

/* ---- meters that already exist on disk, read straight ---- */
function co_meters() {
  $out = [];
  foreach ([['narration', 'The Narrator'], ['voices', 'Voices']] as $x) {
    $f = TTS_DATA . '/' . $x[0] . '/usage.json';
    if (!is_file($f)) continue;
    $u = json_decode((string)file_get_contents($f), true);
    if (!is_array($u)) continue;
    $out[$x[0]] = ['name' => $x[1], 'chars' => (int)($u[co_month()] ?? 0), 'cap' => (int)tt_c('TT_VOICE_CAP', '60000')];
  }
  return $out;
}

/* ---- the picture for one month ---- */
function co_view($m) {
  if (!preg_match('~^\d{4}-\d{2}$~', (string)$m)) $m = co_month();
  $d = co_all();
  $M = (array)($d['months'][$m] ?? []);
  $R = co_rates(); $caps = co_caps();
  $tools = [];
  foreach (CO_TOOLS as $k => $name) {
    $row = (array)($M['tools'][$k] ?? []);
    $tools[] = ['key' => $k, 'name' => $name,
      'calls' => (int)($row['calls'] ?? 0), 'units' => (float)($row['units'] ?? 0),
      'usd' => round((float)($row['usd'] ?? 0), 4), 'cap' => (float)($caps[$k] ?? 0),
      'wired' => in_array($k, CO_WIRED, true),
      'models' => (array)($row['models'] ?? [])];
  }
  usort($tools, function ($x, $y) { return $y['usd'] <=> $x['usd']; });
  $ai = round((float)($M['usd'] ?? 0), 4);
  $fixed = 0.0;
  foreach (co_fixed() as $f) {
    $u = (float)($f['usd'] ?? 0);
    $fixed += (($f['every'] ?? 'month') === 'year') ? $u / 12 : $u;
  }
  /* where the month is likely to land, by how far through it we are */
  $proj = $ai;
  if ($m === co_month()) {
    $day = max(1, (int)date('j'));
    $days = (int)date('t');
    $proj = round($ai / $day * $days, 2);
  }
  $months = array_keys((array)($d['months'] ?? []));
  rsort($months);
  if (!in_array(co_month(), $months, true)) array_unshift($months, co_month());
  return ['month' => $m, 'ai' => $ai, 'projected' => round($proj, 2),
    'fixed' => round($fixed, 2), 'total' => round($ai + $fixed, 2),
    'total_projected' => round($proj + $fixed, 2),
    'calls' => (int)($M['calls'] ?? 0), 'tools' => $tools, 'rates' => $R, 'caps' => $caps,
    'fixed_rows' => co_fixed(), 'meters' => co_meters(), 'months' => array_slice($months, 0, 18),
    'tool_names' => CO_TOOLS, 'note' => (string)($d['note'] ?? '')];
}

/* =========== router (only runs when this file is called directly) =========== */
if (basename((string)($_SERVER['SCRIPT_FILENAME'] ?? '')) !== basename(__FILE__)) return;

tt_require_admin();
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($method === 'GET') {
  tt_json(['ok' => true] + co_view($_GET['m'] ?? co_month()));
}
$b = tt_body();
$op = (string)($b['a'] ?? '');

if ($op === 'rates') {
  $in = (array)($b['rates'] ?? []);
  $clean = [];
  foreach ($in as $k => $r) {
    if (!isset(CO_RATES[$k])) continue;
    $clean[$k] = ['usd' => max(0, (float)($r['usd'] ?? 0)), 'per' => max(1, (int)($r['per'] ?? 1000000))];
  }
  tt_update('costs.json', function ($d) use ($clean) { $d['rates'] = $clean; return ['data' => $d]; });
  tt_json(['ok' => true] + co_view(co_month()));
}
if ($op === 'caps') {
  $in = (array)($b['caps'] ?? []);
  $clean = [];
  foreach ($in as $k => $v) { if (isset(CO_TOOLS[$k])) $clean[$k] = max(0, (float)$v); }
  tt_update('costs.json', function ($d) use ($clean) { $d['caps'] = $clean; return ['data' => $d]; });
  tt_json(['ok' => true] + co_view(co_month()));
}
if ($op === 'fixed') {
  $in = (array)($b['fixed'] ?? []);
  $clean = [];
  foreach ($in as $f) {
    $w = tt_clean($f['what'] ?? '', 60);
    if ($w === '') continue;
    $clean[] = ['what' => $w, 'usd' => max(0, (float)($f['usd'] ?? 0)),
      'every' => (($f['every'] ?? 'month') === 'year' ? 'year' : 'month'),
      'note' => tt_clean($f['note'] ?? '', 80)];
    if (count($clean) >= 30) break;
  }
  tt_update('costs.json', function ($d) use ($clean) { $d['fixed'] = $clean; return ['data' => $d]; });
  tt_json(['ok' => true] + co_view(co_month()));
}
if ($op === 'note') {
  $n = tt_clean($b['note'] ?? '', 400);
  tt_update('costs.json', function ($d) use ($n) { $d['note'] = $n; return ['data' => $d]; });
  tt_json(['ok' => true] + co_view(co_month()));
}
if ($op === 'test') {   // prove the meter works without spending anything
  tt_cost_log('other', 'tts-1', 1000, 'chars');
  tt_json(['ok' => true, 'logged' => '1,000 characters of tts-1 as a test'] + co_view(co_month()));
}
tt_json(['error' => 'Unknown action.'], 400);
