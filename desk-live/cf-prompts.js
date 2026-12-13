/* 🪄 Prompt Lab (Oct 2026): pro prompt generator + prompt extractor inside the Crown Studio.
   Generator: idea + use (shirt print, sticker, ad, mockup, video, logo, poster) + style + colors + layout -> 3 pro prompts + negative prompt.
   Extractor: any picture (selected art, the design, an upload) -> subject (on-device image recognition), colors, style and layout
              measured in the browser -> a prompt that recreates it. Free: no keys, the picture never leaves the computer
              (only the measured words go to the text AI).
   "Use in ✨ AI art" puts the prompt straight into the Studio's AI art box. Works with window.TTSTUDIO_API only. */
(function(){
'use strict';
function boot(){
  var A = window.TTSTUDIO_API, tabs = document.getElementById('ltabs');
  if (!A || !A.canvas || !tabs) return setTimeout(boot, 250);
  if (tabs.dataset.cfp2) return; tabs.dataset.cfp2 = '1';
  var canvas = A.canvas, $ = function(id){ return document.getElementById(id); };
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function say(m, e){ try { A.status(m, e); } catch(x){} }
  var host = ($('p-up') || $('p-text')).parentNode;
  var tb = document.createElement('button'); tb.dataset.p = 'cfl'; tb.setAttribute('aria-pressed', 'false'); tb.textContent = '🪄 Prompt Lab'; tabs.appendChild(tb);
  var P = document.createElement('div'); P.id = 'p-cfl'; P.hidden = true; P.className = 'cf-pane'; host.appendChild(P);
  var css = document.createElement('style');
  css.textContent = '#p-cfl details{border:1px solid #efe6d8;border-radius:12px;margin:0 0 10px;background:#fff}#p-cfl summary{cursor:pointer;padding:11px 12px;font-weight:800;font-size:14px;list-style:none}#p-cfl summary::-webkit-details-marker{display:none}#p-cfl summary:after{content:"▾";float:right;color:#C9A24E}#p-cfl details>div{padding:0 12px 12px}' +
    '#p-cfl .pl-chips{display:flex;flex-wrap:wrap;gap:5px;margin:4px 0 8px}#p-cfl .pl-chips button{border:1px solid #C9A24E;background:#fff;color:#1C1815;border-radius:999px;padding:4px 9px;font-size:11.5px;font-weight:700;cursor:pointer}#p-cfl .pl-chips button[aria-pressed=true]{background:#C9A24E}' +
    '#p-cfl .pl-out{display:flex;flex-direction:column;gap:8px;margin-top:8px}#p-cfl .pl-card{border:1px solid #efe6d8;border-radius:10px;background:#faf7f2;padding:8px}#p-cfl .pl-card p{margin:0 0 6px;font:13px/1.45 system-ui;color:#1C1815;white-space:pre-wrap}#p-cfl .pl-card b{font-size:11px;letter-spacing:.06em;color:#8a7c66;text-transform:uppercase}' +
    '#p-cfl .pl-row{display:flex;gap:6px;flex-wrap:wrap}#p-cfl .pl-row>*{flex:1 1 auto}#p-cfl .pl-sw{display:flex;gap:4px;margin:6px 0}#p-cfl .pl-sw i{flex:1;height:26px;border-radius:6px;border:1px solid #0002;display:block}#p-cfl .cm-gold{background:#C9A24E!important;color:#1C1815!important;font-weight:800}#p-cfl .pl-prev{max-width:100%;max-height:180px;display:block;margin:6px auto;border-radius:8px;background:repeating-conic-gradient(#eee 0 25%,#fff 0 50%) 0 0/16px 16px}';
  document.head.appendChild(css);

  var USES = {
    shirt:  ['👕 Shirt print', 'isolated single graphic for a t-shirt print, centered, clean edges, high contrast, bold readable shapes, limited color palette, plain solid background for easy removal, no mockup, no shirt, no frame, print-ready, crisp detail at 300 DPI', 'shirt, t-shirt, mockup, model, person wearing, frame, border, watermark, signature, blurry, low resolution, jpeg artifacts, noisy background, cropped, cut off, text, letters, words'],
    sticker:['🏷 Sticker / cut file', 'die-cut sticker design, single centered subject, thick clean outline, flat vector shapes, bold colors, plain white background, no shadows outside the outline', 'photo, realistic background, multiple subjects, thin lines, gradient background, shadow, text, watermark, blurry'],
    ad:     ['📣 Social ad photo', 'scroll-stopping social media ad image, strong focal point, dramatic lighting, shallow depth of field, rich color grading, room for a headline at the top, vertical-friendly composition, ultra detailed, professional advertising photography', 'text, watermark, logo, distorted hands, extra fingers, deformed faces, blurry, low quality, cluttered'],
    mockup: ['🖼 Mockup scene', 'lifestyle product photo scene for an apparel mockup, folded or flat-lay garment area left blank, natural window light, styled props, wood or linen surface, editorial e-commerce photography, sharp focus', 'text, watermark, logos, printed designs on the garment, people, hands, clutter, blurry'],
    video:  ['🎬 Video scene', 'cinematic video still, wide establishing shot, film grain, anamorphic lens, volumetric light, dramatic atmosphere, consistent color grade, 16:9', 'text, subtitles, watermark, logo, cartoonish, low detail, blurry, distorted'],
    logo:   ['⚜ Logo / emblem', 'minimal premium emblem logo, centered symbol, clean geometric lines, balanced negative space, flat vector, two-color, works in one color, timeless brand mark', 'photo, realistic, gradient mess, 3D clutter, tiny details, text, letters, watermark, mockup'],
    poster: ['📰 Poster / flyer art', 'bold poster artwork, strong composition, dramatic perspective, high impact color, textured print look, space for a title, gallery quality illustration', 'watermark, signature, blurry, low quality, cluttered, cropped subject']
  };
  var STYLES = ['bold vector','vintage engraving','woodcut','line art','watercolor','oil painting','stained glass','graffiti street art','retro 70s','80s synthwave','grunge distressed','minimalist','3D render','photoreal','cinematic','anime','comic book','pop art','chalk / hand-drawn','gold foil luxury','tattoo flash','renaissance','paper cut'];
  var COLORS = [['brand','Brand: black, gold & cream'],['full','Full color'],['gold','Gold & black'],['mono','One color (screen-print look)'],['bw','Black & white'],['pastel','Soft pastel'],['earth','Earth tones'],['neon','Neon']];
  var LAYOUTS = [['emblem','Centered emblem'],['badge','Circle badge'],['scene','Full scene'],['portrait','Portrait'],['type','Art + space for words'],['pattern','All-over pattern']];
  var G = {use:'shirt', style:'bold vector', col:'brand', lay:'emblem'};
  var COLTXT = {brand:'palette of deep black, rich metallic gold and warm cream', full:'vibrant full color', gold:'gold and black only', mono:'single ink color, screen-print style', bw:'black and white only, high contrast', pastel:'soft pastel palette', earth:'earth tones, warm browns and olive', neon:'glowing neon colors on dark'};
  var LAYTXT = {emblem:'centered emblem composition', badge:'circular badge composition with a ring border', scene:'full illustrated scene', portrait:'portrait composition, head and shoulders', type:'illustration with empty space reserved below for typography', pattern:'seamless repeating all-over pattern, tileable'};

  function chips(id, list, cur){ return '<div class="pl-chips" id="' + id + '">' + list.map(function(x){ var k = Array.isArray(x) ? x[0] : x, l = Array.isArray(x) ? x[1] : x; return '<button type="button" data-v="' + esc(k) + '" aria-pressed="' + (k === cur) + '">' + esc(l) + '</button>'; }).join('') + '</div>'; }
  function build(){
    if (P.dataset.ready) return; P.dataset.ready = '1';
    P.innerHTML = '<h3>🪄 Prompt Lab <span class="cf-note">pro prompts for any AI art tool</span></h3>' +
      '<details open><summary>✨ Prompt generator</summary><div>' +
        '<label class="f">Your idea</label><input type="text" id="plIdea" maxlength="160" placeholder="e.g. a lion wearing a crown, praying hands with sunrise, king chess piece">' +
        '<label class="f">What is it for?</label>' + chips('plUse', Object.keys(USES).map(function(k){ return [k, USES[k][0]]; }), G.use) +
        '<label class="f">Style</label>' + chips('plSty', STYLES, G.style) +
        '<label class="f">Colors</label>' + chips('plCol', COLORS, G.col) +
        '<label class="f">Layout</label>' + chips('plLay', LAYOUTS, G.lay) +
        '<label class="f">Extra details (optional)</label><input type="text" id="plExtra" maxlength="160" placeholder="e.g. roaring, laurel wreath, light rays, Psalm 23 mood">' +
        '<div class="pl-row"><button type="button" class="btn gold" id="plGo">🪄 Write 3 pro prompts</button><button type="button" class="btn" id="plRand">🎲 Surprise me</button></div>' +
        '<div class="pl-out" id="plOut"></div></div></details>' +
      '<details open><summary>🔍 Prompt extractor (picture → prompt)</summary><div>' +
        '<div class="pl-row"><button type="button" class="btn sm" id="plXSel">Use selected art</button><button type="button" class="btn sm" id="plXDes">Use my design</button><label class="btn sm" style="cursor:pointer;text-align:center">Upload picture<input type="file" id="plXUp" accept="image/*" hidden></label></div>' +
        '<img class="pl-prev" id="plXImg" hidden alt=""><div class="pl-sw" id="plXSw"></div>' +
        '<label class="f">Tell me what it is (optional, makes it exact)</label><input type="text" id="plXHint" maxlength="120" placeholder="e.g. a lion head with a crown">' +
        '<button type="button" class="btn gold full" id="plXGo" disabled>🔍 Extract the prompt</button><div class="pl-out" id="plXOut"></div>' +
        '<p class="cf-note">Your picture is studied on this computer. Only the words describing it go to the AI writer.</p></div></details>';
    ['plUse','plSty','plCol','plLay'].forEach(function(id){ $(id).addEventListener('click', function(e){ var b = e.target.closest('button[data-v]'); if (!b) return; this.querySelectorAll('button').forEach(function(x){ x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); G[{plUse:'use', plSty:'style', plCol:'col', plLay:'lay'}[id]] = b.dataset.v; }); });
    $('plGo').onclick = generate; $('plRand').onclick = surprise;
    $('plXSel').onclick = function(){ var o = canvas.getActiveObject(); if (!o) { say('Select a picture or art on your design first.', true); return; } setX(o.toCanvasElement({multiplier: 1})); };
    $('plXDes').onclick = function(){ if (!canvas.getObjects().length) { say('Your design is empty.', true); return; } setX(A.exportCanvas(100)); };
    $('plXUp').onchange = function(){ var f = this.files && this.files[0]; this.value = ''; if (!f) return; var im = new Image(); im.onload = function(){ var c = document.createElement('canvas'), s = Math.min(1, 1024 / Math.max(im.width, im.height)); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); setX(c); }; im.src = URL.createObjectURL(f); };
    $('plXGo').onclick = extract;
    P.addEventListener('click', function(e){
      var b = e.target.closest('[data-cp]'); if (b) { var t = b.closest('.pl-card').querySelector('p').textContent; try { navigator.clipboard.writeText(t); } catch(x){} say('Prompt copied. Paste it into any AI art tool.'); return; }
      b = e.target.closest('[data-use]'); if (b) { useInAI(b.closest('.pl-card').querySelector('p').textContent); return; }
      b = e.target.closest('[data-var]'); if (b) { $('plIdea').value = b.closest('.pl-card').querySelector('p').textContent.split(',').slice(0, 2).join(','); P.querySelector('details').open = true; generate(); return; }
    });
  }
  function useInAI(t){ var ta = $('aiPrompt'), aiTab = tabs.querySelector('[data-p="ai"]'); if (!ta || !aiTab) { try { navigator.clipboard.writeText(t); } catch(x){} say('Copied. Paste it into ✨ AI art.'); return; } aiTab.click(); ta.value = t; ta.dispatchEvent(new Event('input', {bubbles: true})); ta.focus(); say('Prompt is in ✨ AI art. Tap Generate.'); }
  function cards(box, list, neg){
    box.innerHTML = list.map(function(p, i){ return '<div class="pl-card"><b>Prompt ' + (i + 1) + '</b><p>' + esc(p) + '</p><div class="pl-row"><button type="button" class="btn sm cm-gold" data-use="1">Use in ✨ AI art</button><button type="button" class="btn sm" data-cp="1">📋 Copy</button><button type="button" class="btn sm" data-var="1">🔁 Variations</button></div></div>'; }).join('') +
      (neg ? '<div class="pl-card"><b>Negative prompt (paste in “avoid” / negative box)</b><p>' + esc(neg) + '</p><div class="pl-row"><button type="button" class="btn sm" data-cp="1">📋 Copy</button></div></div>' : '');
  }
  function ask(sys, user, tries){
    tries = tries == null ? 2 : tries;
    return ask1(sys, user).then(function(t){ if (!t || !/[\[{]/.test(t)) throw new Error('empty'); return t; }).catch(function(e){ if (tries > 0) return new Promise(function(ok){ setTimeout(ok, 1200); }).then(function(){ return ask(sys, user, tries - 1); }); throw e; });
  }
  function ask1(sys, user){
    return fetch('https://text.pollinations.ai/openai', {method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({model:'openai', messages:[{role:'system', content: sys}, {role:'user', content: user}]})})
      .then(function(r){ return r.json(); }).then(function(j){ return ((j.choices || [])[0] || {}).message.content || ''; });
  }
  var SYS = 'You are a world-class AI art director who writes prompts for Midjourney, DALL-E, Ideogram, Leonardo, Flux and Stable Diffusion. Write vivid, specific, comma-separated prompts: subject first, then action/pose, setting, art style and medium, artist-grade technique words, color palette, lighting, composition/camera, detail and quality tags. 45-80 words each. No brand names, no copyrighted characters, no real people, no text in the image unless asked. Reply ONLY with JSON.';
  function local(idea, extra){
    var u = USES[G.use], base = [idea, extra].filter(Boolean).join(', ');
    var tails = [
      G.style + ' style, ' + COLTXT[G.col] + ', ' + LAYTXT[G.lay] + ', ' + u[1],
      'masterful ' + G.style + ' artwork, intricate detail, dramatic lighting, ' + COLTXT[G.col] + ', ' + LAYTXT[G.lay] + ', ' + u[1],
      'premium ' + G.style + ' illustration, strong silhouette, rich texture, ' + COLTXT[G.col] + ', ' + LAYTXT[G.lay] + ', ' + u[1]
    ];
    return {prompts: tails.map(function(t){ return base + ', ' + t; }), negative: u[2]};
  }
  function generate(){
    var idea = ($('plIdea').value || '').trim(), extra = ($('plExtra').value || '').trim(); if (!idea) { say('Type your idea first, or tap 🎲 Surprise me.', true); return; }
    var box = $('plOut'), u = USES[G.use]; box.innerHTML = '<p class="cf-note">Writing pro prompts…</p>';
    var brief = 'Idea: ' + idea + (extra ? '. Extra: ' + extra : '') + '. Use: ' + u[0].replace(/^\S+\s/, '') + ' (' + u[1] + '). Style: ' + G.style + '. Colors: ' + COLTXT[G.col] + '. Layout: ' + LAYTXT[G.lay] + '. Write 3 different strong prompts (vary the angle, mood and detail) and one negative prompt. JSON: {"prompts":["...","...","..."],"negative":"..."}';
    ask(SYS, brief).then(function(t){ var m = t.match(/\{[\s\S]*\}/); var j = JSON.parse(m ? m[0] : t); if (!j.prompts || !j.prompts.length) throw 0; cards(box, j.prompts.slice(0, 3), [u[2], j.negative].filter(Boolean).join(', ')); say('3 pro prompts ready. Tap “Use in ✨ AI art” or copy to Midjourney, Ideogram, Leonardo…'); })
      .catch(function(){ var l = local(idea, extra); cards(box, l.prompts, l.negative); say('The AI writer is busy, so I built 3 strong prompts from your choices.'); });
  }
  var SURPRISE = ['a lion wearing a jeweled crown, roaring','praying hands with sunrise rays','a king chess piece with a cracked marble texture','a dove carrying an olive branch over mountains','an eagle rising from flames','a crown of thorns turning into a gold crown','a vintage microphone with angel wings','a basketball on fire with a halo','a mother holding a child under a starry sky','a cross on a hill with a dramatic storm breaking into light'];
  function surprise(){ $('plIdea').value = SURPRISE[Math.floor(Math.random() * SURPRISE.length)]; var st = P.querySelectorAll('#plSty button'); st[Math.floor(Math.random() * st.length)].click(); generate(); }

  /* ---------- extractor ---------- */
  var XC = null;
  function setX(c){ XC = c; var im = $('plXImg'); im.src = c.toDataURL('image/png'); im.hidden = false; $('plXGo').disabled = false; var pal = palette(c); $('plXSw').innerHTML = pal.map(function(p){ return '<i title="' + p.hex + ' ' + p.name + '" style="background:' + p.hex + '"></i>'; }).join(''); $('plXOut').innerHTML = ''; }
  var NAMED = [['black',0,0,0],['charcoal',54,54,54],['gray',128,128,128],['silver',192,192,192],['white',255,255,255],['cream',243,236,223],['gold',201,162,78],['yellow',245,205,40],['orange',240,130,30],['red',200,30,40],['crimson',150,20,40],['maroon',110,20,30],['pink',236,110,170],['purple',120,60,160],['navy',20,40,90],['blue',40,90,210],['sky blue',120,180,230],['teal',20,140,140],['green',40,140,60],['olive',110,120,50],['brown',110,70,40],['tan',200,160,110]];
  function cname(r, g, b){ var best = '', d = 1e9; NAMED.forEach(function(n){ var e = (r - n[1]) * (r - n[1]) * .3 + (g - n[2]) * (g - n[2]) * .59 + (b - n[3]) * (b - n[3]) * .11; if (e < d) { d = e; best = n[0]; } }); return best; }
  function hex(r, g, b){ return '#' + [r, g, b].map(function(x){ return ('0' + Math.round(x).toString(16)).slice(-2); }).join(''); }
  function sample(c){ var s = Math.min(1, 160 / Math.max(c.width, c.height)), w = Math.max(1, Math.round(c.width * s)), h = Math.max(1, Math.round(c.height * s)), t = document.createElement('canvas'); t.width = w; t.height = h; var g = t.getContext('2d'); g.drawImage(c, 0, 0, w, h); return {w: w, h: h, d: g.getImageData(0, 0, w, h).data}; }
  function palette(c){
    var S = sample(c), d = S.d, bins = {};
    for (var i = 0; i < d.length; i += 4) { if (d[i + 3] < 128) continue; var k = (d[i] >> 5) + ',' + (d[i + 1] >> 5) + ',' + (d[i + 2] >> 5); var bn = bins[k] || (bins[k] = [0, 0, 0, 0]); bn[0] += d[i]; bn[1] += d[i + 1]; bn[2] += d[i + 2]; bn[3]++; }
    var arr = Object.keys(bins).map(function(k){ var b = bins[k]; return {r: b[0] / b[3], g: b[1] / b[3], b: b[2] / b[3], n: b[3]}; }).sort(function(a, b){ return b.n - a.n; });
    var out = []; arr.forEach(function(x){ if (out.length >= 5) return; if (out.some(function(y){ return Math.abs(y.r - x.r) + Math.abs(y.g - x.g) + Math.abs(y.b - x.b) < 60; })) return; out.push(x); });
    var tot = arr.reduce(function(a, x){ return a + x.n; }, 0) || 1;
    var seen = {}; return out.map(function(x){ return {hex: hex(x.r, x.g, x.b), name: cname(x.r, x.g, x.b), pct: Math.round(x.n / tot * 100)}; }).filter(function(p){ if (p.pct < 3 || seen[p.name]) return false; seen[p.name] = 1; return true; });
  }
  function traits(c){
    var S = sample(c), d = S.d, w = S.w, h = S.h, n = 0, transp = 0, sat = 0, uniq = {}, edges = 0, lum = 0;
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) { var i = (y * w + x) * 4; if (d[i + 3] < 128) { transp++; continue; } n++; var r = d[i], g = d[i + 1], b = d[i + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b); sat += mx ? (mx - mn) / mx : 0; lum += (r * .3 + g * .59 + b * .11); uniq[(r >> 3) + ',' + (g >> 3) + ',' + (b >> 3)] = 1; if (x + 1 < w) { var j = i + 4; if (Math.abs(r - d[j]) + Math.abs(g - d[j + 1]) + Math.abs(b - d[j + 2]) > 90) edges++; } }
    n = n || 1; var u = Object.keys(uniq).length, ar = c.width / c.height;
    var style = u < 40 ? 'flat vector graphic with a very limited palette' : u < 160 ? 'bold illustration with clean shapes and few colors' : u < 600 ? 'detailed illustration with shading' : 'rich, photographic or painterly image with many tones';
    var line = edges / n > .22 ? 'strong line work and outlines' : edges / n > .1 ? 'defined edges' : 'soft edges and smooth blends';
    return {style: style, line: line, transparent: transp / (w * h) > .25, saturation: sat / n > .45 ? 'vivid, saturated colors' : sat / n > .2 ? 'balanced color' : 'muted, low-saturation color', light: lum / n > 170 ? 'bright, high-key' : lum / n < 70 ? 'dark, moody, low-key' : 'mid-tone', aspect: ar > 1.25 ? 'landscape' : ar < .8 ? 'portrait/vertical' : 'square'};
  }
  var NET = null;
  function lib(src){ return new Promise(function(ok, no){ var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); }
  function classify(c){
    if (!NET) NET = (window.tf ? Promise.resolve() : lib('https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js'))
      .then(function(){ return window.mobilenet ? 0 : lib('https://cdn.jsdelivr.net/npm/@tensorflow-models/mobilenet@2.1.1/dist/mobilenet.min.js'); })
      .then(function(){ return window.mobilenet.load({version: 2, alpha: 1}); });
    return NET.then(function(net){ var t = document.createElement('canvas'); t.width = t.height = 224; var g = t.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 224, 224); var s = Math.min(224 / c.width, 224 / c.height); g.drawImage(c, (224 - c.width * s) / 2, (224 - c.height * s) / 2, c.width * s, c.height * s); return net.classify(t, 3); })
      .then(function(r){ return r.filter(function(x){ return x.probability > .45; }).slice(0, 2).map(function(x){ return x.className.split(',')[0]; }); }).catch(function(){ return []; });
  }
  function extract(){
    if (!XC) return; var box = $('plXOut'); box.innerHTML = '<p class="cf-note">Studying the picture… (the first time takes a few seconds)</p>';
    var hint = ($('plXHint').value || '').trim(), pal = palette(XC), tr = traits(XC);
    var photoLike = /photographic|detailed illustration/.test(tr.style);
    (hint || !photoLike ? Promise.resolve([]) : classify(XC)).then(function(labels){
      if (!hint && !labels.length) {
        box.innerHTML = '<div class="pl-card"><b>Almost there</b><p>I can see the style (' + esc(tr.style) + ') and colors (' + esc(pal.map(function(p){ return p.name; }).join(', ')) + '). Type what the picture shows in the box above (for example “lion with a crown”) and tap Extract again for an exact prompt.</p></div>';
        var h = $('plXHint'); h.focus(); h.style.outline = '3px solid #C9A24E'; setTimeout(function(){ h.style.outline = ''; }, 2500);
        say('Tell me what the picture shows (2–3 words), then tap Extract.'); return;
      }
      var subj = hint || (labels.length ? labels.join(' / ') : 'the main subject');
      var colors = pal.map(function(p){ return p.name + ' (' + p.hex + ')'; }).join(', ');
      var facts = 'Subject: ' + subj + (hint ? '' : ' (guessed by image recognition, may be approximate)') + '. Colors: ' + colors + '. Look: ' + tr.style + ', ' + tr.line + ', ' + tr.saturation + ', ' + tr.light + ' lighting. Format: ' + tr.aspect + (tr.transparent ? ', isolated on a transparent background (print graphic)' : '') + '.';
      return ask(SYS, 'Write a prompt that would recreate an image with these measured facts, plus 2 creative variations, and a negative prompt. ' + facts + ' JSON: {"prompt":"...","variations":["...","..."],"negative":"..."}').then(function(t){
        var m = t.match(/\{[\s\S]*\}/); var j = JSON.parse(m ? m[0] : t); if (!j.prompt) throw 0;
        cards(box, [j.prompt].concat(j.variations || []).slice(0, 3), j.negative);
        box.insertAdjacentHTML('afterbegin', '<p class="cf-note">Found: <b>' + esc(subj) + '</b> · ' + esc(tr.style) + ' · ' + esc(pal.map(function(p){ return p.name; }).join(', ')) + (hint ? '' : '. Not right? Type what it is above and extract again.') + '</p>');
        say('Prompt extracted. Use it in ✨ AI art or any AI tool.');
      }).catch(function(){
        var p = subj + ', ' + tr.style + ', ' + tr.line + ', ' + tr.saturation + ', color palette of ' + pal.map(function(p){ return p.name; }).join(', ') + ', ' + tr.light + ' lighting, ' + tr.aspect + ' composition' + (tr.transparent ? ', isolated on plain background, print-ready graphic' : '') + ', highly detailed, professional quality';
        cards(box, [p], 'watermark, text, blurry, low quality, jpeg artifacts');
        say('The AI writer is busy, so I built the prompt straight from the picture.');
      });
    });
  }
  tabs.addEventListener('click', function(e){ var b = e.target.closest('button[data-p]'); if (b && b.dataset.p === 'cfl') build(); });
  window.TTPROMPTLAB = {generate: generate, extract: extract};
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
