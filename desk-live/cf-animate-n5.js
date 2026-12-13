/* 🎭 Cartoon & Animate (Oct 2026) — cartoon character maker + 2D animator inside the Crown Studio.
   1. Cartoon maker: describe a character, pick a style (3D movie, flat 2D, anime, chibi, mascot, comic, clay, storybook,
      1930s rubber-hose) -> 3 free AI characters, background removed automatically -> animate them or put them on a shirt.
   2. Animator: stage (Reel / square / wide) with background, characters, speech bubbles and titles.
      Moves: idle, bounce, float, jump, walk across, wave, wiggle, pop in, slide in, spin, heartbeat, shake, TALK
      (talk follows your recorded voice). Drag characters on the stage to place them.
   3. Sound: record your voice or add a voiceover + music. Exports MP4 (WebM fallback).
   Uses window.TTSTUDIO_API only. */
(function(){
'use strict';
function boot(){
  var A = window.TTSTUDIO_API, tabs = document.getElementById('ltabs');
  if (!A || !A.canvas || !tabs) return setTimeout(boot, 250);
  if (tabs.dataset.cfa) return; tabs.dataset.cfa = '1';
  var canvas = A.canvas, $ = function(id){ return document.getElementById(id); };
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function say(m, e){ try { A.status(m, e); } catch(x){} }
  function dl(blob, name){ var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 4000); }
  var host = ($('p-up') || $('p-text')).parentNode;
  var tb = document.createElement('button'); tb.dataset.p = 'cfa'; tb.setAttribute('aria-pressed', 'false'); tb.textContent = '🎭 Cartoon & Animate'; tabs.appendChild(tb);
  var P = document.createElement('div'); P.id = 'p-cfa'; P.hidden = true; P.className = 'cf-pane'; host.appendChild(P);
  var css = document.createElement('style');
  css.textContent = '#p-cfa details{border:1px solid #efe6d8;border-radius:12px;margin:0 0 10px;background:#fff}#p-cfa summary{cursor:pointer;padding:11px 12px;font-weight:800;font-size:14px;list-style:none}#p-cfa summary::-webkit-details-marker{display:none}#p-cfa summary:after{content:"▾";float:right;color:#C9A24E}#p-cfa details>div{padding:0 12px 12px}' +
   '#p-cfa .an-chips{display:flex;flex-wrap:wrap;gap:5px;margin:4px 0 8px}#p-cfa .an-chips button{border:1px solid #C9A24E;background:#fff;color:#1C1815;border-radius:999px;padding:4px 9px;font-size:11.5px;font-weight:700;cursor:pointer}#p-cfa .an-chips button[aria-pressed=true]{background:#C9A24E}' +
   '#p-cfa .an-row{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}#p-cfa .an-row>*{flex:1 1 auto}#p-cfa .an-gold{background:#C9A24E!important;color:#1C1815!important;font-weight:800}' +
   '#p-cfa .an-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin:6px 0}#p-cfa .an-grid > div{border:1px solid #efe6d8;border-radius:10px;background:repeating-conic-gradient(#eee 0 25%,#fff 0 50%) 0 0/14px 14px;aspect-ratio:1;display:flex;align-items:center;justify-content:center;overflow:hidden;position:relative}#p-cfa .an-grid img{max-width:100%;max-height:100%}#p-cfa .an-grid .ld{font-size:11px;color:#8a7c66;padding:6px;text-align:center}' +
   '#p-cfa .an-grid .bt{position:absolute;left:4px;right:4px;bottom:4px;display:flex;gap:3px}#p-cfa .an-grid .bt button{flex:1;border:0;border-radius:6px;font:800 10.5px system-ui;padding:5px 2px;cursor:pointer;background:#1C1815;color:#F3ECDF}#p-cfa .an-grid .bt button.g{background:#C9A24E;color:#1C1815}' +
   '#p-cfa canvas.an-stage{width:100%;display:block;border-radius:12px;background:#111;touch-action:none;cursor:grab;margin:6px 0}' +
   '#p-cfa .an-list{display:flex;flex-direction:column;gap:6px}#p-cfa .an-act{border:2px solid #efe6d8;border-radius:10px;padding:6px;background:#faf7f2;display:grid;grid-template-columns:42px 1fr;gap:6px}#p-cfa .an-act.on{border-color:#C9A24E}#p-cfa .an-act img{width:42px;height:42px;object-fit:contain;background:#fff;border-radius:6px}' +
   '#p-cfa .an-act select,#p-cfa .an-act input{margin:0 0 4px!important;padding:5px 6px!important;font-size:12px;width:100%;box-sizing:border-box}#p-cfa .an-mini{display:flex;gap:4px}#p-cfa .an-mini>*{flex:1}#p-cfa .an-x{border:0;background:none;color:#B91C1C;font-weight:800;cursor:pointer;flex:0 0 auto!important}';
  document.head.appendChild(css);

  /* ---------- character maker ---------- */
  var STY = [
    ['3d','3D movie','3D animated family movie character, soft studio lighting, expressive big eyes, smooth shading, high detail render'],
    ['flat','Flat 2D','flat 2D cartoon character, bold clean outlines, simple shapes, solid colors, vector style'],
    ['anime','Anime','anime style character, cel shading, clean line art, vibrant colors'],
    ['chibi','Chibi','cute chibi character, big head small body, kawaii, soft colors, clean outlines'],
    ['mascot','Mascot','sports mascot character, bold outlines, dynamic confident pose, vector mascot illustration'],
    ['comic','Comic book','comic book hero style character, inked outlines, halftone shading, dynamic pose'],
    ['clay','Claymation','claymation character, handmade clay texture, stop-motion look, soft light'],
    ['story','Storybook','children storybook illustration character, gentle watercolor and colored pencil, warm and friendly'],
    ['hose','1930s cartoon','retro vintage cartoon style with bendy noodle arms and legs, black and white with cream, bold retro ink outlines']
  ];
  var CS = {sty: '3d'}, CHARS = [];
  function charHtml(){
    return '<label class="f">Describe your character</label><input type="text" id="anDesc" maxlength="140" placeholder="e.g. a lion king with a gold crown, a smiling grandma pastor, a kid basketball player">' +
      '<div class="an-chips" id="anSty">' + STY.map(function(s){ return '<button type="button" data-v="' + s[0] + '" aria-pressed="' + (s[0] === CS.sty) + '">' + s[1] + '</button>'; }).join('') + '</div>' +
      '<label class="f">Pose / expression (optional)</label><input type="text" id="anPose" maxlength="80" placeholder="e.g. waving and smiling, arms crossed, praying, dancing">' +
      '<div class="an-row"><button type="button" class="btn gold" id="anMake">🎨 Make 3 characters</button><button type="button" class="btn sm" id="anPhoto">📷 Cartoon from a photo</button></div>' +
      '<div class="an-grid" id="anChars"></div>' +
      '<p class="cf-note">Free AI characters, about 15 seconds each. Backgrounds are removed for you. “Animate” sends it to the stage; “Shirt” puts it on your design.</p>';
  }
  function cut(img){
    var c = document.createElement('canvas'), w = img.naturalWidth || img.width, h = img.naturalHeight || img.height; c.width = w; c.height = h; var g = c.getContext('2d'); g.drawImage(img, 0, 0);
    var id = g.getImageData(0, 0, w, h), d = id.data, seen = new Uint8Array(w * h), st = [];
    // backdrop color = average of the border pixels; works for white, gray or tinted studio backdrops
    var br = 0, bg2 = 0, bb = 0, bn = 0, bv = 0, edge = [];
    for (var ex = 0; ex < w; ex += 4) { edge.push(ex, (h - 1) * w + ex); } for (var ey = 0; ey < h; ey += 4) { edge.push(ey * w, ey * w + w - 1); }
    edge.forEach(function(i){ br += d[i * 4]; bg2 += d[i * 4 + 1]; bb += d[i * 4 + 2]; bn++; }); br /= bn; bg2 /= bn; bb /= bn;
    edge.forEach(function(i){ bv += Math.abs(d[i * 4] - br) + Math.abs(d[i * 4 + 1] - bg2) + Math.abs(d[i * 4 + 2] - bb); }); bv /= bn;
    var tol = bv < 40 ? Math.max(28, bv * 1.6) : 34, useBorder = bv < 40;
    function near(i){ var p = i * 4; if (useBorder) return Math.abs(d[p] - br) + Math.abs(d[p + 1] - bg2) + Math.abs(d[p + 2] - bb) < tol * 1.5; return d[p] > 211 && d[p + 1] > 211 && d[p + 2] > 211 && Math.max(d[p], d[p + 1], d[p + 2]) - Math.min(d[p], d[p + 1], d[p + 2]) < 26; }
    for (var x = 0; x < w; x++) { st.push(x, (h - 1) * w + x); } for (var y = 0; y < h; y++) { st.push(y * w, y * w + w - 1); }
    // edge-aware flood fill: only spread to a neighbour whose colour is close to the current pixel (stops at outlines)
    function step(a, b){ var p = a * 4, q = b * 4; return Math.abs(d[p] - d[q]) + Math.abs(d[p + 1] - d[q + 1]) + Math.abs(d[p + 2] - d[q + 2]); }
    var ok = new Uint8Array(w * h);
    for (var s0 = 0; s0 < st.length; s0++) ok[st[s0]] = 1;
    var STEP = useBorder ? 22 : 40;
    while (st.length) { var i = st.pop(); if (seen[i]) continue; seen[i] = 1; if (!near(i)) continue; d[i * 4 + 3] = 0; var xx = i % w, yy = (i / w) | 0;
      if (xx > 0 && !seen[i - 1] && step(i, i - 1) < STEP) st.push(i - 1); if (xx < w - 1 && !seen[i + 1] && step(i, i + 1) < STEP) st.push(i + 1);
      if (yy > 0 && !seen[i - w] && step(i, i - w) < STEP) st.push(i - w); if (yy < h - 1 && !seen[i + w] && step(i, i + w) < STEP) st.push(i + w); }
    // safety: if almost everything got erased, the backdrop matched the character too closely -> keep the picture as-is
    var left = 0; for (var q2 = 3; q2 < d.length; q2 += 16) if (d[q2] > 20) left++; if (left < (w * h / 4) * .04) { g.drawImage(img, 0, 0); return trim(c); }
    for (var k = 0; k < w * h; k++) { if (d[k * 4 + 3] === 0) continue; var x2 = k % w, y2 = (k / w) | 0, n = 0; if (x2 > 0 && d[(k - 1) * 4 + 3] === 0) n++; if (x2 < w - 1 && d[(k + 1) * 4 + 3] === 0) n++; if (y2 > 0 && d[(k - w) * 4 + 3] === 0) n++; if (y2 < h - 1 && d[(k + w) * 4 + 3] === 0) n++; if (n) d[k * 4 + 3] = n >= 3 ? 70 : n === 2 ? 140 : 210; }
    g.putImageData(id, 0, 0); return trim(c);
  }
  function trim(c){ var g = c.getContext('2d'), d = g.getImageData(0, 0, c.width, c.height).data, x0 = c.width, y0 = c.height, x1 = 0, y1 = 0; for (var y = 0; y < c.height; y += 2) for (var x = 0; x < c.width; x += 2) if (d[(y * c.width + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; } if (x1 <= x0) return c; var o = document.createElement('canvas'); o.width = x1 - x0 + 4; o.height = y1 - y0 + 4; o.getContext('2d').drawImage(c, x0 - 2, y0 - 2, o.width, o.height, 0, 0, o.width, o.height); return o; }
  function makeChars(){
    var desc = ($('anDesc').value || '').trim(); if (!desc) { say('Describe your character first.', true); return; }
    var s = STY.filter(function(x){ return x[0] === CS.sty; })[0], pose = ($('anPose').value || '').trim();
    var prompt = desc + (pose ? ', ' + pose : '') + ', ' + s[2] + ', full body, single character, centered, facing the viewer, sticker-style cut-out, isolated on a solid flat pure white background, no scenery, no backdrop, no shadow, no text, no frame, no border';
    var box = $('anChars'); box.innerHTML = [0, 1, 2].map(function(i){ return '<div data-c="n' + i + '"><span class="ld">' + (i ? 'Waiting…' : 'Drawing 1 of 3…') + '</span></div>'; }).join('');
    var pro = window.TTAI && A.key && A.key();
    if (pro) {
      say('Drawing 3 characters with your Pro engine (about 20–60 seconds)…');
      box.querySelectorAll('.ld').forEach(function(x){ x.textContent = 'Drawing (Pro)…'; });
      (function proRun(pp, retried){ window.TTAI.api('gen', {prompt: pp || prompt.replace(/, sticker-style cut-out, isolated on a solid flat pure white background[^']*$/, ', isolated character, transparent background'), n: 3, size: '1024x1024', quality: 'medium', transparent: true}).then(function(d){
        if (!d || d.error || !d.images || !d.images.length) throw new Error((d && d.error) || 'pro');
        d.images.slice(0, 3).forEach(function(u, i){ var im = new Image(); im.crossOrigin = 'anonymous'; im.onload = function(){ var c = d.transparent ? (function(){ var cc = document.createElement('canvas'); cc.width = im.naturalWidth; cc.height = im.naturalHeight; cc.getContext('2d').drawImage(im, 0, 0); return trim(cc); })() : cut(im); var k = CHARS.push({c: c, name: desc.slice(0, 24)}) - 1; var cell = box.querySelector('[data-c="n' + i + '"]'); if (cell) cell.innerHTML = '<img src="' + c.toDataURL() + '"><div class="bt"><button type="button" class="g" data-anim="' + k + '">Animate</button><button type="button" data-shirt="' + k + '">Shirt</button></div>'; }; im.src = u; });
        for (var j = d.images.length; j < 3; j++) { var cj = box.querySelector('[data-c="n' + j + '"] .ld'); if (cj) cj.textContent = 'Tap Make again for more'; } say(Math.min(3, d.images.length) + ' character' + (d.images.length === 1 ? '' : 's') + ' ready (' + (d.model || 'Pro') + '). Tap Animate or Shirt.');
      }).catch(function(e){ var m = (e && e.message) || ''; if (!retried) { say('That wording got blocked, redrawing with plainer wording…'); box.querySelectorAll('.ld').forEach(function(x){ x.textContent = 'Redrawing…'; }); return proRun(desc + (pose ? ', ' + pose : '') + ', friendly original cartoon character, clean bold outlines, full body, single character, centered, isolated character, transparent background', true); } say('Could not draw that one (' + (m.split(':')[0] || 'busy') + '). Try describing it with different words.', true); box.querySelectorAll('.ld').forEach(function(x){ x.textContent = 'Try different words'; }); }); })();
      return;
    }
    freeRun();
    function freeRun(){ say('The free picture engine now charges per image. Turn on your Pro AI key in AI settings to make characters.', true); box.querySelectorAll('.ld').forEach(function(x){ x.textContent = 'Pro key needed'; }); return;
    say('Drawing 3 characters with the free engine (about 15–30 seconds each)…');
    function getImg(tries){ var seed = Math.floor(Math.random() * 1e6), url = 'https://image.pollinations.ai/prompt/' + encodeURIComponent(prompt) + '?width=896&height=896&nologo=true&seed=' + seed; return fetch(url).then(function(r){ if (!r.ok) throw 0; return r.blob(); }).then(function(b){ if (!b || b.size < 3000) throw 0; return b; }).catch(function(e){ if (tries > 0) return new Promise(function(ok){ setTimeout(ok, 7000); }).then(function(){ return getImg(tries - 1); }); throw e; }); }
    [0, 1, 2].reduce(function(pr, i){ return pr.then(function(){ return one(i); }); }, Promise.resolve());
    function one(i){
      var cell0 = box.querySelector('[data-c="n' + i + '"] .ld'); if (cell0) cell0.textContent = 'Drawing ' + (i + 1) + ' of 3…';
      return getImg(3).then(function(b){ return new Promise(function(ok, no){ var im = new Image(); im.onload = function(){ ok(im); }; im.onerror = no; im.src = URL.createObjectURL(b); }); })
        .then(function(im){ var c = cut(im); var k = CHARS.push({c: c, name: desc.slice(0, 24)}) - 1; var cell = box.querySelector('[data-c="n' + i + '"]'); if (!cell) return; cell.innerHTML = '<img src="' + c.toDataURL() + '"><div class="bt"><button type="button" class="g" data-anim="' + k + '">Animate</button><button type="button" data-shirt="' + k + '">Shirt</button></div>'; })
        .catch(function(){ var cell = box.querySelector('[data-c="n' + i + '"]'); if (cell) cell.innerHTML = '<span class="ld">Busy, try again</span>'; });
    }
    }
  }

  /* ---------- animator ---------- */
  var MOVES = [['idle','Idle (breathing)'],['talk','Talk (follows voice)'],['bounce','Bounce'],['float','Float'],['jump','Jump'],['walk','Walk across'],['wave','Wave / sway'],['wiggle','Wiggle'],['pop','Pop in'],['slidel','Slide in from left'],['slider','Slide in from right'],['spin','Spin'],['heart','Heartbeat'],['shake','Shake']];
  var S = {ratio:'9:16', dur:8, bg:'brand', bgImg:null, title:'', actors:[], sel:-1, voice:null, music:null};
  function dims(){ return S.ratio === '1:1' ? [1080, 1080] : S.ratio === '16:9' ? [1920, 1080] : [1080, 1920]; }
  function brandC(){ try { var k = window.TTMEDIA && window.TTMEDIA.brand(); return {uc:['#1C1815','#C9A24E','#24112F'], sw:['#0F2C50','#C9A24E','#1C3D6B'], g3:['#0D0D0D','#C9A24E','#2a2218'], gg:['#1A3A5C','#D4AF37','#0D1F2D']}[k] || ['#1C1815','#C9A24E','#24112F']; } catch(e){ return ['#1C1815','#C9A24E','#24112F']; } }
  function animHtml(){
    return '<div class="an-row"><select id="anRatio"><option value="9:16">9:16 Reel / TikTok / Story</option><option value="1:1">1:1 Feed post</option><option value="16:9">16:9 YouTube</option></select><select id="anDur">' + [5,6,8,10,12,15,20,30].map(function(d){ return '<option value="' + d + '"' + (d === 8 ? ' selected' : '') + '>' + d + ' seconds</option>'; }).join('') + '</select></div>' +
      '<div class="an-row"><select id="anBg"><option value="brand">Brand background</option><option value="sky">Sky blue day</option><option value="sunset">Sunset</option><option value="night">Night stars</option><option value="white">White</option><option value="img">My picture…</option><option value="ai">AI scene…</option></select><label class="btn sm" id="anBgUpL" style="cursor:pointer;text-align:center" hidden>Pick picture<input type="file" id="anBgUp" accept="image/*" hidden></label></div>' +
      '<div class="an-row" id="anAiRow" hidden><input type="text" id="anAiBg" placeholder="Scene: e.g. church steps at sunrise, city rooftop, basketball court" style="margin:0!important"><button type="button" class="btn sm" id="anAiGo" style="flex:0 0 auto">Make</button></div>' +
      '<input type="text" id="anTitle" maxlength="60" placeholder="Title on screen (optional), e.g. KINGS DON’T QUIT">' +
      '<canvas class="an-stage" id="anStage"></canvas>' +
      '<div class="an-row"><button type="button" class="btn sm" id="anAddSel">+ Selected art</button><button type="button" class="btn sm" id="anAddDes">+ My design</button><label class="btn sm" style="cursor:pointer;text-align:center">+ PNG<input type="file" id="anAddUp" accept="image/*" hidden></label></div>' +
      '<div class="an-list" id="anActs"></div>' +
      '<div class="an-row"><button type="button" class="btn sm" id="anVRec">🎙 Record voice</button><label class="btn sm" style="cursor:pointer;text-align:center">⬆ Voice file<input type="file" id="anVUp" accept="audio/*" hidden></label><label class="btn sm" style="cursor:pointer;text-align:center">🎵 Music<input type="file" id="anMus" accept="audio/*" hidden></label></div><p class="cf-note" id="anSnd">No sound yet. Set a character to “Talk” and record your voice: it moves while you speak.</p>' +
      '<div class="an-row" style="font-size:12px"><label><input type="checkbox" id="anAuto" checked> Auto captions from my voice (Chrome)</label></div>' +
      '<div class="an-row"><button type="button" class="btn" id="anPlay">▶ Play</button><button type="button" class="btn gold" id="anRec">🎬 Save video</button></div>' +
      '<div class="an-row"><button type="button" class="btn sm" id="anSave">💾 Save project</button><select id="anPj"><option value="">📂 Open a saved cartoon…</option></select><button type="button" class="btn sm" id="anDelP" style="flex:0 0 auto" title="Delete selected">🗑</button></div>' +
      '<p class="cf-note">Drag characters on the stage to move them. Tap one to select it. Free music: Social &amp; Video › Video maker › Free music.</p>';
  }
  function addActor(c, name){ var d = dims(); var a = {c: c, name: name || 'Character', x: .5, y: .78, s: .45, anim: S.actors.length ? 'bounce' : 'talk', start: 0, flip: false, say: '', sayAt: 1, sayFor: 3}; S.actors.push(a); S.sel = S.actors.length - 1; drawActs(); paint(0); var det = P.querySelectorAll('details')[1]; if (det) det.open = true; say('Character on the stage. Pick a move, then press ▶ Play.'); }
  function drawActs(){
    var box = $('anActs'); if (!box) return;
    box.innerHTML = S.actors.length ? S.actors.map(function(a, i){ return '<div class="an-act' + (i === S.sel ? ' on' : '') + '" data-i="' + i + '"><img src="' + a.c.toDataURL() + '"><div><select data-k="anim">' + MOVES.map(function(m){ return '<option value="' + m[0] + '"' + (a.anim === m[0] ? ' selected' : '') + '>' + m[1] + '</option>'; }).join('') + '</select>' +
      '<input type="text" data-k="say" maxlength="80" placeholder="Speech bubble (optional)" value="' + esc(a.say) + '">' +
      '<div class="an-mini"><label style="font-size:11px">Size<input type="range" data-k="s" min="10" max="95" value="' + Math.round(a.s * 100) + '"></label><select data-k="start" title="Starts at">' + [0,1,2,3,4,5,6,8,10].map(function(t){ return '<option value="' + t + '"' + (a.start === t ? ' selected' : '') + '>start ' + t + 's</option>'; }).join('') + '</select><button type="button" class="btn sm" data-flip="' + i + '" title="Flip">⇋</button><button type="button" class="an-x" data-del="' + i + '" title="Remove">✕</button></div></div></div>'; }).join('')
      : '<p class="cf-note">Make a character above, or add art from your design.</p>';
  }
  function ease(x){ x = Math.min(1, Math.max(0, x)); return 1 - Math.pow(1 - x, 3); }
  function back(x){ x = Math.min(1, Math.max(0, x)); var c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); }
  var AMP = 0;
  function pose(a, t, W, H){
    var o = {dx: 0, dy: 0, rot: 0, sx: 1, sy: 1, al: 1, x: a.x}, lt = t - a.start, P2 = Math.PI * 2;
    if (lt < 0) { o.al = 0; return o; }
    switch (a.anim) {
      case 'idle': o.sy = 1 + .025 * Math.sin(P2 * lt / 1.8); o.sx = 1 - .012 * Math.sin(P2 * lt / 1.8); break;
      case 'talk': var am = AMP || (.35 + .35 * Math.abs(Math.sin(lt * 9.3) * Math.sin(lt * 3.1))); o.sy = 1 + am * .07; o.sx = 1 - am * .03; o.rot = Math.sin(lt * 5) * am * 3; o.dy = -am * H * .012; break;
      case 'bounce': var b = Math.abs(Math.sin(Math.PI * lt * 1.6)); o.dy = -b * H * .06; o.sy = b < .15 ? .92 + b * .5 : 1 + b * .04; o.sx = 2 - o.sy; break;
      case 'float': o.dy = Math.sin(lt * 1.6) * H * .025; o.rot = Math.sin(lt * 1.1) * 3; break;
      case 'jump': var ph = (lt % 1.6) / 1.6; if (ph < .15) { o.sy = 1 - ph * 1.2; o.sx = 1 + ph * .8; } else if (ph < .75) { var q = (ph - .15) / .6; o.dy = -Math.sin(Math.PI * q) * H * .16; o.sy = 1.06; o.sx = .96; } break;
      case 'walk': var tot = Math.max(2, S.dur - a.start); o.x = -.2 + 1.4 * Math.min(1, lt / tot); o.dy = -Math.abs(Math.sin(lt * 7)) * H * .018; o.rot = Math.sin(lt * 7) * 4; break;
      case 'wave': o.rot = Math.sin(lt * 3.2) * 9; break;
      case 'wiggle': o.rot = Math.sin(lt * 14) * 6; break;
      case 'pop': var k = back(lt / .55); o.sx = o.sy = Math.max(0, k); break;
      case 'slidel': o.dx = -(1 - ease(lt / .7)) * W * .8; break;
      case 'slider': o.dx = (1 - ease(lt / .7)) * W * .8; break;
      case 'spin': o.rot = (lt * 200) % 360; break;
      case 'heart': var hb = (lt % 1) < .12 ? Math.sin((lt % 1) / .12 * Math.PI) : (lt % 1) < .3 ? .6 * Math.sin(((lt % 1) - .12) / .18 * Math.PI) : 0; o.sx = o.sy = 1 + hb * .12; break;
      case 'shake': if (lt < 1) { o.dx = Math.sin(lt * 60) * W * .015 * (1 - lt); o.rot = Math.sin(lt * 50) * 4 * (1 - lt); } break;
    }
    if (a.anim !== 'pop' && a.anim !== 'slidel' && a.anim !== 'slider' && lt < .35) { o.al = ease(lt / .35); }
    return o;
  }
  function bgDraw(g, W, H){
    var bc = brandC(), gr;
    if (S.bg === 'img' || S.bg === 'ai') { if (S.bgImg) { var iw = S.bgImg.naturalWidth || S.bgImg.width, ih = S.bgImg.naturalHeight || S.bgImg.height, s = Math.max(W / iw, H / ih); g.drawImage(S.bgImg, (W - iw * s) / 2, (H - ih * s) / 2, iw * s, ih * s); return; } }
    if (S.bg === 'white') { g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, W, H); return; }
    if (S.bg === 'sky') { gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#5BB6F2'); gr.addColorStop(.75, '#CDEBFF'); gr.addColorStop(.75, '#7CC36A'); gr.addColorStop(1, '#4E9A43'); }
    else if (S.bg === 'sunset') { gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#2B1B4E'); gr.addColorStop(.45, '#E2566B'); gr.addColorStop(.75, '#FDBA5B'); gr.addColorStop(.75, '#3A2A1E'); gr.addColorStop(1, '#1E140D'); }
    else if (S.bg === 'night') { gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#05081C'); gr.addColorStop(1, '#1B2350'); g.fillStyle = gr; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; for (var i = 0; i < 90; i++) { var sx = (i * 9301 + 49297) % 233280 / 233280 * W, sy = (i * 49297 + 9301) % 233280 / 233280 * H * .7; g.globalAlpha = .4 + (i % 5) / 8; g.fillRect(sx, sy, 2.5, 2.5); } g.globalAlpha = 1; return; }
    else { gr = g.createRadialGradient(W / 2, H * .45, 10, W / 2, H * .45, Math.max(W, H) * .75); gr.addColorStop(0, bc[2]); gr.addColorStop(1, bc[0]); }
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
  }
  function rr(g, x, y, w, h, r){ g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function wrap(g, t, maxW){ var w = t.split(/\s+/), lines = [], cur = ''; w.forEach(function(x){ var tt = cur ? cur + ' ' + x : x; if (g.measureText(tt).width > maxW && cur) { lines.push(cur); cur = x; } else cur = tt; }); if (cur) lines.push(cur); return lines; }
  function bubble(g, W, H, a, box, t){
    if (!a.say) return; var lt = t - Math.max(a.start, a.sayAt); if (lt < 0 || lt > a.sayFor) return;
    var k = back(Math.min(1, lt / .35)), fs = Math.round(Math.min(W, H) * .056); g.save(); g.font = '800 ' + fs + 'px "Poppins",system-ui,sans-serif';
    var lines = wrap(g, a.say, W * .52), bw = Math.max.apply(null, lines.map(function(l){ return g.measureText(l).width; })) + fs * 1.4, bh = lines.length * fs * 1.25 + fs * .9;
    var bx = Math.min(W - bw - W * .04, Math.max(W * .04, box.cx - bw / 2 + (box.cx < W / 2 ? bw * .3 : -bw * .3))), by = Math.max(H * .04, box.top - bh - fs * 1.2);
    g.translate(bx + bw / 2, by + bh); g.scale(k, k); g.translate(-(bx + bw / 2), -(by + bh));
    g.fillStyle = '#FFFFFF'; g.strokeStyle = '#1C1815'; g.lineWidth = Math.max(3, fs * .12);
    rr(g, bx, by, bw, bh, fs * .7); g.fill(); g.stroke();
    var tx = Math.min(bx + bw - fs, Math.max(bx + fs, box.cx)); g.beginPath(); g.moveTo(tx - fs * .5, by + bh - 2); g.lineTo(box.cx, box.top - fs * .2); g.lineTo(tx + fs * .5, by + bh - 2); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#FFFFFF'; g.fillRect(tx - fs * .45, by + bh - g.lineWidth * 1.2, fs * .9, g.lineWidth * 1.6);
    g.fillStyle = '#1C1815'; g.textAlign = 'center'; g.textBaseline = 'middle'; lines.forEach(function(l, i){ g.fillText(l, bx + bw / 2, by + fs * .45 + fs * 1.25 * (i + .5)); });
    g.restore();
  }
  var BOXES = [];
  function frame(g, W, H, t){
    bgDraw(g, W, H); BOXES = [];
    S.actors.forEach(function(a, i){
      var o = pose(a, t, W, H), c = a.c, h = H * a.s, w = h * c.width / c.height, cx = o.x * W + o.dx, by = a.y * H + o.dy + h * .5;
      g.save(); g.globalAlpha = o.al; g.translate(cx, by); g.rotate(o.rot * Math.PI / 180); g.scale((a.flip ? -1 : 1) * o.sx, o.sy);
      g.drawImage(c, -w / 2, -h, w, h); g.restore();
      BOXES[i] = {cx: cx, top: by - h * o.sy, left: cx - w / 2, right: cx + w / 2, bottom: by};
    });
    S.actors.forEach(function(a, i){ if (BOXES[i]) bubble(g, W, H, a, BOXES[i], t); });
    if (S.caps && S.caps.length && $('anAuto') && $('anAuto').checked) { var cc = S.caps.filter(function(x){ return t >= x.t0 && t < x.t1 + .35; })[0]; if (cc) { var ws = cc.text.split(/\s+/), grp = []; for (var wi = 0; wi < ws.length; wi += 4) grp.push(ws.slice(wi, wi + 4).join(' ')); var gi2 = Math.min(grp.length - 1, Math.max(0, Math.floor((t - cc.t0) / Math.max(.3, cc.t1 - cc.t0) * grp.length))), ct = grp[gi2].toUpperCase(), cfs = Math.round(Math.min(W, H) * .062);
      g.save(); g.font = '900 ' + cfs + 'px "Anton",Impact,sans-serif'; while (g.measureText(ct).width > W * .88 && cfs > 18) { cfs -= 2; g.font = '900 ' + cfs + 'px "Anton",Impact,sans-serif'; } g.textAlign = 'center'; g.textBaseline = 'middle'; var ctw = g.measureText(ct).width + cfs; g.fillStyle = 'rgba(15,14,13,.78)'; rr(g, (W - ctw) / 2, H * .9 - cfs * .75, ctw, cfs * 1.5, cfs * .4); g.fill(); g.fillStyle = '#FFFFFF'; g.fillText(ct, W / 2, H * .9); g.restore(); } }
    if (S.title) { var fs = Math.round(Math.min(W, H) * .085), k = ease(t / .6); g.save(); g.globalAlpha = k; g.font = '900 ' + fs + 'px "Anton",Impact,sans-serif'; while (g.measureText(S.title.toUpperCase()).width > W * .9 && fs > 20) { fs -= 2; g.font = '900 ' + fs + 'px "Anton",Impact,sans-serif'; } g.textAlign = 'center'; g.lineWidth = fs * .12; g.strokeStyle = '#1C1815'; g.strokeText(S.title.toUpperCase(), W / 2, H * .11 + (1 - k) * -40); g.fillStyle = brandC()[1]; g.fillText(S.title.toUpperCase(), W / 2, H * .11 + (1 - k) * -40); g.restore(); }
  }
  function paint(t){ var c = $('anStage'); if (!c) return; var d = dims(), sc = .28; c.width = Math.round(d[0] * sc); c.height = Math.round(d[1] * sc); var g = c.getContext('2d'); g.save(); g.scale(sc, sc); frame(g, d[0], d[1], t || (PLAY ? 0 : 1.2)); if (!PLAY && S.sel >= 0 && BOXES[S.sel]) { var b = BOXES[S.sel]; g.strokeStyle = '#C9A24E'; g.lineWidth = 8; g.setLineDash([24, 16]); g.strokeRect(b.left, b.top, b.right - b.left, b.bottom - b.top); } g.restore(); }
  /* drag on stage */
  var DRAG = null;
  function stageXY(e){ var c = $('anStage'), r = c.getBoundingClientRect(), d = dims(); return [(e.clientX - r.left) / r.width * d[0], (e.clientY - r.top) / r.height * d[1]]; }
  function bindStage(){
    var c = $('anStage');
    c.addEventListener('pointerdown', function(e){ var p = stageXY(e), hit = -1; for (var i = BOXES.length - 1; i >= 0; i--) { var b = BOXES[i]; if (b && p[0] >= b.left && p[0] <= b.right && p[1] >= b.top && p[1] <= b.bottom) { hit = i; break; } } S.sel = hit; drawActs(); if (hit >= 0) { var d = dims(), a = S.actors[hit]; DRAG = {i: hit, ox: p[0] - a.x * d[0], oy: p[1] - a.y * d[1]}; c.setPointerCapture(e.pointerId); } paint(0); });
    c.addEventListener('pointermove', function(e){ if (!DRAG) return; var p = stageXY(e), d = dims(), a = S.actors[DRAG.i]; a.x = Math.min(1.1, Math.max(-.1, (p[0] - DRAG.ox) / d[0])); a.y = Math.min(1.2, Math.max(.05, (p[1] - DRAG.oy) / d[1])); paint(0); });
    c.addEventListener('pointerup', function(){ DRAG = null; });
  }
  /* sound */
  var MIC = null;
  function mic(){
    var b = $('anVRec'); if (MIC) { MIC.stop(); return; }
    navigator.mediaDevices.getUserMedia({audio: true}).then(function(st){ var parts = [], rec = new MediaRecorder(st); MIC = rec;
      var SRx = window.SpeechRecognition || window.webkitSpeechRecognition, caps = [], T0 = performance.now(), lastEnd = 0, recog = null;
      if (SRx) { try { recog = new SRx(); recog.continuous = true; recog.interimResults = false; recog.lang = 'en-US'; recog.onresult = function(ev){ for (var r = ev.resultIndex; r < ev.results.length; r++) if (ev.results[r].isFinal) { var tx = ev.results[r][0].transcript.trim(), tE = (performance.now() - T0) / 1000; if (tx) caps.push({t0: Math.max(0, Math.min(lastEnd, tE - .4)), t1: tE, text: tx}); lastEnd = tE; } }; recog.onend = function(){ if (MIC) { try { recog.start(); } catch(x){} } }; recog.start(); } catch(x){ recog = null; } }
      rec.ondataavailable = function(e){ if (e.data.size) parts.push(e.data); };
      rec.onstop = function(){ st.getTracks().forEach(function(t){ t.stop(); }); MIC = null; if (recog) { try { recog.stop(); } catch(x){} } S.voiceBlob = new Blob(parts, {type: rec.mimeType || 'audio/webm'}); S.voice = URL.createObjectURL(S.voiceBlob); S.caps = caps; b.textContent = '🎙 Record again'; sndNote(); setTimeout(function(){ if (S.caps.length) $('anSnd').textContent += ' Auto captions: ' + S.caps.length + ' lines.'; }, 1500); };
      rec.start(); b.textContent = '■ Stop'; $('anSnd').textContent = 'Recording… talk, then tap Stop.'; })
      .catch(function(){ say('Microphone not allowed. Allow the mic and try again.', true); });
  }
  function sndNote(){ $('anSnd').textContent = (S.voice ? '🎙 Voice ready. ' : '') + (S.music ? '🎵 Music ready. ' : '') + (S.voice || S.music ? 'Characters set to “Talk” move with your voice.' : 'No sound yet.'); }
  function audioRig(){
    if (!S.voice && !S.music) return null;
    var ac = new (window.AudioContext || window.webkitAudioContext)(), dest = ac.createMediaStreamDestination(), rig = {ac: ac, dest: dest, els: [], an: null, buf: null};
    if (S.voice) { var v = new Audio(S.voice), vs = ac.createMediaElementSource(v), an = ac.createAnalyser(); an.fftSize = 1024; vs.connect(an); an.connect(dest); an.connect(ac.destination); rig.an = an; rig.buf = new Uint8Array(an.fftSize); rig.els.push(v); }
    if (S.music) { var m = new Audio(S.music), ms = ac.createMediaElementSource(m), gn = ac.createGain(); gn.gain.value = S.voice ? .22 : .85; ms.connect(gn); gn.connect(dest); gn.connect(ac.destination); rig.els.push(m); }
    return rig;
  }
  function level(rig){ if (!rig || !rig.an) { AMP = 0; return; } rig.an.getByteTimeDomainData(rig.buf); var s = 0; for (var i = 0; i < rig.buf.length; i++) { var x = (rig.buf[i] - 128) / 128; s += x * x; } var rms = Math.sqrt(s / rig.buf.length); var v = Math.min(1, rms * 6); AMP = AMP * .55 + v * .45; if (AMP < .02) AMP = .0001; }
  var PLAY = null;
  function play(){
    if (PLAY) { stop(); return; }
    if (!S.actors.length) { say('Add a character first.', true); return; }
    var rig = audioRig(); if (rig) rig.els.forEach(function(e){ e.currentTime = 0; e.play().catch(function(){}); });
    var t0 = performance.now(); PLAY = {rig: rig}; $('anPlay').textContent = '■ Stop';
    (function loop(){ if (!PLAY) return; var t = (performance.now() - t0) / 1000; if (t > S.dur) { stop(); return; } level(rig); paint(t); PLAY.r = requestAnimationFrame(loop); })();
  }
  function stop(){ if (!PLAY) return; cancelAnimationFrame(PLAY.r); if (PLAY.rig) { PLAY.rig.els.forEach(function(e){ e.pause(); }); PLAY.rig.ac.close(); } PLAY = null; AMP = 0; $('anPlay').textContent = '▶ Play'; paint(0); }
  function record(){
    if (!S.actors.length) { say('Add a character first.', true); return; }
    if (!window.MediaRecorder) { say('Use Chrome to save videos.', true); return; }
    stop(); var d = dims(), c = document.createElement('canvas'); c.width = d[0]; c.height = d[1]; var g = c.getContext('2d');
    var stream = c.captureStream(30), rig = audioRig(); if (rig) rig.dest.stream.getAudioTracks().forEach(function(tr){ stream.addTrack(tr); });
    var types = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm'], mt = types.filter(function(x){ return MediaRecorder.isTypeSupported(x); })[0] || '';
    var rec = new MediaRecorder(stream, mt ? {mimeType: mt, videoBitsPerSecond: 8e6} : {}), parts = []; rec.ondataavailable = function(e){ if (e.data && e.data.size) parts.push(e.data); };
    rec.onstop = function(){ var mp4 = /mp4/.test(rec.mimeType || mt); dl(new Blob(parts, {type: mp4 ? 'video/mp4' : 'video/webm'}), 'cartoon-' + S.ratio.replace(':', 'x') + (mp4 ? '.mp4' : '.webm')); if (rig) { rig.els.forEach(function(e){ e.pause(); }); rig.ac.close(); } $('anRec').disabled = false; $('anRec').textContent = '🎬 Save video'; AMP = 0; say('Cartoon video saved to your downloads.'); };
    $('anRec').disabled = true; rec.start(250); if (rig) rig.els.forEach(function(e){ e.currentTime = 0; e.play().catch(function(){}); });
    var t0 = performance.now(), iv = setInterval(function(){ var t = (performance.now() - t0) / 1000; if (t >= S.dur) { clearInterval(iv); setTimeout(function(){ rec.stop(); }, 150); return; } level(rig); frame(g, d[0], d[1], t); if ((t * 30 | 0) % 5 === 0) paint(t); $('anRec').textContent = '⏺ ' + Math.ceil(S.dur - t) + 's'; }, 1000 / 30);
  }
  function aiBg(){ var q = ($('anAiBg').value || '').trim(); if (!q) return; say('Painting your scene (about 15 seconds)…'); var d = dims(), w = d[0] >= d[1] ? 1280 : 720, h = d[0] >= d[1] ? 720 : 1280; if (d[0] === d[1]) { w = h = 1024; }
    fetch('https://image.pollinations.ai/prompt/' + encodeURIComponent(q + ', cartoon background scene, no people, no characters, no text, wide establishing shot, vibrant, animated movie background art') + '?width=' + w + '&height=' + h + '&nologo=true&seed=' + Math.floor(Math.random() * 1e6)).then(function(r){ return r.blob(); }).then(function(b){ var im = new Image(); im.onload = function(){ S.bgImg = im; paint(0); say('Scene ready.'); }; im.src = URL.createObjectURL(b); }).catch(function(){ say('Scene painter is busy. Try again.', true); }); }

  /* ---------- 💾 save / open cartoon projects ---------- */
  function cb(c){ return new Promise(function(ok){ c.toBlob(ok, 'image/png'); }); }
  function pjList(){ var sel = $('anPj'); if (!sel || !window.TTPROJ) return; window.TTPROJ.all('cartoon').then(function(l){ sel.innerHTML = '<option value="">📂 Open a saved cartoon…</option>' + l.map(function(x){ return '<option value="' + x.id + '">' + esc(x.name) + ' · ' + new Date(x.t).toLocaleDateString() + '</option>'; }).join(''); }); }
  function pjSave(){
    if (!window.TTPROJ) { say('Saving needs the 📱 Social & Video tools loaded. Refresh the page.', true); return; }
    if (!S.actors.length) { say('Add a character first.', true); return; }
    var name = (prompt('Name this cartoon project:', S.title || 'My cartoon') || '').trim(); if (!name) return; say('Saving…');
    var bgP = S.bgImg ? (function(){ var c = document.createElement('canvas'); c.width = S.bgImg.naturalWidth || S.bgImg.width; c.height = S.bgImg.naturalHeight || S.bgImg.height; c.getContext('2d').drawImage(S.bgImg, 0, 0); return cb(c); })() : Promise.resolve(null);
    Promise.all([bgP, S.voiceBlob ? Promise.resolve(S.voiceBlob) : window.TTPROJ.toBlob(S.voice), window.TTPROJ.toBlob(S.music)].concat(S.actors.map(function(a){ return cb(a.c); }))).then(function(r){
      var bgB = r[0], vB = r[1], mB = r[2], pngs = r.slice(3);
      return window.TTPROJ.put({id: 'c' + Date.now(), kind: 'cartoon', name: name, t: Date.now(), ratio: S.ratio, dur: S.dur, bg: S.bg, bgImg: bgB, title: S.title, voice: vB, caps: S.caps || [], music: mB,
        actors: S.actors.map(function(a, i){ return {png: pngs[i], name: a.name, x: a.x, y: a.y, s: a.s, anim: a.anim, start: a.start, flip: a.flip, say: a.say, sayAt: a.sayAt, sayFor: a.sayFor}; })});
    }).then(function(){ say('Cartoon “' + name + '” saved. Open it from 📂 any time.'); pjList(); }).catch(function(){ say('Could not save. Browser storage may be full.', true); });
  }
  function pjOpen(id){
    window.TTPROJ.all('cartoon').then(function(l){ var pj = l.filter(function(x){ return x.id === id; })[0]; if (!pj) return;
      function img(b){ return new Promise(function(ok){ if (!b) return ok(null); var im = new Image(); im.onload = function(){ ok(im); }; im.onerror = function(){ ok(null); }; im.src = URL.createObjectURL(b); }); }
      Promise.all([img(pj.bgImg)].concat(pj.actors.map(function(a){ return img(a.png); }))).then(function(r){
        S.ratio = pj.ratio; S.dur = pj.dur; S.bg = pj.bg; S.bgImg = r[0]; S.title = pj.title || ''; S.caps = pj.caps || []; S.voiceBlob = pj.voice || null; S.voice = pj.voice ? URL.createObjectURL(pj.voice) : null; S.music = pj.music ? URL.createObjectURL(pj.music) : null;
        S.actors = pj.actors.map(function(a, i){ var im = r[i + 1], c = document.createElement('canvas'); if (im) { c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext('2d').drawImage(im, 0, 0); } return {c: c, name: a.name, x: a.x, y: a.y, s: a.s, anim: a.anim, start: a.start, flip: a.flip, say: a.say || '', sayAt: a.sayAt || 1, sayFor: a.sayFor || 3}; });
        S.sel = -1; $('anRatio').value = S.ratio; $('anDur').value = String(S.dur); $('anBg').value = S.bg; $('anTitle').value = S.title; $('anBgUpL').hidden = S.bg !== 'img'; $('anAiRow').hidden = S.bg !== 'ai';
        drawActs(); sndNote(); paint(0); say('Opened “' + pj.name + '”.');
      });
    });
  }

  /* ---------- build ---------- */
  function build(){
    if (P.dataset.ready) return; P.dataset.ready = '1';
    P.innerHTML = '<h3>🎭 Cartoon &amp; Animate <span class="cf-note">make characters, make them move</span></h3>' +
      '<details open><summary>🎨 Cartoon character maker</summary><div>' + charHtml() + '</div></details>' +
      '<details open><summary>🎬 Animator</summary><div>' + animHtml() + '</div></details>';
    bindStage(); drawActs(); paint(0); pjList();
    $('anSty').addEventListener('click', function(e){ var b = e.target.closest('button[data-v]'); if (!b) return; CS.sty = b.dataset.v; this.querySelectorAll('button').forEach(function(x){ x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); });
    P.addEventListener('click', function(e){
      var t = e.target, b;
      if (t.id === 'anMake') { makeChars(); return; }
      if (t.id === 'anPhoto') { var ai = tabs.querySelector('[data-p="ai"]'); if (ai) { ai.click(); var fp = [].filter.call(document.querySelectorAll('#p-ai button'), function(x){ return /From a photo/.test(x.textContent); })[0]; if (fp) fp.click(); var ct = [].filter.call(document.querySelectorAll('#p-ai button'), function(x){ return /^Cartoon$/.test(x.textContent.trim()); })[0]; if (ct) ct.click(); say('Choose your photo, then generate. Then bring the cartoon back here with “+ Selected art”.'); } return; }
      if ((b = t.closest('[data-anim]'))) { var ch = CHARS[+b.dataset.anim]; if (ch) addActor(ch.c, ch.name); return; }
      if ((b = t.closest('[data-shirt]'))) { var ch2 = CHARS[+b.dataset.shirt]; if (ch2) { var cc = document.createElement('canvas'); cc.width = ch2.c.width; cc.height = ch2.c.height; cc.getContext('2d').drawImage(ch2.c, 0, 0); A.addImageCanvas(cc, ch2.name); say('Character is on your shirt design. Use 🖨 Send to Print Files when ready.'); } return; }
      if (t.id === 'anAddSel') { var o = canvas.getActiveObject(); if (!o) { say('Select art on your design first.', true); return; } addActor(trim(o.toCanvasElement({multiplier: 2})), o.name || 'Art'); return; }
      if (t.id === 'anAddDes') { if (!canvas.getObjects().length) { say('Your design is empty.', true); return; } addActor(trim(A.exportCanvas(150)), 'My design'); return; }
      if (t.id === 'anAiGo') { aiBg(); return; }
      if (t.id === 'anVRec') { mic(); return; }
      if (t.id === 'anSave') { pjSave(); return; }
      if (t.id === 'anDelP') { var pid = $('anPj').value; if (pid && window.TTPROJ && confirm('Delete this saved cartoon?')) window.TTPROJ.del(pid).then(pjList); return; }
      if (t.id === 'anPlay') { play(); return; }
      if (t.id === 'anRec') { record(); return; }
      if ((b = t.closest('[data-flip]'))) { var a = S.actors[+b.dataset.flip]; a.flip = !a.flip; paint(0); return; }
      if ((b = t.closest('[data-del]'))) { S.actors.splice(+b.dataset.del, 1); S.sel = -1; drawActs(); paint(0); return; }
      if ((b = t.closest('.an-act')) && !t.closest('select,input,button')) { S.sel = +b.dataset.i; drawActs(); paint(0); }
    });
    P.addEventListener('change', function(e){
      var t = e.target, act = t.closest('.an-act');
      if (act) { var a = S.actors[+act.dataset.i], k = t.dataset.k; if (k === 'anim') a.anim = t.value; if (k === 'start') a.start = +t.value; paint(0); return; }
      if (t.id === 'anPj') { if (t.value) pjOpen(t.value); return; }
      if (t.id === 'anRatio') { S.ratio = t.value; paint(0); return; }
      if (t.id === 'anDur') { S.dur = +t.value; return; }
      if (t.id === 'anBg') { S.bg = t.value; $('anBgUpL').hidden = t.value !== 'img'; $('anAiRow').hidden = t.value !== 'ai'; if (t.value !== 'img' && t.value !== 'ai') S.bgImg = null; paint(0); return; }
      if (t.id === 'anBgUp') { var f = t.files && t.files[0]; if (f) { var im = new Image(); im.onload = function(){ S.bgImg = im; paint(0); }; im.src = URL.createObjectURL(f); } return; }
      if (t.id === 'anAddUp') { var f2 = t.files && t.files[0]; t.value = ''; if (f2) { var im2 = new Image(); im2.onload = function(){ var c = document.createElement('canvas'); c.width = im2.naturalWidth; c.height = im2.naturalHeight; c.getContext('2d').drawImage(im2, 0, 0); addActor(trim(c), f2.name.replace(/\.[^.]+$/, '')); }; im2.src = URL.createObjectURL(f2); } return; }
      if (t.id === 'anVUp') { var f3 = t.files && t.files[0]; if (f3) { S.voice = URL.createObjectURL(f3); sndNote(); } return; }
      if (t.id === 'anMus') { var f4 = t.files && t.files[0]; if (f4) { S.music = URL.createObjectURL(f4); sndNote(); } return; }
    });
    P.addEventListener('input', function(e){ var t = e.target, act = t.closest('.an-act'); if (act) { var a = S.actors[+act.dataset.i]; if (t.dataset.k === 's') a.s = +t.value / 100; if (t.dataset.k === 'say') { a.say = t.value; a.sayAt = a.start + .6; a.sayFor = Math.max(2.5, Math.min(6, a.say.split(/\s+/).length * .45 + 1.2)); } paint(a.say ? a.sayAt + .5 : 0); return; } if (t.id === 'anTitle') { S.title = t.value; paint(1); } });
  }
  tabs.addEventListener('click', function(e){ var b = e.target.closest('button[data-p]'); if (b && b.dataset.p === 'cfa') build(); });
  window.TTANIMATE = {state: S, add: addActor};
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
