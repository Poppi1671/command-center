/* Command Center > Ambassadors: affiliate program for both stores (and GGFG-style Fundraiser codes).
   People join at /share/, share /r/CODE links, and earn on paid orders. Data: api/ambassadors.php */
(function(){
'use strict';
function $(id){ return document.getElementById(id); }
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function key(){ try { return sessionStorage.getItem('ttDesk') || ''; } catch(e){ return ''; } }
function money(n){ return '$' + (+n || 0).toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2}); }
function api(body, q){
  var o = {method: body ? 'POST' : 'GET', headers: {'X-TT-Key': key()}, cache: 'no-store'};
  if (body){ o.headers['Content-Type'] = 'application/json'; o.body = JSON.stringify(body); }
  return fetch('../api/ambassadors.php' + (q || ''), o).then(function(r){ return r.json().catch(function(){ return {error: 'Upload api/ambassadors.php first.'}; }); })
    .catch(function(){ return {error: 'Could not reach the server.'}; });
}
var S = {d: null, loading: false, msg: '', arm: '', added: null, open: {}};
var SITE = 'https://threadedtruthsapparelco.com';
function on(){ var b = document.querySelector('nav button[data-t="amb"]'); return b && b.getAttribute('aria-pressed') === 'true'; }
function loadPosts(){ api({a: 'posts'}).then(function(x){ if (!x.error){ S.posts = x.posts || []; rerender(); } }); }
function load(){ loadPosts(); S.loading = true; api(null, '?a=list').then(function(r){ S.loading = false; if (r.error){ S.msg = '❌ ' + r.error; S.d = S.d || {people: [], totals: {}, settings: {}, payouts: []}; } else S.d = r; rerender(); }); }
function rerender(){ if (!on()) return; var r = $('ambRoot'); if (r){ r.outerHTML = page(); bind(); } }
function rateText(rate, mode){ return mode === 'percent' ? (+rate) + '% of items' : money(rate) + ' per order'; }
function tile(lab, val, sub, color){ return '<div style="flex:1 1 130px;background:#FBF6EE;border:1px solid var(--line);border-radius:12px;padding:10px 12px"><div class="mute" style="font-size:12px;font-weight:700">' + lab + '</div><div style="font-size:22px;font-weight:900;color:' + (color || 'var(--ink)') + '">' + val + '</div>' + (sub ? '<div class="mute" style="font-size:12px">' + sub + '</div>' : '') + '</div>'; }
function copyBtn(id, text, label){ return '<button type="button" data-copy="' + esc(text) + '" id="' + id + '">' + (label || 'Copy') + '</button>'; }

function page(){
  if (!S.d && !S.loading) setTimeout(load, 0);
  var d = S.d || {people: [], totals: {}, settings: {}, payouts: []}, t = d.totals || {}, s = d.settings || {};
  var people = d.people || [];
  var amb = people.filter(function(p){ return p.type !== 'fundraiser'; }).length, fund = people.length - amb;
  var h = '<div id="ambRoot">';
  // header
  h += '<div class="card" style="border:3px solid #C9A24E"><div class="row" style="justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:flex-start">'
    + '<div><div style="font-size:20px;font-weight:900">🤝 Ambassadors &amp; Fundraisers</div>'
    + '<div class="mute">People share their link, you pay only when someone buys. Works for both stores and the custom pages.</div></div>'
    + '<div class="row" style="gap:6px;flex-wrap:wrap"><a href="' + SITE + '/share/" target="_blank" rel="noopener"><button type="button">Open sign-up page ↗</button></a>'
    + copyBtn('ambCopyShare', SITE + '/share/', 'Copy sign-up link') + '<button type="button" id="ambRefresh">↻ Refresh</button></div></div>'
    + (S.loading && !S.d ? '<div class="mute" style="margin-top:8px">Loading…</div>' : '')
    + (S.msg ? '<div style="margin-top:8px;font-weight:700">' + esc(S.msg) + '</div>' : '')
    + '<div class="row" style="gap:8px;flex-wrap:wrap;margin-top:10px">'
    + tile('Team', people.length, amb + ' ambassadors · ' + fund + ' fundraisers')
    + tile('Link clicks', (t.clicks || 0).toLocaleString())
    + tile('Orders from team', t.orders || 0, 'Sales ' + money(t.sales))
    + tile('Ready to pay', money(t.ready), 'past the ' + (s.hold_days || 7) + '-day return window', (t.ready ? '#15803D' : ''))
    + tile('Waiting', money(t.pending), 'still inside return window', '#B45309')
    + tile('Paid out', money(t.paid))
    + '</div></div>';

  // people
  h += '<div class="card"><div style="font-size:17px;font-weight:900;margin-bottom:6px">Team</div>';
  if (!people.length) h += '<div class="mute">No one has joined yet. Send the sign-up link to church members, family, past customers and teams. Or add someone by hand below.</div>';
  else {
    h += '<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:14px"><thead><tr style="text-align:left;border-bottom:2px solid var(--line)">'
      + '<th style="padding:6px">Name / code</th><th>Type</th><th>Clicks</th><th>Orders</th><th>Earned</th><th>Ready</th><th>Paid</th><th>Pays to</th><th></th></tr></thead><tbody>';
    people.forEach(function(p, i){
      var st = p.stats || {}, paused = p.status === 'paused';
      var armed = S.arm === p.code;
      h += '<tr style="border-bottom:1px solid var(--line);' + (paused ? 'opacity:.55' : '') + '">'
        + '<td style="padding:8px 6px"><b>' + esc(p.name) + '</b><br><span class="mute" style="font-size:12px">' + esc(p.code) + (paused ? ' · paused' : '') + ' · joined ' + esc((p.joined || '').slice(0, 10)) + '</span></td>'
        + '<td>' + (p.type === 'fundraiser' ? '🎉 Fundraiser' : '🤝 Ambassador') + '<br><span class="mute" style="font-size:12px">' + (p.rate != null ? 'custom ' + rateText(p.rate, p.mode || (p.type === 'fundraiser' ? s.fund_mode : s.mode)) : 'standard') + '</span></td>'
        + '<td>' + (st.clicks || 0) + '</td><td>' + (st.orders || 0) + '</td><td>' + money(st.earned) + '</td>'
        + '<td style="font-weight:800;color:' + (st.ready ? '#15803D' : 'inherit') + '">' + money(st.ready) + (st.pending ? '<br><span class="mute" style="font-size:12px;font-weight:400">+' + money(st.pending) + ' waiting</span>' : '') + '</td>'
        + '<td>' + money(st.paid) + '</td>'
        + '<td style="font-size:13px">' + esc(p.pay_method) + '<br><b>' + esc(p.pay_handle) + '</b></td>'
        + '<td style="white-space:nowrap"><div class="row" style="gap:4px;flex-wrap:wrap;justify-content:flex-end">'
        + copyBtn('ambCp' + i, p.link, 'Copy link')
        + (st.ready ? '<button type="button" data-pay="' + esc(p.code) + '" style="' + (armed ? 'background:#15803D;color:#fff;border-color:#15803D' : 'border-color:#15803D;color:#15803D') + '">' + (armed ? 'Tap again: paid ' + money(st.ready) + '?' : 'Mark paid ' + money(st.ready)) + '</button>' : '')
        + '<button type="button" data-more="' + esc(p.code) + '">' + (S.open[p.code] ? 'Close' : 'Details') + '</button>'
        + '</div></td></tr>';
      if (S.open[p.code]){
        h += '<tr><td colspan="9" style="background:#FBF6EE;padding:10px 12px;border-bottom:1px solid var(--line)">'
          + '<div class="row" style="gap:18px;flex-wrap:wrap;align-items:flex-start">'
          + '<div style="min-width:220px"><b>Contact</b><br>' + esc(p.email || '—') + '<br>' + esc(p.phone || '—') + '<br><span class="mute">Shares on: ' + esc(p.where || '—') + '</span><br><span class="mute">Link: ' + esc(p.link) + '</span></div>'
          + '<div style="min-width:240px"><b>Custom rate</b> <span class="mute" style="font-size:12px">(blank = standard)</span><div class="row" style="gap:6px;margin-top:4px">'
          + '<input id="ambR_' + esc(p.code) + '" value="' + (p.rate != null ? esc(p.rate) : '') + '" placeholder="' + (p.type === 'fundraiser' ? s.fund_rate : s.rate) + '" style="width:70px">'
          + '<select id="ambM_' + esc(p.code) + '"><option value="">standard</option><option value="flat"' + (p.mode === 'flat' ? ' selected' : '') + '>$ per order</option><option value="percent"' + (p.mode === 'percent' ? ' selected' : '') + '>% of items</option></select>'
          + '<select id="ambT_' + esc(p.code) + '"><option value="ambassador">Ambassador</option><option value="fundraiser"' + (p.type === 'fundraiser' ? ' selected' : '') + '>Fundraiser</option></select>'
          + '<button type="button" data-rate="' + esc(p.code) + '">Save</button></div>'
          + '<div class="row" style="gap:6px;margin-top:8px"><button type="button" data-status="' + esc(p.code) + '" data-to="' + (paused ? 'active' : 'paused') + '">' + (paused ? '▶ Turn back on' : '⏸ Pause this code') + '</button></div></div>'
          + '<div style="flex:1 1 300px"><b>Orders</b>' + ((st.rows || []).length ? '<table style="width:100%;font-size:13px;margin-top:4px">' + st.rows.map(function(r){ return '<tr><td>' + esc(r.at) + '</td><td>' + esc(r.store || '') + '</td><td>' + money(r.total) + '</td><td>' + money(r.commission) + '</td><td>' + ({ready: '✅ ready', pending: '⏳ waiting', paid: '💸 paid', refunded: '↩ refunded'}[r.state] || r.state) + '</td></tr>'; }).join('') + '</table>' : '<div class="mute">No orders yet.</div>') + '</div>'
          + '</div></td></tr>';
      }
    });
    h += '</tbody></table></div>';
  }
  h += '</div>';

  // settings + add by hand
  h += '<div class="row" style="gap:10px;flex-wrap:wrap;align-items:stretch">';
  h += '<div class="card" style="flex:1 1 320px"><div style="font-size:17px;font-weight:900">Pay rates &amp; rules</div>'
    + '<div class="mute" style="font-size:13px;margin-bottom:6px">Keep every order above your 35% profit line after paying the commission.</div>'
    + '<label style="display:block;margin-top:6px"><b>Ambassadors earn</b><div class="row" style="gap:6px"><input id="ambRate" value="' + esc(s.rate) + '" style="width:80px"><select id="ambMode"><option value="flat"' + (s.mode !== 'percent' ? ' selected' : '') + '>$ per order</option><option value="percent"' + (s.mode === 'percent' ? ' selected' : '') + '>% of items</option></select></div></label>'
    + '<label style="display:block;margin-top:6px"><b>Fundraisers (churches, schools, teams) earn</b><div class="row" style="gap:6px"><input id="ambFRate" value="' + esc(s.fund_rate) + '" style="width:80px"><select id="ambFMode"><option value="percent"' + (s.fund_mode !== 'flat' ? ' selected' : '') + '>% of items</option><option value="flat"' + (s.fund_mode === 'flat' ? ' selected' : '') + '>$ per order</option></select></div></label>'
    + '<div class="row" style="gap:10px;margin-top:6px;flex-wrap:wrap"><label><b>Return window</b><br><input id="ambHold" value="' + esc(s.hold_days) + '" style="width:60px"> days</label>'
    + '<label><b>Minimum payout</b><br>$<input id="ambMin" value="' + esc(s.min_payout) + '" style="width:60px"></label>'
    + '<label><b>Sign-ups</b><br><select id="ambOpen"><option value="1"' + (s.open !== false ? ' selected' : '') + '>Open</option><option value="0"' + (s.open === false ? ' selected' : '') + '>Paused</option></select></label></div>'
    + '<div style="margin-top:10px"><button type="button" id="ambSaveSet" style="background:#C9A24E;color:#1B1714;border-color:#C9A24E;font-weight:800">Save rates</button></div>'
    + '<div class="mute" style="font-size:12px;margin-top:8px">Payday: every Friday, pay everyone with a green “Mark paid” button by CashApp or PayPal, then tap it twice to record it. % is paid on the items only, not shipping or tax.</div></div>';
  h += '<div class="card" style="flex:1 1 320px"><div style="font-size:17px;font-weight:900">Add someone by hand</div>'
    + '<div class="mute" style="font-size:13px;margin-bottom:6px">For a church, school, team or family member you sign up yourself.</div>'
    + '<div class="row" style="gap:6px;flex-wrap:wrap"><input id="ambAName" placeholder="Name or group" style="flex:1 1 160px"><input id="ambACode" placeholder="CODE (e.g. GRACE)" style="flex:1 1 120px;text-transform:uppercase"></div>'
    + '<div class="row" style="gap:6px;flex-wrap:wrap;margin-top:6px"><select id="ambAType"><option value="ambassador">Ambassador</option><option value="fundraiser">Fundraiser</option></select><input id="ambAEmail" placeholder="Email" style="flex:1 1 150px"><input id="ambAPhone" placeholder="Phone" style="flex:1 1 110px"></div>'
    + '<div class="row" style="gap:6px;flex-wrap:wrap;margin-top:6px"><select id="ambAPM"><option>CashApp</option><option>PayPal</option><option>Check</option></select><input id="ambAPH" placeholder="$tag, PayPal email or mail-to" style="flex:1 1 180px"></div>'
    + '<div style="margin-top:8px"><button type="button" id="ambAdd" style="background:#C9A24E;color:#1B1714;border-color:#C9A24E;font-weight:800">Create code</button></div>'
    + (S.added ? '<div style="margin-top:8px;background:#FBF6EE;border:1px solid var(--line);border-radius:10px;padding:8px"><b>✅ ' + esc(S.added.code) + ' is ready.</b><br>Share link: ' + esc(S.added.link) + ' ' + copyBtn('ambCpA1', S.added.link) + '<br>Their private page: <span style="word-break:break-all">' + esc(S.added.page) + '</span> ' + copyBtn('ambCpA2', S.added.page) + '<div class="mute" style="font-size:12px">Send them the private page link. It only shows once.</div></div>' : '')
    + '</div>';
  h += '</div>';

  // payouts
  var po = d.payouts || [];
  h += '<div class="card"><div style="font-size:17px;font-weight:900;margin-bottom:6px">Payout history</div>'
    + (po.length ? '<table style="width:100%;font-size:14px;border-collapse:collapse">' + po.map(function(p){ return '<tr style="border-bottom:1px solid var(--line)"><td style="padding:6px">' + esc((p.at || '').slice(0, 10)) + '</td><td><b>' + esc(p.code) + '</b></td><td>' + money(p.amount) + '</td><td>' + (p.orders || []).length + ' orders</td><td>' + esc(p.method) + ' ' + esc(p.to) + '</td></tr>'; }).join('') + '</table>' : '<div class="mute">No payouts yet.</div>')
    + '</div>';
  var pq = (S.posts || []).filter(function(p){ return p.status === 'pending'; });
  h += '<div class="card"><div style="font-size:17px;font-weight:900;margin-bottom:6px">Posts to verify (' + pq.length + ')</div>'
    + (pq.length ? '<table style="width:100%;font-size:14px;border-collapse:collapse">' + pq.map(function(p){ return '<tr style="border-bottom:1px solid var(--line)"><td style="padding:6px">' + esc((p.at || '').slice(0, 10)) + '</td><td><b>' + esc(p.code) + '</b></td><td>' + esc(p.platform) + '</td><td><a href="' + esc(p.url) + '" target="_blank" rel="noopener">Open post</a></td><td><button class="btn" data-pv="approved" data-id="' + esc(p.id) + '">Approve</button> <button class="btn ghost" data-pv="rejected" data-id="' + esc(p.id) + '">Reject</button></td></tr>'; }).join('') + '</table>' : '<div class="mute">No posts waiting.</div>')
    + '<div class="mute" style="margin-top:6px;font-size:13px">Approve only if the post shows #ad or says they earn a commission. A code with no approved post in 30 days should be paused.</div></div>';
  h += '</div>';
  return h;
}

function bind(){
  var r = $('ambRoot'); if (!r) return;
  if (!S.d && !S.loading) load();
  r.querySelectorAll('[data-copy]').forEach(function(b){ b.onclick = function(){ var t = b.getAttribute('data-copy'); try { navigator.clipboard.writeText(t); } catch(e){} var o = b.textContent; b.textContent = 'Copied ✓'; setTimeout(function(){ b.textContent = o; }, 1500); }; });
  if ($('ambRefresh')) $('ambRefresh').onclick = function(){ S.msg = ''; load(); };
  r.querySelectorAll('[data-pv]').forEach(function(b){ b.onclick = function(){ b.disabled = true; api({a: 'postreview', id: b.getAttribute('data-id'), status: b.getAttribute('data-pv')}).then(function(x){ if (x.error) S.msg = '❌ ' + x.error; loadPosts(); }); }; });
  r.querySelectorAll('[data-more]').forEach(function(b){ b.onclick = function(){ var c = b.getAttribute('data-more'); S.open[c] = !S.open[c]; rerender(); }; });
  r.querySelectorAll('[data-pay]').forEach(function(b){ b.onclick = function(){
    var c = b.getAttribute('data-pay');
    if (S.arm !== c){ S.arm = c; rerender(); setTimeout(function(){ if (S.arm === c){ S.arm = ''; rerender(); } }, 6000); return; }
    S.arm = ''; S.msg = 'Recording payout…'; rerender();
    api({a: 'paid', code: c}).then(function(x){ S.msg = x.error ? '❌ ' + x.error : '💸 Recorded ' + money(x.amount) + ' to ' + c + ' (' + x.orders + ' orders).'; load(); });
  }; });
  r.querySelectorAll('[data-status]').forEach(function(b){ b.onclick = function(){ var c = b.getAttribute('data-status'); api({a: 'status', code: c, status: b.getAttribute('data-to')}).then(function(x){ S.msg = x.error ? '❌ ' + x.error : '✅ ' + c + ' updated.'; load(); }); }; });
  r.querySelectorAll('[data-rate]').forEach(function(b){ b.onclick = function(){ var c = b.getAttribute('data-rate'); api({a: 'rate', code: c, rate: $('ambR_' + c).value.trim(), mode: $('ambM_' + c).value, type: $('ambT_' + c).value}).then(function(x){ S.msg = x.error ? '❌ ' + x.error : '✅ Rate saved for ' + c + '.'; load(); }); }; });
  if ($('ambSaveSet')) $('ambSaveSet').onclick = function(){
    var b = {a: 'settings', rate: $('ambRate').value, mode: $('ambMode').value, fund_rate: $('ambFRate').value, fund_mode: $('ambFMode').value, hold_days: $('ambHold').value, min_payout: $('ambMin').value, open: $('ambOpen').value === '1'};
    S.msg = 'Saving…'; rerender();
    api(b).then(function(x){ S.msg = x.error ? '❌ ' + x.error : '✅ Rates saved: ambassadors ' + rateText(x.settings.rate, x.settings.mode) + ', fundraisers ' + rateText(x.settings.fund_rate, x.settings.fund_mode) + '.'; load(); });
  };
  if ($('ambAdd')) $('ambAdd').onclick = function(){
    var b = {a: 'add', name: $('ambAName').value, code: $('ambACode').value, type: $('ambAType').value, email: $('ambAEmail').value, phone: $('ambAPhone').value, pay_method: $('ambAPM').value, pay_handle: $('ambAPH').value};
    S.msg = 'Creating…'; rerender();
    api(b).then(function(x){ if (x.error) S.msg = '❌ ' + x.error; else { S.msg = ''; S.added = x; } load(); });
  };
}
window.TTAMB = {has: function(t){ return t === 'amb'; }, html: function(){ return page(); }, bind: function(){ bind(); }};
})();
