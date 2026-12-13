/* 3G's Command Center: RUNNING COSTS (TTCOST).
   What it actually costs to run the machine. Measured off the real meters, converted at rates
   he owns, with a limit per tool so nothing can quietly run up a bill. Backend: ../api/costs.php */
(function(){
var TABS = {costs:'Running costs'};
var S = {d:null, view:'now', msg:'', err:'', busy:false, m:'', rates:null, caps:null, fixed:null};
function $(i){ return document.getElementById(i); }
function e(s){ return String(s==null?'':s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function K(){ try { return sessionStorage.getItem('ttDesk') || ''; } catch(x){ return ''; } }
function get(p){ return fetch('../api/costs.php' + (p||''), {headers:{'X-TT-Key':K()}, cache:'no-store'}).then(function(r){ return r.json(); }); }
function post(b){ return fetch('../api/costs.php', {method:'POST', headers:{'Content-Type':'application/json','X-TT-Key':K()}, body:JSON.stringify(b)}).then(function(r){ return r.json(); }); }
function m2(n){ var v = +n||0; return '$' + (v<1 && v>0 ? v.toFixed(4) : v.toFixed(2)); }
function num(n){ return (+n||0).toLocaleString(); }
function take(d){ S.d=d; S.rates=JSON.parse(JSON.stringify(d.rates||{})); S.caps=JSON.parse(JSON.stringify(d.caps||{})); S.fixed=JSON.parse(JSON.stringify(d.fixed_rows||[])); }
function load(m){ return get(m?('?m='+encodeURIComponent(m)):'').then(function(d){
  if (d.error){ S.err=d.error; draw(); return; } take(d); S.m=d.month; draw(); }); }
function tile(l,v,s,cls){ return '<div class="card tile"><div class="l">'+e(l)+'</div><div class="v '+(cls||'')+'">'+e(v)+'</div><div class="s">'+e(s||'')+'</div></div>'; }
function nav(){
  var V=[['now','This month'],['rates','Rates & limits'],['fixed','Fixed costs']];
  return '<div class="filters">'+V.map(function(v){
    return '<button class="btn'+(S.view===v[0]?'':' ghost')+' sm" onclick="TTCOST.go(\''+v[0]+'\')">'+e(v[1])+'</button>'; }).join('')+
    '<select class="f" style="max-width:150px" onchange="TTCOST.month(this.value)">'+
    (S.d.months||[]).map(function(m){ return '<option value="'+e(m)+'"'+(S.m===m?' selected':'')+'>'+e(m)+'</option>'; }).join('')+
    '</select></div>';
}
function vNow(){
  var d=S.d; if(!d) return '<div class="empty">Loading…</div>';
  var h='<h2>💵 What it costs to run this</h2>'+nav();
  if (S.msg) h+='<div class="card alert"><b>'+e(S.msg)+'</b></div>';
  if (S.err) h+='<div class="card alert red"><b class="err">'+e(S.err)+'</b></div>';
  var live = S.m === d.months[0];
  h+='<div class="grid">'+
    tile('AI this month', m2(d.ai), num(d.calls)+' calls')+
    tile('Fixed every month', m2(d.fixed), 'hosting, domains, the rest')+
    tile('Total so far', m2(d.total), S.m)+
    tile(live?'Headed for':'Month total', m2(live?d.total_projected:d.total), live?'if the month keeps this pace':'final', (d.total_projected>60?'neg':'pos'))+
    '</div>';
  if (!d.calls) h+='<div class="card alert"><b>Nothing metered yet this month.</b><p class="mute">The meter starts counting the moment a tool spends. Tap <b>Log a test</b> below to prove it works without spending a cent.</p></div>';
  var nw=(d.tools||[]).filter(function(t){return !t.wired;}).map(function(t){return t.name;});
  if (nw.length) h+='<div class="card"><b>Still to wire up</b><p class="mute">'+e(nw.join(', '))+' do not report yet, so a zero next to them means <b>not counted</b>, not <b>not spent</b>.</p></div>';

  h+='<h2>Where it went</h2><div class="card"><table><tr><th>Tool</th><th class="r">Calls</th><th class="r">Spent</th><th class="r">Limit</th></tr>'+
    (d.tools||[]).map(function(t){
      var over = t.cap>0 && t.usd>=t.cap;
      var near = t.cap>0 && !over && t.usd >= t.cap*0.8;
      return '<tr><td><b>'+e(t.name)+'</b>'+
        (t.wired?'':' <span class="pill">not metered yet</span>')+
        (t.calls?('<div class="mute">'+Object.keys(t.models||{}).map(function(k){
          var mm=t.models[k]; return e(k)+' · '+num(Math.round(mm.units))+' '+e(mm.unit||'')+' · '+m2(mm.usd); }).join('<br>')+'</div>'):'')+
        '</td><td class="r">'+num(t.calls)+'</td><td class="r"><b>'+m2(t.usd)+'</b></td>'+
        '<td class="r">'+(t.cap>0?('<span class="pill'+(over?' st-new':'')+'">'+m2(t.cap)+(over?' hit':(near?' close':''))+'</span>'):'<span class="mute">none</span>')+'</td></tr>'; }).join('')+
    '</table></div>';

  if (Object.keys(d.meters||{}).length){
    h+='<h2>Straight off the meters</h2><div class="card"><table><tr><th>Meter</th><th class="r">Used this month</th><th class="r">Monthly cap</th></tr>'+
      Object.keys(d.meters).map(function(k){ var m=d.meters[k];
        return '<tr><td>'+e(m.name)+'</td><td class="r">'+num(m.chars)+' characters</td><td class="r">'+num(m.cap)+'</td></tr>'; }).join('')+
      '</table><p class="mute">These counters already existed on the server. They are read, not estimated.</p></div>';
  }
  h+='<div class="card"><b>Note to yourself</b><textarea id="coNote" rows="2" placeholder="Anything you want to remember about this month’s spend">'+e(d.note||'')+'</textarea>'+
    '<button class="btn sm" onclick="TTCOST.note()">Save note</button>'+
    '<button class="btn ghost sm" onclick="TTCOST.test()">Log a test</button>'+
    '<button class="btn ghost sm" onclick="TTCOST.refresh()">↻ Refresh</button></div>';
  return h;
}
function vRates(){
  var d=S.d; if(!d) return '<div class="empty">Loading…</div>';
  var h='<h2>💵 Rates & limits</h2>'+nav();
  if (S.msg) h+='<div class="card alert"><b>'+e(S.msg)+'</b></div>';
  h+='<div class="card"><b>What each thing costs</b><p class="mute">Model prices move. When they do, change the number here and every figure on this page follows.</p>'+
    '<table><tr><th>What</th><th class="r">Dollars</th><th class="r">Per</th><th>Counted in</th></tr>'+
    Object.keys(S.rates).map(function(k){ var r=S.rates[k];
      return '<tr><td><b>'+e(r.name||k)+'</b><div class="mute">'+e(k)+'</div></td>'+
        '<td class="r"><input class="num" value="'+e(r.usd)+'" oninput="TTCOST.rate(\''+e(k)+'\',\'usd\',this.value)"></td>'+
        '<td class="r"><input class="num" value="'+e(r.per)+'" oninput="TTCOST.rate(\''+e(k)+'\',\'per\',this.value)"></td>'+
        '<td class="mute">'+e(r.unit)+'</td></tr>'; }).join('')+
    '</table><button class="btn" onclick="TTCOST.saveRates()"'+(S.busy?' disabled':'')+'>Save rates</button></div>';

  h+='<div class="card"><b>Stop-spending limit, per tool</b><p class="mute">Put a dollar figure on a tool and it stops when it gets there. Leave it at 0 for no limit.</p>'+
    '<table><tr><th>Tool</th><th class="r">Limit a month</th><th class="r">Spent this month</th></tr>'+
    (d.tools||[]).map(function(t){
      return '<tr><td><b>'+e(t.name)+'</b></td>'+
        '<td class="r"><input class="num" value="'+e(S.caps[t.key]||0)+'" oninput="TTCOST.cap(\''+e(t.key)+'\',this.value)"></td>'+
        '<td class="r">'+m2(t.usd)+'</td></tr>'; }).join('')+
    '</table><button class="btn" onclick="TTCOST.saveCaps()"'+(S.busy?' disabled':'')+'>Save limits</button></div>';
  return h;
}
function vFixed(){
  var d=S.d; if(!d) return '<div class="empty">Loading…</div>';
  var h='<h2>💵 Fixed costs</h2>'+nav();
  if (S.msg) h+='<div class="card alert"><b>'+e(S.msg)+'</b></div>';
  h+='<div class="card"><b>What you pay whether you use it or not</b>'+
    '<table><tr><th>What</th><th class="r">Dollars</th><th>Every</th><th>Note</th><th class="r"></th></tr>'+
    (S.fixed||[]).map(function(f,i){
      return '<tr><td><input value="'+e(f.what)+'" oninput="TTCOST.fx('+i+',\'what\',this.value)"></td>'+
        '<td class="r"><input class="num" value="'+e(f.usd)+'" oninput="TTCOST.fx('+i+',\'usd\',this.value)"></td>'+
        '<td><select class="f" onchange="TTCOST.fx('+i+',\'every\',this.value)"><option value="month"'+(f.every!=='year'?' selected':'')+'>month</option><option value="year"'+(f.every==='year'?' selected':'')+'>year</option></select></td>'+
        '<td><input value="'+e(f.note||'')+'" oninput="TTCOST.fx('+i+',\'note\',this.value)"></td>'+
        '<td class="r"><button class="btn red sm" onclick="TTCOST.fxDel('+i+')">✕</button></td></tr>'; }).join('')+
    '</table><button class="btn ghost sm" onclick="TTCOST.fxAdd()">➕ Add a cost</button>'+
    '<button class="btn" onclick="TTCOST.saveFixed()"'+(S.busy?' disabled':'')+'>Save</button>'+
    '<p class="mute">Yearly costs are divided by twelve so the monthly total is honest.</p></div>';
  h+='<div class="card"><b>Not on this page on purpose</b><p class="mute">Stripe takes its cut out of each sale and the blanks, film and postage are costed per order — those already come off the margin in <b>Costs &amp; settings</b> and the Product Lab. Counting them twice would make every product look worse than it is.</p></div>';
  return h;
}
function draw(){ var b=$('coBody'); if(!b) return;
  b.innerHTML = S.view==='rates'?vRates():(S.view==='fixed'?vFixed():vNow()); }

window.TTCOST = {
  has: function(t){ return !!TABS[t]; },
  html: function(){ setTimeout(function(){ if(!S.d) load(); else draw(); },0);
    return '<div id="coBody"><div class="empty">Reading the meters…</div></div>'; },
  bind: function(){ draw(); },
  go: function(v){ S.view=v; S.msg=''; S.err=''; draw(); window.scrollTo(0,0); },
  month: function(m){ S.m=m; load(m); },
  refresh: function(){ S.d=null; load(S.m); },
  rate: function(k,f,v){ if(S.rates[k]) S.rates[k][f]= f==='per'?parseInt(v,10)||1:parseFloat(v)||0; },
  cap: function(k,v){ S.caps[k]=parseFloat(v)||0; },
  fx: function(i,f,v){ if(S.fixed[i]) S.fixed[i][f]= f==='usd'?(parseFloat(v)||0):v; },
  fxAdd: function(){ S.fixed.push({what:'',usd:0,every:'month',note:''}); draw(); },
  fxDel: function(i){ S.fixed.splice(i,1); draw(); },
  saveRates: function(){ if(S.busy)return; S.busy=true; draw();
    post({a:'rates',rates:S.rates}).then(function(d){ S.busy=false;
      if(d.error){S.err=d.error;draw();return;} take(d); S.msg='Rates saved. Every number on this page uses them now.'; draw(); }); },
  saveCaps: function(){ if(S.busy)return; S.busy=true; draw();
    post({a:'caps',caps:S.caps}).then(function(d){ S.busy=false;
      if(d.error){S.err=d.error;draw();return;} take(d); S.msg='Limits saved.'; draw(); }); },
  saveFixed: function(){ if(S.busy)return; S.busy=true; draw();
    post({a:'fixed',fixed:S.fixed}).then(function(d){ S.busy=false;
      if(d.error){S.err=d.error;draw();return;} take(d); S.msg='Saved.'; draw(); }); },
  note: function(){ post({a:'note',note:($('coNote')||{}).value||''}).then(function(d){
      if(d.error){S.err=d.error;draw();return;} take(d); S.msg='Noted.'; draw(); }); },
  test: function(){ post({a:'test'}).then(function(d){
      if(d.error){S.err=d.error;draw();return;} take(d); S.msg='Meter works: '+(d.logged||'logged'); S.view='now'; draw(); }); }
};
(function(){
  function add(){
    var nav=document.getElementById('tabs');
    if(!nav||!nav.querySelector('button[data-t]')) return setTimeout(add,250);
    if(nav.querySelector('button[data-t="costs"]')) return;
    var b=document.createElement('button');
    b.type='button'; b.dataset.t='costs'; b.setAttribute('aria-pressed','false');
    b.innerHTML='💵 Running costs <span class="n" id="n-costs" hidden></span>';
    nav.appendChild(b);
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',add); else add();
})();
})();
