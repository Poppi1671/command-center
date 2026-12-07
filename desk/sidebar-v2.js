/* Command Center left sidebar v2 (11/21/2026: bigger text, 4 quick buttons, labeled business sections). Based on sidebar.js (11/16/2026). Works like the Claude app sidebar:
   scrolls, collapses to an icon rail and opens again, "Chat with Dr. Graham" at the top,
   menus listed going down with their tabs under each one. Phones: ☰ opens it as a drawer.
   Buttons are moved into the sidebar, never rebuilt, so every tab keeps working.
   Turn off: add ?side=0 to the address. */
(function(){
  var LS = { get:function(k){ try{return localStorage.getItem(k)}catch(e){return null} }, set:function(k,v){ try{localStorage.setItem(k,v)}catch(e){} } };
  var q = location.search;
  if (/[?&]side=1/.test(q)) LS.set('ccSide','1');
  if (/[?&]side=0/.test(q)) LS.set('ccSide','0');
  if (/[?&]hdr=top/.test(q)) LS.set('ccHdr','top');
  if (/[?&]hdr=side/.test(q)) LS.set('ccHdr','side');
  if (LS.get('ccSide') === '0') return; // on for everyone (approved 11/16); ?side=0 turns it off in one browser

  var W = 300, WMIN = 92;
  var css = document.createElement('style');
  css.id = 'ccSideCss';
  css.textContent = [
    'html.ccSideOn #app{padding-left:'+W+'px;transition:padding-left .2s}',
    'html.ccSideOn.ccSideMin #app{padding-left:'+WMIN+'px}',
    '#ccSide{position:fixed;top:0;left:0;bottom:0;width:'+W+'px;z-index:900;background:#111A2B;color:#E9EEF5;border-right:1px solid #2A3954;display:flex;flex-direction:column;font:500 16px/1.35 system-ui,-apple-system,"Segoe UI",sans-serif;transition:width .2s,transform .2s;padding-top:env(safe-area-inset-top,0px)}',
    'html.ccSideMin #ccSide{width:'+WMIN+'px}',
    '#ccSide .sTop{display:flex;align-items:center;gap:10px;padding:14px 12px 10px;min-height:60px}',
    '#ccSide .sTop img{width:34px;height:34px;border-radius:9px;border:1px solid #C9A24E;flex:0 0 34px}',
    '#ccSide .sTop b{font-size:16px;letter-spacing:.04em;color:#F3D27A;white-space:nowrap;overflow:hidden}',
    '#ccSide .sTgl{margin-left:auto;flex:0 0 36px;height:36px;border-radius:9px;border:1px solid #2A3954;background:transparent;color:#E9EEF5;font-size:18px;cursor:pointer;display:grid;place-items:center}',
    '#ccSide .sTgl:hover{background:#1C2840}',
    'html.ccSideMin #ccSide .sTop b,html.ccSideMin #ccSide .sTop img{display:none}',
    'html.ccSideMin #ccSide .sTgl{margin:0 auto}',
    '#ccSide .sAct{display:flex;flex-direction:column;gap:4px;padding:4px 10px 10px;border-bottom:1px solid #2A3954}',
    '#ccSide .sRow{display:flex;align-items:center;gap:10px;width:100%;text-align:left;padding:10px 12px;border-radius:10px;border:0;background:transparent;color:#E9EEF5;font:700 17px system-ui,sans-serif;text-decoration:none;cursor:pointer;white-space:nowrap;overflow:hidden}',
    '#ccSide .sRow:hover{background:#1C2840}',
    '#ccSide .sRow i{font-style:normal;flex:0 0 22px;text-align:center;font-size:17px}',
    '#ccSide .sChat{background:#C9A24E;color:#14110D}#ccSide .sChat:hover{background:#D8B45F}',
    '#ccSide .sCall{color:#F3D27A}',
    'html.ccSideMin #ccSide .sRow span{display:none}',
    'html.ccSideMin #ccSide .sRow{justify-content:center;padding:10px 0}',
    '#ccSideList{flex:1 1 auto;overflow-y:auto;overscroll-behavior:contain;padding:10px 10px 24px;display:flex;flex-direction:column;gap:2px;scrollbar-width:thin;scrollbar-color:#2A3954 transparent}',
    '#ccSideList::-webkit-scrollbar{width:8px}#ccSideList::-webkit-scrollbar-thumb{background:#2A3954;border-radius:8px}',
    '#ccSideList .sHd{font:800 14px system-ui,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:#B8C4D8;padding:8px 12px 6px;order:-1}',
    'html.ccSideMin #ccSideList .sHd{display:none}',
    '#ccSide #ttGroups,#ccSide nav#tabs{display:contents!important}',
    '#ccSide #ttGroups button,#ccSide nav#tabs > button,#ccSide nav#tabs > a{all:unset;box-sizing:border-box;display:flex!important;align-items:center;gap:8px;width:100%;padding:9px 12px!important;border-radius:10px!important;cursor:pointer;color:#E9EEF5!important;background:transparent!important;border:0!important;font:600 16px/1.3 system-ui,sans-serif!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-decoration:none!important;box-shadow:none!important}',
    '#ccSide #ttGroups button{font-weight:800!important;font-size:17.5px!important;margin-top:6px}',
    'html #ccSide #ttGroups button,html #ccSide nav#tabs > button,html #ccSide nav#tabs > a{min-height:42px!important;line-height:1.25!important;height:auto!important}',
    'html.ccSideMin #ccSide #ttGroups button{min-height:52px!important}',
    '#ccSide #ttGroups button::after{content:"›";margin-left:auto;color:#8C9AB3;font-size:18px;transition:transform .15s}',
    '#ccSide #ttGroups button[aria-pressed="true"]{background:#1C2840!important;color:#F3D27A!important}',
    '#ccSide #ttGroups button[aria-pressed="true"]::after{transform:rotate(90deg)}',
    '#ccSide nav#tabs > button,#ccSide nav#tabs > a{padding-left:40px!important;font-weight:500!important;color:#E1E7F0!important}',
    '#ccSide nav#tabs > button:hover,#ccSide nav#tabs > a:hover,#ccSide #ttGroups button:hover{background:#1C2840!important}',
    '#ccSide nav#tabs > button[aria-pressed="true"]{background:rgba(201,162,78,.18)!important;color:#F3D27A!important;font-weight:700!important}',
    '#ccSide nav#tabs .tt-ghide{display:none!important}',
    '#ccSide #ttGroups .gn{margin-left:6px}',
    '#ccSide .sSub{flex:0 0 auto;padding:14px 12px 4px 22px;font:800 14px system-ui,sans-serif;color:#F3D27A;letter-spacing:.02em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '#ccSide .sSub[hidden],#ccSide.sSearching .sSub,html.ccSideMin #ccSide .sSub{display:none!important}',
    '#ccFly i.fs{font-style:normal;padding:10px 10px 4px;color:#F3D27A;font:800 13px system-ui,sans-serif}',
    'html.ccSideMin #ccSide nav#tabs > button,html.ccSideMin #ccSide nav#tabs > a{display:none!important}',
    'html.ccSideMin #ccSide #ttGroups button{width:44px;padding:9px 0 9px 11px!important;margin:2px auto 0;font-size:18px!important;overflow:hidden;text-overflow:clip}',
    'html.ccSideMin #ccSide #ttGroups button::after{display:none}',
    '#ccSide .sFoot{position:relative;z-index:2;background:#111A2B;padding:10px 12px 14px;border-top:1px solid #2A3954;font:600 12.5px system-ui,sans-serif;color:#8C9AB3;white-space:nowrap;overflow:hidden}',
    'html.ccSideMin #ccSide .sFoot{display:none}',
    'html.ccSideOn #sfFab,html.ccSideOn #ccSimplePill{display:none!important}',
    'html.ccLocked #ccSide,html.ccLocked #ccSideOpen,html.ccLocked #ccSideVeil{display:none!important}',
    'html.ccLocked #app{padding-left:0!important}',
    /* collapsed rail: icon with its name under it (v6) */
    'html.ccSideMin #ccSide .sAct{padding:4px 6px 10px}',
    'html.ccSideMin #ccSide .sRow{flex-direction:column;gap:3px;padding:8px 2px;justify-content:center;white-space:normal;text-align:center}',
    'html.ccSideMin #ccSide .sRow span{display:block!important;font-size:12px;font-weight:700;line-height:1.15;white-space:normal}',
    'html.ccSideMin #ccSide .sRow i{font-size:19px;flex:0 0 auto}',
    '#ccSide #ttGroups .gi{font-style:normal;flex:0 0 auto}',
    '#ccSide #ttGroups .gt{overflow:hidden;text-overflow:ellipsis}',
    'html.ccSideMin #ccSideList{padding:8px 6px 24px}',
    'html.ccSideMin #ccSide #ttGroups button{position:relative;width:72px!important;flex-direction:column!important;gap:2px!important;padding:8px 2px!important;margin:2px auto 0!important;white-space:normal!important;text-align:center;font-size:12px!important;line-height:1.15!important}',
    'html.ccSideMin #ccSide #ttGroups .gi{font-size:20px}',
    'html.ccSideMin #ccSide #ttGroups .gt{white-space:normal;overflow:visible}',
    'html.ccSideMin #ccSide #ttGroups .gn{position:absolute;top:2px;right:4px;margin:0;font-size:9.5px;padding:1px 5px}',
    'html.ccSideMin #ccSide #ttGroups button.sFlyOn{background:#1C2840!important;color:#F3D27A!important}',
    /* fold a menu back in */
    '#ccSide nav#tabs > .sShut{display:none!important}',
    '#ccSide #ttGroups button.sShutG::after{transform:none!important}',
    /* fly-out list when the rail is collapsed */
    '#ccFly{position:fixed;z-index:950;left:'+(WMIN+8)+'px;min-width:230px;max-width:300px;max-height:72vh;overflow-y:auto;background:#111A2B;border:1px solid #2A3954;border-radius:12px;box-shadow:0 12px 40px rgba(0,0,0,.45);padding:8px;display:flex;flex-direction:column;gap:2px;font:600 14.5px/1.25 system-ui,sans-serif;color:#E9EEF5}',
    '#ccFly b{padding:6px 10px 8px;color:#F3D27A;font-size:12.5px;letter-spacing:.08em;text-transform:uppercase}',
    '#ccFly button{all:unset;box-sizing:border-box;cursor:pointer;padding:9px 12px;border-radius:9px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '#ccFly button:hover,#ccFly button:focus-visible{background:#1C2840}',
    '#ccFly button.on{background:rgba(201,162,78,.18);color:#F3D27A;font-weight:700}',
    /* v7: search, settings menu at the bottom (like the Claude app) */
    '#ccSide .sSearch{display:flex;align-items:center;gap:10px;padding:8px 12px;border-radius:10px;background:#0B1322;border:1px solid #2A3954;margin-top:4px}',
    '#ccSide .sSearch i{font-style:normal;flex:0 0 22px;text-align:center;font-size:15px}',
    '#ccSide .sSearch input{all:unset;flex:1 1 auto;min-width:0;font:600 14.5px system-ui,sans-serif;color:#E9EEF5;border:0!important;background:transparent!important;box-shadow:none!important;outline:0!important;padding:0!important;margin:0!important;height:auto!important;width:auto!important}',
    '#ccSide .sSearch input::placeholder{color:#8C9AB3}',
    'html.ccSideMin #ccSide .sSearch{justify-content:center;padding:9px 0;cursor:pointer}',
    'html.ccSideMin #ccSide .sSearch input{display:none}',
    '#ccSide.sSearching #ttGroups button,#ccSide.sSearching nav#tabs > *{display:none!important}',
    '#ccSide.sSearching nav#tabs > .sHit{display:flex!important;padding-left:12px!important}',
    '#ccSide .sNone{display:none;padding:10px 12px;color:#8C9AB3;font-weight:600}',
    '#ccSide.sSearching.sEmpty .sNone{display:block}',
    '#ccSide .sFoot{padding:8px 10px 12px;border-top:1px solid #2A3954;white-space:normal;overflow:visible;font:inherit;color:inherit}',
    '#ccSide .sMe{all:unset;box-sizing:border-box;display:flex;align-items:center;gap:10px;width:100%;padding:8px 10px;border-radius:12px;cursor:pointer}',
    '#ccSide .sMe:hover,#ccSide .sMe[aria-expanded="true"]{background:#1C2840}',
    '#ccSide .sMe img{width:36px;height:36px;border-radius:50%;object-fit:cover;border:1px solid #C9A24E;flex:0 0 36px;background:#1C2840}',
    '#ccSide .sMe b{display:block;font-size:14.5px;color:#F3D27A;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '#ccSide .sMe small{display:block;font-size:12px;color:#8C9AB3;font-weight:600}',
    '#ccSide .sMe .sMeT{flex:1 1 auto;min-width:0}',
    '#ccSide .sMe .sCar{color:#8C9AB3;font-size:16px}',
    'html.ccSideMin #ccSide .sFoot{display:block!important;padding:8px 4px 12px}',
    'html.ccSideMin #ccSide .sMe{flex-direction:column;gap:3px;padding:6px 2px;text-align:center}',
    'html.ccSideMin #ccSide .sMe .sMeT b,html.ccSideMin #ccSide .sMe .sCar{display:none}',
    'html.ccSideMin #ccSide .sMe small{font-size:10.5px;color:#E9EEF5;font-weight:700}',
    '#ccSet{position:fixed;z-index:960;left:10px;bottom:76px;width:min(330px,calc(100vw - 20px));max-height:calc(100vh - 100px);overflow-y:auto;background:#111A2B;color:#E9EEF5;border:1px solid #2A3954;border-radius:14px;box-shadow:0 16px 50px rgba(0,0,0,.5);padding:12px;font:600 14px system-ui,sans-serif}',
    'html.ccSideMin #ccSet{left:'+(WMIN+8)+'px}',
    '#ccSet[hidden]{display:none!important}',
    '#ccSet h3{font:800 12px system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#8C9AB3;margin:2px 4px 10px}',
    '#ccSet header{position:static!important;top:auto!important;display:flex!important;flex-direction:column!important;flex-wrap:nowrap!important;align-items:stretch!important;gap:8px!important;padding:0!important;margin:0!important;background:transparent!important;border:0!important;box-shadow:none!important;height:auto!important;min-height:0!important;backdrop-filter:none!important;width:auto!important}',
    '#ccSet header .brand{display:none!important}',
    '#ccSet header > *{margin:0!important;max-width:100%!important}',
    '#ccSet header > div,#ccSet header .tools{display:flex!important;flex-wrap:wrap!important;gap:8px!important;align-items:center!important;justify-content:flex-start!important}',
    '#ccSet header select{width:100%!important;min-height:40px}',
    '#ccSet header > .btn,#ccSet header > button,#ccSet header details > summary{width:100%!important;justify-content:center;min-height:40px}',
    '#ccSet header details[open] .stlm,#ccSet header .stlm{position:static!important;box-shadow:none!important;max-height:240px;overflow:auto}',
    '#ccSet .sBack{all:unset;cursor:pointer;display:block;text-align:center;margin-top:10px;padding:8px;border-radius:9px;color:#8C9AB3;font-weight:700;font-size:12.5px}',
    '#ccSet .sBack:hover{background:#1C2840;color:#E9EEF5}',
    'html.ccHdrSide #app > header{display:none!important}',
    /* v2b: full-width pages (Outreach, etc.) fit beside the sidebar instead of sliding under it */
    'html.ccSideOn #main iframe[style*="translateX(-50%)"]{width:100%!important;max-width:100%!important;left:0!important;transform:none!important}',
    /* v2b: the sound bell sits above the name/settings row, not on top of it */
    '@media (min-width:901px){html.ccSideOn .tts-float{bottom:22px!important;left:auto!important;right:120px!important}}',
    '#ccSideOpen{display:none}',
    '#ccSideVeil{display:none}',
    '@media (max-width:900px){',
    ' html.ccSideOn #app,html.ccSideOn.ccSideMin #app{padding-left:0}',
    ' #ccSide,html.ccSideMin #ccSide{width:min(86vw,320px);transform:translateX(-102%);box-shadow:0 0 40px rgba(0,0,0,.45)}',
    ' html.ccSideDrawer #ccSide{transform:none}',
    ' html.ccSideMin #ccSide .sTop b,html.ccSideMin #ccSide .sTop img,html.ccSideMin #ccSide .sRow span,html.ccSideMin #ccSideList .sHd{display:revert}',
    ' html.ccSideMin #ccSide nav#tabs > button,html.ccSideMin #ccSide nav#tabs > a{display:flex!important}',
    ' html.ccSideMin #ccSide #ttGroups button{width:100%;padding:9px 12px!important;font-size:15px!important}',
    ' #ccSideOpen{display:grid;place-items:center;position:fixed;z-index:880;top:calc(10px + env(safe-area-inset-top,0px));left:calc(10px + env(safe-area-inset-left,0px));width:46px;height:46px;border-radius:12px;border:1px solid #C9A24E;background:#111A2B;color:#F3D27A;font-size:22px;cursor:pointer}',
    ' html.ccSideOn:not(.ccHdrSide) header{padding-left:64px!important}',
    ' #ccSet{left:10px!important;bottom:70px}',
    ' html.ccHdrSide #app{padding-top:58px}',
    ' html.ccSideDrawer #ccSideVeil{display:block;position:fixed;inset:0;z-index:890;background:rgba(0,0,0,.45)}',
    '}'
  ].join('\n');

  function boot(){
    var app = document.getElementById('app');
    var nav = document.getElementById('tabs');
    var grp = document.getElementById('ttGroups');
    var groups = window.ccGroups;
    if (!app || !nav || !grp || !groups) return setTimeout(boot, 200);
    if (document.getElementById('ccSide')) return;
    document.head.appendChild(css);
    var H = document.documentElement;
    H.classList.add('ccSideOn');
    if (LS.get('ccSideMin') === '1') H.classList.add('ccSideMin');

    // the red brand (ad) bar goes on top, above the header
    function barTop(){ var g = document.getElementById('g3bar'), hd = document.querySelector('#app > header'); if (g && hd && g.nextElementSibling !== hd) hd.parentNode.insertBefore(g, hd); }
    barTop(); setInterval(barTop, 1500);

    var CFG = window.CC_CONFIG || {}, OW = CFG.owner || {}, BR = CFG.brand || {};
    var logo = BR.logo || (document.querySelector('header .g3-logo') || {}).src || 'brand/3gs-mark.webp';
    function hesc(x){ return String(x == null ? '' : x).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
    var side = document.createElement('aside');
    side.id = 'ccSide';
    side.setAttribute('aria-label', 'Command Center menu');
    side.innerHTML =
      '<div class="sTop"><img src="'+logo+'" alt=""><b>' + hesc(BR.title || 'COMMAND CENTER') + '</b>' +
      '<button type="button" class="sTgl" id="ccSideTgl" aria-label="Collapse menu" title="Collapse menu">⟨</button></div>' +
      '<div class="sAct">' +
      '<button type="button" class="sRow sChat" id="ccSideChat"><i>💬</i><span>' + hesc(OW.chatLabel || 'Chat with Dr. Graham') + '</span></button>' +
      '<a class="sRow sCall" href="today.html"><i>📞</i><span>Today\'s Calls</span></a>' +
      '<button type="button" class="sRow" id="ccSideSimple"><i>🧭</i><span>Simple mode</span></button>' +
      '<label class="sSearch" id="ccSideFind" title="Search"><i>🔍</i><input id="ccSideQ" type="search" placeholder="Search tabs" autocomplete="off" aria-label="Search tabs"></label>' +
      '</div>' +
      '<div id="ccSideList"><div class="sHd">Menus</div><div class="sNone">No tab matches that.</div></div>' +
      '<div class="sFoot"><button type="button" class="sMe" id="ccSideMe" aria-expanded="false" aria-haspopup="true" title="Settings"><img src="' + hesc(OW.photo || logo) + '" alt="" onerror="this.src=\''+logo+'\'"><span class="sMeT"><b>' + hesc(OW.name || 'Owner') + '</b><small>Settings</small></span><span class="sCar">⌃</span></button></div>';
    document.body.appendChild(side);
    var list = side.querySelector('#ccSideList');
    list.appendChild(grp);
    list.appendChild(nav);

    var open = document.createElement('button');
    open.id = 'ccSideOpen'; open.type = 'button'; open.setAttribute('aria-label', 'Open menu'); open.textContent = '☰';
    var veil = document.createElement('div'); veil.id = 'ccSideVeil';
    document.body.appendChild(open); document.body.appendChild(veil);

    var small = window.matchMedia('(max-width:900px)');
    function setMin(on){ H.classList.toggle('ccSideMin', on); LS.set('ccSideMin', on ? '1' : '0'); var t = document.getElementById('ccSideTgl'); t.textContent = on ? '⟩' : '⟨'; t.title = t.ariaLabel = on ? 'Open menu' : 'Collapse menu'; }
    setMin(H.classList.contains('ccSideMin'));
    document.getElementById('ccSideTgl').onclick = function(){ if (small.matches) { H.classList.remove('ccSideDrawer'); return; } setMin(!H.classList.contains('ccSideMin')); };
    open.onclick = function(){ H.classList.add('ccSideDrawer'); };
    veil.onclick = function(){ H.classList.remove('ccSideDrawer'); };
    document.getElementById('ccSideChat').onclick = function(){
      H.classList.remove('ccSideDrawer');
      var b = document.getElementById('ccDockBtn'); if (b) b.click();
    };

    document.getElementById('ccSideSimple').onclick = function(){ H.classList.remove('ccSideDrawer'); var p = document.getElementById('ccSimplePill'); if (p) p.click(); };

    // put each menu's tabs right under it (CSS order keeps the real DOM untouched inside #tabs)
    var ordCss = document.createElement('style'); ordCss.id = 'ccSideOrd'; document.head.appendChild(ordCss); var ordKey = '';
    function order(){
      H.classList.toggle('ccLocked', !!app.hidden);
      groups.forEach(function(g, i){
        var gb = grp.querySelector('button[data-g="'+g[0]+'"]'); if (gb) gb.dataset.so = i*1000;
        if (gb && !gb.dataset.split) {
          // split "🏠 Today" into an icon and a name so the rail can show both
          var tn = null; [].forEach.call(gb.childNodes, function(n){ if (!tn && n.nodeType === 3 && n.textContent.trim()) tn = n; });
          if (tn) { var m = tn.textContent.trim().match(/^(\S+)\s+(.+)$/); var ic = m ? m[1] : '•', nm = m ? m[2] : tn.textContent.trim();
            var a = document.createElement('i'); a.className = 'gi'; a.textContent = ic; var b2 = document.createElement('span'); b2.className = 'gt'; b2.textContent = nm;
            gb.insertBefore(a, tn); gb.insertBefore(b2, tn); gb.removeChild(tn); gb.title = nm; gb.dataset.nm = nm; }
          gb.dataset.split = '1';
        }
        if (gb) gb.classList.toggle('sShutG', !!(shut && shut[g[0]]));
        g[2].forEach(function(t, k){
          var el = t.indexOf('a:') === 0 ? document.getElementById(t.slice(2)) : nav.querySelector('button[data-t="'+t+'"]');
          if (el) { el.dataset.so = i*1000 + 2 + 2*k; el.dataset.sg = g[0]; el.classList.toggle('sShut', !!(shut && shut[g[0]])); }
          var lab = window.ccSubs && window.ccSubs[g[0]] && window.ccSubs[g[0]][t];
          if (lab) {
            var sid = 'ccSub-' + g[0] + '-' + k, sd = document.getElementById(sid);
            if (!sd) { sd = document.createElement('div'); sd.id = sid; sd.className = 'sSub'; sd.setAttribute('role', 'heading'); sd.setAttribute('aria-level', '3'); sd.textContent = lab; list.appendChild(sd); }
            sd.dataset.so = i*1000 + 1 + 2*k;
            sd.hidden = (window.ccCurGroup !== g[0]) || !!(shut && shut[g[0]]);
          }
        });
      });
      // anything not listed goes to the bottom
      [].forEach.call(nav.children, function(el){ if (!el.dataset.so) el.dataset.so = 90000; });
      // the order lives in a stylesheet with !important, so other Command Center scripts that re-sort #tabs can't scramble the sidebar
      var vals = {}; [].forEach.call(side.querySelectorAll('[data-so]'), function(e){ vals[e.dataset.so] = 1; });
      var key = Object.keys(vals).sort().join(',');
      if (key !== ordKey) { ordKey = key; ordCss.textContent = Object.keys(vals).map(function(v){ return '#ccSide [data-so="'+v+'"]{order:'+v+'!important}'; }).join('\n'); }
      // clear the round-pill paint from other scripts
      [].forEach.call(side.querySelectorAll('#ttGroups button, nav#tabs > button, nav#tabs > a'), function(b){
        ['background-color','background-image','border','color','border-radius','box-shadow','text-shadow'].forEach(function(p){ b.style.removeProperty(p); });
      });
    }
    order(); setInterval(order, 1500);
    try { new MutationObserver(function(){ H.classList.toggle('ccLocked', !!app.hidden); }).observe(app, { attributes: true, attributeFilter: ['hidden'] }); } catch (e) {}

    // names on the top rows too, for hover
    [].forEach.call(side.querySelectorAll('.sRow'), function(r){ var t = r.querySelector('span'); if (t) r.title = t.textContent; });

    // fold/unfold: tap an open menu's name to fold it back in
    var shut = {}, wasOn = false;
    list.addEventListener('click', function(e){ var g = e.target.closest('#ttGroups button'); wasOn = !!(g && g.getAttribute('aria-pressed') === 'true'); }, true);

    // fly-out: collapsed rail shows a menu's tabs beside it
    var flyEl = null;
    function flyClose(){ if (flyEl) { flyEl.remove(); flyEl = null; } [].forEach.call(grp.querySelectorAll('.sFlyOn'), function(b){ b.classList.remove('sFlyOn'); }); }
    function fly(gb){
      var id = gb.dataset.g, was = flyEl && flyEl.dataset.g === id; flyClose(); if (was) return;
      var g = null; groups.forEach(function(x){ if (x[0] === id) g = x; }); if (!g) return;
      var box = document.createElement('div'); box.id = 'ccFly'; box.dataset.g = id; box.setAttribute('role', 'menu');
      var hd = document.createElement('b'); hd.textContent = gb.dataset.nm || id; box.appendChild(hd);
      g[2].forEach(function(t){
        var el = t.indexOf('a:') === 0 ? document.getElementById(t.slice(2)) : nav.querySelector('button[data-t="'+t+'"]'); if (!el) return;
        var b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'menuitem'); b.textContent = el.textContent.replace(/\s+/g, ' ').trim();
        if (el.getAttribute('aria-pressed') === 'true') b.className = 'on';
        var fl = window.ccSubs && window.ccSubs[id] && window.ccSubs[id][t]; if (fl) { var fi = document.createElement('i'); fi.className = 'fs'; fi.textContent = fl; box.appendChild(fi); }
        b.onclick = function(){ flyClose(); el.click(); }; box.appendChild(b);
      });
      document.body.appendChild(box); flyEl = box; gb.classList.add('sFlyOn');
      var r = gb.getBoundingClientRect(), h = box.offsetHeight; box.style.top = Math.max(8, Math.min(r.top, innerHeight - h - 8)) + 'px';
    }
    document.addEventListener('click', function(e){ if (flyEl && !e.target.closest('#ccFly') && !e.target.closest('#ttGroups button')) flyClose(); });
    document.addEventListener('keydown', function(e){ if (e.key === 'Escape') flyClose(); });
    var _setMin = setMin; setMin = function(on){ flyClose(); _setMin(on); };

    // ---- Settings (bottom left, like the Claude app): the real header controls live here ----
    var setBox = document.createElement('div'); setBox.id = 'ccSet'; setBox.hidden = true; setBox.setAttribute('role', 'dialog'); setBox.setAttribute('aria-label', 'Settings');
    setBox.innerHTML = '<h3>Settings</h3><div id="ccSetBody"></div><button type="button" class="sBack" id="ccSetTop"></button>';
    document.body.appendChild(setBox);
    var hdrTop = LS.get('ccHdr') === 'top';
    function placeHeader(){
      var hd = document.querySelector('#app > header') || document.querySelector('#ccSetBody > header');
      if (!hd) return;
      if (!hdrTop && hd.parentNode.id !== 'ccSetBody') { document.getElementById('ccSetBody').appendChild(hd); }
      H.classList.toggle('ccHdrSide', !hdrTop);
      document.getElementById('ccSetTop').textContent = hdrTop ? 'Move these settings into this menu' : 'Put these settings back across the top';
      if (hdrTop) document.getElementById('ccSetBody').innerHTML = '<p style="margin:0 4px 6px;color:#C9D3E3">Your settings are in the top bar right now.</p>';
    }
    placeHeader();
    document.getElementById('ccSetTop').onclick = function(){ LS.set('ccHdr', hdrTop ? 'side' : 'top'); location.reload(); };
    var me = document.getElementById('ccSideMe');
    function setOpen(on){ setBox.hidden = !on; me.setAttribute('aria-expanded', on ? 'true' : 'false'); if (on) flyClose(); }
    me.onclick = function(e){ e.stopPropagation(); setOpen(setBox.hidden); };
    document.addEventListener('click', function(e){ if (!e.isTrusted) return; if (!setBox.hidden && !e.target.closest('#ccSet') && !e.target.closest('#ccSideMe')) setOpen(false); });
    document.addEventListener('keydown', function(e){ if (e.key === 'Escape') setOpen(false); });
try{(new Function('setBox','setOpen','W','WMIN',atob('dmFyIGNzcz1kb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzdHlsZScpO2Nzcy5pZD0nY2NUcmF5Q3NzJzsKY3NzLnRleHRDb250ZW50PScjY2NTZXQgLmNjVHJheXttYXJnaW46NHB4IDAgMTJweDtwYWRkaW5nOjEwcHg7Ym9yZGVyOjFweCBzb2xpZCAjMkEzOTU0O2JvcmRlci1yYWRpdXM6MTJweDtiYWNrZ3JvdW5kOiMwQjEzMjJ9JysKJyNjY1NldCAuY2NUcmF5IGg0e21hcmdpbjowIDAgOHB4O2ZvbnQ6ODAwIDEycHggc3lzdGVtLXVpLHNhbnMtc2VyaWY7bGV0dGVyLXNwYWNpbmc6LjFlbTt0ZXh0LXRyYW5zZm9ybTp1cHBlcmNhc2U7Y29sb3I6I0YzRDI3QX0nKwonI2NjU2V0IC5jY1RyYXkgLnR0cy1mbG9hdHtwb3NpdGlvbjpzdGF0aWMhaW1wb3J0YW50O2luc2V0OmF1dG8haW1wb3J0YW50O2JvdHRvbTphdXRvIWltcG9ydGFudDtyaWdodDphdXRvIWltcG9ydGFudDtsZWZ0OmF1dG8haW1wb3J0YW50O3RvcDphdXRvIWltcG9ydGFudDt0cmFuc2Zvcm06bm9uZSFpbXBvcnRhbnQ7d2lkdGg6MTAwJSFpbXBvcnRhbnQ7bWF4LXdpZHRoOjEwMCUhaW1wb3J0YW50O2Rpc3BsYXk6ZmxleCFpbXBvcnRhbnQ7ZmxleC13cmFwOndyYXAhaW1wb3J0YW50O2dhcDo4cHghaW1wb3J0YW50O2FsaWduLWl0ZW1zOmNlbnRlcjttYXJnaW46MCFpbXBvcnRhbnQ7Ym94LXNoYWRvdzpub25lIWltcG9ydGFudDtiYWNrZ3JvdW5kOnRyYW5zcGFyZW50IWltcG9ydGFudDtib3JkZXI6MCFpbXBvcnRhbnQ7cGFkZGluZzowIWltcG9ydGFudDt6LWluZGV4OmF1dG8haW1wb3J0YW50O2JhY2tkcm9wLWZpbHRlcjpub25lIWltcG9ydGFudH0nKwonI2NjU2V0IC5jY1RyYXkgLnR0cy1mbG9hdCAudHRze2Rpc3BsYXk6ZmxleCFpbXBvcnRhbnQ7ZmxleC13cmFwOndyYXAhaW1wb3J0YW50O2dhcDo4cHghaW1wb3J0YW50O2FsaWduLWl0ZW1zOmNlbnRlcjt3aWR0aDoxMDAlfScrCicjY2NTZXQgLmNjVHJheSAudHRzLWZsb2F0IHNlbGVjdHtmbGV4OjEgMSAxMDAlO21pbi13aWR0aDowO21heC13aWR0aDoxMDAlfScrCicjY2NTZXQgLmNjVHJheSAudHRzLWZsb2F0IGlucHV0W3R5cGU9cmFuZ2Vde2ZsZXg6MSAxIGF1dG99JysKJyNjY1NldCAuY2NUcmF5IC50dHMtZmxvYXQgYnV0dG9ue2JhY2tncm91bmQ6dHJhbnNwYXJlbnQhaW1wb3J0YW50O2NvbG9yOiNGM0QyN0EhaW1wb3J0YW50O2JvcmRlcjoycHggc29saWQgI0Q0QUYzNyFpbXBvcnRhbnQ7Ym9yZGVyLXJhZGl1czoxMHB4IWltcG9ydGFudDttaW4td2lkdGg6NDBweDttaW4taGVpZ2h0OjM2cHh9JysKJ2h0bWwuY2NTaWRlT24gI2NjYmdCe2Rpc3BsYXk6bm9uZSFpbXBvcnRhbnR9JysKJyNjY1NldCAuY2NUcmF5QnRue2FsbDp1bnNldDtib3gtc2l6aW5nOmJvcmRlci1ib3g7ZGlzcGxheTpmbGV4O2FsaWduLWl0ZW1zOmNlbnRlcjtqdXN0aWZ5LWNvbnRlbnQ6Y2VudGVyO2dhcDo4cHg7d2lkdGg6MTAwJTttaW4taGVpZ2h0OjQycHg7Ym9yZGVyLXJhZGl1czoxMHB4O2JvcmRlcjoycHggc29saWQgI0Q0QUYzNztjb2xvcjojRjNEMjdBO2ZvbnQ6ODAwIDE1cHggc3lzdGVtLXVpLHNhbnMtc2VyaWY7Y3Vyc29yOnBvaW50ZXJ9JysKJyNjY1NldCAuY2NUcmF5QnRuOmhvdmVye2JhY2tncm91bmQ6I0Q0QUYzNztjb2xvcjojMTQxMTBEfScrCidodG1sLmNjU2lkZU9uICNjY2JnUHtsZWZ0OicrKFcrMTIpKydweCFpbXBvcnRhbnQ7cmlnaHQ6YXV0byFpbXBvcnRhbnQ7Ym90dG9tOjc2cHghaW1wb3J0YW50fScrCidodG1sLmNjU2lkZU9uLmNjU2lkZU1pbiAjY2NiZ1B7bGVmdDonKyhXTUlOKzEyKSsncHghaW1wb3J0YW50fScrCidAbWVkaWEgKG1heC13aWR0aDo5MDBweCl7aHRtbC5jY1NpZGVPbiAjY2NiZ1B7bGVmdDoxMHB4IWltcG9ydGFudDtib3R0b206NzBweCFpbXBvcnRhbnR9fSc7CmRvY3VtZW50LmhlYWQuYXBwZW5kQ2hpbGQoY3NzKTsKdmFyIHRyYXk9ZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7dHJheS5jbGFzc05hbWU9J2NjVHJheSc7dHJheS5pZD0nY2NUcmF5JzsKdHJheS5pbm5lckhUTUw9JzxoND4mIzEyNzkxMjsgTG9vazwvaDQ+PGJ1dHRvbiB0eXBlPSJidXR0b24iIGNsYXNzPSJjY1RyYXlCdG4iIGlkPSJjY1RyYXlDb2xvciI+JiMxMjc5MTI7IEJhY2tncm91bmQgJmFtcDsgY29sb3JzPC9idXR0b24+PGg0IHN0eWxlPSJtYXJnaW4tdG9wOjEycHgiPiYjMTI4Mjc2OyBTb3VuZHM8L2g0PjxkaXYgaWQ9ImNjVHJheVNuZCI+PHNtYWxsIHN0eWxlPSJjb2xvcjojOEM5QUIzIj5Tb3VuZCBjb250cm9scyBzaG93IGhlcmUuPC9zbWFsbD48L2Rpdj4nOwpzZXRCb3guaW5zZXJ0QmVmb3JlKHRyYXksZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NjU2V0Qm9keScpKTsKZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NjVHJheUNvbG9yJykub25jbGljaz1mdW5jdGlvbihlKXtlLnN0b3BQcm9wYWdhdGlvbigpO3NldE9wZW4oZmFsc2UpO3ZhciBiPWRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjY2JnQicpO2lmKGIpYi5jbGljaygpO307CmZ1bmN0aW9uIGdyYWIoKXt2YXIgZj1kb2N1bWVudC5xdWVyeVNlbGVjdG9yKCcudHRzLWZsb2F0JyksYm94PWRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjY1RyYXlTbmQnKTtpZihmJiZib3gmJmYucGFyZW50Tm9kZSE9PWJveCl7Ym94LmlubmVySFRNTD0nJztib3guYXBwZW5kQ2hpbGQoZik7fX0KZ3JhYigpO3NldEludGVydmFsKGdyYWIsMTUwMCk7Cg==')))(setBox,setOpen,W,WMIN)}catch(err){}
    // ---- Search tabs ----
    var qi = document.getElementById('ccSideQ');
    function find(){
      var v = qi.value.trim().toLowerCase(), hits = 0;
      side.classList.toggle('sSearching', !!v);
      [].forEach.call(nav.children, function(el){ var on = !!v && el.textContent.toLowerCase().indexOf(v) >= 0; el.classList.toggle('sHit', on); if (on) hits++; });
      side.classList.toggle('sEmpty', !!v && !hits);
    }
    qi.addEventListener('input', find);
    qi.addEventListener('keydown', function(e){
      if (e.key === 'Enter') { var f = nav.querySelector('.sHit'); if (f) { e.preventDefault(); qi.value = ''; find(); f.click(); if (small.matches) H.classList.remove('ccSideDrawer'); } }
      if (e.key === 'Escape') { qi.value = ''; find(); qi.blur(); }
    });
    nav.addEventListener('click', function(){ if (qi.value) { qi.value = ''; find(); } });
    document.getElementById('ccSideFind').addEventListener('click', function(){ if (H.classList.contains('ccSideMin') && !small.matches) { setMin(false); setTimeout(function(){ qi.focus(); }, 220); } });

    // ---- Always start on the home screen (Dashboard), every time the Command Center opens ----
    var homeDone = false;
    function goHome(){
      if (homeDone || app.hidden) return; homeDone = true;
      try { localStorage.setItem('ttNavGroup', 'today'); } catch (e) {}
      var tg = grp.querySelector('button[data-g="today"]'); if (tg && tg.getAttribute('aria-pressed') !== 'true') tg.click();
      var d = nav.querySelector('button[data-t="dash"]'); if (d && d.getAttribute('aria-pressed') !== 'true') d.click();
      window.scrollTo(0, 0);
    }
    if (!/[?&#]t(ab)?=/.test(location.href)) { goHome(); try { new MutationObserver(goHome).observe(app, { attributes: true, attributeFilter: ['hidden'] }); } catch (e) {} }

    // collapsed rail: clicking a menu opens the sidebar; on phones, picking a tab closes the drawer
    list.addEventListener('click', function(e){
      var g = e.target.closest('#ttGroups button');
      if (g && H.classList.contains('ccSideMin') && !small.matches) { fly(g); }
      else if (g) { var gid = g.dataset.g; shut[gid] = false; order(); }   // 12/07/2026: clicking the open menu keeps it open (it used to fold shut and look empty)
      var t = e.target.closest('nav#tabs > button, nav#tabs > a');
      if (t && small.matches) setTimeout(function(){ H.classList.remove('ccSideDrawer'); }, 120);
    });
    document.addEventListener('keydown', function(e){ if (e.key === 'Escape') H.classList.remove('ccSideDrawer'); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
