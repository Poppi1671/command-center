/* Simple Mode (11/15/2026): big-button home screen for Robert. A switch sits next to the light/dark switch
   in the Theme bar (#ccTools), plus a small pill in the corner. Nothing is moved or deleted: Simple Mode is
   an overlay on top of the full Command Center. Turn it off to see everything. Saved per browser. */
(function(){
  if (window.__ccSimple) return; window.__ccSimple = 1;
  var KEY = 'ccSimple';
  function get(){ try { return localStorage.getItem(KEY) === '1'; } catch(e){ return false; } }
  function set(v){ try { localStorage.setItem(KEY, v ? '1' : '0'); } catch(e){} }

  var css = ''+
  '#ccSimple{position:fixed;inset:0;z-index:99990;background:#F9F5EF;color:#0D1F2D;overflow:auto;font-family:"Public Sans",system-ui,-apple-system,"Segoe UI",sans-serif}'+
  '#ccSimple[hidden]{display:none!important}'+
  '#ccSimple .sm-nav{position:sticky;top:0;display:flex;align-items:center;gap:14px;padding:14px max(18px,env(safe-area-inset-left));background:#FFFDF9;border-bottom:2px solid #E6DCC8;z-index:2}'+
  '#ccSimple .sm-brand{font:700 24px Fraunces,Georgia,serif;color:#1A3A5C}#ccSimple .sm-brand i{color:#A9831F}'+
  '#ccSimple .sm-nav .sp{flex:1}'+
  '#ccSimple .sm-btn{font-weight:800;font-size:18px;font-family:inherit;border:0;border-radius:999px;padding:14px 22px;cursor:pointer;background:#D4AF37;color:#1b1405;text-decoration:none;display:inline-flex;align-items:center;gap:8px}'+
  '#ccSimple .sm-wrap{max-width:1100px;margin:0 auto;padding:28px max(18px,env(safe-area-inset-left)) 60px}'+
  '#ccSimple h1{font:700 clamp(34px,5vw,54px)/1.05 Fraunces,Georgia,serif;color:#1A3A5C;margin:6px 0 6px}'+
  '#ccSimple .sm-sub{font-size:20px;color:#4F5B66;margin:0 0 24px}'+
  '#ccSimple .sm-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:20px}'+
  '#ccSimple .sm-tile{display:flex;flex-direction:column;justify-content:space-between;gap:10px;min-height:200px;padding:26px;border-radius:26px;background:#FFFDF9;border:2px solid #E6DCC8;text-decoration:none;color:#0D1F2D;cursor:pointer;text-align:left;font:inherit;box-shadow:0 10px 30px rgba(26,58,92,.08)}'+
  '#ccSimple .sm-tile:hover,#ccSimple .sm-tile:focus-visible{border-color:#D4AF37;outline:none;transform:translateY(-2px)}'+
  '#ccSimple .sm-ico{font-size:44px;line-height:1}'+
  '#ccSimple .sm-t{font-weight:800;font-size:30px;line-height:1.1;color:#1A3A5C}'+
  '#ccSimple .sm-d{font-size:20px;color:#4F5B66}'+
  '#ccSimple .sm-go{align-self:flex-start;font-weight:800;font-size:19px;border-radius:999px;padding:12px 20px;background:#D4AF37;color:#1b1405}'+
  '#ccSimple .sm-go.green{background:#C9A24E;color:#14110D}'+
  '#ccSimple .sm-more{margin-top:24px;display:flex;gap:14px;flex-wrap:wrap;align-items:center;font-size:18px;color:#4F5B66}'+
  '#ccSimplePill{position:fixed;right:max(14px,env(safe-area-inset-right));bottom:max(14px,env(safe-area-inset-bottom));z-index:99991;font:800 15px system-ui,sans-serif;border:2px solid #D4AF37;background:#FFFDF9;color:#1A3A5C;border-radius:999px;padding:10px 14px;cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,.18)}'+
  '#ccSimplePill.docked{right:auto;left:460px;bottom:16px;font:800 17px system-ui,sans-serif;border:0;background:#C9A24E;color:#14110D;padding:14px 20px;box-shadow:0 6px 18px rgba(0,0,0,.35)}'+
  '#ccSimplePill[hidden]{display:none!important}'+
  '.ccSimpleLb{display:inline-flex;align-items:center;gap:8px;margin-left:14px;font-weight:700;line-height:1}'+
  '#ccTools>.lb{display:inline-flex;align-items:center;gap:6px;line-height:1}'+
  '.ccSimpleSw{margin:0!important}'+
  '#sfFab{flex-direction:column!important;align-items:stretch!important;gap:10px!important}'+
  '#sfFab>*{justify-content:flex-start;margin:0!important}'+
  '#ccSimplePill.docked{text-align:left}'+
  '.ccMirLb{display:inline-flex;align-items:center;gap:8px;margin-left:14px;font-weight:700;line-height:1;white-space:nowrap}'+
  'label.ccMirHidden{display:none!important}'+
  '.ccSimpleSw{box-sizing:border-box;width:48px;height:26px;border-radius:13px;border:1px solid #C9A24E;background:#1D2C46;position:relative;cursor:pointer;vertical-align:middle;padding:0}'+
  '.ccSimpleSw:after{content:"";position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:50%;background:#F3D27A;box-shadow:0 1px 4px rgba(0,0,0,.45);transition:left .18s;opacity:.6}'+
  '.ccSimpleSw[aria-checked="true"]:after{left:25px;opacity:1}'+
  '@media(max-width:720px){#ccSimple .sm-grid{grid-template-columns:1fr}#ccSimple .sm-tile{min-height:160px}#ccSimple .sm-nav .sm-btn{padding:12px 16px;font-size:16px}}';
  var st = document.createElement('style'); st.textContent = css; (document.head||document.documentElement).appendChild(st);

  /* 4 groups. Every tab and tool from the 6 menus (navgroups.js var G) lands in one of them. */
  var GROUPS = [
    {k:'today', ico:'📞', t:'Today & Calls', d:'Today\'s calls, calendar, inbox and what to do now.', menus:['today'], go:'Start calls', green:true},
    {k:'sell',  ico:'🎯', t:'Sell',          d:'Orders, printing, shipping, stores, and each business: 3G\'s Web, GGFG, GPTS rides, Academy.', menus:['sell','biz'], go:'Open Sell'},
    {k:'build', ico:'🛠', t:'Make & Grow', d:'Design, video, the Library, social, CRM and outreach.', menus:['make','grow'], go:'Open Make & Grow'},
    {k:'money', ico:'💰', t:'Money & Settings', d:'Money in, invoices, costs and settings.', menus:['money'], go:'Open Money'}
  ];
  var G = null;
  function loadG(cb){
    if (G) return cb();
    var x = new XMLHttpRequest(); x.open('GET',(window.ccNavSrc||'navgroups.js')+'?sm='+Date.now());
    x.onload = function(){ try{ var m = x.responseText.match(/var G\s*=\s*(\[[\s\S]*?\n\]);/); G = new Function('return '+m[1])(); }catch(e){ G = []; } cb(); };
    x.onerror = function(){ G = []; cb(); }; x.send();
  }
  function el(tok){ if (tok.indexOf('a:')===0) return document.getElementById(tok.slice(2)); return document.querySelector('#tabs [data-t="'+tok+'"]'); }
  function label(tok){ var e = el(tok); var s = e ? (e.innerText||e.textContent||'').replace(/\s+/g,' ').trim() : ''; return s || tok.replace(/^a:/,''); }
  function openTok(tok){
    var e = el(tok); toggle(false);
    if (!e) return;
    if (e.tagName === 'A' && e.getAttribute('href') && !/^#|javascript:/i.test(e.getAttribute('href'))) {
      if (e.target === '_blank') { window.open(e.href,'_blank','noopener'); } else { location.href = e.href; }
      return;
    }
    try{ e.click(); }catch(err){}
    try{ window.scrollTo(0,0); }catch(err){}
  }
  function esc(s){ return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
  function showHome(){
    var w = ov.querySelector('.sm-wrap');
    w.innerHTML = '<h1 class="sm-hi">'+hour()+', '+((window.CC_CONFIG&&window.CC_CONFIG.owner&&window.CC_CONFIG.owner.first)||'Robert')+'.</h1><p class="sm-sub">Simple mode. Four groups. Every tab is inside one of them.</p><div class="sm-grid">'+
      GROUPS.map(function(g){ return '<button class="sm-tile" type="button" data-grp="'+g.k+'"><span class="sm-ico">'+g.ico+'</span><span class="sm-t">'+g.t+'</span><span class="sm-d">'+g.d+'</span><span class="sm-go'+(g.green?' green':'')+'">'+g.go+'</span></button>'; }).join('')+
      '</div><div class="sm-more">Need the old menus? <button class="sm-btn" type="button" data-sm="off">Full Command Center</button></div>';
    try{ ov.scrollTop = 0; }catch(e){}
  }
  function showGroup(k){
    var g = GROUPS.filter(function(x){return x.k===k;})[0]; if (!g) return showHome();
    loadG(function(){
      var html = '';
      g.menus.forEach(function(mk){
        var m = (G||[]).filter(function(x){return x[0]===mk;})[0]; if (!m) return;
        var items = m[2].filter(function(tok){ return !!el(tok); });
        if (!items.length) return;
        html += '<h2 class="sm-h2">'+esc(m[1])+'</h2><div class="sm-list">'+
          items.map(function(tok){ var sub = (window.ccSubs && window.ccSubs[mk] && window.ccSubs[mk][tok]) ? '</div><h3 class="sm-h2" style="font-size:19px;margin:18px 0 10px">'+esc(window.ccSubs[mk][tok])+'</h3><div class="sm-list">' : ''; return sub + (function(){ var green = /ccTodayBtn|xRides/.test(tok); return '<button type="button" class="sm-item'+(green?' green':'')+'" data-tok="'+esc(tok)+'">'+esc(label(tok))+'</button>'; })(); }).join('')+'</div>';
      });
      if (!html) html = '<p class="sm-sub">Sign in to see this group.</p>';
      var w = ov.querySelector('.sm-wrap');
      w.innerHTML = '<button class="sm-btn sm-back" type="button" data-home="1">← Back to the 4 groups</button><h1>'+g.ico+' '+esc(g.t)+'</h1>'+html;
      try{ ov.scrollTop = 0; }catch(e){}
    });
  }

  function hour(){ var h=new Date().getHours(); return h<12?'Good morning':(h<17?'Good afternoon':'Good evening'); }

  var ov = document.createElement('div'); ov.id='ccSimple'; ov.hidden=true; ov.setAttribute('role','dialog'); ov.setAttribute('aria-label','Simple mode');
  ov.innerHTML =
   '<div class="sm-nav"><button class="sm-brand" type="button" data-home="1">Command <i>Center</i></button><span class="sp"></span>'+
   '<button class="sm-btn" type="button" data-sm="off">Full Command Center</button></div>'+
   '<div class="sm-wrap"></div>';
  var st2 = document.createElement('style'); st2.textContent =
   '#ccSimple .sm-brand{background:none;border:0;cursor:pointer;padding:0}'+
   '#ccSimple .sm-h2{font:700 24px Fraunces,Georgia,serif;color:#1A3A5C;margin:26px 0 12px}'+
   '#ccSimple .sm-list{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}'+
   '#ccSimple .sm-item{font-family:inherit;font-weight:800;font-size:19px;text-align:left;padding:18px 18px;border-radius:18px;border:2px solid #E6DCC8;background:#FFFDF9;color:#1A3A5C;cursor:pointer;min-height:64px}'+
   '#ccSimple .sm-item:hover,#ccSimple .sm-item:focus-visible{border-color:#D4AF37;outline:none}'+
   '#ccSimple .sm-item.green{background:#C9A24E;border-color:#C9A24E;color:#14110D}'+
   '#ccSimple .sm-back{margin-bottom:14px}'+
   '@media(max-width:900px){#ccSimple .sm-list{grid-template-columns:1fr 1fr}}@media(max-width:560px){#ccSimple .sm-list{grid-template-columns:1fr}}';
  (document.head||document.documentElement).appendChild(st2);
  showHome();

  var pill = document.createElement('button'); pill.id='ccSimplePill'; pill.type='button'; pill.hidden=true; pill.textContent='🧭 Simple mode';
  pill.setAttribute('aria-label','Turn on simple mode');
  /* v4: same look as Today's Calls / Site Factory, pinned right after that bottom-left row, off the avatar */
  pill.classList.add('docked');
  function placePill(){ var fab=document.getElementById('sfFab'); if(!fab||!pill.isConnected) return; var r=fab.getBoundingClientRect(); if(!r.width) return; pill.style.left=Math.round(r.left)+'px'; pill.style.width=Math.round(r.width)+'px'; pill.style.bottom=Math.round(window.innerHeight-r.top+10)+'px'; }
  setInterval(placePill,800); window.addEventListener('resize',placePill);

  function signedIn(){ var p=document.querySelector('input[type=password]'); return !(p && p.offsetParent !== null); }
  var sw;
  function apply(on){
    var ok = signedIn();
    ov.hidden = !(on && ok);
    pill.hidden = !ok || on;
    var h = ov.querySelector('.sm-hi'); if (h) h.textContent = hour()+', '+((window.CC_CONFIG&&window.CC_CONFIG.owner&&window.CC_CONFIG.owner.first)||'Robert')+'.';
    if (sw) sw.setAttribute('aria-checked', on ? 'true' : 'false');
    document.documentElement.style.overflow = (on && ok) ? 'hidden' : '';
  }
  function toggle(v){ set(v); apply(v); }

  ov.addEventListener('click', function(e){
    var off = e.target.closest('[data-sm="off"]'); if (off){ toggle(false); return; }
    var hm = e.target.closest('[data-home]'); if (hm){ showHome(); return; }
    var gp = e.target.closest('[data-grp]'); if (gp){ showGroup(gp.getAttribute('data-grp')); return; }
    var tk = e.target.closest('[data-tok]'); if (tk){ openTok(tk.getAttribute('data-tok')); }
  });
  pill.addEventListener('click', function(){ toggle(true); });

  function addSwitch(){
    if (document.getElementById('ccSimpleSw')) return true;
    var tools = document.getElementById('ccTools'); if (!tools) return false;
    var lb = document.createElement('label'); lb.className='lb ccSimpleLb';
    lb.innerHTML = 'Simple <button type="button" id="ccSimpleSw" class="ccSimpleSw" role="switch" aria-label="Simple mode" aria-checked="false"></button>';
    var mode = document.getElementById('ccMode');
    var grp = (mode && tools.contains(mode)) ? mode.parentNode : null; while (grp && grp.parentNode !== tools) grp = grp.parentNode; if (grp) tools.insertBefore(lb, grp.nextSibling); else tools.appendChild(lb);
    sw = lb.querySelector('button');
    sw.addEventListener('click', function(e){ e.preventDefault(); toggle(sw.getAttribute('aria-checked') !== 'true'); });
    return true;
  }

  /* v6: every page toggle also lives in the header (Voice, Test orders). Header switch drives the originals; originals are hidden. */
  var MIR=[
    {id:'ccMirVoice', label:'Voice', key:'ccMirVoice', find:function(){ var v=document.getElementById('ccVm'); return v?[v]:[]; }},
    {id:'ccMirTest', label:'Test orders', key:'ccMirTest', find:function(){ return [].slice.call(document.querySelectorAll('input[type=checkbox]')).filter(function(i){ var l=i.closest('label'); return l && /include test orders/i.test(l.textContent); }); }}
  ];
  function mirState(m){ var ins=m.find(); if(ins.length) return ins[0].checked; try{ return localStorage.getItem(m.key)==='1'; }catch(e){ return false; } }
  function syncMir(){
    var tools=document.getElementById('ccTools'); if(!tools) return;
    MIR.forEach(function(m){
      var b=document.getElementById(m.id);
      if(!b){ var lb=document.createElement('label'); lb.className='lb ccMirLb'; lb.innerHTML=m.label+' <button type="button" id="'+m.id+'" class="ccSimpleSw" role="switch" aria-label="'+m.label+'" aria-checked="false"></button>'; tools.appendChild(lb); b=lb.querySelector('button');
        b.addEventListener('click',function(e){ e.preventDefault(); var on=b.getAttribute('aria-checked')!=='true'; try{ localStorage.setItem(m.key,on?'1':'0'); }catch(x){} m.find().forEach(function(i){ if(i.checked!==on){ i.checked=on; i.dispatchEvent(new Event('input',{bubbles:true})); i.dispatchEvent(new Event('change',{bubbles:true})); } }); b.setAttribute('aria-checked',on?'true':'false'); }); }
      var ins=m.find(), saved=null; try{ saved=localStorage.getItem(m.key); }catch(x){}
      ins.forEach(function(i){ var l=i.closest('label'); if(l) l.classList.add('ccMirHidden'); if(saved!==null && i.checked!==(saved==='1')){ i.checked=(saved==='1'); i.dispatchEvent(new Event('change',{bubbles:true})); } });
      b.setAttribute('aria-checked', mirState(m)?'true':'false');
    });
  }
  setInterval(syncMir,1200);

  /* v7: one button look everywhere in the frame — same as the Dark/Light switch (navy, gold border); the selected one is solid gold */
  var BTN_SEL='header .btn, header select, header summary, #ttGroups button, #tabs button, #tabs > a, #sfFab > a, #sfFab > button, #ccSimplePill';
  var GREEN_RE=/rgb\((4[0-9]|5[0-9]), (1[0-4][0-9]), (8[0-9]|9[0-9]|10[0-9])\)/;
  function mainBtns(){
    var m=document.getElementById('main'); if(!m) return [];
    return [].filter.call(m.querySelectorAll('button, a'), function(e){
      if(e.closest('#ccSimple')||e.offsetParent===null) return false;
      if(!e.textContent.trim()) return false;
      var r=e.getBoundingClientRect(); if(r.height>64||r.width>420||r.height<20) return false;
      if(e.tagName==='BUTTON') return true;
      var c=getComputedStyle(e); var hasBox=(c.backgroundColor!=='rgba(0, 0, 0, 0)'&&c.backgroundColor!=='transparent')||parseFloat(c.borderTopWidth)>0;
      return hasBox && parseFloat(c.borderRadius)>=8 && /inline-flex|inline-block|flex|block/.test(c.display) && parseFloat(c.paddingLeft)>=6;
    });
  }
  function paintBtns(){
    var list=[].slice.call(document.querySelectorAll(BTN_SEL)).concat(mainBtns());
    list.forEach(function(b){
      if (b.closest('#ccSimple') || b.closest('#ccSide')) return;
      if (b.dataset.ccGreen===undefined){ b.dataset.ccGreen = GREEN_RE.test(getComputedStyle(b).backgroundColor) ? '1' : '0'; }
      if (b.dataset.ccGreen==='1'){ b.style.setProperty('background-color','#2E7D5E','important'); b.style.setProperty('border','1px solid #2E7D5E','important'); b.style.setProperty('color','#fff','important'); b.style.setProperty('background-image','none','important'); return; }
      var on = b.getAttribute('aria-pressed')==='true';
      var s=b.style;
      s.setProperty('background-color', on?'#C9A24E':'#1D2C46','important');
      s.setProperty('background-image','none','important');
      s.setProperty('border','1px solid #C9A24E','important');
      s.setProperty('color', on?'#14110D':'#F4F7FB','important');
      s.setProperty('border-radius','999px','important');
      s.setProperty('box-shadow','none','important');
      s.setProperty('text-shadow','none','important');
    });
    [].forEach.call(document.querySelectorAll('.ccSimpleSw, #ccMode'), function(w){ w.style.setProperty('background-color','#1D2C46','important'); w.style.setProperty('border','1px solid #C9A24E','important'); });
  }
  setInterval(paintBtns,700); document.addEventListener('click',function(){ setTimeout(paintBtns,60); setTimeout(paintBtns,400); },true);

  function boot(){
    document.body.appendChild(ov); document.body.appendChild(pill);
    var n = 0, iv = setInterval(function(){ addSwitch(); apply(get()); if (++n > 40) clearInterval(iv); }, 500);
    document.addEventListener('click', function(){ setTimeout(function(){ apply(get()); }, 600); }, true);
    apply(get());
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
