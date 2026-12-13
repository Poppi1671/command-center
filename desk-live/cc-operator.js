/* Companion OPERATOR hands (11/22/2026). Lets the Dr. Graham avatar run the Command Center from what you tell it.
   The avatar writes small action tags in its reply; the chat dock passes them here:
     [open: Orders]            open any tool in the menus
     [go: Today's Calls]       open a separate page (Today's Calls, Site Factory, Voices, Team ...)
     [click: OK to print]      press a button on the screen by its words
     [type: Name = Maria]      fill a box by its label
     [back]  [home]            go back one screen / go to the Dashboard
   Anything that sends, pays, publishes, deletes or ships waits for your "yes" first. */
(function(){
  if (window.CCOP) return;
  var PAGES = {"today's calls": 'today.html', 'todays calls': 'today.html', 'call calendar': 'callcal.html', 'site factory': 'factory.html', 'landing pages': 'pages.html',
    'images': 'replicate.html', 'voices': 'voices.html', 'companion studio': 'companion.html', 'daily avatar': 'daily-avatar.html', 'social hub': 'social.html',
    'post bank': 'bank.html', 'vitals': 'vitals.html', 'ai team': 'ai-team.html', 'ride requests': 'rides.html', 'rides': 'rides.html', 'team': 'team.html',
    'connections': 'connections.html', 'activity log': 'activity.html', 'command center': 'index.html', 'dashboard': 'index.html#t=dash'};
  var RISKY = /\b(delete|remove|send|publish|pay|charge|refund|trash|turn off|archive|mark shipped|close (the )?page|go live|unsubscribe|new key|make (staff|manager))\b/i;
  var pending = null;
  function clean(s){ return String(s || '').toLowerCase().replace(/[←-⯿☀-➿️⭐★]|[\uD83C-\uDBFF][\uDC00-\uDFFF]/g, '').replace(/\s*\d+\s*$/, '').replace(/[^a-z0-9'&.$% ]+/g, ' ').replace(/\s+/g, ' ').trim(); }
  function visible(e){ if (!e || !e.getClientRects().length) return false; var c = getComputedStyle(e); return c.visibility !== 'hidden' && c.display !== 'none'; }
  function root(){ return document.getElementById('main') || document.body; }
  function inDock(e){ return !!(e.closest && e.closest('[id^="ccDock"],#ccSide,#ccFly,#ccSet,#ccDemoBar')); }
  function scopes(){ var r = [root()]; [].forEach.call(document.querySelectorAll('[role="dialog"],#ccNavBar,#ccPageNav'), function(d){ if (r.indexOf(d) < 0 && !inDock(d)) r.push(d); }); return r; }
  function buttons(){ var out = []; scopes().forEach(function(sc){ [].forEach.call(sc.querySelectorAll('button,a[href],[role="button"],input[type="submit"],input[type="button"],label.btn'), function(b){ if (!visible(b) || inDock(b)) return; var t = (b.innerText || b.value || b.getAttribute('aria-label') || b.title || '').replace(/\s+/g, ' ').trim(); if (t && t.length < 60) out.push([t, b]); }); }); return out; }
  function labelOf(f){
    var t = ''; if (f.id) { var l = document.querySelector('label[for="' + f.id + '"]'); if (l) t = l.innerText; }
    if (!t && f.closest('label')) t = f.closest('label').innerText;
    if (!t) t = f.getAttribute('aria-label') || f.placeholder || f.name || '';
    if (!t) { var p = f.previousElementSibling; if (p && p.innerText) t = p.innerText; }
    return t.replace(/\s+/g, ' ').trim().slice(0, 60);
  }
  function fields(){ var out = []; scopes().forEach(function(sc){ [].forEach.call(sc.querySelectorAll('input:not([type=hidden]):not([type=file]):not([type=submit]):not([type=button]),textarea,select'), function(f){ if (!visible(f) || inDock(f)) return; var l = labelOf(f); if (l) out.push([l, f]); }); }); return out; }
  function best(list, want){
    var w = clean(want); if (!w) return null;
    var ex = list.filter(function(x){ return clean(x[0]) === w; })[0]; if (ex) return ex[1];
    var st = list.filter(function(x){ return clean(x[0]).indexOf(w) === 0; })[0]; if (st) return st[1];
    var ct = list.filter(function(x){ var c = clean(x[0]); return c.indexOf(w) > -1 || (w.indexOf(c) > -1 && c.length > 3); }); return ct.length ? ct[0][1] : null;
  }
  function openTab(name){
    var w = clean(name), bs = [].slice.call(document.querySelectorAll('#tabs [data-t]'));
    var b = bs.filter(function(x){ return clean(x.textContent) === w; })[0] || bs.filter(function(x){ var c = clean(x.textContent); return c.indexOf(w) > -1 || (w.indexOf(c) > -1 && c.length > 3); })[0];
    if (!b) return false;
    var g = b.dataset.sg; if (g) { var gb = document.querySelector('#ttGroups button[data-g="' + g + '"]'); if (gb && gb.getAttribute('aria-pressed') !== 'true') gb.click(); }
    if (b.tagName === 'A') { location.href = b.href; return true; }
    b.click(); window.scrollTo(0, 0); return true;
  }
  function goPage(name){ var w = clean(name), u = PAGES[w]; if (!u) { for (var k in PAGES) if (k.indexOf(w) > -1 || w.indexOf(k) > -1) { u = PAGES[k]; break; } } if (!u) return false; location.href = u; return true; }
  function setVal(f, v){
    if (f.tagName === 'SELECT') { var o = [].filter.call(f.options, function(x){ return clean(x.text) === clean(v) || clean(x.value) === clean(v); })[0] || [].filter.call(f.options, function(x){ return clean(x.text).indexOf(clean(v)) > -1; })[0]; if (!o) return false; f.value = o.value; }
    else if (f.type === 'checkbox' || f.type === 'radio') { f.checked = /^(yes|on|true|check|1)$/i.test(String(v).trim()); }
    else { var proto = f.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype; var d = Object.getOwnPropertyDescriptor(proto, 'value'); if (d && d.set) d.set.call(f, v); else f.value = v; }
    f.dispatchEvent(new Event('input', {bubbles: true})); f.dispatchEvent(new Event('change', {bubbles: true})); return true;
  }
  function parse(reply){
    var acts = [], re = /\[(open|go|click|type|back|home)(?::\s*([^\]]*))?\]/gi, m;
    while ((m = re.exec(reply))) acts.push({k: m[1].toLowerCase(), v: (m[2] || '').trim()});
    return {acts: acts, text: reply.replace(/\s*\[(open|go|click|type|back|home)(?::\s*[^\]]*)?\]\s*/gi, ' ').replace(/\s+/g, ' ').trim()};
  }
  function step(a){
    if (a.k === 'open') return openTab(a.v) ? 'Opened ' + a.v + '.' : 'Could not find a tool named "' + a.v + '".';
    if (a.k === 'go') return goPage(a.v) ? 'Opening ' + a.v + '.' : 'Could not find a page named "' + a.v + '".';
    if (a.k === 'back') { try { history.back(); } catch (e) {} return 'Went back one screen.'; }
    if (a.k === 'home') { openTab('Dashboard'); return 'Went to the Dashboard.'; }
    if (a.k === 'click') { var b = best(buttons(), a.v); if (!b) return 'Could not find a button that says "' + a.v + '" on this screen.'; b.click(); return 'Pressed "' + a.v + '".'; }
    if (a.k === 'type') { var p = a.v.split('='), lab = (p.shift() || '').trim(), val = p.join('=').trim(); var f = best(fields(), lab); if (!f) return 'Could not find a box called "' + lab + '".'; return setVal(f, val) ? 'Filled "' + lab + '".' : 'Could not fill "' + lab + '".'; }
    return '';
  }
  function risky(a){ return (a.k === 'click' && RISKY.test(a.v)) || (a.k === 'go' && false); }
  function run(acts, cb){
    var done = [], i = 0;
    (function next(){
      if (i >= acts.length) return cb({done: done, waiting: null});
      var a = acts[i];
      if (risky(a)) { pending = acts.slice(i); return cb({done: done, waiting: 'Press or say YES to ' + a.v.toLowerCase() + '. Say NO to stop.'}); }
      done.push(step(a)); i++;
      var leaves = a.k === 'go' || (a.k === 'open' && document.querySelector('#tabs a') && false);
      if (leaves) return cb({done: done, waiting: null, left: true});
      setTimeout(next, a.k === 'open' || a.k === 'back' || a.k === 'home' ? 1400 : 600);
    })();
  }
  function confirmYes(cb){ var p = pending; pending = null; if (!p) return cb(null); var first = p.shift(); var r = [step(first)]; setTimeout(function(){ run(p, function(res){ res.done = r.concat(res.done); cb(res); }); }, 700); }
  function screenExtras(){
    var map = (window.ccGroups || []).map(function(g){ var subs = (window.ccSubs || {})[g[0]] || {}, items = [];
      g[2].forEach(function(t){ if (subs[t]) items.push('[' + subs[t].replace(/^\S+\s/, '') + ']'); var e = t.indexOf('a:') === 0 ? document.getElementById(t.slice(2)) : document.querySelector('#tabs button[data-t="' + t + '"]'); if (e && visible(e) || e && e.closest('#ccSide')) items.push(clean(e.textContent)); });
      return g[1].replace(/^\S+\s/, '') + ': ' + items.join(', '); }).join('\n');
    return {buttons: buttons().map(function(x){ return x[0]; }).filter(function(v, i, a){ return a.indexOf(v) === i; }).slice(0, 80).join(' | '),
            fields: fields().map(function(x){ return x[0]; }).slice(0, 40).join(' | '),
            page: (location.pathname.split('/').pop() || 'index.html'), map: map};
  }
  window.CCOP = {parse: parse, run: run, confirmYes: confirmYes, hasPending: function(){ return !!pending; }, cancel: function(){ pending = null; }, screenExtras: screenExtras, pages: PAGES};
})();
