/* 3G's Command Center: Group Orders tab (TTGRP).
   Create a group order, share one link, watch names and sizes come in, then turn it into an invoice.
   Data: ../api/groups.php. Member page: /group/?id=...&t=... */
(function(){
var S = {list:[], cur:null, loaded:false, msg:''};
var PRODUCTS = [['Custom tee (DTF, 100% cotton)', 35.50], ['Crewneck', 54.50], ['Hoodie', 73.50], ['Joggers', 52.50], ['Dad hat', 37.50], ['Tote', 32.50]];
function $(i){ return document.getElementById(i); }
function e(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function m(n){ return '$' + (+n || 0).toFixed(2); }
function K(){ try { return sessionStorage.getItem('ttDesk') || ''; } catch(x){ return ''; } }
function api(body){ return fetch('../api/groups.php', {method:'POST', headers:{'Content-Type':'application/json', 'X-TT-Key':K()}, body:JSON.stringify(body)}).then(function(r){ return r.json(); }); }
function load(){ return fetch('../api/groups.php', {headers:{'X-TT-Key':K()}, cache:'no-store'}).then(function(r){ return r.json(); }).then(function(d){ S.list = d.groups || []; S.loaded = true; if (S.cur && S.cur.id){ var f = S.list.filter(function(g){ return g.id === S.cur.id; })[0]; if (f) S.cur = f; } draw(); }).catch(function(){ var b = $('grpBody'); if (b) b.innerHTML = '<div class="empty">Could not reach the server.</div>'; }); }
function blank(){ var d = new Date(Date.now() + 10 * 864e5); return {name:'', org:'', contact:'', email:'', phone:'', brand:"3G's Apparel Group", product:PRODUCTS[0][0], design:'', price:PRODUCTS[0][1], upcharge:2, sizes:['S','M','L','XL','2XL','3XL'], deadline:d.toISOString().slice(0, 10), payLink:'', notes:'', closed:false, members:[]}; }
function link(g){ return location.origin + '/group/?id=' + encodeURIComponent(g.id) + '&t=' + encodeURIComponent(g.token); }
function big(s){ return /^(2|3|4|5)XL$/i.test(s); }
function tally(g){ var by = {}, n = 0, money = 0; (g.members || []).forEach(function(x){ by[x.size] = (by[x.size] || 0) + x.qty; n += x.qty; money += x.qty * ((+g.price || 0) + (big(x.size) ? (+g.upcharge || 0) : 0)); }); return {by:by, n:n, money:money}; }
function vList(){
  return '<div id="ttHealth">' + (window.TTHEALTH ? TTHEALTH.html() : '') + '</div>' + '<div class="grp-top"><div><h2>Group Orders</h2><p class="mute">One link per church, team or school. Members add their name and size; you get one order with every size counted.</p></div><button class="btn" onclick="TTGRP.edit()">+ New group order</button></div>' +
   (S.list.length ? '<div class="grp-list">' + S.list.map(function(g){ var t = tally(g); return '<button class="grp-row" onclick="TTGRP.edit(\'' + g.id + '\')"><b>' + e(g.name || 'Untitled') + '</b><span>' + e(g.org) + '</span><span>' + t.n + ' pcs · ' + (g.members || []).length + ' people</span><em class="grp-st ' + (g.isClosed ? 'off' : 'on') + '">' + (g.isClosed ? 'Closed' : 'Open') + '</em><strong>' + m(t.money) + '</strong></button>'; }).join('') + '</div>'
   : '<div class="empty">No group orders yet. Click <b>+ New group order</b>, then text the link to the organizer.</div>');
}
function f(k, label, type){ return '<label>' + label + '<input type="' + (type || 'text') + '" value="' + e(S.cur[k]) + '" oninput="TTGRP.set(\'' + k + '\',this.value)"></label>'; }
function vEdit(){
  var g = S.cur, t = tally(g), saved = !!g.id;
  return '<div class="grp-top"><button class="btn ghost" onclick="TTGRP.back()">← All group orders</button><h2>' + e(g.name || 'New group order') + '</h2><span class="mute">' + e(S.msg) + '</span></div>' +
   '<div class="grp-g2"><section class="crm-card"><h3>Order details</h3><div class="grp-form">' +
   f('name', 'Order name (e.g. Choir Christmas Shirts)') + f('org', 'Church / team / school') + f('contact', 'Organizer name') + f('phone', 'Organizer phone') + f('email', 'Organizer email', 'email') +
   '<label>Product<select onchange="TTGRP.product(this.value)">' + PRODUCTS.map(function(p, i){ return '<option value="' + i + '"' + (p[0] === g.product ? ' selected' : '') + '>' + e(p[0]) + ' · ' + m(p[1]) + '</option>'; }).join('') + '</select></label>' +
   f('price', 'Price each ($)', 'number') + f('upcharge', '2XL and up adds ($)', 'number') + f('deadline', 'Order closes', 'date') +
   '<label>Sizes offered<input value="' + e((g.sizes || []).join(', ')) + '" oninput="TTGRP.set(\'sizes\',this.value.split(/\\s*,\\s*/))"></label>' +
   '<label class="wide">Design / what they are getting<input value="' + e(g.design) + '" oninput="TTGRP.set(\'design\',this.value)" placeholder="e.g. Gold crest front, church name on back"></label>' +
   '<label class="wide">Pay link (optional, a Stripe payment link for each person\'s share)<input value="' + e(g.payLink) + '" oninput="TTGRP.set(\'payLink\',this.value)" placeholder="https://buy.stripe.com/..."></label>' +
   '<label class="wide">Private notes<textarea rows="2" oninput="TTGRP.set(\'notes\',this.value)">' + e(g.notes) + '</textarea></label>' +
   '<label class="chk"><input type="checkbox"' + (g.closed ? ' checked' : '') + ' onchange="TTGRP.set(\'closed\',this.checked)"> Close this order (no new names)</label></div>' +
   '<div class="grp-act"><button class="btn" onclick="TTGRP.save()">Save</button>' + (saved ? '<button class="btn ghost" onclick="TTGRP.copy(this)">Copy share link</button><button class="btn ghost" onclick="TTGRP.text(this)">Copy text for organizer</button><a class="btn ghost" href="' + e(link(g)) + '" target="_blank" rel="noopener">Open member page</a>' : '<span class="mute">Save to get the share link.</span>') + '</div></section>' +
   '<section class="crm-card"><h3>Sizes so far <span class="mute">' + t.n + ' pieces · ' + (g.members || []).length + ' people · ' + m(t.money) + '</span></h3>' +
   '<div class="grp-sizes">' + (g.sizes || []).map(function(s){ return '<div><small>' + e(s) + '</small><b>' + (t.by[s] || 0) + '</b></div>'; }).join('') + '</div>' +
   '<div class="grp-act"><button class="btn sm" onclick="TTGRP.invoice()"' + (t.n ? '' : ' disabled') + '>Turn into invoice</button><button class="btn sm ghost" onclick="TTGRP.csv()"' + (t.n ? '' : ' disabled') + '>Download size list (CSV)</button>' + (saved ? '<button class="btn sm ghost" onclick="TTGRP.refresh()">Refresh</button>' : '') + '</div>' +
   '<div class="grp-mem">' + ((g.members || []).length ? '<table><thead><tr><th>Name</th><th>Size</th><th>Qty</th><th>Contact</th><th>Note</th><th></th></tr></thead><tbody>' + g.members.map(function(x){ return '<tr><td>' + e(x.name) + '</td><td><b>' + e(x.size) + '</b></td><td>' + x.qty + '</td><td>' + e(x.phone || x.email) + '</td><td>' + e(x.note) + '</td><td><button class="lnk" onclick="TTGRP.remove(\'' + x.id + '\')">Remove</button></td></tr>'; }).join('') + '</tbody></table>' : '<p class="mute">No one has signed up yet. Send the link to the organizer to share with the group.</p>') + '</div>' +
   (saved ? '<p class="grp-del"><button class="lnk" onclick="TTGRP.del()">Delete this group order</button></p>' : '') + '</section></div>';
}
function draw(){ var b = $('grpBody'); if (!b) return; if (!S.loaded){ b.innerHTML = '<div class="empty">Loading group orders...</div>'; return; } b.innerHTML = S.cur ? vEdit() : vList(); }
function copy(s, btn){ var ok = function(){ var o = btn.textContent; btn.textContent = 'Copied ✓'; setTimeout(function(){ btn.textContent = o; }, 1300); }; if (navigator.clipboard) navigator.clipboard.writeText(s).then(ok, function(){ window.prompt('Copy:', s); }); else window.prompt('Copy:', s); }
var CSS = '<style>.grp-top{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px}.grp-top h2{margin:0}' +
 '.grp-list{display:flex;flex-direction:column;gap:8px}.grp-row{display:grid;grid-template-columns:1.4fr 1fr 1fr auto auto;gap:10px;align-items:center;text-align:left;background:#fff;border:1px solid #e7dcef;border-radius:12px;padding:12px 14px;cursor:pointer;font:inherit}' +
 '.grp-st{font-style:normal;font-size:12px;font-weight:800;border-radius:99px;padding:2px 9px}.grp-st.on{background:#e3f3ea;color:#2E7D5E}.grp-st.off{background:#f1eaf5;color:#6b5d74}' +
 '.grp-g2{display:grid;grid-template-columns:1fr 1.2fr;gap:14px;align-items:start}.grp-form{display:grid;grid-template-columns:1fr 1fr;gap:10px}.grp-form label{display:flex;flex-direction:column;gap:4px;font-size:12px;font-weight:700;color:#5b4d66}.grp-form .wide{grid-column:1/-1}.grp-form .chk{flex-direction:row;align-items:center;grid-column:1/-1}' +
 '.grp-form input,.grp-form select,.grp-form textarea{font:inherit;font-size:14px;font-weight:400;border:1px solid #e0d3ea;border-radius:10px;padding:8px 10px}.grp-act{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;align-items:center}' +
 '.grp-sizes{display:grid;grid-template-columns:repeat(auto-fill,minmax(64px,1fr));gap:8px}.grp-sizes div{background:#FBF6EE;border:1px solid #efe4d0;border-radius:10px;padding:8px;text-align:center}.grp-sizes small{display:block;color:#6b5d74;font-weight:700}.grp-sizes b{font-size:1.3rem;font-variant-numeric:tabular-nums}' +
 '.grp-mem{margin-top:12px;overflow-x:auto}.grp-mem table{width:100%;border-collapse:collapse;font-size:14px}.grp-mem th,.grp-mem td{text-align:left;padding:7px 8px;border-bottom:1px solid #f1eaf5}.lnk{background:none;border:0;color:#A33B6E;cursor:pointer;font:inherit;text-decoration:underline}.grp-del{margin-top:14px}' +
 '@media(max-width:860px){.grp-g2{grid-template-columns:1fr}.grp-row{grid-template-columns:1fr 1fr}.grp-form{grid-template-columns:1fr}}</style>';
window.TTGRP = {
  html: function(){ setTimeout(function(){ if (!S.loaded) load(); else draw(); }, 0); return CSS + '<div id="grpBody"><div class="empty">Loading group orders...</div></div>'; },
  edit: function(id){ S.msg = ''; S.cur = id ? JSON.parse(JSON.stringify(S.list.filter(function(g){ return g.id === id; })[0])) : blank(); draw(); },
  back: function(){ S.cur = null; draw(); },
  set: function(k, v){ S.cur[k] = v; if (k === 'closed') draw(); },
  product: function(i){ var p = PRODUCTS[+i]; S.cur.product = p[0]; S.cur.price = p[1]; draw(); },
  save: function(){ S.msg = 'Saving...'; draw(); api({op:'save', id:S.cur.id || '', data:S.cur}).then(function(r){ if (r.ok){ S.cur.id = r.id; S.cur.token = r.token; S.msg = 'Saved ✓'; load(); } else { S.msg = r.error || 'Not saved'; draw(); } }); },
  refresh: function(){ S.msg = ''; load(); },
  copy: function(b){ copy(link(S.cur), b); },
  text: function(b){ var g = S.cur; copy('Hi ' + (g.contact || 'there') + '! Here is the link for ' + (g.name || 'your group order') + '. Share it with everyone in ' + (g.org || 'your group') + ': each person adds their name and size' + (g.deadline ? ' by ' + new Date(g.deadline + 'T12:00:00').toLocaleDateString('en-US', {month:'short', day:'numeric'}) : '') + '. ' + link(g) + '\n\n- Dr. Robert D Graham, 3G\'s Apparel Group, 352-931-3768', b); },
  remove: function(mid){ if (!S.cur.id) return; api({op:'remove', id:S.cur.id, member:mid}).then(function(){ load(); }); },
  del: function(){ var b = event && event.target; if (b && b.textContent !== 'Tap again to delete'){ b.textContent = 'Tap again to delete'; return; } api({op:'delete', id:S.cur.id}).then(function(){ S.cur = null; load(); }); },
  csv: function(){ var g = S.cur, rows = [['Name','Size','Qty','Phone','Email','Note']].concat((g.members || []).map(function(x){ return [x.name, x.size, x.qty, x.phone, x.email, x.note]; }));
    var t = tally(g); rows.push([]); rows.push(['SIZE TOTALS']); (g.sizes || []).forEach(function(s){ rows.push([s, t.by[s] || 0]); });
    var s = rows.map(function(r){ return r.map(function(c){ c = String(c == null ? '' : c); return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(','); }).join('\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([s], {type:'text/csv'})); a.download = (g.name || 'group-order').replace(/[^A-Za-z0-9]+/g, '_') + '_sizes.csv'; document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 500); },
  invoice: function(){ var g = S.cur, t = tally(g), items = [];
    var reg = 0, plus = 0, sizesTxt = (g.sizes || []).filter(function(s){ return t.by[s]; }).map(function(s){ return s + ' ' + t.by[s]; }).join(' · ');
    (g.sizes || []).forEach(function(s){ if (big(s)) plus += t.by[s] || 0; else reg += t.by[s] || 0; });
    if (reg) items.push({desc:g.product + ' · ' + (g.design || g.name) + ' · ' + sizesTxt, qty:reg, price:+g.price});
    if (plus) items.push({desc:g.product + ' · 2XL and up', qty:plus, price:(+g.price) + (+g.upcharge || 0)});
    if (!window.TTINV || !TTINV.newFrom) return alert('Open the Invoices tab once, then try again.');
    TTINV.newFrom({customer:g.contact, org:g.org, email:g.email, phone:g.phone, items:items, notes:'Group order: ' + (g.name || '') + '. ' + (g.members || []).length + ' people, ' + t.n + ' pieces. Sizes: ' + sizesTxt + '.'});
    var b = document.querySelector('#tabs button[data-t="inv"]'); if (b) b.click(); }
};
})();
