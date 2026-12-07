<?php
// Blank stock: counts on hand per product / color / size, low alerts, needed-for-open-orders,
// and automatic deduction when an order is marked Printed (or Shipped / Archived without Printed).
// Desk password required. Data: tt_data/stock.json
require __DIR__ . '/money_lib.php';
tt_require_admin();

const TTK_COLORS = ['black', 'gray', 'white'];
const TTK_SIZES = ['S', 'M', 'L', 'XL', '2XL', '3XL'];
function ttk_sizes($g) {
  if (in_array($g, ['tee', 'crew', 'hood', 'jog'], true)) return TTK_SIZES;
  if ($g === 'sock') return ['M', 'L'];
  return ['ONE'];
}
function ttk_colors($g) { return in_array($g, ['mug', 'tum', 'sock'], true) ? ['white'] : TTK_COLORS; }
function ttk_norm_color($c) {
  $c = strtolower(trim((string)$c));
  if (strpos($c, 'gray') !== false || strpos($c, 'grey') !== false || strpos($c, 'heather') !== false) return 'gray';
  if (strpos($c, 'white') !== false || strpos($c, 'cream') !== false) return 'white';
  if (strpos($c, 'black') !== false) return 'black';
  return $c === '' ? '' : $c;
}
function ttk_key($g, $color, $size) {
  $g = (string)$g;
  $col = in_array($g, ['mug', 'tum', 'sock'], true) ? 'white' : ttk_norm_color($color);
  $sizes = ttk_sizes($g);
  $s = strtoupper(trim((string)$size)); $s = str_replace(['XXXL', 'XXL'], ['3XL', '2XL'], $s);
  if ($sizes === ['ONE']) $s = 'ONE';
  elseif ($g === 'sock') $s = ($s === 'L' || $s === 'LARGE') ? 'L' : 'M';
  return $g . '|' . $col . '|' . $s;
}
// blanks an order uses: key => qty (free mug included)
function ttk_order_blanks($o) {
  $its = $o['cart']['items'] ?? [];
  $out = [];
  foreach ($its as $i) {
    $g = (string)($i['g'] ?? ''); if (!isset(TTS_NAMES[$g])) continue;
    $k = ttk_key($g, $i['color'] ?? '', $i['size'] ?? '');
    $out[$k] = ($out[$k] ?? 0) + max(1, (int)($i['qty'] ?? 1));
  }
  if (!empty($o['free_mug'])) { $k = ttk_key('mug', 'white', ''); $out[$k] = ($out[$k] ?? 0) + 1; }
  return $out;
}

$orders = tts_load_orders(!isset($_GET['fast']))['orders'];

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
  $b = tt_body(); $act = (string)($b['action'] ?? '');
  if ($act === 'save') {   // set counts and low levels: rows = [{k, qty, low}]
    $rows = is_array($b['rows'] ?? null) ? $b['rows'] : [];
    $note = tt_clean($b['note'] ?? '', 80);
    tt_update('stock.json', function ($d) use ($rows, $note) {
      if (!isset($d['since'])) $d['since'] = time();
      $d['items'] = $d['items'] ?? [];
      $chg = 0;
      foreach ($rows as $r) {
        $k = (string)($r['k'] ?? ''); if (!preg_match('/^[a-z]+\|[a-z]*\|[A-Z0-9]+$/', $k)) continue;
        $g = explode('|', $k)[0]; if (!isset(TTS_NAMES[$g])) continue;
        $old = $d['items'][$k] ?? ['qty' => 0, 'low' => 0];
        $q = isset($r['qty']) && is_numeric($r['qty']) ? max(0, min(99999, (int)$r['qty'])) : $old['qty'];
        $l = isset($r['low']) && is_numeric($r['low']) ? max(0, min(9999, (int)$r['low'])) : $old['low'];
        if ($q !== $old['qty']) { $d['log'][] = ['at' => time(), 'k' => $k, 'd' => $q - $old['qty'], 'why' => $note !== '' ? $note : 'Count updated']; $chg++; }
        $d['items'][$k] = ['qty' => $q, 'low' => $l];
      }
      $d['log'] = array_slice($d['log'] ?? [], -300);
      return ['data' => $d, 'result' => $chg];
    });
    tt_json(['ok' => true]);
  }
  if ($act === 'receive') {   // add a delivery: rows = [{k, add}]
    $rows = is_array($b['rows'] ?? null) ? $b['rows'] : [];
    $note = tt_clean($b['note'] ?? 'Delivery received', 80);
    tt_update('stock.json', function ($d) use ($rows, $note) {
      if (!isset($d['since'])) $d['since'] = time();
      foreach ($rows as $r) {
        $k = (string)($r['k'] ?? ''); $a = (int)($r['add'] ?? 0);
        if (!preg_match('/^[a-z]+\|[a-z]*\|[A-Z0-9]+$/', $k) || $a === 0 || abs($a) > 9999) continue;
        $it = $d['items'][$k] ?? ['qty' => 0, 'low' => 0];
        $it['qty'] = max(0, $it['qty'] + $a); $d['items'][$k] = $it;
        $d['log'][] = ['at' => time(), 'k' => $k, 'd' => $a, 'why' => $note];
      }
      $d['log'] = array_slice($d['log'] ?? [], -300);
      return ['data' => $d];
    });
    tt_json(['ok' => true]);
  }
  if ($act === 'undo_order') {   // put an order's blanks back (e.g. order moved back to New)
    $id = (string)($b['id'] ?? '');
    $o = null; foreach ($orders as $x) if ($x['key'] === $id) $o = $x;
    if (!$o) tt_json(['error' => 'Order not found'], 404);
    $bl = ttk_order_blanks($o);
    $res = tt_update('stock.json', function ($d) use ($id, $bl) {
      if (empty($d['deducted'][$id])) return ['data' => $d, 'result' => false];
      foreach ($bl as $k => $n) { $it = $d['items'][$k] ?? ['qty' => 0, 'low' => 0]; $it['qty'] += $n; $d['items'][$k] = $it; $d['log'][] = ['at' => time(), 'k' => $k, 'd' => $n, 'why' => 'Put back from order ' . substr($id, -8)]; }
      unset($d['deducted'][$id]);
      return ['data' => $d, 'result' => true];
    });
    tt_json(['ok' => (bool)$res]);
  }
  tt_json(['error' => 'unknown_action'], 400);
}

// GET: deduct blanks for orders that reached Printed / Shipped / Archived since tracking started.
$need = []; $toDeduct = [];
$cur = tt_read('stock.json');
$since = (int)($cur['since'] ?? 0);
foreach ($orders as $o) {
  if (!empty($o['test']) && !isset($_GET['test'])) continue;
  $st = $o['status'] ?? 'new';
  if ($st === 'new' || $st === 'approved') { foreach (ttk_order_blanks($o) as $k => $n) $need[$k] = ($need[$k] ?? 0) + $n; continue; }
  if ($since && in_array($st, ['printed', 'shipped', 'delivered'], true) && (int)($o['status_at'] ?? 0) >= $since && empty($cur['deducted'][$o['key']]) && !empty($o['cart']['items']))
    $toDeduct[$o['key']] = ttk_order_blanks($o);
}
if ($toDeduct) {
  $cur = tt_update('stock.json', function ($d) use ($toDeduct) {
    foreach ($toDeduct as $id => $bl) {
      if (!empty($d['deducted'][$id])) continue;
      foreach ($bl as $k => $n) { $it = $d['items'][$k] ?? ['qty' => 0, 'low' => 0]; $it['qty'] = max(0, $it['qty'] - $n); $d['items'][$k] = $it; $d['log'][] = ['at' => time(), 'k' => $k, 'd' => -$n, 'why' => 'Printed order ' . substr($id, -8)]; }
      $d['deducted'][$id] = time();
    }
    $d['log'] = array_slice($d['log'] ?? [], -300);
    return ['data' => $d, 'result' => $d];
  });
}
$catalog = [];
foreach (TTS_NAMES as $g => $name) $catalog[] = ['g' => $g, 'name' => $name, 'colors' => ttk_colors($g), 'sizes' => ttk_sizes($g)];
tt_json(['items' => $cur['items'] ?? new stdClass(), 'need' => $need ?: new stdClass(), 'since' => $since,
  'log' => array_reverse(array_slice($cur['log'] ?? [], -60)), 'catalog' => $catalog, 'now' => time()]);
