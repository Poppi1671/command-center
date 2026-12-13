window.TTSIDEL = window.TTSIDEL || function(s){ return ({chest:'LEFT CHEST', chestback:'LEFT CHEST + BACK'})[s] || String(s).toUpperCase(); };
/* Urban Canvas Command Center: Operations tabs (restored features).
   Blank stock: on-hand counts per product / color / size, low alerts, what open orders need,
   delivery receiving, automatic deduction when an order is marked Printed or Shipped.
   Ship: ready-to-ship list, tracking number + one tracking email, packing slip, label cost.
   Group leads: churches / schools / teams pipeline with follow-up dates, quick call logging and scripts.
   Tools: one page of links to every outside service, plus your own links.
   Automations: nightly backup, review request email, Monday money report (runs on desk visit + cron).
   Playbook: launch checklist (saved for every device, some items tick themselves), routines, key dates, rules. */
(function(){
var $ = function(id){ return document.getElementById(id); };
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function key(){ try { return sessionStorage.getItem('ttDesk') || ''; } catch(e){ return ''; } }
function api(path, body){
  var o = {method: body ? 'POST' : 'GET', headers: {'X-TT-Key': key()}, cache: 'no-store'};
  if (body){ o.headers['Content-Type'] = 'application/json'; o.body = JSON.stringify(body); }
  return fetch('../api/' + path, o).then(function(r){ return r.json().catch(function(){ return {error: 'Server error (' + r.status + ')'}; }); }).catch(function(){ return {error: 'Could not reach the server.'}; });
}
function rerender(){ if (window.TT && TT.go){ var b = document.querySelector('nav button[aria-pressed="true"]'); if (b) b.click(); } }
var CN = {black: 'Black', gray: 'Heather gray', white: 'White'};

/* ---------------- Blank stock ---------------- */
var K = {d: null, at: 0, loading: false, mode: 'count', open: {}};
function kload(force){
  if (K.loading) return K.p;
  if (!force && K.d && Date.now() - K.at < 60000) return Promise.resolve();
  K.loading = true;
  K.p = api('stock.php').then(function(d){ K.d = d; K.at = Date.now(); K.loading = false; badge(); });
  return K.p;
}
function cell(k){ var it = (K.d.items || {})[k] || {qty: 0, low: 0}; return {qty: +it.qty || 0, low: +it.low || 0, need: +((K.d.need || {})[k] || 0)}; }
function status(c){ if (c.need > c.qty) return 'short'; if (c.low && c.qty <= c.low) return 'low'; return 'ok'; }
function counts(){
  var low = [], short = [], total = 0;
  (K.d.catalog || []).forEach(function(p){ p.colors.forEach(function(col){ p.sizes.forEach(function(sz){
    var k = p.g + '|' + col + '|' + sz, c = cell(k), s = status(c); total += c.qty;
    var label = p.name + ' · ' + (CN[col] || col) + (sz !== 'ONE' ? ' · ' + sz : '');
    if (s === 'short') short.push({k: k, label: label, c: c}); else if (s === 'low') low.push({k: k, label: label, c: c});
  }); }); });
  return {low: low, short: short, total: total};
}
function badge(){ var b = $('n-stock'); if (!b || !K.d || K.d.error) return; var c = counts(), n = c.low.length + c.short.length; b.textContent = n; b.hidden = !n; }
function stockHtml(){
  if (!K.d){ if (!K.loading) kload().then(function(){ if (K.d) rerender(); }); return '<h2>Blank stock</h2><div class="empty">Loading stock…</div>'; }
  if (K.d.error) return '<h2>Blank stock</h2><div class="card err">' + esc(K.d.error) + '</div>';
  var C = counts(), recv = K.mode === 'recv';
  var h = '<h2>Blank stock</h2>' +
    '<div class="row" style="gap:10px;flex-wrap:wrap;margin-bottom:12px">' +
      '<div class="card" style="margin:0;padding:12px 16px"><div class="mute">Blanks on hand</div><div class="big">' + C.total + '</div></div>' +
      '<div class="card" style="margin:0;padding:12px 16px"><div class="mute">Short for open orders</div><div class="big' + (C.short.length ? ' neg' : '') + '">' + C.short.length + '</div></div>' +
      '<div class="card" style="margin:0;padding:12px 16px"><div class="mute">Low (at or under alert)</div><div class="big' + (C.low.length ? ' neg' : '') + '">' + C.low.length + '</div></div>' +
    '</div>';
  if (!K.d.since) h += '<div class="card" style="border-left:4px solid #C9A24E"><b>First time here:</b> type what you have on the shelf in each box, set "Alert when at or under" for each product, then press <b>Save counts</b>. From then on, every order you mark <b>Printed</b> or <b>Shipped</b> takes its blanks off automatically.</div>';
  if (C.short.length) h += '<div class="card err"><b>Buy before you can print these open orders:</b><br>' + C.short.map(function(x){ return esc(x.label) + ': have ' + x.c.qty + ', orders need ' + x.c.need + ' → <b>buy ' + (x.c.need - x.c.qty) + '</b>'; }).join('<br>') + '</div>';
  if (C.low.length) h += '<div class="card" style="border-left:4px solid #D61F26"><b>Running low (reorder):</b><br>' + C.low.map(function(x){ return esc(x.label) + ': ' + x.c.qty + ' left (alert at ' + x.c.low + ')'; }).join('<br>') + '</div>';
  h += '<div class="row noprint" style="gap:8px;flex-wrap:wrap;margin:6px 0 10px">' +
    '<button class="btn sm' + (recv ? ' ghost' : '') + '" onclick="TTOPS.kmode(\'count\')">Shelf count</button>' +
    '<button class="btn sm' + (recv ? '' : ' ghost') + '" onclick="TTOPS.kmode(\'recv\')">Receive a delivery</button>' +
    '<span class="mute" style="align-self:center">' + (recv ? 'Type how many came in. They are ADDED to what you have.' : 'Type the real number on your shelf. It REPLACES the count.') + '</span></div>';
  (K.d.catalog || []).forEach(function(p){
    var lowv = 0; p.colors.forEach(function(col){ p.sizes.forEach(function(sz){ lowv = Math.max(lowv, cell(p.g + '|' + col + '|' + sz).low); }); });
    var tot = 0, nd = 0; p.colors.forEach(function(col){ p.sizes.forEach(function(sz){ var c = cell(p.g + '|' + col + '|' + sz); tot += c.qty; nd += c.need; }); });
    h += '<div class="card"><div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><b style="font-size:1.05rem">' + esc(p.name) + '</b><span class="mute">' + tot + ' on hand' + (nd ? ' · open orders need ' + nd : '') + '</span>' +
      (recv ? '' : '<label class="mute" style="display:flex;align-items:center;gap:6px">Alert when at or under <input type="number" min="0" inputmode="numeric" data-low="' + p.g + '" value="' + lowv + '" style="width:70px"></label>') + '</div>' +
      '<div style="overflow-x:auto"><table style="min-width:' + (p.sizes.length > 2 ? 520 : 260) + 'px"><tr><th></th>' + p.sizes.map(function(s){ return '<th style="text-align:center">' + (s === 'ONE' ? 'Qty' : s) + '</th>'; }).join('') + '</tr>' +
      p.colors.map(function(col){
        return '<tr><td><b>' + (CN[col] || col) + '</b></td>' + p.sizes.map(function(sz){
          var k = p.g + '|' + col + '|' + sz, c = cell(k), s = status(c);
          var bg = s === 'short' ? '#F9D6D6' : s === 'low' ? '#FCE8C8' : '';
          return '<td style="text-align:center' + (bg ? ';background:' + bg : '') + '"><input type="number" min="0" inputmode="numeric" data-k="' + k + '" ' + (recv ? 'placeholder="+0"' : 'value="' + c.qty + '"') + ' style="width:64px;text-align:center">' +
            (recv ? '<div class="mute" style="font-size:.75rem">has ' + c.qty + '</div>' : (c.need ? '<div class="mute" style="font-size:.75rem">orders need ' + c.need + '</div>' : '')) + '</td>';
        }).join('') + '</tr>';
      }).join('') + '</table></div></div>';
  });
  h += '<div class="row noprint" style="gap:8px;flex-wrap:wrap"><input id="k-note" placeholder="' + (recv ? 'Note (e.g. Aviva Wholesale order)' : 'Note (optional)') + '" maxlength="80" style="flex:1;min-width:200px">' +
    '<button class="btn" onclick="TTOPS.ksave()">' + (recv ? 'Add delivery to stock' : 'Save counts') + '</button><button class="btn ghost" onclick="window.print()">Print shopping list</button><span id="k-msg" class="mute" style="align-self:center"></span></div>';
  h += '<div class="card"><b>Where to reorder</b><br><span class="mute">Blanks: Aviva Wholesale Florida (Orlando) · DTF transfers: Kingdom DTF · Mugs, tumblers, socks: your sublimation supplier. Rule of thumb: keep two weeks of your top 3 sizes on the shelf before running any ad.</span></div>';
  var log = K.d.log || [];
  if (log.length) h += '<h2>Stock history</h2><div class="card"><table>' + log.slice(0, 25).map(function(l){
    var p = l.k.split('|'), name = ((K.d.catalog || []).filter(function(x){ return x.g === p[0]; })[0] || {}).name || p[0];
    return '<tr><td class="mute" style="white-space:nowrap">' + new Date(l.at * 1000).toLocaleString('en-US', {month:'short', day:'numeric', hour:'numeric', minute:'2-digit'}) + '</td><td>' + esc(name + ' · ' + (CN[p[1]] || p[1]) + (p[2] !== 'ONE' ? ' · ' + p[2] : '')) + '</td><td class="r"><b class="' + (l.d < 0 ? 'neg' : 'pos') + '">' + (l.d > 0 ? '+' : '') + l.d + '</b></td><td class="mute">' + esc(l.why) + '</td></tr>';
  }).join('') + '</table></div>';
  return h;
}
function ksave(){
  var recv = K.mode === 'recv', rows = [], lows = {};
  [].forEach.call(document.querySelectorAll('input[data-low]'), function(i){ lows[i.dataset.low] = i.value === '' ? 0 : +i.value; });
  [].forEach.call(document.querySelectorAll('input[data-k]'), function(i){
    var k = i.dataset.k, g = k.split('|')[0];
    if (recv){ var a = parseInt(i.value, 10); if (a) rows.push({k: k, add: a}); }
    else rows.push({k: k, qty: i.value === '' ? 0 : +i.value, low: lows[g] != null ? lows[g] : cell(k).low});
  });
  if (recv && !rows.length){ $('k-msg').textContent = 'Type how many came in first.'; return; }
  $('k-msg').textContent = 'Saving…';
  api('stock.php', {action: recv ? 'receive' : 'save', rows: rows, note: ($('k-note') || {}).value || ''}).then(function(d){
    if (d.error){ $('k-msg').textContent = d.error; return; }
    K.mode = 'count'; kload(true).then(function(){ rerender(); var m = $('k-msg'); if (m) m.textContent = 'Saved ✓'; });
  });
}

/* ---------------- Ship (tracking emails) ---------------- */
var GN = {tee: 'T-shirt', crew: 'Crewneck', hood: 'Hoodie', xhood: 'Exclusive Hoodie (Tapstitch)', xcrew: 'Exclusive Crewneck (Tapstitch)', xtee: 'Exclusive Tee (Tapstitch)', xpant: 'Exclusive Sweatpants (Tapstitch)', hat: 'Dad hat', mug: 'Mug', tum: 'Tumbler', tote: 'Tote', jog: 'Joggers', sock: 'Crew socks'};
var S = {o: null, sh: null, at: 0, loading: false, focus: ''};
function sload(force){
  if (S.loading) return S.p;
  if (!force && S.o && Date.now() - S.at < 60000) return Promise.resolve();
  S.loading = true;
  S.p = Promise.all([api('orders.php'), api('ship.php')]).then(function(r){ S.o = r[0]; S.sh = (r[1] && r[1].shipments) || {}; S.at = Date.now(); S.loading = false; sbadge(); });
  return S.p;
}
function sorders(){ return ((S.o && S.o.orders) || []).filter(function(o){ return !o.test; }); }
function sbadge(){ var b = $('n-ship'); if (!b || !S.o) return; var n = sorders().filter(function(o){ return o.status === 'printed'; }).length; b.textContent = n; b.hidden = !n; }
function adLines(a){ if (!a) return []; var ad = a.address || a; return [a.name, ad.line1, ad.line2, [[ad.city, ad.state].filter(Boolean).join(', '), ad.postal_code].filter(Boolean).join(' ')].filter(Boolean); }
function itemsOf(o){ var its = ((o.cart && o.cart.items) || []).slice(); if (o.free_mug) its.push({g: 'mug', qty: 1, w: 'FREE MUG'}); return its; }
function itemLine(i){ return (/^x(hood|crew|tee|pant)$/.test(i.g || '') ? '🚚 TAPSTITCH ORDER (do not press) · ' : '') + (i.qty || 1) + '× ' + [i.w, i.r].filter(Boolean).join(' ') + ' · ' + [GN[i.g] || i.g, i.color, i.size].filter(Boolean).join(' · ') + (i.side ? ' · ' + TTSIDEL(i.side) + ' PRINT' : '') + (i.g !== 'tum' ? ' · ' + ({std:'AS STORE',dist:'DISTRESSED',reg:'REGULAR (CLEAN)'})[i.ps || 'std'] + ' STYLE' : ''); }
function trackUrl(c, n){ n = encodeURIComponent(n || ''); return c === 'UPS' ? 'https://www.ups.com/track?tracknum=' + n : c === 'FedEx' ? 'https://www.fedex.com/fedextrack/?trknbr=' + n : c === 'DHL' ? 'https://www.dhl.com/us-en/home/tracking.html?tracking-id=' + n : 'https://tools.usps.com/go/TrackConfirmAction?tLabels=' + n; }
function guessCarrier(n){ n = (n || '').replace(/\s/g, '').toUpperCase(); if (/^1Z/.test(n)) return 'UPS'; if (/^\d{12}$|^\d{15}$/.test(n)) return 'FedEx'; return 'USPS'; }
function shipCard(o){
  var id = esc(o.key), f = S.focus === o.key;
  return '<div class="card" id="sc-' + id + '"' + (f ? ' style="outline:3px solid #C9A24E"' : '') + '><div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:6px"><b class="big">' + esc(o.name || 'Customer') + '</b><span class="mute">' + new Date((o.created || 0) * 1000).toLocaleDateString('en-US', {month: 'short', day: 'numeric'}) + ' · ' + esc(o.store || '') + ' · #' + esc(String(o.key).slice(-8)) + '</span></div>' +
    '<div class="row" style="gap:16px;flex-wrap:wrap;align-items:flex-start"><div style="flex:1;min-width:220px"><div class="mute">Ship to</div><b>' + adLines(o.ship_to).map(esc).join('<br>') + '</b>' + (o.phone ? '<div class="mute">' + esc(o.phone) + '</div>' : '') + '<div class="mute">' + esc(o.email || '') + '</div></div>' +
    '<div style="flex:1.4;min-width:240px"><div class="mute">In the box</div>' + itemsOf(o).map(function(i){ return '<div>' + esc(itemLine(i)) + '</div>'; }).join('') + '</div></div>' +
    '<div class="row noprint" style="gap:8px;flex-wrap:wrap;margin-top:10px">' +
      '<select id="sc-c-' + id + '" style="width:auto">' + ['USPS', 'UPS', 'FedEx', 'DHL', 'Hand delivered'].map(function(c){ return '<option>' + c + '</option>'; }).join('') + '</select>' +
      '<input id="sc-t-' + id + '" placeholder="Paste tracking number" style="flex:1;min-width:200px" oninput="TTOPS.sguess(\'' + id + '\')">' +
      '<input id="sc-l-' + id + '" type="number" step="0.01" min="0" inputmode="decimal" placeholder="Label $ (optional)" style="width:150px">' +
    '</div><div class="row noprint" style="gap:8px;flex-wrap:wrap;margin-top:8px;align-items:center">' +
      '<label style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="sc-e-' + id + '" checked> Email the customer their tracking</label>' +
      '<button class="btn" onclick="TTOPS.ship(\'' + id + '\')">Mark shipped</button>' +
      '<button class="btn sm ghost" onclick="TTOPS.spreview(\'' + id + '\')">Preview email</button>' +
      '<button class="btn sm ghost" onclick="TTOPS.slip(\'' + id + '\')">Packing slip 4×6</button>' +
      '<button class="btn sm ghost" onclick="TTOPS.scopy(\'' + id + '\')">Copy address</button>' +
      '<a class="btn sm ghost" href="https://ship.pirateship.com/" target="_blank" rel="noopener">Buy label (Pirate Ship) ↗</a>' +
      '<span class="mute" id="sc-m-' + id + '"></span></div><pre id="sc-p-' + id + '" class="mute" hidden style="white-space:pre-wrap;background:#F6F2EA;padding:10px;border-radius:8px;margin-top:8px"></pre></div>';
}
function shipHtml(){
  if (!S.o){ if (!S.loading) sload().then(function(){ if (S.o) rerender(); }); return '<h2>Ship</h2><div class="empty">Loading orders…</div>'; }
  if (S.o.error) return '<h2>Ship</h2><div class="card err">' + esc(S.o.error) + '</div>';
  var all = sorders(), ready = all.filter(function(o){ return o.status === 'printed'; }), pressing = all.filter(function(o){ return o.status === 'new' || o.status === 'approved'; });
  var shipped = all.filter(function(o){ return o.status === 'shipped' || o.status === 'archived'; }).filter(function(o){ return S.sh[o.key]; }).sort(function(a, b){ return (S.sh[b.key].updated || 0) - (S.sh[a.key].updated || 0); });
  if (S.focus){ var fo = all.filter(function(o){ return o.key === S.focus; })[0]; if (fo && ready.indexOf(fo) < 0 && fo.status !== 'shipped' && fo.status !== 'archived') ready.unshift(fo); }
  var h = '<h2>Ship</h2><p class="mute" style="margin-top:-6px">Buy the postage on Pirate Ship (or USPS), paste the tracking number here and press <b>Mark shipped</b>. The customer gets ONE tracking email from support@, the order moves to Shipped, its blanks come off Blank stock, and the label cost goes into your profit.</p>';
  h += '<h2>Ready to ship <span class="mute">(' + ready.length + ')</span></h2>' + (ready.length ? ready.map(shipCard).join('') : '<div class="empty">Nothing waiting. Orders show up here after you press <b>Mark printed</b> in Orders.</div>');
  if (pressing.length) h += '<p class="mute">Still being pressed: ' + pressing.length + ' order' + (pressing.length > 1 ? 's' : '') + ' (New / OK\'d). <a href="#" onclick="TT.go(\'prod\');return false">Open the Print queue</a></p>';
  if (shipped.length) h += '<h2>Shipped</h2><div class="card"><table>' + shipped.slice(0, 20).map(function(o){ var s = S.sh[o.key];
    return '<tr><td>' + esc(o.name || '') + '<br><span class="mute">' + new Date((s.updated || s.at) * 1000).toLocaleDateString('en-US', {month: 'short', day: 'numeric'}) + '</span></td><td>' + esc(s.carrier) + (s.tracking ? '<br><a href="' + trackUrl(s.carrier, s.tracking) + '" target="_blank" rel="noopener">' + esc(s.tracking) + ' ↗</a>' : '') + '</td><td>' + (s.emailed_at ? '<span class="pos">✓ emailed</span>' : '<span class="mute">not emailed</span>') + '</td><td class="r noprint">' + (s.tracking && s.carrier !== 'Hand delivered' ? '<button class="btn sm ghost" onclick="TTOPS.sresend(\'' + esc(o.key) + '\')">' + (s.emailed_at ? 'Resend' : 'Send') + ' email</button>' : '') + '</td></tr>'; }).join('') + '</table></div>';
  return h;
}
function sfind(id){ return sorders().filter(function(o){ return o.key === id; })[0]; }
function sval(id){ return {carrier: $('sc-c-' + id).value, tracking: $('sc-t-' + id).value.trim(), label: $('sc-l-' + id).value, notify: $('sc-e-' + id).checked}; }
function ship(id){
  var v = sval(id), msg = $('sc-m-' + id);
  if (v.carrier !== 'Hand delivered' && v.tracking.replace(/[^A-Za-z0-9]/g, '').length < 8){ msg.textContent = 'Paste the full tracking number first.'; return; }
  msg.textContent = 'Saving…';
  api('ship.php', {id: id, carrier: v.carrier, tracking: v.tracking, label: v.label === '' ? null : +v.label, notify: v.notify}).then(function(d){
    if (d.error){ msg.textContent = d.error; return; }
    var t = 'Shipped ✓' + (d.emailed ? ' · tracking email sent' : d.already_emailed ? ' · customer was already emailed' : '') + (d.mail_error ? ' · ' + d.mail_error : '');
    S.focus = ''; K.at = 0; sload(true).then(function(){ rerender(); var top = document.querySelector('main h2'); if (top) { var n = document.createElement('div'); n.className = 'card'; n.style.borderLeft = '4px solid #22C55E'; n.textContent = t; top.parentNode.insertBefore(n, top.nextSibling); } });
    if (window.TT && TT.reload) TT.reload();
  });
}
function spreview(id){
  var v = sval(id), p = $('sc-p-' + id);
  api('ship.php', {action: 'preview', id: id, carrier: v.carrier, tracking: v.tracking}).then(function(d){ p.hidden = false; p.textContent = d.error ? d.error : 'To: ' + d.to + '\nSubject: ' + d.subject + '\n\n' + d.body; });
}
function sresend(id){
  var s = S.sh[id]; if (!s || !confirm('Email the tracking to this customer again?')) return;
  api('ship.php', {action: 'resend', id: id, carrier: s.carrier, tracking: s.tracking}).then(function(d){ alert(d.error || (d.emailed ? 'Tracking email sent.' : (d.mail_error || 'Not sent.'))); sload(true).then(rerender); });
}
function scopy(id){ var o = sfind(id); if (!o) return; var t = adLines(o.ship_to).join('\n'); try { navigator.clipboard.writeText(t); $('sc-m-' + id).textContent = 'Address copied ✓'; } catch(e){ prompt('Copy the address:', t); } }
function sguess(id){ var t = $('sc-t-' + id).value, c = $('sc-c-' + id); if (t.length > 9 && c.value !== 'Hand delivered') c.value = guessCarrier(t); }
function slip(id){
  var o = sfind(id); if (!o) return;
  var brand = (o.store && o.store !== 'Threaded Truths') ? o.store : 'Urban Canvas Co.';
  var w = window.open('', '_blank', 'width=520,height=760'); if (!w) return alert('Allow pop-ups to print the slip.');
  w.document.write('<!doctype html><html><head><meta charset="utf-8"><title>Packing slip</title><style>@page{size:4in 6in;margin:.2in}body{font:12px/1.35 Arial,sans-serif;color:#111;width:3.6in;margin:0 auto}h1{font-size:16px;margin:0 0 2px;letter-spacing:.04em}.m{color:#555;font-size:10px}.b{border:2px solid #111;border-radius:6px;padding:8px;margin:8px 0}.it{border-bottom:1px dashed #aaa;padding:4px 0}.t{margin-top:10px;font-size:11px;text-align:center}button{margin-top:10px}@media print{button{display:none}}</style></head><body>' +
    '<h1>' + esc(brand.toUpperCase()) + '</h1><div class="m">Order #' + esc(String(o.key).slice(-8)) + ' · ' + new Date((o.created || 0) * 1000).toLocaleDateString('en-US') + '</div>' +
    '<div class="b"><div class="m">SHIP TO</div><b style="font-size:14px">' + adLines(o.ship_to).map(esc).join('<br>') + '</b></div>' +
    '<div class="m">IN THIS BOX</div>' + itemsOf(o).map(function(i){ return '<div class="it">☐ ' + esc(itemLine(i)) + '</div>'; }).join('') +
    '<div class="t"><b>Pressed by hand, one at a time.</b><br>Thank you for wearing the truth.<br>Questions: support@threadedtruthsapparelco.com<br>Love it? A quick review helps a small shop more than you know.</div>' +
    '<button onclick="print()">Print</button></body></html>');
  w.document.close();
}
function shipOpen(id){ S.focus = id || ''; S.at = 0; if (window.TT && TT.go) TT.go('ship'); }

/* ---------------- Group leads ---------------- */
var L = {d: null, at: 0, loading: false, f: 'due', q: '', edit: ''};
var STG = {new: 'New', contacted: 'Contacted', interested: 'Interested', quote: 'Quote sent', won: 'Won', lost: 'Lost'};
var STC = {new: '#E9E3D6', contacted: '#DCE8F5', interested: '#FCEFC7', quote: '#F3DDF0', won: '#D6F5DF', lost: '#EEE'};
function lload(force){
  if (L.loading) return L.p;
  if (!force && L.d && Date.now() - L.at < 60000) return Promise.resolve();
  L.loading = true;
  L.p = api('leads.php').then(function(d){ L.d = d; L.at = Date.now(); L.loading = false; lbadge(); });
  return L.p;
}
function today(n){ var d = new Date(); d.setDate(d.getDate() + (n || 0)); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
function lopen(x){ return !x.archived && x.stage !== 'won' && x.stage !== 'lost'; }
function ldue(x){ return lopen(x) && x.next && x.next <= today(); }
function lbadge(){ var b = $('n-leads'); if (!b || !L.d || L.d.error) return; var n = (L.d.leads || []).filter(ldue).length; b.textContent = n; b.hidden = !n; }
function lfmt(dt){ if (!dt) return ''; var p = dt.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString('en-US', {weekday: 'short', month: 'short', day: 'numeric'}); }
function lform(x){
  x = x || {}; var e = !!x.id;
  return '<details class="card noprint" id="lf"' + (e || !(L.d.leads || []).length ? ' open' : '') + '><summary style="cursor:pointer"><b>' + (e ? 'Edit lead: ' + esc(x.org) : '+ Add a lead') + '</b></summary>' +
    '<div class="row" style="gap:8px;flex-wrap:wrap;margin-top:10px">' +
    '<input id="lf-org" placeholder="Organization (e.g. New Hope Church)" value="' + esc(x.org || '') + '" style="flex:2;min-width:220px">' +
    '<select id="lf-type" style="width:auto">' + (L.d.types || []).map(function(t){ return '<option' + (t === x.type ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('') + '</select>' +
    '<input id="lf-contact" placeholder="Contact person" value="' + esc(x.contact || '') + '" style="flex:1;min-width:160px">' +
    '<input id="lf-phone" placeholder="Phone" inputmode="tel" value="' + esc(x.phone || '') + '" style="flex:1;min-width:140px">' +
    '<input id="lf-email" placeholder="Email" inputmode="email" value="' + esc(x.email || '') + '" style="flex:1;min-width:180px">' +
    '<input id="lf-city" placeholder="City" value="' + esc(x.city || '') + '" style="flex:1;min-width:120px">' +
    '<input id="lf-qty" type="number" min="0" inputmode="numeric" placeholder="Est. pieces" value="' + (x.qty || '') + '" style="width:120px">' +
    '<label class="mute" style="display:flex;gap:6px;align-items:center">Follow up <input id="lf-next" type="date" value="' + esc(e ? (x.next || '') : today()) + '" style="width:auto"></label>' +
    '</div><textarea id="lf-note" rows="2" placeholder="' + (e ? 'Add a note (optional)' : 'First note: who referred them, what they need, event date…') + '" style="width:100%;margin-top:8px"></textarea>' +
    '<div class="row" style="gap:8px;margin-top:8px"><button class="btn" onclick="TTOPS.lsave()">' + (e ? 'Save changes' : 'Add lead') + '</button>' + (e ? '<button class="btn ghost" onclick="TTOPS.ledit(\'\')">Cancel</button>' : '') + '<span class="mute" id="lf-m" style="align-self:center"></span></div></details>';
}
function lcard(x){
  var id = esc(x.id), last = (x.notes || []).slice(-2).reverse(), od = ldue(x) && x.next < today();
  return '<div class="card" style="border-left:5px solid ' + (STC[x.stage] || '#ddd') + '"><div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:6px">' +
    '<div><b class="big">' + esc(x.org) + '</b> <span class="pill">' + esc(x.type || '') + '</span>' + (x.city ? ' <span class="mute">' + esc(x.city) + '</span>' : '') + (x.qty ? ' <span class="mute">· ~' + x.qty + ' pcs</span>' : '') + (x.archived ? ' <span class="pill">archived</span>' : '') + '</div>' +
    '<select onchange="TTOPS.lstage(\'' + id + '\',this.value)" style="width:auto;background:' + (STC[x.stage] || '#fff') + '">' + Object.keys(STG).map(function(k){ return '<option value="' + k + '"' + (k === x.stage ? ' selected' : '') + '>' + STG[k] + '</option>'; }).join('') + '</select></div>' +
    '<div class="mute" style="margin:4px 0">' + [x.contact ? esc(x.contact) : '', x.phone ? '<a href="tel:' + esc(x.phone.replace(/[^0-9+]/g, '')) + '">' + esc(x.phone) + '</a>' : '', x.email ? '<a href="mailto:' + esc(x.email) + '">' + esc(x.email) + '</a>' : ''].filter(Boolean).join(' · ') + '</div>' +
    (lopen(x) ? '<div class="row" style="gap:8px;flex-wrap:wrap;align-items:center"><span class="' + (od ? 'neg' : 'mute') + '"><b>' + (x.next ? (od ? 'Overdue: ' : x.next === today() ? 'Follow up TODAY · ' : 'Next: ') + lfmt(x.next) : 'No follow-up set') + '</b></span>' +
      '<input type="date" value="' + esc(x.next || '') + '" onchange="TTOPS.lnext(\'' + id + '\',this.value)" style="width:auto"></div>' : '') +
    (last.length ? '<div style="margin-top:6px">' + last.map(function(n){ return '<div><span class="mute">' + new Date(n.at * 1000).toLocaleDateString('en-US', {month: 'short', day: 'numeric'}) + ':</span> ' + esc(n.text) + '</div>'; }).join('') + ((x.notes || []).length > 2 ? '<div class="mute">+' + ((x.notes || []).length - 2) + ' earlier notes</div>' : '') + '</div>' : '') +
    '<div class="row noprint" style="gap:6px;flex-wrap:wrap;margin-top:8px">' +
      (lopen(x) ? '<button class="btn sm" onclick="TTOPS.lquick(\'' + id + '\',\'Called and talked\',3)">Talked · follow up in 3 days</button><button class="btn sm ghost" onclick="TTOPS.lquick(\'' + id + '\',\'Left voicemail\',2)">Voicemail · try in 2 days</button><button class="btn sm ghost" onclick="TTOPS.lquick(\'' + id + '\',\'Sent email / text\',3)">Emailed/texted · 3 days</button>' : '') +
      '<input id="ln-' + id + '" placeholder="Add a note…" style="flex:1;min-width:180px" onkeydown="if(event.key===\'Enter\')TTOPS.lnote(\'' + id + '\')"><button class="btn sm ghost" onclick="TTOPS.lnote(\'' + id + '\')">Save note</button>' +
      '<button class="btn sm ghost" onclick="TTOPS.ledit(\'' + id + '\')">Edit</button><button class="btn sm ghost" onclick="TTOPS.larch(\'' + id + '\')">' + (x.archived ? 'Restore' : 'Archive') + '</button></div></div>';
}
var LSCRIPTS = [
  ['Phone call', "Hi, this is Robert with Urban Canvas Co. here in Davenport. I help churches, schools and teams get custom shirts and hoodies for their group, pressed by hand right here in Florida. Who would be the best person to talk to about shirts for your next event or fundraiser?\n\n(When you reach them:) We do everything from one word and a Bible verse to your own logo. Group prices start at 12 pieces, mixed sizes and colors count together, and you see a free mockup before anything is printed. What do you have coming up in the next couple of months?"],
  ['Voicemail', "Hi, this is Robert with Urban Canvas Co. in Davenport. I make custom shirts and hoodies for churches, schools and teams, pressed by hand right here in Florida, with group prices starting at 12 pieces. I would love to send you a free mockup for your next event. You can reach me at 352-931-3768. Again, Robert, 352-931-3768. Have a blessed day."],
  ['Follow-up text', "Hi {name}, this is Robert with Urban Canvas Co.. Following up on custom shirts for {org}. Happy to send a free mockup with your name or logo, no obligation. Group pricing starts at 12 pieces. Want me to put one together this week?"],
  ['Email', "Subject: Free shirt mockup for {org}\n\nHi {name},\n\nI'm Robert with Urban Canvas Co. in Davenport, FL. We press custom shirts, hoodies, hats, mugs and totes by hand for churches, schools, teams and community groups.\n\nI'd love to make {org} a free mockup for your next event, outreach or fundraiser. Group prices start at 12 pieces, mixed sizes and colors count together, and you approve the design before anything is printed.\n\nWould you like me to send a couple of design ideas this week?\n\nBlessings,\nRobert\nUrban Canvas Co.\n352-931-3768 · support@threadedtruthsapparelco.com"]
];
function leadsHtml(){
  if (!L.d){ if (!L.loading) lload().then(function(){ if (L.d) rerender(); }); return '<h2>Group leads</h2><div class="empty">Loading leads…</div>'; }
  if (L.d.error) return '<h2>Group leads</h2><div class="card err">' + esc(L.d.error) + '</div>';
  var all = L.d.leads || [], open = all.filter(lopen), due = all.filter(ldue), hot = open.filter(function(x){ return x.stage === 'interested' || x.stage === 'quote'; }), won = all.filter(function(x){ return x.stage === 'won' && !x.archived; });
  var pcs = hot.reduce(function(a, x){ return a + (+x.qty || 0); }, 0);
  var h = '<h2>Group leads</h2><p class="mute" style="margin-top:-6px">Churches, schools, teams and groups for group and fundraiser orders. Goal: 5 calls a day, follow up in 3 days, every lead gets a next date.</p>' +
    '<div class="row" style="gap:10px;flex-wrap:wrap;margin-bottom:12px">' +
    [['Follow up today', due.length, due.length ? 'neg' : ''], ['Open leads', open.length, ''], ['Interested / quoted', hot.length + (pcs ? ' · ~' + pcs + ' pcs' : ''), ''], ['Won', won.length, won.length ? 'pos' : '']].map(function(c){ return '<div class="card" style="margin:0;padding:12px 16px"><div class="mute">' + c[0] + '</div><div class="big ' + c[2] + '">' + c[1] + '</div></div>'; }).join('') + '</div>';
  h += lform(L.edit ? all.filter(function(x){ return x.id === L.edit; })[0] : null);
  var F = [['due', 'Follow-ups due (' + due.length + ')'], ['open', 'All open'], ['hot', 'Interested / quoted'], ['won', 'Won'], ['lost', 'Lost'], ['arch', 'Archived']];
  h += '<div class="row noprint" style="gap:6px;flex-wrap:wrap;margin:8px 0">' + F.map(function(f){ return '<button class="btn sm' + (L.f === f[0] ? '' : ' ghost') + '" onclick="TTOPS.lfilter(\'' + f[0] + '\')">' + f[1] + '</button>'; }).join('') +
    '<input placeholder="Search name, city, contact…" value="' + esc(L.q) + '" oninput="TTOPS.lsearch(this.value)" style="flex:1;min-width:180px"></div>';
  var list = all.filter(function(x){
    var ok = L.f === 'due' ? ldue(x) : L.f === 'open' ? lopen(x) : L.f === 'hot' ? lopen(x) && (x.stage === 'interested' || x.stage === 'quote') : L.f === 'won' ? x.stage === 'won' && !x.archived : L.f === 'lost' ? x.stage === 'lost' && !x.archived : !!x.archived;
    if (ok && L.q){ var s = (x.org + ' ' + (x.city || '') + ' ' + (x.contact || '') + ' ' + (x.type || '')).toLowerCase(); ok = s.indexOf(L.q.toLowerCase()) > -1; }
    return ok;
  }).sort(function(a, b){ return (a.next || '9999') < (b.next || '9999') ? -1 : (a.next || '9999') > (b.next || '9999') ? 1 : (b.updated || 0) - (a.updated || 0); });
  h += '<div id="l-list">' + (list.length ? list.map(lcard).join('') : '<div class="empty">' + (L.f === 'due' ? 'No follow-ups due. ' + (open.length ? 'Nice work.' : 'Add your first 5 leads above: churches, schools, teams near Davenport.') : 'Nothing here.') + '</div>') + '</div>';
  h += '<h2>Scripts</h2><p class="mute" style="margin-top:-6px">Copy, then replace {name} and {org} with the real names before you send.</p>' + LSCRIPTS.map(function(s, i){ return '<div class="card"><div class="row" style="justify-content:space-between"><b>' + s[0] + '</b><button class="btn sm ghost" onclick="TTOPS.lcopy(' + i + ')">Copy</button></div><pre style="white-space:pre-wrap;font:inherit;margin:6px 0 0">' + esc(s[1]) + '</pre></div>'; }).join('');
  return h;
}
function lpost(body, keepForm){ return api('leads.php', body).then(function(d){ if (d.error){ alert(d.error); return d; } return lload(true).then(function(){ rerender(); return d; }); }); }
function lsave(){
  var v = function(i){ var e = $('lf-' + i); return e ? e.value : ''; };
  if (!v('org').trim()){ $('lf-m').textContent = 'Type the organization name.'; return; }
  $('lf-m').textContent = 'Saving…';
  lpost({action: 'save', id: L.edit, org: v('org'), type: v('type'), contact: v('contact'), phone: v('phone'), email: v('email'), city: v('city'), qty: v('qty'), next: v('next'), note: v('note')}).then(function(d){ if (d && !d.error){ L.edit = ''; if (L.f !== 'open' && L.f !== 'due') L.f = 'open'; rerender(); } });
}
function lquick(id, txt, days){ lpost({action: 'note', id: id, text: txt, next: today(days), contacted: 1}); }
function lnote(id){ var e = $('ln-' + id); if (!e || !e.value.trim()) return; lpost({action: 'note', id: id, text: e.value.trim()}); }
function lcopy(i){ var t = LSCRIPTS[i][1]; try { navigator.clipboard.writeText(t); alert('Copied. Replace {name} and {org} before sending.'); } catch(e){ prompt('Copy:', t); } }

/* ---------------- Tools ---------------- */
var TOOLS = [
  ['Money', [['Stripe dashboard', 'https://dashboard.stripe.com/'], ['Stripe payments', 'https://dashboard.stripe.com/payments'], ['Stripe payouts', 'https://dashboard.stripe.com/payouts'], ['Stripe refunds & disputes', 'https://dashboard.stripe.com/disputes']]],
  ['Website & email', [['Threaded Truths store', '../'], ['Custom design page', '../custom/'], ['Hostinger hPanel', 'https://hpanel.hostinger.com/'], ['Business email (support@)', 'https://mail.hostinger.com/'], ['Gmail', 'https://mail.google.com/']]],
  ['Shipping', [['Pirate Ship (buy labels)', 'https://ship.pirateship.com/'], ['USPS tracking', 'https://tools.usps.com/go/TrackConfirmAction_input'], ['USPS free pickup', 'https://tools.usps.com/schedule-pickup-steps.htm']]],
  ['Supplies', [['Aviva Wholesale (Orlando)', 'https://www.google.com/maps/search/Aviva+Wholesale+Orlando+FL'], ['Kingdom DTF', 'https://www.google.com/search?q=Kingdom+DTF+transfers'], ['Printify (backup printing)', 'https://printify.com/app/']]],
  ['Marketing & trends', [['Meta Business Suite', 'https://business.facebook.com/'], ['Meta Ads Manager', 'https://adsmanager.facebook.com/'], ['TikTok Ads', 'https://ads.tiktok.com/'], ['Google Trends (US)', 'https://trends.google.com/trending?geo=US'], ['Pinterest Trends', 'https://trends.pinterest.com/'], ['Canva', 'https://www.canva.com/']]],
  ['Taxes & business', [['Florida Dept. of Revenue (sales tax)', 'https://floridarevenue.com/'], ['Florida Sunbiz', 'https://dos.fl.gov/sunbiz/'], ['IRS small business', 'https://www.irs.gov/businesses/small-businesses-self-employed']]],
  ['Claude', [['Q-4 POD Money Mastery project', 'https://claude.ai/project/01a0e13d-8ea6-731b-b7fd-422465a03106']]]
];
function myLinks(){ try { return JSON.parse(localStorage.getItem('ttMyLinks') || '[]'); } catch(e){ return []; } }
function toolsHtml(){
  var mine = myLinks();
  var h = '<h2>Tools</h2><p class="mute" style="margin-top:-6px">Every site you run the business from, one tap away. Links open in a new tab.</p>';
  var groups = TOOLS.concat(mine.length ? [['My links', mine]] : []);
  h += '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:12px">' + groups.map(function(g){
    return '<div class="card" style="margin:0"><b>' + esc(g[0]) + '</b>' + g[1].map(function(l, i){
      return '<div class="row" style="justify-content:space-between;align-items:center;margin-top:8px"><a href="' + esc(l[1]) + '" target="_blank" rel="noopener" style="font-weight:600">' + esc(l[0]) + ' ↗</a>' + (g[0] === 'My links' ? '<button class="btn sm ghost" onclick="TTOPS.tdel(' + i + ')" title="Remove">×</button>' : '') + '</div>';
    }).join('') + '</div>';
  }).join('') + '</div>';
  h += '<div class="card noprint"><b>Add your own link</b> <span class="mute">(saved on this computer)</span><div class="row" style="gap:8px;flex-wrap:wrap;margin-top:8px"><input id="t-n" placeholder="Name (e.g. Heat press supplier)" style="flex:1;min-width:180px"><input id="t-u" placeholder="https://…" style="flex:2;min-width:220px"><button class="btn" onclick="TTOPS.tadd()">Add</button></div></div>';
  return h;
}
function tadd(){ var n = $('t-n').value.trim(), u = $('t-u').value.trim(); if (!n || !/^https?:\/\//i.test(u)) return alert('Type a name and a full link starting with https://'); var l = myLinks(); l.push([n, u]); try { localStorage.setItem('ttMyLinks', JSON.stringify(l)); } catch(e){} rerender(); }
function tdel(i){ var l = myLinks(); l.splice(i, 1); try { localStorage.setItem('ttMyLinks', JSON.stringify(l)); } catch(e){} rerender(); }

/* ---------------- Automations ---------------- */
var A = {d: null, loading: false, prev: {}};
function aload(){ if (A.loading) return A.p; A.loading = true; A.p = api('auto.php').then(function(d){ A.d = d; A.loading = false; }); return A.p; }
function ago(t){ if (!t) return 'never'; var s = Math.round(Date.now() / 1000 - t); return s < 90 ? 'just now' : s < 5400 ? Math.round(s / 60) + ' min ago' : s < 129600 ? Math.round(s / 3600) + ' h ago' : Math.round(s / 86400) + ' days ago'; }
function autoHtml(){
  if (!A.d){ if (!A.loading) aload().then(function(){ if (A.d) rerender(); }); return '<h2>Automations</h2><div class="empty">Loading…</div>'; }
  if (A.d.error) return '<h2>Automations</h2><div class="card err">' + esc(A.d.error) + '</div>';
  var d = A.d, on = d.on || {}, last = d.last || {};
  var row = function(k, title, what, extra){
    return '<div class="card"><div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:8px;align-items:center"><div><b style="font-size:1.05rem">' + title + '</b> <span class="pill" style="background:' + (on[k] ? '#D6F5DF' : '#EEE') + '">' + (on[k] ? 'ON' : 'OFF') + '</span><div class="mute">' + what + '</div></div>' +
      '<label style="display:flex;gap:6px;align-items:center"><input type="checkbox" ' + (on[k] ? 'checked' : '') + ' onchange="TTOPS.aon(\'' + k + '\',this.checked)"> On</label></div>' + (extra || '') + '</div>';
  };
  var h = '<h2>Automations</h2><p class="mute" style="margin-top:-6px">These run by themselves every time you open the Command Center, and around the clock once the cron job below is set up.</p>';
  h += row('backup', 'Nightly backup', 'Copies every order, setting, lead, stock count and message into Library › 4_Site_Backups › data_backups once a day. Keeps the newest 14. Last run: <b>' + ago(last.backup) + '</b>.',
    '<div class="row noprint" style="gap:8px;flex-wrap:wrap;margin-top:8px"><button class="btn sm" onclick="TTOPS.arun(\'backup\')">Back up now</button><span class="mute" style="align-self:center">' + ((d.backups || []).length ? (d.backups.length + ' backups saved · newest ' + esc(d.backups[0].name) + ' (' + Math.max(1, Math.round(d.backups[0].size / 1024)) + ' KB)') : 'No backups yet') + '</span></div>');
  h += row('review', 'Review request email', 'Emails each customer ONE friendly review request ' + (d.review_days || 7) + ' days after you mark the order shipped, with a link to your reviews. Skips refunds, disputes, test orders and hand deliveries. Sent so far: <b>' + (d.reviewed || 0) + '</b>.',
    '<div class="row noprint" style="gap:8px;flex-wrap:wrap;margin-top:8px;align-items:center"><label class="mute">Send after <input type="number" min="3" max="30" value="' + (d.review_days || 7) + '" style="width:70px" onchange="TTOPS.aset({review_days:+this.value})"> days</label><button class="btn sm ghost" onclick="TTOPS.aprev(\'review\')">Preview email</button></div>' + (A.prev.review ? '<pre style="white-space:pre-wrap;background:#F6F2EA;padding:10px;border-radius:8px;margin-top:8px">' + esc(A.prev.review) + '</pre>' : ''));
  h += row('monday', 'Monday money report', 'Every Monday after 7 AM: last week\'s orders, sales, true profit, Q4 progress, top designs, what is waiting, and ONE action for the week. Emailed to you.',
    '<div class="row noprint" style="gap:8px;flex-wrap:wrap;margin-top:8px;align-items:center"><label class="mute">Send to <input type="email" value="' + esc(d.report_to || '') + '" style="width:260px" onchange="TTOPS.aset({report_to:this.value})"></label><button class="btn sm ghost" onclick="TTOPS.aprev(\'monday\')">Preview report</button><button class="btn sm" onclick="TTOPS.arun(\'monday\')">Email me a test report</button></div>' + (A.prev.monday ? '<pre style="white-space:pre-wrap;background:#F6F2EA;padding:10px;border-radius:8px;margin-top:8px">' + esc(A.prev.monday) + '</pre>' : ''));
  h += row('comeback', 'Come-back email', 'When a shopper starts checkout and leaves, Stripe saves their cart for 24 hours. After that, this sends them ONE friendly email with a link that reopens their cart' + (d.comeback_code ? ' and your code <b>' + esc(d.comeback_code) + '</b> (' + esc(d.comeback_offer || '10% off') + ')' : '') + '. Skips anyone who bought, said no to emails, or already got one in the last 2 weeks. Sent so far: <b>' + (d.comeback_sent || 0) + '</b>. Abandoned checkouts saved: ' + (d.abandoned || 0) + ' (' + (d.abandoned_email || 0) + ' with an email).',
    '<div class="row noprint" style="gap:8px;flex-wrap:wrap;margin-top:8px;align-items:center"><label class="mute">Code <input value="' + esc(d.comeback_code || '') + '" placeholder="COMEBACK10" style="width:130px;text-transform:uppercase" onchange="TTOPS.aset({comeback_code:this.value})"></label><label class="mute">Offer <input value="' + esc(d.comeback_offer || '10% off') + '" style="width:110px" onchange="TTOPS.aset({comeback_offer:this.value})"></label><button class="btn sm ghost" onclick="TTOPS.aprev(\'comeback\')">Preview email</button></div>' +
    '<div class="mute" style="font-size:.85rem;margin-top:6px">Before turning it on: (1) upload <b>checkout.php</b> from Library › 0_Ready_To_Upload into public_html/api (it tells Stripe to keep the cart link and ask for email consent); (2) in Stripe › Product catalog › Coupons, create the coupon and a promotion code with the same name as the code above, limited to first-time order and 1 use per customer. Leave the code box empty to send the cart link with no discount.</div>' +
    (A.prev.comeback ? '<pre style="white-space:pre-wrap;background:#F6F2EA;padding:10px;border-radius:8px;margin-top:8px">' + esc(A.prev.comeback) + '</pre>' : ''));
  h += artCard();
  h += '<div class="card" style="border-left:4px solid #22C55E"><b>Running 24/7 ✓</b><div class="mute">A Hostinger cron job (added Oct 6) runs these at the top of every hour, even when your computer is off. Check it any time in Hostinger › Advanced › Cron Jobs › View Output.</div></div>';
  var log = d.log || [];
  if (log.length) h += '<h2>Activity</h2><div class="card"><table>' + log.slice(0, 20).map(function(l){ return '<tr><td class="mute" style="white-space:nowrap">' + new Date(l.at * 1000).toLocaleString('en-US', {month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit'}) + '</td><td><b>' + esc({backup: 'Backup', review: 'Reviews', monday: 'Money report', comeback: 'Come-back'}[l.job] || l.job) + '</b></td><td>' + esc(l.msg) + '</td></tr>'; }).join('') + '</table></div>';
  return h;
}
function aset(o){ api('auto.php', Object.assign({action: 'settings'}, o)).then(function(r){ if (r.error) alert(r.error); aload().then(rerender); }); }
function arun(job){ api('auto.php', {action: 'run', job: job}).then(function(r){ if (r.error) alert(r.error); else alert(job === 'backup' ? 'Backup saved.' : job === 'monday' ? 'Test report sent to ' + (A.d.report_to || 'you') + '. Check your inbox (and spam) in a minute.' : 'Done.'); aload().then(rerender); }); }
function aprev(job){ api('auto.php', {action: 'preview', job: job}).then(function(r){ A.prev[job] = r.error ? r.error : 'Subject: ' + r.subject + '\n\n' + r.body + (job === 'review' || job === 'comeback' ? '\n(' + ((r.due || []).length ? r.due.length + ' customer(s) due right now' : 'Nobody is due this email right now') + ')' : ''); rerender(); }); }


/* ---------------- Customer artwork messages (art_auto.php) ---------------- */
var AA = {d:null, prev:null};
function aaApi(q, body){ return fetch('../api/art_auto.php' + q, {method: body ? 'POST' : 'GET', headers: {'X-TT-Key': key(), 'Content-Type': 'application/json'}, body: body ? JSON.stringify(body) : undefined}).then(function(r){ return r.json().catch(function(){ return {error: 'art_auto.php is not uploaded yet (public_html/api).'}; }); }); }
function aaLoad(){ return aaApi('').then(function(d){ AA.d = d; }); }
function artCard(){
  if (!AA.d){ aaLoad().then(rerender); return '<div class="card">Loading customer artwork messages…</div>'; }
  if (AA.d.error) return '<div class="card"><b>Customer artwork messages</b><div class="mute">' + esc(AA.d.error) + '</div></div>';
  var d = AA.d, on = d.on || {}, sw = function(k){ return '<label style="display:flex;gap:6px;align-items:center"><input type="checkbox" ' + (on[k] ? 'checked' : '') + ' onchange="TTOPS.aaon(\'' + k + '\',this.checked)"> On</label>'; };
  return '<div class="card" style="border-left:4px solid #C9A24E"><b style="font-size:1.05rem">Customer artwork messages</b> <span class="pill" style="background:' + (on.received || on.nudge ? '#D6F5DF' : '#EEE') + '">' + (on.received || on.nudge ? 'ON' : 'OFF') + '</span>' +
    '<div class="row" style="justify-content:space-between;gap:8px;margin-top:8px;flex-wrap:wrap"><div><b>1 · “We got your artwork”</b><div class="mute">The moment a paid order with the customer’s own artwork comes in, they get a thank-you email explaining the next steps: proof within 1 business day, approve or request changes, we print only after they say yes. Sent so far: <b>' + (d.received_sent || 0) + '</b>.</div></div>' + sw('received') + '</div>' +
    '<div class="row" style="justify-content:space-between;gap:8px;margin-top:8px;flex-wrap:wrap"><div><b>2 · Approval link</b><div class="mute">Sent automatically from Design Studio when you press <b>Send to customer for approval</b>. The customer’s name and email are filled in from their order.</div></div><span class="pill" style="background:#D6F5DF">ALWAYS</span></div>' +
    '<div class="row" style="justify-content:space-between;gap:8px;margin-top:8px;flex-wrap:wrap"><div><b>3 · Reminder</b><div class="mute">If they have not approved or asked for changes after <input type="number" min="6" max="96" value="' + (d.hours || 24) + '" style="width:60px" onchange="TTOPS.aaset({hours:+this.value})"> hours, ONE friendly reminder with their link. Sent so far: <b>' + (d.nudged || 0) + '</b>.</div></div>' + sw('nudge') + '</div>' +
    '<div class="row noprint" style="gap:8px;flex-wrap:wrap;margin-top:8px;align-items:center"><label class="mute">Phone in the emails <input value="' + esc(d.phone || '') + '" style="width:140px" onchange="TTOPS.aaset({phone:this.value})"></label><button class="btn sm ghost" onclick="TTOPS.aaprev()">Preview emails</button><button class="btn sm" onclick="TTOPS.aarun()">Run now</button><span class="mute">Last check: ' + ago(d.last) + '</span></div>' +
    (AA.prev ? '<pre style="white-space:pre-wrap;background:#F6F2EA;padding:10px;border-radius:8px;margin-top:8px">' + esc(AA.prev) + '</pre>' : '') +
    ((d.log || []).length ? '<div class="mute" style="margin-top:6px">' + d.log.slice(0, 5).map(function(l){ return new Date(l.at * 1000).toLocaleString('en-US', {month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit'}) + ' · ' + esc(l.msg); }).join('<br>') + '</div>' : '') + '</div>';
}
function aaset(o){ aaApi('?a=settings', o).then(function(r){ if (r.error) alert(r.error); aaLoad().then(rerender); }); }
function aarun(){ aaApi('?a=run').then(function(r){ if (r.error) alert(r.error); else alert('Checked. Sent ' + ((r.ran || {}).received || 0) + ' artwork email(s) and ' + ((r.ran || {}).nudge || 0) + ' reminder(s).'); aaLoad().then(rerender); }); }
function aaprev(){ aaApi('?a=preview').then(function(r){ AA.prev = r.error ? r.error : 'EMAIL 1: ' + r.received.subject + '\n\n' + r.received.body + '\n(' + (r.due_received || []).length + ' due right now)\n\n────────\n\nEMAIL 3: ' + r.nudge.subject + '\n\n' + r.nudge.body + '\n(' + (r.due_nudge || []).length + ' due right now)'; rerender(); }); }
// run the artwork messages on every visit and every 10 minutes while the Command Center is open
setTimeout(function(){ if (key()) aaApi('?a=run'); }, 9000); setInterval(function(){ if (key() && !document.hidden) aaApi('?a=run'); }, 600000);

/* ---------------- Playbook ---------------- */
var PB = {d: null, loading: false};
function pload(){ if (PB.loading) return PB.p; PB.loading = true; PB.p = Promise.all([api('playbook.php'), A.d ? Promise.resolve(A.d) : api('auto.php'), L.d ? Promise.resolve(L.d) : api('leads.php'), K.d ? Promise.resolve(K.d) : api('stock.php?fast=1')]).then(function(r){ PB.d = r[0]; if (!A.d) A.d = r[1]; if (!L.d) L.d = r[2]; if (!K.d) K.d = r[3]; PB.loading = false; }); return PB.p; }
var CHECK = [
  ['store_live', 'Store page final and live', 'Final store page uploaded and verified Oct 5.', function(){ return true; }],
  ['checkout_multi', 'Checkout live for every store', 'Multi-store checkout uploaded and verified Oct 5.', function(){ return true; }],
  ['password', 'Command Center password saved somewhere safe', 'Hostinger › File manager › public_html/api/services-config.php › TT_ADMIN_KEY line. Save it in Chrome passwords or a password manager.'],
  ['real_order', 'One real low-cost order, start to finish', 'Buy one mug or socks with your own card → Orders: OK to print → Mark printed → Ship: paste tracking → check the tracking email arrives → refund it in Stripe.'],
  ['stripe_test', 'Archive the $1 Stripe test product', 'Stripe › Product catalog › the $1 test product › Archive.'],
  ['fl_tax', 'Florida sales tax registration', 'Register with the Florida Dept. of Revenue (Tools tab), then turn on Stripe Tax.'],
  ['costs', 'Confirm real costs for tumbler, joggers and socks', 'Costs & settings › save a new dated version once you have the receipts.'],
  ['stock', 'Blank stock counted', 'Blank stock › type your shelf counts › Save counts.', function(){ return !!(K.d && K.d.since); }],
  ['cron', 'Automations running every hour', 'Hostinger cron job added Oct 6; nightly backup shows in Automations.', function(){ return !!(A.d && A.d.last && A.d.last.backup && Date.now() / 1000 - A.d.last.backup < 30 * 3600); }],
  ['leads5', 'First 5 group leads added', 'Group leads › add 5 churches, schools or teams near Davenport and call them.', function(){ return !!(L.d && (L.d.leads || []).length >= 5); }],
  ['heavy_box', 'Price a real heavy box', 'Pirate Ship › price a 24-piece box so the heavy shipping tiers are real numbers.'],
  ['launch_posts', 'Launch posts with tracked links', 'Analytics › link builder › one link per place: Facebook, Instagram, TikTok, church groups, text list.'],
  ['email_list', 'Email your subscribers and Word List', 'Subscribers › export CSV, or send a short launch note with the store link.'],
  ['kings_dup', 'Remove the duplicate KINGS print file', 'Library › Print files › the KINGS file ending in (1) › Remove.'],
  ['practice', 'Clean up the practice store', 'Library › Print files › Practice Store, and the /tt-practice/ folder, once you no longer need them.'],
  ['print_zips', 'Upload the 14 print-file zips (optional)', 'Only if you want every design pre-made in the Library. Print files can make any design on demand.']
];
var ROUT = [
  ['Every day (15 minutes)', ['Open the Dashboard, then Money Hub › clear "Needs you now".', 'Orders › OK to print every new order.', 'Print queue › press everything › Mark printed.', 'Ship › buy labels, paste tracking, Mark shipped (customer gets the tracking email).', 'Group leads › make the follow-up calls due today.', 'Inbox › answer every chat and message the same day.']],
  ['Every week', ['Monday: read the money report email and do its ONE action.', 'Compare Money Hub profit with your Stripe payouts.', 'Analytics › put your effort behind the post or source that sold.', 'Add 5 new words or quotes, retire the 5 slowest.', 'Blank stock › receive deliveries, reorder anything low.']],
  ['Every month', ['Costs & settings › confirm costs, save a new dated version if anything changed.', 'Automations › check backups are fresh (14 kept).', 'Review abandoned checkouts in Money Hub.', 'Plan next month\'s 3 big posts and 1 group push (church, school or team).']]
];
var DATES = [['Grand Opening 10% off ends', '2026-10-12'], ['Black Friday', '2026-11-27'], ['Christmas gift cutoff', '2026-12-12']];
var MISTAKES = ['Never upload an old zip or old index.html over the live store.', 'Never put config files, zips or backups inside public_html.', 'In Hostinger\'s editor, save with the disk icon, never Ctrl+S.', 'Check the front/back print side on every hoodie, crewneck and tee before pressing.', 'Do not spend on ads until a real test order, stock counts and tax registration are done.', 'Test on a phone first: most customers shop on phones.', 'Never change prices on the store without the matching checkout.php change.'];
function playHtml(){
  if (!PB.d){ if (!PB.loading) pload().then(function(){ if (PB.d) rerender(); }); return '<h2>Playbook</h2><div class="empty">Loading…</div>'; }
  if (PB.d.error) return '<h2>Playbook</h2><div class="card err">' + esc(PB.d.error) + '</div>';
  var done = PB.d.done || {}, nDone = 0;
  var rows = CHECK.map(function(c){ var auto = c[3] ? c[3]() : false, ok = auto || !!done[c[0]]; if (ok) nDone++;
    return '<label class="card" style="display:flex;gap:12px;align-items:flex-start;margin:8px 0;cursor:pointer;' + (ok ? 'opacity:.72' : '') + '"><input type="checkbox" ' + (ok ? 'checked' : '') + (auto ? ' disabled title="Checked automatically"' : '') + ' onchange="TTOPS.ptick(\'' + c[0] + '\',this.checked)" style="width:22px;height:22px;margin-top:2px;flex:none"><div><b style="' + (ok ? 'text-decoration:line-through' : '') + '">' + esc(c[1]) + '</b>' + (auto ? ' <span class="pill" style="background:#D6F5DF">auto</span>' : '') + '<div class="mute">' + esc(c[2]) + '</div></div></label>'; }).join('');
  var pct = Math.round(nDone / CHECK.length * 100);
  var today = new Date(); today.setHours(0, 0, 0, 0);
  var h = '<h2>Playbook</h2><p class="mute" style="margin-top:-6px">Launch checklist, daily routine, key dates and the rules that keep the store safe. Checkmarks save for every device.</p>';
  h += '<div class="row" style="gap:10px;flex-wrap:wrap;margin-bottom:12px">' + DATES.map(function(d){ var p = d[1].split('-'), dt = new Date(+p[0], +p[1] - 1, +p[2]), n = Math.round((dt - today) / 86400000);
    return '<div class="card" style="margin:0;padding:12px 16px"><div class="mute">' + esc(d[0]) + '</div><div class="big' + (n >= 0 && n <= 7 ? ' neg' : '') + '">' + (n > 0 ? n + ' days' : n === 0 ? 'TODAY' : 'passed') + '</div><div class="mute">' + dt.toLocaleDateString('en-US', {weekday: 'short', month: 'short', day: 'numeric'}) + '</div></div>'; }).join('') + '</div>';
  h += '<h2>Launch checklist <span class="mute">' + nDone + ' of ' + CHECK.length + ' done</span></h2><div style="background:#E9E3D6;border-radius:8px;height:12px;overflow:hidden;margin-bottom:6px"><div style="width:' + pct + '%;height:100%;background:#22C55E"></div></div>' + rows;
  h += ROUT.map(function(r){ return '<h2>' + esc(r[0]) + '</h2><div class="card"><ol style="margin:0 0 0 18px">' + r[1].map(function(x){ return '<li style="margin:4px 0">' + esc(x) + '</li>'; }).join('') + '</ol></div>'; }).join('');
  h += '<h2>Mistakes to avoid</h2><div class="card" style="border-left:4px solid #D61F26"><ul style="margin:0 0 0 18px">' + MISTAKES.map(function(x){ return '<li style="margin:4px 0">' + esc(x) + '</li>'; }).join('') + '</ul></div>';
  h += '<h2>Build the next store</h2><div class="card"><div class="mute">Same site, same checkout, same Command Center: only the name and artwork change. Next in line: the quote store (Kings Don\'t Quit Co., Proven Excellent, or Say What You Want), then Tees R 4 Us and Gods of Drip.</div><div class="row noprint" style="gap:8px;margin-top:8px;flex-wrap:wrap"><button class="btn" onclick="TT.go(\'build\')">Open Store Builder</button><a class="btn ghost" href="https://claude.ai/project/01a0e13d-8ea6-731b-b7fd-422465a03106" target="_blank" rel="noopener">Store Clone Playbook (Claude project) ↗</a></div></div>';
  return h;
}
function ptick(id, on){ PB.d.done = PB.d.done || {}; if (on) PB.d.done[id] = 1; else delete PB.d.done[id]; api('playbook.php', {id: id, done: on}).then(function(r){ if (r.error) alert(r.error); rerender(); }); }

/* ---------------- registry ---------------- */
var TABS = {stock: {html: stockHtml, bind: function(){ kload().then(function(){ badge(); }); }},
  play: {html: playHtml, bind: function(){ pload(); }},
  auto: {html: autoHtml, bind: function(){ aload(); }},
  tools: {html: toolsHtml},
  leads: {html: leadsHtml, bind: function(){ lload(); }},
  ship: {html: shipHtml, bind: function(){ if (S.focus){ var el = document.getElementById('sc-' + S.focus); if (el) el.scrollIntoView({block: 'center'}); } sload(); }}};
window.TTOPS = {
  has: function(t){ return !!TABS[t]; },
  html: function(t){ return TABS[t] ? TABS[t].html() : ''; },
  bind: function(t){ if (TABS[t] && TABS[t].bind) TABS[t].bind(); },
  kmode: function(m){ K.mode = m; rerender(); },
  ksave: ksave,
  ptick: ptick,
  aaset: aaset, aarun: aarun, aaprev: aaprev, aaon: function(k, v){ var o = {}; o[k] = v; aaset({on: o}); },
  aset: aset, arun: arun, aprev: aprev, aon: function(k, v){ var o = {}; o[k] = v; aset({on: o}); },
  acopy: function(){ var i = $('a-cron'); i.select(); try { navigator.clipboard.writeText(i.value); } catch(e){} alert('Copied. Paste it into Hostinger › Cron Jobs.'); },
  tadd: tadd, tdel: tdel,
  lsave: lsave, lquick: lquick, lnote: lnote, lcopy: lcopy,
  lstage: function(id, v){ lpost({action: 'stage', id: id, stage: v}); },
  lnext: function(id, v){ lpost({action: 'next', id: id, next: v}); },
  larch: function(id){ lpost({action: 'archive', id: id}); },
  ledit: function(id){ L.edit = id; rerender(); var f = $('lf'); if (f) f.scrollIntoView({block: 'start'}); },
  lfilter: function(f){ L.f = f; rerender(); },
  lsearch: function(q){ L.q = q; clearTimeout(L.t); L.t = setTimeout(function(){ var a = document.activeElement, pos = a && a.selectionStart; rerender(); var i = document.querySelector('input[placeholder^="Search name"]'); if (i){ i.focus(); try { i.setSelectionRange(pos, pos); } catch(e){} } }, 350); },
  ship: ship, spreview: spreview, sresend: sresend, scopy: scopy, sguess: sguess, slip: slip, shipOpen: shipOpen,
  refresh: function(){ K.at = 0; return kload(true).then(rerender); }
};
// badge on load + every 5 minutes
setTimeout(function(){ if (key()){ kload(); sload(); lload(); } }, 2500);
// automations: run anything that is due, once per Command Center visit
setTimeout(function(){ if (key()) api('auto.php', {action: 'run'}); }, 8000);
setInterval(function(){ if (key()){ kload(true); sload(true); lload(true); } }, 300000);
})();