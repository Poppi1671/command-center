/* Social & Video (Oct 2026): Canva / CapCut / Storyblocks-style tools inside the Design Studio.
   One new left tab "📱 Social & Video" with 4 sections:
     1. Brand kit      Urban Canvas, Say What You Want, 3G's Built By Faith, GGFG: colors, fonts, logo, website, tagline. One tap.
     2. Every size     Turn the design (flat or on the shirt) into Instagram, Story/Reel, Facebook, Pinterest, TikTok, YouTube and X images. PNG or ZIP.
     3. Video maker    Scenes (design, mockup, photos, clips) + animated text, captions, zoom, crossfades, music. Saves MP4 (or WebM).
     4. Stock media    Free public-domain photos (Openverse, no key). Pexels photos & videos with a free key.
   Uses window.TTSTUDIO_API only. Nothing in print-studio.js is changed. */
(function(){
'use strict';
function boot(){
  var A = window.TTSTUDIO_API, tabs = document.getElementById('ltabs');
  if (!A || !A.canvas || !tabs || !window.fabric) return setTimeout(boot, 250);
  if (tabs.dataset.cfm) return; tabs.dataset.cfm = '1';
  var canvas = A.canvas, $ = function(id){ return document.getElementById(id); };
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function say(m, e){ try { A.status(m, e); } catch(x){} }
  function store(k, v){ try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); } catch(e){ return null; } }
  function isTxt(o){ return o && (A.isText ? A.isText(o) : /text/i.test(o.type)); }
  function commit(){ canvas.requestRenderAll(); try { A.snap(true); } catch(e){} }
  function dl(blob, name){ var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 4000); }
  function loadImg(src){ return new Promise(function(ok, no){ var i = new Image(); i.crossOrigin = 'anonymous'; i.onload = function(){ ok(i); }; i.onerror = no; i.src = src; }); }
  function blobImg(url){ return fetch(url).then(function(r){ if (!r.ok) throw new Error('img'); return r.blob(); }).then(function(b){ return loadImg(URL.createObjectURL(b)); }); }
  function fontOk(f){ return document.fonts && document.fonts.load ? document.fonts.load('700 40px "' + f + '"').catch(function(){}) : Promise.resolve(); }

  /* ---------- tab + pane ---------- */
  var host = ($('p-up') || $('p-text')).parentNode;
  var tb = document.createElement('button'); tb.dataset.p = 'cfm'; tb.setAttribute('aria-pressed', 'false'); tb.textContent = '📱 Social & Video'; tabs.appendChild(tb);
  var P = document.createElement('div'); P.id = 'p-cfm'; P.hidden = true; P.className = 'cf-pane'; host.appendChild(P);
  var css = document.createElement('style');
  css.textContent =
   '#p-cfm details{border:1px solid #efe6d8;border-radius:12px;margin:0 0 10px;background:#fff}#p-cfm summary{cursor:pointer;padding:11px 12px;font-weight:800;font-size:14px;list-style:none}#p-cfm summary::-webkit-details-marker{display:none}#p-cfm summary:after{content:"▾";float:right;color:#C9A24E}' +
   '#p-cfm details>div{padding:0 12px 12px}#p-cfm .cm-b{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}' +
   '#p-cfm .cm-brand{border:2px solid #efe6d8;border-radius:12px;padding:8px;background:#fff;cursor:pointer;text-align:left;font:700 12px system-ui}#p-cfm .cm-brand[aria-pressed=true]{border-color:#C9A24E;box-shadow:0 0 0 2px #C9A24E33}' +
   '#p-cfm .cm-dots{display:flex;gap:3px;margin-top:5px}#p-cfm .cm-dots i{width:14px;height:14px;border-radius:50%;border:1px solid #0002;display:block}' +
   '#p-cfm .cm-row{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}#p-cfm .cm-row>*{flex:1 1 auto}' +
   '#p-cfm .cm-sizes{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px;font-size:12px;margin:6px 0}#p-cfm .cm-sizes label{display:flex;gap:6px;align-items:center}' +
   '#p-cfm .cm-out{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-top:8px}#p-cfm .cm-out button{border:1px solid #efe6d8;border-radius:8px;background:#faf7f2;padding:3px;cursor:pointer}#p-cfm .cm-out img{width:100%;display:block;border-radius:5px}#p-cfm .cm-out small{display:block;font-size:10px;color:#8a7c66;padding:2px 0}' +
   '#p-cfm .cm-lib{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px;margin:6px 0}#p-cfm .cm-lib div{position:relative;aspect-ratio:1;border-radius:8px;overflow:hidden;background:#eee;border:2px solid transparent}#p-cfm .cm-lib div.on{border-color:#C9A24E}#p-cfm .cm-lib img,#p-cfm .cm-lib video{width:100%;height:100%;object-fit:cover;display:block}#p-cfm .cm-lib b{position:absolute;left:3px;top:3px;background:#C9A24E;color:#1C1815;font-size:10px;border-radius:9px;padding:1px 5px}' +
   '#p-cfm .cm-scenes{display:flex;flex-direction:column;gap:6px;margin:6px 0}#p-cfm .cm-sc{display:grid;grid-template-columns:44px 1fr;gap:6px;border:1px solid #efe6d8;border-radius:10px;padding:6px;background:#faf7f2}#p-cfm .cm-sc img,#p-cfm .cm-sc video{width:44px;height:44px;object-fit:cover;border-radius:6px}' +
   '#p-cfm .cm-sc input,#p-cfm .cm-sc select{margin:0 0 4px!important;padding:5px 7px!important;font-size:12px}#p-cfm .cm-sc .cm-mini{display:flex;gap:4px}#p-cfm .cm-sc .cm-mini>*{flex:1}#p-cfm .cm-x{border:0;background:none;color:#B91C1C;font-weight:800;cursor:pointer}' +
   '#p-cfm canvas.cm-pv{width:100%;border-radius:10px;background:#111;display:block;margin:6px 0}#p-cfm .cm-g{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;max-height:330px;overflow:auto;margin-top:6px}#p-cfm .cm-g button{aspect-ratio:1;border:1px solid #efe6d8;border-radius:8px;overflow:hidden;padding:0;cursor:pointer;background:#eee;position:relative}#p-cfm .cm-g img{width:100%;height:100%;object-fit:cover;display:block}#p-cfm .cm-g b{position:absolute;right:3px;bottom:3px;background:#000a;color:#fff;font-size:10px;border-radius:6px;padding:1px 4px}' +
   '#p-cfm .cm-gold{background:#C9A24E!important;color:#1C1815!important;font-weight:800}';
  document.head.appendChild(css);

  /* ---------- 1. Brand kit ---------- */
  var BR = {
    uc:  {n:'Urban Canvas Co.', c:['#1C1815','#C9A24E','#F3ECDF','#24112F','#FFFFFF'], h:'Cinzel', b:'Poppins', x:'Anton', logo:'brand/uc-logo.png', site:'urbancanvasapparelco.com', tag:'Wear the Truth'},
    sw:  {n:'Say What You Want', c:['#0F2C50','#C9A24E','#FFFFFF','#1C1815','#F3ECDF'], h:'Anton', b:'Poppins', x:'Bebas Neue', logo:'brand/swyw-logo.png', site:'saywhatyouwantcustomtees.com', tag:'Say what you want to say.'},
    g3:  {n:'3G’s Built By Faith', c:['#0D0D0D','#C9A24E','#F3ECDF','#8B6A2B','#FFFFFF'], h:'Cinzel', b:'Montserrat', x:'Anton', logo:'', site:'urbancanvasapparelco.com', tag:'Built By Faith'},
    gg:  {n:'GGFG Fundraising', c:['#1A3A5C','#0D1F2D','#D4AF37','#2E7D5E','#F9F5EF'], h:'Playfair Display', b:'Montserrat', x:'Oswald', logo:'', site:'grahamsglobalfundraisinggroup.com', tag:'Helping People Help Themselves'}
  };
  var KB = store('cmBrand') || 'uc'; if (!BR[KB]) KB = 'uc';
  function brand(){ return BR[KB]; }
  function kitHtml(){
    return '<div class="cm-b" id="cmBr">' + Object.keys(BR).map(function(k){ var b = BR[k]; return '<button type="button" class="cm-brand" data-b="' + k + '" aria-pressed="' + (k === KB) + '">' + esc(b.n) + '<div class="cm-dots">' + b.c.map(function(c){ return '<i style="background:' + c + '"></i>'; }).join('') + '</div></button>'; }).join('') + '</div>' +
      '<div class="cm-row"><button type="button" class="btn sm" id="cmApT">Brand my text</button><button type="button" class="btn sm" id="cmLogo">+ Logo</button></div>' +
      '<div class="cm-row"><button type="button" class="btn sm" id="cmTag">+ Tagline</button><button type="button" class="btn sm" id="cmSite">+ Website</button></div>' +
      '<p class="cf-note" id="cmBi"></p>';
  }
  function kitInfo(){ var b = brand(); $('cmBi').textContent = b.h + ' + ' + b.b + ' · ' + b.site + ' · “' + b.tag + '”'; }
  function addBrandText(t, big){ var b = brand(); fontOk(big ? b.h : b.b).then(function(){ var o = new fabric.IText(t, {fontFamily: big ? b.h : b.b, fontSize: big ? 110 : 54, fontWeight: big ? 700 : 600, fill: b.c[1], textAlign:'center', charSpacing: big ? 40 : 120, ttKind:'text', name: t.slice(0, 20)}); var w = (A.S ? A.S.W * A.PXI : 600) * (big ? .7 : .55); o.initDimensions && o.initDimensions(); if (o.getScaledWidth() > w) o.scale(w / o.getScaledWidth()); A.place(o); canvas.setActiveObject(o); commit(); }); }

  /* ---------- media library (used by sizes + video) ---------- */
  var LIB = [], PICK = -1;
  function addLib(item){ LIB.push(item); PICK = LIB.length - 1; drawLib(); drawScenesAddable(); return item; }
  function canvasItem(c, name){ var u = c.toDataURL('image/png'); return loadImg(u).then(function(im){ return addLib({kind:'img', el: im, url: u, name: name}); }); }
  function addDesign(){ if (!canvas.getObjects().length) { say('Add something to your design first.', true); return Promise.resolve(); } var c = A.exportCanvas(150); return canvasItem(trim(c), 'Design'); }
  function addMock(){ try { A.drawMock && A.drawMock(); } catch(e){} var m = $('mkC'); if (!m || !m.width) { say('Open the mockup on the right once, then try again.', true); return Promise.resolve(); } var c = document.createElement('canvas'); c.width = m.width; c.height = m.height; c.getContext('2d').drawImage(m, 0, 0); return canvasItem(c, 'Shirt mockup'); }
  function trim(c){ var g = c.getContext('2d'), d = g.getImageData(0, 0, c.width, c.height).data, x0 = c.width, y0 = c.height, x1 = 0, y1 = 0; for (var y = 0; y < c.height; y += 2) for (var x = 0; x < c.width; x += 2) if (d[(y * c.width + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; } if (x1 <= x0) return c; var o = document.createElement('canvas'); o.width = x1 - x0 + 4; o.height = y1 - y0 + 4; o.getContext('2d').drawImage(c, x0 - 2, y0 - 2, o.width, o.height, 0, 0, o.width, o.height); return o; }
  function addUploads(files){ [].slice.call(files || []).forEach(function(f){ var u = URL.createObjectURL(f); if (/^video\//.test(f.type)) { var v = document.createElement('video'); v.src = u; v.muted = true; v.playsInline = true; v.preload = 'auto'; v.onloadeddata = function(){ addLib({kind:'video', el: v, url: u, name: f.name}); }; } else if (/^image\//.test(f.type)) loadImg(u).then(function(im){ addLib({kind:'img', el: im, url: u, name: f.name}); }); }); }
  function drawLib(){ ['cmLib','cmLib2'].forEach(function(id){ var box = $(id); if (!box) return; box.innerHTML = LIB.length ? LIB.map(function(it, i){ return '<div data-i="' + i + '" class="' + (i === PICK ? 'on' : '') + '">' + (it.kind === 'video' ? '<video src="' + it.url + '" muted></video><b>▶</b>' : '<img src="' + it.url + '">') + '</div>'; }).join('') : '<p class="cf-note" style="grid-column:1/-1">Add your design, the shirt mockup, photos or video clips.</p>'; }); }
  function libButtons(n){ return '<div class="cm-row"><button type="button" class="btn sm cm-gold" data-a="design">+ My design</button><button type="button" class="btn sm" data-a="mock">+ Shirt mockup</button><label class="btn sm" style="cursor:pointer;text-align:center">+ Photo / clip<input type="file" accept="image/*,video/*" multiple hidden data-a="up"></label></div><div class="cm-lib" id="cmLib' + (n || '') + '"></div>'; }

  /* ---------- 2. Every social size ---------- */
  var SIZES = [['igp','Instagram post',1080,1080,1],['igs','Story / Reel',1080,1920,1],['fbp','Facebook post',1200,630,1],['pin','Pinterest pin',1000,1500,1],['tt','TikTok cover',1080,1920,0],['yt','YouTube thumbnail',1280,720,0],['x','X / Twitter',1600,900,0],['fbc','Facebook cover',1640,624,0]];
  var OUT = [];
  function sizesHtml(){
    return libButtons('') +
      '<label class="f">Headline</label><input type="text" id="cmHd" maxlength="60" placeholder="e.g. NEW DROP: Kings Don’t Quit">' +
      '<label class="f">Button text</label><input type="text" id="cmCta" maxlength="40" placeholder="Shop now · website shows automatically">' +
      '<div class="cm-row"><select id="cmBg"><option value="solid">Brand color background</option><option value="grad">Brand gradient</option><option value="photo">Blurred photo (pick a 2nd photo)</option><option value="light">Light cream</option></select></div>' +
      '<div class="cm-sizes">' + SIZES.map(function(s){ return '<label><input type="checkbox" data-s="' + s[0] + '"' + (s[4] ? ' checked' : '') + '> ' + s[1] + '</label>'; }).join('') + '</div>' +
      '<button type="button" class="btn gold full" id="cmMake">✨ Make all sizes</button><div class="cm-out" id="cmOut"></div>' +
      '<button type="button" class="btn sm full" id="cmZip" hidden style="margin-top:6px">⬇ Download all (ZIP)</button>';
  }
  function cover(g, img, w, h, blur){ var iw = img.videoWidth || img.naturalWidth || img.width, ih = img.videoHeight || img.naturalHeight || img.height, s = Math.max(w / iw, h / ih); g.save(); if (blur) g.filter = 'blur(' + blur + 'px) brightness(.55)'; g.drawImage(img, (w - iw * s) / 2, (h - ih * s) / 2, iw * s, ih * s); g.restore(); }
  function contain(g, img, x, y, w, h){ var iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height, s = Math.min(w / iw, h / ih); g.drawImage(img, x + (w - iw * s) / 2, y + (h - ih * s) / 2, iw * s, ih * s); }
  function fitText(g, t, font, maxW, size){ g.font = font.replace('{s}', size); while (size > 12 && g.measureText(t).width > maxW) { size -= 2; g.font = font.replace('{s}', size); } return size; }
  function pill(g, x, y, w, h, r){ g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  var LOGO = {};
  function logoImg(){ var b = brand(); if (!b.logo) return Promise.resolve(null); if (LOGO[KB]) return Promise.resolve(LOGO[KB]); return loadImg(b.logo).then(function(i){ return (LOGO[KB] = i); }).catch(function(){ return null; }); }
  function renderSocial(s, art, bgPhoto, logo, ov){ ov = ov || {};
    var b = brand(), W = s[2], H = s[3], c = document.createElement('canvas'); c.width = W; c.height = H; var g = c.getContext('2d');
    var mode = ov.mode || $('cmBg').value, dark = mode !== 'light';
    if (mode === 'hero' && bgPhoto) { cover(g, bgPhoto.el, W, H, 0); var sh = g.createLinearGradient(0, 0, 0, H); sh.addColorStop(0, 'rgba(10,9,8,.72)'); sh.addColorStop(.32, 'rgba(10,9,8,.15)'); sh.addColorStop(.62, 'rgba(10,9,8,.15)'); sh.addColorStop(1, 'rgba(10,9,8,.8)'); g.fillStyle = sh; g.fillRect(0, 0, W, H); }
    else if (mode === 'photo' && bgPhoto) cover(g, bgPhoto.el, W, H, Math.round(Math.min(W, H) / 40));
    else if (mode === 'grad') { var gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, b.c[3] || b.c[0]); gr.addColorStop(1, b.c[0]); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
    else { g.fillStyle = mode === 'light' ? (b.c[4] === '#FFFFFF' ? '#F3ECDF' : b.c[4] || '#F3ECDF') : b.c[0]; g.fillRect(0, 0, W, H); }
    var wide = W / H > 1.4, hd = (ov.hd != null ? ov.hd : ($('cmHd').value || '')).trim(), cta = (ov.cta || $('cmCta').value || '').trim() || 'Shop now';
    var pad = Math.round(Math.min(W, H) * .06), top = pad + (logo ? Math.min(W, H) * .09 : 0), hdH = hd ? Math.min(W, H) * (wide ? .14 : .1) : 0, ctaH = Math.min(W, H) * .085;
    if (logo) { var lh = Math.min(W, H) * .075, lw = lh * (logo.naturalWidth / logo.naturalHeight); g.drawImage(logo, wide ? pad : (W - lw) / 2, pad, lw, lh); }
    if (wide && art) {
      contain(g, art.el, W * .52, pad, W * .44, H - pad * 2);
      g.textAlign = 'left'; g.fillStyle = dark ? '#F3ECDF' : b.c[0];
      if (hd) { var fs1 = fitText(g, hd.toUpperCase(), '900 {s}px "' + b.x + '",Impact,sans-serif', W * .44, Math.round(H * .13)); g.fillText(hd.toUpperCase(), pad, H * .45); }
      g.font = '600 ' + Math.round(H * .045) + 'px "' + b.b + '",system-ui'; g.fillStyle = b.c[1]; g.fillText(b.tag, pad, H * .45 + H * .08);
      var cw = W * .3, chh = H * .11; g.fillStyle = b.c[1]; pill(g, pad, H * .66, cw, chh, chh / 2); g.fill(); g.fillStyle = '#1C1815'; g.textAlign = 'center'; fitText(g, cta, '800 {s}px "' + b.b + '",system-ui', cw * .85, Math.round(chh * .45)); g.fillText(cta, pad + cw / 2, H * .66 + chh * .64);
      g.font = '600 ' + Math.round(H * .035) + 'px "' + b.b + '",system-ui'; g.fillStyle = dark ? '#cfc3ae' : '#5b5145'; g.textAlign = 'left'; g.fillText(b.site, pad, H - pad * .8);
      return c;
    }
    if (!art && !(bgPhoto && (mode === 'hero' || mode === 'photo')) && hd) {
      var words = hd.toUpperCase().split(/\s+/), lines = [], cur = '';
      words.forEach(function(w){ if ((cur + ' ' + w).trim().length > 11 && cur) { lines.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); }); if (cur) lines.push(cur);
      var areaH = H - top - ctaH - pad * 3.4, lh = Math.min(areaH / lines.length, W * .26); g.textAlign = 'center'; g.textBaseline = 'middle';
      lines.forEach(function(l, k){ var fsz = fitText(g, l, '900 {s}px "' + b.x + '",Impact,sans-serif', W - pad * 2.2, Math.round(lh * .92)); g.fillStyle = k % 2 ? b.c[1] : (dark ? '#F3ECDF' : b.c[0]); g.fillText(l, W / 2, top + pad * .4 + (areaH - lh * lines.length) / 2 + lh * (k + .5)); });
      g.textBaseline = 'alphabetic'; g.font = '600 ' + Math.round(Math.min(W, H) * .034) + 'px "' + b.b + '",system-ui'; g.fillStyle = b.c[1]; g.fillText(b.tag, W / 2, H - pad * 1.6 - ctaH - pad * .5);
      hd = '';
    }
    if (hd) { g.textAlign = 'center'; g.fillStyle = dark ? '#F3ECDF' : b.c[0]; fitText(g, hd.toUpperCase(), '900 {s}px "' + b.x + '",Impact,sans-serif', W - pad * 2, Math.round(hdH * .8)); g.fillText(hd.toUpperCase(), W / 2, top + hdH * .8); }
    var artTop = top + hdH + pad * .5, artH = H - artTop - ctaH - pad * 2.6;
    if (art) contain(g, art.el, pad, artTop, W - pad * 2, artH);
    var cw2 = Math.min(W * .6, 620), cy = H - pad * 1.6 - ctaH; g.fillStyle = b.c[1]; pill(g, (W - cw2) / 2, cy, cw2, ctaH, ctaH / 2); g.fill();
    g.fillStyle = '#1C1815'; g.textAlign = 'center'; fitText(g, cta, '800 {s}px "' + b.b + '",system-ui', cw2 * .85, Math.round(ctaH * .42)); g.fillText(cta, W / 2, cy + ctaH * .64);
    g.font = '600 ' + Math.round(Math.min(W, H) * .028) + 'px "' + b.b + '",system-ui'; g.fillStyle = dark ? '#cfc3ae' : '#5b5145'; g.fillText(b.site, W / 2, H - pad * .7);
    return c;
  }
  function makeSizes(){
    var art = LIB[PICK] && LIB[PICK].kind === 'img' ? LIB[PICK] : LIB.filter(function(x){ return x.kind === 'img'; })[0];
    var go = art ? Promise.resolve(art) : addDesign().then(function(){ return LIB[PICK]; });
    go.then(function(a){
      if (!a) return;
      var bgP = LIB.filter(function(x, i){ return x.kind === 'img' && x !== a; })[0];
      var b = brand();
      return Promise.all([fontOk(b.x), fontOk(b.b), logoImg()]).then(function(r){
        var logo = r[2], picks = SIZES.filter(function(s){ var cb = P.querySelector('[data-s="' + s[0] + '"]'); return cb && cb.checked; });
        if (!picks.length) { say('Tick at least one size.', true); return; }
        OUT = picks.map(function(s){ return {s: s, c: renderSocial(s, a, bgP, logo)}; });
        $('cmOut').innerHTML = OUT.map(function(o, i){ return '<button type="button" data-o="' + i + '" title="Download ' + esc(o.s[1]) + '"><img src="' + o.c.toDataURL('image/jpeg', .7) + '"><small>' + esc(o.s[1]) + ' ⬇</small></button>'; }).join('');
        $('cmZip').hidden = false; say(OUT.length + ' sizes ready. Tap one to download it, or download all as a ZIP.');
      });
    });
  }
  function fname(s){ return (brand().n + ' ' + s[1] + ' ' + s[2] + 'x' + s[3]).replace(/[^A-Za-z0-9]+/g, '-').replace(/-+$/, '') + '.png'; }
  function zipAll(){ jszip().then(function(JSZip){ var z = new JSZip(); return Promise.all(OUT.map(function(o){ return new Promise(function(ok){ o.c.toBlob(function(b){ z.file(fname(o.s), b); ok(); }, 'image/png'); }); })).then(function(){ return z.generateAsync({type:'blob'}); }); }).then(function(b){ dl(b, brand().n.replace(/[^A-Za-z0-9]+/g, '-') + '-social-sizes.zip'); }).catch(function(){ say('ZIP did not work. Tap each size to download.', true); }); }
  function jszip(){ if (window.JSZip) return Promise.resolve(window.JSZip); return new Promise(function(ok, no){ var s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js'; s.onload = function(){ ok(window.JSZip); }; s.onerror = no; document.head.appendChild(s); }); }

  /* ---------- 3. Video maker ---------- */
  var SC = [], VOICE = null, MIC = null, MUSIC = null, VS = {ratio:'9:16', zoom:true, cap:true};
  var ANIMS = [['pop','Pop'],['fade','Fade'],['slide','Slide up'],['type','Typewriter'],['none','No motion']];
  function videoHtml(){
    return libButtons('2') + '<div class="cm-row"><button type="button" class="btn sm" id="cmAddSc">+ Add picked item as a scene</button></div>' +
      '<div class="cm-scenes" id="cmSc"></div>' +
      '<div class="cm-row"><select id="cmRatio"><option value="9:16">9:16 Reel / TikTok / Story</option><option value="1:1">1:1 Feed post</option><option value="16:9">16:9 YouTube / Facebook</option></select></div>' +
      '<div class="cm-row" style="font-size:12px"><label><input type="checkbox" id="cmZoom" checked> Slow zoom</label><label><input type="checkbox" id="cmCap" checked> Captions bar</label><label><input type="checkbox" id="cmEnd" checked> End card</label></div>' +
      '<label class="btn sm full" style="cursor:pointer;text-align:center;display:block">🎵 Add music (MP3)<input type="file" id="cmMus" accept="audio/*" hidden></label><p class="cf-note" id="cmMusN">No music yet. Use music you own or royalty-free tracks.</p>' +
      '<div class="cm-row"><input type="search" id="cmMq" placeholder="Free music: uplifting, gospel, hip hop beat, piano…" autocomplete="off" style="margin:0!important"><button type="button" class="btn sm" id="cmMs" style="flex:0 0 auto">Search</button></div><div id="cmMl" style="display:flex;flex-direction:column;gap:4px;max-height:220px;overflow:auto"></div>' +
      '<div class="cm-row" style="font-size:12px"><label><input type="checkbox" id="cmAuto" checked> Auto captions from my voice (word-for-word, Chrome)</label></div>' +
      '<div class="cm-row"><button type="button" class="btn sm" id="cmVRec">🎙 Record my voice</button><label class="btn sm" style="cursor:pointer;text-align:center">⬆ Voiceover file<input type="file" id="cmVUp" accept="audio/*" hidden></label></div><p class="cf-note" id="cmVN">No voiceover yet. Music gets quieter under your voice automatically.</p>' +
      '<canvas class="cm-pv" id="cmPv"></canvas>' +
      '<div class="cm-row"><button type="button" class="btn" id="cmPlay">▶ Preview</button><button type="button" class="btn gold" id="cmRec">🎬 Make video</button></div>' +
      '<p class="cf-note">Video saves as MP4 in Chrome (WebM on some browsers). Takes as long as the video plays.</p>' +
      '<div class="cm-row"><button type="button" class="btn sm" id="cmPs">💾 Save project</button><select id="cmPj"><option value="">📂 Open a saved video…</option></select><button type="button" class="btn sm" id="cmPd" style="flex:0 0 auto" title="Delete selected">🗑</button></div>';
  }
  function drawScenesAddable(){ var b = $('cmAddSc'); if (b) b.disabled = PICK < 0; }
  function drawScenes(){
    var box = $('cmSc'); if (!box) return;
    box.innerHTML = SC.length ? SC.map(function(s, i){ var it = s.it; return '<div class="cm-sc" data-i="' + i + '">' + (it.kind === 'video' ? '<video src="' + it.url + '" muted></video>' : '<img src="' + it.url + '">') +
      '<div><input type="text" data-k="t" value="' + esc(s.t) + '" placeholder="Words on screen" maxlength="60"><div class="cm-mini"><select data-k="a">' + ANIMS.map(function(a){ return '<option value="' + a[0] + '"' + (s.a === a[0] ? ' selected' : '') + '>' + a[1] + '</option>'; }).join('') + '</select><select data-k="d">' + [2,3,4,5,6,8].map(function(d){ return '<option value="' + d + '"' + (s.d === d ? ' selected' : '') + '>' + d + 's</option>'; }).join('') + '</select><button type="button" class="cm-x" data-x="' + i + '" title="Remove">✕</button></div></div></div>'; }).join('')
      : '<p class="cf-note">Pick an item above, then “Add as a scene”. 3–5 scenes make a great ad.</p>';
    drawFrame(0);
  }
  function dims(){ var r = $('cmRatio') ? $('cmRatio').value : '9:16'; return r === '1:1' ? [1080, 1080] : r === '16:9' ? [1920, 1080] : [1080, 1920]; }
  function total(){ return SC.reduce(function(t, s){ return t + s.d; }, 0) + (($('cmEnd') && $('cmEnd').checked) ? 3 : 0); }
  function ease(x){ return 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3); }
  function frame(g, W, H, t){
    var b = brand(); g.fillStyle = b.c[0]; g.fillRect(0, 0, W, H);
    var acc = 0, i = -1; for (var k = 0; k < SC.length; k++) { if (t < acc + SC[k].d) { i = k; break; } acc += SC[k].d; }
    if (i < 0) { endCard(g, W, H, t - acc); return; }
    var s = SC[i], lt = t - acc, p = lt / s.d;
    drawScene(g, W, H, s, p, 1);
    var fade = .45; if (lt > s.d - fade && (SC[i + 1] || ($('cmEnd') && $('cmEnd').checked))) { var a2 = (lt - (s.d - fade)) / fade; g.save(); g.globalAlpha = a2; if (SC[i + 1]) drawScene(g, W, H, SC[i + 1], 0, 1); else endCard(g, W, H, 0); g.restore(); }
    if (s.t) caption(g, W, H, s, lt);
    autoCap(g, W, H, t, !!s.t);
  }
  function autoCap(g, W, H, t, hasText){
    if (!VOICE || !VOICE.caps || !VOICE.caps.length || !($('cmAuto') && $('cmAuto').checked)) return;
    var c = VOICE.caps.filter(function(x){ return t >= x.t0 && t < x.t1 + .35; })[0]; if (!c) return;
    var words = c.text.split(/\s+/), groups = []; for (var i = 0; i < words.length; i += 4) groups.push(words.slice(i, i + 4).join(' '));
    var gi = Math.min(groups.length - 1, Math.floor((t - c.t0) / Math.max(.3, c.t1 - c.t0) * groups.length)), txt = groups[Math.max(0, gi)].toUpperCase();
    var b = brand(), fs = Math.round(Math.min(W, H) * .062), y = hasText ? H * .9 : H * .8;
    g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'; fs = fitText(g, txt, '900 {s}px "' + b.x + '",Impact,sans-serif', W * .88, fs); g.font = '900 ' + fs + 'px "' + b.x + '",Impact,sans-serif';
    var tw = g.measureText(txt).width + fs; g.fillStyle = 'rgba(15,14,13,.78)'; pill(g, (W - tw) / 2, y - fs * .75, tw, fs * 1.5, fs * .4); g.fill();
    g.fillStyle = b.c[1] === '#1C1815' ? '#FFFFFF' : b.c[1]; g.fillText(txt, W / 2, y); g.restore();
  }
  function drawScene(g, W, H, s, p, a){
    var el = s.it.el, iw = el.videoWidth || el.naturalWidth || el.width, ih = el.videoHeight || el.naturalHeight || el.height; if (!iw) return;
    var z = ($('cmZoom') && $('cmZoom').checked) ? 1 + .08 * p : 1;
    var isArt = s.it.name === 'Design';
    if (isArt) { var gr = g.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, Math.max(W, H) * .7); gr.addColorStop(0, brand().c[3] || '#333'); gr.addColorStop(1, brand().c[0]); g.fillStyle = gr; g.fillRect(0, 0, W, H); var sc = Math.min(W * .8 / iw, H * .62 / ih) * z; g.drawImage(el, (W - iw * sc) / 2, H * .42 - ih * sc / 2, iw * sc, ih * sc); return; }
    var s2 = Math.max(W / iw, H / ih) * z; g.drawImage(el, (W - iw * s2) / 2, (H - ih * s2) / 2, iw * s2, ih * s2);
  }
  function caption(g, W, H, s, lt){
    var b = brand(), txt = s.t.toUpperCase(), a = s.a, k = ease(lt / .6), y = H * .76, size = Math.round(Math.min(W, H) * .085);
    g.save(); g.textAlign = 'center'; g.textBaseline = 'middle';
    if (a === 'type') txt = txt.slice(0, Math.max(1, Math.floor(txt.length * Math.min(1, lt / 1.2))));
    var fs = fitText(g, s.t.toUpperCase(), '900 {s}px "' + b.x + '",Impact,sans-serif', W * .86, size);
    g.font = '900 ' + fs + 'px "' + b.x + '",Impact,sans-serif';
    if (a === 'fade') g.globalAlpha = k; if (a === 'slide') { y += (1 - k) * H * .08; g.globalAlpha = k; }
    if (a === 'pop') { var sc = lt < .5 ? .6 + .5 * ease(lt / .35) - (lt > .35 ? .1 * ((lt - .35) / .15) : 0) : 1; g.translate(W / 2, y); g.scale(sc, sc); g.translate(-W / 2, -y); }
    if ($('cmCap') && $('cmCap').checked) { var tw = g.measureText(s.t.toUpperCase()).width + fs * .9; g.fillStyle = 'rgba(15,14,13,.72)'; pill(g, (W - tw) / 2, y - fs * .78, tw, fs * 1.56, fs * .4); g.fill(); }
    g.lineWidth = fs * .08; g.strokeStyle = '#1C1815'; g.strokeText(txt, W / 2, y); g.fillStyle = b.c[1] === '#1C1815' ? '#FFFFFF' : (s.hl ? b.c[1] : '#FFFFFF'); g.fillText(txt, W / 2, y);
    g.restore();
  }
  function endCard(g, W, H, lt){
    var b = brand(), k = ease(lt / .7); g.fillStyle = b.c[0]; g.fillRect(0, 0, W, H);
    g.save(); g.globalAlpha = k; g.textAlign = 'center'; g.textBaseline = 'middle';
    var L = LOGO[KB]; if (L) { var lh = Math.min(W, H) * .16, lw = lh * L.naturalWidth / L.naturalHeight; g.drawImage(L, (W - lw) / 2, H * .3 - lh / 2, lw, lh); }
    var fs = fitText(g, b.tag.toUpperCase(), '900 {s}px "' + b.x + '",Impact,sans-serif', W * .84, Math.round(Math.min(W, H) * .09)); g.fillStyle = '#F3ECDF'; g.fillText(b.tag.toUpperCase(), W / 2, H * .48);
    var cw = Math.min(W * .7, 760), ch = Math.min(W, H) * .1; g.fillStyle = b.c[1]; pill(g, (W - cw) / 2, H * .6, cw, ch, ch / 2); g.fill();
    g.fillStyle = '#1C1815'; fitText(g, 'SHOP NOW', '800 {s}px "' + b.b + '",system-ui', cw * .8, Math.round(ch * .42)); g.fillText('SHOP NOW', W / 2, H * .6 + ch / 2);
    g.font = '600 ' + Math.round(Math.min(W, H) * .036) + 'px "' + b.b + '",system-ui'; g.fillStyle = '#cfc3ae'; g.fillText(b.site, W / 2, H * .6 + ch * 1.6);
    g.restore();
  }
  function pvCanvas(){ var c = $('cmPv'), d = dims(); c.width = Math.round(d[0] / 4); c.height = Math.round(d[1] / 4); return c; }
  function drawFrame(t){ var c = $('cmPv'); if (!c) return; pvCanvas(); var g = c.getContext('2d'); g.save(); g.scale(.25, .25); frame(g, dims()[0], dims()[1], t); g.restore(); }
  function seekVideos(t){ var acc = 0; SC.forEach(function(s){ if (s.it.kind === 'video') { var v = s.it.el, on = t >= acc && t < acc + s.d; if (on && v.paused) { try { v.currentTime = Math.max(0, t - acc); v.play().catch(function(){}); } catch(e){} } if (!on && !v.paused) v.pause(); } acc += s.d; }); }
  var PLAY = null;
  function preview(){
    if (!SC.length) { say('Add at least one scene.', true); return; }
    if (PLAY) { cancelAnimationFrame(PLAY.r); PLAY = null; stopVideos(); $('cmPlay').textContent = '▶ Preview'; return; }
    logoImg().then(function(){ var t0 = performance.now(), T = total(); $('cmPlay').textContent = '■ Stop';
      PLAY = {r: 0}; (function loop(){ var t = (performance.now() - t0) / 1000; if (t > T || !PLAY) { PLAY = null; stopVideos(); $('cmPlay').textContent = '▶ Preview'; return; } seekVideos(t); drawFrame(t); PLAY.r = requestAnimationFrame(loop); })(); });
  }
  function stopVideos(){ SC.forEach(function(s){ if (s.it.kind === 'video') { try { s.it.el.pause(); s.it.el.currentTime = 0; } catch(e){} } }); }
  function record(){
    if (!SC.length) { say('Add at least one scene.', true); return; }
    if (!window.MediaRecorder) { say('This browser cannot make videos. Use Chrome.', true); return; }
    var d = dims(), c = document.createElement('canvas'); c.width = d[0]; c.height = d[1]; var g = c.getContext('2d');
    var b = brand();
    Promise.all([fontOk(b.x), fontOk(b.b), logoImg()]).then(function(){
      var stream = c.captureStream(30), ac = null, au = null;
      var vo = null;
      if (MUSIC || VOICE) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); var dest = ac.createMediaStreamDestination();
        if (MUSIC) { au = new Audio(MUSIC.url); var src = ac.createMediaElementSource(au), gain = ac.createGain(); gain.gain.value = VOICE ? .25 : .9; src.connect(gain); gain.connect(dest); }
        if (VOICE) { vo = new Audio(VOICE.url); var vs = ac.createMediaElementSource(vo), vg = ac.createGain(); vg.gain.value = 1; vs.connect(vg); vg.connect(dest); }
        dest.stream.getAudioTracks().forEach(function(tr){ stream.addTrack(tr); }); } catch(e){ au = null; vo = null; } }
      var types = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm'], mt = types.filter(function(x){ return MediaRecorder.isTypeSupported(x); })[0] || '';
      var rec = new MediaRecorder(stream, mt ? {mimeType: mt, videoBitsPerSecond: 8e6} : {}), parts = [];
      rec.ondataavailable = function(e){ if (e.data && e.data.size) parts.push(e.data); };
      rec.onstop = function(){ var mp4 = /mp4/.test(rec.mimeType || mt); var blob = new Blob(parts, {type: mp4 ? 'video/mp4' : 'video/webm'}); dl(blob, (b.n + ' ad ' + $('cmRatio').value.replace(':', 'x')).replace(/[^A-Za-z0-9]+/g, '-') + (mp4 ? '.mp4' : '.webm')); stopVideos(); if (au) au.pause(); if (vo) vo.pause(); if (ac) ac.close(); $('cmRec').disabled = false; $('cmRec').textContent = '🎬 Make video'; say('Video saved to your downloads. Post it as a Reel, TikTok or Story.'); };
      var T = total(), t0 = performance.now(); $('cmRec').disabled = true;
      rec.start(250); if (au) { au.currentTime = 0; au.play().catch(function(){}); } if (vo) { vo.currentTime = 0; vo.play().catch(function(){}); }
      var iv = setInterval(function(){ var t = (performance.now() - t0) / 1000; if (t >= T) { clearInterval(iv); frame(g, d[0], d[1], T - .01); setTimeout(function(){ rec.stop(); }, 200); return; } seekVideos(t); frame(g, d[0], d[1], t); $('cmRec').textContent = '⏺ Recording ' + Math.ceil(T - t) + 's'; if ((t * 30 | 0) % 6 === 0) drawFrame(t); }, 1000 / 30);
    }).catch(function(){ $('cmRec').disabled = false; say('Could not start the video. Try again.', true); });
  }

  /* ---------- 4. Stock photos & video ---------- */
  var PX = store('cmPexels') || '';
  function stockHtml(){
    return '<input type="search" id="cmSq" placeholder="Search free photos: sunrise, church, city, worship…" autocomplete="off">' +
      '<div class="cm-row"><select id="cmSs"><option value="ov">Public-domain photos (no key)</option><option value="pxp">Pexels photos (free key)</option><option value="pxv">Pexels videos (free key)</option></select></div>' +
      '<div id="cmPk"' + (PX ? ' hidden' : '') + '><input type="text" id="cmPxK" placeholder="Paste your free Pexels API key (pexels.com/api)" value=""><button type="button" class="btn sm" id="cmPxS">Save key</button></div>' +
      '<div class="cm-g" id="cmSg"><p class="cf-note" style="grid-column:1/-1">Search, then tap a photo or clip to add it to your media for social sizes and videos.</p></div>' +
      '<p class="cf-note">Public-domain photos are free for anything. Pexels photos and videos are free to use in ads (no credit needed). Do not print other people’s photos on shirts without checking.</p>';
  }
  var SR = [];
  function stockSearch(){
    var q = ($('cmSq').value || '').trim(), src = $('cmSs').value; if (!q) return; var box = $('cmSg'); box.innerHTML = '<p class="cf-note" style="grid-column:1/-1">Searching…</p>';
    var p;
    if (src === 'ov') p = fetch('https://api.openverse.org/v1/images/?q=' + encodeURIComponent(q) + '&license=cc0,pdm&page_size=20').then(function(r){ return r.json(); }).then(function(j){ return (j.results || []).map(function(x){ return {kind:'img', th: x.thumbnail, full: x.url, name: x.title || q}; }); });
    else { if (!PX) { box.innerHTML = '<p class="cf-note" style="grid-column:1/-1">Add your free Pexels key first.</p>'; $('cmPk').hidden = false; return; }
      var u = src === 'pxv' ? 'https://api.pexels.com/videos/search?per_page=24&query=' : 'https://api.pexels.com/v1/search?per_page=30&query=';
      p = fetch(u + encodeURIComponent(q), {headers:{Authorization: PX}}).then(function(r){ if (r.status === 401) throw new Error('key'); return r.json(); }).then(function(j){
        if (src === 'pxv') return (j.videos || []).map(function(v){ var f = (v.video_files || []).filter(function(x){ return x.file_type === 'video/mp4' && x.width && x.width <= 1920; }).sort(function(a, b){ return b.width - a.width; })[0]; return f ? {kind:'video', th: v.image, full: f.link, name: 'Pexels clip', dur: v.duration} : null; }).filter(Boolean);
        return (j.photos || []).map(function(x){ return {kind:'img', th: x.src.medium, full: x.src.large2x, name: 'Pexels ' + (x.photographer || '')}; });
      }); }
    p.then(function(list){ SR = list; box.innerHTML = list.length ? list.map(function(x, i){ return '<button type="button" data-r="' + i + '"><img loading="lazy" src="' + esc(x.th) + '">' + (x.kind === 'video' ? '<b>▶ ' + (x.dur || '') + 's</b>' : '') + '</button>'; }).join('') : '<p class="cf-note" style="grid-column:1/-1">Nothing found. Try another word.</p>'; })
     .catch(function(e){ box.innerHTML = '<p class="cf-note" style="grid-column:1/-1">' + (e && e.message === 'key' ? 'That Pexels key did not work. Paste it again.' : 'Search did not load. Try again.') + '</p>'; if (e && e.message === 'key') { PX = ''; store('cmPexels', ''); $('cmPk').hidden = false; } });
  }
  function stockAdd(i){
    var x = SR[i]; if (!x) return; say('Adding…');
    if (x.kind === 'video') { fetch(x.full).then(function(r){ return r.blob(); }).then(function(b){ var u = URL.createObjectURL(b), v = document.createElement('video'); v.src = u; v.muted = true; v.playsInline = true; v.preload = 'auto'; v.onloadeddata = function(){ addLib({kind:'video', el: v, url: u, name: x.name}); say('Clip added to your media. Add it as a scene in Video maker.'); }; }).catch(function(){ say('That clip did not load. Try another.', true); }); return; }
    blobImg(x.full).catch(function(){ return blobImg(x.th); }).then(function(im){ addLib({kind:'img', el: im, url: im.src, name: x.name}); say('Photo added to your media (Every size + Video maker).'); }).catch(function(){ say('That photo did not load. Try another.', true); });
  }

  /* ---------- free music (Openverse audio, CC0 / public domain: no credit needed) ---------- */
  var MR = [], MPLAY = null;
  function musicSearch(){
    var q = ($('cmMq').value || '').trim(); if (!q) return; var box = $('cmMl'); box.innerHTML = '<p class="cf-note">Searching free music…</p>';
    fetch('https://api.openverse.org/v1/audio/?q=' + encodeURIComponent(q) + '&license=cc0,pdm&page_size=20').then(function(r){ return r.json(); }).then(function(j){
      MR = (j.results || []).filter(function(x){ return x.url && (!x.duration || x.duration >= 8000); });
      box.innerHTML = MR.length ? MR.map(function(x, i){ var d = x.duration ? Math.round(x.duration / 1000) + 's' : ''; return '<div style="display:flex;gap:6px;align-items:center;border:1px solid #efe6d8;border-radius:8px;padding:5px 7px;font-size:12px"><button type="button" class="btn sm" data-mp="' + i + '" style="flex:0 0 auto">▶</button><span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(x.title || 'Track') + ' <small style="color:#8a7c66">' + d + '</small></span><button type="button" class="btn sm cm-gold" data-mu="' + i + '" style="flex:0 0 auto">Use</button></div>'; }).join('') : '<p class="cf-note">No free tracks found. Try another word.</p>';
    }).catch(function(){ box.innerHTML = '<p class="cf-note">Music search did not load. Try again.</p>'; });
  }
  function musicPlay(i){ var x = MR[i]; if (!x) return; if (MPLAY) { MPLAY.pause(); if (MPLAY._i === i) { MPLAY = null; return; } } MPLAY = new Audio(x.url); MPLAY._i = i; MPLAY.play().catch(function(){ say('That track will not play. Try another.', true); }); }
  function musicUse(i){ var x = MR[i]; if (!x) return; say('Loading music…'); if (MPLAY) { MPLAY.pause(); MPLAY = null; } fetch(x.url).then(function(r){ return r.blob(); }).then(function(b){ MUSIC = {url: URL.createObjectURL(b), name: x.title || 'Free track'}; $('cmMusN').textContent = '🎵 ' + MUSIC.name + ' (free, public domain)'; say('Music added to your video.'); }).catch(function(){ say('That track did not load. Try another.', true); }); }

  /* ---------- ⚡ Post generator ---------- */
  var GP = [];
  function genHtml(){
    return '<input type="text" id="cmGw" maxlength="140" placeholder="Your words: e.g. Kings Don’t Quit hoodie drop, Sunday service, Mother’s Day">' +
      '<div class="cm-row"><button type="button" class="btn sm" id="cmGs">💡 Suggest ideas</button><select id="cmGn"><option value="3">3 posts</option><option value="6" selected>6 posts</option><option value="9">9 posts</option></select></div>' +
      '<div class="cf-chips" id="cmGi"></div>' +
      '<div class="cm-row"><select id="cmGsz"><option value="igp">Instagram / Facebook post (square)</option><option value="igs">Story / Reel (tall)</option><option value="pin">Pinterest (tall)</option></select><select id="cmGimg"><option value="shirt">👕 Shirt mockup + matching photos</option><option value="mix">My design + matching photos</option><option value="design">My design only</option><option value="photo">Matching free photos</option></select></div>' +
      '<div class="cm-row"><select id="cmGt"><option value="faith">Faith-filled &amp; bold</option><option value="hype">Hype &amp; streetwear</option><option value="warm">Warm &amp; family</option><option value="lux">Premium &amp; royal</option></select></div>' +
      '<button type="button" class="btn gold full" id="cmGo">⚡ Generate posts</button><div id="cmGo2" style="display:flex;flex-direction:column;gap:10px;margin-top:8px"></div>' +
      '<button type="button" class="btn sm full" id="cmGz" hidden style="margin-top:6px">⬇ Download all images (ZIP) + captions</button>';
  }
  function genSuggest(){
    var box = $('cmGi'); box.innerHTML = '<span class="cf-note">Thinking of ideas…</span>';
    var m = new Date().toLocaleString('en-US', {month: 'long'});
    aiAsk('It is ' + m + '. Suggest 8 short social media post ideas (max 6 words each) that sell faith-based apparel for ' + brand().n + ': mix holidays and seasons coming up, motivation, church and family moments, group orders and new drops. Return ONLY a JSON array of strings.').then(function(t){
      var m2 = t.match(/\[[\s\S]*\]/); var a = JSON.parse(m2 ? m2[0] : t);
      box.innerHTML = a.slice(0, 8).map(function(x){ return '<button type="button" data-gi="' + esc(x) + '">' + esc(x) + '</button>'; }).join('');
    }).catch(function(){ box.innerHTML = '<span class="cf-note">Ideas are busy. Try again in a minute.</span>'; });
  }
  function ovPhoto(terms){ var list = terms.filter(Boolean); return list.reduce(function(pr, q){ return pr.catch(function(){ return ovFirst(q); }); }, Promise.reject()); }
  function ovFirst(q){ return fetch('https://api.openverse.org/v1/images/?q=' + encodeURIComponent(q) + '&license=cc0,pdm&page_size=12').then(function(r){ return r.json(); }).then(function(j){ var r = (j.results || []).filter(function(x){ return (x.width || 0) >= 900; }); var x = r[Math.floor(Math.random() * Math.min(4, r.length))] || (j.results || [])[0]; if (!x) throw new Error('none'); return blobImg(x.url).catch(function(){ return blobImg(x.thumbnail); }); }); }
  function genPosts(){
    var w = ($('cmGw').value || '').trim(); if (!w) { say('Type your words or tap 💡 Suggest ideas first.', true); return; }
    var n = +$('cmGn').value, sz = SIZES.filter(function(x){ return x[0] === $('cmGsz').value; })[0], src = $('cmGimg').value, b = brand();
    var out = $('cmGo2'); out.innerHTML = '<p class="cf-note">Writing ' + n + ' posts…</p>'; $('cmGz').hidden = true; GP = [];
    var isShirt = src === 'shirt'; if (isShirt) src = 'mix';
    var designP = isShirt ? addMock().then(function(){ return LIB.filter(function(x){ return x.name === 'Shirt mockup'; }).pop() || null; }) : (src === 'photo') ? Promise.resolve(null) : (LIB.filter(function(x){ return x.name === 'Design'; })[0] ? Promise.resolve(LIB.filter(function(x){ return x.name === 'Design'; })[0]) : (canvas.getObjects().length ? addDesign().then(function(){ return LIB[PICK]; }) : Promise.resolve(null)));
    Promise.all([designP, logoImg(), fontOk(b.x), fontOk(b.b)]).then(function(r){
      var design = r[0], logo = r[1];
      return aiAsk('Write ' + n + ' different ' + TONES[$('cmGt').value] + ' social media posts about: ' + w + '. Return ONLY a JSON array of objects: [{"headline":"max 6 words for the picture","caption":"2-3 short lines ending with a call to shop ' + b.site + '","hashtags":"10 hashtags","photo":"2-3 word stock photo search that fits"}]').then(function(t){
        var m = t.match(/\[[\s\S]*\]/); var list = JSON.parse(m ? m[0] : t).slice(0, n);
        out.innerHTML = '';
        return list.reduce(function(pr, p, i){ return pr.then(function(){
          var usePhoto = src === 'photo' || (src === 'mix' && (i % 2 === 1 || !design));
          var bgP = usePhoto ? ovPhoto([p.photo, (p.photo || '').split(' ')[0], w.split(' ').slice(0, 2).join(' '), 'sunrise light']).catch(function(){ return null; }) : Promise.resolve(null);
          return bgP.then(function(ph){
            var art = usePhoto ? (ph ? (design && src === 'mix' && i % 4 === 3 ? design : null) : design) : design;
            var c = renderSocial(sz, art, ph ? {el: ph} : null, logo, {hd: p.headline || '', mode: ph ? (art ? 'photo' : 'hero') : (i % 3 === 2 ? 'grad' : 'solid')});
            var card = {c: c, p: p, name: (b.n + ' post ' + (i + 1)).replace(/[^A-Za-z0-9]+/g, '-')}; GP.push(card);
            var d = document.createElement('div'); d.style.cssText = 'border:1px solid #efe6d8;border-radius:12px;padding:8px;background:#faf7f2';
            d.innerHTML = '<img src="' + c.toDataURL('image/jpeg', .75) + '" style="width:100%;border-radius:8px;display:block">' +
              '<textarea rows="4" style="width:100%;box-sizing:border-box;margin-top:6px;border:1px solid #e3d9c8;border-radius:8px;padding:6px;font:12px/1.4 system-ui">' + esc((p.caption || '') + '\n\n' + (p.hashtags || '')) + '</textarea>' +
              '<div class="cm-row"><button type="button" class="btn sm cm-gold" data-gd="' + (GP.length - 1) + '">⬇ Image</button><button type="button" class="btn sm" data-gc="' + (GP.length - 1) + '">📋 Copy caption</button></div>';
            out.appendChild(d);
          });
        }); }, Promise.resolve()).then(function(){ $('cmGz').hidden = !GP.length; say(GP.length + ' posts ready. Download each image and copy its caption, or get them all in one ZIP.'); });
      });
    }).catch(function(){ out.innerHTML = '<p class="cf-note">The post writer is busy. Try again in a minute.</p>'; });
  }
  function genZip(){ jszip().then(function(JSZip){ var z = new JSZip(), txt = []; return Promise.all(GP.map(function(g, i){ txt.push('POST ' + (i + 1) + ' — ' + (g.p.headline || '') + '\n' + (g.p.caption || '') + '\n' + (g.p.hashtags || '') + '\n'); return new Promise(function(ok){ g.c.toBlob(function(b){ z.file(g.name + '.png', b); ok(); }, 'image/png'); }); })).then(function(){ z.file('captions.txt', txt.join('\n')); return z.generateAsync({type: 'blob'}); }); }).then(function(b){ dl(b, brand().n.replace(/[^A-Za-z0-9]+/g, '-') + '-posts.zip'); }).catch(function(){ say('ZIP did not work. Download each post.', true); }); }

  /* ---------- 💾 projects (saved in this browser) ---------- */
  var PDB = null;
  function pdb(){ if (PDB) return PDB; PDB = new Promise(function(ok, no){ try { var r = indexedDB.open('ttStudioProjects', 1); r.onupgradeneeded = function(){ r.result.createObjectStore('p', {keyPath: 'id'}); }; r.onsuccess = function(){ ok(r.result); }; r.onerror = function(){ no(r.error); }; } catch(e){ no(e); } }); return PDB; }
  function projPut(rec){ return pdb().then(function(d){ return new Promise(function(ok, no){ var t = d.transaction('p', 'readwrite'); t.objectStore('p').put(rec); t.oncomplete = function(){ ok(rec); }; t.onerror = function(){ no(t.error); }; }); }); }
  function projAll(kind){ return pdb().then(function(d){ return new Promise(function(ok){ var out = [], c = d.transaction('p').objectStore('p').openCursor(); c.onsuccess = function(){ var x = c.result; if (x) { if (!kind || x.value.kind === kind) out.push(x.value); x.continue(); } else ok(out.sort(function(a, b){ return b.t - a.t; })); }; c.onerror = function(){ ok(out); }; }); }).catch(function(){ return []; }); }
  function projDel(id){ return pdb().then(function(d){ return new Promise(function(ok){ var t = d.transaction('p', 'readwrite'); t.objectStore('p').delete(id); t.oncomplete = ok; t.onerror = ok; }); }); }
  function toBlob(u){ return u ? fetch(u).then(function(r){ return r.blob(); }).catch(function(){ return null; }) : Promise.resolve(null); }
  window.TTPROJ = {put: projPut, all: projAll, del: projDel, toBlob: toBlob};
  function vidSave(){
    if (!SC.length) { say('Add at least one scene first.', true); return; }
    var name = (prompt('Name this video project:', ($('cmHd') && $('cmHd').value) || 'My video') || '').trim(); if (!name) return;
    say('Saving project…');
    Promise.all(SC.map(function(sc){ return toBlob(sc.it.url).then(function(b){ return {kind: sc.it.kind, name: sc.it.name, t: sc.t, a: sc.a, d: sc.d, blob: b}; }); }).concat([toBlob(MUSIC && MUSIC.url), VOICE && VOICE.blob ? Promise.resolve(VOICE.blob) : toBlob(VOICE && VOICE.url)]))
      .then(function(r){ var vo = r.pop(), mu = r.pop(); return projPut({id: 'v' + Date.now(), kind: 'video', name: name, t: Date.now(), brand: KB, ratio: $('cmRatio').value, zoom: $('cmZoom').checked, cap: $('cmCap').checked, end: $('cmEnd').checked, hd: $('cmHd') ? $('cmHd').value : '', scenes: r, music: mu ? {blob: mu, name: MUSIC.name} : null, voice: vo ? {blob: vo, name: VOICE.name, caps: VOICE.caps || []} : null}); })
      .then(function(){ say('Video project “' + name + '” saved. Open it any time from 📂 Open.'); vidList(); }).catch(function(){ say('Could not save. The browser storage may be full.', true); });
  }
  function vidList(){ var sel = $('cmPj'); if (!sel) return; projAll('video').then(function(l){ sel.innerHTML = '<option value="">📂 Open a saved video…</option>' + l.map(function(x){ return '<option value="' + x.id + '">' + esc(x.name) + ' · ' + new Date(x.t).toLocaleDateString() + '</option>'; }).join(''); }); }
  function vidOpen(id){
    projAll('video').then(function(l){ var pj = l.filter(function(x){ return x.id === id; })[0]; if (!pj) return;
      KB = BR[pj.brand] ? pj.brand : KB; $('cmRatio').value = pj.ratio; $('cmZoom').checked = pj.zoom; $('cmCap').checked = pj.cap; $('cmEnd').checked = pj.end; if ($('cmHd')) $('cmHd').value = pj.hd || '';
      SC.length = 0;
      return Promise.all(pj.scenes.map(function(sc){ if (!sc.blob) return null; var u = URL.createObjectURL(sc.blob);
        if (sc.kind === 'video') return new Promise(function(ok){ var v = document.createElement('video'); v.src = u; v.muted = true; v.playsInline = true; v.preload = 'auto'; v.onloadeddata = function(){ ok({it: addLib({kind: 'video', el: v, url: u, name: sc.name}), sc: sc}); }; v.onerror = function(){ ok(null); }; });
        return loadImg(u).then(function(im){ return {it: addLib({kind: 'img', el: im, url: u, name: sc.name}), sc: sc}; }).catch(function(){ return null; }); }))
      .then(function(items){ items.forEach(function(x){ if (x) SC.push({it: x.it, t: x.sc.t, a: x.sc.a, d: x.sc.d}); });
        MUSIC = pj.music ? {url: URL.createObjectURL(pj.music.blob), name: pj.music.name} : null; VOICE = pj.voice ? {url: URL.createObjectURL(pj.voice.blob), name: pj.voice.name, caps: pj.voice.caps, blob: pj.voice.blob} : null;
        $('cmMusN').textContent = MUSIC ? '🎵 ' + MUSIC.name : 'No music yet.'; $('cmVN').textContent = VOICE ? '🎙 Voice ready' + (VOICE.caps && VOICE.caps.length ? ' with ' + VOICE.caps.length + ' caption lines.' : '.') : 'No voiceover yet.';
        drawScenes(); say('Opened “' + pj.name + '”.'); }); });
  }

  /* ---------- 🧩 Templates (Canva-style, auto-branded) ---------- */
  var TPLS = [
    ['drop','🔥 New drop', {hd:'NEW DROP', sub:'Kings Don’t Quit Hoodie', det:'Available now'}],
    ['sale','🏷 Sale', {hd:'GRAND OPENING SALE', sub:'Everything in the store', det:'10% OFF'}],
    ['quote','✝️ Verse / quote', {hd:'I can do all things through Christ who strengthens me.', sub:'Philippians 4:13', det:''}],
    ['event','⛪ Church event', {hd:'SUNDAY SERVICE', sub:'Come as you are', det:'Sunday · 10 AM · Davenport, FL'}],
    ['group','👥 Group orders', {hd:'TEAM & CHURCH ORDERS', sub:'12+ shirts get group pricing', det:'Pressed by hand · Fast turnaround · Free design help'}],
    ['holiday','🎁 Holiday', {hd:'GIVE THE GIFT OF FAITH', sub:'Holiday gift guide', det:'Order by Dec 12 for Christmas'}],
    ['countdown','⏳ Countdown', {hd:'DAYS LEFT', sub:'Grand opening sale ends soon', det:'3'}],
    ['review','⭐ Customer review', {hd:'Paste a REAL customer review here', sub:'Customer first name', det:'★★★★★'}]
  ];
  var TS = {id:'drop', out:[]};
  function tplHtml(){
    return '<div class="cm-out" id="cmTl" style="grid-template-columns:repeat(4,minmax(0,1fr))"></div>' +
      '<label class="f">Headline</label><input type="text" id="cmTh" maxlength="90"><label class="f">Second line</label><input type="text" id="cmTs" maxlength="80"><label class="f">Details</label><input type="text" id="cmTd" maxlength="90">' +
      '<div class="cm-row"><select id="cmTa"><option value="none">No picture</option><option value="design">My design</option><option value="shirt">👕 Shirt mockup</option><option value="pick">Picked media item</option></select></div>' +
      '<div class="cm-row"><button type="button" class="btn gold" id="cmTgo">🧩 Make post + story</button></div><div class="cm-out" id="cmTo" style="grid-template-columns:repeat(2,minmax(0,1fr))"></div>' +
      '<p class="cf-note">Every template uses your brand kit colors, fonts, logo and website. Reviews: only post real customer words.</p>';
  }
  function tplFill(id){ var t = TPLS.filter(function(x){ return x[0] === id; })[0]; TS.id = id; $('cmTh').value = t[2].hd; $('cmTs').value = t[2].sub; $('cmTd').value = t[2].det; P.querySelectorAll('#cmTl button').forEach(function(b){ b.style.outline = b.dataset.tp === id ? '3px solid #C9A24E' : ''; }); }
  function star(g, cx, cy, r, n){ g.beginPath(); for (var i = 0; i < 10; i++) { var a = Math.PI / 5 * i - Math.PI / 2, rr = i % 2 ? r * .45 : r; g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.closePath(); g.fill(); }
  function lines(g, t, font, maxW, size, maxLines){ var fs = size; while (fs > 14) { g.font = font.replace('{s}', fs); var w = t.split(/\s+/), L = [], cur = ''; w.forEach(function(x){ var tt = cur ? cur + ' ' + x : x; if (g.measureText(tt).width > maxW && cur) { L.push(cur); cur = x; } else cur = tt; }); if (cur) L.push(cur); if (L.length <= maxLines && L.every(function(l){ return g.measureText(l).width <= maxW; })) return {L: L, fs: fs}; fs -= 3; } return {L: [t], fs: fs}; }
  function renderTpl(id, W, H, f, art, logo){
    var b = brand(), c = document.createElement('canvas'); c.width = W; c.height = H; var g = c.getContext('2d'), m = Math.min(W, H), pad = m * .07, gold = b.c[1], dark = b.c[0], cream = '#F3ECDF';
    var gr = g.createRadialGradient(W / 2, H * .42, 10, W / 2, H * .5, Math.max(W, H) * .8); gr.addColorStop(0, b.c[3] && b.c[3] !== '#FFFFFF' ? b.c[3] : '#2a2218'); gr.addColorStop(1, dark); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.strokeStyle = gold; g.lineWidth = m * .008; g.strokeRect(pad * .45, pad * .45, W - pad * .9, H - pad * .9);
    var HF = '900 {s}px "' + b.x + '",Impact,sans-serif', SF = '700 {s}px "' + b.b + '",system-ui,sans-serif', QF = 'italic 700 {s}px "' + b.h + '",Georgia,serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    if (logo) { var lh = m * .07, lw = lh * logo.naturalWidth / logo.naturalHeight; g.drawImage(logo, (W - lw) / 2, pad * .9, lw, lh); }
    var top = pad * 1.2 + (logo ? m * .08 : 0), bottom = H - pad * 1.9;
    function cta(txt){ var cw = Math.min(W * .62, 640), ch = m * .085, cy = H - pad * 1.25 - ch; g.fillStyle = gold; pill(g, (W - cw) / 2, cy, cw, ch, ch / 2); g.fill(); g.fillStyle = '#1C1815'; fitText(g, txt, '800 {s}px "' + b.b + '",system-ui', cw * .85, Math.round(ch * .42)); g.fillText(txt, W / 2, cy + ch / 2); g.font = '600 ' + Math.round(m * .026) + 'px "' + b.b + '",system-ui'; g.fillStyle = '#cfc3ae'; g.fillText(b.site, W / 2, H - pad * .85); return cy; }
    function artBox(y0, y1){ if (art) contain(g, art.el, pad * 1.2, y0, W - pad * 2.4, y1 - y0); }
    var hd = (f.hd || '').trim(), sub = (f.sub || '').trim(), det = (f.det || '').trim(), r, y, cy;
    if (id === 'drop') {
      g.save(); g.fillStyle = gold; var rw = W * .5, rh = m * .09; g.translate(W / 2, top + rh / 2); g.fillRect(-rw / 2, -rh / 2, rw, rh); g.fillStyle = '#1C1815'; fitText(g, hd.toUpperCase(), HF, rw * .86, Math.round(rh * .7)); g.fillText(hd.toUpperCase(), 0, 4); g.restore();
      cy = cta(det || 'Shop now'); var y0 = top + m * .13, y1 = cy - m * .16; if (art) artBox(y0, y1); else { r = lines(g, sub.toUpperCase(), HF, W - pad * 2.4, Math.round(m * .14), 3); g.font = HF.replace('{s}', r.fs); g.fillStyle = cream; r.L.forEach(function(l, i){ g.fillText(l, W / 2, (y0 + y1) / 2 - (r.L.length - 1) * r.fs * .55 + i * r.fs * 1.1); }); }
      if (art) { g.font = '800 ' + Math.round(m * .05) + 'px "' + b.b + '",system-ui'; g.fillStyle = cream; fitText(g, sub, '800 {s}px "' + b.b + '",system-ui', W - pad * 2.4, Math.round(m * .05)); g.fillText(sub, W / 2, cy - m * .07); }
    } else if (id === 'sale' || id === 'countdown') {
      var big = id === 'sale' ? (det || '10% OFF') : (det || '3'), rad = m * (H > W * 1.2 ? .2 : .15), bx = W / 2, by = top + rad + m * .01;
      g.fillStyle = gold; g.beginPath(); for (var k = 0; k < 48; k++) { var a = Math.PI * 2 * k / 48, rr2 = k % 2 ? rad * .9 : rad; g.lineTo(bx + Math.cos(a) * rr2, by + Math.sin(a) * rr2); } g.closePath(); g.fill();
      g.fillStyle = '#1C1815'; fitText(g, big.toUpperCase(), HF, rad * 1.45, Math.round(rad * (id === 'countdown' ? 1 : .55))); g.fillText(big.toUpperCase(), bx, by + 4);
      cy = cta(id === 'sale' ? 'Shop the sale' : 'Shop now');
      y = by + rad + m * .075; r = lines(g, hd.toUpperCase(), HF, W - pad * 2.4, Math.round(m * (H > W * 1.2 ? .1 : .085)), 2); g.font = HF.replace('{s}', r.fs); g.fillStyle = cream; r.L.forEach(function(l, i){ g.fillText(l, W / 2, y + i * r.fs * 1.08); });
      y += r.L.length * r.fs * 1.08 + m * .01; g.font = SF.replace('{s}', Math.round(m * .042)); g.fillStyle = gold; g.fillText(sub, W / 2, y);
      if (art && H > W * 1.2) artBox(y + m * .05, cy - m * .05);
    } else if (id === 'quote' || id === 'review') {
      if (id === 'review') { g.fillStyle = gold; for (var s2 = 0; s2 < 5; s2++) star(g, W / 2 + (s2 - 2) * m * .085, top + m * .05, m * .035); }
      else { g.font = '900 ' + Math.round(m * .28) + 'px Georgia,serif'; g.fillStyle = gold; g.globalAlpha = .9; g.fillText('“', W / 2, top + m * .1); g.globalAlpha = 1; }
      cy = cta(id === 'review' ? 'See why they love it' : 'Wear the Word');
      var qy0 = top + m * .16, qy1 = cy - m * .14; r = lines(g, hd, QF, W - pad * 2.6, Math.round(m * .085), 6); g.font = QF.replace('{s}', r.fs); g.fillStyle = cream; var mid = (qy0 + qy1) / 2 - m * .02;
      r.L.forEach(function(l, i){ g.fillText(l, W / 2, mid - (r.L.length - 1) * r.fs * .62 + i * r.fs * 1.24); });
      g.font = SF.replace('{s}', Math.round(m * .042)); g.fillStyle = gold; g.fillText((id === 'review' ? '— ' : '') + sub.toUpperCase(), W / 2, mid + r.L.length * r.fs * .62 + m * .05);
    } else if (id === 'event') {
      g.font = SF.replace('{s}', Math.round(m * .036)); g.fillStyle = gold; g.fillText(sub.toUpperCase(), W / 2, top + m * .03);
      r = lines(g, hd.toUpperCase(), HF, W - pad * 2.4, Math.round(m * .16), 2); g.font = HF.replace('{s}', r.fs); g.fillStyle = cream; r.L.forEach(function(l, i){ g.fillText(l, W / 2, top + m * .14 + i * r.fs * 1.05); });
      y = top + m * .14 + r.L.length * r.fs * 1.05; cy = cta('Save the date');
      var fh = m * .1, fw = W - pad * 3; g.strokeStyle = gold; g.lineWidth = m * .006; g.strokeRect((W - fw) / 2, cy - fh - m * .06, fw, fh); g.fillStyle = cream; fitText(g, det, SF, fw * .9, Math.round(fh * .38)); g.fillText(det, W / 2, cy - fh / 2 - m * .06);
      if (art) artBox(y, cy - fh - m * .09);
    } else if (id === 'group') {
      r = lines(g, hd.toUpperCase(), HF, W - pad * 2.4, Math.round(m * .12), 2); g.font = HF.replace('{s}', r.fs); g.fillStyle = cream; r.L.forEach(function(l, i){ g.fillText(l, W / 2, top + m * .06 + i * r.fs * 1.05); });
      y = top + m * .06 + r.L.length * r.fs * 1.05 + m * .02; g.font = SF.replace('{s}', Math.round(m * .042)); g.fillStyle = gold; g.fillText(sub, W / 2, y);
      cy = cta('Start a group order'); var pts = det.split(/\s*[·|,]\s*/).filter(Boolean).slice(0, 3), py = y + m * .1;
      if (art && H > W * 1.2) { artBox(py, cy - m * .3); py = cy - m * .26; }
      g.textAlign = 'left'; pts.forEach(function(pt, i){ var yy = py + i * m * .075; g.fillStyle = gold; g.beginPath(); g.arc(W * .2, yy, m * .018, 0, 7); g.fill(); g.fillStyle = cream; fitText(g, pt, SF, W * .62, Math.round(m * .042)); g.fillText(pt, W * .25, yy); }); g.textAlign = 'center';
    } else if (id === 'holiday') {
      g.fillStyle = gold; for (var q = 0; q < 26; q++) { var sx = ((q * 7919) % 997) / 997 * W, sy = ((q * 104729) % 991) / 991 * H * .55 + pad; g.globalAlpha = .35 + (q % 4) * .15; star(g, sx, sy, m * (.008 + (q % 3) * .006)); } g.globalAlpha = 1;
      r = lines(g, hd.toUpperCase(), HF, W - pad * 2.4, Math.round(m * .12), 3); g.font = HF.replace('{s}', r.fs); g.fillStyle = cream; r.L.forEach(function(l, i){ g.fillText(l, W / 2, top + m * .08 + i * r.fs * 1.05); });
      y = top + m * .08 + r.L.length * r.fs * 1.05 + m * .01; g.font = SF.replace('{s}', Math.round(m * .042)); g.fillStyle = gold; g.fillText(sub, W / 2, y);
      cy = cta(det || 'Shop gifts'); if (art) artBox(y + m * .05, cy - m * .05);
    }
    return c;
  }
  function tplThumbs(){ var box = $('cmTl'); if (!box) return; logoImg().then(function(logo){ box.innerHTML = ''; TPLS.forEach(function(t){ var c = renderTpl(t[0], 540, 540, t[2], null, logo); var b2 = document.createElement('button'); b2.type = 'button'; b2.dataset.tp = t[0]; b2.innerHTML = '<img src="' + c.toDataURL('image/jpeg', .7) + '"><small>' + t[1] + '</small>'; box.appendChild(b2); }); tplFill(TS.id); }); }
  function tplArt(){ var v = $('cmTa').value; if (v === 'none') return Promise.resolve(null); if (v === 'design') return (LIB.filter(function(x){ return x.name === 'Design'; })[0] ? Promise.resolve(LIB.filter(function(x){ return x.name === 'Design'; })[0]) : addDesign().then(function(){ return LIB[PICK]; })); if (v === 'shirt') return addMock().then(function(){ return LIB.filter(function(x){ return x.name === 'Shirt mockup'; }).pop() || null; }); return Promise.resolve(LIB[PICK] && LIB[PICK].kind === 'img' ? LIB[PICK] : null); }
  function tplMake(){ var b = brand(); Promise.all([tplArt(), logoImg(), fontOk(b.x), fontOk(b.b), fontOk(b.h)]).then(function(r){ var f = {hd: $('cmTh').value, sub: $('cmTs').value, det: $('cmTd').value}; TS.out = [[1080, 1080, 'post'], [1080, 1920, 'story']].map(function(s2){ return {c: renderTpl(TS.id, s2[0], s2[1], f, r[0], r[1]), n: s2[2]}; }); $('cmTo').innerHTML = TS.out.map(function(o, i){ return '<button type="button" data-to="' + i + '"><img src="' + o.c.toDataURL('image/jpeg', .75) + '"><small>' + (o.n === 'post' ? 'Post 1080×1080' : 'Story 1080×1920') + ' ⬇</small></button>'; }).join(''); say('Template ready. Tap a picture to download it.'); }); }

  /* ---------- 5. AI writer (free text AI) ---------- */
  function aiHtml(){
    return '<label class="f">What are we selling?</label><input type="text" id="cmAiQ" maxlength="120" placeholder="e.g. Kings Don’t Quit hoodie, Mother’s Day tee, church group order">' +
      '<div class="cm-row"><select id="cmAiT"><option value="faith">Faith-filled &amp; bold</option><option value="hype">Hype &amp; streetwear</option><option value="warm">Warm &amp; family</option><option value="lux">Premium &amp; royal</option></select></div>' +
      '<div class="cm-row"><button type="button" class="btn gold" id="cmAiS">🎬 Write my video ad</button><button type="button" class="btn" id="cmAiC">✍️ Post caption + hashtags</button></div>' +
      '<textarea id="cmAiO" rows="7" style="width:100%;box-sizing:border-box;border:1px solid #e3d9c8;border-radius:10px;padding:8px;font:13px/1.4 system-ui" placeholder="Your words show here."></textarea>' +
      '<button type="button" class="btn sm full" id="cmAiCp">📋 Copy</button>' +
      '<p class="cf-note">“Write my video ad” also fills your video scenes and the headline for Every size.</p>';
  }
  function fixSite(t){ var site = brand().site; return String(t || '').replace(/\b(?:https?:\/\/)?(?:www\.)?[a-z0-9-]+\.(?:com|net|org|shop|store|co|online)\b/gi, site); }
  function aiAsk(prompt, tries){
    tries = tries == null ? 2 : tries;
    return aiAsk1(prompt).then(function(t){ if (!t || t.length < 8) throw new Error('empty'); return t; }).catch(function(e){ if (tries > 0) return new Promise(function(ok){ setTimeout(ok, 1200); }).then(function(){ return aiAsk(prompt, tries - 1); }); throw e; });
  }
  function aiAsk1(prompt){
    return fetch('https://text.pollinations.ai/openai', {method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({model:'openai', messages:[{role:'system', content:'You write short, punchy, honest social media copy for ' + brand().n + ' (' + brand().site + '), a faith-based apparel brand pressed by hand in Davenport, Florida. Tagline: ' + brand().tag + '. Never invent prices, discounts or claims. Plain words, no emojis unless asked.'}, {role:'user', content: prompt}]})})
      .then(function(r){ return r.json(); }).then(function(j){ return fixSite(((j.choices || [])[0] || {}).message.content || ''); });
  }
  var TONES = {faith:'faith-filled, bold and encouraging', hype:'hype streetwear energy', warm:'warm, family and community', lux:'premium, royal and confident'};
  function aiScript(){
    var q = ($('cmAiQ').value || '').trim(); if (!q) { say('Type what we are selling first.', true); return; }
    $('cmAiO').value = 'Writing…';
    aiAsk('Write a ' + TONES[$('cmAiT').value] + ' vertical video ad for: ' + q + '. Return ONLY JSON: {"headline":"max 6 words","scenes":["4 on-screen lines, max 7 words each"],"voiceover":"25-35 words to read out loud","caption":"1-2 sentence post caption","hashtags":"8 hashtags"}').then(function(t){
      var m = t.match(/\{[\s\S]*\}/); var j = JSON.parse(m ? m[0] : t);
      $('cmAiO').value = 'HEADLINE: ' + j.headline + '\n\nSCENES:\n' + (j.scenes || []).map(function(x, i){ return (i + 1) + '. ' + x; }).join('\n') + '\n\nVOICEOVER (read this when you tap 🎙 Record my voice):\n' + j.voiceover + '\n\nCAPTION:\n' + j.caption + '\n\n' + j.hashtags;
      if ($('cmHd') && j.headline) $('cmHd').value = j.headline;
      (j.scenes || []).forEach(function(x, i){ if (SC[i]) SC[i].t = x; });
      if (SC.length) drawScenes();
      say(SC.length ? 'Ad written. Your scenes and headline are filled in.' : 'Ad written. Add scenes in Video maker and the lines fill in automatically next time.');
    }).catch(function(){ $('cmAiO').value = ''; say('The AI writer is busy. Try again in a minute.', true); });
  }
  function aiCaption(){
    var q = ($('cmAiQ').value || '').trim(); if (!q) { say('Type what we are selling first.', true); return; }
    $('cmAiO').value = 'Writing…';
    aiAsk('Write 3 different ' + TONES[$('cmAiT').value] + ' Instagram/Facebook captions for: ' + q + '. Each 1-3 short lines ending with a call to action to shop at ' + brand().site + '. Then one line of 12 relevant hashtags. Plain text, number the captions.').then(function(t){ $('cmAiO').value = t.trim(); say('Captions ready. Tap Copy.'); }).catch(function(){ $('cmAiO').value = ''; say('The AI writer is busy. Try again in a minute.', true); });
  }
  function micToggle(){
    var b = $('cmVRec');
    if (MIC) { MIC.rec.stop(); return; }
    if (!navigator.mediaDevices || !window.MediaRecorder) { say('This browser cannot record your voice.', true); return; }
    navigator.mediaDevices.getUserMedia({audio: true}).then(function(st){
      var parts = [], rec = new MediaRecorder(st); MIC = {rec: rec};
      var SRx = window.SpeechRecognition || window.webkitSpeechRecognition, caps = [], T0 = performance.now(), lastEnd = 0, recog = null;
      if (SRx) { try { recog = new SRx(); recog.continuous = true; recog.interimResults = false; recog.lang = 'en-US';
        recog.onresult = function(ev){ for (var r = ev.resultIndex; r < ev.results.length; r++) if (ev.results[r].isFinal) { var tx = ev.results[r][0].transcript.trim(), tE = (performance.now() - T0) / 1000; if (tx) caps.push({t0: Math.max(0, Math.min(lastEnd, tE - .4)), t1: tE, text: tx}); lastEnd = tE; } };
        recog.onend = function(){ if (MIC) { try { recog.start(); } catch(x){} } }; recog.start(); } catch(x){ recog = null; } }
      MIC.recog = recog;
      rec.ondataavailable = function(e){ if (e.data.size) parts.push(e.data); };
      rec.onstop = function(){ st.getTracks().forEach(function(t){ t.stop(); }); var rg = MIC && MIC.recog; var bl = new Blob(parts, {type: rec.mimeType || 'audio/webm'}); VOICE = {url: URL.createObjectURL(bl), name: 'My voice', caps: caps, blob: bl}; MIC = null; if (rg) { try { rg.stop(); } catch(x){} } setTimeout(function(){ if (VOICE && VOICE.caps && VOICE.caps.length) { $('cmVN').textContent += ' Auto captions: ' + VOICE.caps.length + ' lines found.'; drawFrame(1); } }, 1500); b.textContent = '🎙 Record again'; var a = new Audio(VOICE.url); a.onloadedmetadata = function(){ $('cmVN').textContent = '🎙 Your voice is ready (' + (isFinite(a.duration) ? Math.round(a.duration) + 's' : 'saved') + '). Tip: make the video at least as long as your voiceover.'; }; $('cmVN').textContent = '🎙 Your voice is ready.'; };
      rec.start(); b.textContent = '■ Stop recording'; $('cmVN').textContent = 'Recording… read your script, then tap Stop.';
    }).catch(function(){ say('Microphone not allowed. Allow the mic for this page and try again.', true); });
  }

  /* ---------- build pane ---------- */
  function build(){
    if (P.dataset.ready) return; P.dataset.ready = '1';
    P.innerHTML = '<h3>Social &amp; Video <span class="cf-note">Canva + CapCut + Storyblocks, built in</span></h3>' +
      '<details><summary>🎨 Brand kit</summary><div>' + kitHtml() + '</div></details>' +
      '<details open><summary>⚡ Post generator (words → finished posts)</summary><div>' + genHtml() + '</div></details>' +
      '<details><summary>🧩 Templates (sale, drop, verse, event, holiday…)</summary><div>' + tplHtml() + '</div></details>' +
      '<details><summary>📐 Every social size</summary><div>' + sizesHtml() + '</div></details>' +
      '<details><summary>🎬 Video maker (Reels, TikTok, Stories)</summary><div>' + videoHtml() + '</div></details>' +
      '<details><summary>📷 Free stock photos &amp; video</summary><div>' + stockHtml() + '</div></details>' +
      '<details><summary>🤖 AI writer (ad scripts, captions, hashtags)</summary><div>' + aiHtml() + '</div></details>';
    kitInfo(); drawLib(); drawScenes(); vidList(); P.querySelectorAll('details').forEach(function(d){ d.addEventListener('toggle', function(){ if (d.open && d.querySelector('#cmTl') && !$('cmTl').children.length) tplThumbs(); }); });
    P.addEventListener('click', function(e){
      var t = e.target, b;
      if ((b = t.closest('#cmBr .cm-brand'))) { KB = b.dataset.b; store('cmBrand', KB); P.querySelectorAll('#cmBr .cm-brand').forEach(function(x){ x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); kitInfo(); if ($('cmTl') && $('cmTl').children.length) tplThumbs(); say(brand().n + ' brand kit on.'); return; }
      if (t.id === 'cmApT') { var br = brand(), n = 0; var tg = canvas.getActiveObject() ? [canvas.getActiveObject()] : canvas.getObjects(); fontOk(br.h).then(function(){ tg.forEach(function(o){ (o._objects || [o]).forEach(function(x){ if (isTxt(x)) { x.set({fill: n % 2 ? br.c[2] : br.c[1], fontFamily: n === 0 ? br.h : br.b}); x.initDimensions && x.initDimensions(); n++; } }); }); commit(); say(n ? 'Brand colors and fonts applied.' : 'No text to brand yet.', !n); }); return; }
      if (t.id === 'cmLogo') { var lg = brand().logo; if (!lg) { say('No logo saved for this brand yet. Upload it in Art & uploads.', true); return; } fetch(lg).then(function(r){ return r.blob(); }).then(function(bl){ A.addFiles([new File([bl], lg.split('/').pop(), {type: bl.type || 'image/png'})]); say('Logo added.'); }); return; }
      if (t.id === 'cmTag') { addBrandText(brand().tag, true); return; }
      if (t.id === 'cmSite') { addBrandText(brand().site, false); return; }
      if ((b = t.closest('[data-a]')) && b.tagName === 'BUTTON') { (b.dataset.a === 'design' ? addDesign() : addMock()).then(function(){ if (LIB.length) say('Added to your media.'); }); return; }
      if ((b = t.closest('.cm-lib div[data-i]'))) { PICK = +b.dataset.i; drawLib(); drawScenesAddable(); return; }
      if (t.id === 'cmMake') { makeSizes(); return; }
      if ((b = t.closest('#cmOut button[data-o]'))) { var o = OUT[+b.dataset.o]; o.c.toBlob(function(bl){ dl(bl, fname(o.s)); }, 'image/png'); return; }
      if (t.id === 'cmZip') { zipAll(); return; }
      if (t.id === 'cmAddSc') { if (PICK < 0) return; var it = LIB[PICK]; SC.push({it: it, t: SC.length ? '' : (($('cmHd') && $('cmHd').value) || ''), a: SC.length ? 'slide' : 'pop', d: it.kind === 'video' ? 5 : 3}); drawScenes(); return; }
      if ((b = t.closest('.cm-x'))) { SC.splice(+b.dataset.x, 1); drawScenes(); return; }
      if (t.id === 'cmPlay') { preview(); return; }
      if (t.id === 'cmRec') { record(); return; }
      if (t.id === 'cmPxS') { PX = ($('cmPxK').value || '').trim(); store('cmPexels', PX); $('cmPk').hidden = !!PX; say(PX ? 'Pexels key saved in this browser.' : 'Paste a key first.', !PX); if (PX) stockSearch(); return; }
      if ((b = t.closest('#cmSg button[data-r]'))) { stockAdd(+b.dataset.r); return; }
      if (t.id === 'cmPs') { vidSave(); return; }
      if (t.id === 'cmPd') { var pid = $('cmPj').value; if (pid && confirm('Delete this saved video project?')) projDel(pid).then(vidList); return; }
      if ((b = t.closest('#cmTl button[data-tp]'))) { tplFill(b.dataset.tp); return; }
      if (t.id === 'cmTgo') { tplMake(); return; }
      if ((b = t.closest('#cmTo button[data-to]'))) { var to = TS.out[+b.dataset.to]; to.c.toBlob(function(bl){ dl(bl, (brand().n + ' ' + TS.id + ' ' + to.n).replace(/[^A-Za-z0-9]+/g, '-') + '.png'); }, 'image/png'); return; }
      if (t.id === 'cmGs') { genSuggest(); return; }
      if ((b = t.closest('[data-gi]'))) { $('cmGw').value = b.dataset.gi; return; }
      if (t.id === 'cmGo') { genPosts(); return; }
      if ((b = t.closest('[data-gd]'))) { var gp = GP[+b.dataset.gd]; gp.c.toBlob(function(bl){ dl(bl, gp.name + '.png'); }, 'image/png'); return; }
      if ((b = t.closest('[data-gc]'))) { var ta2 = b.closest('div').parentNode.querySelector('textarea'); try { navigator.clipboard.writeText(ta2.value); } catch(x){ ta2.select(); document.execCommand('copy'); } say('Caption copied. Paste it with the picture.'); return; }
      if (t.id === 'cmGz') { genZip(); return; }
      if (t.id === 'cmAiS') { aiScript(); return; }
      if (t.id === 'cmAiC') { aiCaption(); return; }
      if (t.id === 'cmAiCp') { var ta = $('cmAiO'); ta.select(); try { navigator.clipboard.writeText(ta.value); } catch(x){ document.execCommand('copy'); } say('Copied.'); return; }
      if (t.id === 'cmVRec') { micToggle(); return; }
      if (t.id === 'cmMs') { musicSearch(); return; }
      if ((b = t.closest('[data-mp]'))) { musicPlay(+b.dataset.mp); return; }
      if ((b = t.closest('[data-mu]'))) { musicUse(+b.dataset.mu); return; }
    });
    P.addEventListener('change', function(e){
      var t = e.target;
      if (t.dataset.a === 'up') { addUploads(t.files); t.value = ''; return; }
      if (t.id === 'cmPj') { if (t.value) vidOpen(t.value); return; }
      if (t.id === 'cmVUp') { var vf = t.files && t.files[0]; if (vf) { VOICE = {url: URL.createObjectURL(vf), name: vf.name}; $('cmVN').textContent = '🎙 ' + vf.name; } return; }
      if (t.id === 'cmMus') { var f = t.files && t.files[0]; if (f) { MUSIC = {url: URL.createObjectURL(f), name: f.name}; $('cmMusN').textContent = '🎵 ' + f.name; } return; }
      var sc = t.closest('.cm-sc'); if (sc) { var s = SC[+sc.dataset.i]; if (t.dataset.k === 'a') s.a = t.value; if (t.dataset.k === 'd') s.d = +t.value; drawScenes(); return; }
      if (t.id === 'cmRatio' || t.id === 'cmZoom' || t.id === 'cmCap' || t.id === 'cmEnd') drawFrame(0);
      if (t.id === 'cmSs') { if (t.value !== 'ov' && !PX) $('cmPk').hidden = false; stockSearch(); }
    });
    P.addEventListener('input', function(e){ var t = e.target, sc = t.closest('.cm-sc'); if (sc && t.dataset.k === 't') { SC[+sc.dataset.i].t = t.value; drawFrame(Math.min(1, SC[+sc.dataset.i].d - .1) + SC.slice(0, +sc.dataset.i).reduce(function(a, s){ return a + s.d; }, 0)); } });
    var qT = null; $('cmSq').addEventListener('input', function(){ clearTimeout(qT); qT = setTimeout(stockSearch, 500); });
    $('cmMq').addEventListener('keydown', function(e){ if (e.key === 'Enter') { e.preventDefault(); musicSearch(); } });
  }
  tabs.addEventListener('click', function(e){ var b = e.target.closest('button[data-p]'); if (b && b.dataset.p === 'cfm') build(); });
  window.TTMEDIA = {brand: function(){ return KB; }, lib: LIB, scenes: SC};
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
