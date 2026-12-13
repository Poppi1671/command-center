/* 3G's Command Center — Theme Pack (added 2026-10-26). Adds 10 themes, cinematic crown/torch/scepter backdrops, floating gold light, 3D card tilt.
   Default = Classic (your current look, untouched). Undo: delete the <script src="theme-pack.js"> line in desk/index.html. */
(function(){try{
if(window.__ccTheme)return;window.__ccTheme=1;
function svg(kind,g){var d={
crown:['0 0 200 150','<path d="M18 124 L8 38 L55 78 L100 16 L145 78 L192 38 L182 124 Z" fill="url(#a)"/><rect x="18" y="124" width="164" height="16" rx="4" fill="url(#a)"/><circle cx="8" cy="34" r="7" fill="url(#a)"/><circle cx="100" cy="12" r="8" fill="url(#a)"/><circle cx="192" cy="34" r="7" fill="url(#a)"/><circle cx="60" cy="132" r="4" fill="#fff" opacity=".7"/><circle cx="100" cy="132" r="4" fill="#fff" opacity=".7"/><circle cx="140" cy="132" r="4" fill="#fff" opacity=".7"/>'],
scepter:['0 0 100 320','<rect x="46" y="70" width="8" height="240" rx="3" fill="url(#a)"/><circle cx="50" cy="50" r="26" fill="url(#a)"/><rect x="47" y="0" width="6" height="26" fill="url(#a)"/><rect x="38" y="8" width="24" height="6" fill="url(#a)"/><rect x="36" y="128" width="28" height="9" rx="3" fill="url(#a)"/><rect x="38" y="200" width="24" height="8" rx="3" fill="url(#a)"/><circle cx="50" cy="50" r="10" fill="#fff" opacity=".45"/>'],
torch:['0 0 100 300','<path d="M50 6 C74 48 84 70 72 102 C66 118 34 118 28 102 C16 70 38 52 50 6 Z" fill="url(#a)"/><path d="M50 52 C62 76 64 88 56 100 C52 106 46 106 44 100 C38 88 44 72 50 52 Z" fill="#fff" opacity=".55"/><polygon points="26,122 74,122 62,156 38,156" fill="url(#a)"/><polygon points="40,156 60,156 55,292 45,292" fill="url(#a)"/>']}[kind];
var x='<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+d[0]+'"><defs><linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".35" stop-color="'+g+'"/><stop offset="1" stop-color="'+g+'" stop-opacity=".55"/></linearGradient></defs><g opacity=".5">'+d[1]+'</g></svg>';
return 'url("data:image/svg+xml,'+encodeURIComponent(x)+'")'}
var T=[
['classic','Classic (current)'],
['navy','GGFG Navy (blue)','crown',{bg:'#0D1F2D',card:'#14304A',ink:'#F9F5EF',mute:'#A9B8C6',line:'#24435F',gold:'#D4AF37',mark:'#E3C25B',dk:1}],
['ocean','Ocean (blue)','crown',{bg:'#0A1A2A',card:'#12283D',ink:'#E6F3FA',mute:'#93B8CF',line:'#1F3F5C',gold:'#38BDF8',mark:'#7DD3FC',dk:1}],
['emerald','Emerald (green)','crown',{bg:'#0B1F18',card:'#11302A',ink:'#EAF6EF',mute:'#9CC7B5',line:'#1F4A3E',gold:'#34A777',mark:'#6FD3A8',dk:1}],
['forest','Forest (green)','crown',{bg:'#14190F',card:'#1D2517',ink:'#EEF2E6',mute:'#B2BE9E',line:'#34412A',gold:'#A3B86B',mark:'#C4D68C',dk:1}],
['midnight','Midnight Gold','torch',{bg:'#070B12',card:'#101826',ink:'#F5E9C8',mute:'#B8A77A',line:'#2A2415',gold:'#D4AF37',mark:'#E3C25B',dk:1}],
['ember','Ember','torch',{bg:'#1C100C',card:'#2A1812',ink:'#FBEDE4',mute:'#D6A891',line:'#4A2A1E',gold:'#E0803A',mark:'#F0A56B',dk:1}],
['purple','Royal Purple (scepter)','scepter',{bg:'#1A1027',card:'#241838',ink:'#F4EEFA',mute:'#B7A6D0',line:'#3B2A5A',gold:'#B794F4',mark:'#D0B6F8',dk:1}],
['rose','Rose Gold (scepter)','scepter',{bg:'#1E1416',card:'#2A1C20',ink:'#FBEFEF',mute:'#CFAEB3',line:'#4A3038',gold:'#E0A99A',mark:'#F0C6BA',dk:1}],
['slate','Slate','crown',{bg:'#16181D',card:'#1F222A',ink:'#F2F3F5',mute:'#9AA1AE',line:'#353A46',gold:'#E5E7EB',mark:'#FFFFFF',dk:1}]
];
var SUB=!document.getElementById('app')&&!document.getElementById('login');var css=document.createElement('style');css.setAttribute('data-x','1');css.id='ccThemeCss';document.head.appendChild(css);
function rule(t){var o=t[3];return 'html[data-cc="'+t[0]+'"]{--bg:'+o.bg+';--card:'+o.card+';--ink:'+o.ink+';--mute:'+o.mute+';--line:'+o.line+';--gold:'+o.gold+';--mark:'+o.mark+';--mut:'+o.mute+';--panel:'+o.card+';--cream:'+o.bg+';--soft:'+o.card+';--navy:'+o.card+';--goldfg:#14110D;color-scheme:dark}'}
var base='html[data-cc]:not([data-cc="classic"]) header{background:color-mix(in srgb,var(--bg) 82%,#000)!important;color:var(--ink)!important;border-bottom:2px solid var(--gold);backdrop-filter:blur(8px)}'+
'html[data-cc]:not([data-cc="classic"]) .card{background:color-mix(in srgb,var(--card) 90%,transparent);backdrop-filter:blur(3px);transition:transform .25s ease,box-shadow .25s ease,border-color .25s ease}'+
'html[data-cc]:not([data-cc="classic"]) .card:hover{border-color:var(--gold);box-shadow:0 0 0 1px var(--gold),0 18px 40px -14px color-mix(in srgb,var(--gold) 45%,transparent)}'+
'html[data-cc]:not([data-cc="classic"]) input,html[data-cc]:not([data-cc="classic"]) select,html[data-cc]:not([data-cc="classic"]) textarea{background:var(--card);color:var(--ink);border-color:var(--line)}'+
'html[data-cc]:not([data-cc="classic"]) nav#tabs button{background:var(--card);color:var(--ink);border-color:var(--line)}'+
'html[data-cc]:not([data-cc="classic"]) nav#tabs button[aria-pressed="true"]{background:var(--gold);color:#14110c;border-color:var(--gold)}'+
'html[data-cc]:not([data-cc="classic"]) .btn.buy,html[data-cc]:not([data-cc="classic"]) button.buy{background:var(--green)!important;color:#fff!important}'+
'#ccBack,#ccLight{position:fixed;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none;display:none}'+
'html[data-cc]:not([data-cc="classic"]) #ccBack,html[data-cc]:not([data-cc="classic"]) #ccLight{display:block}'+
'#ccBack{background-size:auto 70vh,100% 100%;background-position:center 8vh,center;background-repeat:no-repeat;filter:drop-shadow(0 0 30px var(--gold))}'+
'body.cc-dim #ccBack{filter:brightness(.55) saturate(1.1)}'+
'@media (prefers-reduced-motion:reduce){.card{transition:none!important}}';
var extra='html[data-cc][data-mode="light"]:not([data-cc="classic"]){--bg:#F9F5EF;--card:#FFFFFF;--ink:#14202B;--mute:#5B6B7A;--line:#D9D2C3;--mark:color-mix(in srgb,var(--gold) 65%,#000);--mut:#5B6B7A;--panel:#FFFFFF;--cream:#F9F5EF;--soft:#F4ECDD;--navy:#1A3A5C;color-scheme:light}'+
'html[data-cc][data-mode="light"] #ccBack{opacity:.35}html[data-cc][data-mode="light"] body::after{opacity:.35}html[data-cc][data-mode="light"] header{background:color-mix(in srgb,var(--bg) 88%,#fff)!important}'+
'html[data-cc]:not([data-cc="classic"]) body::after{content:"";position:fixed;inset:-20%;z-index:-1;pointer-events:none;opacity:.8;background:var(--art);transform-origin:50% 100%;transform:perspective(900px) rotateX(18deg) scale(1.15);animation:ccDrift 18s ease-in-out infinite alternate}'+
'@keyframes ccDrift{from{transform:perspective(900px) rotateX(18deg) translate3d(-2%,-1%,0) scale(1.15)}to{transform:perspective(900px) rotateX(14deg) translate3d(2%,1%,0) scale(1.2)}}'+
'html[data-cc]:not([data-cc="classic"]) .card{animation:ccRise .7s cubic-bezier(.2,.8,.2,1) both}'+
'@keyframes ccRise{from{opacity:0;transform:translateY(18px) rotateX(12deg)}to{opacity:1;transform:none}}'+
'html[data-cc]:not([data-cc="classic"]) nav#tabs button{transition:transform .2s ease,box-shadow .2s ease}html[data-cc]:not([data-cc="classic"]) nav#tabs button:hover{transform:translateY(-2px)}'+
'html[data-cc]:not([data-cc="classic"]) header b{background:linear-gradient(100deg,var(--ink) 0%,var(--gold) 40%,var(--ink) 60%,var(--gold) 100%);background-size:250% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:ccShine 4s linear infinite}'+
'@keyframes ccShine{from{background-position:0 50%}to{background-position:250% 50%}}'+
'#ccTools2{position:fixed;top:10px;right:10px;z-index:9999;background:rgba(20,17,12,.78);padding:8px 12px;border-radius:12px;border:1px solid #C9A24E;color:#F5EBDA;margin:0}#ccTools{margin-left:auto}#ccTools,#ccTools2{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-left:auto}#ccTools select{font:inherit;font-size:14px;padding:8px 10px;border-radius:8px;background:#2a231c;color:#F5EBDA;border:1px solid #C9A24E;min-width:150px}#ccTools .lb{font-size:12px;opacity:.85;display:flex;gap:6px;align-items:center;color:inherit}'+
'.ccsw{position:relative;width:54px;height:30px;border-radius:999px;border:1px solid #C9A24E;background:#2a231c;cursor:pointer;padding:0;flex:0 0 54px}.ccsw::after{content:"☾";position:absolute;top:2px;left:2px;width:24px;height:24px;border-radius:50%;background:#C9A24E;color:#14110c;font-size:15px;line-height:24px;text-align:center;transition:transform .25s}.ccsw[aria-checked="false"]::after{content:"☀";transform:translateX(24px)}'+
'@media (prefers-reduced-motion:reduce){html[data-cc] body::after,html[data-cc] .card,html[data-cc] header b{animation:none!important}}';
function art(g,i){return 'radial-gradient(38% 34% at 18% 22%,color-mix(in srgb,'+g+' 42%,transparent),transparent 70%),radial-gradient(34% 30% at 82% 74%,color-mix(in srgb,'+g+' 22%,#000),transparent 72%),repeating-conic-gradient(from 200deg at 50% -10%,color-mix(in srgb,'+g+' 9%,transparent) 0 2deg,transparent 2deg 9deg),linear-gradient(160deg,transparent 0 60%,color-mix(in srgb,'+g+' 14%,transparent) 60% 61%,transparent 61%)'}
css.textContent=SUB?('#ccBack,#ccLight{position:fixed;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none;display:none}html[data-cc]:not([data-cc="classic"]) #ccBack,html[data-cc]:not([data-cc="classic"]) #ccLight{display:block}#ccBack{background-size:auto 60vh,100% 100%;background-position:center 10vh,center;background-repeat:no-repeat;opacity:.5}html[data-mode="light"] #ccBack{opacity:.28}html[data-cc]:not([data-cc="classic"]) body::after{content:"";position:fixed;inset:-20%;z-index:-1;pointer-events:none;opacity:.5;background:var(--art);transform-origin:50% 100%;transform:perspective(900px) rotateX(18deg) scale(1.15);animation:ccDrift 18s ease-in-out infinite alternate}html[data-mode="light"] body::after{opacity:.28}@keyframes ccDrift{from{transform:perspective(900px) rotateX(18deg) translate3d(-2%,-1%,0) scale(1.15)}to{transform:perspective(900px) rotateX(14deg) translate3d(2%,1%,0) scale(1.2)}}'+extra.slice(extra.indexOf('#ccTools2{'))+T.slice(1).map(function(t){return 'html[data-cc="'+t[0]+'"]{--gold:'+t[3].gold+';--mark:'+t[3].mark+'}'}).join('')+T.slice(1).map(function(t){return 'html[data-cc="'+t[0]+'"]{--art:'+art(t[3].gold)+'}'}).join('')):'html[data-cc]:not([data-cc="classic"]) nav#tabs{background:color-mix(in srgb,var(--bg) 78%,#000)!important;border-color:var(--line)!important}html[data-cc]:not([data-cc="classic"]) header button,html[data-cc]:not([data-cc="classic"]) header select:not(#ccPick):not(#ccGo){background:var(--card)!important;color:var(--ink)!important;border:1px solid var(--gold)!important}html[data-cc]:not([data-cc="classic"]) #ccTools select{background:var(--card);color:var(--ink)}html[data-cc]:not([data-cc="classic"]) nav#tabs button.on,html[data-cc]:not([data-cc="classic"]) nav#tabs button[aria-pressed="true"]{background:var(--gold)!important;color:#14110c!important}'+T.slice(1).map(rule).join('')+T.slice(1).map(function(t){return 'html[data-cc="'+t[0]+'"]{--art:'+art(t[3].gold)+'}'}).join('');
var back=document.createElement('div');back.id='ccBack';document.body.appendChild(back);
var cv=document.createElement('canvas');cv.id='ccLight';cv.setAttribute('aria-hidden','true');document.body.appendChild(cv);
var cur='classic';
function gold(){return getComputedStyle(document.documentElement).getPropertyValue('--gold').trim()||'#C9A24E'}
function apply(id){cur=id;var t=T.filter(function(x){return x[0]===id})[0]||T[0];
 document.documentElement.setAttribute('data-cc',t[0]);
 if(t[2]){back.style.backgroundImage=svg(t[2],t[3].gold)+',linear-gradient(180deg,color-mix(in srgb,var(--bg,#F9F5EF) 30%,transparent),var(--bg,#F9F5EF) 95%)'}else{back.style.backgroundImage='none'}
 try{localStorage.setItem('cc-theme',id)}catch(e){}
 [].forEach.call(document.querySelectorAll('.ccPick'),function(p){p.value=id})}
var hdr=document.querySelector('header');var tools=document.createElement('div');tools.id='ccTools';
tools.innerHTML='<label class="lb">Theme <select id="ccPick" class="ccPick">'+T.map(function(t){return '<option value="'+t[0]+'">'+t[1]+'</option>'}).join('')+'</select></label><label class="lb ccGoLb">Go to <select id="ccGo"></select></label><span class="lb">Dark<button type="button" class="ccsw ccMode" id="ccMode" role="switch" aria-checked="true" aria-label="Light or dark"></button>Light</span>';
if(hdr)hdr.appendChild(tools);
var pick=tools.querySelector('#ccPick'),go=tools.querySelector('#ccGo'),sw=tools.querySelector('#ccMode');
function fillGo(){var bs=[].slice.call(document.querySelectorAll('#tabs button[data-t]'));var gl=tools.querySelector('.ccGoLb');if(!bs.length){if(gl)gl.style.display='none';return}if(gl)gl.style.display='';go.innerHTML='<option value="">Jump to a tab…</option>'+bs.map(function(b){return '<option value="'+b.dataset.t+'">'+b.textContent.trim()+'</option>'}).join('')}
fillGo();setTimeout(fillGo,1500);setTimeout(fillGo,4000);
go.onchange=function(){if(!go.value)return;var b=document.querySelector('#tabs button[data-t="'+go.value+'"]');if(b)b.click();go.value=''};
pick.onchange=function(){apply(pick.value)};
var mode='dark';try{mode=localStorage.getItem('cc-mode')||'dark'}catch(e){}
function setMode(m){mode=m;document.documentElement.setAttribute('data-mode',m);[].forEach.call(document.querySelectorAll('.ccsw'),function(x){x.setAttribute('aria-checked',String(m==='dark'))});try{localStorage.setItem('cc-mode',m)}catch(e){}}
sw.onclick=function(){setMode(mode==='dark'?'light':'dark')};setMode(mode);
var t2=tools.cloneNode(true);t2.id='ccTools2';[].forEach.call(t2.querySelectorAll('[id]'),function(e){e.removeAttribute('id')});var g2=t2.querySelector('.ccGoLb');if(g2)g2.style.display='none';document.body.appendChild(t2);t2.querySelector('.ccPick').onchange=function(){apply(this.value)};t2.querySelector('.ccsw').onclick=function(){setMode(mode==='dark'?'light':'dark')};function vis(){var a=document.getElementById('app');t2.style.display=((a&&(a.hidden||getComputedStyle(a).display==='none'))||(!a&&!hdr))?'flex':'none'}vis();setInterval(vis,600);var s=null;try{s=localStorage.getItem('cc-theme')}catch(e){}
apply(s||'classic');
var reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;var ctx=cv.getContext('2d'),W=0,H=0,beams=[],dust=[];
function size(){var d=Math.min(devicePixelRatio||1,2);W=cv.width=innerWidth*d;H=cv.height=innerHeight*d;beams=[];for(var i=0;i<5;i++)beams.push({x:Math.random()*W,w:W*(.08+Math.random()*.12),s:.2+Math.random()*.4,p:Math.random()*6});dust=[];for(var j=0;j<70;j++)dust.push({x:Math.random()*W,y:Math.random()*H,r:.5+Math.random()*2,v:.1+Math.random()*.4,a:Math.random()})}
size();addEventListener('resize',size);var t0=0;
function frame(){requestAnimationFrame(frame);if(cur==='classic')return;t0+=reduce?0:.008;ctx.clearRect(0,0,W,H);var col=gold();if(col.charAt(0)!=='#'||col.length!==7)col='#D4AF37';
 beams.forEach(function(b){var x=b.x+Math.sin(t0*b.s+b.p)*W*.05;var g=ctx.createLinearGradient(x,0,x+b.w,H);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.5,col+'22');g.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+b.w,0);ctx.lineTo(x+b.w*2.6,H);ctx.lineTo(x-b.w*1.6,H);ctx.closePath();ctx.fill()});
 dust.forEach(function(d){if(!reduce){d.y-=d.v;if(d.y<-4){d.y=H+4;d.x=Math.random()*W}}ctx.globalAlpha=.25+.5*Math.abs(Math.sin(t0*2+d.a*6));ctx.fillStyle=col;ctx.beginPath();ctx.arc(d.x,d.y,d.r,0,6.283);ctx.fill()});ctx.globalAlpha=1}
frame();
if(!reduce&&matchMedia('(hover:hover)').matches){document.addEventListener('pointermove',function(e){if(cur==='classic')return;var c=e.target.closest&&e.target.closest('.card');[].forEach.call(document.querySelectorAll('.card[data-tilt]'),function(x){if(x!==c){x.style.transform='';x.removeAttribute('data-tilt')}});if(!c)return;var r=c.getBoundingClientRect();var x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;c.setAttribute('data-tilt','1');c.style.transform='perspective(800px) rotateX('+(-y*5)+'deg) rotateY('+(x*7)+'deg) translateZ(3px)'})}
}catch(e){}})();
