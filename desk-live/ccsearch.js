/* 🔍 Private Search bar (11/29/2026), at the top of every Command Center screen.
   - Searches the web privately with DuckDuckGo (no tracking, no search history saved here or there).
   - Shortcut buttons pick where to look: Web, Google Maps, YouTube, Images, News, Reviews, Find website, Competitors, Amazon.
   - As you type, matching Command Center tools show up too, so it doubles as a "jump to any tool" box. Press / to focus it.
   Results open in a new private tab: DuckDuckGo does not allow its results inside another site. */
(function(){
  if (window.__ccSearch) return; window.__ccSearch = 1;
  var MODES = [
    ['web', '🔍 Web', function(q){ return q; }], ['maps', '🗺 Google Maps', function(q){ return '!gmaps ' + q; }], ['yt', '▶️ YouTube', function(q){ return '!yt ' + q; }],
    ['img', '🖼 Images', function(q){ return '!i ' + q; }], ['news', '📰 News', function(q){ return '!n ' + q; }], ['rev', '⭐ Reviews', function(q){ return q + ' reviews'; }],
    ['site', '🌐 Find website', function(q){ return q + ' official website'; }], ['comp', '🕵️ Competitors', function(q){ return q + ' competitors near me'; }], ['amz', '🛒 Amazon', function(q){ return '!a ' + q; }]];
  var mode = 'web'; try { mode = localStorage.getItem('ccSearchMode') || 'web'; } catch (e) {}
  function esc(s){ return String(s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  var css = document.createElement('style'); css.textContent =
    '#ccSearch{position:relative;z-index:2147482000;margin:10px 0 14px;padding:12px;border-radius:16px;background:#0E1C30;border:1.5px solid #C9A24E;box-shadow:0 6px 20px rgba(0,0,0,.25);color:#F5EBDA;font-family:system-ui,-apple-system,"Segoe UI",sans-serif}' +
    '#ccSearch form{display:flex;gap:8px}#ccSearch input{flex:1;min-width:0;min-height:50px;border-radius:12px;border:1.5px solid #24395A;background:#0B1626;color:#F5EBDA;font:17px system-ui;padding:10px 14px}' +
    '#ccSearch input:focus,#ccSearch button:focus-visible{outline:3px solid #D4AF37;outline-offset:1px}#ccSearch .go{min-height:50px;padding:10px 18px;border-radius:12px;border:2px solid #D4AF37;background:#D4AF37;color:#14110D;font:800 16px system-ui;cursor:pointer;white-space:nowrap}' +
    '#ccSearch .md{display:flex;gap:6px;margin-top:8px;overflow-x:auto;scrollbar-width:none}#ccSearch .md::-webkit-scrollbar{display:none}' +
    '#ccSearch .md button{flex:0 0 auto;min-height:38px;padding:6px 12px;border-radius:999px;border:1.5px solid rgba(212,175,55,.7);background:transparent;color:#F3D27A;font:700 14px system-ui;cursor:pointer}#ccSearch .md button[aria-pressed=true]{background:#D4AF37;color:#14110D}' +
    '#ccSearch .pv{margin-top:6px;font-size:12.5px;color:#AEB9CC}#ccSearch .tl{position:absolute;left:12px;right:12px;top:68px;z-index:2147482001;background:#0B1626;border:1.5px solid #D4AF37;border-radius:12px;padding:6px;box-shadow:0 16px 40px rgba(0,0,0,.45)}' +
    '#ccSearch .tl b{display:block;font:700 12px system-ui;letter-spacing:.08em;text-transform:uppercase;color:#D4AF37;margin:4px 8px}#ccSearch .tl button{display:block;width:100%;text-align:left;min-height:42px;border:0;border-radius:8px;background:transparent;color:#F5EBDA;font:600 15px system-ui;padding:8px 10px;cursor:pointer}' +
    '#ccSearch .tl button:hover,#ccSearch .tl button.on{background:rgba(212,175,55,.18)}@media(max-width:600px){#ccSearch .go span{display:none}}@media print{#ccSearch{display:none}}';
  document.head.appendChild(css);
  var box = document.createElement('div'); box.id = 'ccSearch'; box.setAttribute('role', 'search');
  box.innerHTML = '<form><input type="search" id="ccSearchQ" placeholder="Search privately, or jump to a tool…  (press /)" aria-label="Private search" autocomplete="off" enterkeyhint="search"><button class="go" type="submit">🔍 <span>Search</span></button></form>' +
    '<div class="md" role="toolbar" aria-label="Where to search">' + MODES.map(function(m){ return '<button type="button" data-m="' + m[0] + '" aria-pressed="' + (m[0] === mode) + '">' + m[1] + '</button>'; }).join('') + '</div>' +
    '<div class="pv">🔒 Private: DuckDuckGo does not track you or keep your searches. Results open in a new tab.</div><div class="tl" hidden></div>';
  var q = box.querySelector('input'), tl = box.querySelector('.tl'), pick = -1, hits = [];
  function tools(){ var out = [], seen = {}; [].forEach.call(document.querySelectorAll('#tabs button[data-t], #tabs a[href], #ccSide a[href]'), function(el){ var t = (el.textContent || '').replace(/\s+/g, ' ').trim(); if (!t || seen[t]) return; seen[t] = 1; out.push({t: t, el: el}); }); return out; }
  function showTools(){ var s = q.value.trim().toLowerCase(); if (s.length < 2) { tl.hidden = true; hits = []; return; }
    hits = tools().filter(function(x){ return x.t.toLowerCase().indexOf(s) >= 0; }).slice(0, 6); pick = -1;
    if (!hits.length) { tl.hidden = true; return; }
    tl.innerHTML = '<b>In your Command Center</b>' + hits.map(function(x, i){ return '<button type="button" data-i="' + i + '">↪ ' + esc(x.t) + '</button>'; }).join(''); tl.hidden = false; }
  function openTool(i){ var x = hits[i]; if (!x) return; tl.hidden = true; q.value = ''; x.el.click(); }
  function search(){ var s = q.value.trim(); if (!s) { q.focus(); return; } var m = MODES.find(function(x){ return x[0] === mode; }) || MODES[0];
    window.open('https://duckduckgo.com/?q=' + encodeURIComponent(m[2](s)) + '&kp=-1&kl=us-en', '_blank', 'noopener,noreferrer'); tl.hidden = true; }
  box.querySelector('form').onsubmit = function(e){ e.preventDefault(); if (pick >= 0) openTool(pick); else search(); };
  box.querySelector('.md').onclick = function(e){ var b = e.target.closest('button'); if (!b) return; mode = b.dataset.m; try { localStorage.setItem('ccSearchMode', mode); } catch (x) {}
    [].forEach.call(this.children, function(c){ c.setAttribute('aria-pressed', c === b ? 'true' : 'false'); }); if (q.value.trim()) search(); else q.focus(); };
  q.addEventListener('input', showTools);
  q.addEventListener('keydown', function(e){ if (tl.hidden || !hits.length) return; if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); pick = (pick + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length; [].forEach.call(tl.querySelectorAll('button'), function(b, i){ b.classList.toggle('on', i === pick); }); } if (e.key === 'Escape') tl.hidden = true; });
  tl.onclick = function(e){ var b = e.target.closest('button[data-i]'); if (b) openTool(+b.dataset.i); };
  document.addEventListener('click', function(e){ if (!e.target.closest('#ccSearch')) tl.hidden = true; });
  document.addEventListener('keydown', function(e){ if (e.key === '/' && !/input|textarea|select/i.test((document.activeElement || {}).tagName || '') && !document.activeElement.isContentEditable) { e.preventDefault(); q.focus(); } });
  // keep it at the top of the screen area, even when a tab redraws the page
  function place(){ var main = document.getElementById('main'); if (!main || !main.parentNode) return; if (box.parentNode !== main.parentNode || box.nextSibling !== main) main.parentNode.insertBefore(box, main); }
  place(); setInterval(place, 1500);
})();
