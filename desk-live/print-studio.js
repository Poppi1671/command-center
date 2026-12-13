/* Urban Canvas Command Center · Print Studio (design).
   Kittl-style editor sized to the real print area: text with 46 fonts, arched text, outlines, shadows, gradients,
   shapes & icons, templates, customer art tools (background removal, pick-color remove/replace, eraser/restore,
   adjust, line art, one color, upscale, edge clean-up, crop, sticker outline), layers, undo, preflight, 300 DPI export. */
(function(){
'use strict';
var PXI = 100;                         // design units: 100 per inch; export renders at 300 DPI
var $ = function(id){ return document.getElementById(id); };
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function mk(w, h){ var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
function clamp(v, a, b){ return v < a ? a : v > b ? b : v; }
function hexRgb(h){ var m = /^#?([0-9a-f]{6})$/i.exec(h || ''); if (!m) return [0,0,0]; var n = parseInt(m[1], 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
function rgbHex(r){ return '#' + r.map(function(v){ return ('0' + Math.round(v).toString(16)).slice(-2); }).join(''); }
function lum(r){ return (0.299 * r[0] + 0.587 * r[1] + 0.114 * r[2]) / 255; }
function key(){ try { return sessionStorage.getItem('ttDesk') || ''; } catch(e){ return ''; } }
function status(t, err){ var s = $('st'); s.textContent = t || ''; s.className = 'status' + (err ? ' err' : ''); }

/* ---------------- fonts ---------------- */
var FONTCATS = [
  ['Bold & block', ['Anton','Bebas Neue','Oswald','Archivo Black','Alfa Slab One','Bowlby One SC','Bungee','Black Ops One','Russo One','Staatliches','Teko','Fjalla One','Barlow Condensed','Montserrat','Poppins','Rubik Mono One']],
  ['Varsity & sport', ['Graduate','Saira Stencil One','Allerta Stencil','Righteous','Bangers','Luckiest Guy','Titan One']],
  ['Classic & elegant', ['Cinzel','Cinzel Decorative','Playfair Display','Abril Fatface','Libre Baskerville','Old Standard TT','UnifrakturMaguntia','Pirata One']],
  ['Script & signature', ['Great Vibes','Dancing Script','Satisfy','Allura','Pacifico','Lobster','Kaushan Script','Yellowtail','Shrikhand']],
  ['Western, grunge & fun', ['Rye','Sancreek','Special Elite','Permanent Marker','Rock Salt','Monoton']]
];
var WEIGHTS = {'Montserrat':':wght@400;700;900','Poppins':':wght@400;700;900','Oswald':':wght@400;700','Playfair Display':':ital,wght@0,400;0,700;1,400;1,700','Barlow Condensed':':wght@400;700;900','Libre Baskerville':':ital,wght@0,400;0,700;1,400','Dancing Script':':wght@400;700','Cinzel':':wght@400;700;900'};
var FONTS = []; FONTCATS.forEach(function(c){ FONTS = FONTS.concat(c[1]); });
$('gf').href = 'https://fonts.googleapis.com/css2?' + FONTS.map(function(f){ return 'family=' + f.replace(/ /g, '+') + (WEIGHTS[f] || ''); }).join('&') + '&display=swap';
var FONT_OK = {};
function loadFont(fam, weight, style){
  var k = fam + '|' + (weight || 400) + '|' + (style || 'normal');
  if (FONT_OK[k]) return FONT_OK[k];
  FONT_OK[k] = (document.fonts && document.fonts.load ? document.fonts.load((style === 'italic' ? 'italic ' : '') + (weight || 400) + ' 60px "' + fam + '"') : Promise.resolve()).catch(function(){}).then(function(){ try { fabric.util.clearFabricFontCache(fam); } catch(e){} });
  return FONT_OK[k];
}

/* ---------------- print areas ---------------- */
var GAR_CHART = {
  tee:{back:{S:[10,12],M:[11,13],L:[12,14],XL:[12,15],'2XL':[13,15],'3XL':[13.5,16],'4XL':[14,16],'5XL':[15,17]}},
  crew:{back:{S:[10,12],M:[11,13],L:[12,14],XL:[12.5,15],'2XL':[13,15],'3XL':[14,16],'4XL':[14.5,16],'5XL':[15,17]}},
  hood:{back:{S:[10,11],M:[11,12],L:[12,13],XL:[12.5,14],'2XL':[13,14],'3XL':[14,15],'4XL':[14.5,15],'5XL':[15,16]},
        front:{S:[9,7],M:[10,7.5],L:[11,8],XL:[11.5,8.5],'2XL':[12,9],'3XL':[12.5,9],'4XL':[13,9.5],'5XL':[13.5,9.5]}}
};
GAR_CHART.tee.front = GAR_CHART.tee.back; GAR_CHART.crew.front = GAR_CHART.crew.back;
var CHEST = {S:[3.5,3.5],M:[3.5,3.5],L:[4,4],XL:[4,4],'2XL':[4,4],'3XL':[4,4],'4XL':[4.5,4.5],'5XL':[4.5,4.5]};
var PROD = {tote:[12,12,'Tote',true], hat:[3.6,2.4,'Dad hat front',true], jog:[3.6,2.4,'Joggers pocket',true], mug:[4.4,3,'Mug one side',false], mugwrap:[8.5,3.5,'Mug full wrap',false], tum:[9.2,8.2,'Tumbler wrap',false], sock:[2.6,1.8,'Socks',false]};
var GN = {tee:'T-shirt', crew:'Crewneck', hood:'Hoodie'};
var S = {prod:'apparel', gar:'tee', pl:'back', size:'L', cw:10, ch:10, gcol:'#1B1917', W:12, H:14};
function areaIn(){
  if (S.prod === 'apparel') return S.pl === 'chest' ? CHEST[S.size] : GAR_CHART[S.gar][S.pl][S.size];
  if (S.prod === 'custom') return [clamp(+S.cw || 10, 0.5, 22), clamp(+S.ch || 10, 0.5, 40)];
  return PROD[S.prod].slice(0, 2);
}
function isDTF(){ return S.prod === 'apparel' || S.prod === 'custom' || (PROD[S.prod] && PROD[S.prod][3]); }
function areaLabel(){
  if (S.prod === 'apparel') return GN[S.gar] + ' ' + S.size + ' · ' + ({back:'back',front:'front',chest:'left chest'})[S.pl] + (/[45]XL/.test(S.size) ? ' · special order' : '');
  if (S.prod === 'custom') return 'Custom';
  return PROD[S.prod][2];
}
function areaTag(){ return S.prod === 'apparel' ? ({tee:'tee',crew:'crewneck',hood:'hoodie'})[S.gar] + '-' + ({back:'back',front:'front',chest:'leftchest'})[S.pl] + '-' + S.size : S.prod; }
function inkLight(){ return S.gcol === 'check' ? false : lum(hexRgb(S.gcol)) < 0.5; }
function INK(){ return inkLight() ? '#F5EBDA' : '#1C1815'; }
var GOLD = '#C9A24E';

/* ---------------- canvas ---------------- */
var canvas, MAINC; MAINC = canvas = new fabric.Canvas('c', {preserveObjectStacking:true, backgroundColor:null, stopContextMenu:true, fireRightClick:false, enableRetinaScaling:true});
fabric.Object.prototype.set({transparentCorners:false, cornerColor:'#C9A24E', cornerStrokeColor:'#1C1815', borderColor:'#C9A24E', cornerStyle:'circle', cornerSize:11, padding:4});
var Z = 1, EXPORTING = false, GUIDE = {v:false, h:false};
var PROPS = ['warp','ttEl','ttOpt','name','curve','ttDetail','ttRestore','ttKind','ttLocked','lockMovementX','lockMovementY','lockScalingX','lockScalingY','lockRotation','hasControls','visible'];

/* image registry: image layers point at canvases by id so undo never re-encodes big images */
var IMG = {}, IMGN = 0;
function reg(c){ var id = 'm' + (++IMGN) + Date.now().toString(36); c.__ttid = id; IMG[id] = c; return id; }
var _getSrc = fabric.Image.prototype.getSrc;
fabric.Image.prototype.getSrc = function(f){ var el = f ? this._element : this._originalElement; if (el && el.__ttid) return 'ttimg:' + el.__ttid; return _getSrc.call(this, f); };
var _loadImg = fabric.util.loadImage;
fabric.util.loadImage = function(url, cb, ctx, co){
  if (url && String(url).indexOf('ttimg:') === 0){ var c = IMG[String(url).slice(6)]; setTimeout(function(){ cb && cb.call(ctx, c || null, !c); }, 0); return; }
  return _loadImg.apply(this, arguments);
};

function fitView(){
  var a = areaIn(); S.W = a[0]; S.H = a[1];
  var st = $('stage'), aw = Math.max(260, st.clientWidth - 40), ah = Math.max(320, Math.min(window.innerHeight - 140, 900));
  Z = Math.min(aw / (S.W * PXI), ah / (S.H * PXI)) * (window.ZM || 1);
  canvas.setDimensions({width: Math.round(S.W * PXI * Z), height: Math.round(S.H * PXI * Z)});
  canvas.setZoom(Z);
  var b = $('board'); b.style.width = Math.round(S.W * PXI * Z) + 'px'; b.style.height = Math.round(S.H * PXI * Z) + 'px';
  b.classList.toggle('check', S.gcol === 'check'); b.style.background = S.gcol === 'check' ? '' : S.gcol;
  $('dims').textContent = 'Max print area ' + S.W + '″ × ' + S.H + '″ · ' + areaLabel();
  $('areaTxt').innerHTML = 'Print area: <b>' + S.W + '″ wide × ' + S.H + '″ tall</b>' + (S.prod === 'apparel' && S.gar === 'hood' && S.pl === 'front' ? ' (above the pouch pocket)' : '') + '.';
  canvas.requestRenderAll();
}
window.addEventListener('resize', function(){ clearTimeout(fitView.t); fitView.t = setTimeout(fitView, 120); });

/* center guides + snapping */
canvas.on('after:render', function(e){
  if (EXPORTING || (!GUIDE.v && !GUIDE.h)) return;
  var c = e.ctx || canvas.contextContainer, w = canvas.getWidth(), h = canvas.getHeight();
  c.save(); c.strokeStyle = '#E11D48'; c.lineWidth = 1; c.setLineDash([5, 4]);
  if (GUIDE.v){ c.beginPath(); c.moveTo(w / 2 + .5, 0); c.lineTo(w / 2 + .5, h); c.stroke(); }
  if (GUIDE.h){ c.beginPath(); c.moveTo(0, h / 2 + .5); c.lineTo(w, h / 2 + .5); c.stroke(); }
  c.restore();
});
canvas.on('object:moving', function(e){
  var o = e.target, cp = o.getCenterPoint(), cx = S.W * PXI / 2, cy = S.H * PXI / 2, tol = 6 / Z;
  GUIDE.v = Math.abs(cp.x - cx) < tol; GUIDE.h = Math.abs(cp.y - cy) < tol;
  if (GUIDE.v || GUIDE.h){ o.setPositionByOrigin(new fabric.Point(GUIDE.v ? cx : cp.x, GUIDE.h ? cy : cp.y), 'center', 'center'); o.setCoords(); }
});
canvas.on('mouse:up', function(){ if (GUIDE.v || GUIDE.h){ GUIDE.v = GUIDE.h = false; canvas.requestRenderAll(); } });

/* ---------------- history + autosave ---------------- */
var HIST = [], HI = -1, LOCK = false, snapT = null;
function json(){ return JSON.stringify({v:1, S:{prod:S.prod, gar:S.gar, pl:S.pl, size:S.size, cw:S.cw, ch:S.ch, gcol:S.gcol}, c:canvas.toJSON(PROPS)}); }
function snap(now){
  if (LOCK) return;
  clearTimeout(snapT);
  var go = function(){ var j = json(); if (HIST[HI] === j) { refresh(); return; } HIST = HIST.slice(0, HI + 1); HIST.push(j); if (HIST.length > 40) HIST.shift(); HI = HIST.length - 1; prune(); persist(); refresh(); };
  if (now) go(); else snapT = setTimeout(go, 250);
}
function prune(){
  var keep = {}; HIST.forEach(function(j){ (j.match(/ttimg:[a-z0-9]+/g) || []).forEach(function(m){ keep[m.slice(6)] = 1; }); });
  canvas.getObjects().forEach(function(o){ if (o.ttRestore) keep[o.ttRestore] = 1; if (o._element && o._element.__ttid) keep[o._element.__ttid] = 1; });
  HIST.forEach(function(j){ (j.match(/"ttRestore":"([a-z0-9]+)"/g) || []).forEach(function(m){ keep[m.split('"')[3]] = 1; }); });
  Object.keys(IMG).forEach(function(id){ if (!keep[id]) { delete IMG[id]; delete BLOBS[id]; } });
}
function restore(j, cb){
  var d = typeof j === 'string' ? JSON.parse(j) : j; LOCK = true;
  if (d.S){ ['prod','gar','pl','size','cw','ch','gcol'].forEach(function(k){ if (d.S[k] != null) S[k] = d.S[k]; }); syncSizeUI(); fitView(); }
  var fams = {}; (d.c.objects || []).forEach(function walk(o){ if (o.fontFamily) fams[o.fontFamily] = 1; (o.objects || []).forEach(walk); });
  Promise.all(Object.keys(fams).map(function(f){ return loadFont(f); })).then(function(){
    canvas.loadFromJSON(d.c, function(){ try { canvas.getObjects().forEach(fixPath); canvas.renderAll(); } finally { LOCK = false; } refresh(); cb && cb(); }, function(src, o){ fixPath(o); });
  });
}
function fixPath(o){ if (o && isText(o) && o.path && !(o.path instanceof fabric.Path)){ o.path = null; if (o.curve) applyCurve(o); } if (o && o._objects) o._objects.forEach(fixPath); }
function undo(){ if (HI > 0){ HI--; restore(HIST[HI], persist); } }
function redo(){ if (HI < HIST.length - 1){ HI++; restore(HIST[HI], persist); } }
canvas.on('object:added', function(){ snap(); });
canvas.on('object:removed', function(){ snap(); });
canvas.on('object:modified', function(){ snap(); });
canvas.on('text:changed', function(){ snap(); });

/* keep the design when switching Command Center tabs (parent memory) and across reloads (IndexedDB) */
var BLOBS = {}, persistT = null;
function persist(){
  try { if (parent && parent !== window) parent.TTSTUDIO = {hist:HIST, hi:HI, imgs:IMG}; } catch(e){}
  clearTimeout(persistT); persistT = setTimeout(saveIDB, 1500);
}
function idb(){ return new Promise(function(res, rej){ var r = indexedDB.open('ttstudio', 1); r.onupgradeneeded = function(){ r.result.createObjectStore('kv'); }; r.onsuccess = function(){ res(r.result); }; r.onerror = function(){ rej(r.error); }; }); }
function idbPut(k, v){ return idb().then(function(db){ return new Promise(function(res, rej){ var t = db.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = function(){ res(); }; t.onerror = function(){ rej(t.error); }; }); }); }
function idbGet(k){ return idb().then(function(db){ return new Promise(function(res, rej){ var t = db.transaction('kv', 'readonly'), r = t.objectStore('kv').get(k); r.onsuccess = function(){ res(r.result); }; r.onerror = function(){ rej(r.error); }; }); }); }
function idbDel(k){ return idb().then(function(db){ return new Promise(function(res){ var t = db.transaction('kv', 'readwrite'); t.objectStore('kv').delete(k); t.oncomplete = function(){ res(); }; }); }); }
function blobOf(id){ if (BLOBS[id]) return Promise.resolve(BLOBS[id]); var c = IMG[id]; if (!c) return Promise.resolve(null); return new Promise(function(res){ c.toBlob(function(b){ BLOBS[id] = b; res(b); }, 'image/png'); }); }
function pack(j){
  var ids = {}; (j.match(/ttimg:[a-z0-9]+/g) || []).forEach(function(m){ ids[m.slice(6)] = 1; }); (j.match(/"ttRestore":"([a-z0-9]+)"/g) || []).forEach(function(m){ ids[m.split('"')[3]] = 1; });
  var out = {json:j, blobs:{}}; return Promise.all(Object.keys(ids).map(function(id){ return blobOf(id).then(function(b){ if (b) out.blobs[id] = b; }); })).then(function(){ return out; });
}
function unpack(p){
  var ids = Object.keys(p.blobs || {});
  return Promise.all(ids.map(function(id){ return createImageBitmap(p.blobs[id]).then(function(bm){ var c = mk(bm.width, bm.height); c.getContext('2d').drawImage(bm, 0, 0); c.__ttid = id; IMG[id] = c; BLOBS[id] = p.blobs[id]; }).catch(function(){}); })).then(function(){ return p.json; });
}
function saveIDB(){ if (HI < 0) return; pack(HIST[HI]).then(function(p){ return idbPut('autosave', p); }).catch(function(){}); }

/* ---------------- adding things ---------------- */
function center(){ return new fabric.Point(S.W * PXI / 2, S.H * PXI / 2); }
function place(o, opt){
  opt = opt || {};
  canvas.add(o);
  if (opt.at) o.setPositionByOrigin(opt.at, 'center', 'center'); else o.setPositionByOrigin(center(), 'center', 'center');
  o.setCoords(); if (!opt.noSelect) canvas.setActiveObject(o); canvas.requestRenderAll(); return o;
}
var NAMES = {};
function nm(base){ NAMES[base] = (NAMES[base] || 0) + 1; return base + (NAMES[base] > 1 ? ' ' + NAMES[base] : ''); }
function txt(t, o){
  o = o || {};
  var x = new fabric.IText(t, Object.assign({fontFamily:'Anton', fontSize:120, fill:INK(), textAlign:'center', originX:'left', originY:'top', paintFirst:'stroke', strokeLineJoin:'round', strokeWidth:0, stroke:null, charSpacing:0, lineHeight:1, curve:0, ttKind:'text', name:nm('Text')}, o));
  return x;
}
function fitW(o, w){ o.initDimensions && o.initDimensions(); var cur = o.getScaledWidth(); if (cur > 0){ var k = w / cur; o.set({fontSize: Math.max(4, o.fontSize * k)}); o.initDimensions && o.initDimensions(); if (o.curve) applyCurve(o); } return o; }
function addText(kind){
  var W = S.W * PXI, conf = {H:{t:'YOUR WORDS', f:'Anton', w:0.8}, S:{t:'Say what you want to say', f:'Montserrat', w:0.7, weight:700}, B:{t:'Small line of text', f:'Montserrat', w:0.45}, A:{t:'ARCHED TEXT', f:'Graduate', w:0.75, curve:30}}[kind];
  loadFont(conf.f, conf.weight).then(function(){
    var o = txt(conf.t, {fontFamily:conf.f, fontWeight:conf.weight || 400, name:nm(kind === 'A' ? 'Arched text' : 'Text')});
    fitW(o, W * conf.w); if (conf.curve){ o.curve = conf.curve; applyCurve(o); }
    place(o);
  });
}
/* arched text: text on a circular arc path whose length matches the text */
function applyCurve(o){
  var c = +o.curve || 0;
  if (!c){ if (o.path){ o.set('path', null); o.initDimensions(); } return; }
  if (/\n/.test(o.text)) o.set('text', o.text.replace(/\n+/g, ' '));
  if (o.warp === 'wave'){ var kw = o.getCenterPoint(); o.set('path', null); o.initDimensions();
    var Lw = o.calcTextWidth() * 1.03 + (o.charSpacing || 0) * o.fontSize / 1000 + 4, amp = Math.abs(c) / 100 * o.fontSize * 0.9, sg = c > 0 ? 1 : -1, X = Lw, N = 90;
    var wpts = function(X){ var a = []; for (var i = 0; i <= N; i++) a.push([X * i / N - X / 2, -sg * amp * Math.sin(i / N * 3 * Math.PI)]); return a; };
    for (var it = 0; it < 5; it++){ var pp = wpts(X), len = 0; for (var j = 1; j < pp.length; j++) len += Math.hypot(pp[j][0] - pp[j - 1][0], pp[j][1] - pp[j - 1][1]); X = X * Lw / len; }
    var wd = 'M ' + wpts(X).map(function(q){ return q[0].toFixed(2) + ' ' + q[1].toFixed(2); }).join(' L ');
    o.set({path:new fabric.Path(wd, {visible:false, fill:'', stroke:''}), pathSide:'left', pathAlign:'center', pathStartOffset:0}); o.initDimensions(); o.setCoords(); o.setPositionByOrigin(kw, 'center', 'center'); o.setCoords(); return; }
  var keep = o.getCenterPoint();
  o.set('path', null); o.initDimensions();
  var L = o.calcTextWidth() * 1.03 + (o.charSpacing || 0) * o.fontSize / 1000 + 4, A = Math.abs(c) / 100 * Math.PI * 1.9, R = L / A, h = A / 2, big = A > Math.PI ? 1 : 0, d;
  if (c > 0) d = 'M ' + (-R * Math.sin(h)).toFixed(2) + ' ' + (R - R * Math.cos(h)).toFixed(2) + ' A ' + R.toFixed(2) + ' ' + R.toFixed(2) + ' 0 ' + big + ' 1 ' + (R * Math.sin(h)).toFixed(2) + ' ' + (R - R * Math.cos(h)).toFixed(2);
  else d = 'M ' + (-R * Math.sin(h)).toFixed(2) + ' ' + (-(R - R * Math.cos(h))).toFixed(2) + ' A ' + R.toFixed(2) + ' ' + R.toFixed(2) + ' 0 ' + big + ' 0 ' + (R * Math.sin(h)).toFixed(2) + ' ' + (-(R - R * Math.cos(h))).toFixed(2);
  o.set({path: new fabric.Path(d, {visible:false, fill:'', stroke:''}), pathSide:'left', pathAlign:'center', pathStartOffset:0});
  o.initDimensions(); o.setCoords(); o.setPositionByOrigin(keep, 'center', 'center'); o.setCoords();
}
var ICONS = {
  cross:'M10 2h4v6h6v4h-6v10h-4V12H4V8h6z', crown:'M2 18h20v3H2zM2 6.5l5.2 4.3L12 3.5l4.8 7.3L22 6.5 20.2 16.6H3.8z', heart:'M12 21.3s-8.7-5.5-8.7-11.7A4.7 4.7 0 0 1 12 6.9a4.7 4.7 0 0 1 8.7 2.7c0 6.2-8.7 11.7-8.7 11.7z',
  star:'M12 1.8l3.1 6.6 7.2.9-5.3 4.9 1.4 7.1L12 17.7l-6.4 3.6 1.4-7.1-5.3-4.9 7.2-.9z', sparkle:'M12 1l2.3 8.7L23 12l-8.7 2.3L12 23l-2.3-8.7L1 12l8.7-2.3z', bolt:'M13.5 1L3.5 13.5h7L8.5 23l11-13.5h-7z',
  check:'M9 16.2l-4.2-4.2-1.4 1.4L9 19 21 7l-1.4-1.4z', diamond:'M12 1.5l10.5 10.5L12 22.5 1.5 12z', shield:'M12 1.5l8.5 3.2v6.3c0 5.3-3.6 9.9-8.5 11.5-4.9-1.6-8.5-6.2-8.5-11.5V4.7z',
  banner:'M1 6h22l-3.5 4.5L23 15H1l3.5-4.5z', arrow:'M3 10.5h13.2l-4.6-4.6 1.4-1.4L20 11.5l-7 7-1.4-1.4 4.6-4.6H3z', flame:'M12 1c1.3 3.6 6 6.1 6 11.6A6 6 0 0 1 6 12.6c0-2.6 1.4-4.3 2.6-5.8.4 2 1.4 3.2 2.6 3.7-.6-3.2.1-6.5.8-9.5z',
  music:'M9 3.5v11.1A3.6 3.6 0 1 0 11 18V8h7V3.5z', dove:'M2 13c3-1 5.5-.6 7.6.6L13 9.5c.6-2.8 2.7-4.6 5.3-4.6.8 0 1.4.5 1.7 1.1l2 .3-1.8 1.3c.1 4.9-3.2 9.6-9.1 10.8L8.3 22l-.7-3.4C4.8 17.8 2.7 15.8 2 13z',
  hands:'M11 3l-.9 9.2-2.6 3.3L6 21h5.2l.8-4.6zM13 3l.9 9.2 2.6 3.3L18 21h-5.2l-.8-4.6z', peace:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm-1 2.1V11L5.6 16.4A8 8 0 0 1 11 4.1zm2 0a8 8 0 0 1 5.4 12.3L13 11zm-2 9.7v6.1a8 8 0 0 1-4-1.6zm2 0l4 4.5a8 8 0 0 1-4 1.6z',
  basketball:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 2.1a8 8 0 0 1 6.9 6.9H13zm-2 0V11H4.1A8 8 0 0 1 11 4.1zM4.1 13H11v6.9A8 8 0 0 1 4.1 13zM13 19.9V13h6.9a8 8 0 0 1-6.9 6.9z', paw:'M12 11c3 0 6 3.8 6 6.3 0 2-1.6 2.7-3 2.7-1.2 0-2-.7-3-.7s-1.8.7-3 .7c-1.4 0-3-.7-3-2.7C6 14.8 9 11 12 11zM6 6.5a2 2.5 0 1 1 0 .01zM10 4a2 2.5 0 1 1 0 .01zM14 4a2 2.5 0 1 1 0 .01zM18 6.5a2 2.5 0 1 1 0 .01z',
  laurel:'M7 3c-3 3-4 7-2 11 1.5 3 4 5 7 6-2-2-4-4-5-7-1.5-3.3-1.2-6.6 0-10zm10 0c3 3 4 7 2 11-1.5 3-4 5-7 6 2-2 4-4 5-7 1.5-3.3 1.2-6.6 0-10z', sun:'M12 6.5a5.5 5.5 0 1 1 0 11 5.5 5.5 0 0 1 0-11zM11 0h2v4h-2zM11 20h2v4h-2zM0 11h4v2H0zM20 11h4v2h-4zM3.5 2.1l2.8 2.8-1.4 1.4-2.8-2.8zM17.7 17.7l2.8 2.8-1.4 1.4-2.8-2.8zM2.1 20.5l2.8-2.8 1.4 1.4-2.8 2.8zM17.7 6.3l2.8-2.8 1.4 1.4-2.8 2.8z'
};
function addIcon(k, opt){
  var p = new fabric.Path(ICONS[k], {fill: opt && opt.fill || (k === 'cross' || k === 'crown' || k === 'star' ? GOLD : INK()), stroke:null, strokeWidth:0, name:nm(k.charAt(0).toUpperCase() + k.slice(1)), ttKind:'shape'});
  var s = (opt && opt.size || S.W * PXI * 0.25) / Math.max(p.width, p.height); p.set({scaleX:s, scaleY:s});
  return place(p, opt);
}
function addShape(k){
  var W = S.W * PXI, o, ink = INK();
  if (k === 'line') o = new fabric.Rect({width:W * 0.6, height:Math.max(6, PXI * 0.06), fill:GOLD, name:nm('Line')});
  else if (k === 'dline') { var a = new fabric.Rect({width:W * 0.6, height:PXI * 0.05, fill:GOLD, top:0, left:0}), b = new fabric.Rect({width:W * 0.6, height:PXI * 0.05, fill:GOLD, top:PXI * 0.12, left:0}); o = new fabric.Group([a, b], {name:nm('Double line')}); }
  else if (k === 'rect') o = new fabric.Rect({width:W * 0.5, height:W * 0.3, fill:ink, rx:0, ry:0, name:nm('Rectangle')});
  else if (k === 'rframe') o = new fabric.Rect({width:W * 0.7, height:W * 0.45, fill:'', stroke:ink, strokeWidth:PXI * 0.1, rx:PXI * 0.2, ry:PXI * 0.2, strokeUniform:true, name:nm('Box frame')});
  else if (k === 'circle') o = new fabric.Circle({radius:W * 0.2, fill:ink, name:nm('Circle')});
  else if (k === 'ring') o = new fabric.Circle({radius:W * 0.32, fill:'', stroke:ink, strokeWidth:PXI * 0.12, strokeUniform:true, name:nm('Circle frame')});
  else if (k === 'tri') o = new fabric.Triangle({width:W * 0.35, height:W * 0.3, fill:ink, name:nm('Triangle')});
  else if (k === 'photo') { o = new fabric.Rect({width:W * 0.45, height:W * 0.55, fill:'#8f877d', stroke:GOLD, strokeWidth:PXI * 0.08, strokeUniform:true, name:nm('Photo spot (replace with a photo)')}); }
  o.ttKind = 'shape'; place(o);
}
function addImageCanvas(c, name, opt){
  opt = opt || {};
  var id = reg(c), im = new fabric.Image(c, {name:nm(name || 'Artwork'), ttKind:'image', ttDetail:opt.detail || 1, ttRestore:id});
  var maxW = S.W * PXI * (opt.fill || 0.8), maxH = S.H * PXI * (opt.fill || 0.8);
  var s = opt.inches ? (opt.inches * PXI / c.width) : Math.min(maxW / c.width, maxH / c.height);
  im.set({scaleX:s, scaleY:s}); place(im); return im;
}
function fileToCanvas(f){
  return new Promise(function(res, rej){
    var u = URL.createObjectURL(f), im = new Image();
    im.onload = function(){ var w = im.naturalWidth || 1200, h = im.naturalHeight || 1200;
      if (/svg/.test(f.type) && Math.max(w, h) < 3000){ var k0 = 3000 / Math.max(w, h); w *= k0; h *= k0; }
      var k = Math.min(1, 5000 / Math.max(w, h)), c = mk(w * k, h * k), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); res(c); };
    im.onerror = function(){ rej(new Error('That file could not be opened. Use PNG, JPG, WebP or SVG.')); }; im.src = u;
  });
}
function addFiles(files){
  [].slice.call(files || []).forEach(function(f){
    if (/svg/.test(f.type)){ var r = new FileReader(); r.onload = function(){ fabric.loadSVGFromString(r.result, function(objs, op){ if (!objs || !objs.length){ fileToCanvas(f).then(function(c){ addImageCanvas(c, f.name); }); return; } var g = fabric.util.groupSVGElements(objs, op); g.set({name:nm(f.name.replace(/\.[^.]+$/, '') || 'Vector art'), ttKind:'vector'}); var s = Math.min(S.W * PXI * 0.8 / g.width, S.H * PXI * 0.8 / g.height); g.set({scaleX:s, scaleY:s}); place(g); status('Added vector art (sharp at any size).'); }); }; r.readAsText(f); return; }
    fileToCanvas(f).then(function(c){ addImageCanvas(c, f.name.replace(/\.[^.]+$/, '')); status('Added ' + f.name + ' · ' + c.width + ' × ' + c.height + ' px. Check the Preflight panel for print quality.'); }).catch(function(e){ status(e.message, true); });
  });
}

/* ---------------- image tools (pixel level) ---------------- */
function idata(c){ return c.getContext('2d').getImageData(0, 0, c.width, c.height); }
function clone(c){ var o = mk(c.width, c.height); o.getContext('2d').drawImage(c, 0, 0); return o; }
function T_bg(c, mode, tol, seed, contiguous){
  c = clone(c); var g = c.getContext('2d'), W = c.width, H = c.height, im = g.getImageData(0, 0, W, H), d = im.data, tw = tol * tol * 3, ref;
  if (seed){ var si = (Math.round(seed.y) * W + Math.round(seed.x)) * 4; ref = [d[si], d[si + 1], d[si + 2]]; }
  else if (mode === 'white') ref = [255,255,255]; else if (mode === 'black') ref = [0,0,0];
  else { var cnt = {}, best = null, bn = 0, st = Math.max(1, Math.floor((W + H) / 600)); var add = function(x, y){ var i = (y * W + x) * 4; if (d[i + 3] < 20) return; var k = (d[i] >> 4) + ',' + (d[i + 1] >> 4) + ',' + (d[i + 2] >> 4); cnt[k] = (cnt[k] || 0) + 1; if (cnt[k] > bn){ bn = cnt[k]; best = [d[i], d[i + 1], d[i + 2]]; } };
    for (var x = 0; x < W; x += st){ add(x, 0); add(x, H - 1); } for (var y = 0; y < H; y += st){ add(0, y); add(W - 1, y); } if (!best) return c; ref = best; }
  var near = function(p){ var i = p * 4, a = d[i] - ref[0], b = d[i + 1] - ref[1], e = d[i + 2] - ref[2]; return a * a + b * b + e * e <= tw; };
  var gone = new Uint8Array(W * H);
  if (contiguous === false){ for (var p = 0; p < W * H; p++) if (d[p * 4 + 3] && near(p)){ gone[p] = 1; d[p * 4 + 3] = 0; } }
  else {
    var stk = new Int32Array(W * H), sp = 0, seen = new Uint8Array(W * H), push = function(p){ if (!seen[p]){ seen[p] = 1; if (d[p * 4 + 3] < 20 || near(p)) stk[sp++] = p; } };
    if (seed) push(Math.round(seed.y) * W + Math.round(seed.x)); else { for (var a1 = 0; a1 < W; a1++){ push(a1); push((H - 1) * W + a1); } for (var b1 = 0; b1 < H; b1++){ push(b1 * W); push(b1 * W + W - 1); } }
    while (sp){ var q = stk[--sp], qx = q % W; gone[q] = 1; d[q * 4 + 3] = 0; if (qx > 0) push(q - 1); if (qx < W - 1) push(q + 1); if (q >= W) push(q - W); if (q < W * H - W) push(q + W); }
  }
  for (var r = 0; r < W * H; r++){ if (gone[r] || !d[r * 4 + 3]) continue; var rx = r % W; if ((rx > 0 && gone[r - 1]) || (rx < W - 1 && gone[r + 1]) || (r >= W && gone[r - W]) || (r < W * H - W && gone[r + W])){ var i2 = r * 4, a2 = d[i2] - ref[0], b2 = d[i2 + 1] - ref[1], e2 = d[i2 + 2] - ref[2], dist = Math.sqrt(a2 * a2 + b2 * b2 + e2 * e2), t = Math.sqrt(tw); if (dist < t * 2.2) d[i2 + 3] = Math.round(d[i2 + 3] * clamp((dist - t) / (t * 1.2) + 0.2, 0, 1)); } }
  g.putImageData(im, 0, 0); return c;
}
function T_replace(c, seed, tol, rgb){ c = clone(c); var g = c.getContext('2d'), im = g.getImageData(0, 0, c.width, c.height), d = im.data, si = (Math.round(seed.y) * c.width + Math.round(seed.x)) * 4, ref = [d[si], d[si + 1], d[si + 2]], tw = tol * tol * 3;
  var lr = lum(ref) || 0.001;
  for (var i = 0; i < d.length; i += 4){ if (!d[i + 3]) continue; var a = d[i] - ref[0], b = d[i + 1] - ref[1], e = d[i + 2] - ref[2]; if (a * a + b * b + e * e <= tw){ var k = clamp(lum([d[i], d[i + 1], d[i + 2]]) / lr, 0.6, 1.4); d[i] = clamp(rgb[0] * k, 0, 255); d[i + 1] = clamp(rgb[1] * k, 0, 255); d[i + 2] = clamp(rgb[2] * k, 0, 255); } }
  g.putImageData(im, 0, 0); return c; }
function T_adjust(c, br, ct, sa){ c = clone(c); var g = c.getContext('2d'), im = g.getImageData(0, 0, c.width, c.height), d = im.data, f = (259 * (ct + 255)) / (255 * (259 - ct)), B = br * 2.55, K = 1 + sa / 100;
  for (var i = 0; i < d.length; i += 4){ if (!d[i + 3]) continue; var r = f * (d[i] - 128) + 128 + B, gg = f * (d[i + 1] - 128) + 128 + B, b = f * (d[i + 2] - 128) + 128 + B, gr = 0.299 * r + 0.587 * gg + 0.114 * b; d[i] = clamp(gr + (r - gr) * K, 0, 255); d[i + 1] = clamp(gr + (gg - gr) * K, 0, 255); d[i + 2] = clamp(gr + (b - gr) * K, 0, 255); }
  g.putImageData(im, 0, 0); return c; }
function T_map(c, fn){ c = clone(c); var g = c.getContext('2d'), im = g.getImageData(0, 0, c.width, c.height), d = im.data; for (var i = 0; i < d.length; i += 4){ if (d[i + 3]) fn(d, i); } g.putImageData(im, 0, 0); return c; }
function T_invert(c){ return T_map(c, function(d, i){ d[i] = 255 - d[i]; d[i + 1] = 255 - d[i + 1]; d[i + 2] = 255 - d[i + 2]; }); }
function T_gray(c){ return T_map(c, function(d, i){ var v = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]; d[i] = d[i + 1] = d[i + 2] = v; }); }
function T_one(c, rgb){ return T_map(c, function(d, i){ d[i] = rgb[0]; d[i + 1] = rgb[1]; d[i + 2] = rgb[2]; }); }
function T_line(c, t, rgb){ return T_map(c, function(d, i){ var v = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]; if (v < t){ d[i] = rgb[0]; d[i + 1] = rgb[1]; d[i + 2] = rgb[2]; d[i + 3] = 255; } else d[i + 3] = 0; }); }
function T_poster(c, n){ var st = 255 / (n - 1); return T_map(c, function(d, i){ d[i] = Math.round(d[i] / st) * st; d[i + 1] = Math.round(d[i + 1] / st) * st; d[i + 2] = Math.round(d[i + 2] / st) * st; }); }
function T_sharpen(c, k){ c = clone(c); var W = c.width, H = c.height, g = c.getContext('2d'), im = g.getImageData(0, 0, W, H), d = im.data, s = new Uint8ClampedArray(d);
  for (var y = 1; y < H - 1; y++) for (var x = 1; x < W - 1; x++){ var i = (y * W + x) * 4; if (!s[i + 3]) continue; for (var ch = 0; ch < 3; ch++){ d[i + ch] = s[i + ch] * (1 + 4 * k) - k * (s[i + ch - 4] + s[i + ch + 4] + s[i + ch - W * 4] + s[i + ch + W * 4]); } }
  g.putImageData(im, 0, 0); return c; }
function T_despeck(c){ c = clone(c); var g = c.getContext('2d'), W = c.width, H = c.height, im = g.getImageData(0, 0, W, H), d = im.data, N = W * H, seen = new Uint8Array(N), stk = new Int32Array(N), comp = new Int32Array(N), minA = Math.max(6, Math.round(N * 0.0002));
  for (var p = 0; p < N; p++){ if (seen[p] || d[p * 4 + 3] < 40) continue; var sp = 0, n = 0; stk[sp++] = p; seen[p] = 1;
    while (sp){ var q = stk[--sp], x = q % W; comp[n++] = q;
      if (x > 0 && !seen[q - 1] && d[(q - 1) * 4 + 3] >= 40){ seen[q - 1] = 1; stk[sp++] = q - 1; } if (x < W - 1 && !seen[q + 1] && d[(q + 1) * 4 + 3] >= 40){ seen[q + 1] = 1; stk[sp++] = q + 1; }
      if (q >= W && !seen[q - W] && d[(q - W) * 4 + 3] >= 40){ seen[q - W] = 1; stk[sp++] = q - W; } if (q < N - W && !seen[q + W] && d[(q + W) * 4 + 3] >= 40){ seen[q + W] = 1; stk[sp++] = q + W; } }
    if (n < minA) for (var k = 0; k < n; k++) d[comp[k] * 4 + 3] = 0; }
  g.putImageData(im, 0, 0); return c; }
function T_up(c){ var w = c.width * 2, h = c.height * 2, k = Math.min(1, 6000 / Math.max(w, h)); var o = mk(w * k, h * k), g = o.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, o.width, o.height); return {c:T_sharpen(o, 0.35), k:c.width / o.width}; }
function T_alphaMin(c, n){ c = clone(c); var W = c.width, H = c.height, g = c.getContext('2d'), im = g.getImageData(0, 0, W, H), d = im.data, a = new Uint8Array(W * H), b = new Uint8Array(W * H), i, x, y, k;
  for (i = 0; i < W * H; i++) a[i] = d[i * 4 + 3];
  for (y = 0; y < H; y++) for (x = 0; x < W; x++){ var m = 255; for (k = -n; k <= n; k++){ var xx = x + k; var v = xx < 0 || xx >= W ? 0 : a[y * W + xx]; if (v < m) m = v; } b[y * W + x] = m; }
  for (y = 0; y < H; y++) for (x = 0; x < W; x++){ var m2 = 255; for (k = -n; k <= n; k++){ var yy = y + k; var v2 = yy < 0 || yy >= H ? 0 : b[yy * W + x]; if (v2 < m2) m2 = v2; } d[(y * W + x) * 4 + 3] = Math.min(d[(y * W + x) * 4 + 3], m2); }
  g.putImageData(im, 0, 0); return c; }
function T_hard(c){ return T_mapA(c, function(a){ return a >= 128 ? 255 : 0; }); }
function T_mapA(c, fn){ c = clone(c); var g = c.getContext('2d'), im = g.getImageData(0, 0, c.width, c.height), d = im.data; for (var i = 3; i < d.length; i += 4) d[i] = fn(d[i]); g.putImageData(im, 0, 0); return c; }
function T_trim(c){ var W = c.width, H = c.height, d = idata(c).data, x0 = W, y0 = H, x1 = -1, y1 = -1; for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 8){ if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) return null; var o = mk(x1 - x0 + 1, y1 - y0 + 1); o.getContext('2d').drawImage(c, -x0, -y0); return {c:o, x:x0, y:y0}; }
function T_crop(c, t, r, b, l){ var x0 = Math.round(c.width * l / 100), x1 = Math.round(c.width * (1 - r / 100)), y0 = Math.round(c.height * t / 100), y1 = Math.round(c.height * (1 - b / 100)); if (x1 - x0 < 4 || y1 - y0 < 4) return null; var o = mk(x1 - x0, y1 - y0); o.getContext('2d').drawImage(c, -x0, -y0); return {c:o, x:x0, y:y0}; }
function T_outline(c, w, hex){ w = Math.max(1, Math.round(w)); var tint = mk(c.width, c.height), tg = tint.getContext('2d'); tg.drawImage(c, 0, 0); tg.globalCompositeOperation = 'source-in'; tg.fillStyle = hex; tg.fillRect(0, 0, tint.width, tint.height);
  var out = mk(c.width + 2 * w, c.height + 2 * w), g = out.getContext('2d');
  for (var ring = 1; ring <= 4; ring++){ var rr = w * ring / 4, n = Math.max(12, Math.min(96, Math.round(rr * 3))); for (var a = 0; a < n; a++){ var th = a / n * Math.PI * 2; g.drawImage(tint, w + Math.cos(th) * rr, w + Math.sin(th) * rr); } }
  out = T_hard(out); out.getContext('2d').drawImage(c, w, w); return {c:out, x:-w, y:-w}; }

/* swap an image layer's pixels, keeping it in place (region = where the new pixels start inside the old ones) */
function swap(o, nc, opt){
  opt = opt || {};
  var M = o.calcTransformMatrix(), ow = o.width, oh = o.height, k = opt.k || 1;
  var rx = opt.x || 0, ry = opt.y || 0, nwOld = nc.width * k, nhOld = nc.height * k;
  var lc = new fabric.Point(rx + nwOld / 2 - ow / 2, ry + nhOld / 2 - oh / 2), cp = fabric.util.transformPoint(lc, M);
  reg(nc); o.setElement(nc); o.set({width:nc.width, height:nc.height, cropX:0, cropY:0, scaleX:o.scaleX * k, scaleY:o.scaleY * k});
  if (opt.detail) o.ttDetail = (o.ttDetail || 1) * opt.detail;
  if (opt.newRestore) o.ttRestore = nc.__ttid;
  o.setPositionByOrigin(cp, 'center', 'center'); o.setCoords(); o.dirty = true; canvas.requestRenderAll(); snap(true);
}
function selImg(){ var o = canvas.getActiveObject(); return o && o.type === 'image' ? o : null; }
function run(label, fn){ var o = selImg(); if (!o) return; status(label + '…'); setTimeout(function(){ try { fn(o, o._element); status(label + ': done. Undo if you don’t like it.'); } catch(e){ status('Could not ' + label.toLowerCase() + ' (' + e.message + ').', true); } }, 20); }

/* modes: pick a color on the art, eraser / restore brush */
var MODE = null;
function setMode(m, txt){
  MODE = m; $('modebar').classList.toggle('on', !!m); $('modeTxt').textContent = txt || '';
  canvas.selection = !m; canvas.defaultCursor = m ? 'crosshair' : 'default'; canvas.hoverCursor = m ? 'crosshair' : 'move';
  if (m) canvas.discardActiveObject();
  canvas.getObjects().forEach(function(o){ if (m){ if (o._wasSel === undefined){ o._wasSel = o.selectable; o._wasLk = [o.lockMovementX, o.lockMovementY]; } o.selectable = false; o.lockMovementX = o.lockMovementY = true; o.evented = m.obj === o; } else if (o._wasSel !== undefined){ o.selectable = o._wasSel; o.lockMovementX = o._wasLk[0]; o.lockMovementY = o._wasLk[1]; o.evented = true; delete o._wasSel; delete o._wasLk; } });
  if (!m) { canvas.requestRenderAll(); refresh(); }
}
$('modeDone').onclick = function(){ var o = MODE && MODE.obj; setMode(null); if (o) { canvas.setActiveObject(o); refresh(); } };
function imgPt(o, e){ var p = canvas.getPointer(e), m = fabric.util.invertTransform(o.calcTransformMatrix()), lp = fabric.util.transformPoint(new fabric.Point(p.x, p.y), m); return {x: lp.x + o.width / 2, y: lp.y + o.height / 2}; }
var BR = {down:false, c:null};
canvas.on('mouse:down', function(ev){
  if (!MODE) return; var o = MODE.obj, pt = imgPt(o, ev.e);
  if (MODE.kind === 'pick'){
    if (pt.x < 0 || pt.y < 0 || pt.x >= o.width || pt.y >= o.height){ status('Click on the artwork itself.', true); return; }
    var el = o._element;
    if (MODE.op === 'remove') swap(o, T_bg(el, 'seed', MODE.tol, pt, MODE.contig));
    else if (MODE.op === 'replace') swap(o, T_replace(el, pt, MODE.tol, hexRgb(MODE.color)));
    else if (MODE.op === 'eyedrop'){ var d = el.getContext('2d').getImageData(Math.round(pt.x), Math.round(pt.y), 1, 1).data; MODE.cb(rgbHex([d[0], d[1], d[2]])); setMode(null); canvas.setActiveObject(o); refresh(); }
    return;
  }
  if (MODE.kind === 'brush'){ BR.down = true; BR.c = clone(o._element); reg(BR.c); o.setElement(BR.c); o.set({width:BR.c.width, height:BR.c.height}); paint(o, pt); }
});
canvas.on('mouse:move', function(ev){ if (MODE && MODE.kind === 'brush' && BR.down) paint(MODE.obj, imgPt(MODE.obj, ev.e)); });
canvas.on('mouse:up', function(){ if (MODE && MODE.kind === 'brush' && BR.down){ BR.down = false; BR.last = null; snap(true); } });
function paint(o, pt){
  var g = BR.c.getContext('2d'), r = MODE.size / (o.scaleX * Z), last = BR.last || pt, steps = Math.max(1, Math.ceil(Math.hypot(pt.x - last.x, pt.y - last.y) / (r / 3)));
  for (var s = 1; s <= steps; s++){ var x = last.x + (pt.x - last.x) * s / steps, y = last.y + (pt.y - last.y) * s / steps;
    g.save(); g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2);
    if (MODE.op === 'erase'){ g.globalCompositeOperation = 'destination-out'; g.fill(); }
    else { var src = IMG[o.ttRestore]; if (src && src.width === BR.c.width && src.height === BR.c.height){ g.clip(); g.clearRect(x - r - 1, y - r - 1, 2 * r + 2, 2 * r + 2); g.drawImage(src, 0, 0); } }
    g.restore(); }
  BR.last = pt; o.dirty = true; canvas.requestRenderAll();
}

/* ---------------- properties panel ---------------- */
function inches(px){ return Math.round(px / PXI * 100) / 100; }
function sel(){ return canvas.getActiveObject(); }
function isText(o){ return o && (o.type === 'i-text' || o.type === 'textbox' || o.type === 'text'); }
function colorOf(f){ return typeof f === 'string' && /^#/.test(f) ? (f.length === 4 ? '#' + f[1] + f[1] + f[2] + f[2] + f[3] + f[3] : f.slice(0, 7)) : (f && f.colorStops ? f.colorStops[0].color : '#000000'); }
function H(){ return [].join.call(arguments, ''); }
function rng(id, label, v, min, max, step, unit){ return '<label class="f" for="' + id + '">' + label + ' <span id="' + id + 'V" style="text-transform:none">' + v + (unit || '') + '</span></label><input type="range" id="' + id + '" min="' + min + '" max="' + max + '" step="' + (step || 1) + '" value="' + v + '">'; }
function refresh(){ drawProps(); drawLayers(); quickCheck(); var o = sel(); $('grp').textContent = o && o.type === 'group' ? 'Ungroup' : 'Group'; $('undo').disabled = HI <= 0; $('redo').disabled = HI >= HIST.length - 1; }
function drawProps(){
  var o = sel(), b = $('propBody');
  if (MODE){ b.innerHTML = '<span class="hint">Finish the current tool (Done, at the top of the design) to edit other settings.</span>'; return; }
  if (!o){ b.innerHTML = '<span class="hint">Click something on the design to edit it, or add text, shapes, templates or artwork from the left.</span>'; return; }
  var h = '';
  if (o.type === 'activeSelection'){ b.innerHTML = '<span class="hint">' + o.size() + ' items selected. Use Group to keep them together, or the align buttons above.</span>'; return; }
  if (isText(o)) h += textProps(o);
  else if (o.type === 'image') h += imgProps(o);
  else h += shapeProps(o);
  h += commonProps(o);
  b.innerHTML = h; bindProps(o);
}
function textProps(o){
  var fill = colorOf(o.fill), grad = o.fill && o.fill.colorStops, fopts = FONTS.map(function(f){ return '<option' + (o.fontFamily === f ? ' selected' : '') + ' style="font-family:\'' + f + '\'">' + f + '</option>'; }).join('');
  return H('<label class="f" for="tTxt">Words</label><textarea id="tTxt" spellcheck="true" lang="en-US">', esc(o.text), '</textarea>',
    '<div class="row" style="margin-top:4px"><button class="btn sm" id="tUp">ABC</button><button class="btn sm" id="tTitle">Abc</button><button class="btn sm" id="tLow">abc</button></div>',
    '<label class="f" for="tFont">Font</label><select id="tFont">', fopts, '</select>',
    '<div class="grid3" style="margin-top:6px"><button class="btn sm' + (+o.fontWeight >= 700 || o.fontWeight === 'bold' ? ' on' : '') + '" id="tB"><b>B</b></button><button class="btn sm' + (o.fontStyle === 'italic' ? ' on' : '') + '" id="tI"><i>I</i></button><select id="tAl"><option value="left"' + (o.textAlign === 'left' ? ' selected' : '') + '>Left</option><option value="center"' + (o.textAlign === 'center' ? ' selected' : '') + '>Center</option><option value="right"' + (o.textAlign === 'right' ? ' selected' : '') + '>Right</option></select></div>',
    '<div class="grid2"><div><label class="f" for="tFill">Color</label><input type="color" id="tFill" value="', fill, '"></div><div><label class="f" for="tFill2">Gradient to</label><div class="row"><input type="checkbox" id="tGrad" style="flex:0 0 auto"', grad ? ' checked' : '', '><input type="color" id="tFill2" value="', grad ? colorOf(o.fill.colorStops[1].color) : '#E8C473', '"></div></div></div>',
    '<div class="grid4" style="margin-top:6px">', ['#F5EBDA','#1C1815','#C9A24E','#FFFFFF','#B3202A','#2347A6','#15803D','#E8C473'].map(function(c){ return '<button class="btn sm sw" data-c="' + c + '" style="background:' + c + ';height:22px" title="' + c + '"></button>'; }).join(''), '</div>',
    '<label class="f" for="tWarp">Text shape</label><div class="seg" id="tWarp"><button data-v="none" aria-pressed="' + (!o.curve) + '">Straight</button><button data-v="arch" aria-pressed="' + (!!o.curve && o.warp !== 'wave') + '">Arch / circle</button><button data-v="wave" aria-pressed="' + (!!o.curve && o.warp === 'wave') + '">Wave</button></div>',
    rng('tCurve', o.warp === 'wave' ? 'Wave height' : 'Arch amount', o.curve || 0, -100, 100, 1, ''),
    '<div class="hint">' + (o.warp === 'wave' ? 'Right = wave starts up, left = starts down.' : 'Right = arch up (top of a badge). Left = smile (bottom of a badge). All the way = full circle.') + '</div>',
    rng('tSp', 'Letter spacing', o.charSpacing || 0, -100, 800, 10, ''),
    rng('tLh', 'Line spacing', (o.lineHeight || 1).toFixed(2), 0.6, 2, 0.02, ''),
    '<div class="sect"><b>Outline</b><div class="grid2">', rng('tSw', 'Thickness', +(o.stroke ? (o.strokeWidth || 0) / PXI : 0).toFixed(2), 0, 0.5, 0.01, '″'), '<div><label class="f" for="tSc">Color</label><input type="color" id="tSc" value="', colorOf(o.stroke || '#C9A24E'), '"></div></div></div>',
    '<div class="sect"><b>Shadow</b> <span class="hint">(solid, prints clean)</span><div class="grid2">', rng('tSh', 'Offset', o.shadow ? +(o.shadow.offsetX / PXI).toFixed(2) : 0, 0, 0.4, 0.01, '″'), '<div><label class="f" for="tShc">Color</label><input type="color" id="tShc" value="', colorOf(o.shadow ? o.shadow.color : '#C9A24E'), '"></div></div></div>');
}
function shapeProps(o){
  var f = o.type === 'group' ? null : o.fill, hasFill = f && f !== '' && f !== 'transparent';
  return H(o.type === 'group' ? '<div class="hint">Group or vector art. Recolor sets every part to one color.</div><label class="f" for="gCol">Recolor all</label><input type="color" id="gCol" value="' + colorOf((o.getObjects()[0] || {}).fill || '#000000') + '">' :
    '<div class="grid2"><div><label class="f" for="sFill">Fill</label><div class="row"><input type="checkbox" id="sHasFill" style="flex:0 0 auto"' + (hasFill ? ' checked' : '') + '><input type="color" id="sFill" value="' + colorOf(hasFill ? f : '#C9A24E') + '"></div></div><div><label class="f" for="sStroke">Border</label><input type="color" id="sStroke" value="' + colorOf(o.stroke || '#C9A24E') + '"></div></div>' +
    rng('sSw', 'Border thickness', +((o.stroke ? o.strokeWidth : 0) * (o.strokeUniform ? 1 : o.scaleX) / PXI).toFixed(2), 0, 0.6, 0.01, '″') +
    (o.ttEl && o.ttOpt && o.ttOpt.n ? rng('eN', 'Count (rays, points, leaves, dots)', o.ttOpt.n, 3, 60, 1, '') : '') + (o.ttEl && o.ttOpt && o.ttOpt.seed ? '<button class="btn sm full" id="eSeed" style="margin-top:6px">🎲 Shuffle the pattern</button>' : '') + (o.type === 'rect' ? rng('sRx', 'Rounded corners', +((o.rx || 0) / PXI).toFixed(2), 0, 2, 0.05, '″') : '') +
    '<div class="grid4" style="margin-top:6px">' + ['#F5EBDA','#1C1815','#C9A24E','#FFFFFF','#B3202A','#2347A6','#15803D','#E8C473'].map(function(c){ return '<button class="btn sm sw" data-c="' + c + '" style="background:' + c + ';height:22px"></button>'; }).join('') + '</div>');
}
function imgProps(o){
  var dpi = effDpi(o), cls = dpi >= 250 ? 'ok' : dpi >= 150 ? 'warn' : 'bad';
  return H('<div class="score ', cls, '">', dpi, ' DPI at this size · ', cls === 'ok' ? 'prints sharp' : cls === 'warn' ? 'a little soft up close' : 'too low: will print blurry', '</div>',
    '<div class="hint">', o._element.width, ' × ', o._element.height, ' px · printing ', inches(o.getScaledWidth()), '″ × ', inches(o.getScaledHeight()), '″', (o.ttDetail && o.ttDetail < 1 ? ' · upscaled (quality grade uses the original detail)' : ''), '</div>',
    '<div class="sect"><b>Ink color</b> <span class="hint">(one tap changes the color of the whole artwork, texture stays)</span><div class="grid4" style="margin-top:6px">' + ['#FFFFFF','#F5EBDA','#1C1815','#000000','#C9A24E','#E8C473','#B3202A','#2347A6'].map(function(c){ return '<button class="btn sm isw" data-c="' + c + '" title="' + c + '" style="background:' + c + ';height:26px;box-shadow:inset 0 0 0 1.5px #C9A24E"></button>'; }).join('') + '</div></div>',
    '<div class="sect"><b>Remove background</b><div class="grid3" style="margin-top:6px"><button class="btn sm" data-bg="auto">Auto</button><button class="btn sm" data-bg="white">White</button><button class="btn sm" data-bg="black">Black</button></div>',
    rng('iTol', 'Strength', BGTOL, 4, 90, 1, ''),
    '<div class="grid2" style="margin-top:6px"><button class="btn sm" id="iPick">🎯 Click a color to remove</button><button class="btn sm" id="iRep">🎨 Replace a color</button></div>',
    '<label class="ck" style="font-size:12px"><input type="checkbox" id="iContig"', CONTIG ? ' checked' : '', '> Only connected areas (uncheck to remove that color everywhere, like inside letters)</label>',
    '<div class="row" style="margin-top:4px"><span class="hint" style="flex:0 0 auto">New color for Replace</span><input type="color" id="iRepC" value="', REPC, '"></div></div>',
    '<div class="sect"><b>Brush</b><div class="grid2" style="margin-top:6px"><button class="btn sm" id="iErase">🧽 Eraser</button><button class="btn sm" id="iRestore">🖌 Restore</button></div>', rng('iBr', 'Brush size', BRSZ, 4, 80, 1, ' px'), '</div>',
    '<div class="sect"><b>Fix &amp; clean up</b><div class="grid2" style="margin-top:6px">',
    '<button class="btn sm" data-t="despeck">Remove specks</button><button class="btn sm" data-t="choke">Clean edge halo</button>',
    '<button class="btn sm" data-t="hard">Hard edges (DTF)</button><button class="btn sm" data-t="sharpen">Sharpen</button>',
    '<button class="btn sm" data-t="up">2× upscale</button><button class="btn sm" data-t="trim">Trim empty space</button>',
    '</div></div>',
    '<div class="sect"><b>Color</b><div class="grid2" style="margin-top:6px">',
    '<button class="btn sm" data-t="invert">Invert (dark ↔ light)</button><button class="btn sm" data-t="gray">Black &amp; white</button>',
    '<button class="btn sm" data-t="poster">Fewer colors</button><button class="btn sm" data-t="line">Line art (keep dark)</button>',
    '<button class="btn sm" data-t="one">One color →</button><input type="color" id="iOneC" value="', REPC, '">',
    '</div>', rng('iBrt', 'Brightness', 0, -100, 100, 1, ''), rng('iCon', 'Contrast', 0, -100, 100, 1, ''), rng('iSat', 'Color strength', 0, -100, 100, 1, ''),
    '<button class="btn sm full" id="iAdj" style="margin-top:6px">Apply brightness / contrast / color</button></div>',
    '<div class="sect"><b>Crop</b><div class="grid2">', rng('cT', 'Top', 0, 0, 45, 1, '%'), rng('cB', 'Bottom', 0, 0, 45, 1, '%'), rng('cL', 'Left', 0, 0, 45, 1, '%'), rng('cR', 'Right', 0, 0, 45, 1, '%'), '</div><button class="btn sm full" id="iCrop" style="margin-top:6px">Apply crop</button></div>',
    '<div class="sect"><b>Sticker outline</b><div class="grid2">', rng('iOw', 'Width', 0.1, 0.02, 0.5, 0.01, '″'), '<div><label class="f" for="iOc">Color</label><input type="color" id="iOc" value="#FFFFFF"></div></div><button class="btn sm full" id="iOut" style="margin-top:6px">Add outline around the art</button></div>',
    '<div class="sect"><button class="btn sm full" id="iReset">Reset to the original upload</button></div>');
}
function commonProps(o){
  var w = inches(o.getScaledWidth()), h = inches(o.getScaledHeight());
  return H('<div class="sect"><b>Size &amp; position</b><div class="grid2"><div><label class="f" for="pW">Width (in)</label><input type="number" id="pW" step="0.1" min="0.1" value="', w, '"></div><div><label class="f" for="pH">Height (in)</label><input type="number" id="pH" step="0.1" min="0.1" value="', h, '"></div></div>',
    rng('pRot', 'Rotate', Math.round(o.angle || 0), -180, 180, 1, '°'),
    '<div class="grid4" style="margin-top:6px"><button class="btn sm" id="pFx" title="Flip left-right">⇋</button><button class="btn sm" id="pFy" title="Flip up-down">⇵</button><button class="btn sm" id="pFwd" title="Bring forward">▲</button><button class="btn sm" id="pBack" title="Send backward">▼</button></div>',
    '<div class="grid2" style="margin-top:6px"><button class="btn sm" id="pLock">', o.ttLocked ? '🔓 Unlock' : '🔒 Lock', '</button><input type="text" id="pName" value="', esc(o.name || ''), '" title="Layer name"></div></div>');
}
var BGTOL = 40, CONTIG = true, REPC = '#C9A24E', BRSZ = 22;
function on(id, ev, fn){ var e = $(id); if (e) e.addEventListener(ev, fn); }
function setT(o, k, v){ o.set(k, v); if (o.curve && ['text','fontFamily','fontSize','charSpacing','fontWeight','fontStyle'].indexOf(k) > -1) applyCurve(o); o.setCoords(); canvas.requestRenderAll(); snap(); }
function grad(c1, c2){ return new fabric.Gradient({type:'linear', gradientUnits:'percentage', coords:{x1:0, y1:0, x2:0, y2:1}, colorStops:[{offset:0, color:c1}, {offset:1, color:c2}]}); }
function rv(id, unit){ var e = $(id), v = $(id + 'V'); if (e && v) e.addEventListener('input', function(){ v.textContent = e.value + (unit || ''); }); }
function bindProps(o){
  ['tCurve','tSp','tLh','pRot','iTol','iBr','iBrt','iCon','iSat'].forEach(function(id){ rv(id, id === 'pRot' ? '°' : ''); }); ['tSw','tSh','sSw','sRx','iOw'].forEach(function(id){ rv(id, '″'); }); ['cT','cB','cL','cR'].forEach(function(id){ rv(id, '%'); });
  if (isText(o)){
    on('tTxt', 'input', function(){ setT(o, 'text', this.value); });
    on('tUp', 'click', function(){ setT(o, 'text', o.text.toUpperCase()); drawProps(); });
    on('tLow', 'click', function(){ setT(o, 'text', o.text.toLowerCase()); drawProps(); });
    on('tTitle', 'click', function(){ setT(o, 'text', o.text.toLowerCase().replace(/(^|\s)\S/g, function(m){ return m.toUpperCase(); })); drawProps(); });
    on('tFont', 'change', function(){ var f = this.value; loadFont(f, o.fontWeight, o.fontStyle).then(function(){ setT(o, 'fontFamily', f); }); });
    on('tB', 'click', function(){ var b = +o.fontWeight >= 700 || o.fontWeight === 'bold'; loadFont(o.fontFamily, b ? 400 : 700).then(function(){ setT(o, 'fontWeight', b ? 400 : 700); drawProps(); }); });
    on('tI', 'click', function(){ var it = o.fontStyle === 'italic'; loadFont(o.fontFamily, o.fontWeight, it ? 'normal' : 'italic').then(function(){ setT(o, 'fontStyle', it ? 'normal' : 'italic'); drawProps(); }); });
    on('tAl', 'change', function(){ setT(o, 'textAlign', this.value); });
    var fillNow = function(){ var c1 = $('tFill').value; setT(o, 'fill', $('tGrad').checked ? grad(c1, $('tFill2').value) : c1); };
    on('tFill', 'input', fillNow); on('tFill2', 'input', fillNow); on('tGrad', 'change', fillNow);
    on('tCurve', 'change', function(){ o.curve = +this.value; if (o.curve && !o.warp) o.warp = 'arch'; applyCurve(o); canvas.requestRenderAll(); snap(); drawProps(); });
    on('tWarp', 'click', function(e){ var b = e.target.closest('button'); if (!b) return; var v = b.dataset.v; if (v === 'none'){ o.curve = 0; } else { o.warp = v; if (!o.curve) o.curve = v === 'wave' ? 40 : 30; } applyCurve(o); canvas.requestRenderAll(); snap(); drawProps(); });
    on('tSp', 'change', function(){ setT(o, 'charSpacing', +this.value); });
    on('tLh', 'change', function(){ setT(o, 'lineHeight', +this.value); });
    var strokeNow = function(){ var w = +$('tSw').value * PXI / (o.scaleX || 1); o.set({stroke: w ? $('tSc').value : null, strokeWidth: w, paintFirst:'stroke', strokeLineJoin:'round'}); if (o.curve) applyCurve(o); canvas.requestRenderAll(); snap(); };
    on('tSw', 'change', strokeNow); on('tSc', 'input', strokeNow);
    var shNow = function(){ var v = +$('tSh').value * PXI; o.set('shadow', v ? new fabric.Shadow({color:$('tShc').value, offsetX:v, offsetY:v, blur:0}) : null); canvas.requestRenderAll(); snap(); };
    on('tSh', 'change', shNow); on('tShc', 'input', shNow);
  } else if (o.type === 'image'){
    on('iTol', 'change', function(){ BGTOL = +this.value; });
    on('iContig', 'change', function(){ CONTIG = this.checked; });
    on('iRepC', 'input', function(){ REPC = this.value; }); on('iOneC', 'input', function(){ REPC = this.value; });
    on('iBr', 'change', function(){ BRSZ = +this.value; if (MODE && MODE.kind === 'brush') MODE.size = BRSZ; });
    document.querySelectorAll('#propBody [data-bg]').forEach(function(b){ b.onclick = function(){ var m = b.dataset.bg; run('Remove background', function(o2, el){ swap(o2, T_bg(el, m, BGTOL, null, true)); }); }; });
    on('iPick', 'click', function(){ setMode({kind:'pick', op:'remove', obj:o, tol:BGTOL, contig:CONTIG}, 'Click the color to remove from the art (click again for more)'); });
    on('iRep', 'click', function(){ setMode({kind:'pick', op:'replace', obj:o, tol:BGTOL, color:REPC}, 'Click the color you want to change to ' + REPC); });
    on('iErase', 'click', function(){ setMode({kind:'brush', op:'erase', obj:o, size:BRSZ}, 'Eraser: drag over the parts to remove'); });
    on('iRestore', 'click', function(){ setMode({kind:'brush', op:'restore', obj:o, size:BRSZ}, 'Restore: drag to bring back parts of the original'); });
    document.querySelectorAll('#propBody [data-t]').forEach(function(b){ b.onclick = function(){ var t = b.dataset.t; run(b.textContent.replace(/\s*→$/, ''), function(o2, el){
      if (t === 'despeck') swap(o2, T_despeck(el)); else if (t === 'choke') swap(o2, T_alphaMin(T_mapA(el, function(a){ return a < 40 ? 0 : a; }), 1));
      else if (t === 'hard') swap(o2, T_hard(el)); else if (t === 'sharpen') swap(o2, T_sharpen(el, 0.5));
      else if (t === 'up'){ var u = T_up(el); swap(o2, u.c, {k:u.k, detail:u.k, newRestore:true}); }
      else if (t === 'trim'){ var tr = T_trim(el); if (tr) swap(o2, tr.c, {x:tr.x, y:tr.y, newRestore:true}); }
      else if (t === 'invert') swap(o2, T_invert(el)); else if (t === 'gray') swap(o2, T_gray(el));
      else if (t === 'poster') swap(o2, T_poster(el, 4)); else if (t === 'line') swap(o2, T_line(el, 128, hexRgb(inkLight() ? '#FFFFFF' : '#000000')));
      else if (t === 'one') swap(o2, T_one(el, hexRgb($('iOneC').value)));
    }); }; });
    on('iAdj', 'click', function(){ var br = +$('iBrt').value, ct = +$('iCon').value, sa = +$('iSat').value; run('Adjust', function(o2, el){ swap(o2, T_adjust(el, br, ct, sa)); }); });
    on('iCrop', 'click', function(){ var t = +$('cT').value, r = +$('cR').value, b = +$('cB').value, l = +$('cL').value; run('Crop', function(o2, el){ var cr = T_crop(el, t, r, b, l); if (cr) swap(o2, cr.c, {x:cr.x, y:cr.y, newRestore:true}); }); });
    on('iOut', 'click', function(){ var w = +$('iOw').value * PXI / o.scaleX, c = $('iOc').value; run('Outline', function(o2, el){ var r = T_outline(el, w, c); swap(o2, r.c, {x:r.x, y:r.y, newRestore:true}); }); });
    document.querySelectorAll('#propBody .isw').forEach(function(b){ b.onclick = function(){ var c = b.dataset.c; run('Ink color', function(o2, el){ swap(o2, T_one(el, hexRgb(c))); }); }; });
    on('iReset', 'click', function(){ var first = o.ttOrig || o.ttRestore, src = IMG[first]; if (src) run('Reset', function(o2){ swap(o2, clone(src)); }); });
  } else {
    var fillNow2 = function(){ o.set('fill', $('sHasFill') && $('sHasFill').checked ? $('sFill').value : ''); canvas.requestRenderAll(); snap(); };
    on('sFill', 'input', fillNow2); on('sHasFill', 'change', fillNow2);
    on('sStroke', 'input', function(){ o.set('stroke', this.value); if (!o.strokeWidth) o.set('strokeWidth', 0.05 * PXI); canvas.requestRenderAll(); snap(); });
    on('sSw', 'change', function(){ var w = +this.value * PXI; o.set({strokeUniform:true, strokeWidth:w, stroke: w ? (o.stroke || $('sStroke').value) : null}); canvas.requestRenderAll(); snap(); });
    on('sRx', 'change', function(){ var r = +this.value * PXI / (o.scaleX || 1); o.set({rx:r, ry:r}); canvas.requestRenderAll(); snap(); });
    rv('eN', ''); on('eN', 'change', function(){ regenElement(o, Object.assign({}, o.ttOpt, {n:+this.value})); });
    on('eSeed', 'click', function(){ regenElement(o, Object.assign({}, o.ttOpt, {seed:Math.floor(Math.random() * 9999)})); });
    on('gCol', 'input', function(){ var c = this.value; o.getObjects().forEach(function(x){ if (x.fill && x.fill !== 'none') x.set('fill', c); if (x.stroke && x.stroke !== 'none') x.set('stroke', c); }); o.dirty = true; canvas.requestRenderAll(); snap(); });
  }
  document.querySelectorAll('#propBody .sw').forEach(function(b){ b.onclick = function(){ var c = b.dataset.c; if (isText(o)) { setT(o, 'fill', c); } else if (o.type === 'group'){ o.getObjects().forEach(function(x){ if (x.fill) x.set('fill', c); }); o.dirty = true; canvas.requestRenderAll(); snap(); } else { o.set('fill', c); canvas.requestRenderAll(); snap(); } drawProps(); }; });
  on('pW', 'change', function(){ var w = +this.value; if (w > 0){ var k = w * PXI / o.getScaledWidth(); var cp = o.getCenterPoint(); o.set({scaleX:o.scaleX * k, scaleY:o.scaleY * k}); o.setPositionByOrigin(cp, 'center', 'center'); o.setCoords(); canvas.requestRenderAll(); snap(); drawProps(); } });
  on('pH', 'change', function(){ var h = +this.value; if (h > 0){ var k = h * PXI / o.getScaledHeight(); var cp = o.getCenterPoint(); o.set({scaleX:o.scaleX * k, scaleY:o.scaleY * k}); o.setPositionByOrigin(cp, 'center', 'center'); o.setCoords(); canvas.requestRenderAll(); snap(); drawProps(); } });
  on('pRot', 'change', function(){ o.rotate(+this.value); o.setCoords(); canvas.requestRenderAll(); snap(); });
  on('pFx', 'click', function(){ o.set('flipX', !o.flipX); canvas.requestRenderAll(); snap(); });
  on('pFy', 'click', function(){ o.set('flipY', !o.flipY); canvas.requestRenderAll(); snap(); });
  on('pFwd', 'click', function(){ canvas.bringForward(o); snap(); });
  on('pBack', 'click', function(){ canvas.sendBackwards(o); snap(); });
  on('pLock', 'click', function(){ lockObj(o, !o.ttLocked); drawProps(); });
  on('pName', 'change', function(){ o.name = this.value; snap(); });
}
function lockObj(o, l){ o.ttLocked = l; o.set({lockMovementX:l, lockMovementY:l, lockScalingX:l, lockScalingY:l, lockRotation:l, hasControls:!l}); canvas.requestRenderAll(); snap(); }
function effDpi(o){ return Math.round(o._element.width * (o.ttDetail || 1) / (o.getScaledWidth() / PXI)); }

/* ---------------- layers ---------------- */
function drawLayers(){
  var objs = canvas.getObjects().slice().reverse(), a = sel(), act = a ? (a.type === 'activeSelection' ? a.getObjects() : [a]) : [];
  if (!objs.length){ $('layers').innerHTML = '<span class="hint">Nothing on the design yet.</span>'; return; }
  $('layers').innerHTML = objs.map(function(o, i){ var ic = isText(o) ? 'T' : o.type === 'image' ? '🖼' : o.type === 'group' ? '▣' : '◆';
    return '<div class="ly' + (act.indexOf(o) > -1 ? ' sel' : '') + '" data-i="' + (objs.length - 1 - i) + '"><span style="width:18px;text-align:center;font-weight:800">' + ic + '</span><span class="nm">' + esc(isText(o) && /^(Text|Arched text)( \d+)?$/.test(o.name || 'Text') ? String(o.text).replace(/\s+/g, ' ').slice(0, 28) : (o.name || o.type)) + '</span>' +
      '<button data-a="vis" title="Show / hide">' + (o.visible === false ? '◌' : '👁') + '</button><button data-a="lock" title="Lock">' + (o.ttLocked ? '🔒' : '🔓') + '</button><button data-a="up" title="Up">▲</button><button data-a="dn" title="Down">▼</button><button data-a="del" title="Delete">✕</button></div>'; }).join('');
}
$('layers').addEventListener('click', function(e){
  var row = e.target.closest('.ly'); if (!row) return; var o = canvas.getObjects()[+row.dataset.i]; if (!o) return; var a = e.target.closest('button'), act = a && a.dataset.a;
  if (act === 'vis'){ o.visible = o.visible === false; canvas.discardActiveObject(); canvas.requestRenderAll(); snap(); }
  else if (act === 'lock') lockObj(o, !o.ttLocked);
  else if (act === 'up'){ canvas.bringForward(o); snap(); } else if (act === 'dn'){ canvas.sendBackwards(o); snap(); }
  else if (act === 'del'){ canvas.remove(o); }
  else { if (MODE) return; canvas.setActiveObject(o); canvas.requestRenderAll(); refresh(); }
});
canvas.on('selection:created', refresh); canvas.on('selection:updated', refresh); canvas.on('selection:cleared', refresh);
canvas.on('object:scaling', function(){ clearTimeout(refresh.t); refresh.t = setTimeout(function(){ quickCheck(); }, 120); });

/* ---------------- toolbar ---------------- */
function dupe(){ var o = sel(); if (!o) return; o.clone(function(c){ c.set({left:c.left + 0.3 * PXI, top:c.top + 0.3 * PXI}); if (c.type === 'activeSelection'){ c.canvas = canvas; c.forEachObject(function(x){ canvas.add(x); }); c.setCoords(); } else { c.name = (o.name || 'Copy') + ' copy'; canvas.add(c); } canvas.setActiveObject(c); canvas.requestRenderAll(); snap(); }, PROPS); }
function delSel(){ var o = sel(); if (!o) return; if (o.type === 'activeSelection'){ o.getObjects().forEach(function(x){ canvas.remove(x); }); canvas.discardActiveObject(); } else canvas.remove(o); canvas.requestRenderAll(); }
function centerSel(ax){ var o = sel(); if (!o) return; var cp = o.getCenterPoint(), c = center(); o.setPositionByOrigin(new fabric.Point(ax === 'h' ? c.x : cp.x, ax === 'v' ? c.y : cp.y), 'center', 'center'); o.setCoords(); canvas.requestRenderAll(); snap(); }
$('undo').onclick = undo; $('redo').onclick = redo; $('dup').onclick = dupe; $('del').onclick = delSel;
$('cH').onclick = function(){ centerSel('h'); }; $('cV').onclick = function(){ centerSel('v'); };
$('fitW').onclick = function(){ var o = sel(); if (!o) return; var k = Math.min(S.W * PXI * 0.98 / o.getScaledWidth(), S.H * PXI * 0.98 / o.getScaledHeight()); o.set({scaleX:o.scaleX * k, scaleY:o.scaleY * k}); o.setPositionByOrigin(center(), 'center', 'center'); o.setCoords(); canvas.requestRenderAll(); snap(); refresh(); };
$('grp').onclick = function(){ var o = sel(); if (!o) return; if (o.type === 'activeSelection'){ var g = o.toGroup(); g.name = nm('Group'); canvas.requestRenderAll(); snap(); } else if (o.type === 'group' && o.ttKind !== 'vector'){ o.toActiveSelection(); canvas.requestRenderAll(); snap(); } else if (o.type === 'group'){ o.toActiveSelection(); canvas.requestRenderAll(); snap(); } refresh(); };
$('clearAll').onclick = function(){ if (canvas.getObjects().length && !confirm('Start a new design? (Undo can bring this one back.)')) return; canvas.discardActiveObject(); canvas.getObjects().slice().forEach(function(o){ canvas.remove(o); }); snap(true); };
var cmpState = null;
function cmpOn(){ var o = selImg(); if (!o || cmpState) return; var src = IMG[o.ttOrig || o.ttRestore]; if (!src) return; cmpState = {o:o, el:o._element, w:o.width, h:o.height, sx:o.scaleX, sy:o.scaleY}; var cp = o.getCenterPoint(), k = o.getScaledWidth() / src.width; o.setElement(src); o.set({scaleX:k * (o.flipX ? 1 : 1), scaleY:k}); o.setPositionByOrigin(cp, 'center', 'center'); canvas.requestRenderAll(); }
function cmpOff(){ if (!cmpState) return; var s = cmpState, cp = s.o.getCenterPoint(); s.o.setElement(s.el); s.o.set({width:s.w, height:s.h, scaleX:s.sx, scaleY:s.sy}); s.o.setPositionByOrigin(cp, 'center', 'center'); s.o.setCoords(); cmpState = null; canvas.requestRenderAll(); }
$('cmp').addEventListener('pointerdown', cmpOn); ['pointerup','pointerleave'].forEach(function(ev){ $('cmp').addEventListener(ev, cmpOff); });
document.addEventListener('keydown', function(e){
  var t = e.target, typing = /INPUT|TEXTAREA|SELECT/.test(t.tagName) || (sel() && sel().isEditing);
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !typing){ e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y' && !typing){ e.preventDefault(); redo(); return; }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd' && !typing){ e.preventDefault(); dupe(); return; }
  if (typing) return;
  if (e.key === 'Delete' || e.key === 'Backspace'){ e.preventDefault(); delSel(); return; }
  var o = sel(), st = (e.shiftKey ? 0.5 : 0.05) * PXI, mv = {ArrowLeft:[-st,0], ArrowRight:[st,0], ArrowUp:[0,-st], ArrowDown:[0,st]}[e.key];
  if (o && mv && !o.ttLocked){ e.preventDefault(); o.set({left:o.left + mv[0], top:o.top + mv[1]}); o.setCoords(); canvas.requestRenderAll(); snap(); }
  if (e.key === 'Escape' && MODE) $('modeDone').click();
});

/* ---------------- size panel ---------------- */
function segPick(id, v){ document.querySelectorAll('#' + id + ' button').forEach(function(b){ b.setAttribute('aria-pressed', b.dataset.v === v ? 'true' : 'false'); }); }
function syncSizeUI(){ $('prod').value = S.prod; $('garBox').hidden = S.prod !== 'apparel'; $('custBox').hidden = S.prod !== 'custom'; segPick('gar', S.gar); segPick('pl', S.pl); $('gsize').value = S.size; $('cw').value = S.cw; $('ch').value = S.ch; segPick('gcol', S.gcol); }
function resize(){ var oW = S.W, oH = S.H, a = areaIn(); syncSizeUI(); fitView();
  if (oW && (oW !== a[0] || oH !== a[1]) && canvas.getObjects().length){ var k = Math.min(a[0] / oW, a[1] / oH), oc = new fabric.Point(oW * PXI / 2, oH * PXI / 2), nc = center();
    canvas.discardActiveObject(); canvas.getObjects().forEach(function(o){ var cp = o.getCenterPoint(); o.set({scaleX:o.scaleX * k, scaleY:o.scaleY * k}); o.setPositionByOrigin(new fabric.Point(nc.x + (cp.x - oc.x) * k, nc.y + (cp.y - oc.y) * k), 'center', 'center'); o.setCoords(); }); }
  $('oHard').checked = isDTF(); canvas.requestRenderAll(); snap(); }
$('prod').onchange = function(){ S.prod = this.value; resize(); };
function segBind(id, k, after){ $(id).addEventListener('click', function(e){ var b = e.target.closest('button'); if (!b) return; S[k] = b.dataset.v; segPick(id, S[k]); after(); }); }
segBind('gar', 'gar', resize); segBind('pl', 'pl', resize);
segBind('gcol', 'gcol', function(){ fitView(); snap(); });
$('gcust').oninput = function(){ S.gcol = this.value; segPick('gcol', ''); fitView(); snap(); };
$('gsize').onchange = function(){ S.size = this.value; resize(); };
$('cw').onchange = function(){ S.cw = +this.value; resize(); }; $('ch').onchange = function(){ S.ch = +this.value; resize(); };

/* ---------------- left panel ---------------- */
$('ltabs').addEventListener('click', function(e){ var b = e.target.closest('button'); if (!b) return; [].forEach.call(this.children, function(x){ x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); $('p-' + x.dataset.p).hidden = x !== b; }); if (b.dataset.p === 'up') { listUploads(); listProjects(); vaultDraw(); } if (b.dataset.p === 'el' && !$('elList').innerHTML) drawEls(''); if (b.dataset.p === 'tpl') drawTpls(); });
$('fontList').innerHTML = FONTCATS.map(function(c){ return '<div class="fcat">' + c[0] + '</div>' + c[1].map(function(f){ return '<button data-f="' + f + '" style="font-family:\'' + f + '\'" title="' + f + '">' + f + '</button>'; }).join(''); }).join('');
$('fontList').addEventListener('click', function(e){ var b = e.target.closest('button'); if (!b) return; var f = b.dataset.f, o = sel();
  loadFont(f).then(function(){ if (isText(o)){ setT(o, 'fontFamily', f); drawProps(); } else { var t = txt('YOUR WORDS', {fontFamily:f}); fitW(t, S.W * PXI * 0.7); place(t); } }); });
['H','S','B','A'].forEach(function(k){ $('add' + k).onclick = function(){ addText(k); }; });
$('iconList').innerHTML = Object.keys(ICONS).map(function(k){ return '<button data-i="' + k + '" title="' + k + '"><svg viewBox="0 0 24 24"><path d="' + ICONS[k] + '" fill="#1C1815"/></svg></button>'; }).join('');
$('iconList').addEventListener('click', function(e){ var b = e.target.closest('button'); if (b) addIcon(b.dataset.i); });
document.querySelectorAll('[data-sh]').forEach(function(b){ b.onclick = function(){ addShape(b.dataset.sh); }; });

/* text styles (one click looks) */
var STYLES = [
  {n:'Varsity outline', f:'Graduate', css:'font-family:Graduate;color:#F5EBDA;-webkit-text-stroke:1px #C9A24E', s:{fontFamily:'Graduate', fill:'#F5EBDA', stroke:'#C9A24E', strokeW:0.08, shadow:0.06, shadowC:'#B3202A'}},
  {n:'Gold foil', f:'Cinzel', css:'font-family:Cinzel;font-weight:900;background:linear-gradient(#F6E7B0,#B8862B);-webkit-background-clip:text;color:transparent', s:{fontFamily:'Cinzel', weight:900, grad:['#F6E7B0','#B8862B']}},
  {n:'Bold block', f:'Anton', css:'font-family:Anton;color:#fff', s:{fontFamily:'Anton', fill:null}},
  {n:'Signature', f:'Great Vibes', css:'font-family:\'Great Vibes\';color:#E8C473', s:{fontFamily:'Great Vibes', fill:GOLD, lower:true}},
  {n:'Retro sunset', f:'Shrikhand', css:'font-family:Shrikhand;background:linear-gradient(#FFD166,#EF476F);-webkit-background-clip:text;color:transparent', s:{fontFamily:'Shrikhand', grad:['#FFD166','#EF476F'], stroke:'#1C1815', strokeW:0.05}},
  {n:'Stencil army', f:'Saira Stencil One', css:'font-family:\'Saira Stencil One\';color:#9CAF88', s:{fontFamily:'Saira Stencil One', fill:'#9CAF88'}},
  {n:'Old English', f:'UnifrakturMaguntia', css:'font-family:UnifrakturMaguntia;color:#fff', s:{fontFamily:'UnifrakturMaguntia', fill:null}},
  {n:'Pop shadow', f:'Luckiest Guy', css:'font-family:\'Luckiest Guy\';color:#FFD166;text-shadow:3px 3px 0 #EF476F', s:{fontFamily:'Luckiest Guy', fill:'#FFD166', shadow:0.07, shadowC:'#EF476F'}},
  {n:'Western', f:'Rye', css:'font-family:Rye;color:#E8C473', s:{fontFamily:'Rye', fill:'#E8C473'}},
  {n:'Typewriter', f:'Special Elite', css:'font-family:\'Special Elite\';color:#fff', s:{fontFamily:'Special Elite', fill:null}}
];
$('styleList').innerHTML = STYLES.map(function(s, i){ return '<button data-s="' + i + '" style="' + s.css + '">' + s.n + '</button>'; }).join('');
$('styleList').addEventListener('click', function(e){ var b = e.target.closest('button'); if (!b) return; var s = STYLES[+b.dataset.s].s, o = sel();
  loadFont(s.fontFamily, s.weight).then(function(){
    var t = isText(o) ? o : null; if (!t){ t = txt(s.lower ? 'Your words' : 'YOUR WORDS', {}); place(t); }
    styleText(t, s); if (!isText(o)) fitW(t, S.W * PXI * 0.75); t.setPositionByOrigin(isText(o) ? t.getCenterPoint() : center(), 'center', 'center'); t.setCoords(); canvas.requestRenderAll(); snap(); refresh(); }); });
function styleText(t, s){
  t.set({fontFamily:s.fontFamily, fontWeight:s.weight || 400, fill: s.grad ? grad(s.grad[0], s.grad[1]) : (s.fill || INK()), stroke: s.stroke || null, strokeWidth: s.stroke ? s.strokeW * PXI / (t.scaleX || 1) : 0, paintFirst:'stroke', strokeLineJoin:'round', shadow: s.shadow ? new fabric.Shadow({color:s.shadowC, offsetX:s.shadow * PXI, offsetY:s.shadow * PXI, blur:0}) : null});
  if (t.curve) applyCurve(t); else t.initDimensions();
}


/* ---------------- art library (editable vector elements) ---------------- */
var E = window.TTELEMENTS;
function elPath(k, opt, fill){ return new fabric.Path(E.svg(k, opt), {fill:fill, fillRule:E.NZ[k] ? 'nonzero' : 'evenodd', stroke:null, strokeWidth:0, ttKind:'element', ttEl:k, ttOpt:opt || {}, objectCaching:true}); }
function addElement(k, opt, o2){
  o2 = o2 || {}; var meta = null; E.LIB.forEach(function(c){ c[1].forEach(function(e){ if (e[0] === k) meta = e; }); });
  opt = Object.assign({}, meta && meta[2] || {}, opt || {});
  var p = elPath(k, opt, o2.fill || (/cross|church|bible|heart|laurel|branch|star|sunset|burst|flourish|divider/.test(k) ? GOLD : INK()));
  p.name = nm(meta ? meta[1] : k); var s = (o2.size || S.W * PXI * 0.5) / Math.max(p.width, p.height); p.set({scaleX:s, scaleY:s});
  return place(p, o2);
}
function regenElement(o, opt){
  var cp = o.getCenterPoint(), w = o.getScaledWidth(), idx = canvas.getObjects().indexOf(o);
  var p = elPath(o.ttEl, opt, o.fill); p.set({name:o.name, stroke:o.stroke, strokeWidth:o.strokeWidth, strokeUniform:o.strokeUniform, angle:o.angle, flipX:o.flipX, flipY:o.flipY});
  var k = w / p.width; p.set({scaleX:k, scaleY:k}); LOCK = true; canvas.remove(o); canvas.insertAt(p, idx); p.setPositionByOrigin(cp, 'center', 'center'); p.setCoords(); LOCK = false; canvas.setActiveObject(p); canvas.requestRenderAll(); snap(true);
}
function drawEls(q){
  q = (q || '').toLowerCase().trim();
  $('elList').innerHTML = E.LIB.map(function(c){ var items = c[1].filter(function(e){ return !q || (c[0] + ' ' + e[1] + ' ' + e[0]).toLowerCase().indexOf(q) > -1; }); if (!items.length) return '';
    return '<div class="fcat">' + c[0] + '</div><div class="els">' + items.map(function(e){ return '<button data-el="' + e[0] + '" title="' + esc(e[1]) + '"><svg viewBox="-12 -12 224 224" data-fit="1"><path d="' + E.svg(e[0], e[2]) + '" fill="#1C1815" fill-rule="' + (E.NZ[e[0]] ? 'nonzero' : 'evenodd') + '"/></svg>' + esc(e[1]) + '</button>'; }).join('') + '</div>'; }).join('') || '<span class="hint">Nothing matches. Try “badge”, “cross” or “retro”.</span>';
  requestAnimationFrame(function(){ $('elList').querySelectorAll('svg[data-fit]').forEach(function(sv){ try { var b = sv.querySelector('path').getBBox(), pad = Math.max(b.width, b.height) * 0.06; sv.setAttribute('viewBox', (b.x - pad) + ' ' + (b.y - pad) + ' ' + (b.width + 2 * pad) + ' ' + (b.height + 2 * pad)); } catch(e){} }); });
}
$('elQ').addEventListener('input', function(){ drawEls(this.value); });
$('elList').addEventListener('click', function(e){ var b = e.target.closest('[data-el]'); if (b) addElement(b.dataset.el); });

/* ---------------- templates ---------------- */
function T(text, f, wFrac, y, extra){ var o = txt(text, Object.assign({fontFamily:f}, extra || {})); fitW(o, S.W * PXI * wFrac); if (extra && extra.curve) applyCurve(o); place(o, {at:new fabric.Point(S.W * PXI / 2, y), noSelect:true}); return o; }
function line(wFrac, y, col){ var r = new fabric.Rect({width:S.W * PXI * wFrac, height:Math.max(5, PXI * 0.05), fill:col || GOLD, name:nm('Line'), ttKind:'shape'}); place(r, {at:new fabric.Point(S.W * PXI / 2, y), noSelect:true}); return r; }
function stack(list, gap){ // lay items out top to bottom, centered, scaled to fit the area height
  var H = S.H * PXI, total = list.reduce(function(a, o){ return a + o.getScaledHeight(); }, 0) + gap * (list.length - 1), k = Math.min(1, H * 0.9 / total);
  var y = H / 2 - total * k / 2;
  list.forEach(function(o){ o.set({scaleX:o.scaleX * k, scaleY:o.scaleY * k}); var h = o.getScaledHeight(); o.setPositionByOrigin(new fabric.Point(S.W * PXI / 2, y + h / 2), 'center', 'center'); o.setCoords(); y += h + gap * k; });
}
var TPL = [
  {n:'Kings Don’t Quit', d:'Arched title, crown, big word', fonts:['Graduate','Anton','Montserrat'], b:function(){ var a = T('KINGS DON’T', 'Graduate', 0.8, 0, {curve:25, fill:INK()}), i = addIcon('crown', {size:S.W * PXI * 0.22, noSelect:true}), w = T('QUIT', 'Anton', 0.62, 0, {fill:GOLD}), s = T('EXCELLENCE PROVEN SINCE 1/6/1971', 'Montserrat', 0.66, 0, {fontWeight:700, charSpacing:120}); stack([a, i, w, s], PXI * 0.15); }},
  {n:'Faith word + verse', d:'Cross, word, verse, gold line', fonts:['Anton','Cinzel','Montserrat'], b:function(){ var i = addIcon('cross', {size:S.W * PXI * 0.14, noSelect:true}), w = T('BLESSED', 'Anton', 0.86, 0), v = T('PSALM 118:24', 'Cinzel', 0.5, 0, {fontWeight:700, charSpacing:300}), l = line(0.25, 0); stack([i, w, v, l], PXI * 0.18); }},
  {n:'Circle badge', d:'Ring, arched top & bottom', fonts:['Graduate','Anton'], b:function(){ var d = Math.min(S.W, S.H) * PXI * 0.9, r = new fabric.Circle({radius:d / 2, fill:'', stroke:GOLD, strokeWidth:PXI * 0.1, strokeUniform:true, name:nm('Circle frame'), ttKind:'shape'}); place(r, {noSelect:true});
    var cy = S.H * PXI / 2, top = T('BUILT BY FAITH', 'Graduate', 0.62, cy - d * 0.32, {curve:36}), bot = T('EXCELLENCE IS A HABIT', 'Graduate', 0.6, cy + d * 0.32, {curve:-33}), m = T('1971', 'Anton', 0.36, cy + d * 0.04, {fill:GOLD}); addIcon('star', {size:d * 0.08, at:new fabric.Point(S.W * PXI / 2 - d * 0.36, cy + d * 0.02), noSelect:true}); addIcon('star', {size:d * 0.08, at:new fabric.Point(S.W * PXI / 2 + d * 0.36, cy + d * 0.02), noSelect:true});
    [top, bot].forEach(function(o){ o.set({fontSize:o.fontSize * Math.min(1, d * 0.8 / o.getScaledWidth())}); applyCurve(o); }); }},
  {n:'Varsity', d:'College-style arch + number', fonts:['Graduate'], b:function(){ var a = T('BLUEPRINT', 'Graduate', 0.9, 0, {curve:20, fill:INK(), stroke:GOLD, strokeWidth:PXI * 0.06}), b = T('ACADEMY', 'Graduate', 0.5, 0, {charSpacing:200}), n = T('71', 'Graduate', 0.45, 0, {fill:GOLD, stroke:INK(), strokeWidth:PXI * 0.08}); stack([a, b, n], PXI * 0.12); }},
  {n:'Signature quote', d:'Quote + signed name', fonts:['Playfair Display','Great Vibes'], b:function(){ var q = T('“Excellence is a habit,\nnot a mood.”', 'Playfair Display', 0.86, 0, {fontStyle:'italic', fontWeight:700, lineHeight:1.05}), s = T('Dr. Robert D Graham', 'Great Vibes', 0.6, 0, {fill:GOLD}); stack([q, s], PXI * 0.25); }},
  {n:'Family reunion', d:'Family name, year, place', fonts:['Graduate','Anton','Montserrat'], b:function(){ var a = T('THE GRAHAM FAMILY', 'Graduate', 0.85, 0, {curve:20}), b = T('REUNION', 'Anton', 0.85, 0, {fill:GOLD}), c = T('— 2026 —', 'Montserrat', 0.42, 0, {fontWeight:900, charSpacing:150}), d = T('DAVENPORT, FLORIDA', 'Montserrat', 0.5, 0, {fontWeight:700, charSpacing:200}); stack([a, b, c, d], PXI * 0.15); }},
  {n:'Church event', d:'Theme, banner, year', fonts:['Anton','Montserrat'], b:function(){ var a = T('WALK LIKE', 'Anton', 0.7, 0), b = T('ROYALTY', 'Anton', 0.9, 0, {fill:GOLD}); var ban = new fabric.Path(ICONS.banner, {fill:INK(), name:nm('Banner'), ttKind:'shape'}); var s = S.W * PXI * 0.85 / ban.width; ban.set({scaleX:s, scaleY:s}); place(ban, {noSelect:true}); var c = T('MEN’S CONFERENCE 2026', 'Montserrat', 0.55, 0, {fontWeight:900, fill:inkLight() ? '#1C1815' : '#F5EBDA'}); stack([a, b, ban], PXI * 0.12); c.setPositionByOrigin(ban.getCenterPoint(), 'center', 'center'); canvas.bringToFront(c); c.setCoords(); }},
  {n:'In loving memory', d:'Photo spot, name, dates', fonts:['Great Vibes','Anton','Montserrat'], b:function(){ var a = T('In Loving Memory', 'Great Vibes', 0.7, 0, {fill:GOLD}); var p = new fabric.Rect({width:S.W * PXI * 0.42, height:S.W * PXI * 0.5, fill:'#8f877d', stroke:GOLD, strokeWidth:PXI * 0.08, strokeUniform:true, rx:PXI * 0.1, ry:PXI * 0.1, name:nm('Photo spot (replace with a photo)'), ttKind:'shape'}); place(p, {noSelect:true}); var n = T('NAME HERE', 'Anton', 0.7, 0), d = T('1950 — 2026', 'Montserrat', 0.42, 0, {fontWeight:700, charSpacing:150}); stack([a, p, n, d], PXI * 0.15); }},
  {n:'Team number', d:'Team name + big number', fonts:['Graduate','Bebas Neue'], b:function(){ var a = T('EAGLES', 'Graduate', 0.85, 0, {curve:18, fill:GOLD, stroke:INK(), strokeWidth:PXI * 0.05}), n = T('23', 'Bebas Neue', 0.6, 0, {stroke:GOLD, strokeWidth:PXI * 0.06}), s = T('EST. 2026', 'Montserrat', 0.3, 0, {fontWeight:900, charSpacing:200}); stack([a, n, s], PXI * 0.1); }},
  {n:'Progress over perfection', d:'Stacked statement, mixed fonts', fonts:['Anton','Great Vibes'], b:function(){ var a = T('PROGRESS', 'Anton', 0.85, 0), b = T('over', 'Great Vibes', 0.4, 0, {fill:GOLD}), c = T('PERFECTION', 'Anton', 0.85, 0); stack([a, b, c], PXI * 0.02); }},
  {n:'Say what you want', d:'Your words, big & bold', fonts:['Anton','Montserrat'], b:function(){ var a = T('SAY WHAT', 'Anton', 0.8, 0), b = T('YOU WANT', 'Anton', 0.8, 0, {fill:GOLD}), l = line(0.5, 0), c = T('YOUR LINE GOES HERE', 'Montserrat', 0.66, 0, {fontWeight:900, charSpacing:100}); stack([a, b, l, c], PXI * 0.12); }},
  {n:'Retro sunset', d:'Cut-stripe sun + bold script', fonts:['Shrikhand','Montserrat'], b:function(){ var su = addElement('sunset', {}, {size:S.W * PXI * 0.75, noSelect:true}), t = T('Stay Blessed', 'Shrikhand', 0.78, 0, {fill:INK(), stroke:inkLight() ? '#1C1815' : '#F5EBDA', strokeWidth:PXI * 0.06}), s2 = T('EST. 1971 · DAVENPORT, FL', 'Montserrat', 0.6, 0, {fontWeight:900, charSpacing:150}); stack([su, t, s2], PXI * 0.05); t.set({top:t.top - su.getScaledHeight() * 0.35}); t.setCoords(); canvas.bringToFront(t); }},
  {n:'Vintage seal', d:'Burst badge, arched words', fonts:['Graduate','Anton'], b:function(){ var d = Math.min(S.W, S.H) * PXI * 0.92, cy = S.H * PXI / 2, cx = S.W * PXI / 2; addElement('burstbadge', {}, {size:d, fill:GOLD, noSelect:true});
    var tp = T('FAITH · FAMILY · EXCELLENCE', 'Graduate', 0.55, cy - d * 0.25, {curve:42}), m = T('1971', 'Anton', 0.32, cy, {fill:GOLD}), bt = T('DAVENPORT · FLORIDA', 'Graduate', 0.42, cy + d * 0.25, {curve:-36});
    [tp, bt].forEach(function(o){ o.set({fontSize:o.fontSize * d * 0.6 / o.getScaledWidth()}); applyCurve(o); }); m.setPositionByOrigin(new fabric.Point(cx, cy), 'center', 'center'); }},
  {n:'Champion laurel', d:'Laurel wreath + title', fonts:['Graduate','Anton'], b:function(){ var d = Math.min(S.W, S.H) * PXI * 0.9, cy = S.H * PXI / 2; addElement('laurel', {}, {size:d, noSelect:true}); addElement('stararc', {}, {size:d * 0.4, fill:GOLD, at:new fabric.Point(S.W * PXI / 2, cy - d * 0.2), noSelect:true}); T('CHAMPION', 'Graduate', 0.48, cy + d * 0.02, {}); T('KINGS DON’T QUIT', 'Montserrat', 0.36, cy + d * 0.16, {fontWeight:900, charSpacing:120, fill:GOLD}); }},
  {n:'Move mountains', d:'Mountains + verse', fonts:['Anton','Montserrat','Cinzel'], b:function(){ var a = T('FAITH CAN', 'Montserrat', 0.5, 0, {fontWeight:900, charSpacing:300}), m = addElement('mountains', {}, {size:S.W * PXI * 0.7, fill:GOLD, noSelect:true}), b2 = T('MOVE MOUNTAINS', 'Anton', 0.9, 0), v = T('MATTHEW 17:20', 'Cinzel', 0.42, 0, {fontWeight:700, charSpacing:250, fill:GOLD}); stack([a, m, b2, v], PXI * 0.12); }},
  {n:'Ribbon banner', d:'Word over a ribbon', fonts:['Anton','Montserrat'], b:function(){ var i = addIcon('crown', {size:S.W * PXI * 0.2, noSelect:true}), t = T('EXCELLENCE', 'Anton', 0.85, 0), r = addElement('ribbon', {}, {size:S.W * PXI * 0.95, fill:GOLD, noSelect:true}); stack([i, t, r], PXI * 0.1); var rt = T('PROVEN EXCELLENT', 'Montserrat', 0.5, 0, {fontWeight:900, charSpacing:120, fill:'#1C1815'}); rt.setPositionByOrigin(new fabric.Point(r.getCenterPoint().x, r.top + r.getScaledHeight() * 0.32), 'center', 'center'); rt.set({fontSize:rt.fontSize * Math.min(1, r.getScaledWidth() * 0.62 / rt.getScaledWidth())}); rt.setPositionByOrigin(new fabric.Point(r.getCenterPoint().x, r.top + r.getScaledHeight() * 0.32), 'center', 'center'); rt.setCoords(); }},
  {n:'Halftone statement', d:'Halftone dots behind bold words', fonts:['Anton'], b:function(){ var h = addElement('halftone', {n:16}, {size:Math.min(S.W, S.H) * PXI * 0.85, fill:inkLight() ? '#7A6430' : '#D9C7A3', noSelect:true}), a = T('DISCIPLINE', 'Anton', 0.9, 0), b2 = T('WINS', 'Anton', 0.55, 0, {fill:GOLD, stroke:INK(), strokeWidth:PXI * 0.05}); stack([a, b2], PXI * 0.05); h.setPositionByOrigin(center(), 'center', 'center'); canvas.sendToBack(h); }},
  {n:'He is risen', d:'Cross with rays + verse', fonts:['Cinzel','Montserrat'], b:function(){ var c = addElement('crossrays', {}, {size:S.W * PXI * 0.55, noSelect:true}), t = T('HE IS RISEN', 'Cinzel', 0.88, 0, {fontWeight:900}), v = T('MATTHEW 28:6', 'Montserrat', 0.4, 0, {fontWeight:700, charSpacing:300, fill:GOLD}); stack([c, t, v], PXI * 0.15); }},
  {n:'Baseball team', d:'Ball, team arch, number', fonts:['Graduate','Bebas Neue'], b:function(){ var t = T('TIGERS', 'Graduate', 0.85, 0, {curve:20, fill:GOLD, stroke:INK(), strokeWidth:PXI * 0.05}), b2 = addElement('baseball', {}, {size:S.W * PXI * 0.42, noSelect:true}), n = T('BASEBALL · 2026', 'Montserrat', 0.6, 0, {fontWeight:900, charSpacing:150}); stack([t, b2, n], PXI * 0.12); }},
  {n:'Birthday squad', d:'Script + bold + stars', fonts:['Pacifico','Anton'], b:function(){ var st = addElement('starfield', {}, {size:S.W * PXI * 0.9, fill:GOLD, noSelect:true}), a = T('Birthday', 'Pacifico', 0.75, 0, {fill:GOLD}), b2 = T('SQUAD', 'Anton', 0.85, 0), c = T('— 2026 —', 'Montserrat', 0.35, 0, {fontWeight:900}); stack([a, b2, c], PXI * 0.02); st.setPositionByOrigin(center(), 'center', 'center'); canvas.sendToBack(st); }},
  {n:'Blessed mama', d:'Heart, script, flourish', fonts:['Great Vibes','Anton'], b:function(){ var h = addIcon('heart', {size:S.W * PXI * 0.14, fill:'#B3202A', noSelect:true}), a = T('Blessed', 'Great Vibes', 0.7, 0, {fill:GOLD}), b2 = T('MAMA', 'Anton', 0.75, 0), f2 = addElement('flourish', {}, {size:S.W * PXI * 0.7, noSelect:true}); stack([h, a, b2, f2], PXI * 0.08); }},
  {n:'Class of 2026', d:'Graduation, laurel branch', fonts:['Graduate','Anton'], b:function(){ var a = T('CLASS OF', 'Graduate', 0.6, 0, {charSpacing:200}), y = T('2026', 'Anton', 0.85, 0, {fill:GOLD, stroke:INK(), strokeWidth:PXI * 0.05}), br = addElement('branch', {}, {size:S.W * PXI * 0.6, noSelect:true}), s2 = T('SENIORS', 'Montserrat', 0.45, 0, {fontWeight:900, charSpacing:400}); stack([a, y, br, s2], PXI * 0.1); }},
  {n:'Charity 5K', d:'Speed lines, event, date', fonts:['Bebas Neue','Montserrat'], b:function(){ var sp = addElement('speed', {}, {size:S.W * PXI * 0.5, fill:GOLD, noSelect:true}), a = T('RUN FOR HOPE', 'Bebas Neue', 0.9, 0, {fontStyle:'italic'}), b2 = T('5K', 'Anton', 0.4, 0, {fill:GOLD}), c = T('SATURDAY · MAY 16 · 2026', 'Montserrat', 0.66, 0, {fontWeight:900, charSpacing:80}); stack([sp, a, b2, c], PXI * 0.1); }},
  {n:'Fundraiser', d:'Cause, goal, organization', fonts:['Bebas Neue','Montserrat','Great Vibes'], b:function(){ var h = addIcon('heart', {size:S.W * PXI * 0.16, fill:'#B3202A', noSelect:true}), a = T('Together We Give', 'Great Vibes', 0.7, 0, {fill:GOLD}), b = T('HOPE · HELP · HEAL', 'Bebas Neue', 0.85, 0), c = T('GRAHAMS RAINBOWS BLESSING HANDS', 'Montserrat', 0.8, 0, {fontWeight:900, charSpacing:60}); stack([h, a, b, c], PXI * 0.14); }}
];
/* ---------------- template library engine (recipes + 150+ designs + thumbnails) ---------------- */
ICONS.truck = 'M1 6h13v9h1V9h4.2L23 13v4h-1.6a2.6 2.6 0 0 1-5.2 0H8.8a2.6 2.6 0 0 1-5.2 0H1zM16 10.5V13h5l-1.8-2.5zM6.2 15.8a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6zm12.6 0a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6z';
var FS = {b:['Anton','Bebas Neue','Oswald','Archivo Black','Alfa Slab One','Bowlby One SC','Staatliches','Abril Fatface'], s:['Great Vibes','Pacifico','Satisfy','Dancing Script','Kaushan Script','Yellowtail','Allura','Lobster'], a:['Graduate','Cinzel','Rye','Bowlby One SC','Alfa Slab One','Playfair Display'], r:['Cinzel','Playfair Display','Libre Baskerville','Abril Fatface']};
var TFONTS = []; Object.keys(FS).forEach(function(k){ FS[k].forEach(function(f){ if (TFONTS.indexOf(f) < 0) TFONTS.push(f); }); }); TFONTS.push('Montserrat');
var TK = 0, TCAT = '';
function fo(set, off){ var l = FS[set]; return l[(TK + (off || 0)) % l.length]; }
function gold(){ return inkLight() ? GOLD : '#A87F2E'; }
function col(t){ return t === 'g' ? gold() : t === 'a' ? '#B3202A' : t === 'd' ? '#1C1815' : INK(); }
function W1(){ return S.W * PXI; } function cx(){ return S.W * PXI / 2; } function cy(){ return S.H * PXI / 2; }
function sm(t, w, c){ return T(t, 'Montserrat', w || 0.6, 0, {fontWeight:900, charSpacing:220, fill:col(c || 'g')}); }
function ico(k, frac, c){ return ICONS[k] ? addIcon(k, {size:W1() * frac, fill:col(c || 'g'), noSelect:true}) : addElement(k, {}, {size:W1() * frac, fill:col(c || 'i'), noSelect:true}); }
function two(t){ if (t.length < 15 || /\n/.test(t)) return t; var w = t.split(' '), best = t, bd = 1e9; for (var i = 1; i < w.length; i++){ var a = w.slice(0, i).join(' '), b = w.slice(i).join(' '), d = Math.abs(a.length - b.length); if (d < bd){ bd = d; best = a + '\n' + b; } } return best; }
function fitIn(o, w){ o.set({fontSize:o.fontSize * w / o.getScaledWidth()}); if (o.curve) applyCurve(o); else o.initDimensions(); o.setCoords(); return o; }
function at(o, x, y){ o.setPositionByOrigin(new fabric.Point(x, y), 'center', 'center'); o.setCoords(); return o; }

function arcAt(o, r, side, cap, maxA){ // put text on a circle of radius r around the print-area center; side 1 = top (letters outward), -1 = bottom (letters inward)
  o.set({fontSize:cap / 0.72, path:null}); o.initDimensions(); var L = o.calcTextWidth() * 1.03 + (o.charSpacing || 0) * o.fontSize / 1000 + 4, A = L / r;
  if (A > maxA){ o.set({fontSize:o.fontSize * maxA / A}); o.initDimensions(); L = o.calcTextWidth() * 1.03 + (o.charSpacing || 0) * o.fontSize / 1000 + 4; A = L / r; }
  o.curve = side * Math.min(100, A / (Math.PI * 1.9) * 100); applyCurve(o); var h = o.getScaledHeight(), fs = o.fontSize * o.scaleY;
  at(o, cx(), side > 0 ? cy() - r - fs * 0.74 + h / 2 : cy() + r + fs * 0.12 - h / 2); return o; }
function wrapN(t, n){ var w = t.split(' '), per = Math.ceil(t.length / n), out = [], ln = ''; w.forEach(function(x){ if (ln && (ln + ' ' + x).length > per * 1.15){ out.push(ln); ln = x; } else ln = ln ? ln + ' ' + x : x; }); if (ln) out.push(ln); return out.join('\n'); }
var R = {
  store:function(word, ref, tag){ var w = T(word, 'Anton', word.length > 9 ? 0.9 : 0.86, 0), v = T(ref, 'Cinzel', Math.min(0.9, Math.max(0.42, ref.length * 0.032)), 0, {fontWeight:700, charSpacing:Math.max(80, 300 - ref.length * 6)}); var parts = [ico('cross', 0.13), w, v, line(0.24, 0, gold())]; if (tag) parts.push(sm(tag, 0.42, 'g')); stack(parts, PXI * 0.16); },
  verse:function(word, ref){ stack([ico('cross', 0.13), T(word, fo('b'), 0.86, 0), T(ref, fo('r'), 0.5, 0, {fontWeight:700, charSpacing:300, fill:gold()}), line(0.24, 0, gold())], PXI * 0.16); },
  arch:function(top, icon, word, sub){ stack([T(top, fo('a'), Math.min(0.8, 0.09 * top.length + 0.28), 0, {curve:22}), ico(icon, 0.2), T(word, fo('b', 1), word.length > 8 ? 0.86 : 0.64, 0, {fill:gold()}), sm(sub, 0.66, 'i')], PXI * 0.14); },
  rays:function(word, ref){ var faith = /Faith|Church/.test(TCAT); var r = faith ? ico('crossrays', 0.52, 'g') : addElement('sunburst', {n:28}, {size:W1() * 0.34, fill:gold(), noSelect:true}); stack([r, T(two(word), fo('r'), 0.88, 0, {fontWeight:900, lineHeight:0.95}), sm(ref, 0.6)], PXI * 0.15); },
  badge:function(top, center, bot, o){ o = o || {}; var d = Math.min(S.W, S.H) * PXI * 0.9, filled = /starburst|scallop/.test(o.frame), tc = filled ? 'd' : 'i';
    addElement(o.frame || 'ring', {}, {size:d, fill:gold(), noSelect:true, at:new fabric.Point(cx(), cy())});
    arcAt(T(top, fo('a'), 0.5, 0, {fill:col(tc)}), d * 0.31, 1, d * 0.066, 3.3); arcAt(T(bot, 'Montserrat', 0.5, 0, {fontWeight:900, charSpacing:150, fill:col(tc)}), d * 0.385, -1, d * 0.045, 2.6);
    var sym = center.length <= 2 && /[^\w#]/.test(center), mid = [];
    if (o.icon && !sym) mid.push(ico(o.icon, d * 0.12 / W1(), filled ? 'd' : 'g'));
    if (sym) mid.push(ico(o.icon || 'cross', d * 0.24 / W1(), filled ? 'd' : 'g')); else { var c = fitIn(T(center, fo('b'), 0.4, 0, {fill:col(filled ? 'd' : 'g')}), d * Math.min(0.42, 0.1 * center.length + 0.12)); if (c.getScaledHeight() > d * 0.22) fitIn(c, c.getScaledWidth() * d * 0.22 / c.getScaledHeight()); mid.push(c); }
    var hh = mid.reduce(function(a, x){ return a + x.getScaledHeight(); }, 0) + (mid.length - 1) * PXI * 0.06, y = cy() - hh / 2; mid.forEach(function(x){ at(x, cx(), y + x.getScaledHeight() / 2); y += x.getScaledHeight() + PXI * 0.06; }); },
  laurel:function(title, sub){ var d = Math.min(S.W, S.H) * PXI * 0.92; addElement('laurel', {}, {size:d, fill:gold(), noSelect:true, at:new fabric.Point(cx(), cy())}); addElement('stararc', {}, {size:d * 0.36, fill:gold(), noSelect:true, at:new fabric.Point(cx(), cy() - d * 0.22)});
    var t = fitIn(T(two(title), fo('a'), 0.4, 0, {lineHeight:0.95}), d * 0.52); if (t.getScaledHeight() > d * 0.3) fitIn(t, t.getScaledWidth() * d * 0.3 / t.getScaledHeight()); at(t, cx(), cy() + d * 0.01); var s = fitIn(sm(sub, 0.3), d * 0.42); at(s, cx(), t.top + t.getScaledHeight() + d * 0.07); },
  seal:function(top, mid, bot){ var d = Math.min(S.W, S.H) * PXI * 0.92; addElement('starburst', {n:32}, {size:d, fill:gold(), noSelect:true, at:new fabric.Point(cx(), cy())});
    arcAt(T(top, fo('a'), 0.5, 0, {fill:'#1C1815'}), d * 0.27, 1, d * 0.06, 3.0); arcAt(T(bot, 'Montserrat', 0.5, 0, {fontWeight:900, charSpacing:150, fill:'#1C1815'}), d * 0.335, -1, d * 0.042, 2.5);
    var m = fitIn(T(mid, fo('b'), 0.4, 0, {fill:'#1C1815'}), d * Math.min(0.4, 0.09 * mid.length + 0.12)); if (m.getScaledHeight() > d * 0.2) fitIn(m, m.getScaledWidth() * d * 0.2 / m.getScaledHeight()); at(m, cx(), cy()); },
  stacked:function(lines){ stack(lines.map(function(l, i){ var f = l[1] === 's' ? fo('s', i) : l[1] === 't' ? 'Montserrat' : fo('b', i), ex = {fill:col(l[2])}; if (l[1] === 't'){ ex.fontWeight = 900; ex.charSpacing = 220; } return T(l[0], f, l[3] || 0.8, 0, ex); }), PXI * 0.05); },
  script:function(scr, block, sub){ var a = T(scr, fo('s'), 0.66, 0, {fill:gold()}), b = T(block, fo('b'), 0.86, 0), c = sm(sub, 0.6, 'i'); stack([a, b, c], PXI * 0.08); a.set({top:a.top + a.getScaledHeight() * 0.28}); a.setCoords(); canvas.bringToFront(a);
    a.set({stroke:inkLight() ? '#1C1815' : '#F5EBDA', strokeWidth:PXI * 0.05, paintFirst:'stroke'}); },
  sunset:function(scr, sub){ var su = addElement('sunset', {}, {size:W1() * 0.74, fill:gold(), noSelect:true}), t = T(scr, fo('s', 2), 0.84, 0, {fill:INK(), stroke:inkLight() ? '#1C1815' : '#F5EBDA', strokeWidth:PXI * 0.07}), s = sm(sub, 0.58, 'i'); stack([su, t, s], PXI * 0.06); t.set({top:t.top - su.getScaledHeight() * 0.42}); t.setCoords(); s.set({top:s.top - su.getScaledHeight() * 0.3}); s.setCoords(); canvas.bringToFront(t); },
  ribbon:function(top, rib, sub, icon){ var i = ico(icon || 'crown', 0.18), t = T(top, fo('b'), 0.82, 0), r = addElement('ribbon', {}, {size:W1() * 0.96, fill:gold(), noSelect:true}), s = sm(sub, 0.62, 'i'); stack([i, t, r, s], PXI * 0.1);
    var rt = fitIn(T(rib, fo('b', 3), 0.5, 0, {fill:'#1C1815'}), r.getScaledWidth() * 0.6); if (rt.getScaledHeight() > r.getScaledHeight() * 0.42) fitIn(rt, rt.getScaledWidth() * r.getScaledHeight() * 0.42 / rt.getScaledHeight()); at(rt, cx(), r.top + r.getScaledHeight() * 0.33); },
  varsity:function(arch, num, sub){ var a = T(arch, 'Graduate', Math.min(0.88, 0.1 * arch.length + 0.26), 0, {curve:18, fill:INK(), stroke:gold(), strokeWidth:PXI * 0.05}), n = T(num, 'Graduate', num.length <= 4 ? 0.5 : 0.84, 0, {fill:gold(), stroke:INK(), strokeWidth:PXI * 0.07}), s = sm(sub, 0.42, 'i'); stack([a, n, s], PXI * 0.12); },
  mountain:function(top, big, ref){ stack([sm(top, 0.56, 'i'), ico('mountains', 0.66, 'g'), T(big, fo('b'), 0.9, 0), T(ref, fo('r'), 0.44, 0, {fontWeight:700, charSpacing:250, fill:gold()})], PXI * 0.12); },
  halftone:function(w1, w2){ var h = addElement('halftone', {n:16}, {size:Math.min(S.W, S.H) * PXI * 0.86, fill:inkLight() ? '#6E5A2C' : '#D9C7A3', noSelect:true}), a = T(w1, fo('b'), 0.9, 0), b = T(w2, fo('b', 1), 0.6, 0, {fill:gold(), stroke:inkLight() ? '#1C1815' : '#F5EBDA', strokeWidth:PXI * 0.06}); stack([a, b], PXI * 0.04); at(h, cx(), (a.top + b.top + b.getScaledHeight()) / 2); canvas.sendToBack(h); },
  box:function(l){ var a = sm(l[0], 0.62, 'i'), b = T(l[1], fo('b'), 0.74, 0, {fill:gold()}), c = sm(l[2], 0.5, 'i'); stack([a, b, c], PXI * 0.12); var top = a.top - PXI * 0.45, bot = c.top + c.getScaledHeight() + PXI * 0.45, w = W1() * 0.9;
    var r = new fabric.Rect({width:w, height:bot - top, fill:'', stroke:gold(), strokeWidth:PXI * 0.12, strokeUniform:true, rx:PXI * 0.12, ry:PXI * 0.12, name:nm('Box frame'), ttKind:'shape'}); place(r, {noSelect:true}); at(r, cx(), (top + bot) / 2); canvas.sendToBack(r); },
  quote:function(q, au){ var t = T(q.length > 26 ? wrapN(q, q.length > 48 ? 3 : 2) : q, FS.r[TK % 2] === 'Cinzel' ? 'Playfair Display' : fo('r'), 0.86, 0, {fontStyle:'italic', fontWeight:700, lineHeight:1.05}); var a = /[a-z]/.test(au) ? T(au, fo('s'), 0.6, 0, {fill:gold()}) : sm('— ' + au, 0.6); stack([T('“', 'Playfair Display', 0.16, 0, {fill:gold(), fontWeight:700}), t, a], PXI * 0.1); },
  event:function(top, big, mid, place2){ stack([T(top, 'Graduate', 0.84, 0, {curve:18}), T(big, fo('b'), 0.86, 0, {fill:gold()}), T('— ' + mid + ' —', 'Montserrat', 0.42, 0, {fontWeight:900, charSpacing:150}), sm(place2, 0.5, 'i')], PXI * 0.14); },
  memorial:function(top, name, dates){ var a = T(top, fo('s'), 0.78, 0, {fill:gold()}); var p = new fabric.Rect({width:W1() * 0.42, height:W1() * 0.5, fill:'#8f877d', stroke:gold(), strokeWidth:PXI * 0.08, strokeUniform:true, rx:PXI * 0.12, ry:PXI * 0.12, name:nm('Photo spot (replace with a photo)'), ttKind:'shape'}); place(p, {noSelect:true}); stack([a, p, T(name, fo('b'), 0.7, 0), T(dates, 'Montserrat', 0.42, 0, {fontWeight:700, charSpacing:150})], PXI * 0.14); },
  team:function(name, num, sub){ stack([T(name, 'Graduate', 0.86, 0, {curve:18, fill:gold(), stroke:INK(), strokeWidth:PXI * 0.05}), T(num, fo('b', 1), num.length <= 2 ? 0.56 : 0.8, 0, {stroke:gold(), strokeWidth:PXI * 0.06}), sm(sub, 0.4, 'i')], PXI * 0.1); },
  teamball:function(name, el, sub){ stack([T(name, 'Graduate', 0.86, 0, {curve:18, fill:gold(), stroke:INK(), strokeWidth:PXI * 0.05}), ico(el, 0.42, 'i'), sm(sub, 0.6, 'i')], PXI * 0.12); },
  speed:function(w1, w2, sub){ stack([ico('speed', 0.5, 'g'), T(w1, fo('b'), 0.88, 0, {fontStyle:'italic'}), T(w2, fo('b', 1), w2.length <= 4 ? 0.42 : 0.8, 0, {fill:gold(), fontStyle:'italic'}), sm(sub, 0.62, 'i')], PXI * 0.1); },
  est:function(word, sub){ var st = new fabric.Group([0, 1, 2].map(function(i){ var p = new fabric.Path(ICONS.star, {fill:gold(), left:i * 30, top:i === 1 ? -4 : 0, scaleX:i === 1 ? 1.2 : 1, scaleY:i === 1 ? 1.2 : 1}); return p; }), {name:nm('Stars'), ttKind:'shape'}); st.scaleToWidth(W1() * 0.2); place(st, {noSelect:true});
    stack([st, T(word, fo('r', 1), 0.88, 0, {fontWeight:900}), ico('ddivider', 0.7, 'g'), sm(sub, 0.62, 'i')], PXI * 0.14); },
  heart:function(scr, block, sub){ stack([ico('heart', 0.13, 'a'), T(scr, fo('s'), 0.62, 0, {fill:gold()}), T(block, fo('b'), 0.82, 0), sm(sub, 0.66, 'i')], PXI * 0.1); }
};
var LIB2 = (window.TTTPL || []).map(function(r, i){ return {cat:r[0], n:r[1], recipe:r[2], args:r.slice(3), k:i}; });
TPL.forEach(function(t, i){ LIB2.unshift({cat:'Featured', n:t.n, b:t.b, fonts:t.fonts, k:1000 + i}); });
LIB2.sort(function(a, b){ return (a.cat === 'Featured' ? 0 : 1) - (b.cat === 'Featured' ? 0 : 1) || 0; });
function buildTpl(t){ TK = t.k; TCAT = t.cat; if (canvas === MAINC) LASTCAT = t.cat; if (t.b) t.b(); else R[t.recipe].apply(null, t.args); }
function fontsReady(){ return Promise.all(TFONTS.map(function(f){ return Promise.all([loadFont(f), loadFont(f, 700), loadFont(f, 900)]); })).then(function(){}, function(){}); }
var TP = {cat:'All', q:''}, THUMB = {}, TQ = [], TBUSY = false, tmpC = null;
function thumbKey(t){ return t.k + '|' + S.gcol + '|' + S.W + 'x' + S.H; }
function renderThumb(t){
  var key = thumbKey(t); if (THUMB[key]) return Promise.resolve(THUMB[key]);
  return fontsReady().then(function(){
    var el = document.createElement('canvas'), main = canvas, keepN = JSON.stringify(NAMES), z = 200 / (S.W * PXI);
    if (!tmpC){ tmpC = new fabric.Canvas(el, {renderOnAddRemove:false, enableRetinaScaling:false}); }
    tmpC.clear(); tmpC.setDimensions({width:Math.round(S.W * PXI * z), height:Math.round(S.H * PXI * z)}); tmpC.setZoom(z); tmpC.backgroundColor = S.gcol === 'check' ? '#FFFFFF' : S.gcol;
    canvas = tmpC; var wasLock = LOCK; LOCK = true;
    try { buildTpl(t); } catch(e){} finally { canvas = main; LOCK = wasLock; NAMES = JSON.parse(keepN); }
    tmpC.discardActiveObject(); tmpC.renderAll(); var u = tmpC.toDataURL({format:'jpeg', quality:0.82}); THUMB[key] = u; return u; });
}
function pump(){ if (TBUSY || !TQ.length) return; TBUSY = true; var job = TQ.shift(); renderThumb(job.t).then(function(u){ if (job.img.isConnected) job.img.src = u; }).catch(function(){}).then(function(){ TBUSY = false; setTimeout(pump, 0); }); }
var TIO = 'IntersectionObserver' in window ? new IntersectionObserver(function(es){ es.forEach(function(e){ if (e.isIntersecting){ var img = e.target; TIO.unobserve(img); var t = LIB2[+img.dataset.i]; TQ.push({t:t, img:img}); pump(); } }); }, {root:null, rootMargin:'300px'}) : null;
function drawTpls(){
  var cats = ['All'].concat(LIB2.map(function(t){ return t.cat; }).filter(function(c, i, a){ return a.indexOf(c) === i; }));
  $('tplCats').innerHTML = cats.map(function(c){ var n = c === 'All' ? LIB2.length : LIB2.filter(function(t){ return t.cat === c; }).length; return '<button data-c="' + esc(c) + '" aria-pressed="' + (TP.cat === c) + '">' + esc(c) + ' <span style="opacity:.6">' + n + '</span></button>'; }).join('');
  var q = TP.q.toLowerCase(), list = LIB2.map(function(t, i){ t._i = i; return t; }).filter(function(t){ return (TP.cat === 'All' || t.cat === TP.cat) && (!q || (t.n + ' ' + t.cat + ' ' + (t.args || []).join(' ')).toLowerCase().indexOf(q) > -1); });
  TQ = [];
  $('tplList').innerHTML = list.length ? list.map(function(t){ var u = THUMB[thumbKey(t)]; return '<button data-t="' + t._i + '" title="' + esc(t.n) + '"><img data-i="' + t._i + '" alt="" src="' + (u || 'data:image/gif;base64,R0lGODlhAQABAAAAACw=') + '" style="width:100%;aspect-ratio:' + S.W + '/' + S.H + ';display:block;border-radius:7px;background:' + (S.gcol === 'check' ? '#fff' : S.gcol) + '"><span>' + esc(t.n) + '</span></button>'; }).join('') : '<span class="hint">No templates match. Try another word.</span>';
  $('tplList').querySelectorAll('img[data-i]').forEach(function(img){ if (THUMB[thumbKey(LIB2[+img.dataset.i])]) return; if (TIO) TIO.observe(img); else { TQ.push({t:LIB2[+img.dataset.i], img:img}); } }); pump();
}
$('tplCats').addEventListener('click', function(e){ var b = e.target.closest('button'); if (!b) return; TP.cat = b.dataset.c; drawTpls(); });
$('tplQ').addEventListener('input', function(){ TP.q = this.value; clearTimeout(drawTpls.t); drawTpls.t = setTimeout(drawTpls, 200); });
$('tplList').addEventListener('click', function(e){ var b = e.target.closest('button'); if (!b) return; var t = LIB2[+b.dataset.t];
  if (canvas.getObjects().length && !confirm('Replace the current design with “' + t.n + '”? (Undo brings it back.)')) return;
  status('Loading fonts…'); fontsReady().then(function(){
    LOCK = true; canvas.discardActiveObject(); canvas.getObjects().slice().forEach(function(o){ canvas.remove(o); }); try { buildTpl(t); } catch(err){ status('Template error: ' + err.message, true); } LOCK = false; canvas.requestRenderAll(); snap(true); status('“' + t.n + '” added. Click any piece to change the words, font or color.'); }); });


/* ---------------- preflight ---------------- */
function ptsOf(o){ return o.getCoords(true); }
function objChecks(){
  var objs = canvas.getObjects().filter(function(o){ return o.visible !== false; }), res = [], W = S.W * PXI, Hh = S.H * PXI;
  if (!objs.length) return [{s:'bad', t:'The design is empty.'}];
  var low = [], soft = [], small = [], thin = [], out = [];
  objs.forEach(function(o){
    var b = o.getBoundingRect(true, true); if (b.left < -1 || b.top < -1 || b.left + b.width > W + 1 || b.top + b.height > Hh + 1) out.push(o);
    if (o.type === 'image'){ var d = effDpi(o); if (d < 150) low.push([o, d]); else if (d < 250) soft.push([o, d]); }
    if (isText(o)){ var cap = o.fontSize * o.scaleY * 0.7 / PXI; if (cap < 0.1) small.push([o, cap]); if (o.stroke && o.strokeWidth){ var sw = o.strokeWidth * o.scaleY / PXI; if (sw < 0.012) thin.push([o, sw]); } }
    else if (o.stroke && o.strokeWidth && o.type !== 'image'){ var sw2 = o.strokeWidth * (o.strokeUniform ? 1 : o.scaleY) / PXI; if (sw2 < 0.02) thin.push([o, sw2]); }
  });
  res.push(out.length ? {s:'warn', t:out.length + ' item(s) go past the print area and will be cut off: ' + out.map(function(o){ return esc(o.name || o.type); }).join(', '), fx:'fit'} : {s:'ok', t:'Everything fits inside the ' + S.W + '″ × ' + S.H + '″ print area.'});
  if (low.length) res.push({s:'bad', t:low.map(function(x){ return esc(x[0].name) + ' is only ' + x[1] + ' DPI'; }).join('; ') + '. It will print blurry. Make it smaller, use the 2× upscale, or ask the customer for a bigger file.'});
  else if (soft.length) res.push({s:'warn', t:soft.map(function(x){ return esc(x[0].name) + ' is ' + x[1] + ' DPI'; }).join('; ') + '. Fine from arm’s length, a little soft up close.'});
  else if (objs.some(function(o){ return o.type === 'image'; })) res.push({s:'ok', t:'Artwork resolution is sharp (250+ DPI).'});
  res.push(small.length ? {s:'bad', t:'Text too small to print clean: ' + small.map(function(x){ return '“' + esc(String(x[0].text).slice(0, 18)) + '” ' + x[1].toFixed(2) + '″ tall'; }).join('; ') + '. DTF needs letters at least 0.10″ tall.'} : (objs.some(isText) ? {s:'ok', t:'All text is big enough to print clean.'} : null));
  if (thin.length) res.push({s:'warn', t:'Very thin lines/outlines (' + thin.map(function(x){ return esc(x[0].name) + ' ' + x[1].toFixed(3) + '″'; }).join('; ') + ') may break up or not print. Aim for 0.02″ or thicker.'});
  if (isDTF() && objs.some(function(o){ return o.shadow && o.shadow.blur > 0; })) res.push({s:'warn', t:'Blurred shadows print as weak, speckled ink in DTF. Use a solid shadow.'});
  if (!isDTF() && !$('oMir').checked) res.push({s:'info', t:'Sublimation product: turn on Mirror unless your print software mirrors for you.'});
  return res.filter(Boolean);
}
function quickCheck(){ if (LOCK) return; var r = objChecks(); renderPF(r, false); }
function renderPF(r, full){
  var worst = r.some(function(x){ return x.s === 'bad'; }) ? 'bad' : r.some(function(x){ return x.s === 'warn'; }) ? 'warn' : 'ok';
  var sc = {ok:'✓ Ready to print', warn:'⚠ Printable, check the notes', bad:'✗ Fix before printing'}[worst];
  $('pfBody').innerHTML = '<div class="score ' + worst + '">' + sc + (full ? '' : ' <span style="font-weight:600;font-size:12px">(quick check)</span>') + '</div><ul>' + r.map(function(x){ return '<li class="' + x.s + '"><i>' + ({ok:'✓', warn:'!', bad:'✗', info:'i'})[x.s] + '</i><span>' + x.t + '</span>' + (x.fx ? '<button class="btn sm fx" data-fx="' + x.fx + '">Fix</button>' : '') + '</li>'; }).join('') + '</ul>';
  $('pfBody').querySelectorAll('[data-fx]').forEach(function(b){ b.onclick = function(){ fix(b.dataset.fx); }; });
}
function fix(k){
  if (k === 'hard'){ $('oHard').checked = true; runFull(); }
  else if (k === 'centerH'){ var all = canvas.getObjects(); if (!all.length) return; canvas.discardActiveObject(); var g = new fabric.ActiveSelection(all, {canvas:canvas}); canvas.setActiveObject(g); centerSel('h'); canvas.discardActiveObject(); runFull(); }
  else if (k === 'fit'){ var a = canvas.getObjects(); if (!a.length) return; canvas.discardActiveObject(); var s = new fabric.ActiveSelection(a, {canvas:canvas}); canvas.setActiveObject(s); $('fitW').click(); canvas.discardActiveObject(); canvas.requestRenderAll(); runFull(); }
}
function exportCanvas(scaleDpi){
  var dpi = scaleDpi || 300; EXPORTING = true; var act = canvas.getActiveObject(); canvas.discardActiveObject();
  var c; try { c = canvas.toCanvasElement(dpi / (PXI * Z)); } finally { EXPORTING = false; }
  if (act) canvas.setActiveObject(act); canvas.requestRenderAll();
  // exact pixel size of the print area
  var tw = Math.round(S.W * dpi), th = Math.round(S.H * dpi);
  if (c.width !== tw || c.height !== th){ var f = mk(tw, th); f.getContext('2d').drawImage(c, 0, 0, tw, th); c = f; }
  return c;
}
function inkStats(c){
  var d = idata(c).data, W = c.width, n = 0, semi = 0, near = 0, x0 = W, y0 = c.height, x1 = -1, y1 = -1, g = S.gcol === 'check' ? null : hexRgb(S.gcol), bins = {}, step = Math.max(1, Math.floor(d.length / 4 / 400000));
  for (var p = 0; p < d.length / 4; p += step){ var i = p * 4, a = d[i + 3]; if (!a) continue; n++; if (a > 8 && a < 247) semi++;
    var x = p % W, y = (p - x) / W; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    if (g && a > 128){ var r = d[i] - g[0], gg = d[i + 1] - g[1], b = d[i + 2] - g[2]; if (r * r + gg * gg + b * b < 45 * 45 * 3) near++; }
    if (a > 128){ var k = (d[i] >> 5) + '-' + (d[i + 1] >> 5) + '-' + (d[i + 2] >> 5); bins[k] = (bins[k] || 0) + 1; } }
  var colors = Object.keys(bins).filter(function(k){ return bins[k] > n * 0.004; }).length;
  return {n:n, semi:n ? semi / n : 0, near:n ? near / n : 0, box:x1 < 0 ? null : [x0, y0, x1, y1], colors:colors};
}
function fullChecks(c, hardOn){
  var r = objChecks(), st = inkStats(c), dpi = c.width / S.W;
  if (!st.n) return [{s:'bad', t:'Nothing would print. The design is empty or hidden.'}];
  var bw = (st.box[2] - st.box[0] + 1) / dpi, bh = (st.box[3] - st.box[1] + 1) / dpi, cx = (st.box[0] + st.box[2]) / 2 / dpi - S.W / 2;
  r.push({s:'info', t:'Ink covers <b>' + bw.toFixed(2) + '″ × ' + bh.toFixed(2) + '″</b> of the ' + S.W + '″ × ' + S.H + '″ area.'});
  if (S.prod === 'apparel' && S.pl !== 'chest' && Math.abs(cx) > 0.25) r.push({s:'warn', t:'The design sits ' + Math.abs(cx).toFixed(2) + '″ ' + (cx > 0 ? 'right' : 'left') + ' of center.', fx:'centerH'});
  if (S.prod === 'apparel' && S.pl === 'back' && bw < S.W * 0.55) r.push({s:'info', t:'This is on the small side for a back print (' + bw.toFixed(1) + '″ wide). Most back prints run ' + Math.round(S.W * 0.8) + '–' + S.W + '″.'});
  if (isDTF()){ if (hardOn) r.push({s:'ok', t:'Clean hard edges are on: no half-see-through pixels in the file.'}); else if (st.semi > 0.03) r.push({s:'warn', t:Math.round(st.semi * 100) + '% of the ink is half see-through (soft edges, glows, faded parts). DTF prints those weak and speckled.', fx:'hard'}); else r.push({s:'ok', t:'Edges are clean for DTF.'}); }
  if (st.near > 0.4) r.push({s:'bad', t:Math.round(st.near * 100) + '% of the design is almost the same color as the shirt and will disappear. Change the ink color or the garment.'});
  else if (st.near > 0.12) r.push({s:'warn', t:Math.round(st.near * 100) + '% of the design is close to the shirt color and will be hard to see.'});
  else if (S.gcol !== 'check') r.push({s:'ok', t:'Good contrast against the garment color.'});
  r.push({s:'info', t:st.colors + ' main color' + (st.colors === 1 ? '' : 's') + ' in the design.' + (st.colors > 12 ? ' Full color: fine for DTF / sublimation.' : '')});
  return r;
}
function postFile(c){
  if ($('oHard').checked && isDTF()) c = T_hard(c);
  if ($('oDist').checked) distress(c);
  if ($('oMir').checked){ var m = mk(c.width, c.height), g = m.getContext('2d'); g.translate(m.width, 0); g.scale(-1, 1); g.drawImage(c, 0, 0); c = m; }
  return c;
}
function mulberry(a){ return function(){ a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function distress(c){
  var S9 = Math.max(2, c.width / 900), lw = Math.ceil(c.width / S9), lh = Math.ceil(c.height / S9), n = mk(lw, lh), ng = n.getContext('2d'), id = ng.createImageData(lw, lh), rnd = mulberry(7);
  for (var i = 0; i < lw * lh; i++){ var v = rnd() * 255; id.data[i * 4] = id.data[i * 4 + 1] = id.data[i * 4 + 2] = v; id.data[i * 4 + 3] = 255; }
  ng.putImageData(id, 0, 0); var b = mk(lw, lh), bg = b.getContext('2d'); bg.filter = 'blur(1.1px)'; bg.drawImage(n, 0, 0);
  var up = mk(c.width, c.height), ug = up.getContext('2d'); ug.imageSmoothingEnabled = true; ug.drawImage(b, 0, 0, c.width, c.height);
  var u = ug.getImageData(0, 0, c.width, c.height).data, g = c.getContext('2d'), im = g.getImageData(0, 0, c.width, c.height), d = im.data, hist = new Uint32Array(256), tot = 0;
  for (var k = 0; k < u.length; k += 4) if (d[k + 3]){ hist[u[k]]++; tot++; }
  var acc = 0, thr = 0; for (var t = 0; t < 256; t++){ acc += hist[t]; if (acc >= tot * 0.15){ thr = t; break; } }
  for (var q = 0; q < d.length; q += 4) if (d[q + 3] && u[q] < thr) d[q + 3] = 0;
  g.putImageData(im, 0, 0);
}
function runFull(){ status('Checking the print file…'); setTimeout(function(){ var c = exportCanvas(150); renderPF(fullChecks(c, $('oHard').checked && isDTF()), true); status('Print check done.'); }, 30); }
$('pfRun').onclick = runFull;
['oHard','oDist','oMir'].forEach(function(id){ $(id).onchange = function(){ quickCheck(); }; });

/* ---------------- export ---------------- */
var CRC = (function(){ var t = []; for (var n = 0; n < 256; n++){ var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc(b){ var c = 0xFFFFFFFF; for (var i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function withDpi(ab){ var src = new Uint8Array(ab), ch = new Uint8Array(21), dv = new DataView(ch.buffer); dv.setUint32(0, 9); ch.set([112, 72, 89, 115], 4); dv.setUint32(8, 11811); dv.setUint32(12, 11811); ch[16] = 1; dv.setUint32(17, crc(ch.subarray(4, 17))); var out = new Uint8Array(src.length + 21); out.set(src.subarray(0, 33), 0); out.set(ch, 33); out.set(src.subarray(33), 54); return out; }
function pngBlob(c){ return new Promise(function(res){ c.toBlob(function(b){ b.arrayBuffer().then(function(ab){ res(new Blob([withDpi(ab)], {type:'image/png'})); }); }, 'image/png'); }); }
function fileName(){ var base = ($('fname').value || (canvas.getObjects().filter(isText)[0] || {}).text || 'DESIGN').toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'DESIGN';
  return 'STUDIO_' + base + '_' + areaTag() + '_' + S.W + 'x' + S.H + 'in' + ($('oDist').checked ? '_DISTRESSED' : '') + ($('oMir').checked ? '_MIRROR' : '') + '.png'; }
function finalFile(){ var c = exportCanvas(300), checks = fullChecks(c, $('oHard').checked && isDTF()); renderPF(checks, true); return {c:postFile(c), bad:checks.some(function(x){ return x.s === 'bad'; })}; }
$('dl').onclick = function(){ status('Making the 300 DPI file…'); setTimeout(function(){ var f = finalFile(); if (f.bad && !confirm('The print check found problems (see Preflight). Download anyway?')) { status(''); return; } var nmf = fileName();
  pngBlob(f.c).then(function(b){ var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = nmf; document.body.appendChild(a); a.click(); a.remove(); status('Downloaded ' + nmf + ' (' + f.c.width + ' × ' + f.c.height + ' px, 300 DPI).'); }); }, 30); };
$('lib').onclick = function(){ if (!key()){ status('Open Print Studio from the Command Center (logged in) to save to the Library.', true); return; } status('Saving to Library…');
  setTimeout(function(){ var f = finalFile(), nmf = fileName();
    fetch('/api/library.php?a=mkdir', {method:'POST', headers:{'X-TT-Key':key(), 'Content-Type':'application/json'}, body:JSON.stringify({dir:'1_Print_Files', name:'Studio'})}).catch(function(){})
    .then(function(){ return pngBlob(f.c); }).then(function(b){ var fd = new FormData(); fd.append('a', 'upload'); fd.append('dir', '1_Print_Files/Studio'); fd.append('f[]', b, nmf); return fetch('/api/library.php?a=upload', {method:'POST', headers:{'X-TT-Key':key()}, body:fd}).then(function(r){ return r.json(); }); })
    .then(function(d){ if (d.error) throw new Error(d.error); status('Saved to Library › Print files › Studio: ' + nmf); }).catch(function(e){ status('Could not save (' + e.message + '). Use Download instead.', true); }); }, 30); };
$('toGang').onclick = function(){ status('Adding to the gang sheet…'); setTimeout(function(){ var f = finalFile(); try { var P = parent; P.TTGANG = P.TTGANG || {items:[], seq:0}; P.TTGANG.inbox = (P.TTGANG.inbox || []).concat([{name:fileName().replace(/\.png$/, ''), canvas:f.c, dpi:300}]); status('Added. Open Print Studio › Gang sheet to lay it out with your other files.'); } catch(e){ status('Open this inside the Command Center to use the gang sheet.', true); } }, 30); };
$('printNow').onclick = function(){ var f = finalFile(), w = window.open('', '_blank'); if (!w){ status('Allow pop-ups to print.', true); return; } var u = f.c.toDataURL('image/png'); w.document.write('<!doctype html><title>Print</title><style>@page{margin:.25in}body{margin:0}img{width:' + S.W + 'in;height:' + S.H + 'in}</style><img src="' + u + '" onload="setTimeout(function(){print()},300)">'); w.document.close(); };

/* ---------------- uploads / projects ---------------- */
function listUploads(){
  var box = $('ups'); if (!key()) return; box.innerHTML = '<span class="hint">Loading…</span>';
  fetch('/api/library.php?a=list', {headers:{'X-TT-Key':key()}}).then(function(r){ return r.json(); }).then(function(d){
    var it = (d.items || []).filter(function(i){ return !i.d && /^1_Print_Files\/(Customer_Uploads|Customer_Art)\//.test(i.p) && /\.(png|jpe?g|webp|gif|svg)$/i.test(i.p); }).sort(function(a, b){ return b.m - a.m; }).slice(0, 25);
    box.innerHTML = it.length ? it.map(function(u){ var n = u.p.split('/').pop(); return '<div><span title="' + esc(u.p) + '">' + esc(n.length > 34 ? n.slice(0, 32) + '…' : n) + '<br><span class="hint">' + new Date(u.m * 1000).toLocaleDateString() + '</span></span><button class="btn sm" data-p="' + esc(u.p) + '">Add</button></div>'; }).join('') : '<span class="hint">No customer uploads yet.</span>';
  }).catch(function(){ box.innerHTML = '<span class="hint">Could not load uploads.</span>'; });
}
$('ups').addEventListener('click', function(e){ var b = e.target.closest('[data-p]'); if (!b) return; var p = b.dataset.p; status('Opening ' + p.split('/').pop() + '…');
  fetch('/api/library.php?a=link&p=' + encodeURIComponent(p), {headers:{'X-TT-Key':key()}}).then(function(r){ return r.json(); }).then(function(d){ if (!d.url) throw new Error(d.error || 'no link'); return fetch(d.url); }).then(function(r){ return r.blob(); })
  .then(function(bl){ var f = new File([bl], p.split('/').pop(), {type:bl.type || 'image/png'}); addFiles([f]); }).catch(function(err){ status('Could not open it (' + err.message + ').', true); }); });
$('upsRefresh').onclick = listUploads;
$('upFile').onchange = function(){ addFiles(this.files); this.value = ''; };
function listProjects(){ idbGet('projects').then(function(l){ l = l || []; $('projList').innerHTML = l.length ? l.map(function(n){ return '<div><span>' + esc(n) + '</span><span><button class="btn sm" data-o="' + esc(n) + '">Open</button> <button class="btn sm" data-x="' + esc(n) + '">✕</button></span></div>'; }).join('') : '<span class="hint">No saved designs yet.</span>'; }).catch(function(){}); }
$('projSave').onclick = function(){ var n = ($('projName').value || '').trim() || ('Design ' + new Date().toLocaleString()); snap(true); pack(HIST[HI]).then(function(p){ return idbPut('proj:' + n, p); }).then(function(){ return idbGet('projects'); }).then(function(l){ l = (l || []).filter(function(x){ return x !== n; }); l.unshift(n); return idbPut('projects', l.slice(0, 60)); }).then(function(){ status('Saved “' + n + '” on this computer.'); listProjects(); }).catch(function(e){ status('Could not save the design (' + e.message + ').', true); }); };
$('projList').addEventListener('click', function(e){ var o = e.target.closest('[data-o]'), x = e.target.closest('[data-x]');
  if (o) idbGet('proj:' + o.dataset.o).then(function(p){ if (!p) return; return unpack(p).then(function(j){ restore(j, function(){ snap(true); status('Opened “' + o.dataset.o + '”.'); }); }); });
  if (x && confirm('Delete the saved design “' + x.dataset.x + '”?')) idbDel('proj:' + x.dataset.x).then(function(){ return idbGet('projects'); }).then(function(l){ return idbPut('projects', (l || []).filter(function(n){ return n !== x.dataset.x; })); }).then(listProjects); });
$('projExport').onclick = function(){ snap(true); var j = JSON.parse(HIST[HI]); var ids = {}; (HIST[HI].match(/ttimg:[a-z0-9]+/g) || []).forEach(function(m){ ids[m.slice(6)] = 1; });
  var data = {}; Object.keys(ids).forEach(function(id){ if (IMG[id]) data[id] = IMG[id].toDataURL('image/png'); });
  var b = new Blob([JSON.stringify({ttstudio:1, design:j, images:data})], {type:'application/json'}), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = (($('projName').value || 'design').replace(/[^A-Za-z0-9]+/g, '-')) + '.ttdesign.json'; document.body.appendChild(a); a.click(); a.remove(); };
$('projImport').onchange = function(){ var f = this.files[0]; if (!f) return; var r = new FileReader(); r.onload = function(){ try { var d = JSON.parse(r.result); if (!d.ttstudio) throw new Error('not a Print Studio backup');
  Promise.all(Object.keys(d.images || {}).map(function(id){ return new Promise(function(res){ var im = new Image(); im.onload = function(){ var c = mk(im.width, im.height); c.getContext('2d').drawImage(im, 0, 0); c.__ttid = id; IMG[id] = c; res(); }; im.onerror = res; im.src = d.images[id]; }); })).then(function(){ restore(d.design, function(){ snap(true); status('Backup opened.'); }); });
  } catch(e){ status('Could not open that file (' + e.message + ').', true); } }; r.readAsText(f); this.value = ''; };

/* drag & drop */
var stg = $('stage'), dc = 0;
stg.addEventListener('dragenter', function(e){ e.preventDefault(); dc++; $('drop').classList.add('on'); });
stg.addEventListener('dragover', function(e){ e.preventDefault(); });
stg.addEventListener('dragleave', function(){ if (--dc <= 0){ dc = 0; $('drop').classList.remove('on'); } });
stg.addEventListener('drop', function(e){ e.preventDefault(); dc = 0; $('drop').classList.remove('on'); addFiles(e.dataTransfer.files); });


/* ---------------- mockups ---------------- */
var MK = {g:'tee', side:'front'};
var SHIRT = {
  tee:'M352 52C392 96 608 96 648 52L880 150 978 392 842 452 800 372V1084H200V372L158 452 22 392 120 150Z',
  crew:'M352 52C392 96 608 96 648 52L870 150C930 330 960 700 980 1000L870 1020 800 520V1084H200V520L130 1020 20 1000C40 700 70 330 130 150Z',
  hood:'M330 70C330 -10 670 -10 670 70L880 160C940 340 965 700 982 1000L872 1022 800 520V1084H200V520L128 1022 18 1000C35 700 60 340 120 160Z'
};
function shade(hex, k){ var r = hexRgb(hex); return rgbHex(r.map(function(v){ return clamp(v * k, 0, 255); })); }
function drawMockVector(){
  var c = $('mkC'), W = 1400, H = 1500; c.width = W; c.height = H; var g = c.getContext('2d'), col = S.gcol === 'check' ? '#FFFFFF' : S.gcol;
  var bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#F3EFE8'); bg.addColorStop(1, '#E2D9CB'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.save(); g.translate(200, 190); var k = 1; g.scale(k, k);
  var path = new Path2D(SHIRT[MK.g]); g.shadowColor = 'rgba(0,0,0,.25)'; g.shadowBlur = 40; g.shadowOffsetY = 18; g.fillStyle = col; g.fill(path); g.shadowColor = 'transparent';
  var sh = g.createLinearGradient(200, 0, 800, 0); sh.addColorStop(0, 'rgba(0,0,0,.10)'); sh.addColorStop(.5, 'rgba(255,255,255,.06)'); sh.addColorStop(1, 'rgba(0,0,0,.12)'); g.fillStyle = sh; g.fill(path);
  g.strokeStyle = shade(col, lum(hexRgb(col)) < .3 ? 1.9 : .8); g.lineWidth = 3;
  if (MK.side === 'front' && MK.g !== 'hood'){ g.beginPath(); g.moveTo(352, 52); g.bezierCurveTo(392, 120, 608, 120, 648, 52); g.stroke(); }
  if (MK.g === 'hood'){ g.beginPath(); if (MK.side === 'front'){ g.moveTo(400, 150); g.bezierCurveTo(430, 230, 570, 230, 600, 150); g.stroke(); g.strokeRect(330, 760, 340, 190); } else { g.moveTo(330, 70); g.bezierCurveTo(360, 260, 640, 260, 670, 70); g.stroke(); } }
  g.beginPath(); g.moveTo(200, 1070); g.lineTo(800, 1070); g.stroke();
  // print: body is ~22 in across (200..800 = 600 units)
  var ppi = 600 / 22, f = exportCanvas(150), dw = S.W * ppi, dh = S.H * ppi, x, y;
  if (S.pl === 'chest' && S.prod === 'apparel'){ x = 560; y = 230; }
  else { x = 500 - dw / 2; y = (MK.g === 'hood' && MK.side === 'front') ? (S.pl === 'front' ? 300 : 220) : (MK.side === 'back' ? 170 : 175); if (MK.g === 'hood' && MK.side === 'back') y = 270; }
  g.save(); g.clip(path); g.globalAlpha = .96; g.drawImage(f, x, y, dw, dh); g.restore();
  g.restore();
  g.fillStyle = '#7A6E60'; g.font = '700 26px system-ui'; g.textAlign = 'center'; g.fillText(areaLabel() + ' · ' + S.W + '″ × ' + S.H + '″ print', W / 2, H - 50);
}

/* real product photos from the stores (same blanks customers see), with the print placed where the store places it */
var BLANK = {crew_black:'/assets/i/i0_eio.webp', crew_gray:'/assets/i/i1_fi0.webp', crew_white:'/assets/i/i2_dbs.webp', hat_black:'/assets/i/i3_h9k.webp', hat_gray:'/assets/i/i4_kc0.webp', hat_white:'/assets/i/i5_b8s.webp',
  hood_black:'/assets/i/i6_gdc.webp', hood_gray:'/assets/i/i7_fiw.webp', hood_white:'/assets/i/i8_dh0.webp', jog_black:'/assets/i/i9_gmc.webp', jog_gray:'/assets/i/ia_qe4.webp', jog_white:'/assets/i/ib_jqc.webp',
  mug_black:'/assets/i/ic_394.webp', mug_gray:'/assets/i/id_2z8.webp', mug_white:'/assets/i/ie_2jc.webp', sock_black:'/assets/i/if_kdk.webp', sock_gray:'/assets/i/ig_wmg.webp', sock_white:'/assets/i/ih_jy8.webp',
  tee_black:'/assets/i/ii_byg.webp', tee_gray:'/assets/i/ij_dds.webp', tee_white:'/assets/i/ik_blw.webp', tote_black:'/assets/i/il_f7o.webp', tote_gray:'/assets/i/im_nsc.webp', tote_white:'/assets/i/in_e3k.webp',
  tum_black:'/assets/i/io_7l0.webp', tum_gray:'/assets/i/ip_5t0.webp', tum_white:'/assets/i/iq_650.webp'};
var MKA = {crew:{top:0.244, ppi:0.0326}, tee:{top:0.244, ppi:0.0267}, hood:{top:0.363, ppi:0.0228}};   // same placement as the store preview
var qq = function(a){ return a.map(function(p){ return [p[0] / 1024, p[1] / 1024, p[2] / 1024, p[3]]; }); };
var MKS = {mug:{black:[[0.471, 0.522, 0.278, 0]]}, tote:{black:qq([[517,640,340,0]]), gray:qq([[519,690,355,0]]), white:qq([[510,665,330,0]])}, hat:{black:qq([[516,400,280,0]]), gray:qq([[512,405,290,0]]), white:qq([[512,430,280,0]])},
  jog:{black:qq([[612,350,145,0]]), gray:qq([[625,380,140,0]]), white:qq([[610,350,140,0]])}, sock:{black:qq([[400,330,150,0],[625,330,150,0]]), gray:qq([[345,330,150,0],[672,330,150,0]]), white:qq([[362,370,130,-18],[642,350,140,5]])},
  tum:{black:qq([[508,625,420,-90]]), gray:qq([[512,610,410,-90]]), white:qq([[512,600,440,-90]])}};
var BL = {};
function mockKind(){ return S.prod === 'apparel' ? MK.g : ({tote:'tote', hat:'hat', jog:'jog', mug:'mug', mugwrap:'mug', tum:'tum', sock:'sock'})[S.prod] || null; }
function mockColor(){ if (MK.col) return MK.col; var c = S.gcol; if (c === 'check') return 'white'; var l = lum(hexRgb(c)); return l < 0.3 ? 'black' : l > 0.75 ? 'white' : 'gray'; }
function loadBlank(k){ if (!BLANK[k]) return Promise.reject(); if (!BL[k]) BL[k] = new Promise(function(res, rej){ var im = new Image(); im.onload = function(){ res(im); }; im.onerror = function(){ delete BL[k]; rej(); }; im.src = BLANK[k]; }); return BL[k]; }
function inkCrop(c){ var st = inkStats(c); if (!st.box) return c; var b = st.box, o = mk(b[2] - b[0] + 1, b[3] - b[1] + 1); o.getContext('2d').drawImage(c, -b[0], -b[1]); return o; }
// only the real store product photos are used for mockups (no drawn shirts)
function mockNote(t){ var c = $('mkC'), W = 1400, g; c.width = W; c.height = 500; g = c.getContext('2d'); g.fillStyle = '#F3EFE8'; g.fillRect(0, 0, W, 500); g.fillStyle = '#7A6E60'; g.font = '700 34px system-ui'; g.textAlign = 'center'; t.match(/.{1,60}(\s|$)/g).forEach(function(l, i){ g.fillText(l.trim(), W / 2, 200 + i * 48); }); status(t, true); }
function drawMock(){
  var kind = mockKind(), col = mockColor();
  if (!kind) { mockNote('Mockups use the real product photos from your stores. Pick a product your stores sell (Size tab) to see it.'); return Promise.reject(new Error('no store photo for this product')); }
  return loadBlank(kind + '_' + col).then(function(im){
    var c = $('mkC'), W = 1400, H = 1480; c.width = W; c.height = H; var g = c.getContext('2d');
    g.fillStyle = '#F3EFE8'; g.fillRect(0, 0, W, H); g.drawImage(im, 0, 0, W, W);
    var f = exportCanvas(200), lay = mk(W, W), lg = lay.getContext('2d'); lg.imageSmoothingQuality = 'high';
    if (MKA[kind]){ var a = MKA[kind], dw = S.W * a.ppi * W, dh = S.H * a.ppi * W, x, y;
      if (S.pl === 'chest'){ x = W * 0.6 - dw / 2; y = (a.top + 0.02) * W; } else { x = W / 2 - dw / 2; y = a.top * W; }
      lg.drawImage(f, x, y, dw, dh);
    } else { var art = inkCrop(f), sp = (MKS[kind][col] || MKS[kind].black);
      sp.forEach(function(p){ var w = p[2] * W, h = w * art.height / art.width; lg.save(); lg.translate(p[0] * W, p[1] * W); lg.rotate(p[3] * Math.PI / 180); lg.drawImage(art, -w / 2, -h / 2, w, h); lg.restore(); }); }
    lg.globalCompositeOperation = 'source-atop'; lg.globalAlpha = 0.22; lg.drawImage(im, 0, 0, W, W); lg.globalAlpha = 1; lg.globalCompositeOperation = 'source-over';   // fabric folds show through the ink
    g.globalAlpha = 0.97; g.drawImage(lay, 0, 0); g.globalAlpha = 1;
    g.fillStyle = '#7A6E60'; g.font = '700 28px system-ui'; g.textAlign = 'center'; g.fillText(areaLabel() + ' · ' + S.W + '″ × ' + S.H + '″ print · ' + col + (MKA[kind] && S.pl !== 'back' ? ' · front print shown on the store photo' : ''), W / 2, W + 52);
  }, function(){ mockNote('The real product photo did not load. Check your connection and tap the color again.'); throw new Error('the real product photo did not load'); });
}
$('mock').onclick = function(){ if (!canvas.getObjects().length){ status('Add something to the design first.', true); return; } if (S.prod === 'apparel'){ MK.g = S.gar; MK.side = S.pl === 'back' ? 'back' : 'front'; } segPick('mkG', MK.g); segPick('mkS', MK.side); $('mockM').hidden = false; MK.col = null; segPick('mkC2', mockColor()); $('mkG').hidden = S.prod !== 'apparel'; drawMock().catch(function(){}); };
$('mkX').onclick = function(){ $('mockM').hidden = true; MK.col = null; };
$('mkC2').addEventListener('click', function(e){ var b = e.target.closest('button'); if (!b) return; MK.col = b.dataset.v; segPick('mkC2', MK.col); drawMock().catch(function(){}); });
$('mkG').addEventListener('click', function(e){ var b = e.target.closest('button'); if (!b) return; MK.g = b.dataset.v; segPick('mkG', MK.g); drawMock().catch(function(){}); });
$('mkS').addEventListener('click', function(e){ var b = e.target.closest('button'); if (!b) return; MK.side = b.dataset.v; segPick('mkS', MK.side); drawMock().catch(function(){}); });
$('mkDl').onclick = function(){ $('mkC').toBlob(function(b){ var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = fileName().replace(/^STUDIO_/, 'MOCKUP_').replace(/\.png$/, '.jpg'); document.body.appendChild(a); a.click(); a.remove(); }, 'image/jpeg', 0.92); };

/* ---------------- your own fonts ---------------- */
function addFontFace(name, buf){ var ff = new FontFace(name, buf); return ff.load().then(function(f){ document.fonts.add(f); FONT_OK[name + '|400|normal'] = Promise.resolve(); if (FONTS.indexOf(name) < 0){ FONTS.push(name); var cat = FONTCATS.filter(function(c){ return c[0] === 'My fonts'; })[0]; if (!cat){ cat = ['My fonts', []]; FONTCATS.unshift(cat); } cat[1].push(name); } drawFonts(); }); }
function drawFonts(){ $('fontList').innerHTML = FONTCATS.map(function(c){ return '<div class="fcat">' + c[0] + '</div>' + c[1].map(function(f){ return '<button data-f="' + esc(f) + '" style="font-family:\'' + esc(f) + '\'" title="' + esc(f) + '">' + esc(f) + '</button>'; }).join(''); }).join(''); }
$('fontUp').onchange = function(){ var f = this.files[0]; if (!f) return; var name = f.name.replace(/\.[^.]+$/, '').replace(/[^A-Za-z0-9 _-]+/g, ' ').trim() || 'My Font';
  f.arrayBuffer().then(function(buf){ return addFontFace(name, buf).then(function(){ return idbGet('fonts').then(function(m){ m = m || {}; m[name] = buf; return idbPut('fonts', m); }); }); })
  .then(function(){ status('Font “' + name + '” added. It is under My fonts and stays on this computer.'); }).catch(function(e){ status('Could not use that font (' + (e && e.message || 'unsupported file') + ').', true); }); this.value = ''; };
idbGet('fonts').then(function(m){ Object.keys(m || {}).forEach(function(n){ addFontFace(n, m[n]).catch(function(){}); }); }).catch(function(){});


/* ---------------- My Art Vault picker ---------------- */
var VL = null;
function vaultDraw(){
  var V = window.TTVAULT; if (!V) return;
  if (!key()){ $('vGrid').innerHTML = '<span class="hint" style="grid-column:1/-1">Open from the Command Center (logged in) to see your vault.</span>'; return; }
  if (!VL){ $('vGrid').innerHTML = '<span class="hint" style="grid-column:1/-1">Loading…</span>'; V.list().then(function(l){ VL = l; var cur = $('vCol').value; $('vCol').innerHTML = '<option value="">All collections</option>' + l.cols.map(function(c){ return '<option' + (c === cur ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join(''); vaultDraw(); }).catch(function(e){ $('vGrid').innerHTML = '<span class="hint" style="grid-column:1/-1">Vault not set up yet. Open Print Studio › Art Vault once.</span>'; }); return; }
  var q = $('vQ').value.toLowerCase(), c = $('vCol').value, list = VL.files.filter(function(f){ return f.img && (!c || f.col === c) && (!q || (f.name + ' ' + f.col).toLowerCase().indexOf(q) > -1); }).slice(0, 150);
  $('vGrid').innerHTML = list.length ? list.map(function(f){ var i = VL.files.indexOf(f); return '<button data-v="' + i + '" title="' + esc(f.name) + '" style="border:1px solid var(--line);border-radius:8px;padding:3px;background:#fff repeating-conic-gradient(#e9e4dc 0 25%,#fff 0 50%) 0 0/10px 10px;cursor:pointer;aspect-ratio:1;display:grid;place-items:center"><img data-t="' + i + '" alt="" style="max-width:100%;max-height:100%"></button>'; }).join('') : '<span class="hint" style="grid-column:1/-1">' + (VL.files.length ? 'Nothing matches.' : 'Your vault is empty. Upload your art in Print Studio › Art Vault.') + '</span>';
  $('vGrid').querySelectorAll('img[data-t]').forEach(function(img){ window.TTVAULT.thumb(VL.files[+img.dataset.t]).then(function(t){ if (t) img.src = t.u; }); });
}
$('vQ').addEventListener('input', function(){ clearTimeout(vaultDraw.t); vaultDraw.t = setTimeout(vaultDraw, 150); });
$('vCol').addEventListener('change', vaultDraw);
$('vRefresh').onclick = function(){ VL = null; vaultDraw(); };
$('vGrid').addEventListener('click', function(e){ var b = e.target.closest('[data-v]'); if (!b) return; var f = VL.files[+b.dataset.v]; status('Opening ' + f.name + '…');
  window.TTVAULT.art(f.p).then(function(x){ var im = addImageCanvas(x.canvas, x.name, x.hasDpi ? {inches:Math.min(S.W, x.canvas.width / x.dpi)} : {}); im.ttOrig = im.ttRestore; snap(true); status(f.name + ' added' + (x.hasDpi ? ' at its saved print size.' : '.') + ' Check Preflight before printing.'); }).catch(function(err){ status('Could not open it (' + err.message + ').', true); }); });

/* ---------------- zoom ---------------- */
window.ZM = 1;
function zoomTo(z){ window.ZM = clamp(z, 0.5, 4); fitView(); }
$('zIn').onclick = function(){ zoomTo(window.ZM * 1.5); }; $('zOut').onclick = function(){ zoomTo(window.ZM / 1.5); }; $('zFit').onclick = function(){ zoomTo(1); };

/* ---------------- align & distribute ---------------- */
$('alignSel').onchange = function(){ var k = this.value; this.value = ''; if (!k) return; var a = sel(); if (!a){ status('Select one or more pieces first.', true); return; }
  var objs = a.type === 'activeSelection' ? a.getObjects().slice() : [a], multi = objs.length > 1;
  if (multi) canvas.discardActiveObject();
  var R2 = objs.map(function(o){ return o.getBoundingRect(true, true); }), box = multi ? R2.reduce(function(b, r){ return {l:Math.min(b.l, r.left), t:Math.min(b.t, r.top), r:Math.max(b.r, r.left + r.width), b:Math.max(b.b, r.top + r.height)}; }, {l:1e9, t:1e9, r:-1e9, b:-1e9}) : {l:0, t:0, r:S.W * PXI, b:S.H * PXI};
  var mv = function(o, dx, dy){ o.set({left:o.left + dx, top:o.top + dy}); o.setCoords(); };
  if (k === 'dh' || k === 'dv'){ if (objs.length < 3){ status('Select 3 or more pieces to space them evenly.', true); } else { var ax = k === 'dh', ord = objs.map(function(o, i){ return {o:o, r:R2[i]}; }).sort(function(p, q){ return ax ? p.r.left - q.r.left : p.r.top - q.r.top; });
      var tot = ord.reduce(function(s2, p){ return s2 + (ax ? p.r.width : p.r.height); }, 0), span = ax ? box.r - box.l : box.b - box.t, gap = (span - tot) / (ord.length - 1), pos = ax ? box.l : box.t;
      ord.forEach(function(p){ if (ax) mv(p.o, pos - p.r.left, 0); else mv(p.o, 0, pos - p.r.top); pos += (ax ? p.r.width : p.r.height) + gap; }); } }
  else objs.forEach(function(o, i){ var r = R2[i];
    if (k === 'l') mv(o, box.l - r.left, 0); if (k === 'r') mv(o, box.r - (r.left + r.width), 0); if (k === 'ch') mv(o, (box.l + box.r) / 2 - (r.left + r.width / 2), 0);
    if (k === 't') mv(o, 0, box.t - r.top); if (k === 'b') mv(o, 0, box.b - (r.top + r.height)); if (k === 'cv') mv(o, 0, (box.t + box.b) / 2 - (r.top + r.height / 2)); });
  if (multi){ var s2 = new fabric.ActiveSelection(objs, {canvas:canvas}); canvas.setActiveObject(s2); }
  canvas.requestRenderAll(); snap(); refresh(); };

/* ---------------- design colors, palettes, flip ---------------- */
function hx(c){ try { return '#' + new fabric.Color(c).toHex().toUpperCase(); } catch(e){ return null; } }
function walkAll(fn){ var w = function(o){ if (o._objects && o.type !== 'image') o._objects.forEach(w); fn(o); }; canvas.getObjects().forEach(w); }
function colorsIn(){ var m = {}; var add = function(c, w){ if (typeof c !== 'string' || !c || c === 'none' || c === 'transparent') return; var h = hx(c); if (h) m[h] = (m[h] || 0) + w; };
  walkAll(function(o){ if (o.type === 'image' || (o._objects && o.type !== 'path')) return; var w = Math.max(1, (o.width || 1) * (o.height || 1) * Math.abs(o.scaleX || 1) * Math.abs(o.scaleY || 1));
    if (o.fill && o.fill.colorStops) o.fill.colorStops.forEach(function(st){ add(st.color, w / 2); }); else add(o.fill, w); if (o.stroke && o.strokeWidth) add(o.stroke, w * 0.15); if (o.shadow) add(o.shadow.color, w * 0.08); });
  return Object.keys(m).sort(function(a, b){ return m[b] - m[a]; }); }
function swapColors(map){ walkAll(function(o){ if (o.type === 'image') return; var ch = false;
    if (o.fill && o.fill.colorStops){ o.fill.colorStops.forEach(function(st){ var h = hx(st.color); if (h && map[h]){ st.color = map[h]; ch = true; } }); }
    else if (typeof o.fill === 'string'){ var h1 = hx(o.fill); if (h1 && map[h1]){ o.set('fill', map[h1]); ch = true; } }
    if (typeof o.stroke === 'string'){ var h2 = hx(o.stroke); if (h2 && map[h2]){ o.set('stroke', map[h2]); ch = true; } }
    if (o.shadow && o.shadow.color){ var h3 = hx(o.shadow.color); if (h3 && map[h3]){ o.shadow.color = map[h3]; ch = true; } }
    if (ch){ o.dirty = true; if (o.group) o.group.dirty = true; } });
  canvas.getObjects().forEach(function(o){ o.dirty = true; }); canvas.requestRenderAll(); snap(); drawColors(); }
var PICK = null;
function drawColors(){ var cs = colorsIn(); $('dColors').innerHTML = cs.length ? cs.slice(0, 14).map(function(c){ return '<button class="btn sm" data-dc="' + c + '" title="' + c + ' (tap to change)" style="width:30px;height:30px;padding:0;background:' + c + ';border:2px solid #E4DACB"></button>'; }).join('') : '<span class="hint">No colors yet.</span>'; }
$('dColors').addEventListener('click', function(e){ var b = e.target.closest('[data-dc]'); if (!b) return; PICK = b.dataset.dc; var p = $('dColPick'); p.value = PICK.toLowerCase(); p.click(); });
$('dColPick').addEventListener('change', function(){ if (!PICK) return; var m = {}; m[PICK] = this.value.toUpperCase(); swapColors(m); PICK = null; });
var PALS = [['Gold, cream & black', ['#C9A24E','#F5EBDA','#1C1815','#B3202A']], ['Red, white & blue', ['#B3202A','#FFFFFF','#1F2A44','#C9A24E']], ['Royal purple & gold', ['#5B2A86','#E8C473','#F5EBDA','#1C1815']], ['Navy & gold (GGFG)', ['#1A3A5C','#D4AF37','#F9F5EF','#2E7D5E']], ['Pastel', ['#F2B8C6','#A7D8DE','#F9E79F','#C3B1E1']], ['Earth tones', ['#8B5E34','#D9C7A3','#556B2F','#3E2C23']], ['Neon', ['#39FF14','#FF2E88','#00E5FF','#FFE600']], ['Sunset', ['#FF7A00','#FF3D7F','#7B2FF7','#FFD166']], ['All white', ['#FFFFFF','#FFFFFF','#FFFFFF','#FFFFFF']], ['All black', ['#1C1815','#1C1815','#1C1815','#1C1815']], ['All gold', ['#C9A24E','#C9A24E','#C9A24E','#C9A24E']]];
$('palSel').innerHTML += PALS.map(function(p, i){ return '<option value="' + i + '">' + p[0] + '</option>'; }).join('');
$('palSel').onchange = function(){ var i = this.value; this.value = ''; if (i === '') return; var pal = PALS[+i][1], cs = colorsIn(), m = {}; cs.forEach(function(c, k){ m[c] = pal[k % pal.length]; }); swapColors(m); status('Palette “' + PALS[+i][0] + '” applied. Undo to go back.'); };
$('flipShirt').onclick = function(){ var m = {}; colorsIn().forEach(function(c){ var l = lum(hexRgb(c)); if (l < 0.3) m[c] = '#F5EBDA'; else if (l > 0.8) m[c] = '#1C1815'; }); if (!Object.keys(m).length){ status('Nothing to flip: the colors are mid-tones.', true); return; } swapColors(m); var d = inkLight(); S.gcol = d ? '#FFFFFF' : '#1B1917'; segPick('gcol', S.gcol); fitView(); status('Flipped for a ' + (d ? 'light' : 'dark') + ' shirt.'); };

/* ---------------- brand kits ---------------- */
var KITS0 = [
  {n:'Threaded Truths', c:['#C9A24E','#F5EBDA','#1C1815','#B3202A'], f:{head:'Anton', serif:'Cinzel', script:'Great Vibes'}},
  {n:'Say What You Want', c:['#F5EBDA','#C9A24E','#1C1815','#B3202A'], f:{head:'Anton', serif:'Playfair Display', script:'Pacifico'}},
  {n:'Dr. Robert D Graham', c:['#C9A24E','#F5EBDA','#1C1815'], f:{head:'Cinzel', serif:'Cinzel', script:'Great Vibes'}},
  {n:'3G’s Built By Faith', c:['#C9A24E','#FFFFFF','#1C1815'], f:{head:'Bowlby One SC', serif:'Cinzel', script:'Kaushan Script'}},
  {n:'Grahams Global Fundraising (locked)', c:['#D4AF37','#F9F5EF','#1A3A5C','#2E7D5E','#0D1F2D'], f:{head:'Oswald', serif:'Playfair Display', script:'Great Vibes'}},
  {n:'The Blueprint Academy', c:['#E8C473','#F5EBDA','#1F2A44'], f:{head:'Bebas Neue', serif:'Libre Baskerville', script:'Satisfy'}},
  {n:'Rainbows Blessing Hands', c:['#E63946','#F4A261','#2A9D8F','#457B9D','#F5EBDA'], f:{head:'Titan One', serif:'Playfair Display', script:'Pacifico'}}
];
function kits(){ var mine = []; try { mine = JSON.parse(localStorage.getItem('ttKits') || '[]'); } catch(e){} return KITS0.concat(mine.map(function(k){ k.mine = 1; return k; })); }
function drawKits(){ var ks = kits(), cur = $('kitSel').value; $('kitSel').innerHTML = ks.map(function(k, i){ return '<option value="' + i + '"' + (String(i) === cur ? ' selected' : '') + '>' + esc(k.n) + (k.mine ? ' (mine)' : '') + '</option>'; }).join(''); kitInfo(); }
function kitInfo(){ var k = kits()[+$('kitSel').value || 0]; if (!k) return; $('kitInfo').innerHTML = k.c.map(function(c){ return '<span style="display:inline-block;width:14px;height:14px;border-radius:4px;background:' + c + ';border:1px solid #0002;vertical-align:-2px;margin-right:3px"></span>'; }).join('') + ' ' + esc(k.f.head) + ' · ' + esc(k.f.serif) + ' · ' + esc(k.f.script) + (/locked/.test(k.n) ? '' : k.mine ? '' : ' <span class="hint">(starter colors: save your exact ones as a new kit)</span>'); }
$('kitSel').onchange = kitInfo;
function role(f){ if (FS.s.indexOf(f) > -1 || /Vibes|Script|Pacifico|Satisfy|Allura|Yellowtail|Lobster|Shrikhand/.test(f)) return 'script'; if (/Cinzel|Playfair|Baskerville|Old Standard|Abril/.test(f)) return 'serif'; if (f === 'Montserrat' || f === 'Poppins') return null; return 'head'; }
$('kitApply').onclick = function(){ var k = kits()[+$('kitSel').value || 0]; if (!k || !canvas.getObjects().length) return; status('Applying “' + k.n + '”…');
  Promise.all([k.f.head, k.f.serif, k.f.script].map(function(f){ return Promise.all([loadFont(f), loadFont(f, 700)]); })).then(function(){
    LOCK = true; walkAll(function(o){ if (!isText(o)) return; var r = role(o.fontFamily); if (r){ o.set('fontFamily', k.f[r]); if (o.curve) applyCurve(o); else o.initDimensions(); o.setCoords(); } }); LOCK = false;
    var cs = colorsIn(), m = {}; cs.forEach(function(c, i){ m[c] = k.c[i % k.c.length]; }); swapColors(m); status('Brand kit “' + k.n + '” applied. Undo to go back.'); }); };
$('kitSave').onclick = function(){ var n = prompt('Name this brand kit (colors and fonts from the current design):'); if (!n) return; var cnt = {head:{}, serif:{}, script:{}};
  walkAll(function(o){ if (isText(o)){ var r = role(o.fontFamily); if (r) cnt[r][o.fontFamily] = (cnt[r][o.fontFamily] || 0) + 1; } });
  var top = function(m, d){ var ks = Object.keys(m).sort(function(a, b){ return m[b] - m[a]; }); return ks[0] || d; };
  var k = {n:n.slice(0, 40), c:colorsIn().slice(0, 6), f:{head:top(cnt.head, 'Anton'), serif:top(cnt.serif, 'Cinzel'), script:top(cnt.script, 'Great Vibes')}};
  if (!k.c.length){ status('Add some colors to the design first.', true); return; }
  var mine = []; try { mine = JSON.parse(localStorage.getItem('ttKits') || '[]'); } catch(e){} mine.push(k); try { localStorage.setItem('ttKits', JSON.stringify(mine)); } catch(e){}
  drawKits(); $('kitSel').value = String(kits().length - 1); kitInfo(); status('Kit “' + k.n + '” saved on this computer.'); };
$('kitDel').onclick = function(){ var i = +$('kitSel').value, k = kits()[i]; if (!k || !k.mine){ status('Only kits you saved can be removed.', true); return; } if (!confirm('Remove the kit “' + k.n + '”?')) return; var mine = JSON.parse(localStorage.getItem('ttKits') || '[]'); mine.splice(i - KITS0.length, 1); localStorage.setItem('ttKits', JSON.stringify(mine)); $('kitSel').value = '0'; drawKits(); };
drawKits();

/* ---------------- team names & numbers ---------------- */
function textLayers(){ return canvas.getObjects().filter(isText); }
function drawRoster(){ var t = textLayers(), opts = '<option value="">— none —</option>' + t.map(function(o, i){ return '<option value="' + canvas.getObjects().indexOf(o) + '">' + esc(String(o.text).replace(/\s+/g, ' ').slice(0, 24)) + '</option>'; }).join('');
  ['rName','rNum'].forEach(function(id){ var cur = $(id).value; $(id).innerHTML = opts; if (cur) $(id).value = cur; });
  if (!$('rName').value){ var nm1 = t.filter(function(o){ return /[A-Za-z]/.test(o.text) && !/^\d+$/.test(o.text); }).sort(function(a, b){ return b.fontSize * b.scaleY - a.fontSize * a.scaleY; })[0]; if (nm1) $('rName').value = canvas.getObjects().indexOf(nm1); }
  if (!$('rNum').value){ var n1 = t.filter(function(o){ return /^\s*#?\d{1,3}\s*$/.test(o.text); })[0]; if (n1) $('rNum').value = canvas.getObjects().indexOf(n1); } }
function rosterRun(dest){
  var rows = $('rList').value.split(/\n+/).map(function(l){ return l.trim(); }).filter(Boolean).map(function(l){ var m = l.split(/\s*[,|\t]\s*/); var num = m.length > 1 ? m[m.length - 1] : (/^\d+$/.test(m[0]) ? m[0] : ''); var name = m.length > 1 ? m.slice(0, -1).join(' ') : (/^\d+$/.test(m[0]) ? '' : m[0]); return {name:name, num:num}; });
  var objs = canvas.getObjects(), nO = objs[+$('rName').value], uO = objs[+$('rNum').value];
  if ($('rName').value === '') nO = null; if ($('rNum').value === '') uO = null;
  if (!rows.length){ $('rSt').textContent = 'Type the roster first.'; return; } if (!nO && !uO){ $('rSt').textContent = 'Pick the name and/or number layer.'; return; }
  if (dest === 'lib' && !key()){ $('rSt').textContent = 'Open from the Command Center (logged in) to save to the Library.'; return; }
  var keep = [nO, uO].filter(Boolean).map(function(o){ return {o:o, text:o.text, fs:o.fontSize, w:o.getScaledWidth()}; }), out = [], i = 0;
  var setT2 = function(k, t){ if (!k || t === '') return; var o = k.o; o.set({text:t, fontSize:k.fs}); if (o.curve) applyCurve(o); else o.initDimensions(); var cp = o.getCenterPoint(); if (o.getScaledWidth() > k.w * 1.04){ o.set('fontSize', k.fs * k.w / o.getScaledWidth()); if (o.curve) applyCurve(o); else o.initDimensions(); } o.setPositionByOrigin(cp, 'center', 'center'); o.setCoords(); };
  LOCK = true; $('rSt').textContent = 'Making ' + rows.length + ' files…';
  (function next(){
    if (i >= rows.length){ keep.forEach(function(k){ k.o.set({text:k.text, fontSize:k.fs}); if (k.o.curve) applyCurve(k.o); else k.o.initDimensions(); k.o.setCoords(); }); LOCK = false; canvas.requestRenderAll();
      if (dest === 'gang'){ try { var P = parent; P.TTGANG = P.TTGANG || {items:[], seq:0}; P.TTGANG.inbox = (P.TTGANG.inbox || []).concat(out.map(function(x){ return {name:x.name, canvas:x.c, dpi:300}; })); $('rSt').textContent = out.length + ' files sent to the gang sheet. Open Print Studio › Gang sheet.'; } catch(e){ $('rSt').textContent = 'Open inside the Command Center to use the gang sheet.'; } }
      else { var n2 = 0; fetch('/api/library.php?a=mkdir', {method:'POST', headers:{'X-TT-Key':key(), 'Content-Type':'application/json'}, body:JSON.stringify({dir:'1_Print_Files', name:'Team_Rosters'})}).catch(function(){}).then(function(){ return out.reduce(function(p, x){ return p.then(function(){ return pngBlob(x.c).then(function(b){ var fd = new FormData(); fd.append('a', 'upload'); fd.append('dir', '1_Print_Files/Team_Rosters'); fd.append('f[]', b, x.name + '.png'); return fetch('/api/library.php?a=upload', {method:'POST', headers:{'X-TT-Key':key()}, body:fd}).then(function(){ n2++; $('rSt').textContent = 'Saved ' + n2 + ' of ' + out.length + '…'; }); }); }); }, Promise.resolve()); }).then(function(){ $('rSt').textContent = 'Saved ' + n2 + ' files to Library › Print files › Team_Rosters.'; }); }
      return; }
    var r = rows[i]; keep.forEach(function(k){ setT2(k, k.o === nO ? r.name : r.num); });
    var f = finalFile(); out.push({c:f.c, name:('ROSTER_' + (r.name || 'PLAYER') + '_' + (r.num || '') + '_' + areaTag()).toUpperCase().replace(/[^A-Z0-9_]+/g, '-')}); i++; $('rSt').textContent = 'Made ' + i + ' of ' + rows.length + '…'; setTimeout(next, 10); })();
}
$('rGang').onclick = function(){ rosterRun('gang'); }; $('rLib').onclick = function(){ rosterRun('lib'); };

/* ---------------- listing kit ---------------- */
var LASTCAT = '';
function tc(t){ return String(t).toLowerCase().replace(/(^|\s|-)\S/g, function(m){ return m.toUpperCase(); }); }
function listing(v){
  var texts = textLayers().sort(function(a, b){ return b.fontSize * b.scaleY - a.fontSize * a.scaleY; }).slice(0, 2).sort(function(a, b){ return a.getBoundingRect(true).top - b.getBoundingRect(true).top; }).map(function(o){ return String(o.text).replace(/\s+/g, ' ').trim(); }).filter(function(t){ return t.length > 1 && !/^\d{4}$/.test(t); });
  var main = tc(texts.slice(0, 2).join(' ').replace(/[“”"]/g, '')) || 'Custom Design', gar = S.prod === 'apparel' ? GN[S.gar] : (PROD[S.prod] ? PROD[S.prod][2] : 'Custom Print'), cat = LASTCAT || '';
  var theme = /Faith|Church/.test(cat) ? ['Christian','Faith','Bible Verse','Church','Jesus'] : /Family/.test(cat) ? ['Family','Reunion','Matching','Family Trip','Gift'] : /Sports/.test(cat) ? ['Team','Sports','Game Day','Coach','Season'] : /Memorial/.test(cat) ? ['Memorial','In Loving Memory','Remembrance','RIP','Tribute'] : /Celebr/.test(cat) ? ['Birthday','Celebration','Party','Gift','Squad'] : /Fundraising/.test(cat) ? ['Fundraiser','Charity','Community','Volunteer','Nonprofit'] : ['Motivational','Inspirational','Statement','Gift','Positive'];
  var leads = [' – ', ' | ', ' · '], L = leads[v % 3];
  var title = (main + ' ' + gar + L + theme[0] + ' ' + (v % 2 ? 'Shirt Gift' : 'Apparel') + L + 'Custom Printed in Florida').slice(0, 140);
  var desc = [main + ' — ' + (v % 2 ? 'say it loud and wear it proud.' : 'made to be noticed.'), '', 'Printed by hand in Davenport, Florida with premium DTF ink: bright, soft and built to last wash after wash.', '', '• ' + gar + (S.prod === 'apparel' ? ' · ' + ({back:'back',front:'front',chest:'left chest'})[S.pl] + ' print' : ''), '• Print size about ' + S.W + '″ × ' + S.H + '″', '• Ships in 1–2 business days', '• Group, church, team and family orders welcome', '', 'Care: wash inside out in cold water, tumble dry low, do not iron the print.'].join('\n');
  var tags = [main.slice(0, 20), theme[0] + ' shirt', theme[1] + ' gift', theme[2], theme[3], theme[4] + ' tee', gar.toLowerCase().slice(0, 20), 'custom shirt', 'gift for her', 'gift for him', 'matching shirts', 'made in florida', 'dtf print'].map(function(t){ return t.toLowerCase().slice(0, 20); });
  return 'TITLE\n' + title + '\n\nDESCRIPTION\n' + desc + '\n\nTAGS (13)\n' + tags.join(', ');
}
var LV = 0; $('lkRe').onclick = function(){ LV++; $('lkText').value = listing(LV); };
$('lkCopy').onclick = function(){ var t = $('lkText'); t.select(); (navigator.clipboard ? navigator.clipboard.writeText(t.value) : Promise.reject()).then(function(){ $('lkSt').textContent = 'Copied.'; }, function(){ try { document.execCommand('copy'); $('lkSt').textContent = 'Copied.'; } catch(e){} }); };
var _mock = $('mock').onclick; $('mock').onclick = function(){ _mock && _mock(); $('lkText').value = listing(LV); };

/* ---------------- customer approval links ---------------- */
function proofs(){ if (!key()) return; fetch('/api/proof.php?a=list', {headers:{'X-TT-Key':key()}}).then(function(r){ return r.json(); }).then(function(d){ var l = d.proofs || [];
  $('proofList').innerHTML = l.length ? l.map(function(p){ var st = {pending:'⏳ Waiting', approved:'✅ Approved', changes:'✏️ Changes requested'}[p.status] || p.status; return '<div><span><b>' + esc(p.name || 'Customer') + '</b> · ' + esc(p.title || '') + '<br><span class="hint">' + st + (p.comment ? ': “' + esc(p.comment.slice(0, 80)) + '”' : '') + ' · ' + new Date(p.at * 1000).toLocaleDateString() + '</span></span><button class="btn sm" data-pl="' + esc(p.url) + '">Copy link</button></div>'; }).join('') : '<span class="hint">No approval links yet.</span>'; }).catch(function(){}); }
$('proofList').addEventListener('click', function(e){ var b = e.target.closest('[data-pl]'); if (b && navigator.clipboard) navigator.clipboard.writeText(b.dataset.pl).then(function(){ status('Link copied.'); }); });
$('proofBtn').onclick = function(){
  if (!canvas.getObjects().length){ status('Add a design first.', true); return; }
  if (!key()){ status('Open Print Studio from the Command Center (logged in) to send approval links.', true); return; }
  var cd = ''; walkAll(function(o){ var m = /CD-\d{6}-[A-Z0-9]{4,6}/.exec(String(o.name || '')); if (m && !cd) cd = m[0]; });
  status(cd ? 'Finding the customer for ' + cd + '…' : 'Getting ready…');
  (cd ? fetch('/api/proof.php?a=lookup&cd=' + encodeURIComponent(cd), {headers:{'X-TT-Key':key()}}).then(function(r){ return r.json(); }).catch(function(){ return {}; }) : Promise.resolve({})).then(function(c){
    var name = prompt('Customer name (shows on their approval page):', c.name || ''); if (name === null){ status(''); return; }
    var email = prompt('Customer email — the approval link is emailed automatically (leave blank to send it yourself):', c.email || ''); if (email === null){ status(''); return; }
    var note = prompt('Short note for the customer (optional):', 'Here is your design. Tap Approve, or tell us what to change.'); if (note === null){ status(''); return; }
    if (S.prod === 'apparel'){ MK.g = S.gar; MK.side = S.pl === 'back' ? 'back' : 'front'; } drawMock().catch(function(e){ status('No approval link sent: ' + e.message + '.', true); return 'stop'; }).then(function(r){ if (r === 'stop') return;
    var img = $('mkC').toDataURL('image/jpeg', 0.85), title = (textLayers()[0] ? String(textLayers()[0].text).replace(/\s+/g, ' ').slice(0, 40) : (cd || 'Your design')) + ' · ' + areaLabel();
    status('Creating the approval link…');
    fetch('/api/proof.php?a=create', {method:'POST', headers:{'X-TT-Key':key(), 'Content-Type':'application/json'}, body:JSON.stringify({name:name, email:email.trim(), cd:cd, note:note, title:title, img:img, send:true})}).then(function(r){ return r.json(); }).then(function(d){
      if (d.error){ status(d.error, true); return; }
      var msg = 'Hi' + (d.name ? ' ' + d.name.split(' ')[0] : '') + '! Your design is ready 🎉 Take a look and tap Approve, or let us know any changes: ' + d.url + ' Once you approve, we print and ship in 1–2 business days.';
      $('proofOut').innerHTML = '<div class="card" style="margin:8px 0 0;padding:8px;background:#FFF8E6"><b>' + (d.emailed ? '✅ Emailed to ' + esc(d.emailed) : 'Approval link ready') + '</b><input type="text" value="' + esc(d.url) + '" readonly style="margin-top:4px" onclick="this.select()"><div class="grid3" style="margin-top:6px"><button class="btn sm gold" id="pCopy">Copy text</button><a class="btn sm" href="sms:?&body=' + encodeURIComponent(msg) + '">Text it</a><a class="btn sm" href="mailto:' + esc(d.email || '') + '?subject=' + encodeURIComponent('Your design is ready to approve') + '&body=' + encodeURIComponent(msg) + '">Email it</a></div><div class="hint">' + (d.emailed ? 'They also get one reminder after 24 hours if they haven’t answered. ' : '') + 'You get an email the moment they approve or ask for changes.</div></div>';
      $('pCopy').onclick = function(){ if (navigator.clipboard) navigator.clipboard.writeText(msg).then(function(){ status('Message copied. Paste it into a text.'); }); };
      status(d.emailed ? 'Approval link emailed to ' + d.emailed + '.' : 'Approval link created.'); proofs(); }).catch(function(e){ status('Could not create the link (' + e.message + '). Is api/proof.php uploaded?', true); });
  }); });
};
var _refresh = refresh; refresh = function(){ _refresh(); drawColors(); drawRoster(); };
proofs();

/* ---------------- start ---------------- */
function boot(){
  syncSizeUI(); fitView();
  var P = null; try { P = parent !== window ? parent : null; } catch(e){}
  var incoming = P && P.TTSTUDIO_IN; if (P) P.TTSTUDIO_IN = null;
  var params = new URLSearchParams(location.search);
  if (params.get('g') && GN[params.get('g')]){ S.prod = 'apparel'; S.gar = params.get('g'); }
  if (params.get('size') && CHEST[params.get('size').toUpperCase()]) S.size = params.get('size').toUpperCase();
  if (/^(front|back)$/.test(params.get('side') || '')) S.pl = params.get('side');
  var after = function(){ HIST = [json()]; HI = 0; if (incoming && incoming.canvas){ if (incoming.fresh){ canvas.discardActiveObject(); canvas.getObjects().slice().forEach(function(o){ canvas.remove(o); }); } var c = mk(incoming.canvas.width, incoming.canvas.height); c.getContext('2d').drawImage(incoming.canvas, 0, 0); var im = addImageCanvas(c, incoming.name || 'Customer art', {inches: incoming.dpi ? incoming.canvas.width / incoming.dpi : null}); im.ttOrig = im.ttRestore; snap(true); $('ltabs').querySelector('[data-p=up]').click(); status(incoming.fresh ? 'Your art is on the design. Fix letters: Eraser to remove, then Text to type new ones. Ink color, background removal and cleanup are on the right. Then Download 300 DPI or Save to Library.' : 'Customer art added from Print-ready art. Use the tools on the right to finish it.'); } refresh(); };
  if (P && P.TTSTUDIO && P.TTSTUDIO.hist && P.TTSTUDIO.hist.length){
    var st = P.TTSTUDIO; Object.keys(st.imgs || {}).forEach(function(id){ var s = st.imgs[id]; try { var c = mk(s.width, s.height); c.getContext('2d').drawImage(s, 0, 0); c.__ttid = id; IMG[id] = c; } catch(e){} });
    restore(st.hist[st.hi], function(){ HIST = st.hist.slice(); HI = st.hi; after2(); });
  } else {
    idbGet('autosave').then(function(p){ if (p && p.json) return unpack(p).then(function(j){ return new Promise(function(res){ restore(j, function(){ HIST = [j]; HI = 0; res(); }); }); }); }).catch(function(){}).then(function(){ if (HI < 0) after(); else after2(); });
  }
  function after2(){ syncSizeUI(); fitView(); if (incoming) { var keepH = HIST, keepI = HI; after(); HIST = keepH.concat(HIST.slice(-1)); HI = HIST.length - 1; } refresh(); quickCheck(); }
  FONTS.slice(0, 6).forEach(function(f){ loadFont(f); });
}
function applyTpl(t){ return fontsReady().then(function(){ LOCK = true; canvas.discardActiveObject(); canvas.getObjects().slice().forEach(function(o){ canvas.remove(o); }); try { buildTpl(t); } finally { LOCK = false; } canvas.requestRenderAll(); snap(true); refresh(); }); }
function setGar(g, col){ if (g){ S.prod = 'apparel'; S.gar = g; } if (col) S.gcol = col; resize(); }
window.TTSTUDIO_API = {applyTpl:applyTpl, renderThumb:renderThumb, fontsReady:fontsReady, setGar:setGar, resize:resize, drawMock:drawMock, MK:MK, pngBlob:pngBlob, postFile:postFile, fileName:fileName, listing:listing, json:json, restore:restore, snap:snap, T_hard:T_hard, T_despeck:T_despeck, walkAll:walkAll, swapColors:swapColors, colorsIn:colorsIn, inkStats:inkStats, isText:isText, PXI:PXI, GN:GN, place:place, nm:nm, segPick:segPick, exportCanvas:exportCanvas, addImageCanvas:addImageCanvas, status:status, key:key, selImg:selImg, mk:mk, inkLight:inkLight, isDTF:isDTF, refresh:refresh, canvas:canvas, S:S, addFiles:addFiles, exportCanvas:exportCanvas, fullChecks:fullChecks, objChecks:objChecks, applyCurve:applyCurve, TPL:TPL, IMG:IMG, hist:function(){ return [HIST.length, HI]; }, fitView:fitView, swap:swap, T:{bg:T_bg, up:T_up, trim:T_trim}};
/* fonts: once web fonts finish loading, re-measure every text so saved designs and templates never show a fallback font or spill past the print area */
(function(){ function rec(o){ if (o._objects) o._objects.forEach(rec); if (o.initDimensions){ o.initDimensions(); if (o.curve) { try { applyCurve(o); } catch(e){} } } o.dirty = true; o.setCoords(); }
  function remeasure(){ try { if (fabric.util.clearFabricFontCache) fabric.util.clearFabricFontCache(); canvas.getObjects().forEach(rec); canvas.requestRenderAll(); } catch(e){} }
  if (document.fonts){ document.fonts.addEventListener('loadingdone', function(){ clearTimeout(remeasure.t); remeasure.t = setTimeout(remeasure, 150); }); document.fonts.ready.then(remeasure); }
  setTimeout(remeasure, 1500); setTimeout(remeasure, 4000); })();
boot();
})();
