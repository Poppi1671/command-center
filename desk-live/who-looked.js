/* 3G's Who Looked badges for Today's Calls (11/12/2026). Shows when a lead opened their preview site. */
(function(){
var K=function(){try{return sessionStorage.getItem('ttDesk')||''}catch(e){return''}};
function slug(u){u=String(u||'');var m=u.match(/\/preview\/([^?#]+)/);if(!m)return'';return m[1].replace(/\/index\.html$/,'').replace(/\/$/,'').replace(/\.html$/,'').toLowerCase()}
function ago(t){var s=Math.round(Date.now()/1000-t);if(s<3600)return Math.max(1,Math.round(s/60))+' min ago';if(s<86400)return Math.round(s/3600)+' hr ago';var d=new Date(t*1000);return d.toLocaleDateString(undefined,{weekday:'short'})+' '+d.toLocaleTimeString([], {hour:'numeric',minute:'2-digit'})}
var css='.wl{display:inline-block;margin:6px 0 2px;padding:6px 12px;border-radius:999px;font-weight:800;font-size:15px;background:#FFF4CC;color:#5a4300;border:2px solid #D4AF37}.wl.no{background:transparent;color:#8a8f96;border-color:#cfd4da;font-weight:600}';
function run(){if(!K())return;fetch('/api/sitefactory.php?a=seen',{headers:{'X-TT-Key':K()}}).then(function(r){return r.json()}).then(function(d){if(!d||!d.ok)return;
  if(!document.getElementById('wlCss')){var s=document.createElement('style');s.id='wlCss';s.textContent=css;document.head.appendChild(s)}
  var L=d.leads||{};document.querySelectorAll('.card').forEach(function(c){var id=(c.id||'').slice(2),lead=L[id];var old=c.querySelector('.wl');if(old)old.remove();if(!lead)return;var b=document.createElement('div');
    if(lead.n){b.className='wl';b.textContent='👀 Opened their site '+lead.n+'× · last '+ago(lead.last)+' on a '+lead.dev}else{b.className='wl no';b.textContent='Not opened yet'}
    var h=c.querySelector('h2,h3,.name,b');(c.firstElementChild||c).insertAdjacentElement('afterend',b)});
  /* my own clicks on preview links never count */
  document.querySelectorAll('a[href*="3gswebsolutions.com/preview/"]').forEach(function(a){if(!/[?&]me=1/.test(a.href))a.href+=(a.href.indexOf('?')<0?'?':'&')+'me=1'});
}).catch(function(){})}
window.ccWhoLooked=run;
var tries=0,iv=setInterval(function(){if(document.querySelector('.card')||++tries>30){clearInterval(iv);run();setInterval(run,120000)}},500);
var mo=new MutationObserver(function(){clearTimeout(mo.t);mo.t=setTimeout(function(){if(document.querySelector('.card')&&!document.querySelector('.wl'))run()},800)});mo.observe(document.body,{childList:true,subtree:true});
})();
