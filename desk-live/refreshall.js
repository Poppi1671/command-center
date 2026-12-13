/* 3G's Command Center: REFRESH EVERYTHING (TTALL).
   One button in the header that reloads every tab's data without reloading the page.
   It FINDS the modules at runtime rather than holding a list, so a tab added next month
   is picked up with no change here. Backend: none - it just asks each module to refresh. */
(function(){
if (window.TTALL) return;
var BUSY = false;

/* every TT* module that knows how to refresh itself. 'init' and 'load' are left alone on
   purpose: those set a module up rather than re-reading it, and calling them can undo work. */
function finders(){
  var out = [];
  for (var k in window) {
    if (k.indexOf('TT') !== 0) continue;
    var v;
    try { v = window[k]; } catch (e) { continue; }
    if (!v || typeof v !== 'object') continue;
    if (typeof v.refresh === 'function') out.push({name:k, fn:v.refresh, on:v});
    else if (typeof v.reload === 'function') out.push({name:k, fn:v.reload, on:v});
  }
  return out;
}
function el(){ return document.getElementById('ttAllBtn'); }
function say(t, cls){
  var b = el(); if (!b) return;
  b.textContent = t;
  b.className = 'btn' + (cls ? ' ' + cls : '');
}
function toast(msg){
  var t = document.getElementById('ttAllToast');
  if (!t) {
    t = document.createElement('div');
    t.id = 'ttAllToast';
    t.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:calc(18px + env(safe-area-inset-bottom));' +
      'background:#1B1714;color:#F5EBDA;border:1px solid #C9A24E;border-radius:999px;padding:12px 22px;' +
      'font:700 15px system-ui;z-index:9999;box-shadow:0 10px 30px rgba(0,0,0,.3);max-width:92vw;text-align:center';
    document.body.appendChild(t);
  }
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(t._h);
  t._h = setTimeout(function(){ t.hidden = true; }, 3200);
}

window.TTALL = {
  /* refresh every module, one after another so the server is not hit 15 times at once */
  run: function(){
    if (BUSY) return;
    var list = finders();
    if (!list.length) { toast('Nothing to refresh on this screen.'); return; }
    BUSY = true;
    var i = 0, ok = 0, bad = [];
    say('Refreshing 0/' + list.length + '…');
    (function step(){
      if (i >= list.length) {
        BUSY = false;
        say('↻ Refresh all');
        toast(bad.length
          ? ('Refreshed ' + ok + ' of ' + list.length + '. ' + bad.length + ' did not answer.')
          : ('Everything refreshed — ' + ok + ' tool' + (ok === 1 ? '' : 's') + ' up to date.'));
        return;
      }
      var m = list[i++];
      say('Refreshing ' + i + '/' + list.length + '…');
      try { m.fn.call(m.on); ok++; } catch (e) { bad.push(m.name); }
      setTimeout(step, 140);
    })();
  },
  /* the heavy option: throw away the browser's copy of every file and start clean */
  cache: function(btn){
    try { if (btn) { btn.disabled = true; btn.textContent = '🧹 Clearing…'; } } catch (e) {}
    var urls = [].slice.call(document.querySelectorAll('script[src],link[rel=stylesheet][href]')).map(function(e){ return e.src || e.href; }).filter(function(u){ return u.indexOf(location.origin) === 0; });
    urls.push(location.href.split('#')[0]);
    var jobs = urls.map(function(u){ return fetch(u, { cache: 'reload', credentials: 'same-origin' }).catch(function(){}); });
    try {
      if (window.caches && caches.keys) jobs.push(caches.keys().then(function(ks){ return Promise.all(ks.map(function(k){ return caches.delete(k); })); }));
      if (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) jobs.push(navigator.serviceWorker.getRegistrations().then(function(rs){ return Promise.all(rs.map(function(r){ return r.unregister(); })); }));
    } catch (e) {}
    var go = function(){ location.reload(); };
    Promise.all(jobs).then(go, go); setTimeout(go, 8000);
  },
  hard: function(){
    if (!window.confirm('Reload the whole Command Center from the server?\n\nAnything you have typed and not saved will be lost.')) return;
    try {
      if (window.caches && caches.keys) caches.keys().then(function(ks){ ks.forEach(function(k){ caches.delete(k); }); });
      if (navigator.serviceWorker && navigator.serviceWorker.getRegistrations)
        navigator.serviceWorker.getRegistrations().then(function(rs){ rs.forEach(function(r){ r.update(); }); });
    } catch (e) {}
    TTALL.cache(document.getElementById('ttHardBtn'));
  }
};

(function add(){
  var hdr = document.querySelector('header');
  if (!hdr) return setTimeout(add, 300);
  if (document.getElementById('ttAllBtn')) return;
  var wrap = document.createElement('div');
  wrap.style.cssText = 'display:flex;gap:6px;align-items:center;flex:0 0 auto';
  var b = document.createElement('button');
  b.id = 'ttAllBtn'; b.type = 'button'; b.className = 'btn';
  b.style.cssText = 'margin:0;white-space:nowrap';
  b.textContent = '↻ Refresh all';
  b.title = 'Reload every tab’s data';
  b.onclick = function(){ TTALL.run(); };
  var h = document.createElement('button');
  h.type = 'button'; h.className = 'btn ghost sm';
  h.style.cssText = 'margin:0;white-space:nowrap';
  h.id = 'ttHardBtn'; h.textContent = '⟳ Hard reset';
  h.title = 'Reload the whole page from the server';
  h.onclick = function(){ TTALL.hard(); };
  var c = document.createElement('button');
  c.type = 'button'; c.id = 'ttCacheBtn'; c.className = 'btn ghost sm';
  c.style.cssText = 'margin:0;white-space:nowrap';
  c.textContent = '🧹 Clear cache';
  c.title = 'Throw away the saved copy of every file, then reload fresh';
  c.onclick = function(){ TTALL.cache(c); };
  wrap.appendChild(b); wrap.appendChild(c); wrap.appendChild(h);
  var tools = document.getElementById('ccTools');
  if (tools && tools.parentNode === hdr) hdr.insertBefore(wrap, tools);
  else hdr.appendChild(wrap);
})();
})();
