/* Urban Canvas Command Center: Dashboard. One screen for every store:
   sales, true profit, orders waiting, custom art waiting, visitors, top designs and a 30-day chart. */
(function(){
var $ = function(id){ return document.getElementById(id); };
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function key(){ try { return sessionStorage.getItem('ttDesk') || ''; } catch(e){ return ''; } }
function m(c){ var v = (c || 0) / 100; return (v < 0 ? '−$' : '$') + Math.abs(v).toLocaleString('en-US', {minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2}); }
var X = {money:null, stats:null, stores:null, at:0, loading:false, test:false};
var COL = ['#A8812F', '#2F6F8F', '#8F3F5F', '#4F7F3F', '#7F5FAF', '#B5652A'];
function load(force){
  if (X.loading || (!force && X.money && Date.now() - X.at < 60000)) return Promise.resolve();
  X.loading = true;
  var h = {headers:{'X-TT-Key':key()}};
  return Promise.all([
    fetch('../api/money.php', h).then(function(r){ return r.json(); }).catch(function(){ return {error:'Could not load sales.'}; }),
    fetch('../api/stats.php?days=30', h).then(function(r){ return r.json(); }).catch(function(){ return {}; }),
    fetch('../api/storebuilder.php?a=list', h).then(function(r){ return r.json(); }).catch(function(){ return {}; })
  ]).then(function(r){ X.money = r[0]; X.stats = r[1]; X.stores = r[2]; X.at = Date.now(); X.loading = false; });
}
function storeNames(){
  var names = ['Threaded Truths'];
  ((X.stores && X.stores.stores) || []).forEach(function(s){ if (s.status === 'live' && names.indexOf(s.name) < 0) names.push(s.name); });
  ((X.money && X.money.orders) || []).forEach(function(o){ if (o.store && names.indexOf(o.store) < 0) names.push(o.store); });
  return names;
}
function pathOf(name){ if (name === 'Threaded Truths') return '/'; var s = ((X.stores && X.stores.stores) || []).filter(function(x){ return x.name === name; })[0]; return s ? '/' + s.slug + '/' : null; }
function html(){
  if (!X.money) return '<h2>Dashboard</h2><div class="empty">Loading every store…</div>';
  if (X.money.error) return '<h2>Dashboard</h2><div class="card err">' + esc(X.money.error) + '</div>';
  var now = Date.now() / 1000, day = new Date(); day.setHours(0, 0, 0, 0); var t0 = day.getTime() / 1000, w0 = t0 - 6 * 86400, mo0 = t0 - 29 * 86400;
  var orders = (X.money.orders || []).filter(function(o){ return X.test || !o.test; });
  var names = storeNames();
  var S = {}; names.forEach(function(n){ S[n] = {today:0, week:0, month:0, profit:0, n:0, waiting:0, custom:0, words:{}, visits:0, carts:0}; });
  var daily = {}; for (var i = 29; i >= 0; i--){ var d = new Date((t0 - i * 86400) * 1000); daily[d.toISOString().slice(0, 10)] = {}; }
  orders.forEach(function(o){
    var s = S[o.store || 'Threaded Truths'] || (S[o.store] = {today:0, week:0, month:0, profit:0, n:0, waiting:0, custom:0, words:{}, visits:0, carts:0});
    var net = (o.money && o.money.net != null) ? o.money.net : (o.total || 0), pr = o.money ? o.money.profit || 0 : 0, c = o.created || 0;
    if (c >= t0) s.today += net; if (c >= w0) s.week += net;
    if (c >= mo0){ s.month += net; s.profit += pr; s.n++; var k = new Date(c * 1000).toISOString().slice(0, 10); if (daily[k]) daily[k][o.store || 'Threaded Truths'] = (daily[k][o.store || 'Threaded Truths'] || 0) + net; }
    if (['new', 'approved'].indexOf(o.status) > -1){ s.waiting++; ((o.cart && o.cart.items) || []).forEach(function(it){ if (/^CUSTOM DESIGN /.test(it.w || '')) s.custom++; }); }
    ((o.cart && o.cart.items) || []).forEach(function(it){ var w = it.w || ''; if (!w || /^CUSTOM DESIGN /.test(w)) return; s.words[w] = (s.words[w] || 0) + (it.qty || 1); });
  });
  var pages = (X.stats && X.stats.pages) || [];
  var pre = names.map(function(n){ return [n, pathOf(n)]; }).filter(function(x){ return x[1] && x[1] !== '/'; });
  (Array.isArray(pages) ? pages : Object.keys(pages).map(function(k){ var v = pages[k]; return typeof v === 'object' ? Object.assign({p:k}, v) : {p:k, visitors:v}; })).forEach(function(p){
    var path = String(p.p || p.page || p.path || p.k || ''), v = +(p.visitors || p.v || p.views || p.n || 0) || 0;
    if (/^\/(desk|api)\//.test(path)) return;
    var hit = pre.filter(function(x){ return path.indexOf(x[1]) === 0; })[0];
    S[hit ? hit[0] : 'Threaded Truths'].visits += v;
  });
  var tot = {today:0, week:0, month:0, profit:0, waiting:0, custom:0};
  names.forEach(function(n){ var s = S[n]; tot.today += s.today; tot.week += s.week; tot.month += s.month; tot.profit += s.profit; tot.waiting += s.waiting; tot.custom += s.custom; });
  function tile(l, v, s, cls){ return '<div class="card tile"><div class="l">' + l + '</div><div class="v ' + (cls || '') + '">' + v + '</div><div class="s">' + (s || '') + '</div></div>'; }
  var h = (window.TTNOW ? TTNOW.block() : '') + '<h2>Dashboard · all stores</h2><div class="row mute" style="margin:-4px 2px 8px"><span>' + names.length + ' store' + (names.length > 1 ? 's' : '') + ' · updated ' + new Date(X.at).toLocaleTimeString([], {hour:'numeric', minute:'2-digit'}) + '</span><span><label><input type="checkbox" id="dTest"' + (X.test ? ' checked' : '') + ' style="width:auto"> include test orders</label> <button class="btn sm ghost" onclick="TTDASH.refresh()">Refresh</button></span></div>';
  h += '<div class="grid">' + tile('Today', m(tot.today), 'all stores') + tile('Last 7 days', m(tot.week), 'all stores') + tile('Last 30 days', m(tot.month), 'true profit ' + m(tot.profit), tot.profit >= 0 ? '' : 'neg') + tile('To print', String(tot.waiting), tot.custom ? tot.custom + ' custom art file' + (tot.custom > 1 ? 's' : '') + ' to prep' : 'orders new or OK\'d', tot.waiting ? 'neg' : 'pos') + '</div>';
  // 30-day chart, stacked by store
  var keys = Object.keys(daily), max = 1; keys.forEach(function(k){ var s = 0; for (var n in daily[k]) s += daily[k][n]; if (s > max) max = s; });
  var W = 600, H = 150, bw = W / keys.length;
  var bars = keys.map(function(k, i){ var y = H, out = ''; names.forEach(function(n, j){ var v = daily[k][n] || 0; if (!v) return; var hh = Math.max(1, v / max * (H - 10)); y -= hh; out += '<rect x="' + (i * bw + 1) + '" y="' + y.toFixed(1) + '" width="' + Math.max(1, bw - 2).toFixed(1) + '" height="' + hh.toFixed(1) + '" fill="' + COL[j % COL.length] + '"><title>' + esc(n) + ' ' + k + ': ' + m(v) + '</title></rect>'; }); return out; }).join('');
  h += '<div class="card"><div class="row"><span class="big">Sales, last 30 days</span><span class="mute">best day ' + m(max === 1 ? 0 : max) + '</span></div><svg viewBox="0 0 ' + W + ' ' + (H + 18) + '" style="width:100%;height:auto;display:block;margin-top:8px" role="img" aria-label="Sales per day for the last 30 days by store"><line x1="0" y1="' + H + '" x2="' + W + '" y2="' + H + '" stroke="#E7DDCF"/>' + bars + '<text x="0" y="' + (H + 14) + '" font-size="11" fill="#6B6158">' + keys[0].slice(5) + '</text><text x="' + W + '" y="' + (H + 14) + '" font-size="11" fill="#6B6158" text-anchor="end">today</text></svg>' +
    '<div class="chips" style="margin-top:6px">' + names.map(function(n, j){ return '<span class="chip"><span style="display:inline-block;width:10px;height:10px;border-radius:3px;background:' + COL[j % COL.length] + ';margin-right:6px"></span>' + esc(n) + '</span>'; }).join('') + '</div></div>';
  // per-store cards
  h += '<h2>Stores</h2><div class="dgrid">' + names.map(function(n, j){ var s = S[n], p = pathOf(n), top = Object.keys(s.words).sort(function(a, b){ return s.words[b] - s.words[a]; }).slice(0, 3);
    return '<div class="card" style="border-top:4px solid ' + COL[j % COL.length] + '"><div class="row"><span class="big">' + esc(n) + '</span>' + (p ? '<a class="btn sm ghost" style="margin:0" href="..' + esc(p) + '" target="ttstore">Open ↗</a>' : '') + '</div>' +
      '<table><tr><td>Today</td><td class="r"><b>' + m(s.today) + '</b></td></tr><tr><td>7 days</td><td class="r">' + m(s.week) + '</td></tr><tr><td>30 days</td><td class="r">' + m(s.month) + ' · ' + s.n + ' order' + (s.n === 1 ? '' : 's') + '</td></tr><tr><td>True profit (30 days)</td><td class="r"><b class="' + (s.profit >= 0 ? 'pos' : 'neg') + '">' + m(s.profit) + '</b></td></tr>' +
      '<tr><td>To print</td><td class="r"><b class="' + (s.waiting ? 'neg' : '') + '">' + s.waiting + '</b>' + (s.custom ? ' · ' + s.custom + ' custom' : '') + '</td></tr>' + (s.visits ? '<tr><td>Visitors (30 days)</td><td class="r">' + s.visits + '</td></tr>' : '') +
      '<tr><td>Top designs</td><td class="r">' + (top.length ? top.map(esc).join(', ') : '<span class="mute">no sales yet</span>') + '</td></tr></table>' +
      '<div class="noprint">' + (s.waiting ? '<button class="btn sm" onclick="TTDASH.go(\'prod\',\'' + esc(n).replace(/'/g, '') + '\')">Print queue</button>' : '') + '<button class="btn sm ghost" onclick="TTDASH.go(\'orders\',\'' + esc(n).replace(/'/g, '') + '\')">Orders</button><button class="btn sm ghost" onclick="TTDASH.go(\'home\',\'' + esc(n).replace(/'/g, '') + '\')">Money Hub</button></div></div>'; }).join('') + '</div>';
  h += '<div class="card"><div class="big">Shortcuts</div><div class="noprint"><button class="btn sm" onclick="TT.go(\'art\')">Art Studio</button><button class="btn sm ghost" onclick="TT.go(\'build\')">Store Builder</button><button class="btn sm ghost" onclick="TT.go(\'stats\')">Analytics</button><button class="btn sm ghost" onclick="TT.go(\'inbox\')">Inbox</button><button class="btn sm ghost" onclick="TT.go(\'reviews\')">Reviews</button></div></div>';
  return h;
}
function rerender(){ var tb = document.querySelector('nav button[data-t="dash"]'); if (!tb || tb.getAttribute('aria-pressed') !== 'true') return; var mm = $('main'); if (mm){ mm.innerHTML = html(); bind(); } }
function bind(){ var t = $('dTest'); if (t) t.onchange = function(){ X.test = this.checked; rerender(); }; }
window.TTDASH = {
  html: html,
  bind: function(){ bind(); if (!X.money || Date.now() - X.at > 60000) load().then(rerender); },
  refresh: function(){ load(true).then(rerender); },
  go: function(tab, store){ var sel = $('store'); if (sel && store){ var has = [].some.call(sel.options, function(o){ return o.value === store; }); if (has){ sel.value = store; sel.dispatchEvent(new Event('change')); } } TT.go(tab); }
};
})();
// first paint: the desk may render before this file loads
setTimeout(function(){ var b = document.querySelector('nav button[data-t="dash"]'), app = document.getElementById('app'); if (b && b.getAttribute('aria-pressed') === 'true' && app && !app.hidden && window.TT) TT.go('dash'); }, 50);
