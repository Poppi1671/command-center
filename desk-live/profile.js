/* 3G's Command Center: SETUP (TTPROF).
   The business itself, described in one place. The tools read from here instead of having
   the owner's name, town, lanes, prices and margin rules written into their code.
   Change these and the same Command Center runs a different business. Backend: ../api/profile.php */
(function(){
var TABS = {setup:'Setup'};
var S = {d:null, p:null, msg:'', err:'', busy:false};
function $(i){ return document.getElementById(i); }
function e(s){ return String(s==null?'':s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function K(){ try { return sessionStorage.getItem('ttDesk') || ''; } catch(x){ return ''; } }
function load(){ return fetch('../api/profile.php', {headers:{'X-TT-Key':K()}, cache:'no-store'})
  .then(function(r){ return r.json(); })
  .then(function(d){ if (d.error){ S.err=d.error; draw(); return; }
    S.d=d; S.p=JSON.parse(JSON.stringify(d.profile||{})); draw(); })
  .catch(function(){ S.err='Could not reach the server.'; draw(); }); }
function post(b){ return fetch('../api/profile.php', {method:'POST',
  headers:{'Content-Type':'application/json','X-TT-Key':K()}, body:JSON.stringify(b)})
  .then(function(r){ return r.json(); }); }

function fld(k, label, help, wide){
  return '<label class="mute">'+e(label)+'</label>'+
    '<input id="pf-'+k+'" value="'+e(S.p[k]==null?'':S.p[k])+'" oninput="TTPROF.set(\''+k+'\',this.value)">'+
    (help?'<p class="mute" style="margin:2px 0 10px">'+e(help)+'</p>':'<div style="height:8px"></div>');
}
function area(k, label, help, rows){
  return '<label class="mute">'+e(label)+'</label>'+
    '<textarea id="pf-'+k+'" rows="'+(rows||4)+'" oninput="TTPROF.set(\''+k+'\',this.value)">'+e(S.p[k]==null?'':S.p[k])+'</textarea>'+
    (help?'<p class="mute" style="margin:2px 0 10px">'+e(help)+'</p>':'<div style="height:8px"></div>');
}
function vMain(){
  if (S.err) return '<h2>🏢 Setup</h2><div class="card alert red"><b class="err">'+e(S.err)+'</b></div>';
  if (!S.d) return '<div class="empty">Loading…</div>';
  var d = S.d, p = S.p;
  var h = '<h2>🏢 Setup · the business</h2>'+
    '<p class="mute">This is the one place the business is described. <b>The tools read from here</b> — '+
    'Product Research is told this when it thinks, and the Product Lab holds these margins. '+
    'Change them and the same Command Center runs a different business.</p>';
  if (S.msg) h += '<div class="card alert"><b>'+e(S.msg)+'</b></div>';
  if (S.err) h += '<div class="card alert red"><b class="err">'+e(S.err)+'</b></div>';

  h += '<div class="card"><b>Who you are</b><div style="height:8px"></div>'+
    fld('company','Business name','The name on everything.')+
    fld('short','Short name','Used where there is no room for the full name.')+
    fld('also','Second brand, if any','Leave empty if there is only one.')+
    fld('owner','Owner')+
    fld('town','Town','Research uses this for local angles.')+
    fld('site','Website','Leave empty to use this server’s own address.')+
    '</div>';

  h += '<div class="card"><b>What you make</b><div style="height:8px"></div>'+
    area('prints','What you print, and how','One line. This is exactly what the AI is told you can produce.',2)+
    area('lanes','The lanes you sell in','One per line. Research and the Product Lab stay inside these.',8)+
    '</div>';

  h += '<div class="card"><b>What you charge</b>'+
    '<p class="mute">Retail price per item. These are what the AI quotes and compares against.</p>'+
    '<table><tr><th>Item</th><th class="r">Retail price</th></tr>'+
    Object.keys(d.price_names||{}).map(function(k){
      var v = (p.prices||{})[k];
      return '<tr><td>'+e(d.price_names[k])+'</td><td class="r"><input class="num" value="'+e(v==null?'':v)+
        '" oninput="TTPROF.price(\''+e(k)+'\',this.value)"></td></tr>'; }).join('')+
    '</table><p class="mute">Leave one at 0 if you do not sell it.</p></div>';

  h += '<div class="card"><b>The margin rules</b>'+
    '<p class="mute">The Product Lab kills anything that cannot hold the floor. These two numbers decide it.</p>'+
    '<div class="two"><div><label class="mute">Floor — never go below (%)</label>'+
    '<input class="num" id="pf-floor" value="'+e(p.floor)+'" oninput="TTPROF.set(\'floor\',this.value)"></div>'+
    '<div><label class="mute">Target — aim for (%)</label>'+
    '<input class="num" id="pf-target" value="'+e(p.target)+'" oninput="TTPROF.set(\'target\',this.value)"></div></div>'+
    '<p class="mute">The target cannot be below the floor.</p></div>';

  h += '<div class="card"><b>Your words, and the lines you will not cross</b><div style="height:8px"></div>'+
    area('phrases','Your phrases','One per line. The AI can use these; it will not invent others for you.',4)+
    area('never','Never suggest','What the AI must never put on a product. Keep this strict — it is what keeps you out of trouble.',2)+
    '</div>';

  h += '<div class="card"><b>What the AI is actually told</b>'+
    '<p class="mute">Everything above, as one paragraph. This is handed to Product Research every time it thinks. '+
    'If something here is wrong, the research will be wrong.</p>'+
    '<p class="msgbody" style="background:var(--bg);border:1px solid var(--line);border-radius:10px;padding:12px;font-size:14px;line-height:1.5">'+
    e(d.shopline||'')+'</p>'+
    '<p class="mute">Save to update this.</p></div>';

  h += '<div class="card"><button class="btn" onclick="TTPROF.save()"'+(S.busy?' disabled':'')+'>'+
    (S.busy?'Saving…':'Save the business')+'</button>'+
    '<button class="btn ghost" onclick="TTPROF.reload()">Undo my changes</button>'+
    '<button class="btn red" onclick="TTPROF.reset()">Put everything back to the shipped values</button></div>';
  return h;
}
function draw(){ var b=$('pfBody'); if(!b) return; b.innerHTML = vMain(); }

window.TTPROF = {
  has: function(t){ return !!TABS[t]; },
  html: function(){ setTimeout(function(){ if(!S.d) load(); else draw(); },0);
    return '<div id="pfBody"><div class="empty">Loading…</div></div>'; },
  bind: function(){ draw(); },
  set: function(k,v){ S.p[k]=v; },
  price: function(k,v){ if(!S.p.prices) S.p.prices={}; S.p.prices[k]=parseFloat(v)||0; },
  reload: function(){ S.d=null; S.msg=''; S.err=''; draw(); load(); },
  save: function(){
    if (S.busy) return;
    S.busy=true; S.msg=''; S.err=''; draw();
    post({a:'save', profile:S.p}).then(function(r){
      S.busy=false;
      if (r.error){ S.err=r.error; draw(); return; }
      S.msg='Saved. Product Research and the Product Lab use this from their next run.';
      S.d=null; load();
    });
  },
  reset: function(){
    if (!window.confirm('Put every field back to the values this shipped with? Your changes are lost.')) return;
    post({a:'reset'}).then(function(){ S.msg='Back to the shipped values.'; S.d=null; load(); });
  }
};
(function(){
  function add(){
    var nav=document.getElementById('tabs');
    if(!nav||!nav.querySelector('button[data-t]')) return setTimeout(add,250);
    if(nav.querySelector('button[data-t="setup"]')) return;
    var b=document.createElement('button');
    b.type='button'; b.dataset.t='setup'; b.setAttribute('aria-pressed','false');
    b.innerHTML='🏢 Setup <span class="n" id="n-setup" hidden></span>';
    nav.appendChild(b);
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',add); else add();
})();
})();
