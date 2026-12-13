/* Print Studio add-ons (Oct 2026)
   1. AI upscale (real detail, 2x or 4x) and AI background removal for photos. Both run in this browser:
      no upload, no cost, no API key. Tools load the first time you use them (about 3 MB for upscale, 15 MB for background).
   2. Mockup -> "Use on a group page": sends the mockup to the Command Center's Fundraisers tab.
   3. Team roster from an order: the Command Center fills the "Team names & numbers" box. */
(function(){
'use strict';
var A = window.TTSTUDIO_API; if (!A) return;
var $ = function(id){ return document.getElementById(id); };
var V = 'vendor/ai/';
function load(src){ return new Promise(function(res, rej){ var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = function(){ rej(new Error('could not load ' + src)); }; document.head.appendChild(s); }); }
var tfP = null, upP = {}, ortP = null, segP = null, BUSY = false;
function tfReady(){ return tfP || (tfP = load(V + 'tf.min.js').then(function(){ return load(V + 'upscaler.min.js'); }).then(function(){ return load(V + 'esrgan/esrgan-slim.min.js'); })
  .then(function(){ return tf.ready().then(function(){ return tf.getBackend(); }); })); }
function upscaler(scale){ return upP[scale] || (upP[scale] = tfReady().then(function(){ var def = Object.assign({}, ESRGANSlim['x' + scale], {path: V + 'esrgan/x' + scale + '/model.json'}); return new Upscaler({model: def}); })); }
function ortReady(){ return ortP || (ortP = load(V + 'ort/ort.wasm.min.js').then(function(){ ort.env.wasm.wasmPaths = V + 'ort/'; ort.env.wasm.numThreads = 1; ort.env.wasm.simd = true; return ort; })); }
function segmenter(){ return segP || (segP = ortReady().then(function(){ return ort.InferenceSession.create(V + 'u2netp.onnx', {executionProviders: ['wasm']}); })); }
function canvasOf(el){ var c = A.mk(el.width, el.height); c.getContext('2d').drawImage(el, 0, 0); return c; }
function say(t, bad){ A.status(t, bad); var s = $('aiSt'); if (s){ s.textContent = t; s.style.color = bad ? '#B91C1C' : ''; } }

/* ---------- AI upscale: ESRGAN for color, smooth resize for the transparency ---------- */
function aiUpscale(){
  var o = A.selImg(); if (!o || BUSY) return; var src = o._element, W = src.width, H = src.height, big = Math.max(W, H);
  var scale = big * 4 <= 6000 ? 4 : big * 2 <= 6000 ? 2 : 0;
  if (!scale){ say('This image is already big (' + W + ' × ' + H + ' px). Make it smaller on the shirt instead of upscaling.', true); return; }
  if (W * H > 1600 * 1600){ say('This image is large. AI upscale works best on images under 1600 px. Use 2× upscale instead.', true); return; }
  BUSY = true; say('Loading the AI upscaler (first time takes a few seconds)…');
  upscaler(scale).then(function(up){
    say('Upscaling ' + scale + '× with AI… 0%');
    var c = canvasOf(src);
    return up.upscale(c, {output: 'tensor', patchSize: 64, padding: 6, progress: function(p){ say('Upscaling ' + scale + '× with AI… ' + Math.round(p * 100) + '%'); }}).then(function(t){
      var out = A.mk(W * scale, H * scale), clipped = tf.tidy(function(){ return t.clipByValue(0, 255).cast('int32'); });
      return tf.browser.toPixels(clipped, out).then(function(){ t.dispose(); clipped.dispose(); return out; });
    }).then(function(out){
      // keep the original transparency, resized smoothly
      var a = A.mk(out.width, out.height), g = a.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, out.width, out.height);
      var ad = g.getImageData(0, 0, a.width, a.height).data, og = out.getContext('2d'), od = og.getImageData(0, 0, out.width, out.height);
      for (var i = 3; i < od.data.length; i += 4) od.data[i] = ad[i];
      og.putImageData(od, 0, 0);
      A.swap(o, out, {k: 1 / scale});
      say('AI upscale ' + scale + '× done: ' + out.width + ' × ' + out.height + ' px. Undo if you don’t like it.');
    });
  }).catch(function(e){ say('AI upscale could not run here (' + e.message + '). Use the 2× upscale button instead.', true); }).then(function(){ BUSY = false; });
}

/* ---------- AI background removal (U2-Net small) ---------- */
function aiRemoveBg(){
  var o = A.selImg(); if (!o || BUSY) return; var src = o._element, W = src.width, H = src.height, S = 320;
  BUSY = true; say('Loading the AI background tool (first time takes 10–20 seconds)…');
  segmenter().then(function(sess){
    say('Finding the subject…');
    var c = A.mk(S, S), g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, S, S); g.drawImage(src, 0, 0, S, S);
    var px = g.getImageData(0, 0, S, S).data, input = new Float32Array(3 * S * S), mean = [0.485, 0.456, 0.406], sd = [0.229, 0.224, 0.225];
    for (var i = 0; i < S * S; i++) for (var ch = 0; ch < 3; ch++) input[ch * S * S + i] = (px[i * 4 + ch] / 255 - mean[ch]) / sd[ch];
    var feeds = {}; feeds[sess.inputNames[0]] = new ort.Tensor('float32', input, [1, 3, S, S]);
    return sess.run(feeds).then(function(r){
      var m = r[sess.outputNames[0]].data, lo = Infinity, hi = -Infinity;
      for (var j = 0; j < m.length; j++){ if (m[j] < lo) lo = m[j]; if (m[j] > hi) hi = m[j]; }
      var mc = A.mk(S, S), mg = mc.getContext('2d'), md = mg.createImageData(S, S);
      for (var k = 0; k < S * S; k++){ var v = (m[k] - lo) / ((hi - lo) || 1); v = Math.max(0, Math.min(1, (v - 0.12) / 0.76)); md.data[k * 4 + 3] = Math.round(v * 255); }
      mg.putImageData(md, 0, 0);
      var big = A.mk(W, H), bg = big.getContext('2d'); bg.imageSmoothingEnabled = true; bg.imageSmoothingQuality = 'high'; bg.drawImage(mc, 0, 0, W, H);
      var mask = bg.getImageData(0, 0, W, H).data, out = canvasOf(src), og = out.getContext('2d'), od = og.getImageData(0, 0, W, H), kept = 0;
      for (var p = 3; p < od.data.length; p += 4){ od.data[p] = Math.round(od.data[p] * mask[p] / 255); if (od.data[p] > 128) kept++; }
      if (kept < W * H * 0.01){ say('The AI could not find a clear subject. Try Auto, or click a color to remove.', true); return; }
      og.putImageData(od, 0, 0);
      A.swap(o, out, {k: 1});
      say('Background removed. Use the Eraser / Restore brush to touch up edges. Undo if you don’t like it.');
    });
  }).catch(function(e){ say('AI background removal could not run here (' + e.message + '). Use Auto or the color picker instead.', true); }).then(function(){ BUSY = false; });
}

/* add the AI box to the image tools whenever an image is selected */
var pb = $('propBody');
function inject(){
  if (!pb || $('aiBox') || !pb.querySelector('[data-t="up"]')) return;
  var d = document.createElement('div'); d.className = 'sect'; d.id = 'aiBox';
  d.innerHTML = '<b>✨ AI tools</b> <span class="hint">run free in this browser</span><div class="grid2" style="margin-top:6px"><button class="btn sm gold" id="aiUp">✨ AI upscale (real detail)</button><button class="btn sm gold" id="aiBg">✨ AI remove background</button></div>' +
    '<div class="hint" style="margin-top:4px">Upscale fixes blurry or small customer art for 300 DPI printing. Background removal is for photos and busy backgrounds; use Auto for plain ones.</div><div class="hint" id="aiSt" role="status"></div>';
  var first = pb.querySelector('.sect'); if (first) pb.insertBefore(d, first); else pb.appendChild(d);
  $('aiUp').onclick = aiUpscale; $('aiBg').onclick = aiRemoveBg;
}
if (pb) new MutationObserver(inject).observe(pb, {childList: true, subtree: true});

/* ---------- mockup -> group / fundraiser page ---------- */
var P = null; try { P = parent !== window ? parent : null; } catch(e){}
var dl = $('mkDl');
if (dl && P){
  var b = document.createElement('button'); b.className = 'btn sm dark'; b.id = 'mkGrp'; b.style.flex = '0 0 auto'; b.textContent = '🎉 Use on a group page';
  b.title = 'Start a fundraiser or group order page with this mockup';
  dl.parentNode.insertBefore(b, dl);
  b.onclick = function(){
    var c = $('mkC'), k = Math.min(1, 1400 / Math.max(c.width, c.height)), t = A.mk(Math.round(c.width * k), Math.round(c.height * k));
    t.getContext('2d').drawImage(c, 0, 0, t.width, t.height);
    var seg = function(id){ var x = document.querySelector('#' + id + ' [aria-pressed="true"]'); return x ? x.dataset.v : ''; };
    var meta = {g: seg('mkG'), color: seg('mkC2'), side: seg('mkS') || 'back'};
    try { if (P.TTGROW && P.TTGROW.fromStudio){ P.TTGROW.fromStudio(t.toDataURL('image/jpeg', 0.88), meta); return; } } catch(e){}
    say('Open Print Studio from the Command Center to use this on a group page.', true);
  };
}

/* ---------- roster from an order ---------- */
try { if (P && P.TTROSTER_IN){ var rl = $('rList'); if (rl){ rl.value = P.TTROSTER_IN; P.TTROSTER_IN = null; var rs = $('rSt'); if (rs) rs.textContent = 'Roster loaded from the order. Add a NAME and a NUMBER text layer, pick them above, then make the files.'; setTimeout(function(){ rl.scrollIntoView({block: 'center'}); }, 600); } } } catch(e){}
})();
