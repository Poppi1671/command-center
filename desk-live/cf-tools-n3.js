/* Creative Tools (Oct 2026): Creative Fabrica-style tools inside the Design Studio.
   Adds 4 left tabs to the Studio:
     🔤 Fonts+    2,000+ fonts that are free for commercial use (Fontsource / Google Fonts, OFL & Apache), search, categories,
                  live preview with your words, favorites, plus fonts from your own packs.
     🧩 Graphics  200,000+ vector icons & clipart from open icon sets, filtered to licenses that allow selling
                  (MIT, Apache, OFL, ISC, CC0, BSD, Unlicense). Pick a color, tap to add. Vector = sharp at any print size.
     ✨ Effects   One-tap text effects: outline, double outline, shadow, 3D, neon, gold, chrome, retro sunset, distressed, glitter.
     📦 Packs     Drop in a ZIP pack (Creative Fabrica, Etsy, etc.): art and fonts load into the Studio and are kept in this browser.
                  Tools: seamless pattern maker, sticker border (die-cut look).
   Uses only window.TTSTUDIO_API (print-studio.js) + Fabric.js 5. Nothing in print-studio.js is changed. */
(function(){
'use strict';
function boot(){
  var A = window.TTSTUDIO_API, tabs = document.getElementById('ltabs');
  if (!A || !A.canvas || !tabs || !window.fabric) return setTimeout(boot, 250);
  if (tabs.dataset.cf) return; tabs.dataset.cf = '1';
  var canvas = A.canvas;
  /* 👑 Crown Studio name */
  try {
    document.title = document.title.replace(/Design Studio|Print Studio/g, 'Crown Studio');
    var tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null), n, hits = [];
    while ((n = tw.nextNode())) { if (n.nodeValue.length < 60 && /\b(Design|Print) Studio\b/.test(n.nodeValue) && !(n.parentNode && n.parentNode.closest && n.parentNode.closest('#ltabs,.cf-pane,script,style'))) hits.push(n); }
    hits.forEach(function(x){ x.nodeValue = x.nodeValue.replace(/\b(Design|Print) Studio\b/g, 'Crown Studio'); });
  } catch(e){}
  var $ = function(id){ return document.getElementById(id); };
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function say(m, err){ try { A.status(m, err); } catch(e){} }
  function store(k, v){ try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); } catch(e){ return null; } }
  function selObj(){ return canvas.getActiveObject(); }
  function isTxt(o){ return o && (A.isText ? A.isText(o) : /text/i.test(o.type)); }
  function commit(){ canvas.requestRenderAll(); try { A.snap(true); } catch(e){} try { A.refresh && A.refresh(); } catch(e){} }

  /* ---------- tabs + panes ---------- */
  var pane0 = $('p-up') || $('p-text'), host = pane0 && pane0.parentNode;
  var TABS = [['cff','🔤 Fonts+'],['cfg','🧩 Graphics'],['cfe','✨ Effects'],['cfp','📦 Packs']];
  TABS.forEach(function(t){
    var b = document.createElement('button'); b.dataset.p = t[0]; b.setAttribute('aria-pressed', 'false'); b.textContent = t[1]; tabs.appendChild(b);
    var p = document.createElement('div'); p.id = 'p-' + t[0]; p.hidden = true; p.className = 'cf-pane'; host.appendChild(p);
  });
  var css = document.createElement('style');
  css.textContent =
   '.cf-pane input[type=search],.cf-pane input[type=text],.cf-pane select{width:100%;box-sizing:border-box;padding:9px 10px;border:1px solid #e3d9c8;border-radius:10px;font:inherit;margin:4px 0 8px}' +
   '.cf-chips{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 10px}.cf-chips button{border:1px solid #C9A24E;background:#fff;color:#1C1815;border-radius:999px;padding:5px 10px;font-size:12px;font-weight:700;cursor:pointer}.cf-chips button[aria-pressed=true]{background:#C9A24E;color:#1C1815}' +
   '.cf-fonts{display:flex;flex-direction:column;gap:6px;max-height:520px;overflow:auto;padding-right:2px}' +
   '.cf-font{display:flex;align-items:center;gap:8px;border:1px solid #efe6d8;border-radius:10px;padding:8px 10px;background:#fff;cursor:pointer;text-align:left}' +
   '.cf-font:hover{border-color:#C9A24E}.cf-font .pv{flex:1;font-size:24px;line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#1C1815}.cf-font small{display:block;font:600 11px system-ui,sans-serif;color:#8a7c66}' +
   '.cf-font .st{border:0;background:none;font-size:18px;cursor:pointer;color:#C9A24E;padding:2px}' +
   '.cf-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;max-height:480px;overflow:auto}' +
   '.cf-grid button{aspect-ratio:1;border:1px solid #efe6d8;border-radius:10px;background:#fff;cursor:pointer;padding:6px;display:flex;align-items:center;justify-content:center}' +
   '.cf-grid button:hover{border-color:#C9A24E}.cf-grid img{max-width:100%;max-height:100%}' +
   '.cf-sw{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 8px}.cf-sw button{width:26px;height:26px;border-radius:50%;border:2px solid #e3d9c8;cursor:pointer}.cf-sw button[aria-pressed=true]{border-color:#1C1815;box-shadow:0 0 0 2px #C9A24E}' +
   '.cf-fx{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.cf-fx button{border:1px solid #efe6d8;border-radius:12px;background:#1C1815;cursor:pointer;padding:12px 6px;font:900 20px/1 Anton,Impact,sans-serif;letter-spacing:.02em}' +
   '.cf-fx button small{display:block;font:700 11px system-ui,sans-serif;color:#cfc3ae;margin-top:6px;letter-spacing:0}' +
   '.cf-note{font-size:12px;color:#8a7c66;margin:6px 0}.cf-row{display:flex;gap:8px;align-items:center}.cf-row>*{flex:1}' +
   '.cf-more{width:100%;margin-top:8px}';
  document.head.appendChild(css);

  /* ---------- 🔤 Fonts+ ---------- */
  var FONTS = null, FAV = store('cfFontFav') || [], MYF = [], FLOADED = {};
  var CATS = [['all','All'],['fav','★ Favorites'],['mine','My packs'],['display','Display & bold'],['handwriting','Script & handwriting'],['serif','Serif'],['sans-serif','Sans'],['monospace','Typewriter']];
  var FS = {q:'', cat:'all', n:60};
  function fontUrl(f, w){ return 'https://cdn.jsdelivr.net/fontsource/fonts/' + f.id + '@latest/latin-' + w + '-normal.woff2'; }
  function pickW(f){ var ws = f.weights || [400]; return ws.indexOf(400) >= 0 ? 400 : ws[0]; }
  function loadFS(f, w){
    w = w || pickW(f); var k = f.family + '|' + w;
    if (FLOADED[k]) return FLOADED[k];
    if (document.fonts && document.fonts.check && document.fonts.check(w + ' 20px "' + f.family + '"') && f.mine) return (FLOADED[k] = Promise.resolve());
    var ff = new FontFace(f.family, 'url(' + fontUrl(f, w) + ')', {weight: String(w), style: 'normal'});
    FLOADED[k] = ff.load().then(function(x){ document.fonts.add(x); try { fabric.util.clearFabricFontCache(f.family); } catch(e){} }).catch(function(){ delete FLOADED[k]; throw new Error('font'); });
    return FLOADED[k];
  }
  function getFonts(){
    if (FONTS) return Promise.resolve(FONTS);
    var c = store('cfFontCache');
    if (c && c.t > Date.now() - 7 * 864e5 && c.list) { FONTS = c.list; return Promise.resolve(FONTS); }
    return fetch('https://api.fontsource.org/v1/fonts').then(function(r){ return r.json(); }).then(function(j){
      FONTS = j.filter(function(f){ return (f.subsets || []).indexOf('latin') >= 0 && f.category !== 'icons' && f.category !== 'other' && /OFL|Apache|UFL|MIT/i.test(String((f.license && f.license.type) || f.license || 'OFL')); })
               .map(function(f){ return {id:f.id, family:f.family, category:f.category, weights:f.weights}; });
      store('cfFontCache', {t:Date.now(), list:FONTS}); return FONTS;
    });
  }
  function previewWords(){ var o = selObj(); var t = isTxt(o) ? String(o.text || '').split('\n')[0].slice(0, 24) : ''; return t || ($('cfPv') && $('cfPv').value) || 'Kings Don’t Quit'; }
  var io = ('IntersectionObserver' in window) ? new IntersectionObserver(function(en){
    en.forEach(function(x){ if (!x.isIntersecting) return; var el = x.target; io.unobserve(el); var f = el._f; if (!f) return; (f.mine ? Promise.resolve() : loadFS(f)).then(function(){ el.querySelector('.pv').style.fontFamily = '"' + f.family + '",system-ui'; }).catch(function(){ el.querySelector('.pv').style.opacity = '.45'; }); });
  }, {root: null, rootMargin: '200px'}) : null;
  function drawFonts(){
    var p = $('p-cff');
    if (!p.dataset.ready) {
      p.dataset.ready = '1';
      p.innerHTML = '<h3>Fonts+ <span class="cf-note">2,000+ fonts, free to sell on shirts</span></h3>' +
        '<input type="search" id="cfFq" placeholder="Search fonts: e.g. western, graffiti, elegant, varsity" autocomplete="off">' +
        '<input type="text" id="cfPv" placeholder="Preview words (or select a text on the design)" maxlength="24">' +
        '<div class="cf-chips" id="cfFc">' + CATS.map(function(c){ return '<button type="button" data-c="' + c[0] + '" aria-pressed="' + (c[0] === FS.cat) + '">' + c[1] + '</button>'; }).join('') + '</div>' +
        '<div class="cf-note">Tap a font to change the selected text, or to add new text. ★ saves a favorite.</div>' +
        '<div class="cf-fonts" id="cfFl"><div class="cf-note">Loading fonts…</div></div><button type="button" class="btn sm cf-more" id="cfFm" hidden>Show more fonts</button>';
      var qT = null;
      $('cfFq').addEventListener('input', function(){ clearTimeout(qT); var v = this.value; qT = setTimeout(function(){ FS.q = v.trim().toLowerCase(); FS.n = 60; listFonts(); }, 250); });
      $('cfPv').addEventListener('input', function(){ var w = previewWords(); p.querySelectorAll('.cf-font .pv').forEach(function(x){ x.textContent = w; }); });
      $('cfFc').addEventListener('click', function(e){ var b = e.target.closest('button[data-c]'); if (!b) return; FS.cat = b.dataset.c; FS.n = 60; this.querySelectorAll('button').forEach(function(x){ x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); listFonts(); });
      $('cfFm').onclick = function(){ FS.n += 60; listFonts(); };
      $('cfFl').addEventListener('click', function(e){
        var star = e.target.closest('.st'), row = e.target.closest('.cf-font'); if (!row) return; var f = row._f;
        if (star) { e.stopPropagation(); var i = FAV.indexOf(f.family); if (i >= 0) FAV.splice(i, 1); else FAV.push(f.family); store('cfFontFav', FAV); star.textContent = FAV.indexOf(f.family) >= 0 ? '★' : '☆'; return; }
        useFont(f);
      });
    }
    getFonts().then(listFonts).catch(function(){ $('cfFl').innerHTML = '<div class="cf-note">Could not load the font list. Check the internet and tap Fonts+ again.</div>'; });
  }
  function listFonts(){
    var all = (FONTS || []).slice(), w = previewWords();
    var list = MYF.concat(all);
    if (FS.cat === 'fav') list = list.filter(function(f){ return FAV.indexOf(f.family) >= 0; });
    else if (FS.cat === 'mine') list = MYF.slice();
    else if (FS.cat !== 'all') list = list.filter(function(f){ return f.category === FS.cat; });
    if (FS.q) { var q = FS.q; list = list.filter(function(f){ return f.family.toLowerCase().indexOf(q) >= 0 || (f.category || '').indexOf(q) >= 0; }); }
    var box = $('cfFl'); box.innerHTML = '';
    if (!list.length) { box.innerHTML = '<div class="cf-note">' + (FS.cat === 'mine' ? 'No pack fonts yet. Load a ZIP pack in 📦 Packs.' : 'No fonts match.') + '</div>'; $('cfFm').hidden = true; return; }
    list.slice(0, FS.n).forEach(function(f){
      var b = document.createElement('div'); b.className = 'cf-font'; b._f = f; b.setAttribute('role', 'button'); b.tabIndex = 0;
      b.innerHTML = '<div style="flex:1;min-width:0"><div class="pv">' + esc(w) + '</div><small>' + esc(f.family) + ' · ' + esc(f.mine ? 'My pack' : (f.category || '')) + '</small></div><button type="button" class="st" aria-label="Favorite">' + (FAV.indexOf(f.family) >= 0 ? '★' : '☆') + '</button>';
      box.appendChild(b);
      if (io) io.observe(b); else (f.mine ? Promise.resolve() : loadFS(f)).then(function(){ b.querySelector('.pv').style.fontFamily = '"' + f.family + '"'; });
    });
    $('cfFm').hidden = list.length <= FS.n;
  }
  function useFont(f){
    say('Loading ' + f.family + '…');
    (f.mine ? Promise.resolve() : loadFS(f)).then(function(){
      var o = selObj();
      if (isTxt(o)) { o.set({fontFamily: f.family}); o.initDimensions && o.initDimensions(); o.setCoords(); }
      else {
        o = new fabric.IText(previewWords().toUpperCase(), {fontFamily: f.family, fontSize: 120, fill: inkColor(), textAlign: 'center', originX: 'left', originY: 'top', paintFirst: 'stroke', strokeLineJoin: 'round', ttKind: 'text', name: f.family + ' text'});
        var maxW = (A.S && A.S.W ? A.S.W * A.PXI * 0.7 : 600); o.initDimensions && o.initDimensions(); var cw = o.getScaledWidth(); if (cw > 0) o.scale(maxW / cw);
        A.place(o);
      }
      canvas.setActiveObject(o); commit(); say(f.family + ' is on your design. Free to use on products you sell.');
    }).catch(function(){ say('That font did not load. Try another one.', true); });
  }
  function inkColor(){ var g = (A.S && A.S.col) || ''; return /^(white|cream|sand|pink|transparent)$/.test(g) ? '#1C1815' : (/black|navy|maroon|forest|royal|red|charcoal/.test(g) ? '#F3ECDF' : '#1C1815'); }
  // reopen saved designs: load any Fonts+ font a design uses
  function ensureFonts(){
    var need = {}; canvas.getObjects().forEach(function walk(o){ if (o._objects) o._objects.forEach(walk); if (isTxt(o) && o.fontFamily) need[o.fontFamily] = 1; });
    var names = Object.keys(need).filter(function(n){ return !(document.fonts && document.fonts.check('20px "' + n + '"')); });
    if (!names.length) return;
    getFonts().then(function(list){ names.forEach(function(n){ var f = list.filter(function(x){ return x.family === n; })[0]; if (f) loadFS(f).then(function(){ canvas.getObjects().forEach(function(o){ if (o.fontFamily === n && o.initDimensions) { o.initDimensions(); o.setCoords(); } }); canvas.requestRenderAll(); }).catch(function(){}); }); }).catch(function(){});
  }
  canvas.on('object:added', function(){ clearTimeout(ensureFonts.t); ensureFonts.t = setTimeout(ensureFonts, 400); });

  /* ---------- 🧩 Graphics ---------- */
  var OKLIC = /^(MIT|Apache-2\.0|OFL-1\.1|ISC|CC0-1\.0|BSD-3-Clause|BSD-2-Clause|Unlicense)$/;
  var SETS = null, GS = {q:'', color:'#1C1815', start:0, list:[]};
  var GCHIPS = ['cross','crown','heart','dove','praying hands','lion','flame','star','church','bible','angel wings','basketball','football','music','flower','sun','mountain','paw','tree','skull'];
  var GCOL = ['#1C1815','#FFFFFF','#C9A24E','#F3ECDF','#B91C1C','#1D4ED8','#15803D','#7C3AED','#EC4899','#F59E0B'];
  function getSets(){
    if (SETS) return Promise.resolve(SETS);
    var c = store('cfIconSets'); if (c && c.t > Date.now() - 7 * 864e5) { SETS = c.ok; return Promise.resolve(SETS); }
    return fetch('https://api.iconify.design/collections').then(function(r){ return r.json(); }).then(function(j){
      SETS = Object.keys(j).filter(function(k){ var l = j[k].license || {}; return OKLIC.test(l.spdx || ''); });
      store('cfIconSets', {t:Date.now(), ok:SETS}); return SETS;
    });
  }
  function drawGraphics(){
    var p = $('p-cfg');
    if (!p.dataset.ready) {
      p.dataset.ready = '1'; GS.color = inkColor() === '#F3ECDF' ? '#F3ECDF' : '#1C1815';
      p.innerHTML = '<h3>Graphics <span class="cf-note">200,000+ vector art, free to sell</span></h3>' +
        '<input type="search" id="cfGq" placeholder="Search: cross, crown, lion, praying hands…" autocomplete="off">' +
        '<div class="cf-chips" id="cfGc">' + GCHIPS.map(function(c){ return '<button type="button" data-q="' + c + '">' + c + '</button>'; }).join('') + '</div>' +
        '<label class="f">Color</label><div class="cf-sw" id="cfGs">' + GCOL.map(function(c){ return '<button type="button" data-c="' + c + '" style="background:' + c + '" aria-pressed="' + (c === GS.color) + '" aria-label="' + c + '"></button>'; }).join('') + '</div>' +
        '<div class="cf-grid" id="cfGl"><div class="cf-note" style="grid-column:1/-1">Search or tap a word above.</div></div>' +
        '<button type="button" class="btn sm cf-more" id="cfGm" hidden>Show more</button>' +
        '<p class="cf-note">Vector art stays sharp at any print size. Only icon sets that allow commercial use are shown (MIT, Apache, OFL, CC0…).</p>';
      var qT = null;
      $('cfGq').addEventListener('input', function(){ clearTimeout(qT); var v = this.value; qT = setTimeout(function(){ searchIcons(v); }, 350); });
      $('cfGc').addEventListener('click', function(e){ var b = e.target.closest('button[data-q]'); if (!b) return; $('cfGq').value = b.dataset.q; searchIcons(b.dataset.q); });
      $('cfGs').addEventListener('click', function(e){ var b = e.target.closest('button[data-c]'); if (!b) return; GS.color = b.dataset.c; this.querySelectorAll('button').forEach(function(x){ x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); var o = selObj(); if (o && o.ttCf === 'icon') recolor(o, GS.color); renderIcons(); });
      $('cfGm').onclick = function(){ GS.start += 64; renderIcons(true); };
      $('cfGl').addEventListener('click', function(e){ var b = e.target.closest('button[data-i]'); if (b) addIcon(b.dataset.i); });
    }
  }
  function searchIcons(q){
    q = String(q || '').trim(); GS.q = q; GS.start = 0; if (!q) return;
    $('cfGl').innerHTML = '<div class="cf-note" style="grid-column:1/-1">Searching…</div>';
    getSets().then(function(sets){
      return fetch('https://api.iconify.design/search?query=' + encodeURIComponent(q) + '&limit=999').then(function(r){ return r.json(); }).then(function(j){
        var ok = {}; sets.forEach(function(s){ ok[s] = 1; });
        GS.list = (j.icons || []).filter(function(n){ return ok[n.split(':')[0]]; });
        renderIcons();
      });
    }).catch(function(){ $('cfGl').innerHTML = '<div class="cf-note" style="grid-column:1/-1">Search did not load. Try again.</div>'; });
  }
  function iconUrl(n, col){ var p = n.split(':'); return 'https://api.iconify.design/' + p[0] + '/' + p[1] + '.svg?height=256' + (col ? '&color=' + encodeURIComponent(col) : ''); }
  function renderIcons(more){
    var box = $('cfGl'); if (!more) box.innerHTML = '';
    if (!GS.list.length) { box.innerHTML = '<div class="cf-note" style="grid-column:1/-1">Nothing found for “' + esc(GS.q) + '”. Try a simpler word.</div>'; $('cfGm').hidden = true; return; }
    var prev = GS.color === '#FFFFFF' || GS.color === '#F3ECDF' ? '#8a7c66' : GS.color;
    GS.list.slice(more ? GS.start : 0, GS.start + 64).forEach(function(n){ var b = document.createElement('button'); b.type = 'button'; b.dataset.i = n; b.title = n; b.innerHTML = '<img loading="lazy" alt="" src="' + iconUrl(n, prev) + '">'; box.appendChild(b); });
    $('cfGm').hidden = GS.list.length <= GS.start + 64;
  }
  function addIcon(n){
    say('Adding art…');
    fetch(iconUrl(n, GS.color)).then(function(r){ return r.text(); }).then(function(svg){
      fabric.loadSVGFromString(svg, function(objs, op){
        if (!objs || !objs.length) { say('That art did not load.', true); return; }
        var g = fabric.util.groupSVGElements(objs, op);
        var side = (A.S && A.S.W ? Math.min(A.S.W, A.S.H) * A.PXI * 0.45 : 400);
        g.scaleToWidth(side); g.set({name: n.split(':')[1].replace(/-/g, ' '), ttKind: 'vector', ttCf: 'icon', ttIcon: n});
        A.place(g); canvas.setActiveObject(g); commit(); say('Art added. Pick a color above to recolor it. It stays sharp at any size.');
      });
    }).catch(function(){ say('That art did not load. Try again.', true); });
  }
  function recolor(o, c){ (o._objects || [o]).forEach(function(x){ if (x.fill && x.fill !== 'none') x.set('fill', c); if (x.stroke && x.stroke !== 'none') x.set('stroke', c); }); o.dirty = true; commit(); }

  /* ---------- ✨ Effects ---------- */
  function grad(stops, vertical){ return new fabric.Gradient({type:'linear', gradientUnits:'percentage', coords: vertical === false ? {x1:0, y1:0, x2:1, y2:0} : {x1:0, y1:0, x2:0, y2:1}, colorStops: stops.map(function(s){ return {offset:s[0], color:s[1]}; })}); }
  function speckle(color, density, size){ var c = document.createElement('canvas'); c.width = c.height = 256; var g = c.getContext('2d'); g.fillStyle = color; g.fillRect(0, 0, 256, 256); g.globalCompositeOperation = 'destination-out'; for (var i = 0; i < density; i++){ var r = Math.random() * size + .6; g.globalAlpha = .55 + Math.random() * .45; g.beginPath(); g.arc(Math.random() * 256, Math.random() * 256, r, 0, 7); g.fill(); } return new fabric.Pattern({source: c, repeat: 'repeat'}); }
  function glitter(c1, c2){ var c = document.createElement('canvas'); c.width = c.height = 128; var g = c.getContext('2d'); g.fillStyle = c1; g.fillRect(0, 0, 128, 128); for (var i = 0; i < 900; i++){ g.fillStyle = Math.random() > .5 ? c2 : '#ffffff'; g.globalAlpha = Math.random() * .9; g.fillRect(Math.random() * 128, Math.random() * 128, 1.6, 1.6); } return new fabric.Pattern({source: c, repeat: 'repeat'}); }
  function fs(o){ return (o.fontSize || 100); }
  var FX = [
   ['outline','OUTLINE','Bold edge',function(o, ink){ return {stroke: /^#?c9a24e$/i.test(ink) ? '#1C1815' : '#C9A24E', strokeWidth: fs(o) * .06, paintFirst:'stroke', shadow:null}; }, '#F3ECDF', '-webkit-text-stroke:1.5px #C9A24E;color:#1C1815'],
   ['double','HALO','Gold glow edge',function(o){ return {stroke:'#1C1815', strokeWidth: fs(o) * .07, paintFirst:'stroke', shadow: new fabric.Shadow({color:'#C9A24E', blur: fs(o) * .05, offsetX:0, offsetY:0, affectStroke:true})}; }, '#F3ECDF', 'color:#F3ECDF;text-shadow:0 0 0 #000,2px 2px 0 #C9A24E,-2px -2px 0 #C9A24E'],
   ['shadow','SHADOW','Soft drop',function(o){ return {shadow: new fabric.Shadow({color:'rgba(0,0,0,.55)', blur: fs(o) * .12, offsetX: fs(o) * .05, offsetY: fs(o) * .07})}; }, '#F3ECDF', 'color:#F3ECDF;text-shadow:3px 4px 6px #000'],
   ['3d','3D','Block shadow',function(o, ink){ return {stroke:'#1C1815', strokeWidth: fs(o) * .03, paintFirst:'stroke', shadow: new fabric.Shadow({color: ink === '#1C1815' ? '#C9A24E' : '#8B6A2B', blur:0, offsetX: fs(o) * .06, offsetY: fs(o) * .06})}; }, '#F3ECDF', 'color:#F3ECDF;text-shadow:1px 1px 0 #8B6A2B,2px 2px 0 #8B6A2B,3px 3px 0 #8B6A2B,4px 4px 0 #8B6A2B'],
   ['neon','NEON','Glow',function(o){ return {fill:'#FDF4FF', stroke:'#E879F9', strokeWidth: fs(o) * .02, shadow: new fabric.Shadow({color:'#E879F9', blur: fs(o) * .35, offsetX:0, offsetY:0})}; }, null, 'color:#FDF4FF;text-shadow:0 0 6px #E879F9,0 0 14px #E879F9'],
   ['gold','GOLD','Metallic',function(){ return {fill: grad([[0,'#F7E7A1'],[.45,'#C9A24E'],[.55,'#8B6A2B'],[1,'#F3D77A']])}; }, null, 'background:linear-gradient(#F7E7A1,#C9A24E 45%,#8B6A2B 55%,#F3D77A);-webkit-background-clip:text;background-clip:text;color:transparent'],
   ['chrome','CHROME','Silver',function(){ return {fill: grad([[0,'#FFFFFF'],[.48,'#A8B0BA'],[.52,'#4B5563'],[1,'#E5E7EB']])}; }, null, 'background:linear-gradient(#fff,#A8B0BA 48%,#4B5563 52%,#E5E7EB);-webkit-background-clip:text;background-clip:text;color:transparent'],
   ['sunset','RETRO','Sunset stripes',function(){ return {fill: grad([[0,'#FDE047'],[.33,'#FDE047'],[.33,'#FB923C'],[.66,'#FB923C'],[.66,'#E11D48'],[1,'#E11D48']])}; }, null, 'background:linear-gradient(#FDE047 33%,#FB923C 33% 66%,#E11D48 66%);-webkit-background-clip:text;background-clip:text;color:transparent'],
   ['distress','VINTAGE','Distressed',function(o, ink){ return {fill: speckle(typeof o.fill === 'string' ? o.fill : ink, 1400, 2.4), shadow:null}; }, '#F3ECDF', 'color:#cfc3ae;opacity:.85'],
   ['glitter','GLITTER','Sparkle',function(){ return {fill: glitter('#C9A24E', '#FFF3B0')}; }, null, 'color:#E9C46A;text-shadow:0 0 2px #fff'],
   ['clear','RESET','Remove effects',null, null, 'color:#F3ECDF']
  ];
  function drawFx(){
    var p = $('p-cfe'); if (p.dataset.ready) return; p.dataset.ready = '1';
    p.innerHTML = '<h3>Text effects</h3><div class="cf-note">Select a text on your design, then tap an effect. Tap RESET to undo all effects.</div>' +
      '<div class="cf-fx" id="cfFx">' + FX.map(function(f){ return '<button type="button" data-x="' + f[0] + '"><span style="' + f[5] + '">' + f[1] + '</span><small>' + f[2] + '</small></button>'; }).join('') + '</div>' +
      '<label class="f" style="margin-top:10px">Effect strength</label><input type="range" id="cfFxS" min="40" max="220" value="100" style="width:100%">' +
      '<p class="cf-note">DTF tip: gold, chrome, retro and glitter print in full color. Distressed gives the worn vintage look buyers love.</p>';
    $('cfFx').addEventListener('click', function(e){ var b = e.target.closest('button[data-x]'); if (b) applyFx(b.dataset.x); });
    $('cfFxS').addEventListener('input', function(){ var o = selObj(); if (o && o.ttFx) applyFx(o.ttFx, true); });
  }
  function applyFx(k, keepBase){
    var o = selObj(); if (!isTxt(o)) { say('Select a text on your design first, then tap an effect.', true); return; }
    if (!o.ttFx0) o.ttFx0 = {fill: o.fill, stroke: o.stroke, strokeWidth: o.strokeWidth, shadow: o.shadow, paintFirst: o.paintFirst};
    var base = o.ttFx0; o.set({fill: base.fill, stroke: base.stroke, strokeWidth: base.strokeWidth, shadow: base.shadow, paintFirst: base.paintFirst});
    if (k === 'clear') { delete o.ttFx; delete o.ttFx0; o.dirty = true; commit(); say('Effects removed.'); return; }
    var f = FX.filter(function(x){ return x[0] === k; })[0]; if (!f) return;
    var ink = typeof base.fill === 'string' ? base.fill : '#1C1815';
    var st = ($('cfFxS') ? +$('cfFxS').value : 100) / 100;
    var props = f[3](o, ink);
    if (props.strokeWidth) props.strokeWidth *= st;
    if (props.shadow) { props.shadow.blur *= st; props.shadow.offsetX *= st; props.shadow.offsetY *= st; }
    o.set(props); o.ttFx = k; o.dirty = true; commit(); say(f[1].charAt(0) + f[1].slice(1).toLowerCase() + ' effect on. Slide “Effect strength” to tune it.');
  }

  /* ---------- 📦 Packs + tools ---------- */
  var DB = null;
  function db(){ if (DB) return DB; DB = new Promise(function(ok, no){ try { var r = indexedDB.open('ttPacks', 1); r.onupgradeneeded = function(){ r.result.createObjectStore('files', {keyPath:'id'}); }; r.onsuccess = function(){ ok(r.result); }; r.onerror = function(){ no(r.error); }; } catch(e){ no(e); } }); return DB; }
  function dbAll(){ return db().then(function(d){ return new Promise(function(ok){ var out = []; var c = d.transaction('files').objectStore('files').openCursor(); c.onsuccess = function(){ var x = c.result; if (x) { out.push(x.value); x.continue(); } else ok(out); }; c.onerror = function(){ ok(out); }; }); }).catch(function(){ return []; }); }
  function dbPut(rows){ return db().then(function(d){ return new Promise(function(ok){ var t = d.transaction('files', 'readwrite'), s = t.objectStore('files'); rows.forEach(function(r){ s.put(r); }); t.oncomplete = ok; t.onerror = ok; }); }).catch(function(){}); }
  function dbDelPack(pack){ return dbAll().then(function(all){ return db().then(function(d){ return new Promise(function(ok){ var t = d.transaction('files', 'readwrite'), s = t.objectStore('files'); all.filter(function(r){ return r.pack === pack; }).forEach(function(r){ s.delete(r.id); }); t.oncomplete = ok; t.onerror = ok; }); }); }); }
  var PACKS = {}, URLS = {};
  function jszip(){ if (window.JSZip) return Promise.resolve(window.JSZip); return new Promise(function(ok, no){ var s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js'; s.onload = function(){ ok(window.JSZip); }; s.onerror = no; document.head.appendChild(s); }); }
  var IMGRX = /\.(png|jpe?g|webp|svg|gif)$/i, FONTRX = /\.(ttf|otf|woff2?)$/i;
  function mime(n){ n = n.toLowerCase(); return /\.svg$/.test(n) ? 'image/svg+xml' : /\.png$/.test(n) ? 'image/png' : /\.jpe?g$/.test(n) ? 'image/jpeg' : /\.webp$/.test(n) ? 'image/webp' : /\.gif$/.test(n) ? 'image/gif' : /\.otf$/.test(n) ? 'font/otf' : /\.woff2$/.test(n) ? 'font/woff2' : /\.woff$/.test(n) ? 'font/woff' : 'font/ttf'; }
  function base(n){ return n.split('/').pop().replace(/\.[^.]+$/, ''); }
  function regFont(row){ var fam = row.name.replace(/[-_]+/g, ' ').replace(/\s+(regular|bold|italic|light|medium|black)$/i, '').trim() || row.name; return row.blob.arrayBuffer().then(function(buf){ var ff = new FontFace(fam, buf); return ff.load(); }).then(function(ff){ document.fonts.add(ff); if (!MYF.some(function(f){ return f.family === fam; })) MYF.push({family: fam, category: 'pack', mine: true}); }).catch(function(){}); }
  function loadPacks(){ return dbAll().then(function(rows){ PACKS = {}; var jobs = []; rows.forEach(function(r){ (PACKS[r.pack] = PACKS[r.pack] || []).push(r); if (r.kind === 'font') jobs.push(regFont(r)); }); return Promise.all(jobs); }); }
  function importZip(file){
    say('Opening ' + file.name + '…');
    var pack = file.name.replace(/\.zip$/i, '').slice(0, 60);
    return jszip().then(function(JSZip){ return JSZip.loadAsync(file); }).then(function(z){
      var rows = [], jobs = [];
      z.forEach(function(path, e){
        if (e.dir || /__MACOSX|\/\.|^\./.test(path)) return;
        var kind = IMGRX.test(path) ? 'img' : FONTRX.test(path) ? 'font' : null; if (!kind) return;
        jobs.push(e.async('blob').then(function(b){ rows.push({id: pack + '/' + path, pack: pack, path: path, name: base(path), kind: kind, blob: new Blob([b], {type: mime(path)})}); }));
      });
      return Promise.all(jobs).then(function(){
        if (!rows.length) { say('No pictures or fonts found in that ZIP.', true); return; }
        return dbPut(rows).then(function(){ return loadPacks(); }).then(function(){ var ni = rows.filter(function(r){ return r.kind === 'img'; }).length, nf = rows.length - ni; say('Pack added: ' + ni + ' pictures' + (nf ? ' and ' + nf + ' fonts (see Fonts+ › My packs)' : '') + '.'); drawPacks(pack); });
      });
    }).catch(function(){ say('Could not open that file. Use a .zip pack.', true); });
  }
  function urlOf(r){ return URLS[r.id] || (URLS[r.id] = URL.createObjectURL(r.blob)); }
  function drawPacksPane(){
    var p = $('p-cfp'); if (p.dataset.ready) { drawPacks(); return; } p.dataset.ready = '1';
    p.innerHTML = '<h3>My packs <span class="cf-note">Creative Fabrica, Etsy and more</span></h3>' +
      '<label class="btn gold full" style="cursor:pointer;display:block;text-align:center">📥 Add a ZIP pack<input type="file" id="cfZip" accept=".zip,application/zip" multiple hidden></label>' +
      '<p class="cf-note">Pictures and fonts inside the ZIP load here and stay in this browser. Only use packs you have a commercial license for.</p>' +
      '<select id="cfPk"></select><div class="cf-grid" id="cfPg"></div>' +
      '<button type="button" class="btn sm cf-more" id="cfPd" hidden>Remove this pack from the Studio</button>' +
      '<div class="sect"><b>Tools</b></div>' +
      '<label class="f">Pattern maker (select art first)</label>' +
      '<div class="cf-row"><select id="cfPtL"><option value="grid">Grid</option><option value="half" selected>Half-drop</option><option value="diag">Diagonal</option></select><select id="cfPtS"><option value="4">Small</option><option value="3" selected>Medium</option><option value="2">Large</option></select></div>' +
      '<button type="button" class="btn full" id="cfPt">🔁 Make seamless pattern</button>' +
      '<label class="f" style="margin-top:10px">Sticker border (select art first)</label>' +
      '<div class="cf-row"><select id="cfStW"><option value="0.02">Thin</option><option value="0.04" selected>Medium</option><option value="0.07">Thick</option></select><select id="cfStC"><option value="#FFFFFF">White</option><option value="#1C1815">Black</option><option value="#C9A24E">Gold</option></select></div>' +
      '<button type="button" class="btn full" id="cfSt">🏷 Add die-cut border</button>' +
      '<label class="f" style="margin-top:10px">AI upscale (select a picture first)</label>' +
      '<div class="cf-row"><select id="cfUpS"><option value="2">2× bigger</option><option value="4">4× bigger</option></select></div>' +
      '<button type="button" class="btn full" id="cfUp">🔎 AI upscale for sharp prints</button><p class="cf-note" id="cfUpN">Makes small AI art and photos sharp enough for 300 DPI shirt prints. Runs on this computer (first time loads the AI, ~10 s).</p>';
    $('cfZip').addEventListener('change', function(){ var fs2 = [].slice.call(this.files || []); this.value = ''; fs2.reduce(function(pr, f){ return pr.then(function(){ return importZip(f); }); }, Promise.resolve()); });
    $('cfPk').addEventListener('change', function(){ drawPacks(this.value); });
    $('cfPg').addEventListener('click', function(e){ var b = e.target.closest('button[data-id]'); if (!b) return; var pk = $('cfPk').value, r = (PACKS[pk] || []).filter(function(x){ return x.id === b.dataset.id; })[0]; if (!r) return; A.addFiles([new File([r.blob], r.path.split('/').pop(), {type: r.blob.type})]); say(r.name + ' added from ' + pk + '.'); });
    $('cfPd').onclick = function(){ var pk = $('cfPk').value; if (!pk || !confirm('Remove “' + pk + '” from the Studio? (Your ZIP file is not touched.)')) return; dbDelPack(pk).then(loadPacks).then(function(){ drawPacks(); say('Pack removed from the Studio.'); }); };
    $('cfPt').onclick = makePattern; $('cfSt').onclick = makeSticker; $('cfUp').onclick = upscale;
    loadPacks().then(function(){ drawPacks(); });
  }
  function drawPacks(pick){
    var names = Object.keys(PACKS).sort(), sel = $('cfPk'); if (!sel) return;
    if (!names.length) { sel.innerHTML = '<option value="">No packs yet</option>'; $('cfPg').innerHTML = '<div class="cf-note" style="grid-column:1/-1">Add a ZIP pack and its art shows here.</div>'; $('cfPd').hidden = true; return; }
    var cur = pick || sel.value || names[0]; if (names.indexOf(cur) < 0) cur = names[0];
    sel.innerHTML = names.map(function(n){ var c = PACKS[n].filter(function(r){ return r.kind === 'img'; }).length; return '<option value="' + esc(n) + '"' + (n === cur ? ' selected' : '') + '>' + esc(n) + ' (' + c + ')</option>'; }).join('');
    var imgs = (PACKS[cur] || []).filter(function(r){ return r.kind === 'img'; });
    $('cfPg').innerHTML = imgs.length ? imgs.map(function(r){ return '<button type="button" data-id="' + esc(r.id) + '" title="' + esc(r.name) + '"><img loading="lazy" alt="" src="' + urlOf(r) + '"></button>'; }).join('') : '<div class="cf-note" style="grid-column:1/-1">This pack has fonts only. Find them in Fonts+ › My packs.</div>';
    $('cfPd').hidden = false;
  }
  function needArt(){ var o = selObj(); if (!o) { say('Select a picture or art on your design first.', true); return null; } return o; }
  function makePattern(){
    var o = needArt(); if (!o) return;
    var W = (A.S && A.S.W ? A.S.W * A.PXI : 1200), H = (A.S && A.S.H ? A.S.H * A.PXI : 1500);
    var per = +$('cfPtS').value, lay = $('cfPtL').value;
    var src = o.toCanvasElement({multiplier: 1}); var cell = W / per, s = Math.min(cell * .72 / src.width, cell * .72 / src.height);
    var c = document.createElement('canvas'); c.width = Math.round(W); c.height = Math.round(H); var g = c.getContext('2d');
    var w = src.width * s, h = src.height * s, rows = Math.ceil(H / cell) + 2, cols = per + 2;
    for (var r = -1; r < rows; r++) for (var k = -1; k < cols; k++) {
      var x = k * cell + (cell - w) / 2, y = r * cell + (cell - h) / 2;
      if (lay === 'half' && (k & 1)) y += cell / 2;
      if (lay === 'diag') x += (r & 1) ? cell / 2 : 0;
      g.drawImage(src, x, y, w, h);
    }
    var im = A.addImageCanvas(c, 'Pattern', {fill: 1}); if (im) { im.set({left: o.left, top: o.top}); canvas.setActiveObject(im); }
    commit(); say('Seamless pattern made from your art. Great for tumblers, mugs and all-over prints.');
  }
  /* ---- AI upscale (UpscalerJS + ESRGAN slim, runs in the browser) ---- */
  var UPS = {};
  function js(src){ return new Promise(function(ok, no){ if (document.querySelector('script[src="' + src + '"]')) return ok(); var s2 = document.createElement('script'); s2.src = src; s2.onload = ok; s2.onerror = no; document.head.appendChild(s2); }); }
  function upModel(x){
    if (UPS[x]) return UPS[x];
    UPS[x] = (window.tf ? Promise.resolve() : js('https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js'))
      .then(function(){ return window.Upscaler ? 0 : js('https://cdn.jsdelivr.net/npm/upscaler@1.0.0/dist/browser/umd/upscaler.min.js'); })
      .then(function(){ var g = 'ESRGANSlim' + x + 'x'; return window[g] ? 0 : js('https://cdn.jsdelivr.net/npm/@upscalerjs/esrgan-slim@1.0.0/dist/umd/models/esrgan-slim/src/x' + x + '/index.min.js'); })
      .then(function(){ var M = window['ESRGANSlim' + x + 'x']; if (!window.Upscaler || !M) throw new Error('lib'); return new window.Upscaler({model: M}); });
    UPS[x].catch(function(){ delete UPS[x]; });
    return UPS[x];
  }
  function sharpResample(src, k){ var c = document.createElement('canvas'), w = src.width, h = src.height, cur = src; while (w < src.width * k) { var nw = Math.min(src.width * k, w * 2), nh = Math.round(nw * src.height / src.width), t = document.createElement('canvas'); t.width = nw; t.height = nh; var g = t.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(cur, 0, 0, nw, nh); cur = t; w = nw; }
    c.width = cur.width; c.height = cur.height; var gc = c.getContext('2d'); gc.drawImage(cur, 0, 0);
    var id = gc.getImageData(0, 0, c.width, c.height), d = id.data, o = new Uint8ClampedArray(d), W = c.width, H = c.height, amt = .5;
    for (var y = 1; y < H - 1; y++) for (var x2 = 1; x2 < W - 1; x2++) { var i = (y * W + x2) * 4; for (var ch = 0; ch < 3; ch++) { var bl = (o[i - 4 + ch] + o[i + 4 + ch] + o[i - W * 4 + ch] + o[i + W * 4 + ch]) / 4; d[i + ch] = o[i + ch] + (o[i + ch] - bl) * amt; } }
    gc.putImageData(id, 0, 0); return c; }
  function upscale(){
    var o = selObj(); if (!o || isTxt(o) || o.type !== 'image') { say('Select a picture on your design first (not text or vector art: those are already sharp).', true); return; }
    var k = +$('cfUpS').value, src = o.getElement ? o.getElement() : null; if (!src) { say('That picture cannot be upscaled.', true); return; }
    var sw = src.naturalWidth || src.width, sh = src.naturalHeight || src.height;
    if (sw * sh * k * k > 20e6) { k = 2; } if (sw * sh * k * k > 20e6) { say('That picture is already big enough for print.', true); return; }
    var base = document.createElement('canvas'); base.width = sw; base.height = sh; base.getContext('2d').drawImage(src, 0, 0);
    var hasA = false, ad = base.getContext('2d').getImageData(0, 0, sw, sh).data; for (var i = 3; i < ad.length; i += 16) if (ad[i] < 250) { hasA = true; break; }
    $('cfUp').disabled = true; $('cfUpN').textContent = 'Loading the AI upscaler…'; say('AI upscaling ' + k + '×… keep this tab open.');
    var rgb = document.createElement('canvas'); rgb.width = sw; rgb.height = sh; var rg = rgb.getContext('2d'); rg.fillStyle = '#000'; rg.fillRect(0, 0, sw, sh); rg.drawImage(base, 0, 0);
    upModel(k).then(function(up){ $('cfUpN').textContent = 'Upscaling… 0%'; return up.upscale(rgb, {patchSize: 64, padding: 4, progress: function(p){ $('cfUpN').textContent = 'Upscaling… ' + Math.round(p * 100) + '%'; }}); })
      .then(function(b64){ return new Promise(function(ok, no){ var im = new Image(); im.onload = function(){ ok(im); }; im.onerror = no; im.src = b64; }); })
      .then(function(im){ var c = document.createElement('canvas'); c.width = im.width; c.height = im.height; var g = c.getContext('2d'); g.drawImage(im, 0, 0); return {c: c, ai: true}; })
      .catch(function(){ return {c: sharpResample(rgb, k), ai: false}; })
      .then(function(r){
        var c = r.c;
        if (hasA) { var al = sharpResample(base, c.width / sw), ag = al.getContext('2d').getImageData(0, 0, al.width, al.height).data, g2 = c.getContext('2d'), cd = g2.getImageData(0, 0, c.width, c.height); for (var j = 3; j < cd.data.length && j < ag.length; j += 4) cd.data[j] = ag[j]; g2.putImageData(cd, 0, 0); }
        var dispW = o.getScaledWidth(), left = o.left, top = o.top, ang = o.angle || 0;
        var im2 = A.addImageCanvas(c, (o.name || 'Picture') + ' ' + k + 'x'); if (im2) { im2.scale(dispW / c.width); im2.set({left: left, top: top, angle: ang}); im2.setCoords(); canvas.remove(o); canvas.setActiveObject(im2); }
        commit(); $('cfUp').disabled = false; $('cfUpN').textContent = (r.ai ? 'AI upscaled ' : 'Sharpened and enlarged ') + k + '×: now ' + c.width + ' × ' + c.height + ' px.' + (r.ai ? '' : ' (The AI did not load, so I used high-quality sharpening.)');
        say('Done. Your picture is ' + k + '× sharper for printing. Run the print check, then 🖨 Send to Print Files.');
      });
  }
  function makeSticker(){
    var o = needArt(); if (!o) return;
    var src = o.toCanvasElement({multiplier: 2}), pad = Math.round(Math.max(src.width, src.height) * +$('cfStW').value) + 2;
    var c = document.createElement('canvas'); c.width = src.width + pad * 2; c.height = src.height + pad * 2; var g = c.getContext('2d');
    var steps = 36; for (var i = 0; i < steps; i++){ var a = i / steps * Math.PI * 2; g.drawImage(src, pad + Math.cos(a) * pad, pad + Math.sin(a) * pad); }
    g.globalCompositeOperation = 'source-in'; g.fillStyle = $('cfStC').value; g.fillRect(0, 0, c.width, c.height);
    g.globalCompositeOperation = 'source-over'; g.drawImage(src, pad, pad);
    var im = A.addImageCanvas(c, (o.name || 'Art') + ' sticker');
    if (im) { var target = o.getScaledWidth() * (c.width / src.width); im.scaleToWidth(target); im.set({left: o.left - (target - o.getScaledWidth()) / 2, top: o.top - (target - o.getScaledWidth()) / 2 * (c.height / c.width)}); canvas.remove(o); canvas.setActiveObject(im); }
    commit(); say('Die-cut sticker border added. Download 300 DPI to send to your sticker printer.');
  }

  /* ---------- always-on action bar: send to Print Files / download (uses the Studio's own buttons) ---------- */
  (function(){
    var lib = $('lib'), dl = $('dl'); if (!lib && !dl) return;
    var bar = document.createElement('div'); bar.id = 'cfAct';
    bar.innerHTML = (lib ? '<button type="button" id="cfToPF">🖨 Send to Print Files</button>' : '') + (dl ? '<button type="button" id="cfDl">⬇ Download 300 DPI</button>' : '');
    var st = document.createElement('style');
    st.textContent = '#cfAct{position:fixed;right:16px;bottom:16px;z-index:9999;display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end}' +
      '#cfAct button{background:#C9A24E;color:#1C1815;border:2px solid #1C1815;border-radius:999px;padding:12px 18px;font:800 15px/1 system-ui,sans-serif;cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,.25)}' +
      '#cfAct button:hover{filter:brightness(1.06)}@media(max-width:700px){#cfAct{left:12px;right:12px;bottom:12px}#cfAct button{flex:1;padding:12px 10px;font-size:14px}}';
    document.head.appendChild(st); document.body.appendChild(bar);
    function go(btn){ if (!canvas.getObjects().length) { say('Add something to your design first.', true); return; } ensureFonts(); var fl = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve(); fl.then(function(){ canvas.discardActiveObject(); canvas.requestRenderAll(); setTimeout(function(){ btn.click(); }, 120); }); }
    if (lib) $('cfToPF').onclick = function(){ go(lib); };
    if (dl) $('cfDl').onclick = function(){ go(dl); };
  })();

  /* ---------- open a tab: draw its pane the first time ---------- */
  tabs.addEventListener('click', function(e){
    var b = e.target.closest('button[data-p]'); if (!b) return;
    var k = b.dataset.p;
    if (k === 'cff') drawFonts(); else if (k === 'cfg') drawGraphics(); else if (k === 'cfe') drawFx(); else if (k === 'cfp') drawPacksPane();
  });
  loadPacks();
  window.TTCREATIVE = {useFont: useFont, addIcon: addIcon, applyFx: applyFx, importZip: importZip, fonts: getFonts};
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
