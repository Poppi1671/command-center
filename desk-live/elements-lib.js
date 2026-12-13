/* Print Studio · 🧩 Elements: 32,000+ searchable vector elements (icons, emoji, stickers, symbols) like Canva's Elements tab.
   Every set is MIT or Apache-2.0 (free for commercial printing); brand logos are removed. Files: vendor/el/ (loaded only when used). */
(function(){
'use strict';
var A = window.TTSTUDIO_API; if (!A) return;
var $ = function(id){ return document.getElementById(id); };
var ECATS = [['', '⭐ All'], ['smileys', '😀 Smileys'], ['people', '🙏 People & hands'], ['animals', '🐶 Animals & nature'], ['food', '🍔 Food & drink'], ['activities', '⚽ Activities'], ['travel', '🚗 Travel & places'], ['objects', '💡 Objects'], ['symbols', '❤️ Symbols'], ['flags', '🇺🇸 Flags']];
var ECATMAP = {smileys:['smileys & emotion','people'], people:['people & body','people'], animals:['animals & nature','nature'], food:['food & drink'], activities:['activities'], travel:['travel & places','places'], objects:['objects'], symbols:['symbols']};
var ESTYLES = [['fluent-emoji-flat', 'Fluent'], ['noto', 'Google Noto'], ['fxemoji', 'Fx'], ['fluent-emoji-high-contrast', 'One color (DTF)']], ESTY = 'fluent-emoji-flat', ECAT = '';
var BASE = 'vendor/el/', IDX = null, IDXP = null, CH = {}, LIST = [], SHOWN = 0, PAGE = 96, MODE = 'all', Q = '', CHIP = '';
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
var CHIPS = [
  ['✝️ Faith', 'cross church pray praying-hands bible dove angel crown halo candle christian'],
  ['👨‍👩‍👧 Family', 'family home house baby people mother father heart couple'],
  ['🏈 Sports', 'football basketball baseball soccer volleyball softball trophy medal whistle hockey tennis golf sports'],
  ['🎓 School', 'school graduation pencil book backpack bus teacher diploma student'],
  ['🎄 Holidays', 'christmas tree gift santa snowflake halloween pumpkin ghost turkey easter egg fireworks'],
  ['❤️ Love', 'heart love kiss rose ring hearts'],
  ['🐾 Animals', 'dog cat paw lion eagle horse bird fish butterfly bee bear'],
  ['🌿 Nature', 'tree leaf flower sun moon star mountain wave palm sunflower'],
  ['☕ Food & drink', 'coffee cake pizza hamburger taco cup bbq grill cookie'],
  ['🎵 Music', 'music note guitar microphone headphones piano drum'],
  ['🇺🇸 Patriotic', 'flag-united-states star eagle shield military medal liberty'],
  ['🎖 Service', 'military army medal shield badge police fire firefighter veteran'],
  ['🩺 Medical', 'medical nurse stethoscope heart-pulse hospital doctor syringe'],
  ['💼 Business', 'briefcase money dollar chart truck tools store'],
  ['🎉 Party', 'party balloon cake confetti gift crown celebration'],
  ['🧸 Kids', 'toy balloon teddy rocket dinosaur unicorn'],
  ['🔷 Shapes', 'circle square star hexagon shield ribbon banner heart diamond triangle'],
  ['➡️ Arrows', 'arrow']
];
var SYN = {jesus:'cross', god:'cross pray', faith:'cross pray church', prayer:'pray', church:'church', bible:'bible book', mom:'mother', dad:'father', grad:'graduation', xmas:'christmas', bday:'birthday cake', usa:'flag-united-states', america:'flag-united-states', crown:'crown', king:'crown', queen:'crown', nurse:'nurse medical', army:'military', navy:'anchor ship', marine:'anchor', soldier:'military', money:'money dollar', love:'heart', puppy:'dog', kitty:'cat', bball:'basketball', fishing:'fish', hunting:'deer', car:'car', truck:'truck', bbq:'grill', coffee:'coffee'};
function css(){ var s = document.createElement('style'); s.textContent = '#p-els .elq{display:flex;gap:4px}#p-els .seg3{display:flex;gap:4px;margin:6px 0}#p-els .seg3 button{flex:1;border:1px solid var(--line);background:#fff;border-radius:999px;padding:5px 4px;font-weight:700;font-size:11.5px;cursor:pointer}#p-els .seg3 button[aria-pressed=true]{background:var(--ink);color:#fff;border-color:var(--ink)}' +
  '#elChips{display:flex;flex-wrap:wrap;gap:4px;margin:4px 0 8px}#elChips button{border:1px solid var(--line);background:#fff;border-radius:999px;padding:4px 8px;font-size:11.5px;font-weight:700;cursor:pointer}#elChips button[aria-pressed=true]{background:#FFF3D6;border-color:var(--gold)}' +
  '#elGrid{display:grid;grid-template-columns:repeat(4,1fr);gap:5px;max-height:620px;overflow:auto;padding-right:3px}#elGrid button{aspect-ratio:1;border:1px solid var(--line);background:#fff;border-radius:10px;padding:7px;cursor:pointer;color:#1C1815}#elGrid button:hover{border-color:var(--gold);background:#FFFBF0}#elGrid svg{width:100%;height:100%;display:block}#elInfo{font-size:11.5px;color:var(--muted);margin:4px 0}'; document.head.appendChild(s); }
function index(){ if (IDXP) return IDXP; IDXP = fetch(BASE + 'index.json').then(function(r){ if (!r.ok) throw new Error('library not found'); return r.json(); }).then(function(j){ IDX = j;
  j.items.forEach(function(it){ var cat = (j.cats[it[3]] || '').toLowerCase(); it.t = ' ' + it[1].replace(/-/g, ' ') + ' ' + cat.replace(/[^a-z ]/g, ' ') + ' ' + (it[4] || '') + ' '; it.cat = cat; }); return j; }); return IDXP; }
function chunk(set, c){ var k = set + '-' + c; return CH[k] || (CH[k] = fetch(BASE + k + '.json').then(function(r){ return r.json(); })); }
function terms(q){ q = q.toLowerCase().replace(/[^a-z0-9 -]/g, ' ').trim(); if (!q) return []; var w = q.split(/\s+/); w.forEach(function(x){ if (SYN[x]) w = w.concat(SYN[x].split(' ')); }); return w.filter(function(x, i, a){ return x && a.indexOf(x) === i; }); }
function search(){
  if (!IDX) return [];
  var any = CHIP ? CHIP.split(' ') : null, must = terms(Q), out = [];
  var emo = MODE === 'emoji', want = emo ? (ECAT === 'flags' ? {flag:1} : (function(){ var o = {}; o[ESTY] = 1; if (!ECAT) o.flag = ESTY === 'fluent-emoji-flat' ? 1 : 0; return o; })()) : null;
  if (emo) any = null;
  IDX.items.forEach(function(it, i){ var set = IDX.sets[it[0]], col = set.c; if (MODE === 'one' && col) return; if (MODE === 'color' && !col) return;
    if (emo){ if (!want[set.p]) return; if (ECAT && ECAT !== 'flags' && ECATMAP[ECAT].indexOf(it.cat) < 0) return; }
    var t = it.t, sc = 0;
    if (must.length){ var all = true, hit = 0; must.forEach(function(w){ if (t.indexOf(' ' + w + ' ') > -1) hit += 3; else if (t.indexOf(' ' + w) > -1) hit += 2; else if (t.indexOf(w) > -1) hit += 1; else all = false; });
      if (!hit) return; sc += hit + (all ? 5 : 0); if (t.indexOf(' ' + must[0] + ' ') === 1) sc += 2; }
    if (any){ var h2 = 0; any.forEach(function(w){ var ww = w.replace(/-/g, ' '); if (t.indexOf(' ' + ww + ' ') > -1) h2 += 3; else if (t.indexOf(' ' + ww) > -1) h2 += 1; }); if (!h2) return; sc += h2; }
    if (!must.length && !any) sc = 1;
    sc -= it[1].length / 60; sc -= it[0] * 0.02;
    out.push([sc, i]); });
  out.sort(function(a, b){ return b[0] - a[0]; });
  // mix sets so one set does not fill the page
  return out.map(function(x){ return IDX.items[x[1]]; });
}
function svgOf(d, color, size){ var body = d[0], l = d[3] || 0, t = d[4] || 0; if (color) body = body.replace(/currentColor/g, color);
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + l + ' ' + t + ' ' + d[1] + ' ' + d[2] + '"' + (size ? ' width="' + size + '" height="' + Math.round(size * d[2] / d[1]) + '"' : '') + (color ? '' : ' style="color:#1C1815"') + '>' + body + '</svg>'; }
function draw(reset){
  var g = $('elGrid'); if (reset){ g.innerHTML = ''; SHOWN = 0; g.scrollTop = 0; }
  var part = LIST.slice(SHOWN, SHOWN + PAGE); SHOWN += part.length;
  $('elInfo').textContent = LIST.length ? LIST.length.toLocaleString() + ' elements' + (Q || CHIP ? ' found' : '') + '. Click to add.' : (Q ? 'Nothing found. Try another word (e.g. cross, crown, football, heart).' : '');
  var need = {}; part.forEach(function(it){ need[IDX.sets[it[0]].p + '|' + it[2]] = 1; });
  var frag = document.createDocumentFragment(), btns = part.map(function(it){ var b = document.createElement('button'); b.type = 'button'; b.title = it[1].replace(/-/g, ' ') + ' · ' + IDX.sets[it[0]].l; b._it = it; frag.appendChild(b); return b; });
  g.appendChild(frag);
  Promise.all(Object.keys(need).map(function(k){ var p = k.split('|'); return chunk(p[0], p[1]); })).then(function(){
    btns.forEach(function(b){ var it = b._it, set = IDX.sets[it[0]].p; chunk(set, it[2]).then(function(c){ var d = c[it[1]]; if (d) b.innerHTML = svgOf(d, null); }); }); });
}
function run(){ index().then(function(){ LIST = search(); draw(true); }, function(){ $('elInfo').textContent = 'The element library is not uploaded yet (desk/vendor/el).'; }); }
function ink(){ return A.inkLight() ? '#F5EBDA' : '#1C1815'; }
function add(it){
  var set = IDX.sets[it[0]], name = it[1];
  chunk(set.p, it[2]).then(function(c){ var d = c[name]; if (!d) return;
    var svg = svgOf(d, set.c ? null : ink(), 512);
    fabric.loadSVGFromString(svg, function(objs, opt){
      if (!objs || !objs.length){ A.status('Could not add that element.', true); return; }
      var o = fabric.util.groupSVGElements(objs, opt), S = A.S, w = S.W * A.PXI * 0.4;
      o.set({name:A.nm(name.replace(/-/g, ' ').replace(/\b\w/g, function(m){ return m.toUpperCase(); }).slice(0, 30)), ttKind:'shape'});
      o.scale(w / Math.max(o.width || 1, o.height || 1));
      A.place(o); A.snap(true); A.refresh && A.refresh();
      A.status('Added “' + name.replace(/-/g, ' ') + '”. ' + (set.c ? 'Full-color element: change colors in Colors & brand kits.' : 'Change its color on the right.'));
    });
  });
}
/* ---- panel ---- */
css();
var tabs = $('ltabs'), after = $('p-text'); if (!tabs || !after) return;
var tb = document.createElement('button'); tb.dataset.p = 'els'; tb.setAttribute('aria-pressed', 'false'); tb.textContent = '🧩 Elements';
var textBtn = tabs.querySelector('[data-p="text"]'); tabs.insertBefore(tb, textBtn ? textBtn.nextSibling : null);
var P = document.createElement('div'); P.id = 'p-els'; P.hidden = true; after.parentNode.insertBefore(P, after.nextSibling);
P.innerHTML = '<h3>Elements</h3><div class="elq"><input type="text" id="elsQ" placeholder="Search 32,000+: cross, crown, football, heart, dog…"></div>' +
  '<div class="seg3" id="elsMode"><button data-m="all" aria-pressed="true">All</button><button data-m="one" aria-pressed="false">One color (DTF)</button><button data-m="color" aria-pressed="false">Full color</button><button data-m="emoji" aria-pressed="false">😀 Emoji</button></div>' +
  '<div id="elEmo" hidden><div class="seg3" id="elEsty">' + ESTYLES.map(function(e, i){ return '<button data-s="' + e[0] + '" aria-pressed="' + !i + '">' + e[1] + '</button>'; }).join('') + '</div><div id="elEcat" style="display:flex;flex-wrap:wrap;gap:4px;margin:4px 0 8px">' + ECATS.map(function(c, i){ return '<button data-c="' + c[0] + '" aria-pressed="' + !i + '" style="border:1px solid var(--line);background:' + (i ? '#fff' : '#FFF3D6') + ';border-radius:999px;padding:4px 8px;font-size:11.5px;font-weight:700;cursor:pointer">' + c[1] + '</button>'; }).join('') + '</div></div>' +
  '<div id="elChips">' + CHIPS.map(function(c, i){ return '<button data-i="' + i + '" aria-pressed="false">' + c[0] + '</button>'; }).join('') + '</div>' +
  '<div id="elInfo"></div><div id="elGrid"></div>' +
  '<div class="hint" style="margin-top:6px">Vector art: sharp at any size and fully editable. All sets are free for commercial printing (MIT / Apache-2.0); brand logos are left out.</div>';
var t = null;
$('elsQ').addEventListener('input', function(){ Q = this.value; if (Q.trim() && CHIP){ CHIP = ''; $('elChips').querySelectorAll('button').forEach(function(x){ x.setAttribute('aria-pressed', 'false'); }); } clearTimeout(t); t = setTimeout(run, 180); });
$('elsMode').addEventListener('click', function(e){ var b = e.target.closest('button'); if (!b) return; MODE = b.dataset.m; $('elEmo').hidden = MODE !== 'emoji'; $('elChips').hidden = MODE === 'emoji'; this.querySelectorAll('button').forEach(function(x){ x.setAttribute('aria-pressed', x === b); }); run(); });
$('elChips').addEventListener('click', function(e){ var b = e.target.closest('button'); if (!b) return; var on = b.getAttribute('aria-pressed') !== 'true'; Q = ''; $('elsQ').value = '';
  this.querySelectorAll('button').forEach(function(x){ x.setAttribute('aria-pressed', 'false'); }); if (on) b.setAttribute('aria-pressed', 'true'); CHIP = on ? CHIPS[+b.dataset.i][1] : ''; run(); });
$('elGrid').addEventListener('click', function(e){ var b = e.target.closest('button'); if (b && b._it) add(b._it); });
$('elGrid').addEventListener('scroll', function(){ if (this.scrollTop + this.clientHeight > this.scrollHeight - 200 && SHOWN < LIST.length) draw(false); });
$('elEsty').addEventListener('click', function(e){ var b = e.target.closest('button'); if (!b) return; ESTY = b.dataset.s; this.querySelectorAll('button').forEach(function(x){ x.setAttribute('aria-pressed', x === b); }); run(); });
$('elEcat').addEventListener('click', function(e){ var b = e.target.closest('button'); if (!b) return; ECAT = b.dataset.c; this.querySelectorAll('button').forEach(function(x){ x.setAttribute('aria-pressed', x === b); x.style.background = x === b ? '#FFF3D6' : '#fff'; }); run(); });
tb.addEventListener('click', function(){ if (!IDX) { CHIP = CHIPS[0][1]; var c0 = $('elChips').querySelector('[data-i="0"]'); if (c0) c0.setAttribute('aria-pressed', 'true'); run(); } });
window.TTELLIB = {search:function(q){ Q = q; CHIP = ''; return index().then(function(){ return search(); }); }, add:add};
})();
