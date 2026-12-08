<?php
/* Phase 4 (12/08/2026): Visual Production & Continuity.
   - Continuity references per workspace: people, garments, products, logos, settings, styles. Each has what must stay the same,
     what to avoid, and a real reference photo from the workspace's private files.
   - Prompt builder: subject, setting, lighting, camera, style, mood (+ motion for video), aspect and negatives, with the locked
     details of every chosen reference written in. Saved as an image or video prompt piece, linked to its references.
   - Continuity check: a visual piece linked to references can only be approved after a manager passes a checklist for its
     current version. A failed check sends the piece back with the failed items as the note.
   No AI here and nothing invented: the prompt is built only from what you typed and what the references say. */
declare(strict_types=1);

const CS_REF_KINDS = ['person', 'garment', 'product', 'logo', 'setting', 'style'];
const CS_REF_LABEL = ['person' => 'Person', 'garment' => 'Garment', 'product' => 'Product', 'logo' => 'Logo', 'setting' => 'Setting', 'style' => 'Style'];
const CS_ASPECTS = ['1:1', '4:5', '9:16', '16:9', '2:3'];
const CS_DEFAULT_NEG = 'no generated or fake product mockups, no warped or misspelled text, no distorted or recolored logos, no extra fingers or limbs, no blurry faces, no watermark';
const CS_STD_CHECKS = ['Product shown is a real product photo or an approved render of it', 'Text in the image is spelled right and readable', 'Logo is not stretched, cut off or recolored', 'Nothing in the image the brand would not say (no invented claims, prices or reviews)'];

function cs_ref_public(array $r): array {
  $f = $r['file_id'] === null ? null : cs_row('SELECT id, name, mime FROM cs_files WHERE id = ? AND deleted_at IS NULL', [$r['file_id']]);
  return ['id' => (int)$r['id'], 'workspace_id' => (int)$r['workspace_id'], 'kind' => $r['kind'], 'name' => $r['name'], 'locked' => (string)$r['locked'],
    'avoid' => (string)$r['avoid'], 'file' => $f ? ['id' => (int)$f['id'], 'name' => $f['name'], 'mime' => $f['mime']] : null, 'updated_at' => (int)$r['updated_at']];
}
function cs_ref_ids(array $ws, $ids): array {
  if (!is_array($ids)) return [];
  $out = [];
  foreach ($ids as $i) {
    $id = cs_int($i, 'reference');
    if (!cs_row("SELECT id FROM cs_refs WHERE id = ? AND workspace_id = ? AND status = 'active'", [$id, $ws['id']])) cs_fail(400, 'A reference is not in this workspace.');
    $out[$id] = $id;
  }
  if (count($out) > 12) cs_fail(400, 'Pick up to 12 references.');
  return array_values($out);
}
function cs_asset_ref_rows(int $assetId): array {
  return cs_all('SELECT r.* FROM cs_asset_refs ar JOIN cs_refs r ON r.id = ar.ref_id WHERE ar.asset_id = ? ORDER BY r.kind, r.name', [$assetId]);
}
function cs_link_refs(int $assetId, array $ids): void {
  cs_q('DELETE FROM cs_asset_refs WHERE asset_id = ?', [$assetId]);
  foreach ($ids as $id) cs_insert('INSERT INTO cs_asset_refs (asset_id, ref_id) VALUES (?, ?)', [$assetId, $id]);
}
function cs_checklist(int $assetId): array {
  $items = [];
  foreach (cs_asset_ref_rows($assetId) as $r) {
    $items[] = CS_REF_LABEL[$r['kind']] . ' · ' . $r['name'] . ': matches the reference' . (trim((string)$r['locked']) !== '' ? ' (' . mb_substr(trim(preg_replace('/\s+/u', ' ', (string)$r['locked']) ?? ''), 0, 200) . ')' : '');
    if (trim((string)$r['avoid']) !== '') $items[] = CS_REF_LABEL[$r['kind']] . ' · ' . $r['name'] . ': none of these: ' . mb_substr(trim(preg_replace('/\s+/u', ' ', (string)$r['avoid']) ?? ''), 0, 200);
  }
  return array_merge($items, CS_STD_CHECKS);
}
function cs_last_check(int $assetId): ?array {
  $c = cs_row('SELECT version, passed, actor, at, items FROM cs_checks WHERE asset_id = ? ORDER BY id DESC LIMIT 1', [$assetId]);
  if (!$c) return null;
  return ['version' => (int)$c['version'], 'passed' => (int)$c['passed'] === 1, 'actor' => $c['actor'], 'at' => (int)$c['at'], 'items' => json_decode((string)$c['items'], true) ?: []];
}
/* Called by assets.review before an approval (creative.php). */
function cs_visual_gate(array $a): void {
  if (!cs_row('SELECT id FROM cs_asset_refs WHERE asset_id = ? LIMIT 1', [$a['id']])) return;
  if (!cs_row('SELECT id FROM cs_checks WHERE asset_id = ? AND version = ? AND passed = 1', [$a['id'], (int)$a['version']]))
    cs_fail(409, 'Run the continuity check on this version first. It must pass before approval.');
}

/* ---------- References ---------- */
cs_route('refs.list', 'GET', function () {
  $u = cs_require_user();
  $ws = cs_ws_require($u, cs_int($_GET['ws'] ?? null));
  return ['refs' => array_map('cs_ref_public', cs_all("SELECT * FROM cs_refs WHERE workspace_id = ? AND status = 'active' ORDER BY kind, name", [$ws['id']])), 'kinds' => CS_REF_KINDS];
});

cs_route('refs.save', 'POST', function () {
  $u = cs_require_user(); $b = cs_body(); $now = time();
  if (!empty($b['id'])) {
    $r = cs_row("SELECT * FROM cs_refs WHERE id = ? AND status = 'active'", [cs_int($b['id'], 'reference')]);
    if (!$r) cs_fail(404, 'Reference not found.');
    $ws = cs_ws_require($u, (int)$r['workspace_id'], 'staff');
  } else { $r = null; $ws = cs_ws_require($u, cs_int($b['ws'] ?? null), 'staff'); }
  $kind = cs_enum($b['kind'] ?? ($r['kind'] ?? ''), CS_REF_KINDS, 'kind');
  $name = cs_str($b['name'] ?? '', 120, true, 'Name');
  $locked = cs_str($b['locked'] ?? '', 4000, true, 'What must stay the same');
  $avoid = cs_str($b['avoid'] ?? '', 4000);
  $file = null;
  if (isset($b['file_id']) && $b['file_id'] !== '' && $b['file_id'] !== null) {
    $file = cs_int($b['file_id'], 'file');
    $f = cs_row('SELECT mime FROM cs_files WHERE id = ? AND workspace_id = ? AND deleted_at IS NULL', [$file, $ws['id']]);
    if (!$f) cs_fail(400, 'That photo is not in this workspace.');
    if (strpos((string)$f['mime'], 'image/') !== 0) cs_fail(400, 'The reference must be a photo (PNG, JPG, WebP or GIF).');
  }
  if ($r) {
    cs_q('UPDATE cs_refs SET kind = ?, name = ?, locked = ?, avoid = ?, file_id = ?, updated_at = ? WHERE id = ?', [$kind, $name, $locked, $avoid, $file, $now, $r['id']]);
    $id = (int)$r['id']; $act = 'refs.update';
  } else {
    $id = cs_insert('INSERT INTO cs_refs (workspace_id, kind, name, locked, avoid, file_id, status, created_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [$ws['id'], $kind, $name, $locked, $avoid, $file, 'active', $u['id'] ?? null, $now, $now]);
    $act = 'refs.create';
  }
  cs_audit($u, (int)$ws['id'], $act, 'ref:' . $id, ['kind' => $kind, 'name' => $name]);
  return ['id' => $id];
});

cs_route('refs.archive', 'POST', function () {
  $u = cs_require_user();
  $r = cs_row("SELECT * FROM cs_refs WHERE id = ? AND status = 'active'", [cs_int(cs_body()['id'] ?? null, 'reference')]);
  if (!$r) cs_fail(404, 'Reference not found.');
  cs_ws_require($u, (int)$r['workspace_id'], 'manager');
  cs_q("UPDATE cs_refs SET status = 'archived', updated_at = ? WHERE id = ?", [time(), $r['id']]);   // archived, never deleted
  cs_audit($u, (int)$r['workspace_id'], 'refs.archive', 'ref:' . $r['id'], ['name' => $r['name']]);
  return [];
});

/* ---------- Prompt builder ---------- */
cs_route('visual.prompt', 'POST', function () {
  $u = cs_require_user(); $b = cs_body();
  $c = cs_campaign_load($u, $b['campaign'] ?? null, 'staff'); $ws = $c['_ws'];
  $video = cs_enum($b['type'] ?? 'image', ['image', 'video'], 'type') === 'video';
  $subject = cs_str($b['subject'] ?? '', 1000, true, 'Subject');
  $F = []; foreach (['setting', 'lighting', 'camera', 'style', 'mood', 'motion'] as $k) $F[$k] = cs_str($b[$k] ?? '', 600);
  $aspect = cs_enum($b['aspect'] ?? '4:5', CS_ASPECTS, 'aspect ratio');
  $neg = cs_str($b['negatives'] ?? '', 1000);
  $ids = cs_ref_ids($ws, $b['refs'] ?? []);
  $refs = $ids ? cs_all('SELECT * FROM cs_refs WHERE id IN (' . implode(',', array_fill(0, count($ids), '?')) . ') ORDER BY kind, name', $ids) : [];
  $brand = json_decode((string)($ws['brand_json'] ?? '{}'), true) ?: [];
  $colors = implode(', ', array_filter([($brand['primary'] ?? '') ? 'primary ' . $brand['primary'] : '', ($brand['accent'] ?? '') ? 'accent ' . $brand['accent'] : '']));
  $keep = []; $avoid = []; $photos = [];
  foreach ($refs as $r) {
    $keep[] = '- ' . CS_REF_LABEL[$r['kind']] . ' · ' . $r['name'] . ': ' . trim(preg_replace('/\s+/u', ' ', (string)$r['locked']) ?? '');
    if (trim((string)$r['avoid']) !== '') $avoid[] = trim(preg_replace('/\s+/u', ' ', (string)$r['avoid']) ?? '');
    if ($r['file_id'] !== null && ($f = cs_row('SELECT name FROM cs_files WHERE id = ? AND deleted_at IS NULL', [$r['file_id']]))) $photos[] = $f['name'] . ' (' . $r['name'] . ')';
  }
  $o = function ($v, $ph) { return $v !== '' ? $v : '[' . $ph . ']'; };
  $negAll = implode('; ', array_filter([$neg, implode('; ', $avoid), CS_DEFAULT_NEG]));
  $lines = [
    ($video ? 'VIDEO' : 'IMAGE') . ' PROMPT · ' . $ws['name'] . ' · ' . $c['name'], '',
    'SUBJECT: ' . $subject,
    'SETTING: ' . $o($F['setting'], 'where it happens'),
    'LIGHTING: ' . $o($F['lighting'], 'light source, time of day, contrast'),
    'CAMERA: ' . $o($F['camera'], 'lens, angle, distance, movement'),
    'STYLE: ' . $o($F['style'], 'look and finish') . ($colors !== '' ? ' · brand colors: ' . $colors : ''),
    'MOOD: ' . $o($F['mood'], 'feeling'),
  ];
  if ($video) $lines[] = 'MOTION: ' . $o($F['motion'], 'what moves, how fast, the first 2 seconds');
  $lines[] = 'ASPECT: ' . $aspect;
  if ($keep) { $lines[] = ''; $lines[] = 'KEEP EXACTLY (continuity):'; $lines = array_merge($lines, $keep); }
  if ($photos) { $lines[] = ''; $lines[] = 'REFERENCE PHOTOS (attach these real photos): ' . implode(', ', $photos); }
  $lines[] = ''; $lines[] = 'NEGATIVE: ' . $negAll;
  $one = implode(', ', array_filter([$subject, $F['setting'], $F['lighting'], $F['camera'], $F['style'], $F['mood'], $video ? $F['motion'] : ''], function ($x) { return $x !== ''; }))
    . ($refs ? '. Keep exactly: ' . implode('; ', array_map(function ($r) { return $r['name'] . ' (' . trim(preg_replace('/\s+/u', ' ', (string)$r['locked']) ?? '') . ')'; }, $refs)) : '')
    . '. Aspect ' . $aspect . '. Avoid: ' . $negAll . '.';
  $lines[] = ''; $lines[] = 'ONE-LINE VERSION:'; $lines[] = $one;
  $text = implode("\n", $lines);
  $out = ['prompt' => $text, 'id' => null];
  if (!empty($b['save'])) {
    $title = cs_str($b['title'] ?? '', 160) ?: mb_substr(($video ? 'Video' : 'Image') . ' · ' . $subject, 0, 160);
    $now = time();
    $id = cs_insert('INSERT INTO cs_assets (workspace_id, campaign_id, kind, channel, title, body, file_id, status, version, created_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, NULL, ?, 1, ?, ?, ?)',
      [$c['workspace_id'], $c['id'], $video ? 'video_prompt' : 'image_prompt', 'Visual ' . $aspect, $title, $text, 'draft', $u['id'] ?? null, $now, $now]);
    cs_insert('INSERT INTO cs_asset_versions (asset_id, version, title, body, file_id, saved_by, saved_at) VALUES (?, 1, ?, ?, NULL, ?, ?)', [$id, $title, $text, $u['id'] ?? null, $now]);
    cs_link_refs($id, $ids);
    cs_audit($u, (int)$c['workspace_id'], 'visual.prompt', 'asset:' . $id, ['refs' => count($ids), 'type' => $video ? 'video' : 'image']);
    $out['id'] = $id;
  }
  return $out;
});

/* ---------- Links and continuity checks on a piece ---------- */
cs_route('visual.links', 'GET', function () {
  $u = cs_require_user();
  $a = cs_asset_load($u, $_GET['id'] ?? null);
  $last = cs_last_check((int)$a['id']);
  return ['refs' => array_map('cs_ref_public', cs_asset_ref_rows((int)$a['id'])), 'checklist' => cs_checklist((int)$a['id']), 'version' => (int)$a['version'],
    'last_check' => $last, 'current_passed' => (bool)cs_row('SELECT id FROM cs_checks WHERE asset_id = ? AND version = ? AND passed = 1', [$a['id'], (int)$a['version']])];
});

cs_route('visual.link', 'POST', function () {
  $u = cs_require_user(); $b = cs_body();
  $a = cs_asset_load($u, $b['id'] ?? null, 'staff');
  if ($a['status'] === 'in_review' && !cs_can($a['_ws'], 'manager')) cs_fail(409, 'This piece is waiting for review.');
  $ids = cs_ref_ids($a['_ws'], $b['refs'] ?? []);
  cs_link_refs((int)$a['id'], $ids);
  cs_audit($u, (int)$a['workspace_id'], 'visual.link', 'asset:' . $a['id'], ['refs' => $ids]);
  return ['refs' => count($ids)];
});

cs_route('visual.check', 'POST', function () {
  $u = cs_require_user(); $b = cs_body();
  $a = cs_asset_load($u, $b['id'] ?? null, 'manager');
  if (in_array($a['status'], ['approved', 'published'], true)) cs_fail(409, 'This version is already ' . $a['status'] . '.');
  $items = cs_checklist((int)$a['id']);
  $res = $b['results'] ?? null;
  if (!is_array($res) || count($res) !== count($items)) cs_fail(400, 'Answer every item on the checklist.');
  $rows = []; $fails = [];
  foreach ($items as $i => $label) {
    $x = $res[$i] ?? null;
    if (!is_array($x) || !is_bool($x['ok'] ?? null)) cs_fail(400, 'Answer every item on the checklist.');
    $note = cs_str($x['note'] ?? '', 500);
    $rows[] = ['item' => $label, 'ok' => $x['ok'], 'note' => $note];
    if (!$x['ok']) $fails[] = $label . ($note !== '' ? ': ' . $note : '');
  }
  $passed = !$fails; $now = time(); $actor = (string)($u['display_name'] ?? $u['username'] ?? 'owner');
  cs_insert('INSERT INTO cs_checks (asset_id, version, items, passed, user_id, actor, at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [$a['id'], (int)$a['version'], json_encode($rows, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES), $passed ? 1 : 0, $u['id'] ?? null, $actor, $now]);
  if (!$passed) {   // send it back with the failed items, like "Ask for changes"
    $note = mb_substr('Continuity check failed: ' . implode(' | ', $fails), 0, 2000);
    cs_q('UPDATE cs_assets SET status = ?, updated_at = ? WHERE id = ?', ['changes', $now, $a['id']]);
    cs_insert('INSERT INTO cs_reviews (asset_id, version, decision, note, user_id, actor, at) VALUES (?, ?, ?, ?, ?, ?, ?)', [$a['id'], (int)$a['version'], 'changes', $note, $u['id'] ?? null, $actor, $now]);
  }
  cs_audit($u, (int)$a['workspace_id'], 'visual.check', 'asset:' . $a['id'], ['version' => (int)$a['version'], 'passed' => $passed, 'failed' => count($fails)]);
  return ['passed' => $passed, 'failed' => count($fails), 'status' => $passed ? $a['status'] : 'changes'];
});
