/* Back / Dashboard bar + "How to use this" cards (11/22/2026: back buttons added).
   The bar sits at the top of every tool: ← Back returns to the last screen, 🏠 Dashboard goes home.
   Each screen is also a browser history step, so the phone back gesture and the browser Back button
   move between screens instead of leaving the Command Center. Each screen has its own address (#t=orders).
   Original header: "How to use this" cards (11/21/2026). One short card at the top of every Command Center tool:
   3 steps + what "done" looks like. Hide folds it to a small button; the choice is remembered per tool.
   Edit the words in HELP below. A tool with no entry simply shows no card. */
(function(){
  if (window.top !== window) return;   // tools opened inside a frame use the card on the main page
  var START = (/#t=([a-z0-9_]+)/i.exec(location.hash) || [])[1] || '';   // screen named in the address when the page opened
  var HELP = {
    start:   ['Start here', ['Press Read aloud, or use the arrow keys to move through the 16 slides.', 'Each slide shows one part of the Command Center and where it lives.', 'Come back any time a new person joins your team.'], 'You know where orders, printing, money and calls live.'],
    dash:    ['Dashboard', ['Read the top line: how many things need you today.', 'Tap a gold button (Orders, Make print file, Send outreach) to jump straight in.', 'Check the Q4 bar to see if you are on pace.'], 'Every item that needs you today is handled.'],
    cal:     ['Calendar', ['Find today. Orange days are peak selling holidays.', 'Tap a day to see follow-ups, ship-by dates and deadlines.', 'Add a date so nothing slips.'], 'Today has no overdue follow-ups.'],
    inbox:   ['Inbox', ['Live chats are on top, contact-form messages below.', 'Type a reply and press Send reply. It shows in their chat and emails them.', 'Press Done (or Mark handled) when finished.'], 'No message says "new".'],
    q4:      ['Q4 Goal', ['Read the big number: true profit so far against the goal.', 'Check "profit needed per day" to stay on pace.', 'If you are behind, push group orders. They close the gap fastest.'], 'The pace line says on track.'],
    cmdview: ['Command View', ['Pick a time frame along the top (1 min to Daily).', 'Open Settings to choose what the board watches.', 'Press Refresh any time.'], 'The board shows the numbers you chose.'],
    orders:  ['Orders', ['Start on "To do". Newest paid orders are on top.', 'Check the items and ship-to address, then press OK to print.', 'Move each order along: OK to print, then Mark printed, then Mark shipped.'], '"To do" is empty, or every order is moving.'],
    prod:    ['Print queue', ['Everything to press today, grouped by design, color and size.', 'Press Print file on a row to make its film, or Today\'s film for the whole list.', 'Use "Blanks to pull" at the bottom to grab shirts from the shelf.'], 'Every piece is pressed and its order marked printed.'],
    pf:      ['Print Files', ['Pick Print File Maker to make a new word or verse file.', 'Or open Word & quote files to find one you already have.', 'Saved files go to Library › Print files.'], 'The print file is saved and ready to press.'],
    gang:    ['Gang sheet', ['Add the designs you need on one sheet of film.', 'Set the sheet size and spacing.', 'Download the sheet and send it to print.'], 'One sheet holds today\'s designs with no wasted film.'],
    stock:   ['Blank stock', ['Type how many of each blank you have on the shelf.', 'Set "Alert when at or under" for each product.', 'Press Save counts. Shipped orders take blanks off by themselves.'], '"Short for open orders" shows 0.'],
    ship:    ['Ship', ['Buy the label on Pirate Ship (or USPS).', 'Paste the tracking number into the order.', 'Press Mark shipped. The customer gets one tracking email.'], 'Every printed order has tracking and says Shipped.'],
    inv:     ['Invoices', ['Press + New invoice.', 'Add the customer, the items and the price.', 'Send the link. It is paid by card.'], 'Every quoted job has an invoice sent.'],
    grp:     ['Group Orders', ['Press + New group order for a church, team or school.', 'Text the link to the organizer.', 'Members add their name and size. You get one order with every size counted.'], 'The group is closed and the order is in the print queue.'],
    reviews: ['Reviews', ['New reviews say "pending".', 'Read each one, then press Approve to show it on the store.', 'Delete anything that is not a real customer review.'], 'No review says "pending".'],
    subs:    ['Subscribers', ['"Saved designs" shows shoppers who were close to buying. Follow up with them first.', 'Below is everyone on your email list.', 'Press Download CSV to send a campaign.'], 'Every saved design got a follow-up.'],
    sites:   ['All sites', ['Every site on your hosting plan, live or not.', 'Press Check sites to test that each one answers.', 'Tap a site to open it.'], 'Every site says it answers.'],
    build:   ['Store Builder', ['Pick a store type and fill in the name and products.', 'Check the preview.', 'Publish when it looks right (send screenshots for approval first).'], 'The new store is live and takes payment.'],
    lab:     ['The Product Lab', ['Press New product idea.', 'Answer the three gates: can you print it, does it hold 35% margin, is it a real design.', 'Only ideas that pass all three get press time.'], 'Each idea is marked pass or dead.'],
    research:['Product Research', ['Type a product or word you want to check.', 'Read what is trending and how it sells.', 'Send a winner to the Product Lab to test the margin.'], 'You have one tested idea worth making.'],
    studio:  ['Crown Studio', ['Pick Design studio to make a shirt design.', 'Art Vault keeps your saved art. Gang sheet lays out film.', 'Saved designs go to Print Files and the Library.'], 'The design is saved and print-ready.'],
    art:     ['Art Studio', ['Upload the customer\'s image.', 'Pick the product and the DPI (300 is the print standard).', 'Download the clear PNG sized to the print area.'], 'You have a 300 DPI clear PNG ready to press.'],
    video:   ['Video Studio', ['Pick a template or start blank.', 'Add your real product photos, words and voice.', 'Export the video and post it from Social.'], 'The video is exported and ready to post.'],
    narr:    ['The Narrator', ['Paste a script.', 'Pick a voice and press Make the audio.', 'Send the one link. It plays the voice with the slides.'], 'The link plays your narration.'],
    lib:     ['Library', ['Open a business folder, or a type folder like Print files.', 'Upload files, then press Tags to label them (brand, product, season).', 'Search finds any file by name or tag. Move puts a file in the right folder.'], 'Every file sits in its business folder with tags.'],
    vault:   ['Art Vault', ['Your saved art, all in one place.', 'Tap a design to open it in the studio.', 'Use it again on a new product or gang sheet.'], 'You found the art without searching your computer.'],
    posts:   ['Posts', ['Pick a brand and the offer.', 'Press Copy or Share. Use real photos only.', 'Paste it on the page. Nothing posts by itself.'], 'Today\'s post is up and your streak grows.'],
    mkt:     ['Marketing', ['Open the Q4 Launch Kit for the season\'s plan.', 'Use the Post & Flyer Studio to make posts and flyers from your real photos.', 'Tick each step as you finish it. Progress is saved.'], 'This week\'s marketing steps are ticked off.'],
    amb:     ['Ambassadors', ['Press Copy sign-up link and send it to people who love your brand.', 'They share their own link. You pay only when someone buys.', 'Check clicks and orders here.'], 'Each ambassador has a link and their sales are tracked.'],
    wall:    ['The Wall', ['Write something for your members.', 'Pin it to the top if it matters.', 'Press Post it. It goes up as you, straight away.'], 'Members are talking this week.'],
    crm:     ['CRM', ['Press + New contact to add a lead, partner or customer.', 'Move each one along the Pipeline: New, Contacted, Quote, Won.', 'Check Tasks every morning. "Needs you now" lists what is due.'], 'Every lead has a next step and a date.'],
    clients: ['Clients', ['Every website client and their Client Pack.', 'Open a client to see their site, logins and next steps.', 'Use the Site Factory at the top to build their preview.'], 'Every client has a site and a next step.'],
    orl:     ['The Outreach Machine', ['Tap the business name at the top. Everything re-aims to it.', 'Call the list top to bottom. The script is already filled in.', 'After each call, tap what happened. The next date sets itself.'], 'Ten calls made today, each with a result.'],
    oe:      ['Outreach Engine', ['Pick who you are writing to and the angle.', 'Press Generate for subject lines and the letter.', 'Copy, send, and save the letter for next time.'], 'The letter is sent and saved.'],
    outreach:['Outreach (GGFG + GPTS)', ['Pick the pipeline: GGFG fundraising or GPTS property referrals.', 'Fill in the organization once. It is used everywhere below.', 'Generate the email, send it, and log it in the tracker.'], 'Every contact is in the tracker with a stage.'],
    fund:    ['Fundraisers', ['Press new page for a church, school or team.', 'Send the link. Everyone picks a size and pays by card. The goal bar fills up.', 'Close the page when the campaign ends. Orders then go to the print queue.'], 'The page is closed and printed in one batch.'],
    leads:   ['Group leads', ['Press + Add a lead for each church, school or team.', 'Make 5 calls a day. Every lead gets a next date.', 'Follow up in 3 days. Mark Interested, Quoted or Won.'], '"Follow up today" shows 0.'],
    ac:      ['Blueprint Academy', ['Open a course to edit lessons or add a new one.', 'Check the price and the sales page.', 'Publish it and share the link.'], 'The course is live and selling.'],
    pub:     ['Crown Publish', ['Pick the book or product.', 'Fill in the details and upload the file.', 'Publish it to your store.'], 'The product is live with its download.'],
    home:    ['Money Hub', ['Read Today, This week, This month and Q4. Each shows sales and true profit.', 'Check "Needs you now" for anything urgent.', 'See where the money went in the table below.'], 'You know today\'s profit and nothing is urgent.'],
    costs:   ['Costs & settings', ['Type the all-in cost for each item (blank, ink, pressing, packaging).', 'Set the Q4 goal, tax and fee rates.', 'Press Save. Old orders keep the costs from when they were placed.'], 'Every item has a cost, so profit is true.'],
    stats:   ['Analytics', ['Pick 7, 30 or 90 days.', 'Read visitors, conversion and average order.', 'Check the funnel to see where shoppers stop.'], 'You know the one step where shoppers drop off.'],
    data:    ['Data Center', ['Pick the time range and the store.', 'Read the totals and charts.', 'Press CSV to download the numbers.'], 'You have the report you needed.'],
    whats:   ['What\'s on', ['Every service the system uses, ON or OFF.', 'Anything OFF says what it powers and how to fix it.', 'Press Check again after a fix. Change keys on the Connections page.'], 'Everything says ON.'],
    setup:   ['Setup', ['Describe the business once: what you sell, prices, margins.', 'The tools read from here (Research, Product Lab).', 'Change it, and the whole Command Center follows.'], 'The business details are correct.'],
    auto:    ['Automations', ['See what runs by itself (nightly backup and more).', 'Turn each one ON or OFF.', 'They run every hour on the server.'], 'The ones you need say ON.'],
    tools:   ['Tools', ['Every site you run the business from, one tap away.', 'Links open in a new tab.', 'Use these instead of searching for logins.'], 'You reached the right site in one tap.'],
    play:    ['Playbook', ['Work the launch checklist top to bottom.', 'Follow the daily routine.', 'Tick each box. Checkmarks save on every device.'], 'Today\'s routine is ticked off.'],
    tidy:    ['Housekeeping', ['See what is in use and what is clutter.', 'Tick only the clutter you want gone. Protected files are never offered.', 'Nothing is removed until you confirm.'], 'The place is clean.']
  };
  var LS = { get: function(k){ try { return localStorage.getItem(k); } catch (e) { return null; } }, set: function(k, v){ try { localStorage.setItem(k, v); } catch (e) {} } };
  function esc(s){ return String(s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  var css = document.createElement('style'); css.id = 'ccHelpCss';
  css.textContent = '#ccHelp{background:#111A2B;color:#E9EEF5;border:1px solid #C9A24E;border-radius:16px;padding:16px 18px;margin:0 0 16px;font:16px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif}' +
    '#ccHelp .hT{display:flex;align-items:center;gap:10px;margin:0 0 8px}#ccHelp .hT b{font-size:18px;color:#F3D27A}#ccHelp .hT button[data-h=read]{margin-left:auto}#ccHelp .hT{flex-wrap:wrap}#ccHelp button[data-h=narr][aria-pressed=true]{background:#C9A24E!important;color:#14110D!important}' +
    '#ccHelp ol{margin:0 0 8px;padding-left:24px}#ccHelp li{margin:4px 0}#ccHelp .hD{color:#BFE6D2;font-weight:700}' +
    '#ccHelp button{font:700 15px system-ui,sans-serif;border:1px solid #C9A24E;background:transparent;color:#F3D27A;border-radius:999px;padding:8px 14px;cursor:pointer;min-height:40px}' +
    '#ccHelp.fold{display:inline-block;padding:0;border:0;background:transparent;margin:0 0 12px}#ccHelp.fold button{background:#111A2B}' +
    '#ccNavBar{display:flex;gap:10px;flex-wrap:wrap;margin:0 0 14px}' +
    '#ccNavBar button{font:800 17px system-ui,sans-serif;border:2px solid #C9A24E;background:#111A2B;color:#F3D27A;border-radius:999px;padding:10px 18px;cursor:pointer;min-height:48px}' +
    '#ccNavBar button:hover,#ccNavBar button:focus-visible{background:#C9A24E;color:#14110D;outline:none}' +
    '@media print{#ccHelp,#ccNavBar{display:none!important}}';
  document.head.appendChild(css);
  function activeTab(){ var b = document.querySelector('#tabs button[data-t][aria-pressed="true"]'); return b ? b.dataset.t : ''; }
  function tabName(t){ var b = document.querySelector('#tabs button[data-t="' + t + '"]'); if (!b) return t; var n = ''; [].forEach.call(b.childNodes, function(x){ if (x.nodeType === 3) n += x.textContent; }); return n.replace(/[\u2190-\u2BFF\u2600-\u27BF\uD83C-\uDBFF\uDC00-\uDFFF\uFE0F\u2B50\u2605]/g, '').trim() || t; }
  var NAV = [], IDX = -1, fromPop = false, lastTab = '';
  function track(){
    var t = activeTab(); if (!t || t === lastTab) return;
    if (START && t !== START && IDX < 0) return;   // wait for the saved screen to open first
    if (START && t === START) START = '';
    lastTab = t;
    if (fromPop) { fromPop = false; return; }
    NAV = NAV.slice(0, IDX + 1); NAV.push(t); IDX = NAV.length - 1;
    try { (IDX === 0 ? history.replaceState : history.pushState).call(history, {ccTab: t, ccIdx: IDX}, '', '#t=' + t); } catch (e) {}
  }
  window.addEventListener('popstate', function(e){
    var st = e.state || {}, t = st.ccTab;
    if (!t) return;
    IDX = typeof st.ccIdx === 'number' ? st.ccIdx : Math.max(0, IDX - 1);
    var b = document.querySelector('#tabs button[data-t="' + t + '"]'); if (!b || t === activeTab()) { place(); return; }
    fromPop = true; b.click(); setTimeout(function(){ window.scrollTo(0, 0); }, 30);
  });
  function navBar(){
    var t = activeTab(), prev = IDX > 0 ? NAV[IDX - 1] : '', bar = document.createElement('div'); bar.id = 'ccNavBar'; bar.setAttribute('role', 'navigation'); bar.setAttribute('aria-label', 'Go back');
    bar.dataset.k = t + '|' + prev;
    bar.innerHTML = (prev ? '<button type="button" data-nav="back">← Back to ' + esc(tabName(prev)) + '</button>' : '') + (t !== 'dash' ? '<button type="button" data-nav="home">🏠 Dashboard</button>' : '');
    return bar.innerHTML ? bar : null;
  }
  var busy = false;
  function place(){
    if (busy) return; var main = document.getElementById('main'), t = activeTab(), h = HELP[t];
    track();
    var old = document.getElementById('ccHelp'), oldBar = document.getElementById('ccNavBar'), nb = navBar();
    if (!main) return;
    var prev = IDX > 0 ? NAV[IDX - 1] : '', barOk = nb ? (oldBar && oldBar.dataset.k === t + '|' + prev && main.firstChild === oldBar) : !oldBar;
    var fold = LS.get('ccHelpFold:' + t) === '1';
    var cardOk = h ? (old && old.dataset.t === t && old.dataset.f === (fold ? '1' : '0') && old.parentNode === main && (nb ? oldBar && oldBar.nextSibling === old : main.firstChild === old)) : !old;
    if (barOk && cardOk) return;
    busy = true;
    if (old) old.remove(); if (oldBar) oldBar.remove();
    if (!h) { if (nb) main.insertBefore(nb, main.firstChild); busy = false; return; }
    var c = document.createElement('section'); c.id = 'ccHelp'; c.dataset.t = t; c.dataset.f = fold ? '1' : '0'; c.setAttribute('aria-label', 'How to use ' + h[0]);
    if (fold) { c.className = 'fold'; c.innerHTML = '<button type="button" data-h="open">❔ How to use ' + esc(h[0]) + '</button>'; }
    else c.innerHTML = '<div class="hT"><b>❔ How to use ' + esc(h[0]) + '</b><button type="button" data-h="read" aria-label="Read these steps out loud">🔊 Read to me</button><button type="button" data-h="narr" aria-pressed="' + (LS.get('ccNarrate') === '1' ? 'true' : 'false') + '" title="Dr. Graham reads every screen you open, in your voice">🎙 Narrate: ' + (LS.get('ccNarrate') === '1' ? 'On' : 'Off') + '</button><button type="button" data-h="hide" aria-label="Hide these steps">Hide</button></div><ol>' + h[1].map(function(s){ return '<li>' + esc(s) + '</li>'; }).join('') + '</ol><div class="hD">✅ Done looks like: ' + esc(h[2]) + '</div>';
    main.insertBefore(c, main.firstChild);
    if (nb) main.insertBefore(nb, main.firstChild);
    busy = false;
    if (!fold && LS.get('ccNarrate') === '1' && LASTSAID !== t) { LASTSAID = t; var rb = c.querySelector('button[data-h="read"]'); setTimeout(function(){ readOut(h, rb, true); }, 350); }
  }
  document.addEventListener('click', function(e){
    var n = e.target.closest('#ccNavBar button[data-nav]');
    if (n) { if (n.dataset.nav === 'back') { try { history.back(); } catch (x) {} } else { var d = document.querySelector('#tabs button[data-t="dash"]'); var tg = document.querySelector('#ttGroups button[data-g="today"]'); if (tg && tg.getAttribute('aria-pressed') !== 'true') tg.click(); if (d) d.click(); window.scrollTo(0, 0); } return; }
    var b = e.target.closest('#ccHelp button[data-h]'); if (!b) return;
    if (b.dataset.h === 'read') { if (stopVoice()) { b.textContent = '🔊 Read to me'; return; } var h = HELP[activeTab()]; if (h) readOut(h, b, false); return; }
    if (b.dataset.h === 'narr') { var on = LS.get('ccNarrate') !== '1'; LS.set('ccNarrate', on ? '1' : '0'); b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.textContent = '🎙 Narrate: ' + (on ? 'On' : 'Off'); if (on) { LASTSAID = activeTab(); var hh = HELP[activeTab()]; if (hh) readOut(hh, b.parentNode.querySelector('button[data-h="read"]'), true); } else stopVoice(); return; }
    var t = activeTab(); LS.set('ccHelpFold:' + t, b.dataset.h === 'hide' ? '1' : '0'); place();
  });
  /* 11/23/2026: Dr. Graham reads in Robert's own voice (ElevenLabs, cached on the server). Falls back to the free browser voice. */
  var AU = null, LASTSAID = '';
  function stopVoice(){ var was = false; if (AU && !AU.paused) { AU.pause(); was = true; } AU = null; var S = window.speechSynthesis; if (S && S.speaking) { S.cancel(); was = true; } return was; }
  function readOut(h, b, intro){
    stopVoice();
    var txt = (intro ? 'You are on ' + h[0] + '. ' : 'How to use ' + h[0] + '. ') + h[1].map(function(x, i){ return 'Step ' + (i + 1) + '. ' + x; }).join(' ') + ' Done looks like: ' + h[2];
    function done(){ if (b) b.textContent = '🔊 Read to me'; }
    function robot(){ var S = window.speechSynthesis; if (!S) return done(); var u = new SpeechSynthesisUtterance(txt); u.rate = 0.92; u.onend = done; S.speak(u); }
    if (b) b.textContent = '⏳ Dr. Graham…';
    var K = ''; try { K = sessionStorage.getItem('ttDesk') || ''; } catch (e) {}
    if (!K) { if (b) b.textContent = '⏹ Stop'; return robot(); }
    fetch('../api/eleven.php?a=narrate', {method: 'POST', headers: {'X-TT-Key': K, 'Content-Type': 'application/json'}, body: JSON.stringify({text: txt})})
      .then(function(r){ var ct = r.headers.get('content-type') || ''; if (!r.ok || ct.indexOf('audio') < 0) throw 0; return r.blob(); })
      .then(function(bl){ AU = new Audio(URL.createObjectURL(bl)); AU._tt = 1; /* 11/29/2026: voice, not an order sound */ AU.onended = done; if (b) b.textContent = '⏹ Stop'; return AU.play(); })
      .catch(function(){ if (b) b.textContent = '⏹ Stop'; robot(); });
  }
  function boot(){
    var main = document.getElementById('main'), nav = document.getElementById('tabs');
    if (!main || !nav) return setTimeout(boot, 300);
    new MutationObserver(function(){ place(); }).observe(main, {childList: true});
    new MutationObserver(function(){ place(); }).observe(nav, {subtree: true, attributes: true, attributeFilter: ['aria-pressed']});
    place();
    var m = START ? [0, START] : null;
    if (m) { var tries = 0, iv = setInterval(function(){ var b = document.querySelector('#tabs button[data-t="' + m[1] + '"]'), app = document.getElementById('app');
      if (b && app && !app.hidden) { clearInterval(iv); if (activeTab() !== m[1]) b.click(); } else if (++tries > 60) clearInterval(iv); }, 250); }
  }
  window.CC_HELP = HELP;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
