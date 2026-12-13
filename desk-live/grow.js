/* Urban Canvas Command Center: growth tools (Oct 2026)
   Fundraisers tab: group order + fundraiser pages (api/campaign.php, public page /fundraiser/?c=...).
   Also: saved designs list (Subscribers tab), review photos (Reviews tab), print queue holds group-page orders until the page closes,
   roster -> Design Studio, mockup -> new group page. */
(function(){
'use strict';
var $ = function(id){ return document.getElementById(id); };
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function key(){ try { return sessionStorage.getItem('ttDesk') || ''; } catch(e){ return ''; } }
function api(path, body){
  var o = {method: body ? 'POST' : 'GET', headers: {'X-TT-Key': key()}, cache: 'no-store'};
  if (body){ o.headers['Content-Type'] = 'application/json'; o.body = JSON.stringify(body); }
  return fetch('../api/' + path, o).then(function(r){ return r.json().catch(function(){ return {error: 'Server error (' + r.status + ')'}; }); }).catch(function(){ return {error: 'Could not reach the server.'}; });
}
function rerender(){ var b = document.querySelector('nav button[aria-pressed="true"]'); if (b) b.click(); }
function money(n){ n = +n || 0; return '$' + n.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2}); }
function day(d){ return d ? new Date(d + 'T12:00:00').toLocaleDateString('en-US', {weekday:'short', month:'short', day:'numeric'}) : 'no end date'; }
var GN = {tee:'T-shirt', crew:'Crewneck', hood:'Hoodie'}, CN = {black:'Black', gray:'Heather gray', white:'White'}, SZ = ['S','M','L','XL','2XL','3XL'];
var DEF = {tee:{on:true, price:35.50, payout:5}, crew:{on:true, price:54.50, payout:10}, hood:{on:true, price:73.50, payout:12}};
(function(){ var st = document.createElement('style'); st.textContent = '.cfg{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px;margin-top:8px}.cfg label{display:grid;gap:4px;font-size:13px;font-weight:700;color:#6B6156}.cfg input,.cfg select{width:100%;font:15px system-ui;padding:8px 10px;border:1px solid var(--line);border-radius:10px;background:#fff}#cf table td:first-child{white-space:nowrap}#cf select{font:15px system-ui;padding:8px 10px;border:1px solid var(--line);border-radius:10px;background:#fff}'; document.head.appendChild(st); })();
var F = {d: null, loading: false, edit: null, img: [null, null], rm: [0, 0], pre: null, msg: ''};

function fload(force){
  if (F.loading) return F.p;
  if (F.d && !force) return Promise.resolve();
  F.loading = true;
  F.p = api('campaign.php?a=list').then(function(d){ F.d = d; F.loading = false; });
  return F.p;
}
/* ---- margin (same math as api/campaign.php) ---- */
function margin(g, price, payout, delivery){
  var R = (F.d && F.d.rules) || {costs:{tee:10, crew:15, hood:18}, stripe_pct:3.5, stripe_fixed:0.3, tax_pct:7, bulk_post:0.75, min_margin:35};
  var cost = R.costs[g] || 15, stripe = price * R.stripe_pct / 100 + R.stripe_fixed, tax = R.tax_pct ? price * R.tax_pct / (100 + R.tax_pct) : 0, post = delivery === 'group' ? R.bulk_post : 0;
  var keep = price - cost - stripe - tax - post - payout;
  return {pct: price > 0 ? Math.round(keep / price * 1000) / 10 : 0, keep: keep, max: Math.max(0, Math.floor((price - cost - stripe - tax - post - price * R.min_margin / 100) * 2) / 2), min: R.min_margin};
}
/* ---- form ---- */
function val(id){ var e = $(id); return e ? e.value : ''; }
function formHtml(c){
  var n = !c, d = c || {type:'fund', title:'', org:'', brand:'Grahams Global Fundraising Group', story:'', goal:'', ends:'', delivery:'group', side:'back', colors:['black'], items: DEF, contact:{}, notes:''};
  if (n && F.pre){ d.colors = [F.pre.color || 'black']; d.side = F.pre.side || 'back'; }
  var it = d.items || DEF;
  var row = function(g){ var x = it[g] || DEF[g]; return '<tr><td><label style="display:flex;gap:6px;align-items:center;font-weight:700"><input type="checkbox" id="cf-on-' + g + '"' + (x.on ? ' checked' : '') + ' onchange="TTGROW.mg()">' + GN[g] + '</label></td>' +
    '<td><input class="num" id="cf-pr-' + g + '" type="number" step="0.5" min="10" value="' + x.price + '" oninput="TTGROW.mg()"></td>' +
    '<td class="cf-po"><input class="num" id="cf-po-' + g + '" type="number" step="0.5" min="0" value="' + x.payout + '" oninput="TTGROW.mg()"></td><td id="cf-mg-' + g + '" class="mute"></td></tr>'; };
  return '<div class="card noprint" id="cf"><div class="row"><span class="big">' + (n ? 'New group page' : 'Edit: ' + esc(d.title)) + '</span><button class="btn sm ghost" onclick="TTGROW.cancel()">Close</button></div>' +
    '<div class="row" style="gap:8px;flex-wrap:wrap;margin-top:8px">' +
    '<select id="cf-type" style="width:auto" onchange="TTGROW.mg()"><option value="fund"' + (d.type === 'fund' ? ' selected' : '') + '>Fundraiser (raises money for the group)</option><option value="group"' + (d.type === 'group' ? ' selected' : '') + '>Group order (everyone pays their own)</option></select>' +
    '<select id="cf-brand" style="width:auto">' + ['Grahams Global Fundraising Group', 'Threaded Truths', "3G's Apparel Group", 'Say What You Want'].map(function(b){ return '<option' + (b === d.brand ? ' selected' : '') + '>' + esc(b) + '</option>'; }).join('') + '</select></div>' +
    '<div class="row" style="gap:8px;flex-wrap:wrap;margin-top:8px"><input id="cf-org" placeholder="Organization (e.g. First Baptist Davenport Youth)" value="' + esc(d.org) + '" style="flex:1;min-width:220px"><input id="cf-title" placeholder="Page title (e.g. Youth Camp Fundraiser)" value="' + esc(d.title) + '" style="flex:1;min-width:220px"></div>' +
    '<textarea id="cf-story" rows="3" placeholder="Short story shown on the page: what the money is for, who it helps." style="margin-top:8px">' + esc(d.story) + '</textarea>' +
    '<div class="cfg"><label><span id="cf-goal-l">Goal ($)</span><input id="cf-goal" type="number" min="0" value="' + esc(d.goal) + '"></label>' +
    '<label>Order closes<input id="cf-ends" type="date" value="' + esc(d.ends) + '"></label>' +
    '<label>Delivery<select id="cf-del" onchange="TTGROW.mg()"><option value="group"' + (d.delivery === 'group' ? ' selected' : '') + '>Deliver together to the group (no shipping)</option><option value="ship"' + (d.delivery === 'ship' ? ' selected' : '') + '>Ship to each buyer (they pay shipping)</option></select></label>' +
    '<label>Print<select id="cf-side">' + [['back','Back print'],['front','Front print'],['chest','Left chest'],['chestback','Left chest + Back']].map(function(s){ return '<option value="' + s[0] + '"' + (s[0] === d.side ? ' selected' : '') + '>' + s[1] + '</option>'; }).join('') + '</select></label></div>' +
    '<div class="row" style="gap:18px;flex-wrap:wrap;margin-top:10px;justify-content:flex-start"><span class="mute">Colors:</span>' + Object.keys(CN).map(function(c){ return '<label style="display:flex;gap:5px;align-items:center"><input type="checkbox" class="cf-col" value="' + c + '"' + (d.colors.indexOf(c) > -1 ? ' checked' : '') + '>' + CN[c] + '</label>'; }).join('') + '</div>' +
    '<table style="margin-top:8px"><tr><th style="text-align:left">Item</th><th>Price</th><th class="cf-po">Group gets / item</th><th style="text-align:left">Shop keeps</th></tr>' + ['tee','crew','hood'].map(row).join('') + '</table>' +
    '<p class="mute" style="margin:4px 0 0">2XL adds $3, 3XL adds $4.50–$5 (same as the store). The shop must keep 35% or more after blanks, Stripe, sales tax, postage and the group\'s share. The group\'s share per item is never shown on the public page.</p>' +
    '<div class="row" style="gap:8px;flex-wrap:wrap;margin-top:10px"><input id="cf-cn" placeholder="Organizer name" value="' + esc((d.contact || {}).name || '') + '" style="flex:1;min-width:160px"><input id="cf-ce" placeholder="Organizer email" value="' + esc((d.contact || {}).email || '') + '" style="flex:1;min-width:180px"><input id="cf-cp" placeholder="Organizer phone" value="' + esc((d.contact || {}).phone || '') + '" style="flex:1;min-width:140px"></div>' +
    '<div class="row" style="gap:12px;flex-wrap:wrap;margin-top:10px">' + [0, 1].map(function(i){ var has = F.img[i] || (c && c.imgs > i && !F.rm[i]); var src = F.img[i] || (has && c ? '../api/campaign.php?a=img&c=' + c.id + '&n=' + i + '&v=' + (c.updated || 0) : '');
      return '<div style="flex:1;min-width:200px"><b>' + (i ? 'Back / second picture' : 'Main picture (mockup)') + '</b><div style="margin-top:6px;aspect-ratio:1;max-width:220px;border:1px dashed var(--line);border-radius:12px;overflow:hidden;display:grid;place-items:center;background:#F7F1E6">' + (src ? '<img src="' + esc(src) + '" alt="" style="width:100%;height:100%;object-fit:cover">' : '<span class="mute">No picture</span>') + '</div>' +
        '<input type="file" accept="image/*" onchange="TTGROW.pic(this,' + i + ')" style="margin-top:6px">' + (src ? '<button class="btn sm ghost" onclick="TTGROW.unpic(' + i + ')">Remove</button>' : '') + '</div>'; }).join('') +
    '</div><p class="mute" style="margin:6px 0 0">Tip: in Design Studio, open Mockup and tap <b>🎉 Use on a group page</b> to bring the mockup here.</p>' +
    (c ? '<div class="row" style="gap:8px;margin-top:8px;align-items:center"><label class="mute">Cash / checks raised outside the page ($)</label><input id="cf-off" class="num" type="number" min="0" value="' + (c.offline || 0) + '" style="width:110px"></div>' : '') +
    '<textarea id="cf-notes" rows="2" placeholder="Private notes (only you see these)" style="margin-top:8px">' + esc(d.notes || '') + '</textarea>' +
    '<div class="row" style="margin-top:10px"><span id="cf-msg" class="mute">' + esc(F.msg) + '</span><button class="btn" onclick="TTGROW.save()">' + (n ? 'Create page' : 'Save changes') + '</button></div></div>';
}
function mg(){
  var fund = val('cf-type') !== 'group', del = val('cf-del');
  document.querySelectorAll('.cf-po').forEach(function(x){ x.style.display = fund ? '' : 'none'; });
  var gl = $('cf-goal-l'); if (gl) gl.textContent = fund ? 'Goal ($)' : 'Goal (shirts)';
  ['tee','crew','hood'].forEach(function(g){ var el = $('cf-mg-' + g); if (!el) return;
    if (!$('cf-on-' + g).checked){ el.textContent = 'off'; el.style.color = ''; return; }
    var r = margin(g, +val('cf-pr-' + g), fund ? +val('cf-po-' + g) : 0, del);
    el.innerHTML = '<b>' + r.pct + '%</b> (' + money(r.keep) + ')' + (r.pct < r.min ? ' · too low: max group share ' + money(r.max) : ' ✓');
    el.style.color = r.pct < r.min ? '#B91C1C' : '#15803D'; });
}
function shrink(file){ return new Promise(function(res, rej){ var u = URL.createObjectURL(file), im = new Image(); im.onload = function(){ var k = Math.min(1, 1400 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); res(c.toDataURL('image/jpeg', 0.88)); }; im.onerror = function(){ rej(new Error('not an image')); }; im.src = u; }); }
function keepForm(){ // remember what was typed before a re-render
  if (!$('cf')) return; var c = F.edit && F.edit !== 'new' ? cur() : null;
  F.draft = collect(); if (c) F.draft.id = c.id;
}
function collect(){
  var d = {type: val('cf-type'), brand: val('cf-brand'), org: val('cf-org'), title: val('cf-title'), story: val('cf-story'), goal: +val('cf-goal') || 0, ends: val('cf-ends'), delivery: val('cf-del'), side: val('cf-side'),
    colors: [].map.call(document.querySelectorAll('.cf-col:checked'), function(x){ return x.value; }), items: {}, contact: {name: val('cf-cn'), email: val('cf-ce'), phone: val('cf-cp')}, notes: val('cf-notes')};
  if ($('cf-off')) d.offline = +val('cf-off') || 0;
  ['tee','crew','hood'].forEach(function(g){ d.items[g] = {on: $('cf-on-' + g).checked, price: +val('cf-pr-' + g) || 0, payout: +val('cf-po-' + g) || 0}; });
  return d;
}
function cur(){ return ((F.d || {}).campaigns || []).filter(function(c){ return c.id === F.edit; })[0] || null; }
/* ---- list ---- */
function campCard(c){
  var p = c.public || {}, s = c.stats || {}, fund = c.type === 'fund', open = !p.closed;
  var sizes = {}; Object.keys(s.sizes || {}).forEach(function(k){ var a = k.split('|'); var row = (GN[a[0]] || a[0]) + ' · ' + (CN[a[1]] || a[1]); (sizes[row] = sizes[row] || {})[a[2]] = s.sizes[k]; });
  var st = !open ? '<span class="pill" style="background:#E5E7EB">closed</span>' : c.status === 'draft' ? '<span class="pill">draft</span>' : '<span class="pill st-shipped">live</span>';
  var mtxt = Object.keys(c.margins || {}).map(function(g){ return GN[g] + ' ' + c.margins[g].pct + '%'; }).join(' · ');
  return '<div class="card"><div class="row" style="align-items:flex-start;gap:12px">' +
    (c.imgs ? '<img src="../api/campaign.php?a=img&c=' + esc(c.id) + '&n=0&v=' + (c.updated || 0) + '" alt="" style="width:92px;height:92px;object-fit:cover;border-radius:10px;flex:0 0 auto">' : '') +
    '<div style="flex:1"><div class="row"><span class="big">' + esc(c.title) + ' ' + st + '</span><span class="big">' + (fund ? money(p.raised) + ' <span class="mute" style="font-size:14px">of ' + money(c.goal) + '</span>' : p.units + ' <span class="mute" style="font-size:14px">of ' + (c.goal || '—') + ' shirts</span>') + '</span></div>' +
    '<div class="mute">' + esc(c.org) + ' · ' + (fund ? 'Fundraiser' : 'Group order') + ' · closes ' + esc(day(c.ends)) + ' · ' + (c.delivery === 'group' ? 'delivered together' : 'shipped to each buyer') + ' · ' + esc(c.brand) + '</div>' +
    '<div style="height:10px;border-radius:99px;background:#EFE7D8;overflow:hidden;margin:8px 0"><i style="display:block;height:100%;width:' + (p.pct || 0) + '%;background:#C9A24E"></i></div>' +
    '<div class="mute"><b>' + (s.units || 0) + '</b> pieces · <b>' + (s.orders || 0) + '</b> orders · sales ' + money((s.sales || 0) / 100) + (fund ? ' · group share earned ' + money((s.raised || 0) / 100) + ' · paid out ' + money(c.paid_out || 0) + ' · <b style="color:' + (c.owed > 0 ? '#B45309' : 'inherit') + '">owed ' + money(c.owed) + '</b>' : '') + (mtxt ? ' · shop keeps ' + esc(mtxt) : '') + '</div></div></div>' +
    '<div class="row noprint" style="gap:6px;flex-wrap:wrap;justify-content:flex-start;margin-top:6px"><input readonly value="' + esc(c.url) + '" style="flex:1;min-width:220px" onclick="this.select()">' +
    '<button class="btn sm" onclick="TTGROW.copy(\'' + esc(c.id) + '\')">Copy link</button><a class="btn sm ghost" href="' + esc(c.url) + '" target="_blank" rel="noopener">Open page ↗</a>' +
    '<button class="btn sm ghost" onclick="TTGROW.kit(\'' + esc(c.id) + '\')">Launch message</button><button class="btn sm ghost" onclick="TTGROW.flyer(\'' + esc(c.id) + '\')">🖨 Flyer + QR</button><button class="btn sm ghost" onclick="TTGROW.edit(\'' + esc(c.id) + '\')">Edit</button>' +
    (open ? '<button class="btn sm ghost" onclick="TTGROW.status(\'' + esc(c.id) + '\',\'closed\')">Close &amp; print</button>' : '<button class="btn sm ghost" onclick="TTGROW.status(\'' + esc(c.id) + '\',\'open\')">Reopen</button>') +
    (fund ? '<button class="btn sm ghost" onclick="TTGROW.paid(\'' + esc(c.id) + '\')">Record payout</button>' : '') +
    (!s.units ? '<button class="btn sm red" onclick="TTGROW.del(\'' + esc(c.id) + '\')">Delete</button>' : '') + '</div>' +
    (Object.keys(sizes).length ? '<details style="margin-top:8px"' + (!open ? ' open' : '') + '><summary style="cursor:pointer;font-weight:700">Size totals' + (open ? ' (prints when you close the page)' : ' · ready to print') + '</summary><table style="margin-top:6px"><tr><th style="text-align:left">Item</th>' + SZ.map(function(z){ return '<th>' + z + '</th>'; }).join('') + '<th>Total</th></tr>' +
      Object.keys(sizes).sort().map(function(r){ var t = 0; return '<tr><td>' + esc(r) + '</td>' + SZ.map(function(z){ var v = sizes[r][z] || 0; t += v; return '<td style="text-align:center">' + (v || '·') + '</td>'; }).join('') + '<td style="text-align:center"><b>' + t + '</b></td></tr>'; }).join('') + '</table></details>' : '') +
    ((s.buyers || []).length ? '<details style="margin-top:6px"><summary style="cursor:pointer;font-weight:700">Buyers (' + s.buyers.length + ')</summary><table style="margin-top:6px">' + s.buyers.map(function(b){ return '<tr><td>' + esc(b.name) + '</td><td class="mute">' + esc(b.email) + '</td></tr>'; }).join('') + '</table></details>' : '') +
    (c.contact && (c.contact.name || c.contact.email || c.contact.phone) ? '<div class="mute" style="margin-top:6px">Organizer: ' + esc([c.contact.name, c.contact.email, c.contact.phone].filter(Boolean).join(' · ')) + '</div>' : '') +
    (c.notes ? '<div class="mute">Notes: ' + esc(c.notes) + '</div>' : '') + '</div>';
}
function fundHtml(){
  if (!F.d){ if (!F.loading) fload().then(rerender); return '<h2>Fundraisers &amp; group pages</h2><div class="empty">Loading…</div>'; }
  if (F.d.error) return '<h2>Fundraisers &amp; group pages</h2><div class="card err">' + esc(F.d.error) + '<br><span class="mute">If this says the page was not found, upload api/campaign.php.</span></div>';
  var L = F.d.campaigns || [], live = L.filter(function(c){ return !(c.public || {}).closed; });
  var raised = L.reduce(function(a, c){ return a + ((c.stats || {}).raised || 0) / 100; }, 0), owed = L.reduce(function(a, c){ return a + Math.max(0, c.owed || 0); }, 0), units = L.reduce(function(a, c){ return a + ((c.stats || {}).units || 0); }, 0);
  var h = '<h2>Fundraisers &amp; group pages</h2><p class="mute" style="margin-top:-6px">One link per church, school or team. Everyone picks their own size and pays by card. Fundraisers show a goal bar. Orders wait here (not in the print queue) until you close the page, then print in one batch.</p>' +
    '<div class="row" style="gap:10px;flex-wrap:wrap;margin-bottom:12px">' + [['Live pages', live.length], ['Pieces sold', units], ['Raised for groups', money(raised)], ['Payouts owed', money(owed)]].map(function(x){ return '<div class="card" style="margin:0;padding:12px 16px"><div class="mute">' + x[0] + '</div><div class="big">' + x[1] + '</div></div>'; }).join('') + '</div>';
  if (F.edit) h += formHtml(F.edit === 'new' ? null : cur());
  else h += '<button class="btn" onclick="TTGROW.edit(\'new\')">+ New fundraiser or group page</button>';
  h += L.length ? L.map(campCard).join('') : '<div class="empty">No pages yet. Make one for your next church, school or team call: it takes two minutes.</div>';
  return h;
}
function after(){
  if ($('cf')){
    if (F.draft){ var d = F.draft; F.draft = null;
      [['cf-type', d.type], ['cf-brand', d.brand], ['cf-org', d.org], ['cf-title', d.title], ['cf-story', d.story], ['cf-goal', d.goal || ''], ['cf-ends', d.ends], ['cf-del', d.delivery], ['cf-side', d.side], ['cf-cn', d.contact.name], ['cf-ce', d.contact.email], ['cf-cp', d.contact.phone], ['cf-notes', d.notes]].forEach(function(p){ if ($(p[0])) $(p[0]).value = p[1]; });
      if ($('cf-off') && d.offline != null) $('cf-off').value = d.offline;
      document.querySelectorAll('.cf-col').forEach(function(x){ x.checked = d.colors.indexOf(x.value) > -1; });
      ['tee','crew','hood'].forEach(function(g){ $('cf-on-' + g).checked = d.items[g].on; $('cf-pr-' + g).value = d.items[g].price; $('cf-po-' + g).value = d.items[g].payout; }); }
    mg();
  }
}
/* ---- actions ---- */
var G = {
  has: function(t){ return t === 'fund'; },
  html: function(t){ return t === 'fund' ? fundHtml() : ''; },
  bind: function(t){ if (t === 'fund'){ after(); fload(); } },
  mg: mg,
  edit: function(id){ F.edit = id; F.img = [null, null]; F.rm = [0, 0]; F.msg = ''; if (id !== 'new') F.pre = null; rerender(); setTimeout(function(){ var f = $('cf'); if (f) f.scrollIntoView({block: 'start'}); }, 30); },
  cancel: function(){ F.edit = null; F.pre = null; F.img = [null, null]; rerender(); },
  pic: function(inp, i){ var f = inp.files && inp.files[0]; if (!f) return; keepForm(); shrink(f).then(function(u){ F.img[i] = u; F.rm[i] = 0; rerender(); }, function(){ alert('That file is not a picture.'); }); },
  unpic: function(i){ keepForm(); F.img[i] = null; F.rm[i] = 1; rerender(); },
  save: function(){
    var d = collect(), c = F.edit !== 'new' ? cur() : null, body = {a: 'save', d: d};
    if (c) body.id = c.id;
    [0, 1].forEach(function(i){ if (F.img[i]) body['img' + i] = F.img[i]; if (F.rm[i]) body['rm' + i] = 1; });
    var m = $('cf-msg'); if (m){ m.textContent = 'Saving…'; m.style.color = ''; }
    api('campaign.php', body).then(function(r){
      if (r.error){ if (m){ m.textContent = r.error; m.style.color = '#B91C1C'; } return; }
      F.edit = null; F.pre = null; F.img = [null, null]; fload(true).then(function(){ rerender(); G.kit(r.id); });
    });
  },
  status: function(id, s){ if (s === 'closed' && !confirm('Close this page? Nobody can order after this, and every order on it moves to the print queue.')) return;
    api('campaign.php', {a: 'status', id: id, status: s}).then(function(r){ if (r.error) alert(r.error); fload(true).then(function(){ rerender(); if (window.TT && TT.go) TT.go('fund'); }); }); },
  paid: function(id){ var a = prompt('How much did you pay the group? (dollars)'); if (!a || !(+a > 0)) return; var n = prompt('Note (check number, Zelle, date…)', '') || '';
    api('campaign.php', {a: 'paid', id: id, amount: +a, note: n}).then(function(r){ if (r.error) alert(r.error); fload(true).then(rerender); }); },
  del: function(id){ if (!confirm('Delete this page? This cannot be undone.')) return; api('campaign.php', {a: 'delete', id: id}).then(function(r){ if (r.error) alert(r.error); fload(true).then(rerender); }); },
  copy: function(id){ var c = ((F.d || {}).campaigns || []).filter(function(x){ return x.id === id; })[0]; if (!c) return; try { navigator.clipboard.writeText(c.url).then(function(){ alert('Link copied:\n' + c.url); }); } catch(e){ prompt('Copy this link:', c.url); } },
  kit: function(id){
    var c = ((F.d || {}).campaigns || []).filter(function(x){ return x.id === id; })[0]; if (!c) return;
    var fund = c.type === 'fund', ends = c.ends ? day(c.ends) : 'soon';
    var t = (fund ? 'Help ' + c.org + ' reach our goal! ' : '') + 'Our ' + c.title + ' shirts are here. Pick your size and pay online in two minutes:\n' + c.url + '\n\n' +
      'Order by ' + ends + '. ' + (c.delivery === 'group' ? 'Everything is printed together and delivered to ' + c.org + ', so there is no shipping cost.' : 'Shirts ship to your door after the order closes.') +
      (fund ? ' Every shirt helps us reach our goal of $' + (+c.goal || 0).toLocaleString('en-US') + '.' : '') + '\n\nPlease share this with your family and friends. Thank you!';
    var w = window.open('', '_blank', 'width=640,height=640'); if (!w){ prompt('Copy this message:', t); return; }
    w.document.write('<title>Launch message</title><body style="font:16px system-ui;padding:20px;max-width:600px"><h2 style="margin-top:0">Send this to ' + esc((c.contact || {}).name || 'the organizer') + '</h2><p style="color:#666">Paste it into a text, email, church bulletin or Facebook post. Send it on launch day, at the halfway point and 2 days before it closes.</p><textarea style="width:100%;height:260px;font:15px system-ui;padding:10px" onclick="this.select()">' + esc(t) + '</textarea>' +
      ((c.contact || {}).email ? '<p><a href="mailto:' + esc(c.contact.email) + '?subject=' + encodeURIComponent('Your ' + c.title + ' page is live') + '&body=' + encodeURIComponent('Hi ' + ((c.contact.name || '').split(' ')[0] || 'there') + ',\n\nYour page is live! Here is a message you can send to your group:\n\n' + t + '\n\nDr. Robert D. Graham\nGrahams Global Fundraising Group\n855-979-6873 | 352-931-3768\nHelping People Help Themselves') + '">Email it to the organizer</a></p>' : '') + '</body>');
  },
  flyer: function(id){ var c = ((F.d || {}).campaigns || []).filter(function(x){ return x.id === id; })[0]; if (c && window.TTFLY) TTFLY.open(c); },
  /* print queue: hold orders whose page is still open */
  held: function(cid){ if (!cid) return false; var c = ((F.d || {}).campaigns || []).filter(function(x){ return x.id === cid; })[0]; return !!c && !(c.public || {}).closed; },
  heldCount: function(){ return F.heldN || 0; },
  /* Design Studio mockup -> new group page */
  fromStudio: function(jpg, meta){ F.edit = 'new'; F.img = [jpg, null]; F.rm = [0, 0]; F.pre = meta || {}; F.msg = 'Mockup added. Fill in the group details and tap Create page.'; var f = document.querySelector('#main iframe[data-stu]'); if (window.TT && TT.go) TT.go('fund'); },
  /* names & numbers from orders -> Design Studio roster */
  roster: function(el){ var r = []; try { r = JSON.parse(el.getAttribute('data-roster')); } catch(e){}
    window.TTROSTER_IN = r.map(function(x){ return x.n + ', ' + x.num; }).join('\n'); var f = document.querySelector('#main iframe[data-stu]'); if (f) f.remove(); if (window.TT && TT.go) TT.go('studio'); },
  /* reviews: photos need the desk password, so load them as blobs */
  rvPhotos: function(){ document.querySelectorAll('[data-rvph]').forEach(function(box){ if (box.dataset.done) return; box.dataset.done = 1;
    fetch('../api/reviews.php?photo=' + encodeURIComponent(box.dataset.rvph), {headers: {'X-TT-Key': key()}, cache: 'no-store'}).then(function(r){ return r.ok ? r.blob() : null; }).then(function(b){ if (b) box.innerHTML = '<img src="' + URL.createObjectURL(b) + '" alt="Customer photo" style="max-width:260px;max-height:260px;border-radius:10px;display:block;margin:6px 0">'; else box.textContent = 'Photo not found.'; }); }); },
  /* subscribers tab: designs people emailed to themselves */
  savedHtml: function(){
    if (!F.sv){ if (!F.svl){ F.svl = 1; api('save_design.php').then(function(d){ F.sv = d; F.svl = 0; var b = document.querySelector('nav button[data-t="subs"][aria-pressed="true"]'); if (b) rerender(); }); } return '<h2>Saved designs</h2><div class="empty">Loading…</div>'; }
    if (F.sv.error) return '<h2>Saved designs</h2><div class="card mute">' + esc(F.sv.error) + ' (upload api/save_design.php)</div>';
    var l = F.sv.designs || []; if (!l.length) return '<h2>Saved designs</h2><div class="empty">When shoppers tap "Email it to me" on a store, their designs show here. Follow up: they were close to buying.</div>';
    return '<h2>Saved designs (' + l.length + ')</h2><p class="mute" style="margin-top:-6px">Shoppers who emailed a design to themselves. A quick personal follow-up often turns these into orders.</p><div class="card"><table>' + l.slice(0, 100).map(function(x){ return '<tr><td><b>' + esc(x.desc) + '</b><br><span class="mute">' + esc(x.email) + ' · ' + esc(x.store) + (x.list ? ' · on email list' : '') + '</span></td><td class="r"><a class="btn sm ghost" href="' + esc(x.link) + '" target="_blank" rel="noopener">Open</a><a class="btn sm ghost" href="mailto:' + esc(x.email) + '?subject=' + encodeURIComponent('Your design: ' + x.desc) + '&body=' + encodeURIComponent('Hi!\n\nI saw you saved this design on our store:\n' + x.desc + '\n' + x.link + '\n\nAny questions I can answer? If you order today we print it the same business day.\n\nRobert') + '">Email</a></td></tr>'; }).join('') + '</table></div>';
  }
};
window.TTGROW = G;
// know which group pages are still open as soon as the desk has a password (the print queue uses it)
var tries = 0; (function boot(){ if (key()) fload(true).then(function(){ var b = document.querySelector('nav button[data-t="prod"][aria-pressed="true"]'); if (b) rerender(); }); else if (tries++ < 120) setTimeout(boot, 1000); })();
})();
