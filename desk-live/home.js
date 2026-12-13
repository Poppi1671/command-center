/* 3G Command: cleaner front page (11/30/2026).
   Layout only. Same colors, same background, same sidebar. Nothing is deleted:
   the old Dashboard pieces are kept and moved lower, in this order:
   greeting + Ask box -> Airport Heat -> "Needs you" -> quick tools -> numbers -> stores -> how-to box. */
(function () {
  var GOLD = '#D4AF37', GOLD2 = '#F3D27A', INK = '#F3EEE4', MUTE = '#CFC6B6';
  var GLASS = 'background:rgba(10,15,26,.6);backdrop-filter:blur(12px) saturate(1.15);-webkit-backdrop-filter:blur(12px) saturate(1.15);border:1px solid rgba(255,255,255,.14);border-radius:18px';
  function $(s, r) { return (r || document).querySelector(s); }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function css() {
    if ($('#ccHomeCss')) return;
    var s = document.createElement('style'); s.id = 'ccHomeCss';
    s.textContent =
      '#ccHome{margin:0 0 18px}#ccHome *{box-sizing:border-box}' +
      '#ccHome .hh{text-align:center;padding:14px 0 6px}#ccHome .hh h1{margin:0;font:700 clamp(28px,4vw,40px)/1.15 Georgia,"EB Garamond",serif;color:' + INK + '}#ccHome .hh h1 span{color:' + GOLD2 + '}' +
      '#ccApps{margin:0 0 18px;padding:16px;' + GLASS + ';border:2px solid ' + GOLD + '}#ccApps *{box-sizing:border-box}#ccApps .ah{display:flex;flex-wrap:wrap;gap:12px;justify-content:space-between;align-items:center}' +
      '#ccApps h2{margin:0;font:700 24px/1.2 Georgia,serif;color:' + INK + '}#ccApps p{margin:4px 0 0;color:' + MUTE + ';font-size:15px}#ccApps p b{color:' + GOLD2 + '}' +
      '#ccApps .ao{display:inline-flex;align-items:center;min-height:50px;padding:12px 22px;border-radius:999px;background:' + GOLD + ';color:#13233F;font-weight:800;font-size:16px;text-decoration:none}' +
      '#ccApps form{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}#ccApps input{flex:1;min-width:200px;min-height:48px;padding:10px 14px;border-radius:12px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);color:' + INK + ';font-size:16px}#ccApps form button{min-height:48px;padding:10px 18px;border-radius:999px;border:0;background:' + GOLD + ';color:#13233F;font-weight:800;font-size:15px;cursor:pointer}' +
      '#ccApps .ag{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin-top:12px}#ccApps .ag a{display:flex;align-items:center;min-height:46px;padding:8px 12px;border-radius:12px;border:1px solid rgba(212,175,55,.55);color:' + INK + ';text-decoration:none;font-weight:700;font-size:14px;background:rgba(255,255,255,.05)}#ccApps .ag a:hover{border-color:' + GOLD + '}' +
      '#ccLeads{margin:0 0 18px;padding:16px;' + GLASS + ';border-color:rgba(212,175,55,.6)}#ccLeads *{box-sizing:border-box}#ccLeads .lh{display:flex;flex-wrap:wrap;gap:12px;justify-content:space-between;align-items:center}' +
      '#ccLeads h2{margin:0;font:700 22px/1.2 Georgia,serif;color:' + INK + '}#ccLeads p{margin:4px 0 0;color:' + MUTE + ';font-size:15px;max-width:640px}#ccLeads p b{color:' + GOLD2 + '}' +
      '#ccLeads .lb{display:flex;flex-wrap:wrap;gap:8px}#ccLeads .lb a,#ccLeads .lq button{display:inline-flex;align-items:center;min-height:46px;padding:10px 18px;border-radius:999px;background:' + GOLD + ';color:#13233F;font-weight:800;font-size:15px;text-decoration:none;border:0;cursor:pointer}' +
      '#ccLeads .lq{margin-top:12px}#ccLeads .lq label{display:block;color:' + INK + ';font-weight:700;font-size:14px;margin-bottom:6px}#ccLeads .lq div{display:flex;flex-wrap:wrap;gap:8px}#ccLeads .lq input{flex:1;min-width:200px;min-height:46px;padding:10px 14px;border-radius:12px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);color:' + INK + ';font-size:16px}' +
      '#ccLeads .ls{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:6px;margin-top:12px}#ccLeads .ls i{font:700 12px/1.3 inherit;font-style:normal;color:#fff;border-radius:8px;padding:6px 8px;text-align:center}' +
      '#ccHome .hh p{margin:6px 0 14px;color:' + MUTE + ';font-size:16px}' +
      '#ccHome .ask{max-width:780px;margin:0 auto;' + GLASS + ';border-color:rgba(212,175,55,.55);padding:14px 14px 12px;box-shadow:0 18px 50px -24px rgba(0,0,0,.8)}' +
      '#ccHome .ask textarea{width:100%;min-height:56px;resize:none;border:0;outline:0;background:transparent;color:' + INK + ';font:500 17px/1.45 inherit;font-family:inherit}#ccHome .ask textarea::placeholder{color:#9FA8B8}' +
      '#ccHome .ask{position:relative}#ccHome .ask .r{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding-right:56px;min-height:44px}#ccHome .ask .c{border:1px solid rgba(255,255,255,.18);border-radius:999px;padding:7px 12px;font-weight:700;font-size:13.5px;color:' + INK + ';background:rgba(255,255,255,.04);cursor:pointer}' +
      '#ccHome .ask .go{position:absolute;right:12px;bottom:12px;width:44px;height:44px;border-radius:12px;border:0;background:' + GOLD + ';color:#13233F;font-size:20px;font-weight:900;cursor:pointer}' +
      '#ccHome .sg{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin:14px auto 0;max-width:900px}#ccHome .sg button{' + GLASS + ';border-radius:999px;padding:9px 14px;color:' + INK + ';font:600 14px inherit;font-family:inherit;cursor:pointer}#ccHome .sg button:hover{border-color:' + GOLD + '}' +
      '#ccHome h2.hx{display:flex;justify-content:space-between;align-items:baseline;margin:26px 0 10px;font-size:20px;color:' + INK + '}' +
      '#ccHome .need{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}#ccHome .nd{' + GLASS + ';padding:16px;text-align:left;cursor:pointer;color:' + INK + ';font-family:inherit}#ccHome .nd:hover{border-color:' + GOLD + '}' +
      '#ccHome .nd b{display:block;font:800 30px/1.1 inherit;font-family:inherit;color:' + GOLD2 + '}#ccHome .nd span{display:block;font-weight:700;font-size:15px;margin-top:4px}#ccHome .nd small{color:' + MUTE + ';font-size:13px}' +
      '#ccHome .tools{display:grid;grid-template-columns:repeat(8,1fr);gap:10px}#ccHome .tl{' + GLASS + ';padding:14px 6px;text-align:center;cursor:pointer;color:' + INK + ';font:700 13px/1.25 inherit;font-family:inherit}#ccHome .tl:hover{border-color:' + GOLD + '}#ccHome .tl i{display:block;font-style:normal;font-size:26px;margin-bottom:6px}' +
      '@media(max-width:1100px){#ccHome .tools{grid-template-columns:repeat(4,1fr)}}' +
      '@media(max-width:700px){#ccHome .need{grid-template-columns:1fr 1fr}#ccHome .tools{grid-template-columns:repeat(4,1fr)}#ccHome .tl{font-size:12px;padding:12px 4px}#ccHome .sg button:nth-child(n+5){display:none}#ccHome .ask .c{padding:6px 10px;font-size:13px}}' +
      '.ccHomeMoved{margin-top:22px}body.cc-home #ccHelp{display:none}body.cc-home.cc-help-on #ccHelp{display:block}';
    document.head.appendChild(s);
  }
  function side(re) { var all = document.querySelectorAll('#tabs button, #tabs a, aside a, aside button, nav a, nav button, [id^="cc"][id$="Btn"]'); for (var i = 0; i < all.length; i++) { if (re.test(all[i].textContent)) return all[i]; } return null; }
  function count(re) { var all = document.querySelectorAll('#tabs button, #tabs a, aside a, aside button, nav a, nav button'), best = 0; for (var i = 0; i < all.length; i++) { var t = all[i].textContent; if (re.test(t)) { var m = t.match(/(\d+)\s*$/); if (m && +m[1] > best) best = +m[1]; } } return best; }
  function go(id, re) { var e = id && document.getElementById(id); if (!e && re) e = side(re); if (e) { e.click(); return true; } return false; }
  function ask(text) {
    var opened = go('ccSideChat', /Chat with Dr\. Graham/);
    if (!text) return;
    var tries = 0, iv = setInterval(function () {
      var i = document.getElementById('ccDockI'), g = document.getElementById('ccDockG');
      if (i && g && i.offsetParent !== null) { clearInterval(iv); i.value = text; i.dispatchEvent(new Event('input', { bubbles: true })); g.click(); }
      else if (++tries > 25) clearInterval(iv);
    }, 200);
    return opened;
  }
  function hello() { var h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; }
  function build(main) {
    css(); var isHQ = !!document.getElementById('hq');
    var inbox = count(/Inbox/), today = count(/^\s*🏠\s*Today/), leads = count(/Group leads/), orders = count(/Orders/);
    var TOOLS = [['📞', "Today's Calls", 'ccTodayBtn', /Today's Calls/], ['💬', 'Messages', 'ccMsgBtn'], ['🎯', 'Lead Hunter', 'ccHuntBtn'], ['🏭', 'Site Factory', 'ccFactoryBtn'], ['🔎', 'Lead Finder', '', null, 'leadfinder.html'], ['🔬', 'Site Analyzer', '', null, 'analyzer.html'],
      ['🎴', 'Motion Cards', 'xMotion'], ['💳', 'Checkout', 'ccCheckoutBtn'], ['🤖', 'Grace', 'ccGraceBtn'], ['📣', 'Organic Engine', '', null, 'organic.html']];
    var d = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
    var h = document.createElement('section'); h.id = 'ccHome';
    h.innerHTML =
      (isHQ ? '<div class="hh"><h1>What do you want to <span>get done?</span></h1><p>Ask, tap a tool, or talk.</p>' : '<div class="hh"><h1>' + hello() + ', <span>Dr. Graham</span></h1><p>' + esc(d) + ' · What do you want to get done?</p>') +
      '<form class="ask" id="ccHomeAsk"><textarea id="ccHomeQ" rows="2" placeholder="Ask anything, or tell me what to do… “Who should I call next?”" aria-label="Ask Dr. Graham"></textarea>' +
      '<div class="r"><button type="button" class="c" data-a="talk">🎙 Talk</button><button type="button" class="c" data-a="chat">💬 Open chat</button><button type="button" class="c" data-a="help">❔ How to use</button><button type="submit" class="go" aria-label="Send">↑</button></div></form>' +
      '<div class="sg"><button data-g="ccTodayBtn">📞 Who do I call next?</button><button data-g="ccMsgBtn">💬 Answer my messages</button><button data-u="organic.html">📣 Write today\'s post</button><button data-g="ccHuntBtn">🎯 Find new leads</button><button data-g="ccFactoryBtn">🏭 Build a website preview</button><button data-n="1">💰 Today\'s numbers</button></div></div>' +
      '<h2 class="hx">Needs you today</h2><div class="need">' +
      '<button class="nd" data-s="Inbox"><b>' + inbox + '</b><span>📥 Inbox</span><small>Messages and orders waiting</small></button>' +
      '<button class="nd" data-g="ccMsgBtn"><b>💬</b><span>Website chats</span><small>Grace and store chats</small></button>' +
      '<button class="nd" data-s="Group leads"><b>' + leads + '</b><span>📋 Group leads</span><small>Churches, schools, teams</small></button>' +
      '<button class="nd" data-s="Orders"><b>' + orders + '</b><span>🧾 Orders</span><small>To make and ship</small></button></div>' +
      '<h2 class="hx">Your tools</h2><div class="tools">' + TOOLS.map(function (t) { return '<button class="tl" ' + (t[4] ? 'data-u="' + t[4] + '"' : 'data-g="' + t[2] + '"') + '><i>' + t[0] + '</i>' + esc(t[1]) + '</button>'; }).join('') + '</div>' +
      (isHQ ? '<div id="ccHomeNums"></div>' : '<h2 class="hx" id="ccHomeNums">Today at a glance</h2>');
    main.insertBefore(h, main.firstChild); document.body.classList.add('cc-home');
    h.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.a === 'chat') { ask(''); return; }
      if (b.dataset.a === 'help') { document.body.classList.toggle('cc-help-on'); var hp = document.getElementById('ccHelp'); if (hp && document.body.classList.contains('cc-help-on')) hp.scrollIntoView({ behavior: 'smooth' }); return; }
      if (b.dataset.a === 'talk') { var t = document.getElementById('ccLiveBtn') || side(/📞 Live|Live$/); if (t) t.click(); else ask(''); return; }
      if (b.dataset.g) { e.preventDefault(); if (!go(b.dataset.g)) ask(b.textContent.trim()); return; }
      if (b.dataset.u) { location.href = b.dataset.u; return; }
      if (b.dataset.s) { go('', new RegExp(b.dataset.s)); return; }
      if (b.dataset.n) { var n = document.getElementById('ccHomeNums'); if (n) n.scrollIntoView({ behavior: 'smooth' }); }
    });
    document.getElementById('ccHomeAsk').addEventListener('submit', function (e) { e.preventDefault(); var q = document.getElementById('ccHomeQ').value.trim(); ask(q); document.getElementById('ccHomeQ').value = ''; });
    document.getElementById('ccHomeQ').addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); document.getElementById('ccHomeAsk').requestSubmit(); } });
    // keep everything, just reorder: numbers right under the new top; the rest lower down
    var kids = [].slice.call(main.children);
    var dashH = kids.filter(function (k) { return k.tagName === 'H2' && /Dashboard/.test(k.textContent); })[0];
    if (dashH) dashH.style.display = 'none';
    kids.forEach(function (k) { if (k.classList && k.classList.contains('card') && /Sales, last 30 days/.test(k.textContent) && /best day \$0\b/.test(k.textContent)) k.style.display = 'none'; });
    var heat = document.getElementById('ccHeatHero'), help = document.getElementById('ccHelp');
    if (heat) { main.insertBefore(heat, h); heat.classList.add('ccHomeMoved'); } /* 12/1/2026: Robert wants Airport Heat up front, at the very top */
    if (help) { main.appendChild(help); help.classList.add('ccHomeMoved'); }
    /* 12/3/2026: Robert wants Lead Finder + Site Analyzer up front, right under Airport Heat */
    if (!document.getElementById('ccLeads')) {
      var L = document.createElement('section'); L.id = 'ccLeads'; L.setAttribute('aria-labelledby', 'ccLeadsH');
      L.innerHTML = '<div class="lh"><div><h2 id="ccLeadsH">🔎 Find website leads</h2><p>Lead Finder finds local businesses. The Site Analyzer gives every website a <b>Lead Heat score from 1 to 10</b>. Call the 7s to 10s.</p></div>' +
        '<div class="lb"><a href="leadfinder.html">🔎 Open Lead Finder</a><a href="analyzer.html">🔬 Open Site Analyzer</a></div></div>' +
        '<form class="lq" id="ccLeadsF"><label for="ccLeadsU">Check one website now</label><div><input id="ccLeadsU" inputmode="url" autocomplete="off" placeholder="their website, like smithplumbing.com"><button type="submit">Check the heat</button></div></form>' +
        '<div class="ls" aria-hidden="true"><i style="background:#1E5A8A">1–4 Cold · skip</i><i style="background:#A16207">5–6 Lukewarm · maybe</i><i style="background:#C2410C">7–8 Warm · go</i><i style="background:#B91C1C">9–10 Hot · call first</i></div>';
      main.insertBefore(L, h);
      L.querySelector('#ccLeadsF').addEventListener('submit', function (e) { e.preventDefault(); var u = L.querySelector('#ccLeadsU').value.trim(); location.href = 'analyzer.html' + (u ? '?url=' + encodeURIComponent(u) : ''); });
    }
    /* 12/6/2026: Robert wants the App Center up front, at the very top of the home page */
    if (!document.getElementById('ccApps')) {
      var A = document.createElement('section'); A.id = 'ccApps'; A.setAttribute('aria-labelledby', 'ccAppsH');
      var GR = [['studio','🧱 Web Studio'],['apps','📱 CC apps'],['cards','🎴 Motion Cards'],['stores','🛍 Stores'],['gpts','🚗 GPTS rides'],['3gs',"💻 3G's Web"],['give','🙏 Fundraising'],['ai','🧠 AI helpers']];
      A.innerHTML = '<div class="ah"><div><h2 id="ccAppsH">📲 App Center</h2><p><b>Every app, tool, store and card in one place.</b> Search it or tap a group.</p></div><a class="ao" href="apps.html">Open the App Center</a></div>' +
        '<form id="ccAppsF" role="search"><label for="ccAppsQ" class="sr-only" style="position:absolute;left:-9999px">Search your apps</label><input id="ccAppsQ" type="search" autocomplete="off" placeholder="Find an app: cards, checkout, GPTS…"><button type="submit">Find it</button></form>' +
        '<div class="ag">' + GR.map(function (g) { return '<a href="apps.html?g=' + g[0] + '">' + g[1] + '</a>'; }).join('') + '</div>';
      main.insertBefore(A, main.firstElementChild);
      A.querySelector('#ccAppsF').addEventListener('submit', function (e) { e.preventDefault(); var q = A.querySelector('#ccAppsQ').value.trim(); location.href = 'apps.html' + (q ? '?q=' + encodeURIComponent(q) : ''); });
    }
  }
  function check() {
    var main = document.getElementById('main'); if (!main) return;
    var isDash = !!document.getElementById('hq') && document.getElementById('hq').parentNode === main || [].some.call(main.children, function (k) { return k.tagName === 'H2' && /Dashboard · all stores/.test(k.textContent); });
    if (isDash && !document.getElementById('ccHome')) build(main); if (!isDash) document.body.classList.remove('cc-home', 'cc-help-on');
  }
  function counts() { var h = document.getElementById('ccHome'); if (!h) return; [['Inbox', /Inbox/], ['Group leads', /Group leads/], ['Orders', /Orders/]].forEach(function (x) { var b = h.querySelector('.nd[data-s="' + x[0] + '"] b'); if (b) b.textContent = count(x[1]); }); }
  setInterval(counts, 3000);
  function boot() {
    var main = document.getElementById('main'); if (!main) return setTimeout(boot, 300);
    new MutationObserver(function () { check(); }).observe(main, { childList: true });
    check();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
