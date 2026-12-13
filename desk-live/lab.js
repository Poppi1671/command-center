/* 3G's Command Center: THE PRODUCT LAB (TTLAB).
   One question, answered honestly: can WE win this product? Scored against his real blank
   costs, his own presses and his own call list. Backend: ../api/lab.php */
(function(){
var TABS = {lab:'The Product Lab'};
var S = {list:null, blanks:{}, cur:null, msg:'', busy:false, view:'list', offer:null, leads:null, pick:{}, biz:'orlando', press:{}};
function $(i){ return document.getElementById(i); }
function e(s){ return String(s==null?'':s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function q(s){ return String(s==null?'':s).replace(/\\/g,'\\\\').replace(/'/g,"\\'"); }
function m2(n){ return '$' + (+n||0).toFixed(2); }
function K(){ try { return sessionStorage.getItem('ttDesk') || ''; } catch(x){ return ''; } }
function get(p){ return fetch('../api/lab.php' + p, {headers:{'X-TT-Key':K()}, cache:'no-store'}).then(function(r){ return r.json(); }); }
function post(b){ return fetch('../api/lab.php', {method:'POST', headers:{'Content-Type':'application/json','X-TT-Key':K()}, body:JSON.stringify(b)}).then(function(r){ return r.json(); }); }
function load(){ return get('?a=list').then(function(d){ S.list = d.products||[]; S.blanks = d.blanks||{}; draw(); }); }
function copy(t, btn){ var done=function(){ var o=btn.getAttribute('data-l')||btn.textContent; btn.setAttribute('data-l',o); btn.textContent='Copied ✓'; setTimeout(function(){btn.textContent=o;},1500); };
  if (navigator.clipboard) navigator.clipboard.writeText(t).then(done, function(){ window.prompt('Copy this:', t); }); else window.prompt('Copy this:', t); }
function blank(){ return {title:'', blank:'tee', design_line:'', angle:'', audience:'', source:'', demand:3, demand_src:'', competition:3, comp_src:'', group_fit:3, deadline:'', notes:'', status:'idea'}; }

function badge(v, score){
  var t = {build:'BUILD IT', test:'TEST IT', kill:'KILL IT'}[v] || v;
  return '<div class="lb-v lb-' + e(v) + '"><b>' + t + '</b><span>' + (score||0) + ' / 100</span></div>';
}
function vList(){
  var h = '<h2 class="lb-h">🧪 The Product Lab</h2>' +
    '<p class="lb-mute">Three gates before anything gets your press time: <b>can you print it</b>, <b>does it hold 35% at your real cost</b>, and <b>is it a design or just a category</b>. Fail one and it is dead, whatever the trend says.</p>' +
    '<div class="lb-acts"><button class="lb-b gold" onclick="TTLAB.make()">➕ New product idea</button>' +
    '<button class="lb-b" onclick="TTLAB.press()">🔧 What you can press</button>' +
    '<button class="lb-b" onclick="TTLAB.refresh()">↻ Refresh</button></div>';
  if (S.msg) h += '<div class="lb-msg">' + e(S.msg) + '</div>';
  var L = S.list || [];
  if (!L.length) return h + '<div class="lb-empty">Nothing in the lab yet. Tap <b>New product idea</b> and put one through the gates — it takes about a minute.</div>';
  return h + L.map(function(P){
    return '<div class="lb-card"><div class="lb-head"><div><b class="lb-t">' + e(P.title) + '</b>' +
      '<div class="lb-sub">' + e((S.blanks[P.blank]||{}).name || P.blank) + (P.design_line?' · “' + e(P.design_line) + '”':'') + (P.audience?' · ' + e(P.audience):'') + '</div></div>' +
      badge(P.verdict, P.score) + '</div>' +
      '<div class="lb-acts"><button class="lb-b" onclick="TTLAB.open(\'' + q(P.id) + '\')">Open</button>' +
      (P.verdict!=='kill'?'<button class="lb-b gold" onclick="TTLAB.offerStart(\'' + q(P.id) + '\')">Offer it to a group</button>':'') + '</div></div>';
  }).join('');
}
function fld(k, label, ph, type){
  var v = S.cur[k]; v = (v==null?'':v);
  return '<label>' + e(label) + '<input type="' + (type||'text') + '" value="' + e(v) + '" placeholder="' + e(ph||'') + '" oninput="TTLAB.set(\'' + k + '\',this.value)"></label>';
}
function rng(k, label, lo, hi){
  var v = +S.cur[k] || 0;
  return '<label>' + e(label) + ' <b class="lb-num">' + v + '</b>' +
    '<input type="range" min="0" max="5" step="1" value="' + v + '" oninput="TTLAB.set(\'' + k + '\',this.value)">' +
    '<span class="lb-ends">' + e(lo) + ' <i>·</i> ' + e(hi) + '</span></label>';
}
function vEdit(){
  var P = S.cur, R = S.res || {};
  var h = '<div class="lb-acts"><button class="lb-b" onclick="TTLAB.back()">← All products</button></div>';
  h += '<h2 class="lb-h">' + e(P.title || 'New product idea') + '</h2>';
  if (S.msg) h += '<div class="lb-msg">' + e(S.msg) + '</div>';

  h += '<div class="lb-card"><b class="lb-lb">What it is</b><div class="lb-form">' +
    fld('title','Call it something','Christmas family shirt') +
    '<label>On what<select onchange="TTLAB.set(\'blank\',this.value)">' + Object.keys(S.blanks).map(function(k){
      var b = S.blanks[k];
      return '<option value="' + e(k) + '"' + (P.blank===k?' selected':'') + '>' + e(b.name) + ' · blank ' + m2(b.cost) + ' · ' + e(b.how) + '</option>'; }).join('') + '</select></label>' +
    '<label class="wide">The exact words on it<input value="' + e(P.design_line) + '" placeholder="EXCELLENCE IS A HABIT" oninput="TTLAB.set(\'design_line\',this.value)"></label>' +
    fld('audience','Who it is for','church men’s ministry') +
    fld('angle','The feeling','bold, gold on black, legacy') +
    fld('deadline','Date pulling it','','date') +
    fld('source','Where the idea came from','TikTok, a customer asked, Trend Radar') +
    '</div></div>';

  h += '<div class="lb-card"><b class="lb-lb">What you honestly know</b>' +
    '<p class="lb-mute" style="margin-top:0">Guessing here makes the score lie to you. If you do not know, put 0 and go find out.</p>' +
    '<div class="lb-form">' +
    rng('demand','Is anyone actually asking for it?','nobody','people ask me') +
    rng('competition','How crowded is it?','nobody does it','everybody does it') +
    rng('group_fit','Could a whole group want the same one?','one person only','a church would buy 50') +
    '<label class="wide">Where that comes from<input value="' + e(P.demand_src) + '" placeholder="3 customers asked at the Oct market" oninput="TTLAB.set(\'demand_src\',this.value)"></label>' +
    '</div></div>';

  if (R.gates) {
    h += '<div class="lb-card lb-res">' + badge(R.verdict, R.score) +
      '<p class="lb-why">' + e(R.why) + '</p>' +
      '<div class="lb-gates">' + Object.keys(R.gates).map(function(k){
        var g = R.gates[k];
        return '<div class="lb-g ' + (g.ok?'ok':'no') + '"><b>' + (g.ok?'✓':'✕') + ' ' + e(g.name) + '</b><span>' + e(g.note) + '</span></div>';
      }).join('') + '</div>';
    if (R.parts && R.verdict!=='kill') h += '<div class="lb-parts">' + Object.keys(R.parts).map(function(k){
        return '<div><b>' + R.parts[k] + '</b><span>' + e(k) + '</span></div>'; }).join('') + '</div>';
    h += '</div>';
  }
  if (R.ladder && R.ladder.length) {
    h += '<div class="lb-card"><b class="lb-lb">What you can charge, and keep</b>' +
      '<div class="lb-tbl"><table><thead><tr><th>How many</th><th>Price each</th><th>You keep</th><th>Margin</th><th>Postage</th></tr></thead><tbody>' +
      R.ladder.map(function(r){ return '<tr' + (r.margin<35?' class="bad"':'') + '><td><b>' + e(r.name) + '</b><br><small>' + e(r.qty) + '</small></td><td><b>' + m2(r.price) + '</b></td><td>' + m2(r.keep) + '</td><td>' + r.margin + '%</td><td><small>' + m2(r.ship) + '</small></td></tr>'; }).join('') +
      '</tbody></table></div><p class="lb-mute">Worked out from your real blank cost, Stripe, the 7% tax you absorb, and postage — one box for a group, a single label on its own.</p></div>';
  }
  if (R.plan && R.plan.length) {
    h += '<div class="lb-card"><b class="lb-lb">The next 72 hours</b>' +
      R.plan.map(function(x,i){ return '<div class="lb-step"><span>' + (i+1) + '</span><div><b>' + e(x.h) + '</b><p>' + e(x.b) + '</p></div></div>'; }).join('') + '</div>';
  }
  if (R.artistly) {
    h += '<div class="lb-card"><b class="lb-lb">Ready to run in Artistly</b><pre class="lb-pre">' + e(R.artistly) + '</pre>' +
      '<div class="lb-acts"><button class="lb-b sm" onclick="TTLAB.copyText(this,\'' + q(R.artistly) + '\')">Copy the prompt</button></div></div>';
  }
  if (R.offer) {
    h += '<div class="lb-card"><b class="lb-lb">The line that offers it to a group</b><pre class="lb-pre">' + e(R.offer) + '</pre>' +
      '<div class="lb-acts"><button class="lb-b sm" onclick="TTLAB.copyText(this,\'' + q(R.offer) + '\')">Copy it</button></div>' +
      '<p class="lb-mute">{org} fills in with their name when it lands on a lead.</p></div>';
  }
  h += '<div class="lb-card"><div class="lb-acts">' +
    '<button class="lb-b gold" onclick="TTLAB.save()">Save</button>' +
    (P.id && R.verdict!=='kill' ? '<button class="lb-b green" onclick="TTLAB.offerStart(\'' + q(P.id) + '\')">Offer it to a group →</button>' : '') +
    (P.id ? '<button class="lb-b sm" onclick="TTLAB.remove()">Delete</button>' : '') +
    '</div></div>';
  return h;
}
function vOffer(){
  var O = S.offer || {}, L = S.leads || [];
  var h = '<div class="lb-acts"><button class="lb-b" onclick="TTLAB.back()">← Back</button></div>';
  h += '<h2 class="lb-h">Offer “' + e(O.title||'') + '” to a group</h2>';
  if (S.msg) h += '<div class="lb-msg">' + e(S.msg) + '</div>';
  h += '<div class="lb-card"><b class="lb-lb">Which business</b><div class="lb-acts">' +
    [['orlando','Orlando Group Orders'],['ggfg','GGFG Fundraising'],['gpts','GPTS'],['web','AI Web Solutions']].map(function(x){
      return '<button class="lb-b' + (S.biz===x[0]?' gold':'') + '" onclick="TTLAB.biz(\'' + x[0] + '\')">' + e(x[1]) + '</button>'; }).join('') + '</div></div>';
  if (!L.length) return h + '<div class="lb-empty">No leads loaded for that business yet. Load the starter list in the Outreach Machine first.</div>';
  var n = Object.keys(S.pick).filter(function(k){ return S.pick[k]; }).length;
  h += '<div class="lb-card"><b class="lb-lb">Pick who gets it <span class="lb-num">' + n + ' picked</span></b>' +
    '<p class="lb-mute" style="margin-top:0">Five is the right number. This is a test, not a blast.</p>' +
    '<div class="lb-picks">' + L.slice(0,80).map(function(x){
      return '<label class="lb-pk' + (S.pick[x.id]?' on':'') + '"><input type="checkbox"' + (S.pick[x.id]?' checked':'') + ' onchange="TTLAB.pick(\'' + q(x.id) + '\',this.checked)"> <b>' + e(x.org) + '</b><span>' + e(x.city||'') + '</span></label>';
    }).join('') + '</div>' +
    '<div class="lb-acts"><button class="lb-b green" onclick="TTLAB.send()"' + (n?'':' disabled') + '>Put it on ' + n + ' call' + (n===1?'':'s') + ' for today</button></div></div>';
  return h;
}

function vPress(){
  var B = S.blanks || {};
  var h = '<div class="lb-acts"><button class="lb-b" onclick="TTLAB.back()">\u2190 Back</button></div>' +
    '<h2 class="lb-h">What you can press</h2>' +
    '<p class="lb-mute">This is <b>your</b> list, not a guess. Write how you press each one. Leave it blank, or write <b>NOT in-house</b>, only for something you would have to buy in \u2014 that is the one thing that kills a product outright.</p>';
  if (S.msg) h += '<div class="lb-msg">' + e(S.msg) + '</div>';
  h += '<div class="lb-card"><div class="lb-form">' + Object.keys(B).map(function(k){
    return '<label>' + e(B[k].name) + ' <small>blank ' + m2(B[k].cost) + '</small>' +
      '<input value="' + e(S.press[k] != null ? S.press[k] : (B[k].how||'')) + '" placeholder="DTF, sublimation, cap press\u2026" oninput="TTLAB.setPress(\'' + q(k) + '\',this.value)"></label>';
  }).join('') + '</div>' +
  '<div class="lb-acts"><button class="lb-b gold" onclick="TTLAB.savePress()">Save what you can press</button></div></div>';
  return h;
}

function draw(){ var b=$('lbBody'); if(!b) return; if(!S.list && !S.cur){ b.innerHTML='<div class="lb-empty">Loading…</div>'; return; }
  b.innerHTML = S.view==='offer' ? vOffer() : (S.view==='press' ? vPress() : (S.cur ? vEdit() : vList())); }
function rescore(){
  clearTimeout(S.t);
  S.t = setTimeout(function(){
    post({a:'score', product:S.cur}).then(function(r){ if (r.product){ S.res = r.product; draw(); } });
  }, 250);
}
var CSS = '<style>' +
'.lb-wrap{font:16px/1.5 system-ui,-apple-system,Segoe UI,sans-serif;color:#2A241E;max-width:1000px;margin:0 auto}' +
'.lb-h{font-size:1.5rem;margin:14px 0 8px}.lb-mute{color:#6b5d4a}.lb-wrap small{color:#6b5d4a}' +
'.lb-acts{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0}' +
'.lb-b{appearance:none;border:2px solid #2A241E;background:#fff;color:#2A241E;font:800 15px/1 system-ui;padding:12px 15px;border-radius:12px;cursor:pointer;display:inline-flex;align-items:center}' +
'.lb-b.gold{background:#C9A24E;border-color:#C9A24E;color:#14110D}.lb-b.green{background:#1F8A4C;border-color:#1F8A4C;color:#fff}' +
'.lb-b.sm{font-size:13px;padding:8px 11px;border-width:1px}.lb-b:disabled{opacity:.4;cursor:default}' +
'.lb-card{background:#fff;border:2px solid #e7dcc8;border-radius:14px;padding:14px 16px;margin-bottom:12px}' +
'.lb-lb{display:block;font-size:1.05rem;margin-bottom:10px}' +
'.lb-head{display:flex;justify-content:space-between;gap:12px;align-items:flex-start}' +
'.lb-t{font-size:1.2rem;display:block}.lb-sub{font-size:14px;color:#6b5d4a;margin-top:2px}' +
'.lb-v{text-align:center;border-radius:12px;padding:10px 14px;min-width:132px}' +
'.lb-v b{display:block;font:800 19px/1.1 system-ui}.lb-v span{font-size:13px;font-weight:700;opacity:.85}' +
'.lb-build{background:#1F8A4C;color:#fff}.lb-test{background:#C9A24E;color:#14110D}.lb-kill{background:#3f3f46;color:#fff}' +
'.lb-res{border-color:#C9A24E}.lb-res .lb-v{margin-bottom:10px}' +
'.lb-why{font-size:17px;font-weight:700;margin:0 0 12px}' +
'.lb-gates{display:grid;gap:8px}' +
'.lb-g{border-radius:11px;padding:11px 13px;border:2px solid}' +
'.lb-g.ok{background:#e3f3ea;border-color:#2E7D5E;color:#174535}.lb-g.no{background:#fff1f3;border-color:#E11D48;color:#9f1239}' +
'.lb-g b{display:block;font-size:15px;margin-bottom:3px}.lb-g span{font-size:14px;line-height:1.45}' +
'.lb-parts{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:8px;margin-top:12px}' +
'.lb-parts div{background:#FBF6EE;border:1px solid #efe4d0;border-radius:10px;padding:9px;text-align:center}' +
'.lb-parts b{display:block;font-size:1.4rem}.lb-parts span{font-size:12px;color:#6b5d4a;font-weight:700}' +
'.lb-form{display:grid;grid-template-columns:1fr 1fr;gap:11px}.lb-form .wide{grid-column:1/-1}' +
'.lb-form label{display:flex;flex-direction:column;gap:5px;font-size:13px;font-weight:700;color:#5b4d3a}' +
'.lb-form input,.lb-form select{font:inherit;font-size:15px;border:2px solid #e0d3c0;border-radius:10px;padding:10px 11px;width:100%;box-sizing:border-box}' +
'.lb-form input[type=range]{padding:0;border:0;height:30px}' +
'.lb-ends{font-size:12px;color:#8b7d66;font-weight:600;display:flex;justify-content:space-between}.lb-ends i{font-style:normal}' +
'.lb-num{background:#14110D;color:#F3D27A;border-radius:8px;padding:3px 9px;font-size:14px}' +
'.lb-tbl{overflow-x:auto;border:2px solid #e7dcc8;border-radius:12px}' +
'.lb-tbl table{width:100%;border-collapse:collapse;font-size:15px}' +
'.lb-tbl th,.lb-tbl td{text-align:left;padding:10px 12px;border-bottom:1px solid #f1ece2}' +
'.lb-tbl th{font-size:12px;text-transform:uppercase;letter-spacing:.04em;color:#6b5d4a;background:#FBF6EE}' +
'.lb-tbl tr.bad td{background:#fff1f3}' +
'.lb-step{display:flex;gap:11px;margin-bottom:11px;align-items:flex-start}' +
'.lb-step span{background:#14110D;color:#F3D27A;font:800 14px/1 system-ui;border-radius:9px;padding:10px 12px;flex:0 0 auto}' +
'.lb-step b{display:block;font-size:15px;margin-bottom:2px}.lb-step p{margin:0;font-size:15px;line-height:1.45;color:#4a4036}' +
'.lb-pre{white-space:pre-wrap;font:15px/1.55 system-ui;margin:0;color:#000;background:#FBF6EE;border-radius:10px;padding:12px 13px}' +
'.lb-msg{background:#e3f3ea;border:2px solid #2E7D5E;color:#1c5340;border-radius:12px;padding:11px 14px;margin:10px 0;font-weight:700}' +
'.lb-empty{background:#FBF6EE;border:2px dashed #d9c9a8;border-radius:14px;padding:18px;color:#5b4d3a}' +
'.lb-picks{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:8px}' +
'.lb-pk{display:flex;gap:8px;align-items:center;border:2px solid #e7dcc8;border-radius:11px;padding:10px 12px;cursor:pointer;font-size:14px;background:#fff}' +
'.lb-pk.on{border-color:#1F8A4C;background:#e3f3ea}.lb-pk b{flex:1}.lb-pk span{color:#6b5d4a;font-size:12px}' +
'@media(max-width:760px){.lb-form{grid-template-columns:1fr}.lb-head{flex-direction:column}.lb-v{min-width:0;width:100%}}' +
'</style>';
window.TTLAB = {
  has: function(t){ return !!TABS[t]; },
  html: function(){ setTimeout(function(){ if (!S.list) load(); else draw(); }, 0); return CSS + '<div class="lb-wrap"><div id="lbBody"><div class="lb-empty">Loading…</div></div></div>'; },
  bind: function(){ draw(); },
  refresh: function(){ S.msg=''; S.list=null; S.cur=null; S.view='list'; draw(); load(); },
  back: function(){ S.cur=null; S.offer=null; S.view='list'; S.msg=''; S.list=null; draw(); load(); },
  make: function(){ S.cur = blank(); S.res=null; S.msg=''; S.view='edit'; draw(); rescore(); window.scrollTo(0,0); },
  open: function(id){ get('?a=get&p=' + encodeURIComponent(id)).then(function(r){ if (r.error){ S.msg=r.error; draw(); return; }
    S.cur = r.product; S.res = r.product; S.view='edit'; S.msg=''; draw(); window.scrollTo(0,0); }); },
  set: function(k,v){ S.cur[k]=v; if (k==='demand'||k==='competition'||k==='group_fit') draw(); rescore(); },
  copyText: function(btn,t){ copy(t,btn); },
  save: function(){
    if (S.busy) return;
    if (!String(S.cur.title||'').trim()){ S.msg='Give it a name first.'; draw(); return; }
    S.busy=true; S.msg='Saving…'; draw();
    post({a:'save', id:S.cur.id||'', product:S.cur}).then(function(r){ S.busy=false;
      if (r.error){ S.msg=r.error; draw(); return; }
      S.cur = r.product; S.res = r.product; S.msg='Saved.'; draw(); });
  },
  remove: function(){ if (!S.cur.id) return; if (!confirm('Delete this product idea?')) return;
    post({a:'delete', id:S.cur.id}).then(function(){ S.cur=null; S.list=null; S.msg='Deleted.'; S.view='list'; draw(); load(); }); },
  offerStart: function(id){
    get('?a=get&p=' + encodeURIComponent(id)).then(function(r){
      if (r.error){ S.msg=r.error; draw(); return; }
      S.offer = r.product; S.cur=null; S.pick={}; S.view='offer'; S.msg=''; draw(); TTLAB.biz(S.biz);
    });
  },
  biz: function(b){ S.biz=b; S.leads=null; S.pick={}; draw();
    fetch('../api/machine.php?a=all&b=' + encodeURIComponent(b), {headers:{'X-TT-Key':K()}, cache:'no-store'})
      .then(function(r){ return r.json(); })
      .then(function(d){ S.leads = (d.all||[]).filter(function(x){ return !x.archived && !x.spam && x.stage!=='lost'; }); draw(); }); },
  pick: function(id,on){ S.pick[id]=on; draw(); },
  press: function(){ S.press={}; S.cur=null; S.view='press'; S.msg=''; draw(); window.scrollTo(0,0); },
  setPress: function(k,v){ S.press[k]=v; },
  savePress: function(){
    if (S.busy) return; S.busy=true; S.msg='Saving\u2026'; draw();
    var out = {}; Object.keys(S.blanks).forEach(function(k){ out[k] = (S.press[k] != null ? S.press[k] : (S.blanks[k].how||'')); });
    post({a:'press', press:out}).then(function(r){ S.busy=false;
      S.msg = r.error ? r.error : 'Saved. Every product is scored against this from now on.';
      S.list=null; draw(); load(); });
  },
  send: function(){
    if (S.busy) return;
    var ids = Object.keys(S.pick).filter(function(k){ return S.pick[k]; });
    if (!ids.length) return;
    S.busy=true; S.msg='Queueing…'; draw();
    post({a:'offer', id:S.offer.id, biz:S.biz, leads:ids}).then(function(r){ S.busy=false;
      S.msg = r.error ? r.error : ('Done. ' + r.queued + ' lead' + (r.queued===1?'':'s') + ' now have this offer as their opening line, due today. Open the Outreach Machine and call them.');
      S.pick={}; draw(); });
  }
};
(function(){
  function add(){
    var nav = document.getElementById('tabs');
    if (!nav || !nav.querySelector('button[data-t]')) return setTimeout(add, 250);
    if (nav.querySelector('button[data-t="lab"]')) return;
    var b = document.createElement('button');
    b.type='button'; b.dataset.t='lab'; b.setAttribute('aria-pressed','false');
    b.innerHTML = '🧪 The Product Lab <span class="n" id="n-lab" hidden></span>';
    var after = nav.querySelector('button[data-t="narr"]') || nav.querySelector('button[data-t="orl"]');
    if (after && after.nextSibling) nav.insertBefore(b, after.nextSibling); else nav.insertBefore(b, nav.firstChild);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', add); else add();
})();
})();
