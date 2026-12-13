/* 3G's Command Center: WHAT'S ON (TTSTAT).
   One screen that answers "why isn't this working?". Every service the Command Center leans on,
   on or off, what it powers and what to do about it. Backend: ../api/status.php
   It never shows a key, a password or a token - only whether one is there. */
(function(){
var TABS = {whats:"What's on"};
var S = {d:null, err:'', busy:false};
function $(i){ return document.getElementById(i); }
function e(s){ return String(s==null?'':s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function K(){ try { return sessionStorage.getItem('ttDesk') || ''; } catch(x){ return ''; } }
function load(){ S.busy=true;
  return fetch('../api/status.php', {headers:{'X-TT-Key':K()}, cache:'no-store'})
    .then(function(r){ return r.json(); })
    .then(function(d){ S.busy=false; if (d.error){ S.err=d.error; } else { S.d=d; S.err=''; } draw(); })
    .catch(function(){ S.busy=false; S.err='Could not reach the server.'; draw(); }); }
function when(ts){ return new Date((+ts||0)*1000).toLocaleTimeString([], {hour:'numeric', minute:'2-digit'}); }

function vMain(){
  var d = S.d;
  if (S.err) return '<h2>⚙️ What’s on</h2><div class="card alert red"><b class="err">'+e(S.err)+'</b></div>';
  if (!d) return '<div class="empty">Checking every service…</div>';
  var off = (d.rows||[]).filter(function(r){ return !r.on; });
  var h = '<h2>⚙️ What’s on</h2>'+
    '<p class="mute">Every service this machine leans on. Checked '+e(when(d.checked))+'. '+
    '<b>Nothing here shows a key or a password</b> — only whether one is set.</p>'+
    '<div class="filters"><button class="btn ghost sm" onclick="TTSTAT.refresh()">'+(S.busy?'Checking…':'↻ Check again')+'</button></div>';

  h += '<div class="grid">'+
    '<div class="card tile"><div class="l">Switched on</div><div class="v pos">'+d.on+' of '+d.total+'</div><div class="s">services reporting</div></div>'+
    '<div class="card tile"><div class="l">Needs a look</div><div class="v '+(off.length?'neg':'')+'">'+off.length+'</div><div class="s">'+(off.length?'see below':'all clear')+'</div></div>'+
    '<div class="card tile"><div class="l">PHP</div><div class="v" style="font-size:1.1rem">'+e(d.php)+'</div><div class="s">'+(d.gd?'image tools on':'image tools MISSING')+'</div></div>'+
    '</div>';

  h += '<div class="card"><table><tr><th>Service</th><th>What it powers</th><th class="r">State</th></tr>'+
    (d.rows||[]).map(function(r){
      return '<tr><td><b>'+e(r.name)+'</b>'+
        (r.note?'<div class="mute">'+e(r.note)+'</div>':'')+'</td>'+
        '<td class="mute">'+e(r.powers)+
        (r.todo?'<div style="margin-top:4px"><b>'+e(r.todo)+'</b></div>':'')+'</td>'+
        '<td class="r"><span class="pill '+(r.on?'st-shipped':'st-new')+'">'+(r.on?'ON':'OFF')+'</span></td></tr>'; }).join('')+
    '</table></div>';

  h += '<div class="card"><b>Reading this screen</b>'+
    '<p class="mute"><b>OFF is not always wrong.</b> Some things are off because you chose not to pay for them. '+
    'The column that matters is <b>what it powers</b> — if nothing you use is in that column, leave it off.</p></div>';
  return h;
}
function draw(){ var b=$('stBody'); if(!b) return; b.innerHTML = vMain(); }

window.TTSTAT = {
  has: function(t){ return !!TABS[t]; },
  html: function(){ setTimeout(function(){ if(!S.d) load(); else draw(); },0);
    return '<div id="stBody"><div class="empty">Checking every service…</div></div>'; },
  bind: function(){ draw(); },
  refresh: function(){ S.d=null; S.err=''; draw(); load(); }
};
(function(){
  function add(){
    var nav=document.getElementById('tabs');
    if(!nav||!nav.querySelector('button[data-t]')) return setTimeout(add,250);
    if(nav.querySelector('button[data-t="whats"]')) return;
    var b=document.createElement('button');
    b.type='button'; b.dataset.t='whats'; b.setAttribute('aria-pressed','false');
    b.innerHTML='⚙️ What’s on <span class="n" id="n-whats" hidden></span>';
    nav.appendChild(b);
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',add); else add();
})();
})();
