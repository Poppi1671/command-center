/* 3G's Command Center: HOUSEKEEPING (TTTIDY).
   Finds every old backup, preview and leftover, shows what it is and what it costs in space,
   and deletes nothing until he ticks it and types DELETE. Backend: ../api/tidy.php */
(function(){
var TABS = {tidy:'Housekeeping'};
var S = {d:null, pick:{}, msg:'', err:'', busy:false, open:{backup:true,old:true,preview:true}, conf:''};
function $(i){ return document.getElementById(i); }
function e(s){ return String(s==null?'':s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function K(){ try { return sessionStorage.getItem('ttDesk') || ''; } catch(x){ return ''; } }
function get(){ return fetch('../api/tidy.php', {headers:{'X-TT-Key':K()}, cache:'no-store'}).then(function(r){ return r.json(); }); }
function post(b){ return fetch('../api/tidy.php', {method:'POST', headers:{'Content-Type':'application/json','X-TT-Key':K()}, body:JSON.stringify(b)}).then(function(r){ return r.json(); }); }
function mb(n){ n=+n||0; if(n<1024) return n+' B'; if(n<1048576) return (n/1024).toFixed(0)+' KB'; return (n/1048576).toFixed(1)+' MB'; }
function dt(ts){ return new Date((+ts||0)*1000).toLocaleDateString(undefined,{year:'numeric',month:'short',day:'numeric'}); }
function load(){ return get().then(function(d){ if(d.error){S.err=d.error;draw();return;} S.d=d; draw(); }); }
function tile(l,v,s,cls){ return '<div class="card tile"><div class="l">'+e(l)+'</div><div class="v '+(cls||'')+'">'+e(v)+'</div><div class="s">'+e(s||'')+'</div></div>'; }
var LABEL = {backup:'Old backups', old:'Retired files', preview:'Previews and drafts'};
var BLURB = {
  backup:'Copies made automatically every time something was changed. The live file is the one next to them.',
  old:'Files renamed .old or .orig when they were replaced.',
  preview:'Trial versions and draft pages that never became the real thing.'};
function picked(){ return Object.keys(S.pick).filter(function(k){ return S.pick[k]; }); }
function pickedBytes(){
  var n=0, P=S.pick, g=(S.d||{}).groups||{};
  Object.keys(g).forEach(function(k){ g[k].forEach(function(f){ if(P[f.id]) n+=f.size; }); });
  return n;
}
function vMain(){
  var d=S.d; if(!d) return '<div class="empty">Looking through every folder…</div>';
  var h='<h2>🧹 Housekeeping</h2>';
  if (S.msg) h+='<div class="card alert"><b>'+e(S.msg)+'</b></div>';
  if (S.err) h+='<div class="card alert red"><b class="err">'+e(S.err)+'</b></div>';
  h+='<div class="grid">'+
    tile('Files in use', (d.live||0).toLocaleString(), mb(d.live_bytes)+' of real work')+
    tile('Clutter found', (d.junk_count||0).toLocaleString(), mb(d.junk_bytes)+' you could get back', (d.junk_count>200?'neg':''))+
    tile('Protected', (d.protected||0).toLocaleString(), 'never offered for deletion')+
    tile('Ticked', picked().length.toLocaleString(), mb(pickedBytes())+' selected', (picked().length?'pos':''))+
    '</div>';
  if (!d.junk_count) return h+'<div class="card"><b>Nothing to clear. The place is clean.</b></div>';

  h+='<div class="card alert"><b>Nothing is deleted until you tick it and type DELETE.</b>'+
    '<p class="mute">Anything touching GPTS, your config, Stripe or checkout is <b>protected</b> — it is not even on this list. '+
    'Every backup here sits next to a live file that is still working.</p></div>';

  h+='<div class="card"><b>Where the clutter is</b><table><tr><th>Folder</th><th class="r">Files</th><th class="r">Space</th><th class="r"></th></tr>'+
    Object.keys(d.by_dir||{}).map(function(k){ var x=d.by_dir[k];
      return '<tr><td><b>/'+e(k)+'</b></td><td class="r">'+x.count+'</td><td class="r">'+mb(x.bytes)+'</td>'+
        '<td class="r"><button class="btn ghost sm" onclick="TTTIDY.allIn(\''+e(k)+'\')">Tick all here</button></td></tr>'; }).join('')+
    '</table></div>';

  Object.keys(LABEL).forEach(function(kind){
    var rows=(d.groups||{})[kind]||[]; if(!rows.length) return;
    var s=(d.summary||{})[kind]||{};
    h+='<h2>'+e(LABEL[kind])+' <span class="mute">'+rows.length+' file'+(rows.length===1?'':'s')+' \u00b7 '+mb(s.bytes)+'</span></h2>'+
      '<div class="card"><p class="mute">'+e(BLURB[kind])+'</p>'+
      '<div class="filters"><button class="btn ghost sm" onclick="TTTIDY.all(\''+kind+'\',1)">Tick all</button>'+
      '<button class="btn ghost sm" onclick="TTTIDY.all(\''+kind+'\',0)">Untick all</button>'+
      '<button class="btn ghost sm" onclick="TTTIDY.fold(\''+kind+'\')">'+(S.open[kind]?'Hide the list':'Show the list')+'</button></div>';
    if (S.open[kind]){
      h+='<div class="wrap" style="max-height:420px;overflow:auto"><table><tr><th></th><th>File</th><th>Backup of</th><th class="r">Size</th><th class="r">Made</th></tr>'+
        rows.map(function(f){
          return '<tr><td><input type="checkbox" style="width:auto"'+(S.pick[f.id]?' checked':'')+' onchange="TTTIDY.tick(\''+e(f.id)+'\',this.checked)"></td>'+
            '<td><b>'+e(f.name)+'</b><div class="mute">/'+e(f.rel.replace('/'+f.name,''))+'</div></td>'+
            '<td>'+(f.parent?(f.orphan?'<span class="pill st-new">gone</span> '+e(f.parent.split('/').pop()):e(f.parent.split('/').pop())):'<span class="mute">—</span>')+
            (f.parent&&!f.orphan?' <button class="btn ghost sm" onclick="TTTIDY.restore(\''+e(f.id)+'\')">Put back</button>':'')+'</td>'+
            '<td class="r">'+mb(f.size)+'</td><td class="r mute">'+e(dt(f.at))+'</td></tr>'; }).join('')+
        '</table></div>';
    }
    h+='</div>';
  });

  h+='<h2>Clear them out</h2><div class="card'+(picked().length?' alert red':'')+'">'+
    '<b>'+picked().length+' file'+(picked().length===1?'':'s')+' ticked · '+mb(pickedBytes())+'</b>'+
    '<p class="mute">This is the one batch. Type <b>DELETE</b> in the box, then tap the button. There is no undo.</p>'+
    '<input id="tdC" placeholder="Type DELETE" value="'+e(S.conf)+'" oninput="TTTIDY.conf(this.value)" style="max-width:220px">'+
    '<div><button class="btn red" onclick="TTTIDY.sweep()"'+((!picked().length||S.conf!=='DELETE'||S.busy)?' disabled':'')+'>'+
      (S.busy?'Clearing…':'Delete the '+picked().length+' ticked files')+'</button>'+
    '<button class="btn ghost" onclick="TTTIDY.none()">Untick everything</button>'+
    '<button class="btn ghost" onclick="TTTIDY.refresh()">↻ Scan again</button></div></div>';

  if ((d.history||[]).length){
    h+='<div class="card"><b>What you have cleared before</b><table><tr><th>When</th><th class="r">Files</th><th class="r">Space</th></tr>'+
      d.history.slice().reverse().map(function(r){
        return '<tr><td>'+e(dt(r.at))+'</td><td class="r">'+r.count+'</td><td class="r">'+mb(r.bytes)+'</td></tr>'; }).join('')+'</table></div>';
  }
  return h;
}
function draw(){ var b=$('tdBody'); if(!b) return; b.innerHTML=vMain(); }

window.TTTIDY = {
  has: function(t){ return !!TABS[t]; },
  html: function(){ setTimeout(function(){ if(!S.d) load(); else draw(); },0);
    return '<div id="tdBody"><div class="empty">Looking through every folder…</div></div>'; },
  bind: function(){ draw(); },
  refresh: function(){ S.d=null; S.msg=''; S.err=''; draw(); load(); },
  tick: function(id,on){ S.pick[id]=on; draw(); },
  fold: function(k){ S.open[k]=!S.open[k]; draw(); },
  all: function(kind,on){ ((S.d.groups||{})[kind]||[]).forEach(function(f){ S.pick[f.id]=!!on; }); draw(); },
  allIn: function(dir){ Object.keys(S.d.groups||{}).forEach(function(k){
      S.d.groups[k].forEach(function(f){ if(f.rel.indexOf(dir+'/')===0) S.pick[f.id]=true; }); }); draw(); },
  none: function(){ S.pick={}; S.conf=''; draw(); },
  conf: function(v){ S.conf=String(v||'').trim().toUpperCase();
    var b=document.querySelector('#tdBody .btn.red'); if(b) b.disabled=!(picked().length&&S.conf==='DELETE'&&!S.busy); },
  restore: function(id){
    if(!window.confirm('Put that backup back over the live file? The live one is copied first.')) return;
    post({a:'restore',id:id}).then(function(d){
      if(d.error){S.err=d.error;draw();return;}
      S.d=d; S.msg='Put back: '+d.restored+'. The version that was live is saved as '+d.kept+'.'; draw(); });
  },
  sweep: function(){
    if(S.busy) return;
    var ids=picked(); if(!ids.length||S.conf!=='DELETE') return;
    S.busy=true; S.err=''; S.msg=''; draw();
    post({a:'sweep',ids:ids,confirm:'DELETE'}).then(function(d){
      S.busy=false;
      if(d.error){ S.err=d.error; draw(); return; }
      S.d=d; S.pick={}; S.conf='';
      S.msg='Cleared '+d.deleted+' files'+(d.failed&&d.failed.length?(', '+d.failed.length+' would not go'):'')+'.';
      draw();
    });
  }
};
(function(){
  function add(){
    var nav=document.getElementById('tabs');
    if(!nav||!nav.querySelector('button[data-t]')) return setTimeout(add,250);
    if(nav.querySelector('button[data-t="tidy"]')) return;
    var b=document.createElement('button');
    b.type='button'; b.dataset.t='tidy'; b.setAttribute('aria-pressed','false');
    b.innerHTML='🧹 Housekeeping <span class="n" id="n-tidy" hidden></span>';
    nav.appendChild(b);
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',add); else add();
})();
})();
