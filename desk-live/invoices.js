/* Command Center: Invoices. Build a branded invoice in a minute, share a private link, print to PDF.
   Data: api/invoices.php. Customer page: /invoice/?id=…&t=… */
(function(){
var K = function(){ try { return sessionStorage.getItem('ttDesk') || ''; } catch(e){ return ''; } };
var PRESETS = [['T-shirt · 100% cotton, DTF printed', 35.50], ['Crewneck sweatshirt', 54.50], ['Hoodie', 73.50], ['Joggers', 52.50], ['Crew socks', 19.50], ['Dad hat', 37.50], ['Tote bag', 32.50], ['Mug 15 oz', 32.50], ['Tumbler 20 oz', 40.00]];
var S = {list:[], cur:null, loaded:false, msg:''};
function e(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function $(id){ return document.getElementById(id); }
function m(n){ return '$' + (+n || 0).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
function blank(){ return {customer:'', org:'', email:'', phone:'', brand:"3G's Apparel Group", items:[{desc:PRESETS[0][0], qty:10, price:PRESETS[0][1]}], taxRate:7, processing:2, shipping:7.99, waiveProcessing:true, waiveShipping:true, discountPct:0, discountLabel:'Appreciation discount', payLink:'', notes:'Full amount is due upon receipt of this invoice.', showStores:true, showGgfg:false, status:'Draft', date:new Date().toISOString().slice(0,10)}; }
function totals(v){
  var sub = 0; (v.items || []).forEach(function(it){ sub += (+it.qty || 0) * (+it.price || 0); });
  var tax = Math.round(sub * (+v.taxRate || 0)) / 100, p = +v.processing || 0, sh = +v.shipping || 0;
  var regular = sub + tax + p + sh, charged = sub + tax + (v.waiveProcessing ? 0 : p) + (v.waiveShipping ? 0 : sh);
  var disc = (+v.discountAmt > 0) ? Math.min(charged, Math.round(v.discountAmt * 100) / 100) : Math.round(charged * (+v.discountPct || 0)) / 100;
  return {subtotal:sub, tax:tax, regular:regular, waived:regular - charged, discount:disc, total:charged - disc, savings:regular - (charged - disc), charged:charged};
}
function api(body){ return fetch('../api/invoices.php', {method:'POST', headers:{'Content-Type':'application/json','X-TT-Key':K()}, body:JSON.stringify(body)}).then(function(r){ return r.json(); }); }

// Saved copy of the invoice already sent to Tiffany Jeffers (Oct 7, 2026). Added once, automatically.
var SEED = {number:'3G-20261007-001', customer:'Tiffany Jeffers', org:'', email:'', phone:'', brand:"3G's Apparel Group", date:'2026-10-07', due:'', status:'Sent',
  items:[{desc:'Threaded Truths custom t-shirts — 100% cotton, DTF printed · color: ____ · word/design: ____ · back print · sizes S–XL', qty:10, price:35.50}],
  taxRate:7, processing:2, shipping:7.99, waiveProcessing:true, waiveShipping:true, discountPct:50, discountAmt:189.92, discountLabel:"Tiffany's appreciation discount",
  payLink:'', notes:'Full amount of $189.93 is due upon receipt of this invoice. Pay by card, Cash App, Zelle or cash. Ready in 5–7 business days after design approval and payment.',
  memo:'Sent Oct 7. No deposit taken (trust exception). Order rushed. Tiffany replied she will pay at the end of October; campaign funds went to another event. Asked for $50 good-faith payment now, balance $139.93 by Oct 31, shirts released when paid in full. Reminder Oct 24; past-due notice Nov 1.',
  showStores:true, showGgfg:true};
var seeding = false;
function seed(){ if (seeding || S.list.some(function(v){ return v.number === SEED.number; })) return; seeding = true;
  api({op:'save', id:'', data:SEED}).then(function(r){ if (r.ok) load(); }); }
function load(){ return fetch('../api/invoices.php', {headers:{'X-TT-Key':K()}, cache:'no-store'}).then(function(r){ return r.json(); }).then(function(d){ S.list = d.invoices || []; S.loaded = true; draw(); if (d.ok) seed(); }).catch(function(){ var b = $('invBody'); if (b) b.innerHTML = '<div class="empty">Could not reach the server.</div>'; }); }
function link(v){ return location.origin + '/invoice/?id=' + encodeURIComponent(v.id) + '&t=' + encodeURIComponent(v.token); }
function vList(){
  return '<div class="inv-top"><h2>Invoices</h2><button class="btn" onclick="TTINV.edit()">+ New invoice</button></div>' +
   (S.list.length ? '<div class="inv-list">' + S.list.map(function(v){ return '<button class="inv-row" onclick="TTINV.edit(\'' + v.id + '\')"><b>' + e(v.number) + '</b><span>' + e(v.customer || 'No customer') + (v.org ? ' · ' + e(v.org) : '') + '</span><em class="inv-st st-' + e((v.status || '').toLowerCase()) + '">' + e(v.status) + '</em><strong>' + m(v.totals && v.totals.total) + '</strong></button>'; }).join('') + '</div>' : '<div class="empty">No invoices yet. Click <b>+ New invoice</b>.</div>');
}
function vEdit(){
  var v = S.cur, t = totals(v);
  var rows = v.items.map(function(it, i){ return '<tr><td><input value="' + e(it.desc) + '" onchange="TTINV.item(' + i + ',\'desc\',this.value)" list="invPresets"></td><td><input type="number" min="0" value="' + e(it.qty) + '" onchange="TTINV.item(' + i + ',\'qty\',this.value)"></td><td><input type="number" min="0" step="0.01" value="' + e(it.price) + '" onchange="TTINV.item(' + i + ',\'price\',this.value)"></td><td class="r">' + m((+it.qty || 0) * (+it.price || 0)) + '</td><td><button class="crm-x" onclick="TTINV.del(' + i + ')" aria-label="Remove line">×</button></td></tr>'; }).join('');
  function f(k, l, type, extra){ return '<label>' + l + '<input ' + (type ? 'type="' + type + '" ' : '') + (extra || '') + ' value="' + e(v[k]) + '" ' + (type === 'number' ? 'onchange' : 'oninput') + '="TTINV.set(\'' + k + '\',this.value)"></label>'; }
  function c(k, l){ return '<label class="inv-chk"><input type="checkbox"' + (v[k] ? ' checked' : '') + ' onchange="TTINV.set(\'' + k + '\',this.checked)"> ' + l + '</label>'; }
  return '<datalist id="invPresets">' + PRESETS.map(function(p){ return '<option value="' + e(p[0]) + '">'; }).join('') + '</datalist>' +
   '<div class="inv-top"><button class="btn ghost" onclick="TTINV.back()">← All invoices</button><h2>' + e(v.number || 'New invoice') + '</h2><span class="mute">' + e(S.msg) + '</span></div>' +
   '<div class="inv-grid"><section class="crm-card"><h3>Customer</h3><div class="crm-form">' + f('customer', 'Name') + f('org', 'Group / campaign') + f('email', 'Email', 'email') + f('phone', 'Phone', 'tel') + f('date', 'Invoice date', 'date') +
     '<label>Status<select onchange="TTINV.set(\'status\',this.value)">' + ['Draft', 'Sent', 'Paid', 'Void'].map(function(s){ return '<option' + (v.status === s ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></label></div>' +
   '<h3 style="margin-top:16px">Items</h3><table class="inv-items"><thead><tr><th>Item (type or pick)</th><th>Qty</th><th>Unit price</th><th class="r">Amount</th><th></th></tr></thead><tbody>' + rows + '</tbody></table>' +
   '<div class="inv-presets">' + PRESETS.map(function(p, i){ return '<button class="crm-chip" onclick="TTINV.add(' + i + ')">+ ' + e(p[0].split(' ·')[0]) + ' ' + m(p[1]) + '</button>'; }).join('') + '</div>' +
   '<h3 style="margin-top:16px">Price, fees and discount</h3><div class="crm-form">' + f('taxRate', 'Sales tax %', 'number', 'step="0.01" min="0"') + f('discountPct', 'Discount %', 'number', 'step="0.01" min="0" max="100"') +
     f('processing', 'Processing fee $', 'number', 'step="0.01" min="0"') + f('shipping', 'Shipping $', 'number', 'step="0.01" min="0"') + c('waiveProcessing', 'Waive processing fee') + c('waiveShipping', 'Waive shipping') +
     f('discountLabel', 'Discount name') + '<label>Or set the final total $<input type="number" step="0.01" min="0" placeholder="e.g. 189.93" onchange="TTINV.target(this.value)"></label></div>' +
   '<h3 style="margin-top:16px">Payment and extras</h3><div class="crm-form">' + f('payLink', 'Pay link (Stripe, Cash App, etc.)', 'url') + '<label style="grid-column:1/-1">Note to customer<textarea rows="3" oninput="TTINV.set(\'notes\',this.value)">' + e(v.notes) + '</textarea></label><label style="grid-column:1/-1">Private note (only you see this)<textarea rows="3" oninput="TTINV.set(\'memo\',this.value)">' + e(v.memo) + '</textarea></label>' + c('showStores', 'Show links to our stores') + c('showGgfg', 'Invite them to GGFG fundraising') + '</div></section>' +
   '<aside class="crm-card inv-sum"><h3>Summary</h3>' +
     '<div><span>Items</span><b>' + m(t.subtotal) + '</b></div><div><span>Sales tax</span><b>' + m(t.tax) + '</b></div>' +
     '<div><span>Processing</span><b>' + (v.waiveProcessing ? '<s>' + m(v.processing) + '</s> waived' : m(v.processing)) + '</b></div><div><span>Shipping</span><b>' + (v.waiveShipping ? '<s>' + m(v.shipping) + '</s> waived' : m(v.shipping)) + '</b></div>' +
     '<div class="ln"><span>Regular price</span><b>' + m(t.regular) + '</b></div>' + (t.discount ? '<div><span>' + e(v.discountLabel || 'Discount') + ' (' + (+v.discountPct || 0) + '%)</span><b>−' + m(t.discount) + '</b></div>' : '') +
     '<div class="tot"><span>Total due</span><b>' + m(t.total) + '</b></div>' + (t.savings > 0.004 ? '<p class="mute">Customer saves ' + m(t.savings) + '</p>' : '') +
     '<button class="btn" style="width:100%;margin-top:10px" onclick="TTINV.save()">Save invoice</button>' +
     (v.id ? '<button class="btn ghost" style="width:100%;margin-top:8px" onclick="TTINV.copy()">Copy customer link</button><a class="btn ghost" style="display:block;text-align:center;margin-top:8px" target="_blank" rel="noopener" href="' + e(link(v)) + '">Open / print PDF</a>' +
       (v.email ? '<a class="btn ghost" style="display:block;text-align:center;margin-top:8px" href="mailto:' + e(v.email) + '?subject=' + encodeURIComponent('Your invoice ' + v.number + " from 3G's Apparel Group") + '&body=' + encodeURIComponent('Hi ' + (v.customer || '').split(' ')[0] + ',\n\nHere is your invoice for ' + m(t.total) + ':\n' + link(v) + '\n\nThank you,\nDr. Robert D Graham\n3G\'s Apparel Group') + '">Email it</a>' : '') +
       '<button class="crm-link danger" style="margin-top:12px" onclick="TTINV.remove()">Delete invoice</button>' : '<p class="mute" style="margin-top:8px">Save to get a private customer link.</p>') +
   '</aside></div>';
}
function draw(){ var b = $('invBody'); if (!b) return; if (!S.loaded){ b.innerHTML = '<div class="empty">Loading invoices…</div>'; return; } b.innerHTML = S.cur ? vEdit() : vList(); }
var CSS = '<style>#invBody .crm-card{background:#fff;border:1px solid #e7dcef;border-radius:16px;padding:16px 18px}#invBody .crm-card h3{margin:0 0 10px;font-size:15px}#invBody .crm-form{display:grid;grid-template-columns:1fr 1fr;gap:10px}#invBody .crm-form label{display:flex;flex-direction:column;font-size:12px;font-weight:700;color:#5a4a68;gap:4px}#invBody .crm-form input,#invBody .crm-form select{border:1px solid #e1d3ec;border-radius:9px;padding:8px 10px;font-size:14px;font-weight:400}#invBody .crm-chip{border:1px solid #e1d3ec;background:#faf6fd;border-radius:999px;padding:6px 12px;font-size:12.5px;cursor:pointer}#invBody .crm-x{border:0;background:none;font-size:20px;color:#9a8ca6;cursor:pointer}#invBody .crm-link{border:0;background:none;color:#7B3FA8;font-weight:700;cursor:pointer}#invBody .crm-link.danger{color:#B3261E}#invBody{max-width:1180px;margin:0 auto}.inv-top{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:12px}.inv-top h2{margin:0;flex:1}' +
 '.inv-list{display:flex;flex-direction:column;gap:8px}.inv-row{display:grid;grid-template-columns:150px 1fr auto 110px;gap:12px;align-items:center;text-align:left;background:#fff;border:1px solid #e7dcef;border-radius:12px;padding:12px 14px;cursor:pointer}.inv-row:hover{border-color:#C9A24E}.inv-row strong{text-align:right}' +
 '.inv-st{font-style:normal;font-size:12px;font-weight:700;border-radius:999px;padding:3px 10px;background:#EEF0F4}.st-paid{background:#E3F2E5;color:#235a2c}.st-sent{background:#FBF0D9;color:#7A5A12}.st-void{background:#eee;color:#777}' +
 '.inv-grid{display:grid;grid-template-columns:1fr 320px;gap:14px;align-items:start}@media(max-width:900px){.inv-grid{grid-template-columns:1fr}}' +
 '.inv-items{width:100%;border-collapse:collapse}.inv-items th{text-align:left;font-size:11.5px;text-transform:uppercase;color:#7a6a88;padding:6px}.inv-items td{padding:4px}.inv-items input{width:100%;box-sizing:border-box;border:1px solid #e1d3ec;border-radius:8px;padding:7px}.inv-items td:nth-child(2){width:70px}.inv-items td:nth-child(3){width:100px}.r{text-align:right;white-space:nowrap}' +
 '.inv-presets{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.inv-chk{flex-direction:row!important;align-items:center;gap:8px!important;font-weight:600!important}.crm-form textarea{border:1px solid #e1d3ec;border-radius:9px;padding:8px;font:inherit}' +
 '.inv-sum{position:sticky;top:12px}.inv-sum>div{display:flex;justify-content:space-between;padding:6px 0;font-size:14px}.inv-sum .ln{border-top:1px solid #eee;margin-top:4px}.inv-sum .tot{border-top:2px solid #2A1140;margin-top:6px;font-size:18px}.inv-sum s{color:#999}</style>';
window.TTINV = {
  html: function(){ setTimeout(function(){ if (!S.loaded) load(); else draw(); }, 0); return CSS + '<div id="invBody"><div class="empty">Loading invoices…</div></div>'; },
  newFrom: function(o){ S.msg = 'From group order: review, then Save'; S.cur = blank(); for (var k in o) S.cur[k] = o[k]; draw(); },
  edit: function(id){ S.msg = ''; S.cur = id ? JSON.parse(JSON.stringify(S.list.filter(function(v){ return v.id === id; })[0] || blank())) : blank(); draw(); },
  back: function(){ S.cur = null; load(); },
  set: function(k, v){ S.cur[k] = v; if (k === 'discountPct') S.cur.discountAmt = 0; if (/^(taxRate|discountPct|processing|shipping|waive|status|show)/.test(k)) draw(); },
  item: function(i, k, v){ S.cur.items[i][k] = v; if (k !== 'desc') draw(); else { var p = PRESETS.filter(function(x){ return x[0] === v; })[0]; if (p){ S.cur.items[i].price = p[1]; draw(); } } },
  add: function(i){ S.cur.items.push({desc:PRESETS[i][0], qty:1, price:PRESETS[i][1]}); draw(); },
  del: function(i){ S.cur.items.splice(i, 1); if (!S.cur.items.length) S.cur.items.push({desc:'', qty:1, price:0}); draw(); },
  target: function(val){ var want = parseFloat(val); if (!(want >= 0)) return; var t = totals(Object.assign({}, S.cur, {discountPct:0})); if (t.charged <= 0) return; var amt = Math.max(0, Math.round((t.charged - want) * 100) / 100); S.cur.discountAmt = amt; S.cur.discountPct = Math.round(amt / t.charged * 10000) / 100; draw(); },
  save: function(){ S.msg = 'Saving…'; draw(); api({op:'save', id:S.cur.id || '', data:S.cur}).then(function(r){ if (r.ok){ S.cur.id = r.id; S.cur.number = r.number; S.cur.token = r.token; S.cur.totals = r.totals; S.msg = 'Saved ✓'; fetch('../api/invoices.php', {headers:{'X-TT-Key':K()}, cache:'no-store'}).then(function(x){ return x.json(); }).then(function(d){ S.list = d.invoices || S.list; }); } else S.msg = r.error || 'Not saved'; draw(); }); },
  copy: function(){ navigator.clipboard.writeText(link(S.cur)); S.msg = 'Customer link copied ✓'; draw(); },
  remove: function(){ if (!confirm('Delete this invoice? Its customer link will stop working.')) return; api({op:'delete', id:S.cur.id}).then(function(){ S.cur = null; load(); }); }
};
setInterval(function(){ var b = $('invBody'); if (b && S.loaded && b.firstElementChild && b.firstElementChild.className === 'empty' && /Loading/.test(b.textContent)) draw(); }, 400);
})();
