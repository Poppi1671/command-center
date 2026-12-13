/* Command Center Calendar: every business date in one month view, a private feed for Google Calendar / phone,
   and the owner's Google Calendar shown alongside. Data from api/calendar.php (desk password). */
(function(){
var K = function(){ try { return sessionStorage.getItem('ttDesk') || ''; } catch(e){ return ''; } };
var TYPES = {lead:{c:'#A8812F', l:'Group lead follow-up'}, outreach:{c:'#2B6CB0', l:'Outreach follow-up'}, order:{c:'#A33B6E', l:'Order ship-by'}, deadline:{c:'#3F8A4A', l:'Business deadline'}, task:{c:'#6E44A8', l:'CRM task'}, peak:{c:'#D9480F', l:'Peak holiday (trending)'}, seasonal:{c:'#0A7EA4', l:'Seasonal holiday'}, evergreen:{c:'#5F7A1E', l:'Evergreen season'}};
var S = {ev:[], feed:'', today:'', y:0, m:0, sel:'', loaded:false, gcal:''};
try { S.gcal = localStorage.getItem('ttGcal') || ''; } catch(e){}
function e(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function $(id){ return document.getElementById(id); }
function ymd(d){ return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function nice(s){ var d = new Date(s + 'T12:00:00'); return d.toLocaleDateString('en-US', {weekday:'short', month:'short', day:'numeric'}); }
function load(){
  fetch('../api/calendar.php', {headers:{'X-TT-Key': K()}, cache:'no-store'}).then(function(r){ return r.json(); }).then(function(d){
    if (d.error){ var b = $('calBody'); if (b) b.innerHTML = '<div class="empty">' + e(d.error) + '</div>'; return; }
    S.ev = d.events || []; S.feed = d.feed || ''; S.today = d.today || ymd(new Date()); S.loaded = true;
    if (!S.y){ var t = new Date(S.today + 'T12:00:00'); S.y = t.getFullYear(); S.m = t.getMonth(); S.sel = S.today; }
    draw();
  }).catch(function(){ var b = $('calBody'); if (b) b.innerHTML = '<div class="empty">Could not reach the server.</div>'; });
}
function byDay(){ var o = {}; S.ev.forEach(function(x){ (o[x.date] = o[x.date] || []).push(x); }); return o; }
function draw(){
  var box = $('calBody'); if (!S.loaded) return; if (!box){ S.wait = (S.wait || 0) + 1; if (S.wait < 40) setTimeout(draw, 150); return; } S.wait = 0;
  var map = byDay(), first = new Date(S.y, S.m, 1), start = new Date(first); start.setDate(1 - first.getDay());
  var cells = '', i;
  for (i = 0; i < 42; i++){
    var d = new Date(start); d.setDate(start.getDate() + i); var k = ymd(d), list = map[k] || [], out = d.getMonth() !== S.m;
    var dots = list.slice(0, 3).map(function(x){ return '<span class="cal-chip" style="--c:' + TYPES[x.type].c + '"><i></i>' + e(x.title.length > 22 ? x.title.slice(0, 21) + '…' : x.title) + '</span>'; }).join('') + (list.length > 3 ? '<span class="cal-more">+' + (list.length - 3) + ' more</span>' : '');
    var overdue = k < S.today && list.some(function(x){ return /^(lead|outreach|order|task)$/.test(x.type); });
    cells += '<button class="cal-cell' + (out ? ' out' : '') + (k === S.today ? ' today' : '') + (k === S.sel ? ' sel' : '') + (overdue ? ' late' : '') + '" onclick="TTCAL.pick(\'' + k + '\')" aria-label="' + e(nice(k)) + ', ' + list.length + ' items"><span class="cal-n">' + d.getDate() + '</span>' + dots + '</button>';
  }
  var dayList = (map[S.sel] || []);
  var soon = S.ev.filter(function(x){ return x.date >= S.today; }).slice(0, 12);
  var late = S.ev.filter(function(x){ return x.date < S.today && /^(lead|outreach|order|task)$/.test(x.type); });
  box.innerHTML =
   '<div class="cal-top"><div class="cal-nav"><button class="btn sm ghost" onclick="TTCAL.move(-1)">←</button><h2>' + first.toLocaleDateString('en-US', {month:'long', year:'numeric'}) + '</h2><button class="btn sm ghost" onclick="TTCAL.move(1)">→</button><button class="btn sm" onclick="TTCAL.todayView()">Today</button></div>' +
   '<div class="cal-legend">' + Object.keys(TYPES).map(function(t){ return '<span><i style="background:' + TYPES[t].c + '"></i>' + TYPES[t].l + '</span>'; }).join('') + '</div></div>' +
   (late.length ? '<button class="cal-alert" onclick="TTCAL.pick(\'' + late[0].date + '\')"><b>' + late.length + ' overdue</b> follow-up' + (late.length > 1 ? 's' : '') + ' from before today. Tap to see them.</button>' : '') +
   '<div class="cal-wrap"><div><div class="cal-dow">' + ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(function(x){ return '<span>' + x + '</span>'; }).join('') + '</div><div class="cal-grid">' + cells + '</div></div>' +
   '<aside class="cal-side"><h3>' + e(nice(S.sel)) + '</h3>' + (dayList.length ? dayList.map(item).join('') : '<p class="mute">Nothing scheduled.</p>') +
   '<h3 style="margin-top:18px">Coming up</h3>' + (soon.length ? soon.map(function(x){ return item(x, true); }).join('') : '<p class="mute">Nothing coming up.</p>') + '</aside></div>' +
   '<section class="cal-sync"><h2>Sync with Google Calendar and your phone</h2>' +
   '<div class="cal-steps"><div><b>1. Send these dates to your phone</b><p class="mute">In Google Calendar on a computer: <b>Other calendars → + → From URL</b>, paste this private link, click <b>Add calendar</b>. Follow-ups, ship-by dates and deadlines then appear on your phone and update on their own.</p><div class="cal-feed"><input id="calFeed" readonly value="' + e(S.feed) + '"><button class="btn sm" onclick="TTCAL.copy()">Copy link</button></div><p class="mute" style="font-size:12px">Keep this link private. If it is ever shared by mistake, <button class="hq-link" onclick="TTCAL.rotate()">make a new link</button> and the old one stops working.</p></div>' +
   '<div><b>2. See your Google Calendar here</b><p class="mute">Enter the Gmail address of your Google Calendar. It only shows on this computer while you are signed in to Google.</p><div class="cal-feed"><input id="calG" type="email" placeholder="you@gmail.com" value="' + e(S.gcal) + '"><button class="btn sm" onclick="TTCAL.saveG()">Show</button></div></div></div>' +
   (S.gcal ? '<iframe class="cal-g" title="Google Calendar" src="https://calendar.google.com/calendar/embed?src=' + encodeURIComponent(S.gcal) + '&ctz=America%2FNew_York&mode=WEEK&showTitle=0&showPrint=0"></iframe>' : '') + '</section>';
}
function item(x, withDate){ return '<button class="cal-item" onclick="TTCAL.open(\'' + x.tab + '\')"><i style="background:' + TYPES[x.type].c + '"></i><span>' + (withDate ? '<em>' + e(nice(x.date)) + '</em>' : '') + e(x.title) + '</span><b>→</b></button>'; }
var QUOTES = [["Excellence Is A Habit.", "Dr. Robert D Graham"], ["Discipline Wins.", "Dr. Robert D Graham"], ["Kings Don't Quit.", "Dr. Robert D Graham"], ["Progress Over Perfection.", "Dr. Robert D Graham"], ["Walk Like Royalty.", "Dr. Robert D Graham"], ["Built By Faith.", "Dr. Robert D Graham"], ["Helping People Help Themselves.", "Dr. Robert D Graham"], ["Excellence Proven Since 1/6/1971.", "Dr. Robert D Graham"], ["I can do all things through Christ which strengtheneth me.", "Philippians 4:13"], ["Commit thy works unto the LORD, and thy thoughts shall be established.", "Proverbs 16:3"], ["Where there is no vision, the people perish.", "Proverbs 29:18"], ["Write the vision, and make it plain.", "Habakkuk 2:2"], ["Faith without works is dead.", "James 2:26"], ["Whatsoever ye do, do it heartily, as to the Lord.", "Colossians 3:23"], ["Be strong and of a good courage.", "Joshua 1:9"], ["The hand of the diligent shall bear rule.", "Proverbs 12:24"], ["Let us not be weary in well doing: for in due season we shall reap, if we faint not.", "Galatians 6:9"], ["A good name is rather to be chosen than great riches.", "Proverbs 22:1"], ["Give, and it shall be given unto you.", "Luke 6:38"], ["Seest thou a man diligent in his business? he shall stand before kings.", "Proverbs 22:29"], ["Well done is better than well said.", "Benjamin Franklin"], ["Energy and persistence conquer all things.", "Benjamin Franklin"], ["Lost time is never found again.", "Benjamin Franklin"], ["If there is no struggle, there is no progress.", "Frederick Douglass"], ["The time is always right to do what is right.", "Martin Luther King Jr."], ["Do the best you can until you know better. Then when you know better, do better.", "Maya Angelou"], ["Every great dream begins with a dreamer.", "Harriet Tubman"], ["Opportunity is missed by most people because it is dressed in overalls and looks like work.", "Thomas Edison"], ["Success is to be measured not so much by the position that one has reached in life as by the obstacles which he has overcome.", "Booker T. Washington"], ["Plans are only good intentions unless they immediately degenerate into hard work.", "Peter Drucker"], ["Follow up today. The fortune is in the follow-up.", "3G's Apparel Group"]];
function quote(){ var d = new Date(), n = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 86400000); var q = QUOTES[n % QUOTES.length]; return '<figure class="cal-quote"><small>Quote of the day</small><blockquote>\u201C' + e(q[0]) + '\u201D</blockquote><figcaption>' + e(q[1]) + '</figcaption></figure>'; }
var CSS = '<style>' +
'.cal-quote{max-width:1180px;margin:0 auto 14px;background:radial-gradient(120% 160% at 0% 0%,#5B2A85 0%,#2A1140 60%,#170822 100%);color:#fff;border-radius:18px;padding:18px 24px;border:1px solid rgba(201,162,78,.45)}.cal-quote small{font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#C9A24E;font-weight:800}.cal-quote blockquote{margin:6px 0;font:600 1.3rem/1.35 Georgia,serif}.cal-quote figcaption{color:#d9c8ea;font-size:13px}.cal-quote figcaption::before{content:"\\2014  "}' +
'#calBody{max-width:1180px;margin:0 auto}.cal-top{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:10px}.cal-nav{display:flex;align-items:center;gap:8px}.cal-nav h2{margin:0 6px;min-width:190px;text-align:center}' +
'.cal-legend{display:flex;flex-wrap:wrap;gap:12px;font-size:12.5px;color:#4a4038}.cal-legend i,.cal-item i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:6px;vertical-align:-1px}' +
'.cal-alert{display:block;width:100%;text-align:left;background:#FDECEA;border:1px solid #E7B4B0;color:#7A1A20;border-radius:12px;padding:10px 14px;margin-bottom:12px;cursor:pointer}' +
'.cal-wrap{display:grid;grid-template-columns:1fr 300px;gap:14px}@media(max-width:900px){.cal-wrap{grid-template-columns:1fr}}' +
'.cal-dow,.cal-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:4px}.cal-dow span{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:#8a7f72;padding:4px 6px}' +
'.cal-cell{min-height:96px;text-align:left;background:#fff;border:1px solid #eadfcc;border-radius:10px;padding:6px;display:flex;flex-direction:column;gap:3px;cursor:pointer;overflow:hidden}.cal-cell:hover{border-color:#C9A24E}.cal-cell.out{opacity:.45}.cal-cell.today{box-shadow:inset 0 0 0 2px #A8812F}.cal-cell.sel{background:#FBF6EE;border-color:#A8812F}.cal-cell.late .cal-n{color:#A81E25}' +
'.cal-n{font-weight:800;font-size:13px}.cal-chip{display:flex;align-items:center;gap:4px;font-size:11px;line-height:1.25;color:#2a231d;white-space:nowrap;overflow:hidden}.cal-chip i{flex:none;width:7px;height:7px;border-radius:2px;background:var(--c)}.cal-more{font-size:11px;color:#8a7f72}' +
'.cal-side{background:#fff;border:1px solid #eadfcc;border-radius:14px;padding:14px;max-height:640px;overflow:auto}.cal-side h3{margin:0 0 8px;font-size:15px}' +
'.cal-item{width:100%;display:flex;align-items:flex-start;gap:6px;text-align:left;background:#FBF6EE;border:1px solid #efe4d0;border-radius:10px;padding:8px 10px;margin-bottom:6px;cursor:pointer;font-size:13px}.cal-item i{margin-top:4px;flex:none}.cal-item em{display:block;font-style:normal;font-size:11px;color:#8a7f72}.cal-item b{margin-left:auto;color:#A8812F}' +
'.cal-sync{margin-top:18px;background:#fff;border:1px solid #eadfcc;border-radius:16px;padding:16px 18px}.cal-sync h2{margin:0 0 10px;font-size:1.05rem}.cal-steps{display:grid;grid-template-columns:1fr 1fr;gap:18px}@media(max-width:800px){.cal-steps{grid-template-columns:1fr}}' +
'.cal-feed{display:flex;gap:8px}.cal-feed input{flex:1;min-width:0;font-size:12.5px}.cal-g{width:100%;height:620px;border:0;border-radius:12px;margin-top:14px;background:#fff}' +
'</style>';
setInterval(function(){ var b = document.getElementById('calBody'); if (b && S.loaded && b.firstElementChild && b.firstElementChild.className === 'empty' && /Loading/.test(b.textContent)) draw(); }, 400);
window.TTCAL = {
  html: function(){ setTimeout(load, 0); return CSS + quote() + '<h2 style="max-width:1180px;margin:0 auto 6px">Calendar</h2><p class="mute" style="max-width:1180px;margin:0 auto 12px">Every follow-up, ship-by date, deadline and holiday in one place. Orange = peak selling holidays, blue = seasonal, olive = season-long evergreen campaigns.</p><div id="calBody"><div class="empty">Loading your calendar…</div></div>'; },
  pick: function(k){ S.sel = k; var d = new Date(k + 'T12:00:00'); S.y = d.getFullYear(); S.m = d.getMonth(); draw(); },
  move: function(n){ S.m += n; if (S.m < 0){ S.m = 11; S.y--; } if (S.m > 11){ S.m = 0; S.y++; } draw(); },
  todayView: function(){ TTCAL.pick(S.today); },
  open: function(t){ var b = document.querySelector('#tabs button[data-t="' + t + '"]'); if (b) b.click(); },
  copy: function(){ var i = $('calFeed'); i.select(); try { navigator.clipboard.writeText(i.value); } catch(e){ document.execCommand('copy'); } var b = event && event.target; if (b){ b.textContent = 'Copied ✓'; setTimeout(function(){ b.textContent = 'Copy link'; }, 1600); } },
  rotate: function(){ if (!confirm('Make a new private link? The old link will stop working and you will need to add the new one to Google Calendar.')) return; fetch('../api/calendar.php?rotate=1', {headers:{'X-TT-Key': K()}, cache:'no-store'}).then(function(r){ return r.json(); }).then(function(d){ S.feed = d.feed || S.feed; draw(); }); },
  saveG: function(){ var v = ($('calG').value || '').trim(); S.gcal = v; try { localStorage.setItem('ttGcal', v); } catch(e){} draw(); }
};
})();

/* ===== 3G Command add-ons loader (Oct 9). Adds the Q4 Goal, Invoices and Group Orders tabs,
   the Launch Kit / Post & Flyer Studio in Marketing, the order-sound picker and the phone app,
   without changing index.html. Remove this block to turn all of them off. ===== */
(function(){
  if (window.__g3boot) return; window.__g3boot = 1;
  var V = '20261009';
  function head(tag, attrs){ var e = document.createElement(tag); for (var k in attrs) e.setAttribute(k, attrs[k]); document.head.appendChild(e); }
  head('link', {rel:'manifest', href:'/desk/manifest.webmanifest'});
  head('meta', {name:'theme-color', content:'#0D0B08'});
  head('meta', {name:'apple-mobile-web-app-capable', content:'yes'});
  head('meta', {name:'apple-mobile-web-app-status-bar-style', content:'black-translucent'});
  head('meta', {name:'apple-mobile-web-app-title', content:'3G Command'});
  head('link', {rel:'apple-touch-icon', href:'/desk/app/apple-touch-icon.png'});
  ['scoreboard.js', 'invoices.js', 'groups.js', 'studio.js', 'marketing_kit.js', 'social_accounts.js', 'sounds.js', 'app.js'].forEach(function(f){
    var s = document.createElement('script'); s.src = '/desk/' + f + '?v=' + (f === 'sounds.js' ? '20261129' : V); /* 11/29/2026: sounds.js voice fix */ s.async = false; document.body.appendChild(s); });
  var EXT = {q4:['Q4 Goal', 'TTQ4'], inv:['Invoices', 'TTINV'], grp:['Group Orders', 'TTGRP']};
  function addTabs(){
    var nav = document.getElementById('tabs'); if (!nav){ return setTimeout(addTabs, 300); }
    var after = nav.querySelector('button[data-t="dash"]');
    ['grp', 'inv', 'q4'].forEach(function(k){ if (nav.querySelector('button[data-t="' + k + '"]')) return;
      var b = document.createElement('button'); b.dataset.t = k; b.setAttribute('aria-pressed', 'false'); b.textContent = EXT[k][0];
      if (after && after.nextSibling) nav.insertBefore(b, after.nextSibling); else nav.appendChild(b); });
    nav.addEventListener('click', function(e){
      var b = e.target.closest('button[data-t]'); if (!b || !EXT[b.dataset.t]) return;
      e.stopPropagation(); e.preventDefault();
      var k = b.dataset.t, park = nav.querySelector('button[data-t="costs"]');
      if (park) park.click();   /* park the old app on a quiet tab so its 60-second refresh never overwrites this view */
      [].forEach.call(nav.children, function(x){ x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      var m = document.getElementById('main'), g = window[EXT[k][1]];
      m.innerHTML = g ? g.html() : '<div class="empty">Loading…</div>';
      if (!g){ var n = 0, t = setInterval(function(){ var gg = window[EXT[k][1]]; if (gg || ++n > 40){ clearInterval(t); if (gg) m.innerHTML = gg.html(); } }, 250); }
      window.scrollTo(0, 0);
    }, true);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addTabs); else addTabs();
})();

/* Art Studio lives inside the Print files tab: one switch bar, two tools (Print File Maker + Art Studio). */
(function(){
  function nav(){ return document.getElementById('tabs') || document.querySelector('nav'); }
  function btn(t){ var n = nav(); return n ? n.querySelector('button[data-t="' + t + '"]') : null; }
  function on(t){ var b = btn(t); return !!b && b.getAttribute('aria-pressed') === 'true'; }
  function css(){ if (document.getElementById('ttArtSwCss')) return; var s = document.createElement('style'); s.id = 'ttArtSwCss';
    s.textContent = '#tabs button[data-t="art"],nav button[data-t="art"]{display:none!important}' +
      '.tt-artsw{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 12px}' +
      '.tt-artsw button{font:inherit;font-weight:800;padding:.6rem 1.1rem;border-radius:999px;border:2px solid #1B1714;background:#FFFDF8;color:#1B1714;cursor:pointer}' +
      '.tt-artsw button[aria-pressed="true"]{background:#1B1714;color:#E0BE6A}' +
      '.tt-artsw span{color:#6B6156;font-size:.9rem}';
    document.head.appendChild(s); }
  function bar(art){
    var d = document.createElement('div'); d.className = 'tt-artsw'; d.setAttribute('role', 'group'); d.setAttribute('aria-label', 'Print tools');
    d.innerHTML = '<button type="button" data-sw="pf" aria-pressed="' + !art + '">Print File Maker</button>' +
      '<button type="button" data-sw="art" aria-pressed="' + art + '">Art Studio</button>' +
      '<span>' + (art ? 'Clean up any image: background removal, crop, color, outline, 300 DPI export.' : 'Store designs, laid out and sized for the press.') + '</span>';
    d.addEventListener('click', function(e){ var b = e.target.closest('button[data-sw]'); if (!b) return; var t = btn(b.getAttribute('data-sw')); if (t) t.click(); });
    return d;
  }
  function sync(){
    if (window.TT_SEP_TABS) return; // Art Studio and Print Files are separate tabs now
    var m = document.getElementById('main'); if (!m) return;
    var art = on('art'), pf = on('pf'); if (!art && !pf) return;
    var first = m.firstElementChild, want = art ? 'art' : 'pf';
    if (first && first.classList.contains('tt-artsw') && first.getAttribute('data-for') === want) return;
    if (first && first.classList.contains('tt-artsw')) first.remove();
    var b = bar(art); b.setAttribute('data-for', want); m.insertBefore(b, m.firstChild);
    var p = btn('pf'); if (art && p) p.setAttribute('aria-pressed', 'true');
  }
  function start(){
    var m = document.getElementById('main'); if (!m || !nav()) return setTimeout(start, 300);
    css(); new MutationObserver(sync).observe(m, {childList:true}); sync();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();

/* Fine-tune pass: grouped navigation + phone menu, Marketing shortcut, safer auto-refresh, phone header and overflow fixes. */
(function(){
  var GROUPS = [
    ['Today', ['start', 'dash', 'q4']],
    ['Sell', ['orders', 'inv', 'grp', 'inbox', 'reviews']],
    ['Make & ship', ['prod', 'pf', 'stock', 'ship']],
    ['Grow', ['mkt', 'crm', 'cal', 'outreach', 'leads', 'subs', 'stats']],
    ['Money & setup', ['home', 'costs', 'auto', 'tools', 'play', 'lib', 'sites', 'build']]
  ];
  /* the 60-second refresh skips a tab while you are typing in it, and never reloads these tabs under you */
  window.ttBusy = function(){
    var a = document.activeElement, m = document.getElementById('main');
    if (a && m && m.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return true;
    if (document.querySelector('.tt-menu.open')) return true;
    var on = document.querySelector('#tabs button[aria-pressed="true"]'), t = on ? on.getAttribute('data-t') : '';
    return /^(crm|cal|outreach|sites|start|mkt|q4|inv|grp)$/.test(t);
  };
  function css(){
    if (document.getElementById('ttFineCss')) return; var s = document.createElement('style'); s.id = 'ttFineCss';
    s.textContent =
      'html,body{overflow-x:clip}' +
      '#tabs .tt-glab{flex:0 0 auto;align-self:center;font:800 10px system-ui;letter-spacing:.12em;text-transform:uppercase;color:#8A6A1F;padding:0 2px 0 8px;border-left:1px solid #D9CBB0;margin-left:4px}' +
      '#tabs .tt-glab:first-of-type{border-left:0;margin-left:0}' +
      '#tabs button.tt-menubtn{background:#1B1714;color:#E0BE6A;border-color:#1B1714;font-weight:800}' +
      '.tt-menu{position:fixed;inset:0;z-index:50;background:rgba(15,12,10,.55);display:none}' +
      '.tt-menu.open{display:block}' +
      '.tt-menu .tt-sheet{position:absolute;left:0;right:0;top:0;max-height:100%;overflow:auto;background:#FBF6EE;border-bottom:3px solid #C9A24E;padding:14px 16px 20px;box-shadow:0 12px 30px rgba(0,0,0,.3)}' +
      '.tt-menu .tt-mh{display:flex;justify-content:space-between;align-items:center;margin-bottom:6px}' +
      '.tt-menu .tt-mh b{font:800 16px system-ui;letter-spacing:.04em}' +
      '.tt-menu .tt-mh button{font:700 14px system-ui;border:1px solid #1B1714;background:#fff;border-radius:999px;padding:6px 14px;cursor:pointer}' +
      '.tt-menu h4{margin:12px 0 6px;font:800 11px system-ui;letter-spacing:.14em;text-transform:uppercase;color:#8A6A1F}' +
      '.tt-menu .tt-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:8px}' +
      '.tt-menu .tt-grid button{text-align:left;font:700 14px system-ui;padding:11px 12px;border-radius:12px;border:1px solid #E3D8C3;background:#fff;color:#1B1714;cursor:pointer;position:relative}' +
      '.tt-menu .tt-grid button.on{background:#C9A24E;border-color:#1B1714}' +
      '.tt-menu .tt-grid i{font-style:normal;position:absolute;right:8px;top:8px;background:#A33B3B;color:#fff;border-radius:999px;font-size:11px;padding:0 6px}' +
      '.sb-table{display:block;max-width:100%;overflow-x:auto}' +
      '#main .btn.sm{white-space:nowrap}' +
      '#main{padding-bottom:96px}' +
      '#main iframe{max-width:calc(100vw - 32px)}' +
      '@media (max-width:600px){header{gap:6px!important;padding:8px 10px!important}header .brand{display:flex;align-items:center;gap:8px;min-width:0}header .brand>span{min-width:0;overflow:hidden}' +
      'header b{display:block;font-size:.78rem!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}header small{display:none!important}header select{max-width:104px!important;padding:5px 8px!important}' +
      '#tabs .tt-glab{display:none}}';
    document.head.appendChild(s);
  }
  function label(t){ var b = document.querySelector('#tabs button[data-t="' + t + '"]'); return b ? b : null; }
  function addMarketing(nav){
    if (nav.querySelector('button[data-t="mkt"]')) return;
    var b = document.createElement('button'); b.dataset.t = 'mkt'; b.setAttribute('aria-pressed', 'false'); b.textContent = 'Marketing';
    nav.appendChild(b);
    nav.addEventListener('click', function(e){
      var x = e.target.closest('button[data-t="mkt"]'); if (!x) return;
      e.stopPropagation(); e.preventDefault();
      var crm = nav.querySelector('button[data-t="crm"]'); if (crm) crm.click();
      var n = 0, t = setInterval(function(){ if (window.TTCRM && TTCRM.go){ clearInterval(t); TTCRM.go('marketing');
          [].forEach.call(nav.querySelectorAll('button[data-t]'), function(y){ y.setAttribute('aria-pressed', y === x ? 'true' : 'false'); }); }
        else if (++n > 40) clearInterval(t); }, 100);
    }, true);
  }
  function arrange(){
    var nav = document.getElementById('tabs'); if (!nav || !nav.querySelector('button[data-t="q4"]')) return setTimeout(arrange, 300);
    if (nav.__tt) return; nav.__tt = 1;
    addMarketing(nav);
    var menuBtn = document.createElement('button'); menuBtn.className = 'tt-menubtn'; menuBtn.type = 'button'; menuBtn.textContent = '☰ Menu'; menuBtn.setAttribute('aria-haspopup', 'dialog');
    var frag = document.createDocumentFragment(), used = {};
    frag.appendChild(menuBtn);
    GROUPS.forEach(function(g){
      var l = document.createElement('span'); l.className = 'tt-glab'; l.textContent = g[0]; frag.appendChild(l);
      g[1].forEach(function(t){ var b = label(t); if (b){ frag.appendChild(b); used[t] = 1; } });
    });
    [].forEach.call(nav.querySelectorAll('button[data-t]'), function(b){ if (!used[b.dataset.t]) frag.appendChild(b); });
    nav.innerHTML = ''; nav.appendChild(frag);
    var menu = document.createElement('div'); menu.className = 'tt-menu'; menu.setAttribute('role', 'dialog'); menu.setAttribute('aria-label', 'All Command Center tabs');
    document.body.appendChild(menu);
    function open(){
      var h = '<div class="tt-sheet"><div class="tt-mh"><b>3G’s Command Center</b><button type="button" data-close>Close</button></div>';
      GROUPS.forEach(function(g){
        var items = g[1].map(function(t){ var b = label(t); if (!b || getComputedStyle(b).display === 'none') return '';
          var badge = b.querySelector('[id^="n-"]'), n = badge && !badge.hidden ? badge.textContent : '';
          var name = b.cloneNode(true); [].forEach.call(name.querySelectorAll('[id^="n-"]'), function(z){ z.remove(); });
          return '<button type="button" data-go="' + t + '" class="' + (b.getAttribute('aria-pressed') === 'true' ? 'on' : '') + '">' + name.textContent.trim() + (n && n !== '0' ? '<i>' + n + '</i>' : '') + '</button>'; }).join('');
        if (items) h += '<h4>' + g[0] + '</h4><div class="tt-grid">' + items + '</div>';
      });
      menu.innerHTML = h + '</div>'; menu.classList.add('open');
      var f = menu.querySelector('.tt-grid button.on') || menu.querySelector('[data-close]'); if (f) f.focus();
    }
    function close(){ menu.classList.remove('open'); menuBtn.focus(); }
    menuBtn.addEventListener('click', function(e){ e.stopPropagation(); open(); });
    menu.addEventListener('click', function(e){
      if (e.target === menu || e.target.closest('[data-close]')) return close();
      var g = e.target.closest('[data-go]'); if (!g) return;
      var b = label(g.getAttribute('data-go')); menu.classList.remove('open'); if (b){ b.click(); b.scrollIntoView({inline:'center', block:'nearest'}); }
      window.scrollTo(0, 0);
    });
    document.addEventListener('keydown', function(e){ if (e.key === 'Escape' && menu.classList.contains('open')) close(); });
  }
  function start(){ css(); arrange(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
