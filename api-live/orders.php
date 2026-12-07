<?php
// Order Desk data: list orders (with profit) and change status. Desk password required.
require __DIR__ . '/money_lib.php';
tt_require_admin();
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
  $b = tt_body();   // 12/07/2026: 'delivered' added between shipped and archived
  $id = (string)($b['id'] ?? ''); $st = (string)($b['status'] ?? '');
  if (!in_array($st, ['new', 'approved', 'printed', 'shipped', 'delivered', 'archived'], true)) tt_json(['error' => 'bad_status'], 400);
  if ($id === '' || strlen($id) > 120) tt_json(['error' => 'bad_id'], 400);
  tt_update('order_status.json', function ($d) use ($id, $st) { $d[$id] = ['status' => $st, 'at' => time()]; return ['data' => $d]; });
  tt_json(['ok' => true]);
}
$sync = null;   // 12/07/2026: pull paid Shopify custom orders in first (at most every 10 min; ?sync=shopify forces)
if (is_file(__DIR__ . '/shopify_orders_lib.php')) { require_once __DIR__ . '/shopify_orders_lib.php'; $sync = tt_shopify_import_orders(($_GET['sync'] ?? '') === 'shopify'); }
$d = tts_load_orders(true);
tt_json(['orders' => $d['orders'], 'stripe' => $d['stripe'], 'shopify' => $sync, 'now' => time()]);
