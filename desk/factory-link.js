/* 3G's Web Solutions Site Factory: entry points in the Command Center (v2, 11/12/2026).
   1) banner at the top of the Store Builder tab  2) same banner at the top of the Outreach Machine / leads views
   3) a gold "Site Factory" button that stays on screen on every tab. */
(function(){
  function box(id){return '<div id="'+id+'" style="border:2px solid #1B7F3B;border-radius:16px;padding:18px 20px;margin:0 0 18px;background:#1d1812;display:flex;flex-wrap:wrap;gap:14px;align-items:center;justify-content:space-between">'+
   '<div><div style="font:800 22px system-ui,sans-serif;color:#C9A24E">🏭 3G\'s Web Solutions Site Factory</div>'+
   '<div style="font-size:15px;color:#F2EBDF;opacity:.9;margin-top:4px">Build a client website from any lead. Pick the lead, pick the tier, tap Build.</div></div>'+
   '<div style="display:flex;gap:10px;flex-wrap:wrap">'+
   '<a href="factory.html?tier=std" style="display:inline-block;padding:15px 20px;border-radius:12px;background:#C9A24E;color:#14110D;font:800 17px system-ui,sans-serif;text-decoration:none">Regular site →</a>'+
   '<a href="factory.html?tier=sig" style="display:inline-block;padding:15px 20px;border-radius:12px;background:transparent;border:2px solid #C9A24E;color:#C9A24E;font:800 17px system-ui,sans-serif;text-decoration:none">👑 Top tier (Signature) →</a>'+
    '<a href="motioncard.html" style="display:inline-block;padding:15px 20px;border-radius:12px;background:transparent;border:2px solid #C9A24E;color:#C9A24E;font:800 17px system-ui,sans-serif;text-decoration:none">🎴 Motion Card →</a>'+
   '</div></div>';}
  var BOX=box('sfBanner');
  function wrap(){
    if(!window.TTSB||!TTSB.html){return setTimeout(wrap,300);}
    if(TTSB.__sf)return; TTSB.__sf=1;
    var orig=TTSB.html;
    TTSB.html=function(){var h=orig.apply(this,arguments);return (typeof h==='string'?BOX+h:h);};
    setTimeout(function(){var b=document.querySelector('#tabs button[data-t="build"][aria-pressed="true"]');if(b&&!document.getElementById('sfBanner')){b.click();}},500);
  }
  wrap();
  /* Outreach views: add the banner whenever the Outreach Machine or leads list is showing */
  function activeTab(){var b=document.querySelector('#tabs [aria-pressed="true"]');return b?(b.getAttribute('data-t')||''):'';}
  function outreachCheck(){
    var m=document.getElementById('main');if(!m)return;
    var t=activeTab(), txt=(m.textContent||'').slice(0,4000);
    var isOut=/^(orl|crm|clients)$/.test(t);
    var bn=document.getElementById('sfBanner2');if(!isOut&&bn)bn.remove();if(isOut&&!document.getElementById('sfBanner')&&!bn){m.insertAdjacentHTML('afterbegin',box('sfBanner2'));}
  }
  function startObs(){var m=document.getElementById('main');if(!m)return setTimeout(startObs,400);
    new MutationObserver(function(){clearTimeout(startObs.t);startObs.t=setTimeout(outreachCheck,150);}).observe(m,{childList:true,subtree:true});outreachCheck();}
  /* Always-on button */
  function fab(){
    if(!document.body)return setTimeout(fab,300);
    if(document.getElementById('sfFab'))return;
    var w=document.createElement('div');w.id='sfFab';
    w.style.cssText='position:fixed;left:calc(84px + env(safe-area-inset-left,0px));bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:9999;display:flex;gap:10px;flex-wrap:wrap';
    var css='padding:14px 20px;border-radius:999px;background:#C9A24E;color:#14110D;font:800 17px system-ui,sans-serif;text-decoration:none;box-shadow:0 6px 18px rgba(0,0,0,.35)';
    w.innerHTML='<a href="today.html" style="'+css+'">📞 Today\'s Calls</a><a href="factory.html?tier=sig" style="'+css+'">🏭 Site Factory</a><a href="motioncard.html" style="'+css+'">🎴 Motion Cards</a>';
    document.body.appendChild(w);
  }

  /* Sci-fi slideshow (11/12): landscape scenes fill the whole screen */
  function sci(){if(document.getElementById('sciCss'))return;var st=document.createElement('style');st.id='sciCss';
    st.textContent='.hq-hero{background:radial-gradient(120% 140% at 0% 0%,color-mix(in srgb,var(--card) 78%,var(--gold) 22%) 0%,var(--card) 52%,color-mix(in srgb,var(--card) 70%,var(--bg) 30%) 100%)!important;color:var(--ink)!important;border-color:color-mix(in srgb,var(--gold) 60%,transparent)!important}.hq-hero a,.hq-hero button{background:color-mix(in srgb,var(--bg) 55%,transparent)!important;color:var(--ink)!important;border-color:color-mix(in srgb,var(--gold) 55%,transparent)!important}html:not([data-ccapp]) #sfFab{display:none!important}html:not([data-cc="heavens-old"]) #ccGods .cg{left:0!important;top:0!important;width:100vw!important;height:100vh!important;transform:none!important;background-size:cover!important;background-position:center!important;border-radius:0!important;-webkit-mask-image:none!important;mask-image:none!important}';
    (document.head||document.documentElement).appendChild(st);}
  sci();

  /* Menu cleanup (11/12): one menu per business. Keep this list the same as G in navgroups.js. */
  var MENUS={today:['a:ccTodayBtn','dash','start','cal','inbox','q4','whats','narr','cmdview'],
    web:['orl','crm','clients','a:ccPagesBtn','a:xMotion','a:xCom','a:xShop','a:xPrice','a:xSig','a:xHalT','a:xHalR','a:xVelT','a:xVelR','a:xScripts','a:xBank','a:xAITeam','a:xGPT','a:xManus'],
    rides:['a:xRides','a:xPD','a:xTS','a:xATS','a:xEATS','a:xHeat'],
    stores:['a:ccFactoryBtn','build','sites','orders','inv','grp','prod','pf','stock','ship','gang','reviews','subs','lab','a:ccVitalsBtn'],
    social:['social','a:ccSocialBtn','posts','a:ccBankBtn','amb','mkt','wall'],
    create:['studio','art','vault','video','lib','a:ccImagesBtn','a:ccVoicesBtn','a:ccCompBtn'],
    fund:['outreach','fund','leads','oe'], learn:['ac','pub'],
    money:['home','costs','stats','data','research','auto','tools','play','tidy','setup']};

  /* Outside apps and sites (11/12): opened in a new tab from the right menu */
  var EXTRA=[['xMotion','motioncard.html','🎴 Motion Card Builder'],['xRides','rides.html','🚗 Ride requests'],['xCom','https://3gswebsolutions.com/','🌐 Our website (.com)'],['xShop','https://3gswebsolutions.shop/','🌐 Our .shop site'],
    ['xPrice','https://3gswebsolutions.com/pricing/','💲 Pricing page'],['xSig','https://3gswebsolutions.com/signature/','👑 Signature showcase'],
    ['xHalT','https://3gswebsolutions.com/preview/halcyon-grid/','🖥 Sample: IT Top tier'],['xHalR','https://3gswebsolutions.com/preview/halcyon-grid-regular/','🖥 Sample: IT Regular'],
    ['xVelT','https://3gswebsolutions.com/preview/velvet-paws/','🐾 Sample: Pets Top tier'],['xVelR','https://3gswebsolutions.com/preview/velvet-paws-regular/','🐾 Sample: Pets Regular'],
    ['xScripts','https://claude.ai/artifact/Cwnh1UM9SCB6rStpSs9HCc','📝 Call Scripts'],['xBank','https://3gswebsolutions.com/samples/','🗂 Site Bank (samples)'],['xAITeam','ai-team.html','🤖 AI Team'],['xGPT','https://chatgpt.com/g/g-p-6af9bdd529e481918255312b42f998b5/project','💬 ChatGPT · 3G\'s Command'],['xManus','https://manus.im/app','🧠 Manus'],
    ['xPD','https://pristinedrive.online/','🚗 Pristine Drive'],['xTS','https://transportationservices.online/','🚗 Transportation Services'],
    ['xATS','https://airporttransportationservices.online/','✈️ Airport Transportation'],['xEATS','https://executiveairporttransportationservices.online/','✈️ Executive Airport'],
    ['xHeat','heat.html','🔥 Airport Heat'],
    ['xGrant','grant-machine/index.html','🎯 Grant Machine Pro']]; /* 12/4/2026 Grant Machine Pro */
  /* v3 (11/21): labels and addresses come from cc-config.js when present; url '' hides a link */
  (function(){var L=window.CC_CONFIG&&window.CC_CONFIG.links;if(!L)return;EXTRA=EXTRA.filter(function(x){var c=L[x[0]];if(!c)return true;if(!c[1])return false;x[1]=c[1];x[2]=c[0];return true;});})();
  function extras(){var T=document.getElementById('tabs');if(!T)return;
    EXTRA.forEach(function(x){if(document.getElementById(x[0]))return;var a=document.createElement('a');a.id=x[0];a.href=x[1];if(/^https?:/.test(x[1])){a.target='_blank';a.rel='noopener';a.textContent=x[2]+' ↗';}else{a.textContent=x[2];}a.className='cc-ext';T.appendChild(a);});
    if(!document.getElementById('ccExtCss')){var st=document.createElement('style');st.id='ccExtCss';st.textContent='#tabs a.cc-ext{display:inline-flex;align-items:center;padding:6px 12px;border-radius:999px;border:1px solid #C9A24E;color:inherit;font:700 13px system-ui,sans-serif;text-decoration:none;white-space:nowrap}#tabs a.cc-ext:hover{background:#C9A24E;color:#14110D}';document.head.appendChild(st);}
  }
  setInterval(extras,1500);
  var ALL={};Object.keys(MENUS).forEach(function(g){MENUS[g].forEach(function(k){ALL[k]=g;});});
  /* v2 (11/21): one menu list for the whole Command Center. When navgroups.js has built window.ccGroups, use it (no second copy to drift). */
  var ccSynced=false;
  function syncMenus(){ if(ccSynced||!window.ccGroups)return; ccSynced=true; MENUS={}; ALL={}; window.ccGroups.forEach(function(g){ MENUS[g[0]]=g[2].slice(); g[2].forEach(function(k){ ALL[k]=g[0]; }); }); }
  function tidyMenus(){
    syncMenus();
    var T=document.getElementById('tabs'),gb=document.querySelector('#ttGroups button[aria-pressed="true"]');
    if(!T||!gb)return; var g=gb.getAttribute('data-g');if(!MENUS[g])return;
    for(var i=0;i<T.children.length;i++){var e=T.children[i];
      if(e.classList.contains('tt-menubtn')||e.classList.contains('tt-glab')){e.style.setProperty('display','none','important');continue;}
      var k=e.getAttribute('data-t')||(e.id?'a:'+e.id:'');if(!k||!ALL[k])continue;
      if(ALL[k]===g){e.classList.remove('tt-ghide');if(e.style.display==='none')e.style.removeProperty('display');e.style.order=String(MENUS[g].indexOf(k));}
      else{e.classList.add('tt-ghide');e.style.setProperty('display','none','important');}
    }
  }
  setInterval(tidyMenus,500);extras();document.addEventListener('click',function(ev){if(ev.target.closest&&ev.target.closest('#ttGroups'))setTimeout(tidyMenus,30);},true);

  /* 3G's money board on the Dashboard (11/12): today's calls and the 5-client goal, live from the leads */
  var PB={d:null,at:0};
  function pbLoad(){var K='';try{K=sessionStorage.getItem('ttDesk')||''}catch(e){} if(!K)return;
    fetch('/api/sitefactory.php?a=today',{method:'POST',headers:{'Content-Type':'application/json','X-TT-Key':K},body:'{}'}).then(function(r){return r.json()}).then(function(d){if(d&&d.ok){PB.d=d;PB.at=Date.now();pbRender(true);}}).catch(function(){});}
  function pbRender(force){
    var dash=document.querySelector('#tabs [data-t="dash"][aria-pressed="true"]'),hero=document.querySelector('.hq-hero');
    var box=document.getElementById('ccPipe');
    if(!dash||!hero){return;}
    if(!PB.d){if(!PB.t||Date.now()-PB.t>15000){PB.t=Date.now();pbLoad();}return;}
    if(Date.now()-PB.at>120000){pbLoad();}
    if(box&&!force&&box.previousElementSibling===hero)return;
    var L=PB.d.leads||[],T=PB.d.today,md=new Date(T+'T12:00:00'),tag=(md.getMonth()+1)+'/'+md.getDate()+' ';
    var due=0,done=0,prev=0,won=0;
    L.forEach(function(l){var called=(l.notes||[]).some(function(t){return t.indexOf(tag)===0&&t.indexOf('CALL.')>0});
      if(l.stage==='won')won++; if(l.stage==='proof')prev++; if(called)done++;
      else if(l.stage!=='lost'&&l.stage!=='won'&&l.next&&l.next<=T)due++;});
    var left=Math.max(0,Math.ceil((new Date('2026-12-11T23:59:00')-new Date())/86400000));
    var tile=function(n,l,c){return '<div style="box-sizing:border-box;flex:1 1 130px;min-width:120px;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px 14px"><div style="font:800 28px system-ui,sans-serif;color:'+(c||'var(--ink)')+'">'+n+'</div><div style="font:700 13px system-ui,sans-serif;color:var(--mute)">'+l+'</div></div>';};
    var btn=function(h,t,g){return '<a href="'+h+'" style="display:inline-block;padding:10px 16px;border-radius:999px;font:800 15px system-ui,sans-serif;text-decoration:none;'+(g?'background:#2E7D5E;color:#fff;border:2px solid #2E7D5E':'background:var(--gold);color:#14110D;border:2px solid var(--gold)')+'">'+t+'</a>';};
    var html='<section id="ccPipe" style="margin:14px 0;border:1px solid color-mix(in srgb,var(--gold) 55%,transparent);border-radius:18px;padding:16px 18px;background:color-mix(in srgb,var(--card) 88%,transparent);color:var(--ink)">'+
      '<div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;margin-bottom:12px"><div style="font:800 19px system-ui,sans-serif">💻 3G\'s Web Solutions · today</div>'+
      '<div style="display:flex;gap:8px;flex-wrap:wrap">'+btn('today.html',(due?'📞 Start calls ('+due+')':'📞 Today\'s Calls'),true)+btn('factory.html?tier=sig','🏭 Build a site')+btn('https://claude.ai/artifact/Cwnh1UM9SCB6rStpSs9HCc','📝 Scripts')+'</div></div>'+
      '<div style="display:flex;flex-wrap:wrap;gap:10px">'+tile(due,'Calls due today',due?'#E5B94E':'')+tile(done,'Called today')+tile(prev,'Have their preview')+tile(won+' / 5','Paid clients',won?'#3FA37C':'')+tile(left,'Days left to Dec 11')+'</div>'+
      '<div style="margin-top:10px;font:600 13px system-ui,sans-serif;color:var(--mute)">Goal: 5 paid web clients by Dec 11. Call block 4–6 PM: trades first, then dentists and chiros.</div></section>';
    if(box)box.remove(); hero.insertAdjacentHTML('afterend',html);
  }
  setInterval(function(){pbRender(false)},800);
  /* Phone layout (11/12): more room for the work, less chrome */
  (function(){var st=document.createElement('style');st.id='ccPhone';st.textContent='@media (max-width:700px){#g3bar{display:none!important}header button.btn.ghost.sm:not(#out):not(#ttHardBtn):not(#ttCacheBtn){display:none!important}header #ttAllBtn,header #ttHardBtn,header #ttCacheBtn{font-size:12px!important;padding:6px 8px!important}#ttGroups{flex-wrap:nowrap!important;overflow-x:auto!important;-webkit-overflow-scrolling:touch;padding-bottom:4px!important}#ttGroups button{flex:0 0 auto!important;font-size:14px!important}#sfFab{left:auto!important;right:calc(12px + env(safe-area-inset-right,0px))!important;flex-wrap:nowrap!important}#sfFab a{padding:10px 14px!important;font-size:14px!important}}';(document.head||document.documentElement).appendChild(st);})();

  /* Remember sign-in on this device for 30 days (Robert said yes 11/29/2026). 12/07/2026: the device keeps a revocable DEVICE PASS
     ({t,e} from /api/device.php), never the desk password. Team keys keep their own save. Lock cancels the pass. See desk/cc-boot.js. */
  function rememberMe(){try{
    var k=sessionStorage.getItem('ttDesk');if(!k||k==='demo-mode-sample-data'||sessionStorage.getItem('ccDemo')==='1')return;
    var r=JSON.parse(localStorage.getItem('ttDeskR')||'null'),team=k.indexOf('tm_')===0;
    if(r&&r.e>Date.now()&&(team?r.k===k:!!r.t))return;
    if(rememberMe.busy)return;rememberMe.busy=1;
    var done=function(){rememberMe.busy=0;};
    if(team){
      fetch('/api/sitefactory.php?a=scenes',{method:'POST',headers:{'Content-Type':'application/json','X-TT-Key':k},body:'{}'}).then(function(x){return x.json()}).then(function(d){
        if(d&&d.ok)localStorage.setItem('ttDeskR',JSON.stringify({k:k,e:Date.now()+30*24*3600*1000}));done();}).catch(done);
      return;
    }
    fetch('/api/device.php?a=issue',{method:'POST',headers:{'Content-Type':'application/json','X-TT-Key':k},body:'{}'}).then(function(x){return x.json()}).then(function(d){
      if(d&&d.ok&&d.token)localStorage.setItem('ttDeskR',JSON.stringify({t:d.token,e:(+d.exp||0)*1000}));done();}).catch(done);
  }catch(e){}}
  setInterval(rememberMe,3000);
  document.addEventListener('click',function(ev){var b=ev.target.closest&&ev.target.closest('#out');if(b){try{
    var r=JSON.parse(localStorage.getItem('ttDeskR')||'null');
    if(r&&r.t)fetch('/api/device.php?a=revoke',{method:'POST',keepalive:true,headers:{'Content-Type':'application/json'},body:JSON.stringify({token:r.t})}).catch(function(){});
    localStorage.removeItem('ttDeskR')}catch(e){}}},true);

  /* Bobby runs the Command Center (11/12): spoken or typed commands open screens. Called by the companion dock before chat. */
  var CMDS=[
    [/today'?s calls|my calls|call list|start (my )?calls|who do i call/, 'page','today.html',"Opening Today's Calls."],
    [/airport heat|heat app|dtw heat|airport app/, 'page','heat.html','Opening Airport Heat.'],
    [/ride requests?|my rides|\brides\b|bookings/, 'page','rides.html','Opening your ride requests.'],
    [/site factory|build (a|the) (site|website)|factory/, 'page','factory.html?tier=sig','Opening the Site Factory.'],
    [/call scripts?|\bscripts?\b/, 'url','https://claude.ai/artifact/Cwnh1UM9SCB6rStpSs9HCc','Opening your call scripts.'],
    [/outreach machine|my leads|\bleads\b/, 'tab','orl','Opening the Outreach Machine.'],
    [/dashboard|home screen|money board/, 'tab','dash','Opening your dashboard.'],
    [/store builder/, 'tab','build','Opening the Store Builder.'],
    [/\borders?\b/, 'tab','orders','Opening orders.'],
    [/\binbox|messages\b/, 'tab','inbox','Opening the inbox.'],
    [/calendar/, 'tab','cal','Opening the calendar.'],
    [/\bcrm\b/, 'tab','crm','Opening the CRM.'],
    [/library/, 'tab','lib','Opening the Library.'],
    [/\bposts?\b/, 'tab','posts','Opening Posts.'],
    [/money hub/, 'tab','home','Opening the Money Hub.'],
    [/analytics|stats/, 'tab','stats','Opening analytics.'],
    [/research/, 'tab','research','Opening Research.'],
    [/print queue/, 'tab','prod','Opening the print queue.'],
    [/fundraisers?/, 'tab','fund','Opening Fundraisers.'],
    [/our website|3g'?s (web )?site/, 'url','https://3gswebsolutions.com/','Opening 3G\'s Web Solutions.'],
    [/pristine( drive)?|gpts site/, 'url','https://pristinedrive.online/','Opening Pristine Drive.']
  ];
  window.ccBobbyCmd=function(t){
    var s=String(t||'').toLowerCase();
    if(!/\b(open|go to|show( me)?|take me to|pull up|bring up|start)\b/.test(s))return '';
    for(var i=0;i<CMDS.length;i++){var c=CMDS[i];if(!c[0].test(s))continue;
      setTimeout(function(){
        if(c[1]==='page'){location.href=c[2];return}
        if(c[1]==='url'){window.open(c[2],'_blank','noopener');return}
        var b=document.querySelector('#tabs [data-t="'+c[2]+'"]');if(!b){location.href='index.html';return}
        var g=ALL[c[2]];if(g){var gb=document.querySelector('#ttGroups button[data-g="'+g+'"]');if(gb)gb.click();}
        setTimeout(function(){b.click();window.scrollTo(0,0);},120);
      }, c[1]==='tab'?200:1600);
      return c[3];}
    return '';
  };
  if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',function(){fab();startObs();});}else{fab();startObs();}
})();

/* 11/13: main page boxes at 50% so the slideshow shows through (Robert said go) */
(function(){if(document.getElementById('hqGlass'))return;var s=document.createElement('style');s.id='hqGlass';s.textContent='#hq .hq-card,#hq .hq-kpi,#hq .hq-act,#hq .hq-hero,#hq #ccPipe,#hq [style*="var(--card)"]{background:color-mix(in srgb,var(--card) 50%,transparent)!important}';(document.head||document.documentElement).appendChild(s);})();

/* Simple Mode loader (11/15/2026) */
(function(){if(document.getElementById('ccSimpleJs'))return;var s=document.createElement('script');s.id='ccSimpleJs';s.src='simple-mode.js?v=13';s.defer=true;(document.head||document.documentElement).appendChild(s);})();
