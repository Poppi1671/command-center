/* Command Center HQ dashboard (Kajabi + HighLevel style). Replaces the Dashboard view; the classic view stays one click away.
   Data: money.php (cents), stats.php, leads.php, chat.php, contact.php, stock.php. Nothing here writes data. */
(function(){
var K = function(){ try { return sessionStorage.getItem('ttDesk') || ''; } catch(e){ return ''; } };
var D = {}, at = 0, busy = false;
var GOLD = '#A8812F', INK = '#1B1714';
function api(p){ return fetch('../api/' + p, {headers:{'X-TT-Key': K()}, cache:'no-store'}).then(function(r){ return r.json(); }).catch(function(){ return {}; }); }
function e(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function $(id){ return document.getElementById(id); }
function money(c, dec){ var v = (c || 0) / 100; return (v < 0 ? '-$' : '$') + Math.abs(v).toLocaleString('en-US', {minimumFractionDigits: dec ? 2 : 0, maximumFractionDigits: dec ? 2 : 0}); }
function num(n){ return (n || 0).toLocaleString('en-US'); }
function pct(a, b){ return b ? Math.round(a / b * 1000) / 10 : 0; }
function go(t){ var b = document.querySelector('#tabs button[data-t="' + t + '"]'); if (b) b.click(); }
function greet(){ var h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; }
function q4left(){ var n = new Date(), end = new Date(n.getFullYear(), 11, 31, 23, 59); return Math.max(0, Math.ceil((end - n) / 864e5)); }

function load(force){
  if (busy || (!force && at && Date.now() - at < 60000)) { draw(); return; }
  busy = true; var b = $('hqRefresh'); if (b) b.textContent = 'Refreshing…';
  Promise.all([api('money.php'), api('stats.php'), api('leads.php'), api('chat.php'), api('contact.php'), api('stock.php')]).then(function(r){
    D = {money:r[0] || {}, stats:r[1] || {}, leads:r[2] || {}, chat:r[3] || {}, contact:r[4] || {}, stock:r[5] || {}}; at = Date.now(); busy = false; draw();
  });
}

function spark(vals, w, h){
  var max = Math.max.apply(null, vals.concat([1])), n = vals.length, pts = vals.map(function(v, i){ return (n < 2 ? 0 : i / (n - 1) * w).toFixed(1) + ',' + (h - 2 - v / max * (h - 6)).toFixed(1); }).join(' ');
  return '<svg class="hq-spark" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none" aria-hidden="true"><polyline points="' + pts + '" fill="none" stroke="' + GOLD + '" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>';
}
function kpi(label, value, sub, vals, tab){
  return '<button class="hq-kpi" onclick="TTHQ.go(\'' + tab + '\')"><span class="hq-kl">' + e(label) + '</span><span class="hq-kv">' + value + '</span><span class="hq-ks">' + sub + '</span>' + (vals ? spark(vals, 120, 30) : '') + '</button>';
}
function ring(p){
  var r = 52, c = 2 * Math.PI * r, f = Math.max(0, Math.min(1, p)) * c;
  return '<svg viewBox="0 0 128 128" class="hq-ring" role="img" aria-label="' + Math.round(p * 100) + '% of goal"><circle cx="64" cy="64" r="' + r + '" fill="none" stroke="rgba(245,235,218,.18)" stroke-width="11"/><circle cx="64" cy="64" r="' + r + '" fill="none" stroke="#D4B062" stroke-width="11" stroke-linecap="round" stroke-dasharray="' + f.toFixed(1) + ' ' + c.toFixed(1) + '" transform="rotate(-90 64 64)"/><text x="64" y="62" text-anchor="middle" fill="#fff" font-size="22" font-weight="800">' + (Math.round(p * 1000) / 10) + '%</text><text x="64" y="82" text-anchor="middle" fill="#D9C9A8" font-size="11">of Q4 goal</text></svg>';
}
function bars(daily){
  if (!daily.some(function(d){ return (d.revenue || 0) > 0; })) return '<div class="hq-none"><b>No sales yet in the last 30 days.</b><br>Your first order will show up here as a gold bar, with orders and visitors on hover.</div>';
  var W = 720, H = 210, pad = 28, n = daily.length || 1, bw = (W - pad) / n, max = Math.max.apply(null, daily.map(function(d){ return d.revenue || 0; }).concat([100]));
  var g = '', i;
  for (i = 1; i <= 3; i++){ var y = H - 22 - (H - 40) * i / 3; g += '<line x1="' + pad + '" x2="' + W + '" y1="' + y + '" y2="' + y + '" stroke="#ece4d6"/><text x="' + (pad - 4) + '" y="' + (y + 4) + '" text-anchor="end" font-size="10" fill="#8a7f72">' + money(max * i / 3, max < 1000) + '</text>'; }
  daily.forEach(function(d, k){
    var v = d.revenue || 0, h = v / max * (H - 40), x = pad + k * bw + 1, w = Math.max(2, bw - 2), y = H - 22 - h;
    g += '<g class="hq-bar" data-tip="' + e(d.day) + ' · ' + money(v, true) + ' · ' + num(d.orders) + ' orders · ' + num(d.visitors) + ' visitors"><rect x="' + (pad + k * bw) + '" y="0" width="' + bw + '" height="' + (H - 20) + '" fill="transparent"/>' + (v > 0 ? '<path d="M' + x + ',' + (H - 22) + 'V' + (y + 4) + 'q0,-4 4,-4h' + Math.max(0, w - 8) + 'q4,0 4,4V' + (H - 22) + 'Z" fill="' + GOLD + '"/>' : '<rect x="' + x + '" y="' + (H - 24) + '" width="' + w + '" height="2" fill="#e6dccb"/>') + '</g>';
  });
  var f = daily[0] ? daily[0].day.slice(5) : '', l = daily.length ? 'today' : '';
  g += '<line x1="' + pad + '" x2="' + W + '" y1="' + (H - 22) + '" y2="' + (H - 22) + '" stroke="#cfc3ad"/><text x="' + pad + '" y="' + (H - 6) + '" font-size="11" fill="#8a7f72">' + f + '</text><text x="' + W + '" y="' + (H - 6) + '" font-size="11" fill="#8a7f72" text-anchor="end">' + l + '</text>';
  return '<svg viewBox="0 0 ' + W + ' ' + H + '" class="hq-chart" role="img" aria-label="Net revenue per day, last 30 days">' + g + '</svg>';
}
function hbar(label, v, max, sub){ var w = max ? Math.max(1.5, v / max * 100) : 0; return '<div class="hq-hb"><div class="hq-hbl"><span>' + e(label) + '</span><b>' + num(v) + (sub ? ' <em>' + sub + '</em>' : '') + '</b></div><div class="hq-hbt"><i style="width:' + w + '%"></i></div></div>'; }

function draw(){
  var box = $('hq'); if (!box) return;
  if (!at) { box.innerHTML = '<div class="hq-load">Loading your numbers…</div>'; return; }
  var M = D.money, S = D.stats, P = (M.periods || {}), T = S.totals || {}, daily = S.daily || [], set = M.settings || {};
  var goal = (set.q4_goal || 25000) * 100, q4 = P.q4 || {}, month = P.month || {}, week = P.week || {}, today = P.today || {};
  var orders = (M.orders || []).filter(function(o){ return !o.test; });
  var toPrint = orders.filter(function(o){ return /^(new|approved)$/i.test(o.status || ''); }).length;
  var L = (D.leads.leads || []), now = Date.now();
  var due = L.filter(function(x){ return x.next && new Date(x.next).getTime() <= now + 864e5 && !/won|lost|archived/i.test(x.stage || ''); }).length;
  var stages = {}; L.forEach(function(x){ var s = (x.stage || 'new').toLowerCase(); stages[s] = (stages[s] || 0) + 1; });
  var chats = (D.chat.chats || []).filter(function(c){ return !/closed|done|answered/i.test(c.status || ''); }).length;
  var msgs = (D.contact.messages || []).filter(function(m){ return !/done|answered|closed/i.test(m.status || ''); }).length;
  var ab = M.abandoned || [], abVal = ab.reduce(function(a, x){ return a + (x.total || 0); }, 0);
  var need = D.stock.need || {}, low = Object.keys(need).length;
  var rev = daily.map(function(d){ return d.revenue || 0; }), vis = daily.map(function(d){ return d.visitors || 0; }), ord = daily.map(function(d){ return d.orders || 0; });
  var nv = T.visitors || 0, nc = T.cart_visitors || 0, nk = T.checkout_visitors || 0, no = T.orders || 0;
  var src = S.sources || {}, srcK = Object.keys(src).sort(function(a, b){ return src[b] - src[a]; }).slice(0, 5), srcMax = srcK.length ? src[srcK[0]] : 0;
  var stores = (M.stores || []).filter(function(s){ return s !== 'TEST'; });
  var actions = [
    [toPrint, 'orders to print', 'prod'], [due, 'lead follow-ups due', 'leads'], [chats + msgs, 'customer message(s) waiting', 'inbox'],
    [ab.length, 'abandoned carts (' + money(abVal) + ')', 'home'], [low, 'blanks to reorder', 'stock']
  ].filter(function(a){ return a[0] > 0; });

  box.innerHTML =
  '<section class="hq-hero"><div><div class="hq-eye">' + new Date().toLocaleDateString('en-US', {weekday:'long', month:'long', day:'numeric'}) + '</div><h1>' + greet() + ', Dr. Graham.</h1><p>' + (actions.length ? 'You have <b>' + actions.length + '</b> thing' + (actions.length > 1 ? 's that need' : ' that needs') + ' you today.' : 'All clear. Nothing is waiting on you right now.') + ' Q4 ends in <b>' + q4left() + ' days</b>.</p>' +
    '<div class="hq-qa"><button onclick="TTHQ.go(\'orders\')">Orders</button><button onclick="TTHQ.go(\'pf\')">Make print file</button><button onclick="TTHQ.go(\'outreach\')">Send outreach</button><button onclick="TTHQ.go(\'leads\')">Add lead</button><button onclick="TTHQ.go(\'build\')">Build a store</button><button onclick="TTHQ.go(\'stats\')">Tracked link</button></div></div>' +
    '<div class="hq-goal">' + ring(goal ? (q4.profit || 0) / goal : 0) + '<div><b>' + money(q4.profit) + '</b> true profit<br><span>of ' + money(goal) + ' goal · ' + num(q4.orders) + ' orders</span></div></div></section>' +

  '<div class="hq-kpis">' +
    kpi('Net revenue · 30 days', money(month.net || month.revenue), 'Today ' + money(today.net || today.revenue) + ' · 7 days ' + money(week.net || week.revenue), rev, 'home') +
    kpi('True profit · 30 days', money(month.profit), 'after blanks, ink, Stripe, postage, tax', null, 'home') +
    kpi('Orders · 30 days', num(month.orders), num(month.pieces) + ' pieces · avg ' + money(T.aov || (month.orders ? (month.net || 0) / month.orders : 0)), ord, 'orders') +
    kpi('Visitors · 30 days', num(nv), num(T.views) + ' page views', vis, 'stats') +
    kpi('Conversion', pct(no, nv) + '%', 'visitor → order', null, 'stats') +
    kpi('Opt-ins', num(T.signups), num(T.chats) + ' chats · ' + num(T.contacts) + ' contact forms', null, 'subs') +
  '</div>' +

  '<div class="hq-grid">' +
    '<section class="hq-card hq-wide"><div class="hq-ch"><h2>Net revenue, last 30 days</h2><span class="hq-m">best day ' + money(Math.max.apply(null, rev.concat([0]))) + '</span></div>' + bars(daily) + '<div class="hq-tip" id="hqTip" hidden></div></section>' +
    '<section class="hq-card"><div class="hq-ch"><h2>Needs you now</h2></div>' + (actions.length ? actions.map(function(a){ return '<button class="hq-act" onclick="TTHQ.go(\'' + a[2] + '\')"><span class="hq-ai">!</span><span><b>' + num(a[0]) + '</b> ' + e(a[1]) + '</span><span class="hq-go">→</span></button>'; }).join('') : '<p class="hq-empty">✓ Nothing waiting. Go make something.</p>') + '</section>' +

    '<section class="hq-card"><div class="hq-ch"><h2>Sales funnel · 30 days</h2><span class="hq-m">' + pct(no, nv) + '% overall</span></div>' +
      hbar('Visitors', nv, nv) + hbar('Added to cart', nc, nv, pct(nc, nv) + '%') + hbar('Started checkout', nk, nv, pct(nk, nc) + '%') + hbar('Ordered', no, nv, pct(no, nk) + '%') +
      '<p class="hq-note">' + (ab.length ? num(ab.length) + ' carts were left behind. The come-back emails now follow up automatically.' : 'No abandoned carts.') + '</p></section>' +
    '<section class="hq-card"><div class="hq-ch"><h2>Group order pipeline</h2><button class="hq-link" onclick="TTHQ.go(\'leads\')">Open →</button></div>' +
      ['new', 'contacted', 'interested', 'quoted', 'won', 'lost'].filter(function(s){ return stages[s] || s === 'new' || s === 'won'; }).map(function(s){ return hbar(s.charAt(0).toUpperCase() + s.slice(1), stages[s] || 0, Math.max(1, L.length)); }).join('') +
      '<p class="hq-note"><b>' + num(due) + '</b> follow-ups due · <b>' + num(L.length) + '</b> leads total</p></section>' +
    '<section class="hq-card"><div class="hq-ch"><h2>Where visitors come from</h2></div>' + (srcK.length ? srcK.map(function(k){ return hbar(k.replace(/^com\.google.*/, 'Google app'), src[k], srcMax); }).join('') : '<p class="hq-empty">No traffic yet.</p>') + '<button class="hq-link" onclick="TTHQ.go(\'stats\')">Full analytics →</button></section>' +
    '<section class="hq-card"><div class="hq-ch"><h2>Your stores</h2><button class="hq-link" onclick="TTHQ.go(\'build\')">Store Builder →</button></div>' + stores.map(function(s){ var c = orders.filter(function(o){ return o.store === s; }); var r = c.reduce(function(a, o){ return a + (o.total || 0); }, 0); return '<div class="hq-store"><span class="hq-dot' + (c.length ? ' on' : '') + '"></span><span>' + e(s) + '</span><b>' + money(r) + '</b><em>' + num(c.length) + ' orders</em></div>'; }).join('') + '</section>' +
  '</div>' +
  '<div class="hq-foot">Updated ' + new Date(at).toLocaleTimeString([], {hour:'numeric', minute:'2-digit'}) + ' · test orders hidden · <button class="hq-link" id="hqRefresh" onclick="TTHQ.refresh()">Refresh</button> · <button class="hq-link" onclick="TTHQ.classicView()">Classic view</button></div>';

  var tip = $('hqTip');
  box.querySelectorAll('.hq-bar').forEach(function(g){
    g.addEventListener('mousemove', function(ev){ var r = g.closest('.hq-card').getBoundingClientRect(); tip.hidden = false; tip.textContent = g.getAttribute('data-tip'); tip.style.left = Math.min(r.width - 200, ev.clientX - r.left + 12) + 'px'; tip.style.top = (ev.clientY - r.top - 34) + 'px'; });
    g.addEventListener('mouseleave', function(){ tip.hidden = true; });
  });
}

var CSS = '<style>' +
'#hq{max-width:1180px;margin:0 auto;font-family:inherit}.hq-load{padding:60px;text-align:center;color:#8a7f72}' +
'.hq-hero{display:flex;justify-content:space-between;gap:24px;align-items:center;flex-wrap:wrap;background:radial-gradient(120% 140% at 0% 0%,#3a2e22 0%,#1B1714 55%,#120f0c 100%);color:#F5EBDA;border-radius:20px;padding:28px 32px;border:1px solid rgba(201,162,78,.55);box-shadow:0 18px 40px rgba(27,23,20,.25);margin-bottom:18px}' +
'.hq-eye{font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:#C9A24E;font-weight:700}.hq-hero h1{font-size:2rem;margin:.35rem 0 .4rem;color:#fff;line-height:1.15}.hq-hero p{margin:0 0 1rem;color:#E8DCC6}.hq-hero b{color:#fff}' +
'.hq-qa{display:flex;flex-wrap:wrap;gap:8px}.hq-qa button{background:rgba(245,235,218,.08);color:#F5EBDA;border:1px solid rgba(201,162,78,.6);border-radius:999px;padding:7px 14px;font-weight:600;cursor:pointer}.hq-qa button:hover{background:#C9A24E;color:#1B1714}' +
'.hq-goal{display:flex;align-items:center;gap:16px}.hq-ring{width:132px;height:132px}.hq-goal b{font-size:1.5rem;color:#fff}.hq-goal span{color:#D9C9A8;font-size:.9rem}' +
'.hq-kpis{display:grid;grid-template-columns:repeat(6,1fr);gap:12px;margin-bottom:18px}@media(max-width:1100px){.hq-kpis{grid-template-columns:repeat(3,1fr)}}@media(max-width:560px){.hq-kpis{grid-template-columns:repeat(2,1fr)}}.hq-none{padding:46px 10px;text-align:center;color:#6b6157;background:repeating-linear-gradient(135deg,#fbf6ee 0 10px,#fff 10px 20px);border-radius:12px}' +
'.hq-kpi{position:relative;text-align:left;background:#fff;border:1px solid #eadfcc;border-radius:14px;padding:14px 14px 40px;cursor:pointer;display:flex;flex-direction:column;gap:3px;box-shadow:0 2px 8px rgba(27,23,20,.05);transition:transform .15s,box-shadow .15s}.hq-kpi:hover{transform:translateY(-2px);box-shadow:0 10px 22px rgba(27,23,20,.1)}' +
'.hq-kl{font-size:11px;text-transform:uppercase;letter-spacing:.08em;color:#8a7f72;font-weight:700}.hq-kv{font-size:1.65rem;font-weight:800;color:' + INK + '}.hq-ks{font-size:12px;color:#6b6157}.hq-spark{position:absolute;left:14px;right:14px;bottom:10px;width:calc(100% - 28px);height:24px}' +
'.hq-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:14px}.hq-wide{grid-column:1/-1}' +
'.hq-card{position:relative;background:#fff;border:1px solid #eadfcc;border-radius:16px;padding:16px 18px;box-shadow:0 2px 8px rgba(27,23,20,.05)}.hq-ch{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px}.hq-ch h2{font-size:1rem;margin:0}.hq-m{font-size:12px;color:#8a7f72}' +
'.hq-chart{width:100%;height:auto;display:block}.hq-bar{cursor:crosshair}.hq-bar:hover path{fill:#8a6a24}.hq-tip{position:absolute;pointer-events:none;background:#1B1714;color:#F5EBDA;font-size:12px;padding:6px 9px;border-radius:8px;white-space:nowrap;z-index:5}' +
'.hq-act{width:100%;display:flex;align-items:center;gap:10px;text-align:left;background:#FBF6EE;border:1px solid #efe4d0;border-radius:12px;padding:10px 12px;margin-bottom:8px;cursor:pointer}.hq-act:hover{border-color:#C9A24E}.hq-ai{width:22px;height:22px;border-radius:50%;background:#A81E25;color:#fff;font-weight:800;display:grid;place-items:center;font-size:13px;flex:none}.hq-go{margin-left:auto;color:#A8812F;font-weight:800}' +
'.hq-hb{margin:8px 0}.hq-hbl{display:flex;justify-content:space-between;font-size:13px;margin-bottom:4px}.hq-hbl em{font-style:normal;color:#8a7f72;font-weight:500;margin-left:4px}.hq-hbt{height:8px;background:#f2ebdf;border-radius:99px;overflow:hidden}.hq-hbt i{display:block;height:100%;background:' + GOLD + ';border-radius:99px}' +
'.hq-note{font-size:12.5px;color:#6b6157;margin:10px 0 0}.hq-empty{color:#6b6157}.hq-link{background:none;border:0;color:#8a6a24;font-weight:700;cursor:pointer;padding:0}' +
'.hq-store{display:grid;grid-template-columns:14px 1fr auto;gap:2px 10px;align-items:center;padding:9px 0;border-bottom:1px solid #f2ebdf}.hq-store em{grid-column:2;font-style:normal;font-size:12px;color:#8a7f72}.hq-dot{width:10px;height:10px;border-radius:50%;background:#d9cdb8}.hq-dot.on{background:#2E7D4F}' +
'.hq-foot{text-align:center;font-size:12px;color:#8a7f72;margin:18px 0 6px}' +
'@media(max-width:640px){.hq-hero{padding:22px}.hq-hero h1{font-size:1.5rem}.hq-ring{width:104px;height:104px}}' +
'</style>';

window.TTHQ = {
  classic: false,
  html: function(){ setTimeout(function(){ load(false); }, 0); return CSS + '<div id="hq"></div>'; },
  bind: function(){ load(false); },
  refresh: function(){ load(true); },
  go: go,
  classicView: function(){ TTHQ.classic = true; go('dash'); }
};
})();