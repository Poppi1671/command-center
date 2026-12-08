<?php
/* Phase 9 (12/08/2026): AI Product Knowledge & Assessment.
   - Registry of the AI tools you use: vendor, version, price, the page it was checked on and the date you checked it.
     Older than 30 days (or never checked) shows "check again". Starts EMPTY: nothing is pre-filled or guessed.
   - Quizzes you write (owner). Anyone signed in can take them; answers are graded on the server; every attempt is kept. */
declare(strict_types=1);

const CS_KB_STALE_DAYS = 30;

function cs_kb_product_public(array $p): array {
  $v = (string)$p['verified_on'];
  $age = $v === '' ? null : (int)floor((strtotime(date('Y-m-d')) - strtotime($v)) / 86400);
  return ['id' => (int)$p['id'], 'name' => $p['name'], 'vendor' => $p['vendor'], 'category' => $p['category'], 'version' => $p['version'], 'price_note' => $p['price_note'],
    'source_url' => $p['source_url'], 'verified_on' => $v, 'days_since_check' => $age, 'stale' => $age === null || $age > CS_KB_STALE_DAYS, 'notes' => (string)$p['notes']];
}
function cs_quiz_load($id): array {
  $q = cs_row("SELECT * FROM cs_quizzes WHERE id = ? AND status = 'active'", [cs_int($id, 'quiz')]);
  if (!$q) cs_fail(404, 'Quiz not found.');
  $q['_qs'] = json_decode((string)$q['questions'], true) ?: [];
  return $q;
}

cs_route('kb.list', 'GET', function () {
  $u = cs_require_user();
  $prods = array_map('cs_kb_product_public', cs_all("SELECT * FROM cs_ai_products WHERE status = 'active' ORDER BY category, name"));
  $qs = [];
  foreach (cs_all("SELECT q.*, p.name AS pname FROM cs_quizzes q LEFT JOIN cs_ai_products p ON p.id = q.product_id WHERE q.status = 'active' ORDER BY q.title") as $q) {
    $best = empty($u['id']) ? null : cs_row('SELECT MAX(score_pct) b, COUNT(*) n FROM cs_attempts WHERE quiz_id = ? AND user_id = ?', [$q['id'], $u['id']]);
    $qs[] = ['id' => (int)$q['id'], 'title' => $q['title'], 'product' => $q['pname'], 'product_id' => $q['product_id'] === null ? null : (int)$q['product_id'], 'pass_pct' => (int)$q['pass_pct'],
      'questions' => count(json_decode((string)$q['questions'], true) ?: []), 'my_best' => $best && (int)$best['n'] > 0 ? (int)$best['b'] : null, 'my_tries' => $best ? (int)$best['n'] : 0];
  }
  return ['products' => $prods, 'quizzes' => $qs, 'stale_days' => CS_KB_STALE_DAYS, 'can_edit' => (int)$u['is_owner'] === 1];
});

cs_route('kb.product.save', 'POST', function () {
  $u = cs_require_owner(); $b = cs_body(); $now = time();
  $p = !empty($b['id']) ? cs_row("SELECT * FROM cs_ai_products WHERE id = ? AND status = 'active'", [cs_int($b['id'])]) : null;
  if (!empty($b['id']) && !$p) cs_fail(404, 'Product not found.');
  $ver = cs_date_in($b['verified_on'] ?? '', 'Date checked');
  if ($ver !== '' && $ver > date('Y-m-d')) cs_fail(400, 'The date checked cannot be in the future.');
  $f = [cs_str($b['name'] ?? '', 120, true, 'Name'), cs_str($b['vendor'] ?? '', 120), cs_str($b['category'] ?? '', 60), cs_str($b['version'] ?? '', 60), cs_str($b['price_note'] ?? '', 160),
    cs_url_in($b['source_url'] ?? '', 'Where you checked it', false), $ver, cs_str($b['notes'] ?? '', 4000)];
  if ($p) { cs_q('UPDATE cs_ai_products SET name = ?, vendor = ?, category = ?, version = ?, price_note = ?, source_url = ?, verified_on = ?, notes = ?, updated_at = ? WHERE id = ?', array_merge($f, [$now, $p['id']])); $id = (int)$p['id']; $act = 'kb.product.update'; }
  else { $id = cs_insert('INSERT INTO cs_ai_products (name, vendor, category, version, price_note, source_url, verified_on, notes, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', array_merge($f, ['active', $now, $now])); $act = 'kb.product.create'; }
  cs_audit($u, null, $act, 'aiproduct:' . $id, ['name' => $f[0], 'verified_on' => $ver]);
  return ['id' => $id];
});

cs_route('kb.product.archive', 'POST', function () {
  $u = cs_require_owner();
  $p = cs_row("SELECT * FROM cs_ai_products WHERE id = ? AND status = 'active'", [cs_int(cs_body()['id'] ?? null)]);
  if (!$p) cs_fail(404, 'Product not found.');
  cs_q("UPDATE cs_ai_products SET status = 'archived', updated_at = ? WHERE id = ?", [time(), $p['id']]);
  cs_audit($u, null, 'kb.product.archive', 'aiproduct:' . $p['id'], ['name' => $p['name']]);
  return [];
});

cs_route('kb.quiz.save', 'POST', function () {
  $u = cs_require_owner(); $b = cs_body(); $now = time();
  $q = !empty($b['id']) ? cs_row("SELECT * FROM cs_quizzes WHERE id = ? AND status = 'active'", [cs_int($b['id'])]) : null;
  if (!empty($b['id']) && !$q) cs_fail(404, 'Quiz not found.');
  $title = cs_str($b['title'] ?? '', 140, true, 'Quiz title');
  $pid = null;
  if (isset($b['product_id']) && $b['product_id'] !== '' && $b['product_id'] !== null) {
    $pid = cs_int($b['product_id'], 'product');
    if (!cs_row("SELECT id FROM cs_ai_products WHERE id = ? AND status = 'active'", [$pid])) cs_fail(400, 'That product is not in the registry.');
  }
  $pass = isset($b['pass_pct']) && $b['pass_pct'] !== '' ? cs_int($b['pass_pct'], 'pass mark') : 80;
  if ($pass < 50 || $pass > 100) cs_fail(400, 'Pass mark must be 50 to 100.');
  $in = $b['questions'] ?? null;
  if (!is_array($in) || count($in) < 1 || count($in) > 50) cs_fail(400, 'Add 1 to 50 questions.');
  $qs = [];
  foreach (array_values($in) as $i => $x) {
    $n = $i + 1;
    if (!is_array($x)) cs_fail(400, 'Question ' . $n . ' is not filled in.');
    $text = cs_str($x['q'] ?? '', 500, true, 'Question ' . $n);
    $opts = $x['options'] ?? null;
    if (!is_array($opts)) cs_fail(400, 'Question ' . $n . ' needs 2 to 6 choices.');
    $opts = array_values(array_filter(array_map(function ($o) use ($n) { return cs_str($o, 200, false, 'A choice in question ' . $n); }, $opts), function ($o) { return $o !== ''; }));
    if (count($opts) < 2 || count($opts) > 6) cs_fail(400, 'Question ' . $n . ' needs 2 to 6 choices.');
    $ans = $x['answer'] ?? null;
    if (!is_int($ans) && !(is_string($ans) && ctype_digit($ans))) cs_fail(400, 'Question ' . $n . ': pick the right answer.');
    $ans = (int)$ans;
    if ($ans < 0 || $ans >= count($opts)) cs_fail(400, 'Question ' . $n . ': pick the right answer.');
    $qs[] = ['q' => $text, 'options' => $opts, 'answer' => $ans, 'why' => cs_str($x['why'] ?? '', 500)];
  }
  $json = json_encode($qs, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
  if ($q) { cs_q('UPDATE cs_quizzes SET title = ?, product_id = ?, pass_pct = ?, questions = ?, updated_at = ? WHERE id = ?', [$title, $pid, $pass, $json, $now, $q['id']]); $id = (int)$q['id']; $act = 'kb.quiz.update'; }
  else { $id = cs_insert('INSERT INTO cs_quizzes (title, product_id, pass_pct, questions, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)', [$title, $pid, $pass, $json, 'active', $now, $now]); $act = 'kb.quiz.create'; }
  cs_audit($u, null, $act, 'quiz:' . $id, ['title' => $title, 'questions' => count($qs)]);
  return ['id' => $id];
});

cs_route('kb.quiz.archive', 'POST', function () {
  $u = cs_require_owner();
  $q = cs_quiz_load(cs_body()['id'] ?? null);
  cs_q("UPDATE cs_quizzes SET status = 'archived', updated_at = ? WHERE id = ?", [time(), $q['id']]);
  cs_audit($u, null, 'kb.quiz.archive', 'quiz:' . $q['id'], ['title' => $q['title']]);
  return [];
});

/* Questions without the answers (the owner also gets the answers, to edit). */
cs_route('kb.quiz.get', 'GET', function () {
  $u = cs_require_user();
  $q = cs_quiz_load($_GET['id'] ?? null);
  $owner = (int)$u['is_owner'] === 1 && !empty($_GET['edit']);
  return ['quiz' => ['id' => (int)$q['id'], 'title' => $q['title'], 'product_id' => $q['product_id'] === null ? null : (int)$q['product_id'], 'pass_pct' => (int)$q['pass_pct'],
    'questions' => array_map(function ($x) use ($owner) { return $owner ? $x : ['q' => $x['q'], 'options' => $x['options']]; }, $q['_qs'])]];
});

cs_route('kb.quiz.take', 'POST', function () {
  $u = cs_require_user(); $b = cs_body();
  $q = cs_quiz_load($b['id'] ?? null);
  $ans = $b['answers'] ?? null;
  if (!is_array($ans) || count($ans) !== count($q['_qs'])) cs_fail(400, 'Answer every question.');
  $right = 0; $res = [];
  foreach ($q['_qs'] as $i => $x) {
    $a = $ans[$i] ?? null;
    if (!is_int($a) || $a < 0 || $a >= count($x['options'])) cs_fail(400, 'Answer every question.');
    $ok = $a === (int)$x['answer']; if ($ok) $right++;
    $res[] = ['correct' => $ok, 'your_answer' => $a, 'right_answer' => (int)$x['answer'], 'why' => (string)$x['why']];
  }
  $score = (int)round($right * 100 / count($q['_qs'])); $passed = $score >= (int)$q['pass_pct'];
  cs_insert('INSERT INTO cs_attempts (quiz_id, user_id, actor, score_pct, passed, answers, at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [$q['id'], $u['id'] ?? null, (string)($u['display_name'] ?? $u['username'] ?? 'owner'), $score, $passed ? 1 : 0, json_encode($ans), time()]);
  cs_audit($u, null, 'kb.quiz.take', 'quiz:' . $q['id'], ['score' => $score, 'passed' => $passed]);
  return ['score_pct' => $score, 'right' => $right, 'total' => count($q['_qs']), 'passed' => $passed, 'pass_pct' => (int)$q['pass_pct'], 'results' => $res];
});

cs_route('kb.scores', 'GET', function () {
  $u = cs_require_user();
  $sql = 'SELECT a.quiz_id, q.title, a.actor, a.score_pct, a.passed, a.at FROM cs_attempts a JOIN cs_quizzes q ON q.id = a.quiz_id';
  if ((int)$u['is_owner'] === 1) $rows = cs_all($sql . ' ORDER BY a.at DESC, a.id DESC LIMIT 300');
  elseif (!empty($u['id'])) $rows = cs_all($sql . ' WHERE a.user_id = ? ORDER BY a.at DESC, a.id DESC LIMIT 300', [$u['id']]);
  else $rows = [];
  return ['scores' => array_map(function ($r) { return ['quiz_id' => (int)$r['quiz_id'], 'title' => $r['title'], 'who' => $r['actor'], 'score_pct' => (int)$r['score_pct'], 'passed' => (int)$r['passed'] === 1, 'at' => (int)$r['at']]; }, $rows)];
});
