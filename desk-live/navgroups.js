/* Command Center menu groups v2 (Nov 21 2026): 6 menus sorted by the job you are doing.
   Today · Sell · Make · Grow · Businesses · Money & Settings.
   Buttons/links are only shown/hidden, never moved or rebuilt, so every tab keeps working.
   Tokens starting a: are tool links (by element id). A tab that is not listed lands in "More".
   Businesses menu has labeled sections (window.ccSubs) so each business is easy to spot.
   Old version: navgroups.js (untouched). */
(function(){
/* 12/13/2026 Phase 2: 7 menus, every tool listed once (99 -> 74 items). Outside links live on the Registry page.
   Old menu: navgroups.js.bak-20261213 on the server. */
var G = [
 ['today', '🏠 Today', ['dash','start','a:ccMsgBtn','inbox','a:ccTodayBtn','a:ccCallCalBtn','cal','q4','cmdview','a:ccAppsBtn']],
 ['grow', '📣 Grow', ['a:ccHuntBtn','a:ccCardsBtn','crm','oe','orl','a:ccReachBtn','posts','a:ccBankBtn','a:ccViralBtn','amb','wall']],
 ['sell', '🛍 Sell', ['orders','prod','stock','ship','inv','reviews','subs','a:ccCheckoutBtn','sites','a:ccShopifyBtn','a:ccVitalsBtn']],
 ['make', '👑 Make', ['a:ccCreativeBtn','studio','art','pf','video','a:ccElevenBtn','narr','a:ccCompBtn','a:ccDailyBtn','lib']],
 ['biz', '🏢 Businesses', ['a:ccFactoryBtn','a:ccPagesBtn','a:ccStudioBtn','a:xMotion','a:ccGraceBtn','clients','a:xRides','a:ccHeatBtn','leads','outreach','fund','grp','ac','pub','build','research','lab','a:xGrant']],
 ['money', '💰 Money', ['home','a:ccLedgerBtn','data','costs']],
 ['set', '⚙️ Settings', ['a:ccRegistryBtn','a:ccConnBtn','whats','a:ccTeamBtn','a:xAITeam','a:ccLogBtn','auto','setup','play','tidy']]
];
// section labels inside a menu: first token of each section -> label
window.ccSubs = {
  grow: { 'a:ccHuntBtn': '🎯 Find leads', 'oe': '📨 Reach out', 'posts': '📱 Posts & social' },
  sell: { 'orders': '📦 Orders', 'reviews': '🤝 Customers', 'a:ccCheckoutBtn': '🏬 Stores' },
  make: { 'a:ccCreativeBtn': '🎨 Design', 'video': '🎬 Video & voice', 'lib': '🗂 Files' },
  biz: { 'a:ccFactoryBtn': '💻 3G\'s Web Solutions', 'a:xRides': '🚗 GPTS & Rides', 'leads': '🎉 GGFG Fundraising', 'ac': '🎓 Blueprint & DigiVault', 'build': '👕 Apparel & Gifts4us', 'a:xGrant': '🤲 GRBH Nonprofit' } };
// one icon on every tab so the list scans evenly (added in front of the name, counts are kept)
var ICONS = { dash:'📊', cal:'📅', inbox:'📥', q4:'🎯', orders:'🧾', prod:'🖨', stock:'📦', ship:'🚚', gang:'🧩', inv:'💵', grp:'👥', reviews:'⭐', subs:'📧', sites:'🌐', build:'🏗',
  lib:'📁', vault:'🗄', mkt:'📈', crm:'📇', clients:'🤝', outreach:'📞', leads:'📋', home:'💰', costs:'⚙️', stats:'📉', auto:'🤖', tools:'🧰', play:'📘',
  'a:ccVitalsBtn':'❤️', 'a:ccShopifyBtn':'🛒', 'a:ccImagesBtn':'🖼', 'a:ccVoicesBtn':'🎤', 'a:ccCompBtn':'🧑‍💼', 'a:ccSocialBtn':'📱', 'a:ccPagesBtn':'📄' };
// Settings file (cc-config.js) can redefine the Businesses sections
(function(){ var C = window.CC_CONFIG; if (!C || !C.sections || !C.sections.length) return;
  var items = [], subs = {}; C.sections.forEach(function(s){ if (s.items && s.items.length) { subs[s.items[0]] = s.label; items = items.concat(s.items); } });
  G.forEach(function(g){ if (g[0] === 'biz') g[2] = items; }); window.ccSubs.biz = subs; })();
var EMOJI = /^[←-⯿☀-➿\uD83C-\uDBFF⭐★]/;
function iconize(el, ic){
  if (!el || el.dataset.ic) return;
  var tn = null; [].forEach.call(el.childNodes, function(n){ if (!tn && n.nodeType === 3 && n.textContent.trim()) tn = n; });
  if (!tn) return;
  el.dataset.ic = '1';
  if (EMOJI.test(tn.textContent.trim())) return;
  tn.textContent = ic + ' ' + tn.textContent.replace(/^\s+/, '');
}
function boot(){
  var nav = document.getElementById('tabs');
  if (!nav || !nav.querySelector('button[data-t]')) return setTimeout(boot, 200);
  if (nav.dataset.grouped) return; nav.dataset.grouped = '1';
  var sb = nav.querySelector('button[data-t="studio"]'); if (sb) sb.textContent = '👑 Crown Studio';
  var known = {}; G.forEach(function(g){ g[2].forEach(function(t){ known[t] = g[0]; }); });
  // hidden on purpose (11/21/2026): 'mkt' opened the same screen as CRM
  // 12/07/2026 audit: hide duplicates (still on the page, just not listed; remove a code here to show it again):
  // mkt = same screen as CRM · a:ccSocialBtn = second Social link · a:ccHunt2Btn = second Lead Hunter · vault and gang open Crown Studio
  // 12/13/2026: also hidden: tools kept in All apps only, and outside links (now on the Registry page)
  var HIDE = ['social', 'mkt', 'a:ccSocialBtn', 'a:ccHunt2Btn', 'vault', 'gang', 'stats', 'a:ccVoicesBtn', 'a:ccImagesBtn', 'tools', 'a:xCom', 'a:xShop', 'a:xPrice', 'a:xSig', 'a:xHalT', 'a:xHalR', 'a:xVelT', 'a:xVelR', 'a:xScripts', 'a:xBank', 'a:xGPT', 'a:xManus', 'a:xPD', 'a:xTS', 'a:xATS', 'a:xEATS']; HIDE.forEach(function(t){ known[t] = '_hidden'; });
  var hcss = document.createElement('style'); hcss.textContent = HIDE.map(function(t){ return t.indexOf('a:') === 0 ? 'html body #ccSide nav#tabs > #' + t.slice(2) + ',html body #' + t.slice(2) : 'html body #ccSide nav#tabs > [data-t="' + t + '"],html body #tabs [data-t="' + t + '"]'; }).join(',') + '{display:none!important}'; document.head.appendChild(hcss);
  var extra = [].map.call(nav.querySelectorAll('button[data-t]'), function(b){ return b.dataset.t; }).filter(function(t){ return !known[t]; });
  var groups = G.slice(); if (extra.length) { groups.push(['more','➕ More', extra]); extra.forEach(function(t){ known[t] = 'more'; }); }
  window.ccGroups = groups;
  var css = document.createElement('style');
  css.textContent = '#ttGroups{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 10px;padding:0}' +
   '#ttGroups button{appearance:none;border:2px solid #C9A24E;background:transparent;color:inherit;font:800 16px/1 system-ui,sans-serif;padding:10px 16px;border-radius:999px;cursor:pointer;display:inline-flex;align-items:center;gap:6px}' +
   '#ttGroups button[aria-pressed="true"]{background:#C9A24E;color:#14110d}' +
   '#ttGroups .gn{background:#E11D48;color:#fff;border-radius:999px;font-size:12px;padding:2px 7px}' +
   '#tabs button.tt-ghide,#tabs a.tt-ghide{display:none!important}' +
   '@media(max-width:700px){#ttGroups{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}#ttGroups button{flex:0 0 auto;font-size:15px;padding:9px 13px}}';
  document.head.appendChild(css);
  function ensure(){ heat(); [['ccCreativeBtn','studio/','🎬 AI Creative Studio'],['ccAppsBtn','apps.html','🧩 All apps (every tool)'],['ccLedgerBtn','ledger.html','🧾 Tax & Ledger'],['ccHuntBtn','leads.html','🎯 Lead Hunter'],['ccHunt2Btn','leads.html','🎯 Lead Hunter (find new leads)'],['ccMsgBtn','messages.html','💬 3GS Messages'],['ccStudioBtn','content-studio.html','🎨 3GS Content Studio'],['ccCheckoutBtn','checkout.html','💳 3GS Checkout'],['ccReachBtn','reach.html','📨 3GS Reach'],['ccHeatBtn','heat.html','🔥 Airport Heat'],['ccElevenBtn','eleven.html','🎙 ElevenLabs Studio'],['ccCardsBtn','cards.html','🎴 Card Scans & Leads'],['ccGraceBtn','grace.html','💬 Grace · AI Receptionist'],['ccCompBtn','companion.html','Companion Studio'],['ccViralBtn','viral.html','🚀 Viral Studio'],['ccShopifyBtn','shopify.html','🛒 Shopify'],['ccSocialBtn','social.html','Social Hub'],['ccTodayBtn','today.html','📞 Today\'s Calls'],['ccCallCalBtn','callcal.html','🗓 Call Calendar'],['ccDailyBtn','daily-avatar.html','🌅 Daily Avatar'],['ccFactoryBtn','factory.html','🏭 Site Factory'],['ccTeamBtn','team.html','👥 Team'],['ccConnBtn','connections.html','🔌 Connections'],['ccLogBtn','activity.html','📜 Activity log'],['ccRegistryBtn','registry.html','🗂 Registry']].forEach(function(x){ var e = document.getElementById(x[0]); if (!e) { var n = document.getElementById('tabs'); if (!n) return; e = document.createElement('a'); e.id = x[0]; e.href = x[1]; e.textContent = x[2]; n.appendChild(e); } else if (x[0] === 'ccFactoryBtn' && e.textContent !== x[2]) e.textContent = x[2]; }); }
  /* Airport Heat spotlight (11/23/2026): featured banner at the top of the Dashboard. */
  function heat(){
    if (!document.getElementById('ccHeatCss')) { var hs = document.createElement('style'); hs.id = 'ccHeatCss'; hs.textContent =
      '#ccHeatHero{position:relative;overflow:hidden;isolation:isolate;display:grid;grid-template-columns:1.4fr 1fr;gap:18px;align-items:center;margin:0 0 18px;padding:26px 28px;border-radius:20px;border:1px solid rgba(226,178,90,.65);background:#04070e;color:#E9EEF7;box-shadow:0 24px 60px -28px rgba(0,0,0,.8)}' +
      '#ccHeatHero .hb{position:absolute;inset:-4%;z-index:-2;background:url("bg/heat-hero.webp") center/cover;animation:ccHeatK 24s ease-in-out infinite alternate}' +
      '#ccHeatHero::before{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(90deg,rgba(4,7,14,.94) 0%,rgba(4,7,14,.7) 48%,rgba(4,7,14,.25) 100%)}' +
      '@keyframes ccHeatK{from{transform:scale(1.03)}to{transform:scale(1.14) translate3d(-2%,-1%,0)}}' +
      '#ccHeatHero .ey{font:800 12px/1 system-ui,sans-serif;letter-spacing:.22em;text-transform:uppercase;color:#F6D58E;margin:0 0 10px}' +
      '#ccHeatHero h3{margin:0 0 8px;font:800 clamp(24px,3vw,36px)/1.08 system-ui,sans-serif;letter-spacing:-.01em;color:#fff}#ccHeatHero h3 span{color:#E2B25A;font-style:italic}' +
      '#ccHeatHero p{margin:0 0 16px;color:#C9D3E4;font-size:16px}' +
      '#ccHeatHero .bt{display:flex;gap:10px;flex-wrap:wrap}#ccHeatHero .bt a{display:inline-flex;align-items:center;min-height:48px;padding:12px 20px;border-radius:999px;font:800 16px system-ui,sans-serif;text-decoration:none;border:2px solid #E2B25A}' +
      '#ccHeatHero .bt a.g{background:#E2B25A;color:#14110D}#ccHeatHero .bt a.o{color:#F6D58E;background:rgba(4,7,14,.4)}' +
      '#ccHeatHero .pl{display:grid;gap:8px}#ccHeatHero .pl div{display:flex;justify-content:space-between;gap:10px;padding:10px 14px;border-radius:12px;background:rgba(10,20,40,.66);border:1px solid rgba(156,199,255,.18);font-weight:700}' +
      '#ccHeatHero .pl div.h{border-color:#E2B25A}#ccHeatHero .pl b{color:#F6D58E}' +
      '@media(max-width:800px){#ccHeatHero{grid-template-columns:1fr;padding:22px 18px}}@media(prefers-reduced-motion:reduce){#ccHeatHero .hb{animation:none}}';
      document.head.appendChild(hs); }
    if (document.getElementById('ccHeatHero')) return;
    var h2 = [].filter.call(document.querySelectorAll('h2'), function(x){ return /^Dashboard\s*·/.test((x.textContent || '').trim()); })[0];
    if (!h2 || !h2.parentNode) return;
    var d = document.createElement('section'); d.id = 'ccHeatHero'; d.setAttribute('aria-label', 'Airport Heat'); d.setAttribute('data-ccbg-keep', '1');
    d.innerHTML = '<div class="hb" aria-hidden="true"></div><div><p class="ey">🔥 Featured · Airport Heat</p><h3>Know when the airport is <span>hot</span> before everyone else.</h3>' +
      '<p>The driver app for airport rides. Live radar and heat meter, so drivers go where the money is.</p>' +
      '<div class="bt"><a class="g" href="heat.html">Open the app</a><a class="o" href="https://3gswebsolutions.com/airport-heat/" target="_blank" rel="noopener">Landing page ↗</a></div></div>' +
      '<div class="pl"><div><span>Free</span><b>$0</b></div><div class="h"><span>Pro · most drivers</span><b>$10.99/mo</b></div><div><span>Crew</span><b>$21.99/mo</b></div></div>';
    h2.parentNode.insertBefore(d, h2);
  }
  /* AI Creative Studio spotlight (12/07/2026): featured first on the Dashboard. Brand gold buttons; crest is the real 3G mark. */
  function creative(){
    if (!document.getElementById('ccCsCss')) { var cs = document.createElement('style'); cs.id = 'ccCsCss'; cs.textContent =
      '#ccCsHero{position:relative;overflow:hidden;display:grid;grid-template-columns:1.4fr 1fr;gap:18px;align-items:center;margin:0 0 18px;padding:26px 28px;border-radius:20px;border:1px solid rgba(201,162,78,.7);background:radial-gradient(120% 140% at 100% 0%,#3A2A12 0%,#1B1714 45%,#0F0D0B 100%);color:#F3ECDF;box-shadow:0 24px 60px -28px rgba(0,0,0,.7)}' +
      '#ccCsHero .ey{font:800 12px/1 system-ui,sans-serif;letter-spacing:.22em;text-transform:uppercase;color:#E3C57F;margin:0 0 10px}' +
      '#ccCsHero h3{margin:0 0 8px;font:800 clamp(24px,3vw,36px)/1.08 system-ui,sans-serif;color:#fff}#ccCsHero h3 span{color:#C9A24E;font-style:italic}' +
      '#ccCsHero p{margin:0 0 16px;color:#D9CFBF;font-size:16px}' +
      '#ccCsHero .bt{display:flex;gap:10px;flex-wrap:wrap}#ccCsHero .bt a{display:inline-flex;align-items:center;min-height:48px;padding:12px 20px;border-radius:999px;font:800 16px system-ui,sans-serif;text-decoration:none;border:2px solid #C9A24E}' +
      'html body #ccCsHero .bt a.g{background:#C9A24E!important;color:#1B1714!important;border-color:#C9A24E!important}html body #ccCsHero .bt a.o{color:#E3C57F!important;background:rgba(0,0,0,.3)!important;border-color:#C9A24E!important}' +
      '#ccCsHero ul{list-style:none;margin:0;padding:0;display:grid;gap:8px}#ccCsHero li{display:flex;gap:10px;align-items:center;padding:10px 14px;border-radius:12px;background:rgba(0,0,0,.35);border:1px solid rgba(201,162,78,.28);font-weight:700}' +
      '#ccCsHero li b{color:#E3C57F;min-width:1.4em}#ccCsHero .cr{position:absolute;right:-30px;bottom:-30px;width:180px;opacity:.10;pointer-events:none}' +
      '@media(max-width:800px){#ccCsHero{grid-template-columns:1fr;padding:22px 18px}}';
      document.head.appendChild(cs); }
    if (document.getElementById('ccCsHero')) return;
    var h2 = [].filter.call(document.querySelectorAll('h2'), function(x){ return /^Dashboard\s*·/.test((x.textContent || '').trim()); })[0];
    if (!h2 || !h2.parentNode) return;
    var d = document.createElement('section'); d.id = 'ccCsHero'; d.setAttribute('aria-label', 'AI Creative Studio'); d.setAttribute('data-ccbg-keep', '1');
    d.innerHTML = '<img class="cr" src="brand/3gs-mark.webp" alt="" aria-hidden="true"><div><p class="ey">🎬 New · AI Creative Studio</p><h3>One studio. <span>Every business.</span> Built by faith.</h3>' +
      '<p>A private workspace for each of your 7 businesses: brand kit, real product photos, scripts and team roles in one place.</p>' +
      '<div class="bt"><a class="g" href="studio/">Open the Studio</a><a class="o" href="#" onclick="var b=document.querySelector(\'#ttGroups button[data-g=make]\');if(b)b.click();return false">All Make tools</a></div></div>' +
      '<ul><li><b>1</b>Open the workspace for the business</li><li><b>2</b>Fill in its brand kit</li><li><b>3</b>Upload logos + real product photos</li></ul>';
    var hh = document.getElementById('ccHeatHero');
    if (hh && hh.parentNode === h2.parentNode) h2.parentNode.insertBefore(d, hh); else h2.parentNode.insertBefore(d, h2);
    // a desk theme script repaints every link button inline; keep these brand gold (only buy buttons are green)
    [].forEach.call(d.querySelectorAll('.bt a'), function(a){
      var gold = a.className === 'g' ? ['#C9A24E', '#1B1714'] : ['rgba(0,0,0,.3)', '#E3C57F'];
      function fix(){ if (a.__last !== undefined && a.getAttribute('style') === a.__last) return;
        a.style.setProperty('background', gold[0], 'important'); a.style.setProperty('background-color', gold[0], 'important'); a.style.setProperty('color', gold[1], 'important'); a.style.setProperty('border', '2px solid #C9A24E', 'important'); a.__last = a.getAttribute('style'); }
      fix(); try { new MutationObserver(fix).observe(a, {attributes: true, attributeFilter: ['style']}); } catch (e) {}
    });
  }
  function icons(){ Object.keys(ICONS).forEach(function(t){ var el = t.indexOf('a:') === 0 ? document.getElementById(t.slice(2)) : nav.querySelector('button[data-t="' + t + '"]'); iconize(el, ICONS[t]); }); }
  ensure(); creative(); icons(); setInterval(function(){ ensure(); creative(); icons(); links(); }, 1500);
  var bar = document.createElement('div'); bar.id = 'ttGroups'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Command Center menus');
  bar.innerHTML = groups.map(function(g){ return '<button type="button" data-g="' + g[0] + '" aria-pressed="false">' + g[1] + '<span class="gn" hidden></span></button>'; }).join('');
  nav.parentNode.insertBefore(bar, nav);
  function activeTab(){ var b = nav.querySelector('button[data-t][aria-pressed="true"]'); return b ? b.dataset.t : ''; }
  var cur = '';
  try { cur = localStorage.getItem('ttNavGroup') || ''; } catch(e){}
  if (!cur || !groups.some(function(g){ return g[0] === cur; })) cur = known[activeTab()] || 'today';
  function links(){
    Object.keys(known).forEach(function(t){ if (t.indexOf('a:') !== 0) return; var a = document.getElementById(t.slice(2)); if (a) a.classList.toggle('tt-ghide', known[t] !== cur); });
  }
  function show(g){
    cur = g; window.ccCurGroup = g; try { localStorage.setItem('ttNavGroup', g); } catch(e){}
    bar.querySelectorAll('button[data-g]').forEach(function(b){ b.setAttribute('aria-pressed', b.dataset.g === g ? 'true' : 'false'); });
    nav.querySelectorAll('button[data-t]').forEach(function(b){ b.classList.toggle('tt-ghide', known[b.dataset.t] !== g); });
    links();
  }
  function badges(){
    groups.forEach(function(g){
      var n = 0; g[2].forEach(function(t){ var s = nav.querySelector('button[data-t="' + t + '"] .n'); if (s && !s.hidden) n += parseInt(s.textContent, 10) || 0; });
      var el = bar.querySelector('button[data-g="' + g[0] + '"] .gn'); if (el) { el.hidden = !n; el.textContent = n; }
    });
  }
  bar.addEventListener('click', function(ev){
    var b = ev.target.closest('button[data-g]'); if (!b) return;
    show(b.dataset.g);
    // open the menu's first real tab (in menu order, not page order)
    if (known[activeTab()] !== b.dataset.g) {
      var g = groups.filter(function(x){ return x[0] === b.dataset.g; })[0], first = null;
      if (g) g[2].some(function(t){ if (t.indexOf('a:') === 0) return false; var el = nav.querySelector('button[data-t="' + t + '"]'); if (el && !el.hidden) { first = el; return true; } return false; });
      if (first) first.click();
    }
  });
  // keep the right menu open if a tab is opened some other way (links, walkthrough)
  new MutationObserver(function(){ var g = known[activeTab()]; if (g && g !== cur) show(g); else links(); badges(); }).observe(nav, {subtree: true, attributes: true, attributeFilter: ['aria-pressed', 'hidden'], childList: true, characterData: true});
  show(cur); badges(); setTimeout(links, 3000);
  // Team roles (11/21/2026): staff see only their menus; only the owner sees Team and Connections. The server enforces the same rules.
  var ROLE_MENUS = {staff: ['today', 'sell', 'make', 'grow']};
  function applyRole(me){
    window.ccRole = me.role; if (me.role === 'owner') return;
    var css = document.createElement('style'); css.id = 'ccRoleCss';
    var hide = ['#ccTeamBtn', '#ccConnBtn', '#ccLogBtn'];
    if (ROLE_MENUS[me.role]) groups.forEach(function(g){ if (ROLE_MENUS[me.role].indexOf(g[0]) < 0) hide.push('#ttGroups button[data-g="' + g[0] + '"]'); });
    css.textContent = hide.join(',') + '{display:none!important}'; document.head.appendChild(css);
    var nm = document.querySelector('#ccSideMe b'); if (nm && me.name) nm.textContent = me.name;
  }
  (function who(n){
    var app = document.getElementById('app'), k = ''; try { k = sessionStorage.getItem('ttDesk') || ''; } catch (e) {}
    if (!k || (app && app.hidden)) { if (n < 120) setTimeout(function(){ who(n + 1); }, 1000); return; }
    fetch('../api/team.php?a=me', {headers: {'X-TT-Key': k}, cache: 'no-store'}).then(function(r){ return r.json(); }).then(function(d){ if (d && d.role) { applyRole(d); setTimeout(function(){ applyRole(d); }, 2500); } }).catch(function(){});
  })(0);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
/* 12/07/2026 audit: on phones the open menu drawer was see-through and the search bar sat on top of it. While the drawer is open,
   it is solid and above everything; the search bar steps back. Undo: delete this block. */
(function(){ var st = document.createElement('style'); st.id = 'ccDrawerFix';
  st.textContent = 'html.ccSideDrawer #ccSearch{z-index:1!important}html.ccSideDrawer #ccSide{background:#111A2B!important;z-index:2147483000!important;opacity:1!important;backdrop-filter:none!important}html.ccSideDrawer #ccSideVeil{z-index:2147482999!important}';
  (document.head || document.documentElement).appendChild(st);
  // theme-pack.js paints #ccSide with a see-through color set directly on the element, which beats any stylesheet; put it back while open.
  function solid(){ var sd = document.getElementById('ccSide'); if (sd && document.documentElement.classList.contains('ccSideDrawer') && sd.style.getPropertyValue('background-color') !== '#111a2b' && sd.style.getPropertyValue('background-color') !== 'rgb(17, 26, 43)') sd.style.setProperty('background-color', '#111A2B', 'important'); }
  new MutationObserver(solid).observe(document.documentElement, {attributes: true, attributeFilter: ['class'], subtree: true}); })();
(function(){ if (/companion\.html/.test(location.pathname)) return; var s = document.createElement('script'); s.src = '/desk/companion-dock.js?v=23'; document.head.appendChild(s); })();

(function(){ if (/companion\.html/.test(location.pathname)) return; var s = document.createElement('script'); s.src = '/desk/voice-clone.js?v=3'; document.head.appendChild(s); })();

;(function(){ if (document.getElementById('ccSideJs')) return; var s=document.createElement('script'); s.id='ccSideJs'; s.src='sidebar-v2.js?v=5'; document.head.appendChild(s); })();


/* Name swap (11/21/2026): when cc-config.js has a different owner, the original owner's name is replaced on screen. */
;(function(){
  var C = window.CC_CONFIG, o = C && C.owner; if (!o || !o.name || o.name === 'Dr. Robert Graham') return;
  var pairs = [['Dr. Robert Graham', o.name], ['Robert Graham', o.name], ['Dr. Graham', o.short || o.name], ['Robert', o.first || o.name]];
  var re = new RegExp(pairs.map(function(p){ return p[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|'), 'g');
  var map = {}; pairs.forEach(function(p){ map[p[0]] = p[1]; });
  function swapNode(n){ if (n.nodeType === 3) { if (re.test(n.nodeValue)) { re.lastIndex = 0; n.nodeValue = n.nodeValue.replace(re, function(m){ return map[m]; }); } re.lastIndex = 0; return; }
    if (n.nodeType !== 1 || /^(SCRIPT|STYLE|TEXTAREA|INPUT)$/.test(n.tagName)) return;
    ['title','placeholder','aria-label','alt'].forEach(function(a){ var v = n.getAttribute && n.getAttribute(a); if (v && re.test(v)) { re.lastIndex = 0; n.setAttribute(a, v.replace(re, function(m){ return map[m]; })); } re.lastIndex = 0; });
    for (var c = n.firstChild; c; c = c.nextSibling) swapNode(c); }
  function run(){ swapNode(document.body); if (re.test(document.title)) { re.lastIndex = 0; document.title = document.title.replace(re, function(m){ return map[m]; }); } re.lastIndex = 0; }
  function go(){ run(); new MutationObserver(function(ms){ ms.forEach(function(m){ if (m.type === 'characterData') swapNode(m.target); else m.addedNodes.forEach(swapNode); }); }).observe(document.body, {childList: true, subtree: true, characterData: true}); }
  if (document.body) go(); else document.addEventListener('DOMContentLoaded', go);
})();

/* 11/24/2026: Motion Card lead alert. Every minute, asks the server for new card leads; plays the cha-ching and shows a banner.
   Signed-in only, never in demo. Leads also land in the CRM (source "Motion Card"). */
(function(){
  var K = ''; try { K = sessionStorage.getItem('ttDesk') || ''; } catch (e) {}
  if (!K || K === 'demo-mode-sample-data' || !document.getElementById('tabs')) return;
  var LK = 'ccCardLeadT';
  function since(){ var s = 0; try { s = +localStorage.getItem(LK) || 0; } catch (e) {} return s || Math.floor(Date.now() / 1000) - 600; }
  function ding(){ try { if (window.TTSOUND && TTSOUND.play) { TTSOUND.play(); return; } } catch (e) {} try { new Audio('sounds/shopify-chaching.mp3').play().catch(function(){}); } catch (e) {} }
  function esc(t){ return String(t == null ? '' : t).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function show(l){
    if (!document.getElementById('ccLeadCss')) { var st = document.createElement('style'); st.id = 'ccLeadCss';
      st.textContent = '#ccLeadBox{position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:2147483600;display:grid;gap:8px;width:min(460px,calc(100vw - 24px))}' +
        '.ccLead{display:flex;gap:12px;align-items:center;padding:14px 16px;border-radius:16px;background:#0D1F2D;color:#F5EBDA;border:2px solid #D4AF37;box-shadow:0 18px 40px rgba(0,0,0,.45);font:600 15px/1.35 system-ui,sans-serif}' +
        '.ccLead b{color:#F3D27A;font-size:16px}.ccLead a{color:#F3D27A;font-weight:800}.ccLead .x{margin-left:auto;background:none;border:0;color:#F5EBDA;font-size:22px;cursor:pointer;min-width:40px;min-height:40px}';
      document.head.appendChild(st); }
    var box = document.getElementById('ccLeadBox'); if (!box) { box = document.createElement('div'); box.id = 'ccLeadBox'; box.setAttribute('role', 'status'); box.setAttribute('aria-live', 'polite'); document.body.appendChild(box); }
    var tel = String(l.phone || '').replace(/[^0-9+]/g, ''), d = document.createElement('div'); d.className = 'ccLead';
    d.innerHTML = '<span style="font-size:26px">🎴</span><div><b>New card lead: ' + esc(l.name) + '</b><br>' + esc(l.need || '') + ' · ' + esc(l.card) + '<br><a href="tel:' + esc(tel) + '">Call ' + esc(l.phone) + '</a> · <a href="cards.html">Open</a></div><button class="x" type="button" aria-label="Close">×</button>';
    d.querySelector('.x').onclick = function(){ d.remove(); }; box.appendChild(d); setTimeout(function(){ if (d.parentNode) d.remove(); }, 60000);
  }
  function showSale(s){
    show({name: '', phone: '', need: '', card: ''});   // builds the box and CSS, then we replace its content
    var box = document.getElementById('ccLeadBox'), d = box.lastChild;
    d.innerHTML = '<span style="font-size:26px">💰</span><div><b>New sale: $' + Number(s.total).toFixed(2) + ' · ' + esc(s.store) + '</b><br>' + esc(s.name) + ' · ' + esc(s.items) + '<br>Pay by ' + esc(s.method === 'cashapp' ? 'Cash App' : s.method) + ' · <a href="' + esc(s.url) + '" target="_blank" rel="noopener">Open order</a></div><button class="x" type="button" aria-label="Close">×</button>';
    d.querySelector('.x').onclick = function(){ d.remove(); };
  }
  function poll(){
    fetch('../api/cardevents.php?a=new&since=' + since(), {headers: {'X-TT-Key': K}, cache: 'no-store'}).then(function(r){ return r.json(); }).then(function(j){
      if (!j || !j.ok) return; try { localStorage.setItem(LK, String(j.now)); } catch (e) {}
      var rang = false;
      if (j.leads && j.leads.length) { ding(); rang = true; j.leads.slice(0, 3).forEach(show); }
      if (j.sales && j.sales.length) { if (!rang) ding(); j.sales.slice(0, 3).forEach(showSale); }
    }).catch(function(){});
  }
  setTimeout(poll, 8000); setInterval(poll, 60000);
})();
