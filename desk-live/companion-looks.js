/* 3G's Companion - Looks switcher v2 (11/16/2026). Gold "Looks" button under Dr. Graham's name.
   Tap a look to switch his picture. Picking a job button (Teacher, Trading mentor...) also switches to that job's look.
   Same voice, smooth mouth and blinking on every look. */
(function(){
if(window.ccLooksV>=3)return;window.ccLooksV=3;
function key(){try{var s=sessionStorage.getItem('ttDesk');if(s)return s;var r=JSON.parse(localStorage.getItem('ttDeskR')||'null');if(r&&r.k&&r.e>Date.now()){sessionStorage.setItem('ttDesk',r.k);return r.k}}catch(e){}return''}
function post(url,b){return fetch(url,{method:'POST',headers:{'Content-Type':'application/json','X-TT-Key':key()},body:JSON.stringify(b||{})}).then(function(r){return r.json()})}
var st=document.createElement('style');
st.textContent='#ccLooksBtn{margin:6px auto 0;display:block;background:#D4AF37;color:#14110D;border:0;border-radius:999px;padding:7px 16px;font-weight:800;font-size:14px;cursor:pointer;min-height:36px}'+
'#ccLooks{display:none;gap:8px;overflow-x:auto;padding:8px 4px 4px;width:100%;scrollbar-width:thin}#ccLooks.on{display:flex}'+
'#ccLooks button{flex:0 0 auto;width:78px;background:#221c14;border:2px solid #3a3022;border-radius:12px;padding:4px;cursor:pointer;color:#F9F5EF;font-size:11px;line-height:1.2}'+
'#ccLooks button img{width:66px;height:66px;object-fit:cover;border-radius:8px;display:block;margin:0 auto 3px}'+
'#ccLooks button.act{border-color:#D4AF37;box-shadow:0 0 0 2px rgba(212,175,55,.35)}#ccLooks button[disabled]{opacity:.5}'+
'#ccTuneBtn{margin:6px 0 0 6px;display:inline-block;background:#D4AF37;color:#14110D;border:0;border-radius:999px;padding:7px 14px;font-weight:800;font-size:14px;cursor:pointer;min-height:36px}#ccBtnRow{display:flex;justify-content:center;flex-wrap:wrap;gap:0}#ccBtnRow #ccLooksBtn{margin:6px 0 0}'+
'#ccTune{display:none;width:100%;padding:8px 4px;color:#F9F5EF;font-size:15px}#ccTune.on{display:block}#ccTune .row{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 0;border-bottom:1px solid #3a3022}'+
'#ccTune .row b{font-size:15px}#ccTune .ctl{display:flex;align-items:center;gap:6px}#ccTune .ctl span{min-width:58px;text-align:center;font-weight:800;color:#D4AF37}'+
'#ccTune button{background:#D4AF37;color:#14110D;border:0;border-radius:10px;min-width:44px;min-height:40px;font-size:18px;font-weight:900;cursor:pointer;padding:0 10px}#ccTune button.off{background:#3a3022;color:#F9F5EF}#ccTune .note{font-size:12px;opacity:.75;padding-top:6px}';
document.head.appendChild(st);
var DATA=null,DATAP=null,busy=false,ACTIVE='';
function msg(t){var m=document.getElementById('ccMood');if(m)m.textContent=t}
function getData(){if(DATA)return Promise.resolve(DATA);if(!DATAP)DATAP=post('/api/companion_looks.php?a=list').then(function(r){if(r&&r.ok){DATA=r;ACTIVE=r.active||''}DATAP=null;return DATA});return DATAP}
function strip(){return document.getElementById('ccLooks')}
function mark(){var s=strip();if(!s)return;[].forEach.call(s.children,function(c){if(c.dataset)c.className=c.dataset.code===ACTIVE?'act':''})}
function build(){
  var box=document.getElementById('ccFace'),name=document.getElementById('ccName');
  if(!box||!name||document.getElementById('ccLooksBtn'))return;
  var row=document.createElement('div');row.id='ccBtnRow';
  var b=document.createElement('button');b.id='ccLooksBtn';b.type='button';b.textContent='👔 Looks';
  var tb=document.createElement('button');tb.id='ccTuneBtn';tb.type='button';tb.textContent='⚙️ Tune';
  row.appendChild(b);row.appendChild(tb);
  var s=document.createElement('div');s.id='ccLooks';var tp=document.createElement('div');tp.id='ccTune';
  name.insertAdjacentElement('afterend',row);row.insertAdjacentElement('afterend',s);s.insertAdjacentElement('afterend',tp);
  tb.onclick=function(){tp.classList.toggle('on');tb.textContent=tp.classList.contains('on')?'✕ Close tune':'⚙️ Tune';if(tp.classList.contains('on'))tune(tp)};
  b.onclick=function(){s.classList.toggle('on');b.textContent=s.classList.contains('on')?'✕ Close looks':'👔 Looks';if(!s.children.length)fill(s)};
}
function fill(s){
  s.textContent='Loading looks…';
  getData().then(function(r){
    if(!r){s.textContent='Looks not available right now.';return}
    s.textContent='';
    r.looks.forEach(function(L){
      var x=document.createElement('button');x.type='button';x.dataset.code=L.code;x.title=L.name;
      var im=document.createElement('img');im.alt=L.name;im.src='data:image/jpeg;base64,'+L.thumb;
      x.appendChild(im);x.appendChild(document.createTextNode(L.name));
      x.onclick=function(){use(L.code,L.name)};s.appendChild(x);
    });mark();
  });
}
function use(code,name){
  if(busy)return;var id=window.ccCur;if(!id){msg('Open Dr. Graham first.');return}
  busy=true;var s=strip();if(s)[].forEach.call(s.children,function(c){c.disabled=true});msg('Changing to '+(name||'new look')+'…');
  post('/api/companion_looks.php?a=use',{id:id,code:code}).then(function(r){
    if(!r||!r.ok)throw new Error((r&&r.err)||'failed');name=r.name||name;
    return post('/api/companion.php?a=get',{id:id});
  }).then(function(g){
    if(g&&g.ok&&window.ccFace)window.ccFace(g.img,g.c.face);
    ACTIVE=code;mark();msg('Now wearing: '+name);
  }).catch(function(e){msg('Could not switch: '+e.message)}).then(function(){busy=false;var s=strip();if(s)[].forEach.call(s.children,function(c){c.disabled=false})});
}
/* job buttons switch the look too */
document.addEventListener('click',function(ev){
  var b=ev.target&&ev.target.closest&&ev.target.closest('#ccModes button');if(!b)return;
  var job=b.textContent.trim();
  getData().then(function(r){if(!r||!r.autoMode||!r.modes)return;var code=r.modes[job];if(!code||code===ACTIVE)return;
    var L=r.looks.filter(function(x){return x.code===code})[0];setTimeout(function(){use(code,L?L.name:job)},300)});
},true);

/* Tune panel: voice speed, mouth smoothness, blinking, look-follows-job. Saved on the server for every device. */
var TUNE=null;
function loadTune(){return post('/api/companion_looks.php?a=tune').then(function(r){if(r&&r.ok){TUNE=r.tune;window.ccTune=TUNE}return TUNE})}
function saveTune(ch){return post('/api/companion_looks.php?a=tune',{set:ch}).then(function(r){if(r&&r.ok){TUNE=r.tune;window.ccTune=TUNE;if('autoMode' in ch&&DATA)DATA.autoMode=TUNE.autoMode}return TUNE})}
function tune(tp){
  tp.textContent='Loading…';
  loadTune().then(function(t){if(!t){tp.textContent='Tune not available right now.';return}draw(tp)});
}
function draw(tp){
  var t=TUNE;tp.innerHTML='';
  function row(label,ctl){var r=document.createElement('div');r.className='row';var l=document.createElement('b');l.textContent=label;r.appendChild(l);r.appendChild(ctl);tp.appendChild(r)}
  function btn(txt,fn,off){var x=document.createElement('button');x.type='button';x.textContent=txt;if(off)x.className='off';x.onclick=fn;return x}
  function stepper(val,fmt,dn,up){var c=document.createElement('div');c.className='ctl';var v=document.createElement('span');v.textContent=fmt(val);c.appendChild(btn('−',dn));c.appendChild(v);c.appendChild(btn('+',up));return c}
  var sp=Math.round((t.speed||0.96)*100);
  row('🗣️ Voice speed',stepper(sp,function(v){return v+'%'},function(){saveTune({speed:Math.max(70,sp-4)/100}).then(function(){draw(tp);msg('Voice speed '+Math.round(TUNE.speed*100)+'%. Ask him something to hear it.')})},function(){saveTune({speed:Math.min(120,sp+4)/100}).then(function(){draw(tp);msg('Voice speed '+Math.round(TUNE.speed*100)+'%. Ask him something to hear it.')})}));
  var sm=t.smooth||3,names=['','Snappy','Quick','Normal','Smooth','Silky'];
  row('👄 Mouth',stepper(sm,function(v){return names[v]},function(){saveTune({smooth:Math.max(1,sm-1)}).then(function(){draw(tp)})},function(){saveTune({smooth:Math.min(5,sm+1)}).then(function(){draw(tp)})}));
  var c1=document.createElement('div');c1.className='ctl';c1.appendChild(btn(t.blink!==false?'On':'Off',function(){saveTune({blink:t.blink===false}).then(function(){draw(tp)})},t.blink===false));
  row('👁️ Blinking',c1);
  var c2=document.createElement('div');c2.className='ctl';c2.appendChild(btn(t.autoMode?'On':'Off',function(){saveTune({autoMode:!t.autoMode}).then(function(){draw(tp)})},!t.autoMode));
  row('👔 Look follows job',c2);
  var n=document.createElement('div');n.className='note';n.textContent='Changes save right away and work on every device. Voice speed applies to his next answer.';tp.appendChild(n);
}
loadTune();
setInterval(build,800);build();
})();
