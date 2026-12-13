/* Print Studio › Word & quote files: "See every design" gallery.
   Shows every Bible verse design, every Say What You Want design, every quote, and every saved print file
   in the Library as pictures. Tap one to load it into the maker (or open / download a saved file). */
(function(){
'use strict';
var tries = 0;
(function wait(){ if (window.TTPFDATA && document.getElementById('pick') && document.querySelectorAll('#pick option').length > 1) return main(); if (++tries < 150) setTimeout(wait, 200); })();
function main(){
if (window.__ttGal) return; window.__ttGal = 1;
var P = window.TTPFDATA;
function $(id){ return document.getElementById(id); }
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
var SWG = 'Say What You Want store';

/* small, clean version of the store layout (cross, word, line, gold rule, tag) */
function fit(g, w){ var s = 150; for(;;){ g.font = s + 'px TTAnton'; if (g.measureText(w).width <= 400 || s < 40) break; s -= 4; } return Math.min(s, 132); }
function spaced(g, t, cx, y, tr){ var ws = [], tw = 0, i; for (i = 0; i < t.length; i++){ var w = g.measureText(t[i]).width; ws.push(w); tw += w; } tw += tr * (t.length - 1); var x = cx - tw / 2; for (i = 0; i < t.length; i++){ g.fillText(t[i], x, y); x += ws[i] + tr; } }
function thumb(cv, w, r, sw){
  var S = 0.5, W = 700 * S, H = 420 * S; cv.width = W; cv.height = H; var g = cv.getContext('2d');
  g.fillStyle = '#1B1917'; g.fillRect(0, 0, W, H);
  var cx = W / 2, top = 40 * S, ink = 'rgb(236,226,206)', gold = 'rgb(201,162,78)';
  g.fillStyle = gold; g.fillRect(cx - 5 * S, top, 10 * S, 58 * S); g.fillRect(cx - 24 * S, top + 15 * S, 48 * S, 10 * S);
  g.fillRect(cx - 78 * S, top + 19 * S, 40 * S, 2); g.fillRect(cx + 38 * S, top + 19 * S, 40 * S, 2);
  var fs = fit(g, w) * S; g.font = fs + 'px TTAnton'; g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  var base = top + 76 * S + 0.859 * fs; g.fillText(w, cx, base);
  var m = g.measureText(w), bottom = base + (m.actualBoundingBoxDescent || 0);
  g.textAlign = 'left'; var rs = 26; g.font = '700 ' + rs * S + 'px TTCinzel';
  while (rs > 12 && g.measureText(r).width + 4 * S * (r.length - 1) > 640 * S){ rs--; g.font = '700 ' + rs * S + 'px TTCinzel'; }
  var vy = bottom + 22 * S; spaced(g, r, cx, vy + 0.7 * rs * S, 4 * S);
  var ly = vy + (rs + 18) * S; g.fillStyle = gold; g.fillRect(cx - 44 * S, ly, 88 * S, 2);
  g.font = '700 ' + 13 * S + 'px TTPoppins'; spaced(g, sw ? 'SAY WHAT YOU WANT' : 'TRUTH YOU CAN WEAR', cx, ly + 14 * S + 0.705 * 13 * S, 5 * S);
}

var css = document.createElement('style');
css.textContent = [
'.gal-open{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:2px 8px;text-align:center;line-height:1.25;width:100%;margin:8px 0 2px;padding:12px 14px;border:0;border-radius:12px;background:#C9A24E;color:#1C1815;font:800 15px Figtree,sans-serif;cursor:pointer}',
'.gal-open:hover{background:#E8C473}.gal-open small{flex-basis:100%;font-weight:600;font-size:12.5px;opacity:.8}',
'.gal{position:fixed;inset:0;z-index:9999;background:rgba(20,17,14,.72);display:flex;align-items:flex-start;justify-content:center;padding:16px;overflow:auto}',
'.gal[hidden]{display:none}',
'.gal-box{background:#F7F3EC;border-radius:16px;width:100%;max-width:1180px;box-shadow:0 20px 60px rgba(0,0,0,.35);font-family:Figtree,sans-serif;color:#1C1815}',
'.gal-hd{position:sticky;top:0;z-index:2;background:#F7F3EC;border-radius:16px 16px 0 0;padding:16px 18px 12px;border-bottom:1px solid #E4DACB;display:flex;flex-direction:column;gap:10px}',
'.gal-top{display:flex;align-items:center;gap:12px}.gal-top h2{margin:0;font:400 26px TTAnton,Impact,sans-serif;letter-spacing:.02em;flex:1}',
'.gal-x{border:0;background:#1C1815;color:#E8C473;border-radius:999px;width:40px;height:40px;font-size:20px;cursor:pointer}',
'.gal-q{width:100%;padding:11px 14px;border:1.5px solid #D9CBB0;border-radius:10px;font:500 15px Figtree,sans-serif;background:#fff}',
'.gal-tabs{display:flex;flex-wrap:wrap;gap:8px}.gal-tabs button{border:1.5px solid #D9CBB0;background:#fff;border-radius:999px;padding:8px 14px;font:700 14px Figtree,sans-serif;cursor:pointer;color:#1C1815}',
'.gal-tabs button[aria-pressed=true]{background:#1C1815;color:#E8C473;border-color:#1C1815}',
'.gal-bd{padding:6px 18px 22px}.gal-bd h3{margin:18px 0 8px;font:800 13px Figtree,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#8A6D2E}',
'.gal-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:12px}',
'.gal-c{display:flex;flex-direction:column;text-align:left;border:1.5px solid #E4DACB;background:#fff;border-radius:12px;padding:0;overflow:hidden;cursor:pointer;font:inherit;color:inherit}',
'.gal-c:hover,.gal-c:focus-visible{border-color:#C9A24E;box-shadow:0 0 0 3px rgba(201,162,78,.25);outline:0}',
'.gal-c canvas,.gal-c .gal-img{display:block;width:100%;aspect-ratio:5/3;background:#1B1917;object-fit:contain}',
'.gal-c .gal-img{background:repeating-conic-gradient(#e9e4dc 0 25%,#fff 0 50%) 0 0/16px 16px}',
'.gal-c .gal-img.dk{background:repeating-conic-gradient(#2a2622 0 25%,#1B1917 0 50%) 0 0/16px 16px}',
'.gal-c b{display:block;padding:8px 10px 0;font-size:14px}.gal-c span{display:block;padding:2px 10px 10px;font-size:12.5px;color:#6B5F50}',
'.gal-qc{padding:14px 14px 12px;min-height:150px;display:flex;flex-direction:column;justify-content:space-between;background:#1B1917;color:#ECE2CE}',
'.gal-qc i{font:600 15px/1.4 TTCinzel,Georgia,serif;font-style:normal}.gal-qc em{font:700 11px Figtree,sans-serif;letter-spacing:.14em;color:#C9A24E;font-style:normal;margin-top:8px}',
'.gal-acts{display:flex;gap:6px;padding:0 10px 10px}.gal-acts a{flex:1;text-align:center;padding:7px 6px;border-radius:8px;background:#C9A24E;color:#1C1815;font:700 12.5px Figtree,sans-serif;text-decoration:none}',
'.gal-acts a.alt{background:#fff;border:1.5px solid #D9CBB0}',
'.gal-empty{padding:30px;text-align:center;color:#6B5F50}'
].join('\n');
document.head.appendChild(css);

/* data */
function words(){ var out = [], n = 0; P.LIST.forEach(function(g){ g[1].forEach(function(p){ out.push({i:n++, g:g[0], w:p[0], r:p[1], sw:g[0] === SWG}); }); }); return out; }
function quotes(){ var out = [], k = 0; P.QLIST.forEach(function(g){ g[1].forEach(function(p){ var q = P.QUOTES[p[1]] || []; out.push({i:k++, g:g[0], w:p[0], t:q[0] || '', a:q[1] || ''}); }); }); return out; }
var W = words(), Q = quotes(), SAVED = null;
var tabs = [
  {k:'verse', l:'Bible verse designs', n:function(){ return W.filter(function(x){ return !x.sw; }).length; }},
  {k:'sw', l:'Say What You Want', n:function(){ return W.filter(function(x){ return x.sw; }).length; }},
  {k:'quote', l:'Quotes', n:function(){ return Q.length; }},
  {k:'saved', l:'Saved print files', n:function(){ return SAVED ? SAVED.length : '…'; }}
];
var S = {tab:'verse', q:''};

/* UI */
var box = document.createElement('div'); box.className = 'gal'; box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Every design');
box.innerHTML = '<div class="gal-box"><div class="gal-hd"><div class="gal-top"><h2>Every design</h2><button type="button" class="gal-x" aria-label="Close">✕</button></div>' +
  '<input class="gal-q" type="search" placeholder="Search a word, verse, quote or file name" aria-label="Search designs"><div class="gal-tabs" role="group" aria-label="Design type"></div></div><div class="gal-bd"></div></div>';
document.body.appendChild(box);
var bd = box.querySelector('.gal-bd'), tb = box.querySelector('.gal-tabs'), qi = box.querySelector('.gal-q');
function close(){ box.hidden = true; document.body.style.overflow = ''; }
function open(tab){ if (tab) S.tab = tab; box.hidden = false; try { var fe = window.frameElement; if (fe && parent.scrollTo){ var off = 0; parent.document.querySelectorAll('header, nav, #tabs, .topbar').forEach(function(n){ var cs = parent.getComputedStyle(n), r = n.getBoundingClientRect(); if ((cs.position === 'sticky' || cs.position === 'fixed' || n.id === 'tabs') && r.top < 40 + off && r.bottom > off) off = Math.max(off, r.bottom); }); off = Math.min(260, off + 10); parent.scrollTo({top: fe.getBoundingClientRect().top + parent.scrollY - off, behavior:'smooth'}); } } catch(e){} document.body.style.overflow = 'hidden'; draw(); setTimeout(function(){ qi.focus(); }, 30); if (S.tab === 'saved') loadSaved(); }
box.querySelector('.gal-x').onclick = close;
box.addEventListener('click', function(e){ if (e.target === box) close(); });
document.addEventListener('keydown', function(e){ if (e.key === 'Escape' && !box.hidden) close(); });
qi.addEventListener('input', function(){ S.q = qi.value.trim().toLowerCase(); draw(); });
tb.addEventListener('click', function(e){ var b = e.target.closest('button'); if (!b) return; S.tab = b.dataset.k; draw(); if (S.tab === 'saved') loadSaved(); });

var io = 'IntersectionObserver' in window ? new IntersectionObserver(function(es){ es.forEach(function(en){ if (!en.isIntersecting) return; var c = en.target; io.unobserve(c); paint(c); }); }, {root:box, rootMargin:'300px'}) : null;
function paint(c){ if (c.__done) return; c.__done = 1; var x = W[+c.dataset.i]; if (x) thumb(c, x.w, x.r, x.sw); }

function match(s){ return !S.q || s.toLowerCase().indexOf(S.q) >= 0; }
function draw(){
  tb.innerHTML = tabs.map(function(t){ return '<button type="button" data-k="' + t.k + '" aria-pressed="' + (S.tab === t.k) + '">' + esc(t.l) + ' (' + t.n() + ')</button>'; }).join('');
  var h = '', groups = {}, order = [];
  function add(g, html){ if (!groups[g]){ groups[g] = []; order.push(g); } groups[g].push(html); }
  if (S.tab === 'verse' || S.tab === 'sw'){
    W.forEach(function(x){ if ((S.tab === 'sw') !== x.sw || !match(x.w + ' ' + x.r + ' ' + x.g)) return;
      add(S.tab === 'sw' ? 'Say What You Want designs' : x.g, '<button type="button" class="gal-c" data-pick="w" data-i="' + x.i + '"><canvas data-i="' + x.i + '" width="350" height="210" aria-hidden="true"></canvas><b>' + esc(x.w) + '</b><span>' + esc(x.r) + '</span></button>'); });
  } else if (S.tab === 'quote'){
    Q.forEach(function(x){ if (!match(x.w + ' ' + x.t + ' ' + x.a + ' ' + x.g)) return;
      add(x.g, '<button type="button" class="gal-c" data-pick="q" data-i="' + x.i + '"><div class="gal-qc"><i>“' + esc(x.t) + '”</i><em>' + esc(x.a) + '</em></div><b>' + esc(x.w) + '</b><span>Tap to make this print file</span></button>'); });
  } else {
    if (!SAVED) h = '<div class="gal-empty">Loading your saved print files…</div>';
    else SAVED.forEach(function(f){ if (!match(f.p)) return;
      add(f.col, '<div class="gal-c" data-sp="' + esc(f.p) + '"><img class="gal-img' + (/light-ink|_dark[._]/i.test(f.name) ? ' dk' : '') + '" alt="" loading="lazy"><b>' + esc(nice(f.name)) + '</b><span>' + esc(f.size) + '</span><div class="gal-acts"><a href="#" data-act="view">Open</a><a href="#" class="alt" data-act="dl">Download</a></div></div>'); });
  }
  order.forEach(function(g){ h += '<h3>' + esc(g) + ' · ' + groups[g].length + '</h3><div class="gal-grid">' + groups[g].join('') + '</div>'; });
  if (!h) h = '<div class="gal-empty">Nothing matches that search.</div>';
  bd.innerHTML = h;
  bd.querySelectorAll('canvas[data-i]').forEach(function(c){ if (io) io.observe(c); else paint(c); });
  if (S.tab === 'saved' && SAVED) bd.querySelectorAll('[data-sp]').forEach(function(el){ savedThumb(el); });
}
function nice(n){ return n.replace(/\.(png|jpe?g|webp)$/i, '').replace(/^say-what-you-want_/, '').replace(/[_-]+/g, ' ').replace(/\b(300dpi|light ink|dark ink)\b/gi, function(m){ return m.toLowerCase(); }); }

/* pick a design into the maker */
function setMode(v){ var b = document.querySelector('#mode button[data-v="' + v + '"]'); if (b && b.getAttribute('aria-pressed') !== 'true') b.click(); }
bd.addEventListener('click', function(e){
  var a = e.target.closest('a[data-act]');
  if (a){ e.preventDefault(); var p = a.closest('[data-sp]').dataset.sp; savedLink(p, a.dataset.act === 'dl'); return; }
  var c = e.target.closest('.gal-c[data-pick]'); if (!c) return;
  var pick = $('pick'), i = +c.dataset.i;
  if (c.dataset.pick === 'w'){ setMode('verse'); pick.value = String(i); }
  else { setMode('quote'); pick.value = String(i); }
  pick.dispatchEvent(new Event('change', {bubbles:true}));
  close();
  var st = $('stage') || $('cv'); if (st && st.scrollIntoView) st.scrollIntoView({behavior:'smooth', block:'start'});
});

/* saved print files from the Library (needs the Command Center login) */
function key(){ try { return sessionStorage.getItem('ttDesk') || ''; } catch(e){ return ''; } }
function api(q){ return fetch('/api/library.php?' + q, {headers:{'X-TT-Key':key()}}).then(function(r){ return r.json(); }); }
function size(n){ return n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'; }
var COL = {'Say What You Want':'Say What You Want', 'Practice Store':'Practice Store', 'Customer_Art':'Customer art', 'Customer_Uploads':'Customer art', 'Art_Vault':'Art Vault'};
function loadSaved(){
  if (SAVED) return;
  if (!key()){ SAVED = []; bd.innerHTML = '<div class="gal-empty">Open this page from the Command Center (logged in) to see your saved print files.</div>'; return; }
  api('a=list').then(function(d){
    if (d.error) throw new Error(d.error);
    SAVED = (d.items || []).filter(function(i){ return !i.d && /^1_Print_Files\//.test(i.p) && /\.(png|jpe?g|webp)$/i.test(i.p); }).map(function(i){
      var parts = i.p.split('/'), top = parts.length > 2 ? parts[1] : '', col = top ? (COL[top] || top.replace(/_/g, ' ')) : 'Saved from Print Studio';
      if (top === 'Art_Vault' && parts.length > 3) col = 'Art Vault · ' + parts[2];
      return {p:i.p, name:parts[parts.length - 1], col:col, size:size(i.s), m:i.m};
    }).sort(function(a, b){ var o = ['Say What You Want', 'Saved from Print Studio', 'Practice Store']; var x = o.indexOf(a.col), y = o.indexOf(b.col); x = x < 0 ? 9 : x; y = y < 0 ? 9 : y; return x !== y ? x - y : a.col === b.col ? a.name.localeCompare(b.name) : (a.col < b.col ? -1 : 1); });
    if (!box.hidden) draw();
  }).catch(function(e){ SAVED = []; bd.innerHTML = '<div class="gal-empty">Could not load saved files (' + esc(e.message) + ').</div>'; });
}
var LINKS = {};
function savedLink(p, dl){
  var w = window.open('', '_blank');
  getLink(p).then(function(u){ if (w) w.location = u + (dl ? '' : '&view=1'); else location.href = u; }).catch(function(){ if (w) w.close(); alert('Could not open that file. Refresh and try again.'); });
}
function getLink(p){ var c = LINKS[p]; if (c && c.t > Date.now() - 600000) return Promise.resolve(c.u);
  return api('a=link&p=' + encodeURIComponent(p)).then(function(d){ if (!d.url) throw new Error(d.error || 'no link'); LINKS[p] = {u:d.url, t:Date.now()}; return d.url; }); }
/* small thumbnails, made one at a time and kept for the session */
var TC = {}, TQ = [], busy = 0;
function savedThumb(el){ var p = el.dataset.sp, img = el.querySelector('img'); if (TC[p]){ img.src = TC[p]; return; } TQ.push(function(){ return getLink(p).then(function(u){ return fetch(u + '&view=1'); }).then(function(r){ return r.blob(); }).then(function(b){ return createImageBitmap(b); }).then(function(bm){ var s = 300 / Math.max(bm.width, bm.height), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(bm.width * s)); c.height = Math.max(1, Math.round(bm.height * s)); c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height); TC[p] = c.toDataURL('image/png'); var cur = bd.querySelector('[data-sp="' + (window.CSS && CSS.escape ? CSS.escape(p) : p) + '"] img'); if (cur) cur.src = TC[p]; }).catch(function(){}); }); run(); }
function run(){ while (busy < 3 && TQ.length){ busy++; TQ.shift()().then(done, done); } }
function done(){ busy--; run(); }

/* the button under "Start from the store list" */
var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'gal-open';
btn.innerHTML = '🖼 See every design <small>' + W.length + ' verse &amp; word designs, ' + Q.length + ' quotes, saved files</small>';
btn.onclick = function(){ open(); };
var pw = $('pickWrap'); if (pw) pw.appendChild(btn); else document.body.insertBefore(btn, document.body.firstChild);

/* Say What You Want designs: the line under the word is a saying, not a Bible verse, so the labels say so */
var SWS = {}; P.LIST.forEach(function(g){ if (g[0] === SWG) g[1].forEach(function(p){ SWS[p[0] + '|' + p[1]] = 1; }); });
var vb = $('verseBox'), lab = vb && vb.querySelector('label'), hint = $('refHint'), vt = $('vtext');
var ORIG = {lab: lab ? lab.textContent : '', hint: hint ? hint.innerHTML : ''};
function isSW(){ var w = $('word'), r = $('ref'); return !!(w && r && SWS[w.value.trim().toUpperCase() + '|' + r.value.trim().toUpperCase()]); }
function relabel(){
  var sw = isSW();
  if (lab){ var t = sw ? 'Line under the word (Say What You Want)' : ORIG.lab; if (lab.textContent !== t) lab.textContent = t; }
  if (hint){ var H = 'Say What You Want design: the line prints exactly as shown, with the SAY WHAT YOU WANT tag. Pick a Bible verse above to switch to a verse design.';
    if (sw){ if (hint.innerHTML !== H){ ORIG.hint = hint.innerHTML; hint.innerHTML = H; } }
    else if (hint.innerHTML === H) hint.innerHTML = ORIG.hint; }
  if (vt){ var w = document.createTreeWalker(vt, NodeFilter.SHOW_TEXT), n; while ((n = w.nextNode())){
    if (sw && /We print the reference exactly as typed\./.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace('We print the reference exactly as typed.', 'We print this line exactly as typed.');
    else if (!sw && /We print this line exactly as typed\./.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace('We print this line exactly as typed.', 'We print the reference exactly as typed.'); } }
}
var rlT; function soon(){ clearTimeout(rlT); rlT = setTimeout(relabel, 40); }
document.addEventListener('input', soon, true); document.addEventListener('change', soon, true); document.addEventListener('click', soon, true);
if (vt && 'MutationObserver' in window) new MutationObserver(soon).observe(vt, {childList:true, subtree:true, characterData:true});
if (hint && 'MutationObserver' in window) new MutationObserver(soon).observe(hint, {childList:true, subtree:true, characterData:true});
relabel();
window.TTGAL = {open:open};
var q = new URLSearchParams(location.search).get('gallery'); if (q) open(q);
}
})();
