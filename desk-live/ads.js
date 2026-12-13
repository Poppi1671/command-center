/* Print Studio · 📣 Ads & flyers (Oct 2026)
   Exact ad sizes (Instagram, Facebook, Stories/Reels, Pinterest, YouTube, Etsy, printed flyers), backgrounds, ready-made ad layouts,
   your real product mockups (Mockup › "📣 Use in an ad"), the store's real product photos, promo stickers, captions and exact-size export. */
(function(){
'use strict';
var A = window.TTSTUDIO_API; if (!A) return;
var $ = function(id){ return document.getElementById(id); };
var canvas = A.canvas, S = A.S, PXI = A.PXI, E = window.TTELEMENTS;
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function say(t, bad){ A.status(t, bad); }
var SIZES = [ // label, width, height, unit (px exports at 100 dpi so 1 px = 0.01 in of design space; in = printed flyer at 300 dpi)
  ['Instagram / Facebook post', 1080, 1080, 'px'], ['Instagram / Facebook portrait', 1080, 1350, 'px'], ['Story · Reels · TikTok', 1080, 1920, 'px'],
  ['Facebook link ad', 1200, 628, 'px'], ['Facebook cover', 1640, 624, 'px'], ['Pinterest pin', 1000, 1500, 'px'],
  ['YouTube thumbnail', 1280, 720, 'px'], ['Etsy / Shopify listing', 2000, 2000, 'px'], ['Flyer 8.5 × 11 in (print)', 8.5, 11, 'in'], ['Half flyer 5.5 × 8.5 in', 5.5, 8.5, 'in'], ['Poster 11 × 17 in', 11, 17, 'in'], ['Business card 3.5 × 2 in', 3.5, 2, 'in']];
var BLANKS = [['crew_black','/assets/i/i0_eio.webp','Crewneck black'],['crew_gray','/assets/i/i1_fi0.webp','Crewneck gray'],['crew_white','/assets/i/i2_dbs.webp','Crewneck white'],['hood_black','/assets/i/i6_gdc.webp','Hoodie black'],['hood_gray','/assets/i/i7_fiw.webp','Hoodie gray'],['hood_white','/assets/i/i8_dh0.webp','Hoodie white'],['tee_black','/assets/i/ii_byg.webp','T-shirt black'],['tee_gray','/assets/i/ij_dds.webp','T-shirt gray'],['tee_white','/assets/i/ik_blw.webp','T-shirt white']];
var BGS = [['#141210'],['#F5EBDA'],['#C9A24E'],['#1A3A5C'],['#7F1D1D'],['#FFFFFF'],['#0D1F2D','#1A3A5C'],['#1C1815','#3A2F1F'],['#E8C473','#C9A24E'],['#7F1D1D','#2B0A0A'],['#F5EBDA','#E8D5B0'],['#14532D','#052E16']];
var AD = {unit:'px', dpi:100, last:null};
/* ---------- saved mockups (IndexedDB) ---------- */
function idb(){ return new Promise(function(res, rej){ var r = indexedDB.open('ttads', 1); r.onupgradeneeded = function(){ r.result.createObjectStore('m', {keyPath:'id'}); }; r.onsuccess = function(){ res(r.result); }; r.onerror = function(){ rej(r.error); }; }); }
function mocks(){ return idb().then(function(db){ return new Promise(function(res){ var out = [], q = db.transaction('m').objectStore('m').openCursor(null, 'prev'); q.onsuccess = function(){ var c = q.result; if (c){ out.push(c.value); c.continue(); } else res(out); }; q.onerror = function(){ res([]); }; }); }).catch(function(){ return []; }); }
function saveMock(u, label){ return idb().then(function(db){ return new Promise(function(res){ var t = db.transaction('m', 'readwrite'); t.objectStore('m').put({id:Date.now(), u:u, l:label}); t.oncomplete = res; t.onerror = res; }); }).then(function(){ return mocks(); }).then(function(l){ if (l.length > 24) return idb().then(function(db){ var t = db.transaction('m', 'readwrite'); l.slice(24).forEach(function(x){ t.objectStore('m').delete(x.id); }); }); }); }
function delMock(id){ return idb().then(function(db){ return new Promise(function(res){ var t = db.transaction('m', 'readwrite'); t.objectStore('m').delete(id); t.oncomplete = res; }); }); }
/* ---------- helpers ---------- */
function W(){ return S.W * PXI; } function H(){ return S.H * PXI; }
function txt(t, o){ var x = new fabric.IText(t, Object.assign({fontFamily:'Anton', fontSize:100, fill:'#F5EBDA', textAlign:'center', name:t.slice(0, 24)}, o || {})); x.initDimensions && x.initDimensions(); return x; }
function fit(o, w, hMax){ o.scale(1); var k = w / (o.getScaledWidth() || 1); if (hMax && o.height * k > hMax) k = hMax / o.height; o.scale(k); return o; }
function put(o, x, y, noSel){ canvas.add(o); o.setPositionByOrigin(new fabric.Point(x, y), 'center', 'center'); o.setCoords(); if (!noSel) canvas.setActiveObject(o); return o; }
function imgFrom(src){ return new Promise(function(res, rej){ var im = new Image(); im.crossOrigin = 'anonymous'; im.onload = function(){ var c = A.mk(im.naturalWidth, im.naturalHeight); c.getContext('2d').drawImage(im, 0, 0); res(c); }; im.onerror = function(){ rej(new Error('picture did not load')); }; im.src = src; }); }
function grad(c1, c2, h){ return new fabric.Gradient({type:'linear', gradientUnits:'pixels', coords:{x1:0, y1:0, x2:0, y2:h}, colorStops:[{offset:0, color:c1}, {offset:1, color:c2}]}); }
function bgObj(){ return canvas.getObjects().filter(function(o){ return o.name === 'Background'; })[0]; }
function setBg(c1, c2){ var b = bgObj(); if (!b){ b = new fabric.Rect({left:0, top:0, width:W(), height:H(), name:'Background', ttKind:'shape', selectable:false, evented:false, hoverCursor:'default'}); canvas.add(b); }
  b.set({width:W(), height:H(), left:0, top:0, scaleX:1, scaleY:1, fill:c2 ? grad(c1, c2, H()) : c1}); canvas.sendToBack(b); b.setCoords(); canvas.requestRenderAll(); S.gcol = c1; return b; }
function fitBg(){ var b = bgObj(); if (b){ var f = b.fill; b.set({width:W(), height:H(), left:0, top:0, scaleX:1, scaleY:1}); if (f && f.colorStops) b.set('fill', grad(f.colorStops[0].color, f.colorStops[f.colorStops.length - 1].color, H())); canvas.sendToBack(b); }
  var p = canvas.getObjects().filter(function(o){ return String(o.name || '').indexOf('Background photo') === 0; })[0]; if (p){ var k = Math.max(W() / p.width, H() / p.height); p.set({scaleX:k, scaleY:k}); p.setPositionByOrigin(new fabric.Point(W() / 2, H() / 2), 'center', 'center'); canvas.sendToBack(p); var b2 = bgObj(); if (b2) canvas.sendToBack(b2); } canvas.requestRenderAll(); }
function setSize(i){ var z = SIZES[i]; AD.unit = z[3]; AD.dpi = z[3] === 'px' ? 100 : 300; AD.label = z[0];
  S.prod = 'custom'; S.cw = z[3] === 'px' ? z[1] / 100 : z[1]; S.ch = z[3] === 'px' ? z[2] / 100 : z[2]; A.resize(); fitBg(); if (!bgObj()) setBg('#141210');
  try { localStorage.setItem('ttAdSize', i); } catch(e){}
  paintSizes(); say(z[0] + ': ' + (z[3] === 'px' ? z[1] + ' × ' + z[2] + ' px' : z[1] + ' × ' + z[2] + ' in, prints at 300 DPI') + '. ' + (i === 2 ? 'Keep words away from the top and bottom 250 px (Stories cover them).' : ''));
}
/* ---------- stickers ---------- */
function burst(top, big, col, ink){ var p = new fabric.Path(E.svg('starburst', {n:24}), {fill:col || '#B3202A', originX:'center', originY:'center'}); p.scale(400 / Math.max(p.width, p.height));
  var a = txt(top, {fontFamily:'Montserrat', fontWeight:900, fill:ink || '#FFFFFF', charSpacing:80}); fit(a, 230); var b = txt(big, {fill:ink || '#FFFFFF'}); fit(b, 260, 150);
  a.set({originX:'center', originY:'center', top:-70}); b.set({originX:'center', originY:'center', top:30});
  return new fabric.Group([p, a, b], {name:'Sale burst', ttKind:'shape'}); }
function pill(t, bg, fg, w){ var tx = txt(t, {fontFamily:'Montserrat', fontWeight:900, fill:fg || '#1C1815', charSpacing:120, fontSize:60}); var r = new fabric.Rect({width:Math.max(w || 0, tx.width + 120), height:tx.height + 50, rx:60, ry:60, fill:bg || '#C9A24E', originX:'center', originY:'center'});
  tx.set({originX:'center', originY:'center'}); return new fabric.Group([r, tx], {name:t + ' button', ttKind:'shape'}); }
function ribbon(t, bg, fg){ var p = new fabric.Path(E.svg('ribbon', {}), {fill:bg || '#C9A24E', originX:'center', originY:'center'}); p.scale(700 / Math.max(p.width, p.height)); var tx = txt(t, {fill:fg || '#1C1815'}); fit(tx, 380, p.getScaledHeight() * 0.42); tx.set({originX:'center', originY:'center', top:-p.getScaledHeight() * 0.06});
  return new fabric.Group([p, tx], {name:t + ' ribbon', ttKind:'shape'}); }
function tag(price){ var r = new fabric.Rect({width:300, height:150, rx:22, ry:22, fill:'#F5EBDA', stroke:'#C9A24E', strokeWidth:10, originX:'center', originY:'center'}); var tx = txt(price, {fill:'#1C1815'}); fit(tx, 230, 110); tx.set({originX:'center', originY:'center'});
  return new fabric.Group([r, tx], {name:'Price tag', ttKind:'shape'}); }
var STICK = [
  ['SALE burst', function(){ return burst('GRAND OPENING', '10% OFF'); }], ['% OFF burst (gold)', function(){ return burst('SAVE', '25% OFF', '#C9A24E', '#1C1815'); }],
  ['NEW ribbon', function(){ return ribbon('NEW DROP'); }], ['FREE SHIPPING ribbon', function(){ return ribbon('FREE SHIPPING', '#B3202A', '#FFFFFF'); }],
  ['SHOP NOW button', function(){ return pill('SHOP NOW'); }], ['ORDER TODAY button', function(){ return pill('ORDER TODAY', '#1C1815', '#E8C473'); }],
  ['LIMITED TIME pill', function(){ return pill('LIMITED TIME', '#B3202A', '#FFFFFF'); }], ['Price tag', function(){ return tag('$35.50'); }],
  ['Link in bio', function(){ return pill('LINK IN BIO ↗', '#F5EBDA', '#1C1815'); }], ['Swipe up arrow', function(){ var p = new fabric.Path('M12 2l8 9h-5v11H9V11H4z', {fill:'#F5EBDA', name:'Arrow', ttKind:'shape'}); p.scale(9); return p; }]];
function addSticker(i){ var o = STICK[i][1](); var k = Math.min(W(), H()) * 0.3 / Math.max(o.getScaledWidth(), o.getScaledHeight()); o.scale((o.scaleX || 1) * k); put(o, W() / 2, H() / 2); A.snap(true); A.refresh(); }
/* ---------- product pictures ---------- */
function addPic(src, label, frac){ return imgFrom(src).then(function(c){ var o = A.addImageCanvas(c, label || 'Product photo', {}); if (o){ var k = Math.min(W(), H()) * (frac || 0.6) / Math.max(o.width, o.height); o.set({scaleX:k, scaleY:k}); o.setPositionByOrigin(new fabric.Point(W() / 2, H() / 2), 'center', 'center'); o.setCoords(); canvas.requestRenderAll(); A.snap(true); } return o; }); }
function bgPhoto(file){ var u = URL.createObjectURL(file); imgFrom(u).then(function(c){ URL.revokeObjectURL(u); var old = canvas.getObjects().filter(function(o){ return String(o.name || '').indexOf('Background photo') === 0; })[0]; if (old) canvas.remove(old);
  var o = A.addImageCanvas(c, 'Background photo', {}); o.set({selectable:false, evented:false}); fitBg(); A.snap(true); A.refresh(); say('Background photo added. Add a dark or light box behind your words if they are hard to read.'); }); }
/* ---------- ready-made ad layouts ---------- */
var TPL = [
  {n:'Grand Opening sale', bg:['#141210', '#2B2218'], small:'GRAND OPENING', head:'10% OFF\nEVERYTHING', sub:'Pressed by hand in Davenport, FL', cta:'SHOP NOW', stick:0},
  {n:'New drop', bg:['#F5EBDA'], ink:'#1C1815', small:'JUST DROPPED', head:'NEW\nCOLLECTION', sub:'Faith-based tees, crewnecks & hoodies', cta:'SHOP THE DROP'},
  {n:'Fundraiser', bg:['#0D1F2D', '#1A3A5C'], small:'GRAHAMS GLOBAL FUNDRAISING GROUP', head:'WEAR IT.\nSUPPORT IT.', sub:'Every shirt helps our group reach its goal', cta:'ORDER YOURS', accent:'#D4AF37'},
  {n:'Free shipping', bg:['#C9A24E', '#E8C473'], ink:'#1C1815', small:'THIS WEEK ONLY', head:'FREE\nSHIPPING', sub:'on every bundle · one box, pressed fresh', cta:'BUILD YOUR BUNDLE', ctaBg:'#1C1815', ctaFg:'#E8C473'},
  {n:'Christmas gift', bg:['#7F1D1D', '#2B0A0A'], small:'THE GIFT THEY WILL WEAR', head:'GIVE THEM\nTHEIR WORD', sub:'Order by Dec 12 for Christmas delivery', cta:'SHOP GIFTS'},
  {n:'Your words', bg:['#1C1815'], small:'SAY WHAT YOU WANT', head:'YOUR WORDS.\nOUR PRESS.', sub:'Custom shirts made to order in Florida', cta:'DESIGN YOURS'},
  {n:'Group orders', bg:['#14532D', '#052E16'], small:'CHURCHES · SCHOOLS · TEAMS', head:'12+ SHIRTS?\nGROUP PRICING', sub:'One link. Everyone picks their size.', cta:'START A GROUP ORDER'},
  {n:'Kings Don\'t Quit', bg:['#141210', '#3A2F1F'], small:'DR. ROBERT D GRAHAM', head:'KINGS\nDON\'T QUIT', sub:'Excellence Proven Since 1/6/1971', cta:'WALK LIKE ROYALTY', script:'Built By Faith'}
];
function build(t){
  return A.fontsReady().then(function(){ return mocks(); }).then(function(ms){
    canvas.discardActiveObject(); canvas.getObjects().slice().forEach(function(o){ canvas.remove(o); });
    var w = W(), h = H(), wide = w / h > 1.25, ink = t.ink || '#F5EBDA', acc = t.accent || (t.ink ? '#7A5A1E' : '#C9A24E');
    setBg(t.bg[0], t.bg[1]);
    var colX = wide ? w * 0.27 : w / 2, colW = wide ? w * 0.44 : w * 0.86, sq = !wide && h / w < 1.15, y = wide ? h * 0.16 : h * 0.07, gap = Math.min(w, h) * 0.025;
    var parts = [];
    var a = txt(t.small, {fontFamily:'Montserrat', fontWeight:900, fill:acc, charSpacing:260}); fit(a, colW * 0.8, h * 0.04); parts.push(a);
    if (t.script){ var sc = txt(t.script, {fontFamily:'Great Vibes', fill:acc}); fit(sc, colW * 0.6, h * 0.08); parts.push(sc); }
    var b = txt(t.head, {fill:ink, lineHeight:0.92}); fit(b, colW, (wide ? h * 0.42 : sq ? h * 0.18 : h * 0.24)); parts.push(b);
    var c = txt(t.sub, {fontFamily:'Montserrat', fontWeight:700, fill:ink, opacity:0.9}); fit(c, colW * 0.85, h * 0.035); parts.push(c);
    parts.forEach(function(o){ y += o.getScaledHeight() / 2; put(o, colX, y, true); y += o.getScaledHeight() / 2 + gap; });
    var cta = pill(t.cta, t.ctaBg || acc, t.ctaFg || '#1C1815'); fit(cta, Math.min(colW * 0.7, cta.width * 2), h * 0.07);
    var foot = txt('threadedtruthsapparelco.com', {fontFamily:'Montserrat', fontWeight:700, fill:ink, opacity:0.8, charSpacing:60}); fit(foot, colW * 0.6, h * 0.03);
    var picTop = y, picBot = h - cta.getScaledHeight() - foot.getScaledHeight() - gap * 4;
    if (wide){ put(cta, colX, y + cta.getScaledHeight() / 2 + gap, true); put(foot, colX, h - foot.getScaledHeight() - gap * 2, true); }
    else { put(cta, w / 2, picBot + gap + cta.getScaledHeight() / 2, true); put(foot, w / 2, h - foot.getScaledHeight() / 2 - gap * 1.5, true); }
    var src = ms.length ? ms[0].u : BLANKS[0][1], label = ms.length ? ms[0].l : 'Store photo';
    var PIC = null;
    return imgFrom(src).then(function(cv){ var o = A.addImageCanvas(cv, label, {}); if (!o) return; PIC = o;
      var bw = wide ? w * 0.42 : w * 0.8, bh = wide ? h * 0.86 : Math.max(h * 0.2, picBot - picTop), k = Math.min(bw / o.width, bh / o.height); o.set({scaleX:k, scaleY:k});
      o.setPositionByOrigin(new fabric.Point(wide ? w * 0.76 : w / 2, wide ? h / 2 : (picTop + picBot) / 2), 'center', 'center'); o.setCoords(); canvas.sendToBack(o); canvas.sendToBack(bgObj()); }, function(){})
    .then(function(){ if (t.stick != null){ var s = STICK[t.stick][1](); var k = Math.min(w, h) * 0.22 / Math.max(s.getScaledWidth(), s.getScaledHeight()); s.scale((s.scaleX || 1) * k); var br = PIC ? PIC.getBoundingRect(true) : {left:w * 0.6, top:h * 0.4, width:w * 0.3}; put(s, Math.min(w - s.getScaledWidth() * 0.55, br.left + br.width - s.getScaledWidth() * 0.15), br.top + s.getScaledHeight() * 0.35, true); }
      canvas.discardActiveObject(); canvas.requestRenderAll(); A.snap(true); A.refresh(); AD.last = t;
      say('“' + t.n + '” ad ready. Click any words to change them. ' + (ms.length ? '' : 'Tip: in Mockup, tap 📣 Use in an ad to put your own design in your ads.')); });
  });
}
/* ---------- captions ---------- */
function caption(v){
  var words = []; canvas.getObjects().forEach(function(o){ if (A.isText(o) && o.text && !/\.com$/.test(o.text)) words.push(String(o.text).replace(/\s+/g, ' ').trim()); });
  var head = words.slice(0, 2).join(' — '), link = 'threadedtruthsapparelco.com', tags = '#UrbanCanvasCo #FaithApparel #ChristianShirts #CustomShirts #DavenportFL #KingsDontQuit #BuiltByFaith';
  var opts = [
    head + '\n\nPressed by hand in Davenport, Florida. Premium crewnecks, hoodies and tees with words that mean something.\n\n👉 Shop now: ' + link + '\n\n' + tags,
    'Your words. Our press. 🙌\n\n' + head + '\n\nMade to order and shipped fast. Grab yours (or one for someone who needs the reminder).\n\nTap the link in our bio or visit ' + link + '\n\n' + tags,
    'Church, team or family group? 12+ shirts get group pricing, and everyone picks their own size from one link.\n\n' + head + '\n\nMessage us or start at ' + link + '\n\n' + tags];
  return opts[v % opts.length];
}
/* ---------- export ---------- */
function exportAd(type){ var dpi = AD.dpi || 100, c = A.exportCanvas(dpi); if (type === 'image/jpeg'){ var j = A.mk(c.width, c.height), g = j.getContext('2d'); g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, j.width, j.height); g.drawImage(c, 0, 0); c = j; } return c; }
function dl(c, type, name){ c.toBlob(function(b){ var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); a.remove(); }, type, 0.93); }
function adName(ext){ var t = canvas.getObjects().filter(A.isText).map(function(o){ return o.text; }).join(' ').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'ad'; return 'AD_' + t.toUpperCase() + '_' + Math.round(S.W * (AD.dpi || 100)) + 'x' + Math.round(S.H * (AD.dpi || 100)) + '.' + ext; }
/* ---------- panel ---------- */
var st = document.createElement('style'); st.textContent = '#p-ads h4{margin:12px 0 6px;font-size:12.5px;letter-spacing:.06em;text-transform:uppercase}#p-ads .adsz{display:grid;grid-template-columns:1fr 1fr;gap:4px}#p-ads .adsz button{font-size:11.5px;padding:6px 4px;border:1px solid var(--line);background:#fff;border-radius:8px;cursor:pointer;text-align:left;line-height:1.2}#p-ads .adsz button[aria-pressed=true]{border-color:var(--gold);background:#FFF3D6}#p-ads .adsz small{display:block;color:var(--muted)}' +
  '#adBg{display:flex;flex-wrap:wrap;gap:5px}#adBg button{width:28px;height:28px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 0 1px var(--line);cursor:pointer}#adTpl{display:grid;grid-template-columns:1fr 1fr;gap:5px}#adTpl button{border:1px solid var(--line);border-radius:10px;padding:8px 6px;font-weight:800;font-size:12px;cursor:pointer;color:#fff;text-align:left;min-height:46px}' +
  '#adPics,#adBl{display:grid;grid-template-columns:repeat(3,1fr);gap:5px}#adPics div,#adBl button{position:relative;aspect-ratio:1;border:1px solid var(--line);border-radius:8px;overflow:hidden;background:#f3efe8;cursor:pointer;padding:0}#adPics img,#adBl img{width:100%;height:100%;object-fit:cover;display:block}#adPics span{position:absolute;right:2px;top:2px;background:#fff;border-radius:50%;width:18px;height:18px;font-size:11px;line-height:18px;text-align:center;cursor:pointer}' +
  '#adSt{display:grid;grid-template-columns:1fr 1fr;gap:4px}#adSt button{font-size:11.5px;padding:6px;border:1px solid var(--line);background:#fff;border-radius:8px;cursor:pointer}#adCap{width:100%;min-height:120px;font-size:12px;margin-top:4px}';
document.head.appendChild(st);
var tabs = $('ltabs'), up = $('p-up'); if (!tabs || !up) return;
var tb = document.createElement('button'); tb.dataset.p = 'ads'; tb.setAttribute('aria-pressed', 'false'); tb.textContent = '📣 Ads & flyers'; tabs.appendChild(tb);
var P = document.createElement('div'); P.id = 'p-ads'; P.hidden = true; up.parentNode.insertBefore(P, up.nextSibling);
P.innerHTML = '<h3>Ads &amp; flyers</h3><div class="hint">Make social ads, flyers and listing pictures with your real product photos. Pick a size first.</div>' +
  '<h4>1 · Size</h4><div class="adsz" id="adSz"></div>' +
  '<h4>2 · Start from a layout</h4><div id="adTpl"></div>' +
  '<h4>3 · Background</h4><div id="adBg"></div><div class="row" style="gap:6px;margin-top:6px"><input type="color" id="adBgC" value="#141210" style="flex:0 0 46px;height:30px"><label class="btn sm" style="flex:1;text-align:center;cursor:pointer">🖼 Photo background<input type="file" id="adBgF" accept="image/*" hidden></label></div>' +
  '<h4>4 · Your product mockups</h4><div class="hint">In Mockup, tap <b>📣 Use in an ad</b>. Your mockups show here. Tap to add.</div><div id="adPics" style="margin-top:5px"></div>' +
  '<h4>Store product photos</h4><div id="adBl"></div>' +
  '<h4>5 · Stickers &amp; buttons</h4><div id="adSt"></div><div class="hint" style="margin-top:4px">Double-tap a sticker to change its words, or use Ungroup. 🧩 Elements has 31,000+ more.</div>' +
  '<h4>6 · Download</h4><div class="grid2"><button class="btn sm gold" id="adPng">⬇ PNG</button><button class="btn sm gold" id="adJpg">⬇ JPG (social)</button></div><div class="hint" id="adOut" style="margin-top:4px"></div>' +
  '<h4>Caption</h4><textarea id="adCap"></textarea><div class="grid2" style="margin-top:4px"><button class="btn sm" id="adCapNew">✍️ Write a caption</button><button class="btn sm" id="adCapCopy">Copy</button></div>';
function paintSizes(){ var cur = Math.round(S.cw * 100) + 'x' + Math.round(S.ch * 100); $('adSz').innerHTML = SIZES.map(function(z, i){ var on = S.prod === 'custom' && ((z[3] === 'px' && cur === z[1] + 'x' + z[2]) || (z[3] === 'in' && Math.round(S.cw * 100) === Math.round(z[1] * 100) && Math.round(S.ch * 100) === Math.round(z[2] * 100)));
  return '<button data-i="' + i + '" aria-pressed="' + on + '">' + esc(z[0]) + '<small>' + (z[3] === 'px' ? z[1] + ' × ' + z[2] + ' px' : z[1] + ' × ' + z[2] + ' in · print') + '</small></button>'; }).join(''); }
paintSizes();
$('adSz').addEventListener('click', function(e){ var b = e.target.closest('button'); if (b) setSize(+b.dataset.i); });
$('adTpl').innerHTML = TPL.map(function(t, i){ var bg = t.bg[1] ? 'linear-gradient(180deg,' + t.bg[0] + ',' + t.bg[1] + ')' : t.bg[0]; return '<button data-i="' + i + '" style="background:' + bg + ';color:' + (t.ink || '#F5EBDA') + '">' + esc(t.n) + '</button>'; }).join('');
$('adTpl').addEventListener('click', function(e){ var b = e.target.closest('button'); if (!b) return; if (S.prod !== 'custom'){ setSize(0); }
  if (canvas.getObjects().length > 1 && !confirm('Replace the current design with this ad layout? (Undo brings it back.)')) return; say('Building your ad…'); build(TPL[+b.dataset.i]); });
$('adBg').innerHTML = BGS.map(function(g, i){ return '<button data-i="' + i + '" title="' + g.join(' → ') + '" style="background:' + (g[1] ? 'linear-gradient(180deg,' + g[0] + ',' + g[1] + ')' : g[0]) + '"></button>'; }).join('');
$('adBg').addEventListener('click', function(e){ var b = e.target.closest('button'); if (!b) return; var g = BGS[+b.dataset.i]; setBg(g[0], g[1]); A.snap(true); A.refresh(); });
$('adBgC').addEventListener('input', function(){ setBg(this.value); }); $('adBgC').addEventListener('change', function(){ A.snap(true); A.refresh(); });
$('adBgF').addEventListener('change', function(){ var f = this.files[0]; this.value = ''; if (f) bgPhoto(f); });
function paintMocks(){ mocks().then(function(l){ $('adPics').innerHTML = l.length ? l.map(function(m){ return '<div data-id="' + m.id + '" title="' + esc(m.l) + '"><img alt="" src="' + m.u + '"><span data-del="' + m.id + '" title="Remove">×</span></div>'; }).join('') : '<div style="grid-column:1/-1;aspect-ratio:auto;padding:10px;font-size:12px;color:var(--muted);cursor:default">No mockups saved yet.</div>'; }); }
$('adPics').addEventListener('click', function(e){ var d = e.target.closest('[data-del]'); if (d){ delMock(+d.dataset.del).then(paintMocks); return; } var b = e.target.closest('[data-id]'); if (!b) return; var im = b.querySelector('img'); addPic(im.src, b.title, 0.6).then(function(){ A.refresh(); }); });
$('adBl').innerHTML = BLANKS.map(function(x){ return '<button data-s="' + x[1] + '" title="' + esc(x[2]) + '"><img alt="" loading="lazy" src="' + x[1] + '"></button>'; }).join('');
$('adBl').addEventListener('click', function(e){ var b = e.target.closest('button'); if (b) addPic(b.dataset.s, b.title, 0.6).then(function(){ A.refresh(); }); });
$('adSt').innerHTML = STICK.map(function(s, i){ return '<button data-i="' + i + '">' + esc(s[0]) + '</button>'; }).join('');
$('adSt').addEventListener('click', function(e){ var b = e.target.closest('button'); if (b) addSticker(+b.dataset.i); });
$('adPng').onclick = function(){ if (S.prod !== 'custom'){ say('Pick an ad size first.', true); return; } var c = exportAd('image/png'); dl(c, 'image/png', adName('png')); $('adOut').textContent = 'Saved ' + c.width + ' × ' + c.height + ' px PNG.'; };
$('adJpg').onclick = function(){ if (S.prod !== 'custom'){ say('Pick an ad size first.', true); return; } var c = exportAd('image/jpeg'); dl(c, 'image/jpeg', adName('jpg')); $('adOut').textContent = 'Saved ' + c.width + ' × ' + c.height + ' px JPG (best for Facebook and Instagram).'; };
var CV = 0; $('adCapNew').onclick = function(){ $('adCap').value = caption(CV++); };
$('adCapCopy').onclick = function(){ var t = $('adCap'); t.select(); try { navigator.clipboard.writeText(t.value); } catch(e){ document.execCommand('copy'); } say('Caption copied.'); };
tb.addEventListener('click', function(){ paintSizes(); paintMocks(); if (!$('adCap').value) $('adCap').value = caption(CV++); });
/* Mockup -> "Use in an ad" */
var mkDl = $('mkDl');
if (mkDl){ var b = document.createElement('button'); b.className = 'btn sm'; b.id = 'mkAd'; b.style.flex = '0 0 auto'; b.textContent = '📣 Use in an ad'; mkDl.parentNode.insertBefore(b, mkDl);
  b.onclick = function(){ var c = $('mkC'); if (!c.width || c.height < 600){ say('Make the mockup first.', true); return; } var k = Math.min(1, 1200 / Math.max(c.width, c.height)), t = A.mk(Math.round(c.width * k), Math.round(c.width * k)); t.getContext('2d').drawImage(c, 0, 0, c.width, c.width, 0, 0, t.width, t.height);
    var seg = function(id){ var x = document.querySelector('#' + id + ' [aria-pressed="true"]'); return x ? x.textContent : ''; };
    saveMock(t.toDataURL('image/jpeg', 0.9), seg('mkG') + ' · ' + seg('mkC2')).then(function(){ say('Saved for ads. Open 📣 Ads & flyers to use it.'); paintMocks(); }); }; }
window.TTADS = {setSize:setSize, build:build, TPL:TPL, SIZES:SIZES, caption:caption};
})();
