<?php
// Command Center › 🔎 Product Research (desk password required).
// insights: what YOUR customers buy, abandon and save (real store data, no outside services)
// ideas:    the idea board (saved on the server)
// check:    AI product check for one idea (OpenAI key stays on the server; estimates, not live market data)
// spark:    AI idea generator for a season / lane
require __DIR__ . '/money_lib.php';
@set_time_limit(170);

const RS_N = ['tee' => 'T-shirt', 'crew' => 'Crewneck', 'hood' => 'Hoodie', 'hat' => 'Dad hat', 'mug' => 'Mug', 'tum' => 'Tumbler', 'tote' => 'Tote', 'jog' => 'Joggers', 'sock' => 'Crew socks'];
function rs_key() { $k = (string)tt_c('TT_OPENAI_KEY', ''); if ($k !== '') return $k; $s = tt_read('ai_settings.json'); return (string)($s['key'] ?? ''); }
function rs_dir($d) { $out = []; foreach (glob(TTS_DATA . '/' . $d . '/*.json') ?: [] as $f) { $j = json_decode((string)file_get_contents($f), true); if (is_array($j)) $out[] = $j; } return $out; }
function rs_cart($spec) { if (!preg_match('/^cart_[a-f0-9]{16}$/', (string)$spec)) return null; $p = TTS_DATA . '/carts/' . $spec . '.json'; if (!is_file($p)) return null; $c = json_decode((string)file_get_contents($p), true); return is_array($c) ? $c : null; }
function rs_inc(&$a, $k, $n = 1) { $k = trim((string)$k); if ($k === '') return; $a[$k] = ($a[$k] ?? 0) + $n; }
function rs_top($a, $n = 12) { arsort($a); $o = []; foreach (array_slice($a, 0, $n, true) as $k => $v) $o[] = [$k, $v]; return $o; }
function rs_ai($sys, $user, $temp = 0.6) {
  $models = array_values(array_unique(array_filter([preg_replace('~[^A-Za-z0-9._-]~', '', (string)(tt_read('ai_settings.json')['text_model'] ?? '')), 'gpt-4.1-mini', 'gpt-4o-mini'])));
  $last = 'OpenAI error';
  foreach ($models as $m) {
    $ch = curl_init(rtrim((string)tt_c('TT_OPENAI_API', 'https://api.openai.com'), '/') . '/v1/chat/completions');
    curl_setopt_array($ch, [CURLOPT_POST => true, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 120, CURLOPT_CONNECTTIMEOUT => 15,
      CURLOPT_HTTPHEADER => ['Authorization: Bearer ' . rs_key(), 'Content-Type: application/json'],
      CURLOPT_POSTFIELDS => json_encode(['model' => $m, 'temperature' => $temp, 'response_format' => ['type' => 'json_object'],
        'messages' => [['role' => 'system', 'content' => $sys], ['role' => 'user', 'content' => $user]]])]);
    $body = curl_exec($ch); $code = curl_getinfo($ch, CURLINFO_HTTP_CODE); $err = curl_error($ch); curl_close($ch);
    if ($body === false) return ['error' => 'Could not reach OpenAI: ' . $err];
    $j = json_decode($body, true);
    if ($code === 200 && isset($j['usage']) && is_file(__DIR__ . '/costs.php')) { require_once __DIR__ . '/costs.php'; if (function_exists('tt_cost_log')) { tt_cost_log('research', $m . '-in', (int)($j['usage']['prompt_tokens'] ?? 0), 'tokens'); tt_cost_log('research', $m . '-out', (int)($j['usage']['completion_tokens'] ?? 0), 'tokens'); } }
    if ($code === 200) { $d = json_decode((string)($j['choices'][0]['message']['content'] ?? ''), true); if (is_array($d)) { $d['_model'] = $m; return $d; } $last = 'The AI reply could not be read. Try again.'; continue; }
    $last = (string)($j['error']['message'] ?? ('OpenAI error ' . $code));
    if ($code === 401) return ['error' => 'OpenAI rejected the API key. Check it in Print Studio › AI art › Settings.'];
    if (!preg_match('~model|not found|does not exist|access~i', $last)) break;
  }
  return ['error' => $last];
}
define('RS_SHOP', (function(){ require_once __DIR__ . '/profile.php'; return tt_profile_shopline(); })());
define('RS_RULES', tt_profile_rules());

/* ================= Research engines (v2) =================
   Google Trends + search data: DataForSEO (pay per use).  Etsy market: Etsy Open API v3 (free key).
   Facebook Ad Library / Pinterest / TikTok: read by Robert's own Chrome (scheduled task) and posted to ?a=ingest.
   Keys live in the private data folder (research_keys.json, 0600) and never go back to the browser. */
function rs_keys() { $k = tt_read('research_keys.json'); return is_array($k) ? $k : []; }
function rs_has($w) { $k = rs_keys(); return $w === 'dfs' ? !empty($k['dfs_login']) && !empty($k['dfs_pass']) : ($w === 'etsy' ? !empty($k['etsy_key']) && !empty($k['etsy_secret']) : false); }
function rs_cache_get($id, $maxAge) { $c = tt_read('research_cache.json'); $e = $c[$id] ?? null; return ($e && time() - (int)$e['t'] < $maxAge) ? $e['v'] : null; }
function rs_cache_put($id, $v) { tt_update('research_cache.json', function ($d) use ($id, $v) { $d[$id] = ['t' => time(), 'v' => $v];
  if (count($d) > 400) { uasort($d, function ($a, $b) { return $b['t'] <=> $a['t']; }); $d = array_slice($d, 0, 300, true); } return ['data' => $d, 'result' => true]; }); }
function rs_http($method, $url, $headers, $body = null, $auth = null, $timeout = 60) {
  $ch = curl_init($url);
  $o = [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => $timeout, CURLOPT_CONNECTTIMEOUT => 15, CURLOPT_HTTPHEADER => $headers, CURLOPT_CUSTOMREQUEST => $method];
  if ($body !== null) $o[CURLOPT_POSTFIELDS] = $body; if ($auth) $o[CURLOPT_USERPWD] = $auth;
  curl_setopt_array($ch, $o); $r = curl_exec($ch); $code = curl_getinfo($ch, CURLINFO_HTTP_CODE); $err = curl_error($ch); curl_close($ch);
  if ($r === false) return [0, ['error' => $err]]; $j = json_decode($r, true); return [$code, is_array($j) ? $j : ['raw' => mb_substr((string)$r, 0, 300)]];
}
/* --- Google Trends via DataForSEO --- */
function rs_dfs_trends($keywords, $range = 'past_12_months', $item = 'google_trends_graph', $type = 'web') {
  $k = rs_keys(); if (!rs_has('dfs')) return ['error' => 'Add your DataForSEO login in Research › Settings to turn on live Google Trends.'];
  $kw = array_values(array_slice(array_filter(array_map(function ($x) { return mb_substr(preg_replace('/[^\p{L}\p{N} \'&-]/u', ' ', (string)$x), 0, 90); }, (array)$keywords)), 0, $item === 'google_trends_graph' ? 5 : 1));
  if (!$kw) return ['error' => 'No keyword.'];
  $id = 'tr:' . md5(json_encode([$kw, $range, $item, $type]));
  if (($c = rs_cache_get($id, 12 * 3600)) !== null) return $c;
  [$code, $j] = rs_http('POST', 'https://api.dataforseo.com/v3/keywords_data/google_trends/explore/live', ['Content-Type: application/json'],
    json_encode([['keywords' => $kw, 'location_code' => 2840, 'time_range' => $range, 'type' => $type, 'item_types' => [$item]]]), $k['dfs_login'] . ':' . $k['dfs_pass'], 90);
  $t = $j['tasks'][0] ?? null;
  if ($code !== 200 || !$t || (int)($t['status_code'] ?? 0) >= 40000) return ['error' => 'Google Trends: ' . (string)($t['status_message'] ?? $j['status_message'] ?? $j['error'] ?? ('HTTP ' . $code))];
  $items = $t['result'][0]['items'] ?? []; $out = ['keywords' => $kw, 'range' => $range, 'type' => $type];
  foreach ($items as $it) {
    if (($it['type'] ?? '') === 'google_trends_graph') {
      $out['points'] = array_map(function ($p) { return ['d' => $p['date_from'] ?? '', 'v' => array_map('intval', (array)($p['values'] ?? []))]; }, array_values(array_filter((array)($it['data'] ?? []), function ($p) { return empty($p['missing_data']); })));
      $out['avg'] = array_map('intval', (array)($it['averages'] ?? []));
    }
    if (($it['type'] ?? '') === 'google_trends_queries_list') {
      $f = function ($a) { return array_slice(array_map(function ($q) { return ['q' => mb_substr((string)($q['query'] ?? ''), 0, 80), 'v' => (string)($q['value'] ?? '')]; }, (array)$a), 0, 25); };
      $out['top'] = $f($it['data']['top'] ?? []); $out['rising'] = $f($it['data']['rising'] ?? []);
    }
  }
  rs_cache_put($id, $out); return $out;
}
function rs_momentum($pts, $i = 0) { // last 4 points vs the 8 before them (weekly data) → % change, and peak month
  $v = array_map(function ($p) use ($i) { return (int)($p['v'][$i] ?? 0); }, (array)$pts); $n = count($v); if ($n < 8) return ['pct' => 0, 'now' => 0, 'peak' => ''];
  $last = array_slice($v, -4); $prev = array_slice($v, -12, 8); $a = array_sum($last) / max(1, count($last)); $b = array_sum($prev) / max(1, count($prev));
  $mx = max($v); $pk = $pts[array_search($mx, $v)]['d'] ?? '';
  return ['pct' => $b > 0 ? (int)round(($a - $b) / $b * 100) : ($a > 0 ? 100 : 0), 'now' => (int)round($a), 'peak' => $pk ? date('F', strtotime($pk)) : ''];
}
/* --- Etsy market scan (official Open API v3) --- */
function rs_etsy($path) { $k = rs_keys(); return rs_http('GET', 'https://openapi.etsy.com/v3/application' . $path, ['x-api-key: ' . $k['etsy_key'] . ':' . $k['etsy_secret'], 'Accept: application/json'], null, null, 40); }
function rs_etsy_scan($kw, $sort = 'score') {
  if (!rs_has('etsy')) return ['error' => 'Add your free Etsy API key in Research › Settings to turn on the Etsy market scan.'];
  $kw = mb_substr(trim(preg_replace('/\s+/u', ' ', (string)$kw)), 0, 80); if ($kw === '') return ['error' => 'Type a keyword.'];
  $sort = in_array($sort, ['score', 'created', 'price'], true) ? $sort : 'score';
  $id = 'et:' . md5($kw . '|' . $sort); if (($c = rs_cache_get($id, 8 * 3600)) !== null) return $c;
  [$code, $j] = rs_etsy('/listings/active?limit=100&sort_on=' . $sort . '&keywords=' . rawurlencode($kw));
  if ($code !== 200) return ['error' => 'Etsy: ' . (string)($j['error'] ?? ('HTTP ' . $code)) . ($code === 401 || $code === 403 ? ' (check the Etsy key and shared secret in Settings)' : '')];
  $ls = (array)($j['results'] ?? []); $now = time(); $rows = []; $tags = []; $ids = [];
  foreach ($ls as $l) {
    $created = (int)($l['original_creation_timestamp'] ?? $l['creation_timestamp'] ?? $l['created_timestamp'] ?? $now); $age = max(1, (int)floor(($now - $created) / 86400));
    $fav = (int)($l['num_favorers'] ?? 0); $views = isset($l['views']) ? (int)$l['views'] : null; $pr = $l['price'] ?? []; $price = !empty($pr['divisor']) ? round($pr['amount'] / $pr['divisor'], 2) : 0;
    $favMo = round($fav / max($age, 14) * 30, 1);
    $rows[] = ['id' => (int)$l['listing_id'], 'title' => mb_substr(html_entity_decode((string)($l['title'] ?? ''), ENT_QUOTES), 0, 140), 'url' => (string)($l['url'] ?? ''), 'price' => $price,
      'fav' => $fav, 'views' => $views, 'age' => $age, 'favMo' => $favMo, 'estMo' => (int)round($favMo * 0.35), 'tags' => array_slice((array)($l['tags'] ?? []), 0, 13), 'shop' => (int)($l['shop_id'] ?? 0), 'img' => ''];
    foreach ((array)($l['tags'] ?? []) as $t) { $t = mb_strtolower(trim((string)$t)); if ($t !== '') $tags[$t] = ($tags[$t] ?? 0) + 1; }
    $ids[] = (int)$l['listing_id'];
  }
  if ($ids) { [$c2, $j2] = rs_etsy('/listings/batch?includes=Images&listing_ids=' . implode(',', array_slice($ids, 0, 100)));
    if ($c2 === 200) { $im = []; foreach ((array)($j2['results'] ?? []) as $l) { $f = $l['images'][0] ?? null; if ($f) $im[(int)$l['listing_id']] = (string)($f['url_570xN'] ?? $f['url_fullxfull'] ?? ''); }
      foreach ($rows as &$r) $r['img'] = $im[$r['id']] ?? ''; unset($r); } }
  arsort($tags); $p = array_values(array_filter(array_column($rows, 'price'))); sort($p);
  $top = $rows; usort($top, function ($a, $b) { return $b['favMo'] <=> $a['favMo']; });
  $t20 = array_slice($top, 0, 20); $shops = count(array_unique(array_column($rows, 'shop')));
  $out = ['keyword' => $kw, 'sort' => $sort, 'total' => (int)($j['count'] ?? count($rows)), 'rows' => $rows, 'shops' => $shops,
    'tags' => array_slice(array_map(function ($k, $v) { return [$k, $v]; }, array_keys($tags), $tags), 0, 30),
    'price' => ['min' => $p ? $p[0] : 0, 'median' => $p ? $p[(int)floor(count($p) / 2)] : 0, 'max' => $p ? end($p) : 0],
    'demand' => ['favMoTop20' => round(array_sum(array_column($t20, 'favMo')), 1), 'estMoTop20' => array_sum(array_column($t20, 'estMo')), 'newWinners' => count(array_filter($rows, function ($r) { return $r['age'] <= 60 && $r['favMo'] >= 20; }))]];
  rs_cache_put($id, $out); if ($sort === 'score') rs_snap_listings($rows, $kw); return $out;
}
/* --- feed from Robert's Chrome (Ad Library, Pinterest, TikTok) --- */
function rs_feed() { $f = tt_read('research_feed.json'); return is_array($f) ? $f : []; }
function rs_ads_for($kw) { $kw = mb_strtolower($kw); $out = [];
  foreach ((rs_feed()['adwatch']['items'] ?? []) as $a) { $hay = mb_strtolower(($a['keyword'] ?? '') . ' ' . ($a['text'] ?? '') . ' ' . ($a['headline'] ?? '')); $hit = true;
    foreach (array_filter(explode(' ', $kw)) as $w) if (mb_strlen($w) > 2 && mb_strpos($hay, $w) === false) { $hit = false; break; } if ($hit) $out[] = $a; }
  return $out; }
/* --- one keyword, every engine, one score --- */
function rs_scan($kw) {
  $kw = mb_substr(trim((string)$kw), 0, 80); $id = 'sc:' . md5(mb_strtolower($kw)); if (($c = rs_cache_get($id, 20 * 3600)) !== null) { $ad = rs_ads_for($kw); $c['ads'] = array_slice($ad, 0, 12); $c['adsLong'] = count(array_filter($ad, function ($a) { return (int)($a['days'] ?? 0) >= 30; })); $c['confirm'] = rs_confirm($kw, $c['momentum']); return $c; }
  $tr = rs_dfs_trends([$kw], 'past_12_months'); $ri = rs_dfs_trends([$kw], 'past_90_days', 'google_trends_queries_list');
  $et = rs_etsy_scan($kw); $ads = rs_ads_for($kw); $long = count(array_filter($ads, function ($a) { return (int)($a['days'] ?? 0) >= 30; }));
  $m = isset($tr['points']) ? rs_momentum($tr['points']) : null;
  $parts = []; $w = 0; $sum = 0;
  if ($m){ $tv = max(0, min(100, 50 + $m['pct'] * 0.8 + ($m['now'] - 25) * 0.4)); $parts['trend'] = (int)round($tv); $sum += $tv * 30; $w += 30; }
  if (empty($et['error'])){ $d = $et['demand']; $dv = max(0, min(100, 16 * log10(1 + $d['favMoTop20']) + 3 * $d['newWinners'])); $cv = max(0, min(100, 110 - 18 * log10(1 + $et['total']))); $parts['demand'] = (int)round($dv); $parts['competition'] = (int)round($cv); $sum += $dv * 30 + $cv * 20; $w += 50; }
  if ($ads){ $av = min(100, 30 + 10 * count($ads) + 15 * $long); $parts['ads'] = (int)$av; $sum += $av * 10; $w += 10; }
  $parts['margin'] = 85; $sum += 85 * 10; $w += 10;
  $out = ['keyword' => $kw, 'at' => time(), 'score' => $w > 10 ? (int)round($sum / $w) : null, 'parts' => $parts, 'momentum' => $m,
    'trend' => empty($tr['error']) ? ['points' => $tr['points'] ?? []] : ['error' => $tr['error']], 'rising' => empty($ri['error']) ? array_slice($ri['rising'] ?? [], 0, 12) : [], 'top' => empty($ri['error']) ? array_slice($ri['top'] ?? [], 0, 12) : [],
    'etsy' => empty($et['error']) ? ['total' => $et['total'], 'shops' => $et['shops'], 'price' => $et['price'], 'demand' => $et['demand'], 'tags' => array_slice($et['tags'], 0, 15),
      'best' => array_slice((function ($r) { usort($r, function ($a, $b) { return $b['favMo'] <=> $a['favMo']; }); return $r; })($et['rows']), 0, 12)] : ['error' => $et['error']],
    'ads' => array_slice($ads, 0, 12), 'adsLong' => $long];
  if ($out['score'] !== null) rs_cache_put($id, $out); $out['confirm'] = rs_confirm($kw, $m); return $out;
}
const RS_SEEDS = ['christian shirt', 'faith hoodie', 'family reunion shirt', 'church shirt', 'funny shirt', 'nurse shirt', 'teacher shirt', 'black history shirt', 'christmas shirt', 'custom shirt'];
function rs_watch() { $w = tt_read('research_watch.json'); return array_values(array_slice((array)($w['list'] ?? ['pastor appreciation shirt', 'family reunion shirt', 'christian hoodie', 'christmas family shirts', 'nurse scripture shirt']), 0, 25)); }
function rs_pulse_run($max = 30) { // daily: rising searches for seed lanes + scan the watchlist (cheapest first)
  $done = 0; $rise = []; $t0 = time();
  foreach (RS_SEEDS as $s) { if ($done >= $max || time() - $t0 > 120) break; $r = rs_dfs_trends([$s], 'past_7_days', 'google_trends_queries_list'); $done++;
    if (!empty($r['error'])) { if (stripos($r['error'], 'Settings') !== false) break; continue; } foreach (array_slice($r['rising'] ?? [], 0, 8) as $q) $rise[] = ['q' => $q['q'], 'v' => $q['v'], 'seed' => $s]; }
  $scans = []; foreach (rs_watch() as $k) { if (time() - $t0 > 130) break; $sc = rs_scan($k); $scans[] = ['keyword' => $k, 'score' => $sc['score'], 'parts' => $sc['parts'], 'momentum' => $sc['momentum'], 'img' => $sc['etsy']['best'][0]['img'] ?? '', 'at' => $sc['at'], 'confirm' => $sc['confirm'] ?? null]; }
  usort($scans, function ($a, $b) { return ($b['score'] ?? -1) <=> ($a['score'] ?? -1); });
  $p = ['at' => time(), 'rising' => array_slice($rise, 0, 60), 'scans' => $scans]; tt_update('research_pulse.json', function ($d) use ($p) { return ['data' => $p, 'result' => true]; }); return $p;
}

/* ================= v3: keyword volume · forecast · channels · competitors · tracking · alerts · pictures · reviews · listings ================= */
function rs_dfs_post($path, $tasks, $cacheId = '', $maxAge = 86400) {
  if (!rs_has('dfs')) return ['error' => 'Add your DataForSEO login in Research › Settings first.'];
  if ($cacheId && ($c = rs_cache_get($cacheId, $maxAge)) !== null) return $c;
  $k = rs_keys(); [$code, $j] = rs_http('POST', 'https://api.dataforseo.com/v3/' . $path, ['Content-Type: application/json'], json_encode($tasks), $k['dfs_login'] . ':' . $k['dfs_pass'], 90);
  $t = $j['tasks'][0] ?? null; if ($code !== 200 || !$t || (int)($t['status_code'] ?? 0) >= 40000) return ['error' => 'DataForSEO: ' . (string)($t['status_message'] ?? $j['status_message'] ?? ('HTTP ' . $code))];
  $out = ['result' => $t['result'] ?? []]; if ($cacheId) rs_cache_put($cacheId, $out); return $out;
}
function rs_kw_row($r) { $m = (array)($r['monthly_searches'] ?? []); usort($m, function ($a, $b) { return (($a['year'] ?? 0) * 12 + ($a['month'] ?? 0)) <=> (($b['year'] ?? 0) * 12 + ($b['month'] ?? 0)); }); $m = array_slice($m, -12);
  return ['kw' => (string)($r['keyword'] ?? ''), 'vol' => (int)($r['search_volume'] ?? 0), 'comp' => is_numeric($r['competition_index'] ?? null) ? (int)$r['competition_index'] : (is_numeric($r['competition'] ?? null) ? (int)round($r['competition'] * 100) : null), 'cpc' => round((float)($r['cpc'] ?? 0), 2),
    'months' => array_map(function ($x) { return [sprintf('%04d-%02d', $x['year'] ?? 0, $x['month'] ?? 0), (int)($x['search_volume'] ?? 0)]; }, $m)]; }
function rs_volume($kws) { $kws = array_values(array_slice(array_unique(array_filter(array_map(function ($x) { return mb_strtolower(mb_substr(trim(preg_replace('/[^\p{L}\p{N} \'&-]/u', ' ', (string)$x)), 0, 80)); }, (array)$kws))), 0, 100)); if (!$kws) return ['error' => 'No keywords.'];
  $r = rs_dfs_post('keywords_data/google_ads/search_volume/live', [['keywords' => $kws, 'location_code' => 2840, 'language_code' => 'en']], 'vol:' . md5(implode('|', $kws)), 7 * 86400);
  if (isset($r['error'])) return $r; return ['rows' => array_map('rs_kw_row', (array)$r['result'])]; }
function rs_related($seed) { $seed = mb_strtolower(mb_substr(trim((string)$seed), 0, 80)); if ($seed === '') return ['error' => 'Type a keyword.'];
  $r = rs_dfs_post('keywords_data/google_ads/keywords_for_keywords/live', [['keywords' => [$seed], 'location_code' => 2840, 'language_code' => 'en', 'sort_by' => 'search_volume']], 'rel:' . md5($seed), 7 * 86400);
  if (isset($r['error'])) return $r; $rows = array_map('rs_kw_row', (array)$r['result']); usort($rows, function ($a, $b) { return $b['vol'] <=> $a['vol']; }); return ['seed' => $seed, 'rows' => array_slice($rows, 0, 150)]; }
function rs_etsy_count($kw) { $id = 'ec:' . md5(mb_strtolower($kw)); if (($c = rs_cache_get($id, 3 * 86400)) !== null) return $c; [$code, $j] = rs_etsy('/listings/active?limit=1&keywords=' . rawurlencode($kw)); if ($code !== 200) return null; $n = (int)($j['count'] ?? 0); rs_cache_put($id, $n); return $n; }
/* forecast from 5 years of Google Trends: seasonal profile × recent level × year-over-year growth (an estimate, like Glimpse's) */
function rs_forecast($kw) {
  $t = rs_dfs_trends([$kw], 'past_5_years'); if (!empty($t['error'])) return $t;
  $mon = []; foreach ((array)($t['points'] ?? []) as $p) { $m = substr($p['d'], 0, 7); $mon[$m][] = (int)($p['v'][0] ?? 0); }
  ksort($mon); $series = []; foreach ($mon as $m => $v) $series[$m] = array_sum($v) / max(1, count($v));
  $ms = array_keys($series); if (count($ms) < 24) return ['error' => 'Not enough history for a forecast.', 'points' => $t['points'] ?? []];
  $vals = array_values($series); $n = count($vals); $l12 = array_slice($vals, -12); $p12 = array_slice($vals, -24, 12);
  $lvl = array_sum($l12) / 12; $prev = array_sum($p12) / 12; $yoy = $prev > 0 ? ($lvl - $prev) / $prev : 0; $g = max(-0.5, min(1.0, $yoy));
  $by = []; foreach ($series as $m => $v) $by[(int)substr($m, 5, 2)][] = $v;
  $all = array_sum($vals) / $n; $idx = []; for ($i = 1; $i <= 12; $i++) $idx[$i] = $all > 0 && !empty($by[$i]) ? (array_sum($by[$i]) / count($by[$i])) / $all : 1;
  $fc = []; $last = end($ms); $d = new DateTime($last . '-01');
  for ($i = 1; $i <= 12; $i++) { $d->modify('+1 month'); $mm = (int)$d->format('n'); $fc[] = [$d->format('Y-m'), (int)round(max(0, min(100, $lvl * $idx[$mm] * pow(1 + $g, $i / 12))))]; }
  arsort($idx); $peakM = (int)array_key_first($idx); $peak = null; foreach ($fc as $f) if ((int)substr($f[0], 5, 2) === $peakM) { $peak = $f[0]; break; }
  $curM = (int)date('n'); $now = $idx[$curM] >= 0.9 * max($idx) || (isset($idx[$curM % 12 + 1]) && $idx[$curM % 12 + 1] >= 0.9 * max($idx) && $idx[$curM] >= 1.15);
  if ($now) $peak = date('Y-m');
  $rise = $peak ? date('Y-m', strtotime($peak . '-01 -2 months')) : '';
  $hist = []; foreach (array_slice($series, -24, null, true) as $m => $v) $hist[] = [$m, (int)round($v)];
  return ['keyword' => $kw, 'hist' => $hist, 'forecast' => $fc, 'yoy' => (int)round($yoy * 100), 'peakMonth' => date('F', mktime(0, 0, 0, $peakM, 1)), 'peak' => $peak, 'riseFrom' => $rise,
    'season' => array_map(function ($m) use ($idx) { return [date('M', mktime(0, 0, 0, $m, 1)), round($idx[$m], 2)]; }, range(1, 12)), 'evergreen' => (max($idx) / max(0.01, min($idx))) < 1.6, 'inSeason' => $now];
}
function rs_channels($kw) { $out = []; foreach (['web' => 'Google search', 'froogle' => 'Google Shopping', 'youtube' => 'YouTube', 'images' => 'Google Images'] as $t => $n) { $r = rs_dfs_trends([$kw], 'past_12_months', 'google_trends_graph', $t);
  $out[] = ['type' => $t, 'name' => $n, 'error' => $r['error'] ?? '', 'momentum' => empty($r['error']) ? rs_momentum($r['points'] ?? []) : null, 'v' => empty($r['error']) ? array_map(function ($p) { return (int)($p['v'][0] ?? 0); }, (array)($r['points'] ?? [])) : []]; } return ['keyword' => $kw, 'channels' => $out]; }
/* competitor shops (real Etsy sales counts, tracked daily) */
function rs_shops() { $s = tt_read('research_shops.json'); return is_array($s['list'] ?? null) ? $s['list'] : []; }
function rs_shop_fetch($id) { [$c, $j] = rs_etsy('/shops/' . (int)$id); return $c === 200 ? $j : null; }
function rs_shop_row($s) { return ['id' => (int)($s['shop_id'] ?? 0), 'name' => (string)($s['shop_name'] ?? ''), 'url' => (string)($s['url'] ?? ''), 'icon' => (string)($s['icon_url_fullxfull'] ?? ''), 'title' => mb_substr((string)($s['title'] ?? ''), 0, 120),
  'sold' => (int)($s['transaction_sold_count'] ?? 0), 'fav' => (int)($s['num_favorers'] ?? 0), 'active' => (int)($s['listing_active_count'] ?? 0), 'rating' => round((float)($s['review_average'] ?? 0), 2), 'reviews' => (int)($s['review_count'] ?? 0), 'since' => (int)($s['create_date'] ?? $s['created_timestamp'] ?? 0)]; }
function rs_snap_save($fn) { tt_update('research_snap.json', function ($d) use ($fn) { $d = $fn(is_array($d) ? $d : []); return ['data' => $d, 'result' => true]; }); }
function rs_snap_shops() { $day = date('Y-m-d'); $rows = [];
  foreach (rs_shops() as $sh) { $s = rs_shop_fetch($sh['id']); if (!$s) continue; $r = rs_shop_row($s); $rows[$r['id']] = $r; }
  if ($rows) rs_snap_save(function ($d) use ($rows, $day) { foreach ($rows as $id => $r) { $h = $d['shops'][$id]['h'] ?? []; $h[$day] = [$r['sold'], $r['fav'], $r['active']]; ksort($h); $d['shops'][$id] = ['h' => array_slice($h, -120, null, true), 'last' => $r]; } return $d; });
  return $rows; }
function rs_snap_listings($rows, $kw) { $day = date('Y-m-d');
  rs_snap_save(function ($d) use ($rows, $kw, $day) { $L = $d['listings'] ?? [];
    foreach (array_slice($rows, 0, 40) as $r) { $id = (string)$r['id']; $h = $L[$id]['h'] ?? []; $h[$day] = $r['fav']; ksort($h); $L[$id] = ['h' => array_slice($h, -45, null, true), 'title' => $r['title'], 'img' => $r['img'], 'url' => $r['url'], 'price' => $r['price'], 'kw' => $kw, 'seen' => $day]; }
    uasort($L, function ($a, $b) { return strcmp($b['seen'], $a['seen']); }); $d['listings'] = array_slice($L, 0, 1500, true); return $d; }); }
function rs_movers($days = 7) { $d = tt_read('research_snap.json'); $out = [];
  foreach (($d['listings'] ?? []) as $id => $l) { $h = $l['h'] ?? []; if (count($h) < 2) continue; $ks = array_keys($h); $end = end($ks); $cut = date('Y-m-d', strtotime($end . " -$days days")); $start = null;
    foreach ($ks as $k) if ($k >= $cut) { $start = $k; break; } if (!$start || $start === $end) continue; $gain = $h[$end] - $h[$start]; $span = max(1, (strtotime($end) - strtotime($start)) / 86400);
    if ($gain > 0) $out[] = ['id' => (int)$id, 'title' => $l['title'], 'img' => $l['img'], 'url' => $l['url'], 'price' => $l['price'], 'kw' => $l['kw'], 'gain' => $gain, 'perDay' => round($gain / $span, 1), 'fav' => $h[$end], 'days' => (int)$span]; }
  usort($out, function ($a, $b) { return $b['perDay'] <=> $a['perDay']; }); return array_slice($out, 0, 60); }
function rs_shop_view($id) { $sn = tt_read('research_snap.json')['shops'][(int)$id] ?? null; $h = $sn['h'] ?? []; $ks = array_keys($h); $sales = [];
  for ($i = 1; $i < count($ks); $i++) $sales[] = [$ks[$i], max(0, $h[$ks[$i]][0] - $h[$ks[$i - 1]][0])];
  $d7 = 0; $d30 = 0; foreach ($sales as $s) { $age = (time() - strtotime($s[0])) / 86400; if ($age <= 7.5) $d7 += $s[1]; if ($age <= 30.5) $d30 += $s[1]; }
  $L = []; [$c, $j] = rs_etsy('/shops/' . (int)$id . '/listings/active?limit=100&sort_on=score');
  if ($c === 200) { $ids = []; foreach ((array)($j['results'] ?? []) as $l) { $ag = max(1, (int)floor((time() - (int)($l['original_creation_timestamp'] ?? $l['creation_timestamp'] ?? time())) / 86400)); $pr = $l['price'] ?? [];
      $L[(int)$l['listing_id']] = ['id' => (int)$l['listing_id'], 'title' => mb_substr(html_entity_decode((string)$l['title'], ENT_QUOTES), 0, 140), 'url' => (string)($l['url'] ?? ''), 'price' => !empty($pr['divisor']) ? round($pr['amount'] / $pr['divisor'], 2) : 0, 'fav' => (int)($l['num_favorers'] ?? 0), 'views' => isset($l['views']) ? (int)$l['views'] : null, 'age' => $ag, 'favMo' => round((int)($l['num_favorers'] ?? 0) / max($ag, 14) * 30, 1), 'estMo' => (int)round((int)($l['num_favorers'] ?? 0) / max($ag, 14) * 30 * 0.35), 'img' => '', 'tags' => array_slice((array)($l['tags'] ?? []), 0, 13)]; $ids[] = (int)$l['listing_id']; }
    if ($ids) { [$c2, $j2] = rs_etsy('/listings/batch?includes=Images&listing_ids=' . implode(',', $ids)); if ($c2 === 200) foreach ((array)($j2['results'] ?? []) as $l) { $f = $l['images'][0] ?? null; if ($f && isset($L[(int)$l['listing_id']])) $L[(int)$l['listing_id']]['img'] = (string)($f['url_570xN'] ?? ''); } } }
  $L = array_values($L); usort($L, function ($a, $b) { return $b['favMo'] <=> $a['favMo']; });
  return ['shop' => $sn['last'] ?? null, 'sales' => array_slice($sales, -60), 'sales7' => $d7, 'sales30' => $d30, 'tracked' => count($ks), 'listings' => array_slice($L, 0, 60)]; }
/* alerts after each daily run (email to the owner) */
function rs_alerts($p) { $a = [];
  foreach (($p['scans'] ?? []) as $s) if (($s['momentum']['pct'] ?? 0) >= 40) $a[] = '🔥 ' . $s['keyword'] . ': searches up ' . $s['momentum']['pct'] . '% (score ' . ($s['score'] ?? '—') . ')';
  foreach (array_slice(array_filter(($p['rising'] ?? []), function ($q) { return (int)$q['v'] >= 5000; }), 0, 5) as $q) $a[] = '🚀 Breakout search: “' . $q['q'] . '”';
  foreach (array_slice($p['movers'] ?? [], 0, 3) as $m) $a[] = '🐝 Etsy mover: ' . mb_substr($m['title'], 0, 60) . ' (+' . $m['perDay'] . ' ❤/day)';
  foreach (($p['shops'] ?? []) as $s) if (($s['d1'] ?? 0) >= 10) $a[] = '🏪 ' . $s['name'] . ' sold ' . $s['d1'] . ' yesterday';
  return $a; }
function rs_pulse_full($max = 30) {
  $p = rs_pulse_run($max);
  foreach (rs_watch() as $kw) { $e = rs_cache_get('et:' . md5(mb_substr(trim(preg_replace('/\s+/u', ' ', $kw)), 0, 80) . '|score'), 86400); if ($e && !empty($e['rows'])) rs_snap_listings($e['rows'], $kw); }
  $shops = rs_snap_shops(); $sn = tt_read('research_snap.json'); $sv = [];
  foreach ($shops as $id => $r) { $h = $sn['shops'][$id]['h'] ?? []; $ks = array_keys($h); $n = count($ks); $sv[] = ['id' => $id, 'name' => $r['name'], 'd1' => $n >= 2 ? max(0, $h[$ks[$n - 1]][0] - $h[$ks[$n - 2]][0]) : null]; }
  $p['movers'] = rs_movers(7); $p['shops'] = $sv; $p['alerts'] = rs_alerts($p);
  tt_update('research_pulse.json', function ($d) use ($p) { return ['data' => $p, 'result' => true]; });
  $st = tt_read('research_settings.json');
  if (PHP_SAPI === 'cli' && date('N') === '1' && rs_has('dfs') && !empty(tt_read('research_ranks.json')['list'])) { @rs_rank_run(); }
  if (PHP_SAPI === 'cli' && date('N') === '1' && rs_has('dfs')) { @rs_comp_snapshot(); }
  if (PHP_SAPI === 'cli' && date('N') === '1' && rs_key() !== '') { $br = rs_brief_make(); if (empty($br['error']) && !empty($st['email_alerts']) && function_exists('tt_notify')) tt_notify('This week\'s product playbook', $br['headline'] . "\n\n" . implode("\n", array_map(function ($m) { return '• ' . $m['what'] . ' (launch by ' . $m['launch_by'] . ')'; }, $br['make'] ?? [])) . "\n\nOpen Command Center › Research › Pulse for the full playbook."); }
  if ($p['alerts'] && !empty($st['email_alerts']) && PHP_SAPI === 'cli' && function_exists('tt_notify')) tt_notify('Research alerts: ' . count($p['alerts']) . ' new signal' . (count($p['alerts']) > 1 ? 's' : ''), implode("\n", $p['alerts']) . "\n\nOpen Command Center › Research to see them.");
  return $p; }

/* ================= v4: cross-platform confirmation · weekly AI playbook · launch tracker ================= */
function rs_confirm($kw, $mom = null) { $kw = mb_strtolower($kw); $w = array_filter(explode(' ', preg_replace('/\b(shirt|shirts|tee|tees|t-shirt|hoodie|sweatshirt|crewneck|gift|gifts)\b/u', '', $kw)), function ($x) { return mb_strlen($x) > 2; });
  $hit = function ($text) use ($w) { $t = mb_strtolower((string)$text); if (!$w) return false; foreach ($w as $x) if (mb_strpos($t, $x) === false) return false; return true; };
  $f = rs_feed(); $p = tt_read('research_pulse.json'); $c = [];
  $c['google'] = $mom !== null && ($mom['pct'] ?? 0) >= 15;
  $c['pinterest'] = (bool)array_filter($f['pinterest']['items'] ?? [], function ($i) use ($hit) { return $hit($i['keyword'] . ' ' . $i['text']); });
  $c['tiktok'] = (bool)array_filter($f['tiktok']['items'] ?? [], function ($i) use ($hit) { return $hit($i['keyword'] . ' ' . $i['text']); });
  $c['facebook'] = (bool)array_filter($f['adwatch']['items'] ?? [], function ($i) use ($hit) { return ($i['days'] ?? 0) >= 14 && $hit($i['keyword'] . ' ' . $i['text'] . ' ' . $i['headline']); });
  $c['etsy'] = (bool)array_filter($p['movers'] ?? [], function ($m) use ($hit) { return $hit($m['title'] . ' ' . $m['kw']); });
  $c['amazon'] = (bool)array_filter($f['amazon']['items'] ?? [], function ($i) use ($hit) { return $hit($i['keyword']); });
  return ['n' => count(array_filter($c)), 'of' => count($c), 'on' => $c]; }
function rs_brief_make() {
  $p = tt_read('research_pulse.json'); $f = rs_feed(); $ins = [];
  $ctx = ['date' => date('Y-m-d'), 'watchlist' => array_map(function ($s) { return ['kw' => $s['keyword'], 'score' => $s['score'], 'trend_pct' => $s['momentum']['pct'] ?? null, 'peak' => $s['momentum']['peak'] ?? '']; }, array_slice($p['scans'] ?? [], 0, 20)),
    'rising_searches' => array_slice(array_map(function ($q) { return $q['q'] . ' (' . $q['v'] . ')'; }, $p['rising'] ?? []), 0, 30),
    'etsy_movers' => array_slice(array_map(function ($m) { return $m['title'] . ' +' . $m['perDay'] . ' fav/day $' . $m['price']; }, $p['movers'] ?? []), 0, 15),
    'winning_ads' => array_slice(array_map(function ($a) { return $a['advertiser'] . ': ' . mb_substr(($a['headline'] ?: $a['text']), 0, 120) . ' (' . $a['days'] . ' days)'; }, array_filter($f['adwatch']['items'] ?? [], function ($a) { return ($a['days'] ?? 0) >= 21; })), 0, 12),
    'pinterest' => array_slice(array_map(function ($i) { return $i['keyword'] . ' ' . $i['metric']; }, $f['pinterest']['items'] ?? []), 0, 15),
    'tiktok' => array_slice(array_map(function ($i) { return $i['keyword'] . ' ' . $i['metric']; }, $f['tiktok']['items'] ?? []), 0, 15),
    'amazon' => array_slice(array_map(function ($i) { return $i['keyword'] . ' ' . $i['metric']; }, $f['amazon']['items'] ?? []), 0, 12)];
  $sys = 'You are the head of product for ' . RS_SHOP . ' ' . RS_RULES . ' From this week\'s research signals, write the weekly playbook. Only use the signals given; when a signal is thin, say so. Reply ONLY with JSON: {"headline":"one sentence: the biggest opportunity this week","make":[5 items {"what":"product idea","why":"which signals back it (name them)","product":"tee|crew|hood|hat|mug|tum|tote","launch_by":"YYYY-MM-DD","texts":[3 original shirt texts],"confidence":"high|medium|low"}],"watch":[3 things rising that are not ready yet],"skip":[2 things that look hot but to avoid and why],"ads":[3 ad hooks for this week],"groups":"one GGFG church/school/team angle for this week"}';
  $r = rs_ai($sys, json_encode($ctx), 0.5); if (isset($r['error'])) return $r;
  $r['at'] = time(); tt_update('research_brief.json', function ($d) use ($r) { return ['data' => $r, 'result' => true]; }); return $r; }
function rs_launches() { $ideas = tt_read('research_ideas.json')['list'] ?? []; $L = tts_load_orders(false)['orders'] ?? []; $out = [];
  foreach ($ideas as $i) { if (!in_array($i['status'] ?? '', ['listed', 'winner'], true)) continue; $since = !empty($i['launch']) ? strtotime($i['launch']) : (int)($i['updated'] ?? 0);
    $match = array_filter(array_map('trim', explode(',', mb_strtolower((string)($i['match'] ?? $i['title']))))); $u = 0; $rev = 0; $ord = 0;
    foreach ($L as $o) { if (!empty($o['test']) || (int)($o['created'] ?? 0) < $since) continue; $hitO = false;
      foreach (($o['cart']['items'] ?? []) as $it) { $t = mb_strtolower(($it['w'] ?? '') . ' ' . ($it['r'] ?? '')); foreach ($match as $m) if ($m !== '' && mb_strpos($t, $m) !== false) { $q = max(1, (int)($it['qty'] ?? 1)); $u += $q; $hitO = true; break; } }
      if ($hitO) { $ord++; $rev += (int)($o['total'] ?? 0); } }
    $days = max(1, (int)floor((time() - $since) / 86400)); $out[] = ['id' => $i['id'], 'title' => $i['title'], 'score' => (int)($i['score'] ?? 0), 'since' => date('Y-m-d', $since), 'days' => $days, 'units' => $u, 'orders' => $ord, 'revenue' => round($rev / 100, 2), 'perWeek' => round($u / $days * 7, 1), 'match' => implode(', ', $match)]; }
  return $out; }

/* ----- routing that does not need the desk password ----- */
if (PHP_SAPI === 'cli') { rs_pulse_full(); echo "pulse ok\n"; exit; }
if (($_GET['a'] ?? '') === 'watchlist') tt_json(['list' => rs_watch()]);   // keywords only, for the daily Chrome scan
if (($_GET['a'] ?? '') === 'ingest') {   // from Robert's Chrome scheduled task (public research data only; capped, rate limited, stored as text)
  if ($_SERVER['REQUEST_METHOD'] !== 'POST') tt_json(['error' => 'method'], 405);
  $lim = tt_update('research_ingest_limits.json', function ($d) { $day = date('Y-m-d'); if (($d['day'] ?? '') !== $day) $d = ['day' => $day, 'n' => 0]; $d['n']++; return ['data' => $d, 'result' => $d['n']]; });
  if ($lim > 20) tt_json(['error' => 'daily limit'], 429);
  $b = tt_body(); $src = in_array($b['source'] ?? '', ['adwatch', 'pinterest', 'tiktok', 'amazon'], true) ? $b['source'] : ''; if ($src === '') tt_json(['error' => 'source'], 400);
  $clean = function ($x, $n) { return mb_substr(trim(preg_replace('/\s+/u', ' ', strip_tags((string)$x))), 0, $n); };
  $url = function ($x) { $x = (string)$x; return preg_match('~^https://([a-z0-9-]+\.)*(facebook\.com|fbcdn\.net|pinterest\.com|pinimg\.com|tiktok\.com|tiktokcdn[a-z0-9.-]*\.com|tiktokcdn\.com|amazon\.com|media-amazon\.com)/~i', $x) ? mb_substr($x, 0, 600) : ''; };
  $items = [];
  foreach (array_slice((array)($b['items'] ?? []), 0, 80) as $i) { if (!is_array($i)) continue;
    $items[] = ['keyword' => $clean($i['keyword'] ?? '', 60), 'advertiser' => $clean($i['advertiser'] ?? $i['name'] ?? '', 80), 'text' => $clean($i['text'] ?? '', 400), 'headline' => $clean($i['headline'] ?? '', 120),
      'days' => max(0, min(3650, (int)($i['days'] ?? 0))), 'started' => preg_match('/^\d{4}-\d{2}-\d{2}$/', (string)($i['started'] ?? '')) ? $i['started'] : '', 'count' => max(0, min(100000, (int)($i['count'] ?? 0))),
      'metric' => $clean($i['metric'] ?? '', 80), 'link' => $url($i['link'] ?? ''), 'img' => $url($i['img'] ?? ''), 'cta' => $clean($i['cta'] ?? '', 40)]; }
  tt_update('research_feed.json', function ($d) use ($src, $items, $b, $clean) { $d[$src] = ['at' => time(), 'note' => $clean($b['note'] ?? '', 300), 'items' => $items]; return ['data' => $d, 'result' => true]; });
  tt_json(['ok' => true, 'saved' => count($items)]);
}
tt_require_admin();

$a = (string)($_GET['a'] ?? '');

if ($_SERVER['REQUEST_METHOD'] === 'GET' && $a === 'insights') {
  $L = tts_load_orders(false); $now = time();
  $w30 = []; $wAll = []; $verse = []; $prod = []; $prod30 = []; $col = []; $size = []; $side = []; $style = []; $store = []; $month = [];
  $n = 0; $n30 = 0; $units = 0; $units30 = 0; $rev30 = 0; $rush = 0; $custom = 0; $sleeve = 0; $names = 0; $group = 0;
  foreach ($L['orders'] as $o) {
    if (!empty($o['test']) || ($o['status'] ?? '') === 'refunded') continue;
    $its = $o['cart']['items'] ?? []; if (!$its) continue;
    $t = (int)($o['created'] ?? 0); $recent = $t > $now - 30 * 86400;
    $n++; if ($recent) { $n30++; $rev30 += (int)($o['total'] ?? 0); }
    if (!empty($o['cart']['rush'])) $rush++;
    rs_inc($store, $o['store'] ?? ''); rs_inc($month, gmdate('Y-m', $t ?: $now));
    foreach ($its as $i) {
      $q = max(1, (int)($i['qty'] ?? 1)); $units += $q; if ($recent) $units30 += $q;
      $g = RS_N[$i['g'] ?? ''] ?? ($i['g'] ?? ''); rs_inc($prod, $g, $q); if ($recent) rs_inc($prod30, $g, $q);
      $w = (string)($i['w'] ?? ''); $isC = preg_match('/^CUSTOM DESIGN/', $w);
      if ($isC) $custom += $q; elseif (empty($i['camp'])) { rs_inc($wAll, $w, $q); if ($recent) rs_inc($w30, $w, $q); rs_inc($verse, $i['r'] ?? '', $q); } rs_inc($col, $i['color'] ?? '', $q); rs_inc($size, $i['size'] ?? '', $q); rs_inc($side, $i['side'] ?? '', $q); rs_inc($style, $i['ps'] ?? 'std', $q);
      if (!empty($i['sl'])) $sleeve += $q; if (!empty($i['nn'])) $names += $q; if (!empty($i['camp'])) $group += $q;
    }
  }
  $ab = []; $abN = 0; $abV = 0;
  foreach (rs_dir('abandoned') as $x) { if (($x['at'] ?? '') && strtotime($x['at']) < $now - 60 * 86400) continue; $abN++; $abV += (float)($x['total'] ?? 0);
    $c = rs_cart($x['spec'] ?? ''); foreach (($c['items'] ?? []) as $i) rs_inc($ab, trim(($i['w'] ?? '') . ' · ' . (RS_N[$i['g'] ?? ''] ?? ($i['g'] ?? ''))), max(1, (int)($i['qty'] ?? 1))); }
  $sv = []; foreach ((tt_read('saved_designs.json')['list'] ?? []) as $d) rs_inc($sv, mb_substr((string)($d['desc'] ?? ''), 0, 60));
  $set = tts_settings(); ksort($month);
  tt_json(['orders' => $n, 'orders30' => $n30, 'units' => $units, 'units30' => $units30, 'revenue30' => round($rev30 / 100, 2),
    'words' => rs_top($wAll, 15), 'words30' => rs_top($w30, 10), 'verses' => rs_top($verse, 10), 'products' => rs_top($prod, 10), 'products30' => rs_top($prod30, 10),
    'colors' => rs_top($col, 6), 'sizes' => rs_top($size, 10), 'sides' => rs_top($side, 6), 'styles' => rs_top($style, 4), 'stores' => rs_top($store, 6), 'months' => $month,
    'extras' => ['rush' => $rush, 'custom' => $custom, 'sleeve' => $sleeve, 'names' => $names, 'group' => $group],
    'abandoned' => ['count' => $abN, 'value' => round($abV, 2), 'top' => rs_top($ab, 10)], 'saved' => rs_top($sv, 10),
    'costs' => tts_cost_table($set, $now), 'stripe_pct' => (float)$set['stripe_pct'], 'stripe_fixed' => (float)$set['stripe_fixed'],
    'tax_pct' => !empty($set['tax_absorbed']) ? (float)$set['sales_tax_pct'] : 0, 'ai' => rs_key() !== '']);
}

if ($_SERVER['REQUEST_METHOD'] === 'GET' && $a === 'status') { $f = rs_feed(); $fs = []; foreach ($f as $k => $v) $fs[$k] = ['at' => (int)($v['at'] ?? 0), 'n' => count($v['items'] ?? []), 'note' => (string)($v['note'] ?? '')];
  $k = rs_keys(); tt_json(['dfs' => rs_has('dfs'), 'etsy' => rs_has('etsy'), 'ai' => rs_key() !== '', 'dfs_user' => isset($k['dfs_login']) ? preg_replace('/(?<=.{2}).(?=.*@)/u', '•', $k['dfs_login']) : '', 'watch' => rs_watch(), 'feed' => $fs, 'pulse' => tt_read('research_pulse.json'), 'settings' => tt_read('research_settings.json'), 'shops' => count(rs_shops())]); }
if ($_SERVER['REQUEST_METHOD'] === 'GET' && $a === 'feed') tt_json(rs_feed());
/* Trend Radar retired (Oct 2026): its 25 hand-researched ideas move onto the Research idea board once. */
const RS_RADAR = <<<'RADAR'
[{"id": "i9567b27218", "title": "Personalized Thanksgiving family tee (names + turkey)", "lane": "seasonal", "status": "idea", "score": 90, "launch": "", "notes": "Matching family tees with each person's name, turkey and autumn leaves, dated 2026.\nSell as family sets with same-day local pickup. Launch by Oct 15 to catch planners.\nProof: top Etsy listing for 'Thanksgiving family shirts' (32900 etsy shop reviews)\nMomentum: steady — 32.9k shop reviews, unchanged since Sep 27\nPrice seen: $9–$20 on Etsy (heavily discounted)\nDeadline: Thanksgiving · Nov 26\nStore: Say What You Want\nSource: https://www.etsy.com/market/thanksgiving_family_shirts\n(Imported from Trend Radar)", "check": null, "match": ""}, {"id": "i32cd11d911", "title": "Thanksgiving \"Most Likely To\" family tees", "lane": "seasonal", "status": "dropped", "score": 70, "launch": "", "notes": "Each family member gets a funny Thanksgiving line. Same format as our Christmas Most Likely To tee.\nBelow the 10K rule (8,600). Christmas version is already built; revisit if proof passes 10K.\nProof: e.g. \"Most likely to rule the kids table\" (8600 etsy shop reviews)\nPrice seen: $9–$16 on Etsy\nDeadline: Thanksgiving · Nov 26\nStore: Say What You Want\nSource: https://www.etsy.com/market/thanksgiving_family_shirts\n(Imported from Trend Radar — Radar marked it \"passed\")", "check": null, "match": ""}, {"id": "i8bf2ff5861", "title": "Grandma sweatshirt, floral with grandkids' names on sleeve", "lane": "personalized", "status": "idea", "score": 90, "launch": "", "notes": "Floral 'Grandma' / 'Mimi' / 'Nana' on the chest, grandkids' names down the sleeve.\nUpgrade our current grandma sweatshirt to this proven layout. Top embroidered sellers: design in faux-stitch DTF style.\nProof: also shops at 8,900 and 2,400 reviews with the same concept (21200 etsy shop reviews)\nMomentum: steady — 21.1k → 21.2k shop reviews since Sep 27 (+0.5%)\nPrice seen: $10–$36 on Etsy\nDeadline: Christmas · Dec 12 cutoff\nStore: Say What You Want\nSource: https://www.etsy.com/market/grandma_sweatshirt_with_grandkids_names\n(Imported from Trend Radar)", "check": null, "match": ""}, {"id": "i072afba0e2", "title": "\"Flower jar\" generations sweatshirt (Mom, Grandma, Great-Grandma)", "lane": "personalized", "status": "idea", "score": 80, "launch": "", "notes": "Jars of wildflowers, each labeled with a family member's name.\nGreat second grandma design. Original artwork needed, not a copy.\nProof: personalized with each family member's name (15800 etsy shop reviews)\nPrice seen: ~$14 on Etsy (54% off)\nDeadline: Christmas · Dec 12 cutoff\nStore: Say What You Want\nSource: https://www.etsy.com/market/grandma_sweatshirt_with_grandkids_names\n(Imported from Trend Radar)", "check": null, "match": ""}, {"id": "id84c65956a", "title": "Mama sweatshirt with kids' names on sleeve", "lane": "personalized", "status": "dropped", "score": 72, "launch": "", "notes": "'MAMA' on the chest, each child's name with small hearts down the sleeve.\nJust under the 10K rule (9,500). Close. Revisit if a scan finds 10K+.\nProof: also 6,700 and 2,500 review shops (9500 etsy shop reviews)\nPrice seen: $10–$43 on Etsy\nDeadline: Christmas · Dec 12 cutoff\nStore: Say What You Want\nSource: https://www.etsy.com/market/mama_sweatshirt_with_kids_names_on_sleeve\n(Imported from Trend Radar — Radar marked it \"passed\")", "check": null, "match": ""}, {"id": "icde3ddbfc3", "title": "Custom pet name / pet portrait sweatshirt", "lane": "personalized", "status": "idea", "score": 90, "launch": "", "notes": "Pet's face or silhouette with its name, 'Dog Mom' / 'Cat Dad'.\nTop sellers are embroidered photo portraits. Start with pet name + breed silhouette in DTF; photo portraits need an art step per order.\nProof: top shop; another at 4,500 (74300 etsy shop reviews)\nMomentum: steady — 74.2k shop reviews on card today (74.3k high), flat since Sep 30\nPrice seen: $11–$26 on Etsy\nDeadline: Christmas · Dec 12 cutoff\nStore: Say What You Want\nSource: https://www.etsy.com/market/custom_dog_mom_sweatshirt\n(Imported from Trend Radar)", "check": null, "match": ""}, {"id": "i9d9f9e563c", "title": "Christmas \"Most Likely To\" family tees", "lane": "seasonal", "status": "designing", "score": 82, "launch": "", "notes": "Funny Christmas line per family member.\nAlready built in Say What You Want. Confirmed at 11,584 sales on a single listing, so it clears the 10K rule and is safe to promote.\nProof: total sales on ONE Etsy listing (EtsyHunt, TrendyGiftsUSA), 17 sales this week. Clears 10K (12568 other)\nMomentum: steady — total 12,568, weekly 17 — EtsyHunt list still dated Oct 1\nPrice seen: $9–$16 on Etsy\nDeadline: Christmas · Dec 12 cutoff\nStore: Say What You Want\nSource: https://etsyhunt.com/best-etsy-christmas-shirts\n(Imported from Trend Radar)", "check": null, "match": ""}, {"id": "i29068d12fd", "title": "Oversized washed Christian hoodie, small chest logo", "lane": "faith", "status": "idea", "score": 84, "launch": "", "notes": "Soft oversized hoodie, vintage/snow wash, minimal faith mark on the chest.\nAdd a vintage-wash color option to our Built By Faith hoodie. Premium price holds at $59.\nProof: one brand's snow-wash hoodie at $59, 4.9 stars (14300 tiktok sold)\nPrice seen: $59\nDeadline: \nStore: Urban Canvas\nSource: https://shop.tiktok.com/us/k/jesus-hoodie\n(Imported from Trend Radar)", "check": null, "match": ""}, {"id": "ida715cccad", "title": "Patchwork-style Christian hoodie", "lane": "faith", "status": "idea", "score": 82, "launch": "", "notes": "Oversized hoodie with a patchwork look and small faith mark.\nA printed patchwork pattern could imitate the look with DTF.\nProof: 11.8K sold on one TikTok Shop product (faith patchwork hoodie, $76.70). Now clears 10K (11800 tiktok sold)\nPrice seen: $59\nDeadline: \nStore: Urban Canvas\nSource: https://shop.tiktok.com/us/k/seek-jesus-hoodies\nOur product: https://shop.tiktok.com/us/pdp/kingdom-essential-patchwork-hoodie-ultra-relaxed-fit-faith-message-design/1729503666481370787\n(Imported from Trend Radar)", "check": null, "match": ""}, {"id": "icc5242efaf", "title": "One word + Bible verse, back-print sweatshirt", "lane": "faith", "status": "idea", "score": 95, "launch": "", "notes": "Big single word on the back (e.g. REDEEMED, CHOSEN, UNASHAMED) with the verse reference.\nOne listing with a word/verse choice. Use our own words and layout, not another seller's.\nProof: another shop at 10,300 reviews (61500 etsy shop reviews)\nPrice seen: $9–$22 on Etsy\nDeadline: \nStore: Urban Canvas\nSource: https://www.etsy.com/market/christian_sweatshirt_bible_verse_on_back\nLanding page: https://claude.ai/artifact/4w9sMxouAUN3giM1Ra1aM8\n(Imported from Trend Radar — Radar marked it \"passed\")", "check": null, "match": ""}, {"id": "i7a480a9c6a", "title": "\"Faith Can Move Mountains\" Matthew 17:20", "lane": "faith", "status": "dropped", "score": 65, "launch": "", "notes": "Mountain graphic with the verse.\nOriginal mountain artwork, earth-tone palette.\nProof: tee and sweatshirt versions (6100 etsy shop reviews)\nPrice seen: ~$10–$20 on Etsy\nDeadline: \nStore: Urban Canvas\nSource: https://www.etsy.com/market/best_selling_christian_t_shirts\n(Imported from Trend Radar — Radar marked it \"passed\")", "check": null, "match": ""}, {"id": "i6936e8d96f", "title": "\"You Are\" affirmation wreath tee (Chosen, Strong, Loved)", "lane": "faith", "status": "idea", "score": 94, "launch": "", "notes": "Words from scripture about who you are, arranged in a wreath.\nStrong with women's ministries. Make our own word list and wreath art.\nProof: top listing on Etsy best-selling Christian tees (61300 etsy shop reviews)\nMomentum: steady — 61.3k shop reviews, flat since Sep 27\nPrice seen: ~$9–$18 on Etsy\nDeadline: \nStore: Urban Canvas\nSource: https://www.etsy.com/market/best_selling_christian_t_shirts\n(Imported from Trend Radar)", "check": null, "match": ""}, {"id": "i2a0bcc76e7", "title": "Isaiah 43:2 verse shirt", "lane": "faith", "status": "idea", "score": 80, "launch": "", "notes": "'When you pass through the waters, I will be with you.'\nPairs well with a water/wave graphic.\nProof: on Etsy best-selling Christian tees (13900 etsy shop reviews)\nPrice seen: ~$8–$14 on Etsy\nDeadline: \nStore: Urban Canvas\nSource: https://www.etsy.com/market/best_selling_christian_t_shirts\n(Imported from Trend Radar)", "check": null, "match": ""}, {"id": "i5467a5835d", "title": "\"Faith Over Fear\" oversized tee", "lane": "faith", "status": "dropped", "score": 55, "launch": "", "notes": "Bold type 'Faith Over Fear'.\nSteady seller but saturated. Only worth it with a standout design.\nProof: one listing, 4.7 stars; mature, crowded category (374 amazon monthly)\nPrice seen: $10–$20\nDeadline: \nStore: Urban Canvas\nSource: https://www.accio.com/business/top-selling-christian-t-shirts\n(Imported from Trend Radar — Radar marked it \"passed\")", "check": null, "match": ""}, {"id": "i2d932b062d", "title": "Vintage / acid-wash Bible verse tee", "lane": "faith", "status": "dropped", "score": 50, "launch": "", "notes": "Retro 80s/90s type on washed, drop-shoulder tees.\nNeeds a washed blank (pigment-dyed). Good fit for our premium look.\nProof: named the top faith style trend with the strongest social engagement (0 other)\nPrice seen: $15–$35+\nDeadline: \nStore: Urban Canvas\nSource: https://www.accio.com/business/top-selling-christian-t-shirts\n(Imported from Trend Radar — Radar marked it \"passed\")", "check": null, "match": ""}, {"id": "i78ea866e55", "title": "\"It Is Well With My Soul\" floral tee", "lane": "faith", "status": "dropped", "score": 45, "launch": "", "notes": "Hymn line with florals and a butterfly.\nLower proof. Watch before spending on it.\nProof: smaller shop; hymn from 1873, free to use (237 etsy shop reviews)\nPrice seen: ~$14–$25\nDeadline: \nStore: Urban Canvas\nSource: https://www.etsy.com/market/best_selling_christian_t_shirts\n(Imported from Trend Radar — Radar marked it \"passed\")", "check": null, "match": ""}, {"id": "i97c09c0c63", "title": "Minimal oversized comfort hoodie (Comfrt-style)", "lane": "streetwear", "status": "dropped", "score": 70, "launch": "", "notes": "Heavy, soft, oversized hoodie with tiny branding; sells on comfort and creator videos.\n5,400 sold in just 30 days, which pace-wise clears 10K, but the listed number is under the rule. Revisit for Gods of Drip.\nProof: units in 30 days for one hoodie at $48.99 (5400 tiktok sold)\nPrice seen: $49–$69\nDeadline: \nStore: Urban Canvas\nSource: https://x.com/NotZainAgain/article/2066607407682437583\n(Imported from Trend Radar — Radar marked it \"passed\")", "check": null, "match": ""}, {"id": "icc41eba7f7", "title": "Christian \"Merry Christmas\" Jesus sweatshirt", "lane": "faith", "status": "idea", "score": 95, "launch": "", "notes": "Crewneck sweatshirt pairing a 'Merry Christmas' script with a Jesus/nativity faith graphic on the chest (per listing title; open the link for exact art).\nOur angle: a church-group friendly 'Emmanuel · God With Us' set — hand-lettered wordmark over a simple star-and-manger line drawing, offered in bulk colors for Christmas programs and choirs.\nProof: 80.5k shop reviews on the listing card (Etsy 'christian christmas sweatshirt' page) (80500 etsy shop reviews)\nMomentum: steady — 80.5k shop reviews, unchanged since Sep 29\nPrice seen: $6.40 sale ($15.99 list) on Etsy\nDeadline: Christmas · Dec 12 cutoff\nStore: Urban Canvas\nSource: https://www.etsy.com/market/christian_christmas_sweatshirt\nOur product: https://www.etsy.com/listing/1781149386/merry-christmas-sweatshirt-christmas\n(Imported from Trend Radar)", "check": null, "match": ""}, {"id": "i024e324666", "title": "\"Tis the Season\" Christmas sweatshirt", "lane": "seasonal", "status": "idea", "score": 88, "launch": "", "notes": "Women's crewneck with a festive 'Tis the Season' phrase as the main chest print (per listing title; open the link for exact art).\nOur angle: our own seasonal phrase ('Cocoa, Carols & Cozy' or 'Deck the Halls, Skip the Malls') in a stacked retro type with small ornament icons, pastel and classic red/green colorways.\nProof: 36.9k shop reviews on the listing card (Etsy 'christmas sweatshirt best sellers') (36900 etsy shop reviews)\nMomentum: steady — steady 36.9k reviews, unchanged since Sep 29\nPrice seen: $10.04 sale ($16.74 list)\nDeadline: Christmas · Dec 12 cutoff\nStore: Urban Canvas\nSource: https://www.etsy.com/market/christmas_sweatshirt_best_sellers\nOur product: https://www.etsy.com/listing/1558098459/tis-the-season-sweatshirt-christmas-tis\n(Imported from Trend Radar)", "check": null, "match": ""}, {"id": "iceb76b51e9", "title": "\"Santa's Favorite\" funny Christmas sweatshirt", "lane": "humor", "status": "idea", "score": 87, "launch": "", "notes": "Sweatshirt/tee with a playful 'Santa's Favorite' brag line as the chest print (per listing title).\nOur angle: a family set of our own 'Nice List' ranks — 'Nice List Captain', 'Naughty but Worth It', 'Cookie Inspector' — with a hand-drawn checklist graphic; sells as matching group tees.\nProof: 29.8k shop reviews on the listing card (Etsy 'christmas sweatshirt best sellers') (29800 etsy shop reviews)\nMomentum: steady — steady 29.8k reviews, unchanged since Sep 29\nPrice seen: $9.28 sale ($14.27 list)\nDeadline: Christmas · Dec 12 cutoff\nStore: Urban Canvas\nSource: https://www.etsy.com/market/christmas_sweatshirt_best_sellers\nOur product: https://www.etsy.com/listing/1785590536/santas-favorite-christmas-sweatshirt\n(Imported from Trend Radar)", "check": null, "match": ""}, {"id": "i47888cbc8a", "title": "\"Be The Light\" Christmas faith sweatshirt", "lane": "faith", "status": "idea", "score": 86, "launch": "", "notes": "Christmas sweatshirt built around the phrase 'Be The Light' (Matthew 5:14-16 theme) (per listing title).\nOur angle: 'Shine Where You Stand · Matt 5:16' with a glowing candle or string-light doodle, back-print verse option for church outreach teams.\nProof: 23.4k shop reviews on the listing card (Etsy 'christian christmas shirts') (23400 etsy shop reviews)\nMomentum: steady — steady 23.4k reviews, unchanged since Sep 29\nPrice seen: $6.99 sale ($17.48 list)\nDeadline: Christmas · Dec 12 cutoff\nStore: Urban Canvas\nSource: https://www.etsy.com/market/christian_christmas_shirts\nOur product: https://www.etsy.com/listing/1827086249/be-the-light-sweatshirt-christmas\n(Imported from Trend Radar)", "check": null, "match": ""}, {"id": "i1e60fb46be", "title": "Funny witch \"driving stick\" Halloween tee", "lane": "humor", "status": "idea", "score": 87, "launch": "", "notes": "Women's Halloween party tee with a witch-on-broom 'driving stick' pun (per listing title).\nOur angle: our own witch pun — 'My Other Ride Is a Broom' or 'Witch Please, I Parallel Park Brooms' — cartoon witch in a retro badge; fast DTF for the Oct 31 rush.\nProof: 22.2k shop reviews on the listing card (Etsy 'best selling halloween shirts') (22200 etsy shop reviews)\nMomentum: steady — steady 22.2k reviews, unchanged since Sep 29 (peak window ends Oct 31)\nPrice seen: $13.99\nDeadline: Halloween · Oct 31\nStore: Urban Canvas\nSource: https://www.etsy.com/market/best_selling_halloween_shirts\nOur product: https://www.etsy.com/listing/1511442895/funny-halloween-shirt-witch-driving\n(Imported from Trend Radar)", "check": null, "match": ""}, {"id": "ic1074c7871", "title": "Retro 90s vintage Santa crewneck", "lane": "seasonal", "status": "idea", "score": 80, "launch": "", "notes": "Vintage 90s-style Santa illustration on a crewneck, faded retro print look (per listing title).\nOur angle: original airbrush-style Santa on a boombox or skateboard with distressed 'Holiday Hits Vol. 26' type — art-style streetwear crewneck.\nProof: 14.9k shop reviews on the listing card (Etsy 'christmas sweatshirt' page) (14900 etsy shop reviews)\nPrice seen: $22.75 sale ($35.00 list)\nDeadline: Christmas · Dec 12 cutoff\nStore: Urban Canvas\nSource: https://www.etsy.com/market/christmas_sweatshirt\nOur product: https://www.etsy.com/listing/4408406004/retro-santa-sweatshirt-vintage-90s\n(Imported from Trend Radar)", "check": null, "match": ""}, {"id": "i3f139970d0", "title": "\"I'm Fine\" hidden-message tumbler", "lane": "drinkware", "status": "idea", "score": 84, "launch": "", "notes": "20/30/40 oz stainless tumbler with a sarcastic 'I'm Fine' phrase that hides a second message, black print; nurse, Halloween and leopard variants.\nOur angle: our own hidden-text lines for sublimation (e.g. 'Blessed' hiding 'Pray for my patience', teacher and mom versions) — great stocking stuffer and group gift.\nProof: 13.7K sold on one TikTok Shop product (4.8 stars, 1,176 reviews) (13700 tiktok sold)\nPrice seen: $19.18 sale ($27.07 list)\nDeadline: \nStore: Urban Canvas\nSource: https://shop.tiktok.com/us/k/funny-tumblers\nOur product: https://shop.tiktok.com/us/pdp/road-warrior-tumbler-leakproof-travel-mug-20-oz-bpa-free/1732075365248373317\n(Imported from Trend Radar)", "check": null, "match": ""}, {"id": "i22b6c6d6ed", "title": "Personalized name tote bag (bridesmaid / girls trip)", "lane": "personalized", "status": "idea", "score": 80, "launch": "", "notes": "Tote bag personalized with the recipient's name, sold as bridesmaid, bachelorette and girls-trip gifts (per listing title; photos not viewable).\nOur angle: DTF name tote with our own script-plus-initial layout; repackage for Q4 as teacher, church-staff and 'Grandma's Goodies' Christmas gift totes in bulk.\nProof: 12,992 total sales on one Etsy listing (EtsyHunt), 117 sales this week (12992 other)\nPrice seen: \nDeadline: \nStore: Say What You Want\nSource: https://etsyhunt.com/best-etsy-tote-bags\n(Imported from Trend Radar)", "check": null, "match": ""}]
RADAR;
function rs_radar_import() { $d = tt_read('research_ideas.json'); if (!empty($d['radar'])) return;
  tt_update('research_ideas.json', function ($d) { if (!empty($d['radar'])) return ['data' => $d, 'result' => false]; $l = $d['list'] ?? []; $have = []; foreach ($l as $x) $have[$x['id'] ?? ''] = 1; $t = time();
    foreach ((array)json_decode(RS_RADAR, true) as $i => $r) { if (isset($have[$r['id']])) continue; $r['created'] = $t - $i; $r['updated'] = $t - $i; $l[] = $r; }
    $d['list'] = array_slice(array_values($l), 0, 400); $d['radar'] = $t; return ['data' => $d, 'result' => true]; }); }
if ($_SERVER['REQUEST_METHOD'] === 'GET' && $a === 'ideas') rs_radar_import();
if ($_SERVER['REQUEST_METHOD'] === 'GET' && $a === 'ideas') tt_json(['ideas' => array_values(tt_read('research_ideas.json')['list'] ?? [])]);

if ($_SERVER['REQUEST_METHOD'] !== 'POST') tt_json(['error' => 'method'], 405);
$b = tt_body(); $a = (string)($b['a'] ?? $a);

if ($a === 'save') {
  $in = is_array($b['idea'] ?? null) ? $b['idea'] : [];
  $title = tt_clean($in['title'] ?? '', 90); if ($title === '') tt_json(['error' => 'Give the idea a name.'], 400);
  $id = preg_match('/^i[a-f0-9]{10}$/', (string)($in['id'] ?? '')) ? $in['id'] : 'i' . bin2hex(random_bytes(5));
  $st = in_array($in['status'] ?? '', ['idea', 'testing', 'designing', 'listed', 'winner', 'dropped'], true) ? $in['status'] : 'idea';
  $rec = ['id' => $id, 'title' => $title, 'lane' => tt_clean($in['lane'] ?? '', 40), 'status' => $st, 'score' => max(0, min(100, (int)($in['score'] ?? 0))),
    'launch' => preg_match('/^\d{4}-\d{2}-\d{2}$/', (string)($in['launch'] ?? '')) ? $in['launch'] : '', 'notes' => tt_clean($in['notes'] ?? '', 1500),
    'check' => is_array($in['check'] ?? null) ? $in['check'] : null, 'match' => tt_clean($in['match'] ?? '', 200), 'card' => (function ($c) { if (!is_array($c)) return null; $o = []; foreach (['d', 'c', 'm', 'f'] as $k) $o[$k] = max(0, min(5, (int)($c[$k] ?? 0))); return array_sum($o) ? $o : null; })($in['card'] ?? null), 'updated' => time()];
  if (strlen(json_encode($rec['check'])) > 20000) $rec['check'] = null;
  tt_update('research_ideas.json', function ($d) use ($rec) { $l = $d['list'] ?? []; $f = false;
    foreach ($l as $k => $x) if (($x['id'] ?? '') === $rec['id']) { $rec['created'] = $x['created'] ?? time(); $l[$k] = $rec; $f = true; }
    if (!$f) { $rec['created'] = time(); array_unshift($l, $rec); }
    $d['list'] = array_slice(array_values($l), 0, 400); return ['data' => $d, 'result' => true]; });
  tt_json(['ok' => true, 'id' => $id]);
}
if ($a === 'delete') {
  $id = (string)($b['id'] ?? '');
  tt_update('research_ideas.json', function ($d) use ($id) { $d['list'] = array_values(array_filter($d['list'] ?? [], function ($x) use ($id) { return ($x['id'] ?? '') !== $id; })); return ['data' => $d, 'result' => true]; });
  tt_json(['ok' => true]);
}
if ($a === 'check') {
  if (rs_key() === '') tt_json(['error' => 'Add your OpenAI API key in Print Studio › AI art › Settings first.'], 400);
  $idea = tt_clean($b['idea'] ?? '', 300); if ($idea === '') tt_json(['error' => 'Type an idea to check.'], 400);
  $ctx = tt_clean($b['context'] ?? '', 600);
  $sys = 'You are a print-on-demand and custom apparel product researcher for ' . RS_SHOP . ' ' . RS_RULES .
    ' Reply ONLY with JSON: {"score":0-100 overall opportunity for THIS shop,"verdict":"go"|"test small"|"skip","summary":"2 sentences","customer":"who buys it and why","occasion":"when/why they buy",' .
    '"demand":"low"|"medium"|"high","competition":"low"|"medium"|"high","season":"evergreen or the months it sells","launch_by":"YYYY-MM-DD to launch in time for the next peak (today is ' . gmdate('Y-m-d') . ')",' .
    '"products":[{"g":"tee|crew|hood|hat|mug|tum|tote","why":"short"}],"slogans":[10 short original shirt texts],"designs":[5 visual directions, one line each],' .
    '"angles":[5 ad/marketing hooks],"hashtags":[10 without #],"keywords":[10 SEO/search phrases buyers type],"bundle":"one bundle or upsell idea","group":"how to sell it to churches/schools/teams, or \"\"",' .
    '"ip_risk":"low"|"medium"|"high","ip_notes":"short","verify":[3 quick checks the owner should do on Etsy, Google Trends, TikTok or Facebook Ad Library to confirm demand]}';
  $r = rs_ai($sys, "Idea: $idea" . ($ctx !== '' ? "\nOwner's notes / what sells in his store: $ctx" : ''), 0.5);
  if (isset($r['error'])) tt_json(['error' => $r['error']], 502);
  tt_json(['check' => $r]);
}
if ($a === 'spark') {
  if (rs_key() === '') tt_json(['error' => 'Add your OpenAI API key in Print Studio › AI art › Settings first.'], 400);
  $lane = tt_clean($b['lane'] ?? '', 60); $season = tt_clean($b['season'] ?? '', 60); $ctx = tt_clean($b['context'] ?? '', 600);
  $sys = 'You generate new product ideas for ' . RS_SHOP . ' ' . RS_RULES . ' Reply ONLY with JSON: {"ideas":[12 items {"title":"short product idea","lane":"lane","products":"best items","hook":"why it sells, one line","sample":"one example shirt text","score":0-100,"launch_by":"YYYY-MM-DD"}]} (today is ' . gmdate('Y-m-d') . ').';
  $r = rs_ai($sys, 'Lane: ' . ($lane ?: 'any') . "\nSeason / occasion: " . ($season ?: 'the next 90 days') . ($ctx !== '' ? "\nWhat already sells: $ctx" : ''), 0.9);
  if (isset($r['error'])) tt_json(['error' => $r['error']], 502);
  tt_json(['ideas' => array_slice((array)($r['ideas'] ?? []), 0, 12)]);
}
if ($a === 'keys') {
  if (!tt_is_owner()) tt_json(['error' => 'Only the owner can change research keys.'], 403);   // 12/07/2026 audit fix
  $in = $b; if (!empty($b['dfs_b64'])) { $raw = trim(preg_replace('/^\s*(Authorization:\s*)?Basic\s+/i', '', (string)$b['dfs_b64'])); $raw = trim($raw, " \t\n\r\"'");
    $dec = base64_decode(preg_replace('/\s+/', '', $raw), true); if ($dec !== false && strpos($dec, ':') !== false && preg_match('/^[^:\s]+@[^:\s]+:\S+$/', $dec)) { [$lg, $pw] = explode(':', $dec, 2); }
    elseif (preg_match('/^[^:\s]+@[^:\s]+:\S+$/', $raw)) { [$lg, $pw] = explode(':', $raw, 2); }
    else { $lg = tt_clean($b['dfs_login'] ?? '', 120) ?: 'robert.graham1671@gmail.com'; $pw = preg_replace('/\s+/', '', $raw); }
    [$vc, $vj] = rs_http('GET', 'https://api.dataforseo.com/v3/appendix/user_data', ['Content-Type: application/json'], null, $lg . ':' . $pw, 30);
    if ($vc === 401 || (int)($vj['status_code'] ?? 0) === 40100) tt_json(['error' => 'DataForSEO said that login or password is wrong. Copy the API password again (the eye on API Access) and paste it here.'], 400);
    if ($vc !== 200) tt_json(['error' => 'Could not reach DataForSEO to check it (' . $vc . '). Try again in a minute.'], 400);
    $in['dfs_login'] = $lg; $in['dfs_pass'] = $pw; }
  tt_update('research_keys.json', function ($d) use ($in) {
    foreach (['dfs_login' => 120, 'dfs_pass' => 120, 'etsy_key' => 80, 'etsy_secret' => 80] as $f => $n) { if (!array_key_exists($f, $in)) continue; $v = trim((string)$in[$f]); if ($v === '') continue; if ($v === '-') unset($d[$f]); else $d[$f] = mb_substr($v, 0, $n); }
    return ['data' => $d, 'result' => true]; });
  @chmod(tt_path('research_keys.json'), 0600);
  $k = rs_keys(); tt_json(['ok' => true, 'dfs' => rs_has('dfs'), 'etsy' => rs_has('etsy'), 'dfs_user' => isset($k['dfs_login']) ? preg_replace('/(?<=.{2}).(?=.*@)/u', '•', $k['dfs_login']) : '']);
}
if ($a === 'watch') { $l = array_values(array_unique(array_filter(array_map(function ($x) { return mb_strtolower(tt_clean($x, 60)); }, (array)($b['list'] ?? []))))); $l = array_slice($l, 0, 25);
  tt_update('research_watch.json', function ($d) use ($l) { $d['list'] = $l; return ['data' => $d, 'result' => true]; }); tt_json(['ok' => true, 'list' => $l]); }
if ($a === 'trends') { $r = rs_dfs_trends((array)($b['keywords'] ?? []), in_array($b['range'] ?? '', ['past_7_days', 'past_30_days', 'past_90_days', 'past_12_months', 'past_5_years'], true) ? $b['range'] : 'past_12_months', 'google_trends_graph', in_array($b['type'] ?? '', ['web', 'froogle', 'youtube', 'images'], true) ? $b['type'] : 'web'); tt_json($r, empty($r['error']) ? 200 : 400); }
if ($a === 'rising') { $r = rs_dfs_trends([(string)($b['keyword'] ?? '')], in_array($b['range'] ?? '', ['past_7_days', 'past_30_days', 'past_90_days', 'past_12_months'], true) ? $b['range'] : 'past_90_days', 'google_trends_queries_list'); tt_json($r, empty($r['error']) ? 200 : 400); }
if ($a === 'etsy') { $r = rs_etsy_scan((string)($b['keyword'] ?? ''), (string)($b['sort'] ?? 'score')); tt_json($r, empty($r['error']) ? 200 : 400); }
if ($a === 'scan') { tt_json(rs_scan((string)($b['keyword'] ?? ''))); }
if ($a === 'pulse') { tt_json(rs_pulse_full(empty($b['full']) ? 10 : 30)); }
if ($a === 'feed_clear') { $s = (string)($b['source'] ?? ''); tt_update('research_feed.json', function ($d) use ($s) { unset($d[$s]); return ['data' => $d, 'result' => true]; }); tt_json(['ok' => true]); }
if ($a === 'inspire') {
  if (rs_key() === '') tt_json(['error' => 'Add your OpenAI API key in Print Studio › AI art › Settings first.'], 400);
  $kw = tt_clean($b['keyword'] ?? '', 80); $notes = tt_clean($b['notes'] ?? '', 400);
  $ex = []; $content = [];
  foreach (array_slice((array)($b['examples'] ?? []), 0, 6) as $e) { $t = tt_clean($e['title'] ?? '', 140); $img = (string)($e['img'] ?? ''); $ok = preg_match('~^https://i\.etsystatic\.com/~', $img) || preg_match('~^https://([a-z0-9-]+\.)*(fbcdn\.net|pinimg\.com)/~i', $img);
    $ex[] = $t; if ($ok) $content[] = ['type' => 'image_url', 'image_url' => ['url' => $img, 'detail' => 'low']]; }
  array_unshift($content, ['type' => 'text', 'text' => "Trend / keyword: $kw\nTrending examples (titles):\n- " . implode("\n- ", $ex) . ($notes !== '' ? "\nOwner notes: $notes" : '') . "\nThe images (if any) are the trending examples."]);
  $sys = 'You are the creative director for ' . RS_SHOP . ' You study what is trending and create ORIGINAL designs that ride the same demand without copying anyone. Rules: never reuse the exact wording, layout, illustration, character, logo or distinctive artwork of any example; no brands, trademarks, licensed characters, celebrities, sports teams or famous slogans; no imitation of a named living artist; generic themes, common phrases, colors and broad styles are fine. ' .
    'Reply ONLY with JSON: {"working":["6 short insights: what the trending examples have in common (format, product, layout, typography, palette, motifs, message, price)"],"gaps":["3 openings the trend leaves (audience, product, angle) that this shop can own"],' .
    '"avoid":["specific things NOT to copy from these examples"],"concepts":[6 items {"name":"2-4 words","text":"original shirt wording (or empty for art-only)","product":"tee|crew|hood|hat|mug|tum|tote","layout":"where and how the text/art sits","style":"typography + art style in words","palette":"2-4 colors that print well on the shirt color","why":"why it sells and how it differs from the examples","prompt":"60-110 word image prompt for a print-ready graphic on a transparent background, centered, bold clean shapes, no mockup, no shirt, no background scene' .
    '; include the exact wording in quotes only if the concept has text","risk":"low|medium (trademark/originality)"}]}';
  $r = rs_ai($sys, $content, 0.85);
  if (isset($r['error'])) tt_json(['error' => $r['error']], 502);
  tt_json(['inspire' => $r]);
}
if ($a === 'volume') { $r = rs_volume((array)($b['keywords'] ?? [])); tt_json($r, empty($r['error']) ? 200 : 400); }
function rs_kw_ai($seed) { $seed = mb_strtolower(tt_clean($seed, 80)); if ($seed === '') return ['error' => 'Type a keyword.'];
  if (rs_key() === '') return ['error' => 'Add your OpenAI API key in Print Studio › AI art › Settings (or connect DataForSEO in Research › Settings for real search numbers).'];
  if (($c = rs_cache_get('kwai:' . md5($seed), 3 * 86400)) !== null) return $c;
  $sys = 'You are an ecommerce keyword researcher for ' . RS_SHOP . ' ' . RS_RULES . ' Reply ONLY with JSON: {"rows":[60 objects {"kw":"keyword phrase a real shopper types (2-6 words, lowercase)","group":"one of: Buyer-intent, Long-tail, Gift, Occasion, Audience, Style, Product, Question","demand":"High|Medium|Low (your estimate of US search demand)","comp":"High|Medium|Low (your estimate of Etsy/Amazon competition)","where":"Etsy|Google|Pinterest|Amazon|TikTok (best place to use it)"}],"etsy_tags":[13 Etsy tags, each max 20 characters],"pinterest":[8 Pinterest search phrases],"hashtags":[15 hashtags without #],"negatives":[8 words to exclude from paid ads],"note":"one line on the smartest angle for this seed"} No trademarks or brand names.';
  $r = rs_ai($sys, 'Seed keyword: ' . $seed, 0.5); if (isset($r['error'])) return $r;
  $rk = ['High' => 3, 'Medium' => 2, 'Low' => 1]; $rows = [];
  foreach ((array)($r['rows'] ?? []) as $x) { $kw = mb_strtolower(tt_clean($x['kw'] ?? '', 80)); if ($kw === '') continue; $d = $rk[$x['demand'] ?? ''] ?? 2; $c = $rk[$x['comp'] ?? ''] ?? 2;
    $rows[$kw] = ['kw' => $kw, 'group' => tt_clean($x['group'] ?? '', 20), 'demand' => tt_clean($x['demand'] ?? 'Medium', 10), 'compLabel' => tt_clean($x['comp'] ?? 'Medium', 10), 'where' => tt_clean($x['where'] ?? '', 12), 'vol' => 0, 'months' => [], 'score' => (int)round(20 + 18 * $d - 12 * $c + 18)]; }
  $out = ['seed' => $seed, 'ai' => true, 'rows' => array_values($rows), 'etsy_tags' => array_slice(array_map(function ($t) { return mb_substr(tt_clean($t, 40), 0, 20); }, (array)($r['etsy_tags'] ?? [])), 0, 13),
    'pinterest' => array_slice(array_map(function ($t) { return tt_clean($t, 80); }, (array)($r['pinterest'] ?? [])), 0, 8), 'hashtags' => array_slice(array_map(function ($t) { return preg_replace('/[^\p{L}\p{N}_]/u', '', (string)$t); }, (array)($r['hashtags'] ?? [])), 0, 15),
    'negatives' => array_slice(array_map(function ($t) { return tt_clean($t, 40); }, (array)($r['negatives'] ?? [])), 0, 8), 'note' => tt_clean($r['note'] ?? '', 300)];
  rs_cache_put('kwai:' . md5($seed), $out); return $out; }
if ($a === 'kw_ai') { $r = rs_kw_ai((string)($b['keyword'] ?? '')); tt_json($r, empty($r['error']) ? 200 : 400); }
if ($a === 'keywords' && !rs_has('dfs')) { $r = rs_kw_ai((string)($b['keyword'] ?? '')); tt_json($r, empty($r['error']) ? 200 : 400); }
if ($a === 'keywords') { $r = rs_related((string)($b['keyword'] ?? '')); if (!empty($r['error'])) tt_json($r, 400);
  if (rs_has('etsy')) foreach ($r['rows'] as $i => &$x) { if ($i >= 25) break; $x['etsy'] = rs_etsy_count($x['kw']); } unset($x);
  foreach ($r['rows'] as &$x) { $x['score'] = $x['vol'] > 0 ? (int)round(min(100, 12 * log10(1 + $x['vol']) + (isset($x['etsy']) && $x['etsy'] !== null ? max(0, 45 - 9 * log10(1 + $x['etsy'])) : 15) + (($x['comp'] ?? 50) < 34 ? 10 : 0))) : 0; } unset($x);
  tt_json($r); }
if ($a === 'forecast') { $r = rs_forecast(mb_substr(trim((string)($b['keyword'] ?? '')), 0, 80)); tt_json($r, empty($r['error']) ? 200 : 400); }
if ($a === 'channels') { tt_json(rs_channels(mb_substr(trim((string)($b['keyword'] ?? '')), 0, 80))); }
if ($a === 'movers') { tt_json(['movers' => rs_movers(max(1, min(30, (int)($b['days'] ?? 7))))]); }
if ($a === 'shop_add') { if (!rs_has('etsy')) tt_json(['error' => 'Add your Etsy key in Settings first.'], 400);
  $n = preg_replace('~^.*etsy\.com/(shop/)?~i', '', trim((string)($b['shop'] ?? ''))); $n = preg_replace('~[^A-Za-z0-9]~', '', explode('?', $n)[0]); if ($n === '') tt_json(['error' => 'Type the shop name or paste its Etsy link.'], 400);
  [$c, $j] = rs_etsy('/shops?limit=5&shop_name=' . rawurlencode($n)); $s = null; foreach ((array)($j['results'] ?? []) as $x) if (strcasecmp($x['shop_name'] ?? '', $n) === 0) $s = $x; if (!$s) $s = $j['results'][0] ?? null;
  if (!$s) tt_json(['error' => 'No Etsy shop found with that name.'], 404); $r = rs_shop_row($s);
  tt_update('research_shops.json', function ($d) use ($r) { $l = $d['list'] ?? []; $l = array_values(array_filter($l, function ($x) use ($r) { return $x['id'] !== $r['id']; })); array_unshift($l, ['id' => $r['id'], 'name' => $r['name']]); $d['list'] = array_slice($l, 0, 40); return ['data' => $d, 'result' => true]; });
  rs_snap_save(function ($d) use ($r) { $h = $d['shops'][$r['id']]['h'] ?? []; $h[date('Y-m-d')] = [$r['sold'], $r['fav'], $r['active']]; $d['shops'][$r['id']] = ['h' => $h, 'last' => $r]; return $d; });
  tt_json(['ok' => true, 'shop' => $r]); }
if ($a === 'shop_del') { $id = (int)($b['id'] ?? 0); tt_update('research_shops.json', function ($d) use ($id) { $d['list'] = array_values(array_filter($d['list'] ?? [], function ($x) use ($id) { return $x['id'] !== $id; })); return ['data' => $d, 'result' => true]; }); tt_json(['ok' => true]); }
if ($a === 'shops') { $sn = tt_read('research_snap.json'); $out = [];
  foreach (rs_shops() as $s) { $x = $sn['shops'][$s['id']] ?? []; $h = $x['h'] ?? []; $ks = array_keys($h); $n = count($ks); $last = $x['last'] ?? ['id' => $s['id'], 'name' => $s['name']];
    $find = function ($days) use ($h, $ks, $n) { if ($n < 2) return null; $cut = date('Y-m-d', strtotime($ks[$n - 1] . " -$days days")); foreach ($ks as $k) if ($k >= $cut && $k !== $ks[$n - 1]) return $h[$ks[$n - 1]][0] - $h[$k][0]; return null; };
    $last['d1'] = $n >= 2 ? $h[$ks[$n - 1]][0] - $h[$ks[$n - 2]][0] : null; $last['d7'] = $find(7); $last['d30'] = $find(30); $last['tracked'] = $n; $out[] = $last; }
  tt_json(['shops' => $out]); }
if ($a === 'shop') { if (!rs_has('etsy')) tt_json(['error' => 'Add your Etsy key in Settings first.'], 400); tt_json(rs_shop_view((int)($b['id'] ?? 0))); }
if ($a === 'settings') { tt_update('research_settings.json', function ($d) use ($b) { if (isset($b['email_alerts'])) $d['email_alerts'] = (bool)$b['email_alerts']; return ['data' => $d, 'result' => true]; }); tt_json(['ok' => true, 'settings' => tt_read('research_settings.json')]); }
if ($a === 'saved') { tt_json(['saved' => array_values(tt_read('research_saved.json')['list'] ?? [])]); }
if ($a === 'save_item') { $it = is_array($b['item'] ?? null) ? $b['item'] : []; $j = json_encode($it); if (strlen($j) > 6000) tt_json(['error' => 'Too big.'], 400);
  $rec = ['id' => 's' . bin2hex(random_bytes(5)), 'type' => in_array($b['type'] ?? '', ['ad', 'listing', 'concept', 'keyword'], true) ? $b['type'] : 'ad', 'item' => $it, 'note' => tt_clean($b['note'] ?? '', 300), 'at' => time()];
  tt_update('research_saved.json', function ($d) use ($rec) { $l = $d['list'] ?? []; array_unshift($l, $rec); $d['list'] = array_slice($l, 0, 500); return ['data' => $d, 'result' => true]; }); tt_json(['ok' => true, 'id' => $rec['id']]); }
if ($a === 'unsave') { $id = (string)($b['id'] ?? ''); tt_update('research_saved.json', function ($d) use ($id) { $d['list'] = array_values(array_filter($d['list'] ?? [], function ($x) use ($id) { return $x['id'] !== $id; })); return ['data' => $d, 'result' => true]; }); tt_json(['ok' => true]); }
if ($a === 'picture') {
  if (rs_key() === '') tt_json(['error' => 'Add your OpenAI API key in Print Studio › AI art › Settings first.'], 400);
  $img = (string)($b['image'] ?? ''); if (!preg_match('~^data:image/(jpeg|png|webp);base64,~', $img) || strlen($img) > 2500000) tt_json(['error' => 'Use a JPG or PNG picture under 2 MB.'], 400);
  $sys = 'You identify apparel and gift products in a photo for a print shop doing market research. ' . RS_RULES . ' Reply ONLY with JSON: {"product":"what it is","design":"what the print shows, in words (no brand names)","style":"art/typography style","colors":"main colors","audience":"who buys it","occasion":"when they buy it","keywords":[6 search phrases a shopper would type on Etsy/Google, most specific first],"ip_flags":"any brand, logo, character or trademark visible, or \"none\""}';
  $r = rs_ai($sys, [['type' => 'text', 'text' => 'Identify this product for market research.'], ['type' => 'image_url', 'image_url' => ['url' => $img, 'detail' => 'low']]], 0.2);
  if (isset($r['error'])) tt_json(['error' => $r['error']], 502); tt_json(['picture' => $r]); }
if ($a === 'reviews') {
  if (!rs_has('etsy')) tt_json(['error' => 'Add your Etsy key in Settings first.'], 400); if (rs_key() === '') tt_json(['error' => 'Add your OpenAI API key in AI art › Settings first.'], 400);
  $txt = []; foreach (array_slice((array)($b['ids'] ?? []), 0, 8) as $id) { [$c, $j] = rs_etsy('/listings/' . (int)$id . '/reviews?limit=50'); foreach ((array)($j['results'] ?? []) as $rv) { $t = trim((string)($rv['review'] ?? '')); if ($t !== '') $txt[] = '(' . (int)($rv['rating'] ?? 0) . '★) ' . mb_substr($t, 0, 300); } }
  if (!$txt) tt_json(['error' => 'Those listings have no written reviews yet.'], 404);
  $sys = 'You analyze customer reviews of competing apparel/gift products for a print shop. Reply ONLY with JSON: {"count":number of reviews read,"love":[6 things buyers love],"complaints":[6 complaints or problems],"wishes":[5 things buyers wish were different/available],"words":[12 exact words and phrases buyers use (great for ads and listings)],"ideas":[5 ways this shop can make a better product]}';
  $r = rs_ai($sys, "Reviews:\n" . implode("\n", array_slice($txt, 0, 250)), 0.3); if (isset($r['error'])) tt_json(['error' => $r['error']], 502); $r['count'] = count($txt); tt_json(['reviews' => $r]); }
if ($a === 'listing') {
  if (rs_key() === '') tt_json(['error' => 'Add your OpenAI API key in AI art › Settings first.'], 400);
  $kw = tt_clean($b['keyword'] ?? '', 80); $prod = tt_clean($b['product'] ?? 'crewneck', 30); $txt = tt_clean($b['text'] ?? '', 200); $notes = tt_clean($b['notes'] ?? '', 400); $tags = tt_clean(implode(', ', (array)($b['tags'] ?? [])), 600);
  $sys = 'You write high-converting, search-optimized product listings for ' . RS_SHOP . ' ' . RS_RULES . ' Use the market tags and keywords where they fit naturally. Reply ONLY with JSON: {"title":"Etsy title, max 140 characters, main keyword first, readable (no keyword stuffing)","store_title":"short title for the shop website, max 70 characters","tags":[13 Etsy tags, each max 20 characters, no repeats],"description":"warm, persuasive description, 120-200 words, with a short bullet list of details (material, print method DTF, sizing, care) and a gift line","alt":"image alt text","price":"suggested price in dollars with one-line reason","hooks":[3 short ad/social captions],"seo":{"meta_title":"Google meta title, 50-60 characters, keyword first, ends with | Urban Canvas or | Say What You Want","meta_desc":"Google meta description, 140-155 characters, benefit + call to action","slug":"url-slug-with-hyphens, 3-6 words","h1":"on-page H1 heading, max 70 characters","gshop_title":"Google Shopping product title, max 150 characters: product type + key attribute + audience + material/color","pin_title":"Pinterest pin title, max 100 characters","pin_desc":"Pinterest description, 200-400 characters with natural keywords","faq":[3 objects {"q":"question shoppers ask","a":"short answer"}],"keywords":[8 secondary keywords to use on the page]}}';
  $r = rs_ai($sys, "Main keyword: $kw\nProduct: $prod\nDesign text/art: $txt\nMarket tags and keywords: $tags\nNotes: $notes", 0.6); if (isset($r['error'])) tt_json(['error' => $r['error']], 502); tt_json(['listing' => $r]); }
if ($a === 'adset') {
  if (rs_key() === '') tt_json(['error' => 'Add your OpenAI API key in Print Studio › AI art › Settings first.'], 400);
  $kw = tt_clean($b['keyword'] ?? '', 80); if ($kw === '') tt_json(['error' => 'What are we advertising? Type the product or keyword.'], 400);
  $prod = tt_clean($b['product'] ?? '', 30); $txt = tt_clean($b['text'] ?? '', 200); $offer = tt_clean($b['offer'] ?? '', 160); $aud = tt_clean($b['audience'] ?? '', 240); $goal = tt_clean($b['goal'] ?? 'sales', 20);
  $store = ['tt' => 'Urban Canvas Co. (faith, culture, motivation, careers; premium)', 'swyw' => 'Say What You Want (personalized, funny, family, custom text)', 'ggfg' => 'Grahams Global Fundraising Group (churches, schools, teams, nonprofits; no upfront cost, zero risk, we only succeed when you do)'][$b['store'] ?? 'tt'] ?? 'Urban Canvas Co.';
  $budget = max(5, min(500, (int)($b['budget'] ?? 20)));
  $sys = 'You are a senior direct-response ad strategist for ' . RS_SHOP . ' ' . RS_RULES . ' Follow Meta, TikTok, Pinterest and Google ad policies: no personal-attribute call-outs ("Are you a Christian?" is NOT allowed; "For believers who..." is fine), no fake urgency, no before/after claims, no prices you were not given. Write warm, punchy, scroll-stopping copy. Reply ONLY with JSON: {"angles":[3 objects {"name":"angle name","why":"why it sells","hook":"first line"}],'
   . '"facebook":[3 objects {"angle":"angle name","primary":"primary text 90-220 characters with 1-2 emojis","headline":"max 40 characters","description":"max 30 characters","cta":"Shop Now|Learn More|Order Now|Sign Up"}],'
   . '"reels":{"hook":"first 2 seconds on-screen text","scenes":[5 short shot directions with on-screen text],"voiceover":"15-20 second script","caption":"caption"},'
   . '"tiktok":{"hook":"spoken hook","beats":[5 beats],"caption":"max 150 characters","hashtags":[8 hashtags without #]},'
   . '"pinterest":[2 objects {"title":"max 100 characters","description":"max 500 characters, keyword rich"}],'
   . '"google":{"headlines":[15 headlines, each max 30 characters],"descriptions":[4 descriptions, each max 90 characters],"keywords":[12 search keywords],"negatives":[8 negative keywords]},'
   . '"email":{"subjects":[3 subject lines max 50 characters],"preview":"max 90 characters","body":"short email 80-120 words with one call to action"},'
   . '"sms":[2 texts, each max 160 characters including \"Reply STOP to opt out\"],'
   . '"audience":{"interests":[8 Meta interest targets],"age":"age range","geo":"where to target first and why","lookalike":"lookalike / retargeting plan","exclude":"who to exclude"},'
   . '"creative":[4 objects {"format":"image|carousel|video|UGC","idea":"what the ad shows (use our real product photos/mockups)"}],'
   . '"plan":{"test":"how to split the daily budget for a 7-day test","kill":"when to turn an ad off","scale":"when and how to scale a winner","kpis":"target CTR, CPC and cost per purchase for a ~$35-75 apparel item"}}';
  $user = "Product / keyword: $kw\nProduct type: $prod\nDesign words / art: $txt\nBrand: $store\nOffer: " . ($offer ?: 'none given; do not invent a discount') . "\nAudience notes: $aud\nGoal: $goal\nDaily budget: \$$budget";
  $r = rs_ai($sys, $user, 0.75); if (isset($r['error'])) tt_json(['error' => $r['error']], 502); tt_json(['adset' => $r]); }
/* ===== v6: Sale Samurai-style tag analyzer · eRank-style listing audit · weekly routine ===== */
function rs_tags_check($tags) { $tags = array_values(array_slice(array_unique(array_filter(array_map(function ($t) { return mb_strtolower(mb_substr(trim((string)$t), 0, 40)); }, (array)$tags))), 0, 30)); if (!$tags) return ['error' => 'No tags.'];
  $vol = []; if (rs_has('dfs')) { $v = rs_volume($tags); foreach ((array)($v['rows'] ?? []) as $r) $vol[$r['kw']] = $r; }
  $out = []; foreach ($tags as $t) { $n = rs_has('etsy') ? rs_etsy_count($t) : null; $g = $vol[$t] ?? null; $sv = $g ? $g['vol'] : null;
    $score = null; if ($n !== null || $sv !== null) { $score = (int)round(max(0, min(100, ($sv !== null ? 10 * log10(1 + $sv) : 18) + ($n !== null ? max(0, 55 - 10 * log10(1 + $n)) : 20) + (mb_strlen($t) >= 12 ? 8 : 0)))); }
    $out[] = ['tag' => $t, 'len' => mb_strlen($t), 'etsy' => $n, 'vol' => $sv, 'months' => $g['months'] ?? [], 'score' => $score]; }
  return ['rows' => $out, 'etsy' => rs_has('etsy'), 'dfs' => rs_has('dfs')]; }
function rs_audit($url, $kw) {
  if (!rs_has('etsy')) return ['error' => 'Add your free Etsy API key in Research › Settings to audit Etsy listings.'];
  if (!preg_match('~(?:listing/|^)(\d{6,12})~', trim((string)$url), $m)) return ['error' => 'Paste an Etsy listing link (etsy.com/listing/1234567890/...).'];
  [$code, $l] = rs_etsy('/listings/' . $m[1]); if ($code !== 200) return ['error' => 'Etsy could not find that listing (HTTP ' . $code . ').'];
  $title = html_entity_decode((string)($l['title'] ?? ''), ENT_QUOTES); $tags = array_values((array)($l['tags'] ?? [])); $pr = $l['price'] ?? []; $price = !empty($pr['divisor']) ? round($pr['amount'] / $pr['divisor'], 2) : 0;
  $desc = (string)($l['description'] ?? ''); $kw = mb_strtolower(trim((string)$kw)); if ($kw === '') { $kw = mb_strtolower(implode(' ', array_slice(preg_split('/[\s,|]+/u', $title), 0, 3))); }
  $mk = rs_etsy_scan($kw, 'score'); $mtags = []; foreach ((array)($mk['tags'] ?? []) as $t) $mtags[$t[0]] = $t[1];
  $created = (int)($l['original_creation_timestamp'] ?? $l['creation_timestamp'] ?? time()); $age = max(1, (int)floor((time() - $created) / 86400)); $fav = (int)($l['num_favorers'] ?? 0);
  $checks = []; $add = function ($ok, $w, $txt) use (&$checks) { $checks[] = ['ok' => (bool)$ok, 'w' => $w, 'txt' => $txt]; };
  $tl = mb_strlen($title); $add($tl >= 70 && $tl <= 140, 15, 'Title length ' . $tl . '/140 (aim for 70–140)');
  $add($kw !== '' && mb_stripos(mb_substr($title, 0, 45), explode(' ', $kw)[0]) !== false, 15, 'Main keyword in the first 45 characters of the title');
  $add(count($tags) === 13, 15, count($tags) . '/13 tags used');
  $multi = count(array_filter($tags, function ($t) { return mb_strpos(trim($t), ' ') !== false; })); $add($multi >= 10, 10, $multi . ' of ' . count($tags) . ' tags are multi-word phrases (aim for 10+)');
  $shared = array_values(array_filter($tags, function ($t) use ($mtags) { return isset($mtags[mb_strtolower($t)]); })); $add(count($shared) >= 4, 15, count($shared) . ' tags match what the top sellers for “' . $kw . '” use');
  $add(mb_strlen($desc) >= 300, 10, 'Description ' . mb_strlen($desc) . ' characters (aim for 300+)');
  $med = (float)($mk['price']['median'] ?? 0); $add(!$med || ($price >= $med * 0.7 && $price <= $med * 1.8), 10, 'Price ' . ($price ? '$' . number_format($price, 2) : '—') . ($med ? ' vs market median $' . number_format($med, 2) : ''));
  $add(!empty($l['materials']) || mb_stripos($desc, 'cotton') !== false, 5, 'Materials listed');
  $tot = 0; $got = 0; foreach ($checks as $c) { $tot += $c['w']; if ($c['ok']) $got += $c['w']; }
  $missing = array_slice(array_values(array_filter(array_keys($mtags), function ($t) use ($tags) { return !in_array($t, array_map('mb_strtolower', $tags), true) && mb_strlen($t) <= 20; })), 0, 13);
  return ['listing' => ['id' => (int)$m[1], 'title' => $title, 'tags' => $tags, 'price' => $price, 'fav' => $fav, 'age' => $age, 'favMo' => round($fav / max($age, 14) * 30, 1), 'url' => (string)($l['url'] ?? '')],
    'keyword' => $kw, 'grade' => (int)round($got / max(1, $tot) * 100), 'checks' => $checks, 'missing' => $missing, 'market' => ['total' => $mk['total'] ?? null, 'median' => $med]]; }
function rs_week() { return date('o-\WW'); }
if ($a === 'tags') { $r = rs_tags_check((array)($b['tags'] ?? [])); tt_json($r, empty($r['error']) ? 200 : 400); }
if ($a === 'audit') { $r = rs_audit((string)($b['url'] ?? ''), (string)($b['keyword'] ?? '')); tt_json($r, empty($r['error']) ? 200 : 400); }
if ($a === 'routine_get') { $d = tt_read('research_routine.json'); $w = rs_week(); tt_json(['week' => $w, 'now' => $d[$w] ?? ['done' => [], 'notes' => ''], 'history' => array_slice(array_reverse(array_map(function ($k, $v) { return ['week' => $k, 'done' => count($v['done'] ?? [])]; }, array_keys($d), $d)), 0, 12)]); }
if ($a === 'routine_save') { $w = rs_week(); $done = array_values(array_intersect(['everbee', 'erank', 'trends', 'score', 'angle'], (array)($b['done'] ?? []))); $notes = tt_clean($b['notes'] ?? '', 2000);
  tt_update('research_routine.json', function ($d) use ($w, $done, $notes) { $d[$w] = ['done' => $done, 'notes' => $notes, 'at' => time()]; if (count($d) > 60) $d = array_slice($d, -52, null, true); return ['data' => $d, 'result' => true]; }); tt_json(['ok' => true, 'week' => $w]); }
/* ===== v7: Launch Kit · Google rank tracker ===== */
const RS_SITE = 'threadedtruthsapparelco.com';
function rs_rank_one($kw) { $kw = mb_strtolower(mb_substr(trim(preg_replace('/\s+/u', ' ', (string)$kw)), 0, 80)); if ($kw === '') return ['error' => 'No keyword.'];
  $r = rs_dfs_post('serp/google/organic/live/regular', [['keyword' => $kw, 'location_code' => 2840, 'language_code' => 'en', 'device' => 'desktop', 'depth' => 100]], 'rk:' . md5($kw . date('Y-m-d')), 20 * 3600);
  if (isset($r['error'])) return $r; $items = (array)($r['result'][0]['items'] ?? []); $pos = null; $url = ''; $top = [];
  foreach ($items as $it) { if (($it['type'] ?? '') !== 'organic') continue; $d = (string)($it['domain'] ?? ''); if (count($top) < 5) $top[] = ['pos' => (int)($it['rank_group'] ?? 0), 'domain' => $d, 'title' => mb_substr((string)($it['title'] ?? ''), 0, 90)];
    if ($pos === null && stripos($d, RS_SITE) !== false) { $pos = (int)($it['rank_group'] ?? 0); $url = (string)($it['url'] ?? ''); } }
  return ['kw' => $kw, 'pos' => $pos, 'url' => $url, 'top' => $top, 'at' => time()]; }
function rs_rank_run($only = null) { $d = tt_read('research_ranks.json'); $list = (array)($d['list'] ?? []); $out = [];
  foreach ($list as $i => $x) { if ($only !== null && $x['kw'] !== $only) continue; $r = rs_rank_one($x['kw']); if (isset($r['error'])) return $r;
    $h = (array)($x['h'] ?? []); $h[date('Y-m-d')] = $r['pos']; ksort($h); $list[$i]['h'] = array_slice($h, -26, null, true); $list[$i]['pos'] = $r['pos']; $list[$i]['url'] = $r['url']; $list[$i]['top'] = $r['top']; $list[$i]['at'] = $r['at']; $out[] = $list[$i]; }
  tt_update('research_ranks.json', function ($dd) use ($list) { $dd['list'] = $list; return ['data' => $dd, 'result' => true]; }); return ['list' => $list]; }
if ($a === 'ranks') tt_json(['list' => array_values((array)(tt_read('research_ranks.json')['list'] ?? [])), 'dfs' => rs_has('dfs')]);
if ($a === 'rank_add') { $kw = mb_strtolower(mb_substr(trim(preg_replace('/\s+/u', ' ', (string)($b['keyword'] ?? ''))), 0, 80)); if ($kw === '') tt_json(['error' => 'Type a keyword.'], 400);
  tt_update('research_ranks.json', function ($d) use ($kw) { $l = (array)($d['list'] ?? []); foreach ($l as $x) if ($x['kw'] === $kw) return ['data' => $d, 'result' => false]; if (count($l) >= 30) return ['data' => $d, 'result' => false]; $l[] = ['kw' => $kw, 'h' => [], 'pos' => null, 'added' => time()]; $d['list'] = $l; return ['data' => $d, 'result' => true]; });
  $r = rs_has('dfs') ? rs_rank_run($kw) : ['list' => tt_read('research_ranks.json')['list'] ?? []]; tt_json($r, empty($r['error']) ? 200 : 400); }
if ($a === 'rank_del') { $kw = (string)($b['keyword'] ?? ''); tt_update('research_ranks.json', function ($d) use ($kw) { $d['list'] = array_values(array_filter((array)($d['list'] ?? []), function ($x) use ($kw) { return $x['kw'] !== $kw; })); return ['data' => $d, 'result' => true]; }); tt_json(['ok' => true]); }
if ($a === 'rank_check') { $r = rs_rank_run(); tt_json($r, empty($r['error']) ? 200 : 400); }
if ($a === 'launchkit') {
  if (rs_key() === '') tt_json(['error' => 'Add your OpenAI API key in Print Studio › AI art › Settings first.'], 400);
  $kw = tt_clean($b['keyword'] ?? '', 80); if ($kw === '') tt_json(['error' => 'Which idea are we launching?'], 400);
  $prod = tt_clean($b['product'] ?? 'crewneck', 30); $notes = tt_clean($b['notes'] ?? '', 600); $event = tt_clean($b['event'] ?? '', 80); $date = preg_match('/^\d{4}-\d{2}-\d{2}$/', (string)($b['date'] ?? '')) ? $b['date'] : '';
  $sys = 'You are the creative director for ' . RS_SHOP . ' ' . RS_RULES . ' Brand language you may use: Built By Faith, Excellence Is A Habit, Proven Excellent, Walk Like Royalty, Kings Don\'t Quit, Discipline Wins, Progress Over Perfection. Reply ONLY with JSON: {"designs":[3 ORIGINAL design concepts, each {"name":"short name","text":"exact words printed (front)","back":"back print words or empty","layout":"layout in one line (placement, type style, icon)","colors":"ink colors + best garment colors","style":"distressed|clean|retro|script|bold block","why":"why it sells"}],'
   . '"bundle":{"name":"bundle name","items":"what is in it (from our products)","why":"one line"},'
   . '"group":"one line on how to sell it to churches/teams/schools as a group order",'
   . '"flyer":{"headline":"max 6 words","sub":"one line","cta":"short call to action"},'
   . '"posts":[3 social captions, each under 220 characters with 1-2 emojis and 3 hashtags],'
   . '"risks":"trademark or wording risks to check, or none"}';
  $r = rs_ai($sys, "Idea / keyword: $kw\nProduct: $prod\nEvent: $event $date\nNotes: $notes", 0.8); if (isset($r['error'])) tt_json(['error' => $r['error']], 502); tt_json(['kit' => $r]); }
/* ===== v9: Competitor Intel (SEMrush / Ahrefs / Similarweb / SpyFu / SE Ranking / Moz features via DataForSEO) ===== */
function rs_dom($d) { $d = mb_strtolower(trim((string)$d)); $d = preg_replace('~^https?://~', '', $d); $d = preg_replace('~^www\.~', '', $d); $d = preg_replace('~[/?#].*$~', '', $d); return preg_match('/^[a-z0-9.-]+\.[a-z]{2,}$/', $d) ? $d : ''; }
function rs_lab($ep, $task, $ttl = 604800) { $task += ['location_code' => 2840, 'language_code' => 'en']; return rs_dfs_post('dataforseo_labs/google/' . $ep . '/live', [$task], 'lab:' . $ep . ':' . md5(json_encode($task)), $ttl); }
function rs_kwrow($it) { $kd = $it['keyword_data'] ?? []; $ki = $kd['keyword_info'] ?? []; $se = $it['ranked_serp_element']['serp_item'] ?? [];
  return ['kw' => (string)($kd['keyword'] ?? ''), 'vol' => (int)($ki['search_volume'] ?? 0), 'cpc' => round((float)($ki['cpc'] ?? 0), 2), 'kd' => isset($kd['keyword_properties']['keyword_difficulty']) ? (int)$kd['keyword_properties']['keyword_difficulty'] : null,
    'pos' => (int)($se['rank_group'] ?? 0), 'url' => (string)($se['url'] ?? ''), 'etv' => round((float)($se['etv'] ?? 0), 1), 'type' => (string)($se['type'] ?? ''), 'intent' => (string)($kd['search_intent_info']['main_intent'] ?? '')]; }
function rs_overview($dom) { $r = rs_lab('domain_rank_overview', ['target' => $dom]); if (isset($r['error'])) return $r; $m = $r['result'][0]['items'][0]['metrics'] ?? [];
  $o = $m['organic'] ?? []; $p = $m['paid'] ?? [];
  return ['organic' => ['kw' => (int)($o['count'] ?? 0), 'traffic' => (int)round($o['etv'] ?? 0), 'value' => (int)round($o['estimated_paid_traffic_cost'] ?? 0), 'top3' => (int)(($o['pos_1'] ?? 0) + ($o['pos_2_3'] ?? 0)), 'top10' => (int)(($o['pos_1'] ?? 0) + ($o['pos_2_3'] ?? 0) + ($o['pos_4_10'] ?? 0)), 'new' => (int)($o['is_new'] ?? 0), 'up' => (int)($o['is_up'] ?? 0), 'down' => (int)($o['is_down'] ?? 0), 'lost' => (int)($o['is_lost'] ?? 0)],
    'paid' => ['kw' => (int)($p['count'] ?? 0), 'traffic' => (int)round($p['etv'] ?? 0), 'value' => (int)round($p['estimated_paid_traffic_cost'] ?? 0)]]; }
function rs_ranked($dom, $type = 'organic', $limit = 100) { $r = rs_lab('ranked_keywords', ['target' => $dom, 'limit' => $limit, 'item_types' => [$type], 'order_by' => ['ranked_serp_element.serp_item.etv,desc']]); if (isset($r['error'])) return $r;
  $res = $r['result'][0] ?? []; return ['total' => (int)($res['total_count'] ?? 0), 'rows' => array_values(array_filter(array_map('rs_kwrow', (array)($res['items'] ?? [])), function ($x) { return $x['kw'] !== ''; }))]; }
function rs_comps($dom) { $r = rs_lab('competitors_domain', ['target' => $dom, 'limit' => 25, 'exclude_top_domains' => true]); if (isset($r['error'])) return $r; $out = [];
  foreach ((array)($r['result'][0]['items'] ?? []) as $it) { $d = (string)($it['domain'] ?? ''); if ($d === '' || $d === $dom) continue; $fo = $it['full_domain_metrics']['organic'] ?? $it['metrics']['organic'] ?? [];
    $out[] = ['domain' => $d, 'common' => (int)($it['intersections'] ?? 0), 'avgpos' => round((float)($it['avg_position'] ?? 0), 1), 'kw' => (int)($fo['count'] ?? 0), 'traffic' => (int)round($fo['etv'] ?? 0)]; } return ['rows' => $out]; }
function rs_pages($dom) { $r = rs_lab('relevant_pages', ['target' => $dom, 'limit' => 30, 'order_by' => ['metrics.organic.etv,desc']]); if (isset($r['error'])) return $r; $out = [];
  foreach ((array)($r['result'][0]['items'] ?? []) as $it) { $o = $it['metrics']['organic'] ?? []; $out[] = ['url' => (string)($it['page_address'] ?? ''), 'kw' => (int)($o['count'] ?? 0), 'traffic' => (int)round($o['etv'] ?? 0), 'top3' => (int)(($o['pos_1'] ?? 0) + ($o['pos_2_3'] ?? 0))]; } return ['rows' => $out]; }
function rs_backlinks($dom) { $r = rs_dfs_post('backlinks/summary/live', [['target' => $dom, 'include_subdomains' => true]], 'bl:' . $dom, 7 * 86400);
  if (isset($r['error'])) return ['error' => $r['error'], 'needs_plan' => (bool)preg_match('/access|subscri|denied|payment|plan|40204|not available/i', $r['error'])]; $x = $r['result'][0] ?? [];
  return ['backlinks' => (int)($x['backlinks'] ?? 0), 'domains' => (int)($x['referring_domains'] ?? 0), 'rank' => (int)($x['rank'] ?? 0), 'spam' => isset($x['backlinks_spam_score']) ? (int)$x['backlinks_spam_score'] : null, 'broken' => (int)($x['broken_backlinks'] ?? 0)]; }
function rs_gap($comp, $ours) { $a = rs_ranked($comp, 'organic', 300); if (isset($a['error'])) return $a; $b = rs_ranked($ours, 'organic', 300); $have = [];
  foreach ((array)($b['rows'] ?? []) as $x) $have[$x['kw']] = $x['pos']; $missing = []; $weaker = []; $shared = [];
  foreach ($a['rows'] as $x) { if (!isset($have[$x['kw']])) { if ($x['pos'] <= 20) $missing[] = $x; } elseif ($have[$x['kw']] > $x['pos']) { $x['ours'] = $have[$x['kw']]; $weaker[] = $x; } else { $x['ours'] = $have[$x['kw']]; $shared[] = $x; } }
  return ['missing' => array_slice($missing, 0, 100), 'weaker' => array_slice($weaker, 0, 50), 'stronger' => array_slice($shared, 0, 50), 'oursTotal' => (int)($b['total'] ?? 0), 'theirTotal' => $a['total']]; }
function rs_audit_page($url) { if (!preg_match('~^https?://~', $url)) $url = 'https://' . $url;
  $r = rs_dfs_post('on_page/instant_pages', [['url' => $url, 'enable_javascript' => false, 'load_resources' => false]], 'op:' . md5($url . date('Y-m-d')), 86400); if (isset($r['error'])) return $r;
  $it = $r['result'][0]['items'][0] ?? null; if (!$it) return ['error' => 'DataForSEO could not open that page.']; $m = $it['meta'] ?? []; $c = $it['checks'] ?? [];
  $bad = []; $map = ['no_title' => 'No page title', 'no_description' => 'No meta description', 'no_h1_tag' => 'No H1 heading', 'title_too_long' => 'Title too long', 'title_too_short' => 'Title too short', 'no_image_alt' => 'Images missing alt text', 'low_content_rate' => 'Very little text on the page', 'high_loading_time' => 'Page loads slowly', 'is_http' => 'Not on https', 'no_favicon' => 'No favicon', 'duplicate_title_tag' => 'Two title tags', 'has_render_blocking_resources' => 'Render-blocking scripts/styles', 'large_page_size' => 'Page is very large', 'is_redirect' => 'Page redirects', 'canonical' => null, 'seo_friendly_url' => null, 'no_doctype' => 'No doctype', 'low_readability_rate' => 'Hard-to-read text', 'irrelevant_description' => 'Description does not match the page', 'irrelevant_title' => 'Title does not match the page'];
  foreach ($map as $k => $label) if ($label && !empty($c[$k])) $bad[] = $label; if (isset($c['seo_friendly_url']) && !$c['seo_friendly_url']) $bad[] = 'URL is not SEO-friendly';
  return ['url' => $url, 'score' => isset($it['onpage_score']) ? (int)round($it['onpage_score']) : null, 'title' => (string)($m['title'] ?? ''), 'desc' => (string)($m['description'] ?? ''), 'h1' => (array)($m['htags']['h1'] ?? []), 'h2' => array_slice((array)($m['htags']['h2'] ?? []), 0, 8),
    'words' => (int)($m['content']['plain_text_word_count'] ?? 0), 'images' => (int)($m['images_count'] ?? 0), 'links_in' => (int)($m['internal_links_count'] ?? 0), 'links_out' => (int)($m['external_links_count'] ?? 0), 'load_ms' => (int)($it['page_timing']['duration_time'] ?? 0), 'size_kb' => (int)round(($it['size'] ?? 0) / 1024), 'issues' => $bad]; }
function rs_tech($dom) { $r = rs_dfs_post('domain_analytics/technologies/domain_technologies/live', [['target' => $dom]], 'tech:' . $dom, 30 * 86400); if (isset($r['error'])) return $r; $x = $r['result'][0] ?? []; $out = [];
  foreach ((array)($x['technologies'] ?? []) as $grp => $cats) foreach ((array)$cats as $cat => $list) foreach ((array)$list as $t) $out[] = ['group' => (string)$grp, 'cat' => (string)$cat, 'name' => (string)$t];
  return ['rows' => array_slice($out, 0, 60)]; }
function rs_watch_comps() { return array_values((array)(tt_read('research_comps.json')['list'] ?? [])); }
function rs_comp_snapshot() { $l = rs_watch_comps(); if (!$l) return; $d = date('Y-m-d'); foreach ($l as $i => $c) { $o = rs_overview($c['domain']); if (isset($o['error'])) return; $l[$i]['h'][$d] = [$o['organic']['kw'], $o['organic']['traffic'], $o['paid']['kw']]; $l[$i]['h'] = array_slice($l[$i]['h'], -26, null, true); $l[$i]['last'] = $o; }
  tt_update('research_comps.json', function ($x) use ($l) { $x['list'] = $l; return ['data' => $x, 'result' => true]; }); }
if (in_array($a, ['intel', 'intel_kw', 'intel_paid', 'intel_comps', 'intel_pages', 'intel_links', 'intel_gap', 'intel_audit', 'intel_tech', 'intel_plan'], true) && !rs_has('dfs')) tt_json(['error' => 'Connect DataForSEO in Research › Settings first.'], 400);
if ($a === 'intel') { $dom = rs_dom($b['domain'] ?? ''); if ($dom === '') tt_json(['error' => 'Type a website, like competitor.com'], 400); $o = rs_overview($dom); tt_json(isset($o['error']) ? $o : ['domain' => $dom, 'overview' => $o], isset($o['error']) ? 400 : 200); }
if ($a === 'intel_kw') { $dom = rs_dom($b['domain'] ?? ''); $r = rs_ranked($dom, 'organic', 150); tt_json($r, isset($r['error']) ? 400 : 200); }
if ($a === 'intel_paid') { $dom = rs_dom($b['domain'] ?? ''); $r = rs_ranked($dom, 'paid', 100); tt_json($r, isset($r['error']) ? 400 : 200); }
if ($a === 'intel_comps') { $dom = rs_dom($b['domain'] ?? ''); $r = rs_comps($dom); tt_json($r, isset($r['error']) ? 400 : 200); }
if ($a === 'intel_pages') { $dom = rs_dom($b['domain'] ?? ''); $r = rs_pages($dom); tt_json($r, isset($r['error']) ? 400 : 200); }
if ($a === 'intel_links') { $dom = rs_dom($b['domain'] ?? ''); tt_json(rs_backlinks($dom)); }
if ($a === 'intel_tech') { $dom = rs_dom($b['domain'] ?? ''); $r = rs_tech($dom); tt_json($r, isset($r['error']) ? 400 : 200); }
if ($a === 'intel_gap') { $dom = rs_dom($b['domain'] ?? ''); $ours = rs_dom($b['ours'] ?? RS_SITE) ?: RS_SITE; $r = rs_gap($dom, $ours); tt_json($r, isset($r['error']) ? 400 : 200); }
if ($a === 'intel_audit') { $u = trim((string)($b['url'] ?? '')); if ($u === '') tt_json(['error' => 'Paste a page address.'], 400); $r = rs_audit_page(mb_substr($u, 0, 300)); tt_json($r, isset($r['error']) ? 400 : 200); }
if ($a === 'intel_plan') { if (rs_key() === '') tt_json(['error' => 'Add your OpenAI key first.'], 400); $data = json_encode($b['data'] ?? [], JSON_UNESCAPED_SLASHES); if (strlen($data) > 24000) $data = substr($data, 0, 24000);
  $sys = 'You are a senior SEO and competitive-strategy analyst for ' . RS_SHOP . ' ' . RS_RULES . ' You get real competitor data (traffic, keywords, top pages, ads, keyword gap). Reply ONLY with JSON: {"summary":"3-sentence read on what this competitor is doing and why it works","strengths":[4 things they do well],"weaknesses":[4 gaps we can exploit],"steal":[6 specific moves for us (keywords to target, pages to create, offers, ad angles) - original, never copy their wording or designs],"pages":[4 objects {"title":"page or blog post to create","keyword":"target keyword","why":"one line"}],"ads":[3 ad angles to beat them],"watch":"what to monitor next week"}';
  $r = rs_ai($sys, 'Competitor data: ' . $data, 0.4); if (isset($r['error'])) tt_json(['error' => $r['error']], 502); tt_json(['plan' => $r]); }
if ($a === 'intel_kd') { if (!rs_has('dfs')) tt_json(['error' => 'Connect DataForSEO first.'], 400); $kws = array_values(array_slice(array_unique(array_filter(array_map(function ($x) { return mb_strtolower(trim((string)$x)); }, (array)($b['keywords'] ?? [])))), 0, 100)); if (!$kws) tt_json(['error' => 'No keywords.'], 400);
  $r = rs_lab('bulk_keyword_difficulty', ['keywords' => $kws]); if (isset($r['error'])) tt_json($r, 400); $v = rs_volume($kws); $vol = []; foreach ((array)($v['rows'] ?? []) as $x) $vol[$x['kw']] = $x; $out = [];
  foreach ((array)($r['result'][0]['items'] ?? []) as $it) { $k = (string)($it['keyword'] ?? ''); $out[] = ['kw' => $k, 'kd' => (int)($it['keyword_difficulty'] ?? 0), 'vol' => $vol[$k]['vol'] ?? null, 'cpc' => $vol[$k]['cpc'] ?? null, 'months' => $vol[$k]['months'] ?? []]; } tt_json(['rows' => $out]); }
if ($a === 'intel_serp') { if (!rs_has('dfs')) tt_json(['error' => 'Connect DataForSEO first.'], 400); $kw = mb_strtolower(mb_substr(trim((string)($b['keyword'] ?? '')), 0, 80)); if ($kw === '') tt_json(['error' => 'Type a keyword.'], 400);
  $r = rs_dfs_post('serp/google/organic/live/advanced', [['keyword' => $kw, 'location_code' => 2840, 'language_code' => 'en', 'device' => 'desktop', 'depth' => 20]], 'serp:' . md5($kw . date('Y-m-d')), 86400); if (isset($r['error'])) tt_json($r, 400);
  $res = $r['result'][0] ?? []; $org = []; $feat = []; $ads = []; $shop = []; $paa = [];
  foreach ((array)($res['items'] ?? []) as $it) { $t = (string)($it['type'] ?? ''); $feat[$t] = ($feat[$t] ?? 0) + 1;
    if ($t === 'organic' && count($org) < 20) $org[] = ['pos' => (int)($it['rank_group'] ?? 0), 'domain' => (string)($it['domain'] ?? ''), 'title' => mb_substr((string)($it['title'] ?? ''), 0, 110), 'url' => (string)($it['url'] ?? ''), 'desc' => mb_substr((string)($it['description'] ?? ''), 0, 200)];
    if ($t === 'paid') $ads[] = ['domain' => (string)($it['domain'] ?? ''), 'title' => (string)($it['title'] ?? ''), 'desc' => mb_substr((string)($it['description'] ?? ''), 0, 200)];
    if ($t === 'people_also_ask') foreach ((array)($it['items'] ?? []) as $q) $paa[] = (string)($q['title'] ?? '');
    if (in_array($t, ['shopping', 'popular_products'], true)) foreach (array_slice((array)($it['items'] ?? []), 0, 12) as $p) $shop[] = ['title' => mb_substr((string)($p['title'] ?? ''), 0, 90), 'price' => (string)($p['price']['displayed_price'] ?? ($p['price']['current'] ?? '')), 'source' => (string)($p['seller'] ?? $p['source'] ?? $p['domain'] ?? '')]; }
  tt_json(['kw' => $kw, 'total' => (int)($res['se_results_count'] ?? 0), 'organic' => $org, 'ads' => $ads, 'shopping' => $shop, 'paa' => array_values(array_filter($paa)), 'features' => $feat]); }
if ($a === 'comps_list') tt_json(['list' => rs_watch_comps()]);
if ($a === 'comp_add') { $dom = rs_dom($b['domain'] ?? ''); if ($dom === '') tt_json(['error' => 'Type a website.'], 400);
  tt_update('research_comps.json', function ($x) use ($dom) { $l = (array)($x['list'] ?? []); foreach ($l as $c) if ($c['domain'] === $dom) return ['data' => $x, 'result' => false]; if (count($l) >= 15) return ['data' => $x, 'result' => false]; $l[] = ['domain' => $dom, 'added' => time(), 'h' => []]; $x['list'] = $l; return ['data' => $x, 'result' => true]; });
  if (rs_has('dfs')) { $o = rs_overview($dom); if (empty($o['error'])) tt_update('research_comps.json', function ($x) use ($dom, $o) { foreach ($x['list'] as &$c) if ($c['domain'] === $dom) { $c['last'] = $o; $c['h'][date('Y-m-d')] = [$o['organic']['kw'], $o['organic']['traffic'], $o['paid']['kw']]; } unset($c); return ['data' => $x, 'result' => true]; }); }
  tt_json(['list' => rs_watch_comps()]); }
if ($a === 'comp_del') { $dom = (string)($b['domain'] ?? ''); tt_update('research_comps.json', function ($x) use ($dom) { $x['list'] = array_values(array_filter((array)($x['list'] ?? []), function ($c) use ($dom) { return $c['domain'] !== $dom; })); return ['data' => $x, 'result' => true]; }); tt_json(['list' => rs_watch_comps()]); }
if ($a === 'brief') { if (rs_key() === '') tt_json(['error' => 'Add your OpenAI API key in Print Studio › AI art › Settings first.'], 400); $r = rs_brief_make(); tt_json(isset($r['error']) ? $r : ['brief' => $r], isset($r['error']) ? 502 : 200); }
if ($a === 'brief_get') tt_json(['brief' => tt_read('research_brief.json')]);
if ($a === 'launches') tt_json(['launches' => rs_launches()]);
tt_json(['error' => 'unknown action'], 400);
