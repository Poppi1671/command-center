/* Urban Canvas Command Center: Store Builder.
   Build a new store from the shared template: details, artwork (generated word designs or uploaded graphics),
   private preview, publish, and a self-check. Everything goes through ../api/storebuilder.php. */
(function(){
var $ = function(id){ return document.getElementById(id); };
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function key(){ try { return sessionStorage.getItem('ttDesk') || ''; } catch(e){ return ''; } }
function api(q, body, form){
  var o = {headers:{'X-TT-Key':key()}};
  if (form){ o.method = 'POST'; o.body = form; }
  else if (body){ o.method = 'POST'; o.headers['Content-Type'] = 'application/json'; o.body = JSON.stringify(body); }
  return fetch('../api/storebuilder.php?' + q, o).then(function(r){ return r.text().then(function(t){ try { return JSON.parse(t); } catch(e){ return {error:'Server error (' + r.status + ').'}; } }); }).catch(function(){ return {error:'Network error.'}; });
}
var PN = {crew:'Crewneck', hood:'Hoodie', xhood:'Exclusive Hoodie (Tapstitch)', xcrew:'Exclusive Crewneck (Tapstitch)', xtee:'Exclusive Tee (Tapstitch)', xpant:'Exclusive Sweatpants (Tapstitch)', tee:'T-shirt', hat:'Dad hat', tote:'Tote', mug:'Mug', tum:'Tumbler', jog:'Joggers', sock:'Crew socks'};
var CN = {black:'Black', gray:'Heather gray', white:'White'};
var B = {place:-1, list:null, multistore:true, registry:{}, cur:null, busy:'', log:[], check:null, mode:'list'};
function blank(){ return {slug:'', name:'', tagline:'', sub:'', eyebrow:'', heroTitle:'', heroLine:'', style:'words', inkLight:'#F3ECDF', inkDark:'#1B1714', accent:'#C9A24E', contact:{email:'', phone:''}, products:Object.keys(PN), colors:['black','gray','white'], logo:'', hero:'', designs:[], domain:'', tag:'', heroSpots:[], layout:'clone'}; }
function slugify(s){ return String(s || '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40); }
function site(p){ return location.origin + p; }

/* ---------- PNG with 300 DPI stamp ---------- */
var CRC=(function(){var t=[];for(var n=0;n<256;n++){var c=n;for(var k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0;}return t})();
function crc(b){var c=0xFFFFFFFF;for(var i=0;i<b.length;i++)c=CRC[(c^b[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0;}
function withDpi(ab){ var src=new Uint8Array(ab), ch=new Uint8Array(21), dv=new DataView(ch.buffer);
  dv.setUint32(0,9); ch.set([112,72,89,115],4); dv.setUint32(8,11811); dv.setUint32(12,11811); ch[16]=1; dv.setUint32(17,crc(ch.subarray(4,17)));
  var out=new Uint8Array(src.length+21); out.set(src.subarray(0,33),0); out.set(ch,33); out.set(src.subarray(33),54); return out; }
function toBlob(c, dpi){ return new Promise(function(res){ c.toBlob(function(b){ if (!dpi) return res(b); b.arrayBuffer().then(function(ab){ res(new Blob([withDpi(ab)], {type:'image/png'})); }); }, 'image/png'); }); }

/* ---------- word designs (house style: WORD + reference line) ---------- */
var fontsReady = null;
function loadFonts(){
  if (fontsReady) return fontsReady;
  if (!document.querySelector('link[data-sbfont]')){ var l = document.createElement('link'); l.rel = 'stylesheet'; l.dataset.sbfont = '1'; l.href = 'https://fonts.googleapis.com/css2?family=Anton&family=Cinzel:wght@700&display=swap'; document.head.appendChild(l); }
  fontsReady = Promise.all([document.fonts.load('400 200px Anton'), document.fonts.load('700 80px Cinzel')]).catch(function(){});
  return fontsReady;
}
function drawWord(W, H, word, ref, ink, accent){
  var c = document.createElement('canvas'); c.width = W; c.height = H; var g = c.getContext('2d');
  var maxW = W * 0.92, size = H * 0.30;
  g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = ink;
  var lines = String(word).toUpperCase().split(/\s*\n\s*|\s{2,}/);
  if (lines.length === 1 && lines[0].length > 9 && lines[0].indexOf(' ') > 0){ var w = lines[0].split(' '), half = Math.ceil(w.length / 2); lines = [w.slice(0, half).join(' '), w.slice(half).join(' ')]; }
  g.font = '400 ' + size + 'px Anton';
  var widest = Math.max.apply(null, lines.map(function(l){ return g.measureText(l).width; }));
  if (widest > maxW) size = size * maxW / widest;
  size = Math.min(size, (H * 0.62) / lines.length);
  g.font = '400 ' + size + 'px Anton';
  var lh = size * 1.0, total = lines.length * lh, y0 = H * 0.46 - total / 2 + size * 0.85;
  lines.forEach(function(l, i){ g.fillText(l, W / 2, y0 + i * lh); });
  var below = y0 + (lines.length - 1) * lh + size * 0.22;
  g.fillStyle = accent; g.fillRect(W / 2 - W * 0.09, below, W * 0.18, Math.max(4, H * 0.006));
  if (ref){
    var rs = H * 0.055; g.font = '700 ' + rs + 'px Cinzel';
    var rw = g.measureText(String(ref).toUpperCase()).width; if (rw > maxW) { rs = rs * maxW / rw; g.font = '700 ' + rs + 'px Cinzel'; }
    g.fillStyle = accent; g.fillText(String(ref).toUpperCase(), W / 2, below + rs * 1.7);
  }
  // DTF: hard alpha edges
  var img = g.getImageData(0, 0, W, H), d = img.data; for (var i = 3; i < d.length; i += 4) d[i] = d[i] >= 128 ? 255 : 0; g.putImageData(img, 0, 0);
  return c;
}
/* Urban Canvas house renderer: borrows the exact drawing code + embedded fonts from print-files.html,
   so every store's designs look identical to the Urban Canvas verse shirts. */
var PF = null;
function pfLoad(){
  if (PF) return PF;
  PF = new Promise(function(res, rej){
    var f = document.createElement('iframe'); f.src = 'print-files.html?sb=' + Date.now(); f.setAttribute('aria-hidden', 'true'); f.tabIndex = -1;
    f.style.cssText = 'position:absolute;left:-9999px;top:0;width:900px;height:700px;border:0;visibility:hidden';
    var t = setTimeout(function(){ rej(new Error('The design engine did not load. Reload the Command Center and try again.')); }, 30000);
    f.onload = function(){ var w = f.contentWindow, tries = 0;
      (function wait(){ if (!w.TTPF){ if (++tries > 100) return; return setTimeout(wait, 250); }
        Promise.all([w.document.fonts.load('100px TTAnton'), w.document.fonts.load('700 26px TTCinzel'), w.document.fonts.load('700 13px TTPoppins')]).then(function(){
          clearTimeout(t); res(w.TTPF); }, function(){ clearTimeout(t); rej(new Error('Design fonts did not load.')); }); })(); };
    document.body.appendChild(f);
  });
  PF.catch(function(){ PF = null; });
  return PF;
}
function isVerse(s){ return s.length <= 30 && /^\s*[1-3]?\s*[A-Za-z][A-Za-z. ]*\s+\d+:\d+/.test(s); }
// ink: 'dark' = cream + gold ink for dark shirts, 'light' = charcoal + gold for light shirts (same as Urban Canvas)
function ttRender(P, word, line, tag, ink, distress){
  var w = String(word).toUpperCase().replace(/\s+/g, ' ').trim(), l = String(line || '').trim();
  if (l && isVerse(l)) return P.full(w, l.toUpperCase(), ink, distress, true);
  if (!l) return P.fullQuote(w, '', tag, ink, distress, true);
  return P.fullQuote(w, l, String(tag || '').toUpperCase(), ink, distress);
}
function toJpg(c, q){ return new Promise(function(res){ c.toBlob(res, 'image/jpeg', q || .86); }); }
function webCard(src){ var W = 1200, H = 1600, c = document.createElement('canvas'); c.width = W; c.height = H; var g = c.getContext('2d');
  var k = Math.min(W * 0.96 / src.width, H * 0.62 / src.height), dw = src.width * k, dh = src.height * k;
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(src, (W - dw) / 2, H * 0.42 - dh / 2, dw, dh); return c; }
function shrink(img, max){ var k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); var g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, c.width, c.height); return c; }
function up(slug, name, blob, target){ var f = new FormData(); f.append('slug', slug); f.append('name', name); f.append('target', target || 'web'); f.append('f', blob, name); return api('a=asset', null, f).then(function(r){ if (r.error) throw new Error(r.error); return r; }); }

/* ---------- views ---------- */
function html(){
  if (B.list === null) return '<h2>Store Builder</h2><div class="empty">Loading…</div>';
  if (B.mode === 'edit' && B.cur) return editor();
  var h = '<h2>Store Builder</h2>';
  if (!B.multistore) h += '<div class="card alert red"><b>One-time step before a new store can take payments:</b> upload the multi-store checkout file (api/checkout.php) Claude prepared. Until then, previews work but new stores\' payments would be labeled Urban Canvas.</div>';
  h += '<div class="card"><p class="mute" style="margin-top:0">Every store gets the same setup as Urban Canvas: products, prices, cart, Stripe checkout, custom upload page, red instruction boxes, reviews and this Command Center. Only the name and the artwork change.</p><button class="btn" onclick="TTSB.newStore()">+ Build a new store</button> <button class="btn ghost" onclick="TTSB.rebuild()">Update all live stores to the latest design</button> <span class="mute" id="sbRb"></span></div>';
  h += '<div class="card"><div class="big">Your stores</div><table><tr><th>Store</th><th>Status</th><th class="r"></th></tr><tr><td><b>Urban Canvas</b><br><span class="mute">threadedtruthsapparelco.com</span></td><td><span class="pill st-shipped">live</span></td><td class="r"><a class="btn sm ghost" href="../" target="ttstore">Open</a></td></tr>' +
    (B.list.map(function(s){ var st = s.status === 'live' ? 'st-shipped' : s.status === 'offline' ? 'st-archived' : 'st-new';
      return '<tr><td><b>' + esc(s.name) + '</b><br><span class="mute">/' + esc(s.slug) + '/ · ' + s.designs + ' designs</span></td><td><span class="pill ' + st + '">' + esc(s.status) + '</span></td><td class="r">' +
        '<button class="btn sm" onclick="TTSB.edit(\'' + esc(s.slug) + '\')">Edit</button>' + (s.live ? '<a class="btn sm ghost" href="../' + esc(s.slug) + '/" target="ttstore">Open</a>' : '') + (s.preview ? '<a class="btn sm ghost" href="../' + esc(s.slug) + '/preview.html" target="ttstore">Preview</a>' : '') + '</td></tr>'; }).join('')) + '</table></div>';
  return h;
}
function field(id, label, val, ph, max){ return '<label class="mute">' + label + '<input id="' + id + '" value="' + esc(val) + '" placeholder="' + esc(ph || '') + '" maxlength="' + (max || 90) + '"></label>'; }
function editor(){
  var c = B.cur, isNew = !c._saved;
  var h = '<h2>' + (isNew ? 'Build a new store' : 'Edit ' + esc(c.name)) + '</h2><p><button class="btn sm ghost" onclick="TTSB.back()">← All stores</button></p>';
  h += '<div class="card"><div class="big">1 · Store details</div><div class="two">' + field('sbName', 'Store name', c.name, 'e.g. Say What You Want', 40) +
    '<label class="mute">Web folder (letters, numbers, dashes)<input id="sbSlug" value="' + esc(c.slug) + '" placeholder="say-what-you-want" maxlength="40"' + (isNew ? '' : ' disabled') + '></label></div>' +
    '<div class="two">' + field('sbTag', 'Tagline (one line)', c.tagline, 'Say it loud. Wear it proud.') + field('sbSub', 'Who it\'s for (one sentence)', c.sub, 'Bold, funny tees for people who speak their mind.', 200) + '</div>' +
    '<div class="two">' + field('sbHT', 'Hero headline (big words; last word turns gold)', c.heroTitle, 'Say what you want', 60) + field('sbHL', 'Hero line under the headline', c.heroLine, 'Pressed by hand in Florida and shipped in 1–2 business days.', 220) + '</div>' +
    '<div class="two">' + field('sbEmail', 'Contact email (optional)', c.contact.email, 'support@…', 80) + field('sbPhone', 'Contact phone (optional)', c.contact.phone, '', 30) + '</div>' +
    '<div class="two">' + field('sbDom', 'Store\'s own domain (optional, e.g. saywhatyouwantcustomtees.com)', c.domain || '', 'yourstore.com', 80) + field('sbTagLine', 'Line printed under every design (blank = store name)', c.tag || '', 'SAY WHAT YOU WANT', 30) + '</div>' +
    '<p class="mute" style="margin:10px 0 4px">Products</p><div class="chips">' + Object.keys(PN).map(function(k){ return '<label class="chip toggle"><input type="checkbox" class="sbP" value="' + k + '"' + (c.products.indexOf(k) > -1 ? ' checked' : '') + '> ' + PN[k] + '</label>'; }).join('') + '</div>' +
    '<p class="mute" style="margin:10px 0 4px">Shirt colors (mugs, tumblers and socks are always white)</p><div class="chips">' + Object.keys(CN).map(function(k){ return '<label class="chip toggle"><input type="checkbox" class="sbC" value="' + k + '"' + (c.colors.indexOf(k) > -1 ? ' checked' : '') + '> ' + CN[k] + '</label>'; }).join('') + '</div>' +
    '<div class="two" style="margin-top:10px"><label class="mute">Logo (transparent PNG, optional)<input type="file" id="sbLogo" accept="image/png,image/webp,image/jpeg"></label><label class="mute">Hero photo (optional: a photo of someone in a blank black crewneck; it is shrunk to a fast 1920 JPG)<input type="file" id="sbHero" accept="image/png,image/webp,image/jpeg"></label></div>' +
    '<p class="mute">' + (c.logo ? 'Logo: ' + esc(c.logo) + ' · ' : '') + (c.hero ? 'Hero: ' + esc(c.hero) : '') + '</p>' +
    '<button class="btn" onclick="TTSB.save()">Save details</button> <span class="mute" id="sbMsg"></span></div>';
  h += heroCard(c);
  h += '<div class="card"><div class="big">2 · Artwork</div>' + (c._saved ? '' : '<p class="err">Save the details first.</p>') +
    '<div class="chips" style="margin:8px 0"><label class="chip toggle"><input type="radio" name="sbStyle" value="words"' + (c.style !== 'graphics' ? ' checked' : '') + '> Word designs (house style, generated)</label><label class="chip toggle"><input type="radio" name="sbStyle" value="graphics"' + (c.style === 'graphics' ? ' checked' : '') + '> Upload my own graphics</label></div>' +
    '<div id="sbWords"' + (c.style === 'graphics' ? ' hidden' : '') + '><label class="mute">One design per line: WORD or PHRASE | reference line (optional)<textarea id="sbList" rows="6" placeholder="BOLD | Stay bold&#10;NO DAYS OFF | Grind season&#10;BLESSED | Psalm 118:24"></textarea></label><p class="mute" style="margin:4px 0">Designs are drawn exactly like the Urban Canvas verse shirts. A Bible reference prints as one spaced line; any other line prints as a quote with your store name underneath.</p><label class="mute" style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="sbReplace"' + (c.designs.length ? ' checked' : '') + '> Replace the current designs (uncheck to add to them)</label>' +
      '<div class="two"><label class="mute">Ink on dark shirts<input id="sbInkL" type="color" value="' + esc(c.inkLight) + '" style="height:42px"></label><label class="mute">Ink on light shirts<input id="sbInkD" type="color" value="' + esc(c.inkDark) + '" style="height:42px"></label></div>' +
      '<label class="mute">Accent (reference line)<input id="sbAcc" type="color" value="' + esc(c.accent) + '" style="height:42px;max-width:120px"></label>' +
      '<button class="btn"' + (c._saved ? '' : ' disabled') + ' onclick="TTSB.genWords()">Generate designs</button></div>' +
    '<div id="sbGraphics"' + (c.style === 'graphics' ? '' : ' hidden') + '><label class="mute">Design files (300 DPI transparent PNG recommended; file name becomes the design name)<input type="file" id="sbFiles" multiple accept="image/png,image/webp,image/jpeg"></label>' +
      '<button class="btn"' + (c._saved ? '' : ' disabled') + ' onclick="TTSB.upGraphics()">Upload designs</button></div>' +
    '<p class="mute" id="sbProg">' + esc(B.busy) + '</p>' +
    (c.designs.length ? '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:8px;margin-top:8px">' + c.designs.map(function(d, i){ return '<div style="background:#1B1714;border-radius:10px;padding:6px;color:#F5EBDA;text-align:center;font-size:12px"><img src="../' + esc(c.slug) + '/' + esc(d.light || d.dark) + '?v=' + (c.updated || 0) + '" alt="" style="width:100%;aspect-ratio:3/4;object-fit:contain"><b>' + esc(d.name) + '</b><br><button class="btn sm red" style="margin:4px 0 0" onclick="TTSB.del(' + i + ')">Remove</button></div>'; }).join('') + '</div>' : '<p class="mute">No designs yet.</p>') + '</div>';
  h += '<div class="card"><div class="big">3 · Preview, publish, check</div><p class="mute" style="margin-top:0">Preview is private (hidden from search engines). Publish puts the store live at <b>' + esc(location.host) + '/' + esc(c.slug || 'folder') + '/</b>, adds it to the store filter and Stores menu, and makes its Library folders.</p>' +
    '<button class="btn"' + (c._saved && c.designs.length ? '' : ' disabled') + ' onclick="TTSB.preview()">Make private preview</button>' +
    '<button class="btn"' + (c._saved && c.designs.length ? '' : ' disabled') + ' onclick="TTSB.publish()">Publish store</button>' +
    '<button class="btn ghost"' + (c.status === 'live' ? '' : ' disabled') + ' onclick="TTSB.check()">Run full check</button>' +
    (c.status === 'live' ? '<button class="btn ghost red" onclick="TTSB.offline()">Take offline</button>' : '') +
    '<div style="margin-top:8px"><button class="btn sm ghost"' + (c._saved ? '' : ' disabled') + ' onclick="TTSB.frames(\'preview\')">See preview on desktop + phone</button> <button class="btn sm ghost"' + (c.status === 'live' ? '' : ' disabled') + ' onclick="TTSB.frames(\'live\')">See live store on desktop + phone</button> <button class="btn sm ghost"' + (c.status === 'live' ? '' : ' disabled') + ' onclick="TTSB.versions()">Versions / undo</button> <button class="btn sm ghost"' + (c._saved && c.domain ? '' : ' disabled') + ' onclick="TTSB.domain()">Check my domain</button> <button class="btn sm ghost"' + (c._saved && c.designs.length ? '' : ' disabled') + ' onclick="TTSB.launch()">Launch pack</button></div>' +
    '<div id="sbOut">' + (B.check ? B.check : '') + '</div></div>';
  return h;
}
function rerender(){ var tb = document.querySelector('nav button[data-t="build"]'); if (!tb || tb.getAttribute('aria-pressed') !== 'true') return; var m = $('main'); if (m) { m.innerHTML = html(); bind(); } }
function bind(){
  [].forEach.call(document.querySelectorAll('input[name=sbStyle]'), function(r){ r.onchange = function(){ B.cur.style = this.value; $('sbWords').hidden = this.value !== 'words'; $('sbGraphics').hidden = this.value !== 'graphics'; }; });
  var n = $('sbName'), s = $('sbSlug'); if (n && s && !s.disabled) n.oninput = function(){ if (!s.dataset.touched) s.value = slugify(n.value); }, s.oninput = function(){ s.dataset.touched = '1'; };
}
function readForm(){
  var c = B.cur; if (!$('sbName')) return c;
  c.name = $('sbName').value.trim(); if (!$('sbSlug').disabled) c.slug = slugify($('sbSlug').value);
  c.tagline = $('sbTag').value.trim(); c.sub = $('sbSub').value.trim(); c.heroTitle = $('sbHT').value.trim(); c.heroLine = $('sbHL').value.trim();
  c.contact = {email:$('sbEmail').value.trim(), phone:$('sbPhone').value.trim()};
  if ($('sbDom')) { c.domain = $('sbDom').value.trim(); c.tag = $('sbTagLine').value.trim(); }
  c.products = [].map.call(document.querySelectorAll('.sbP:checked'), function(x){ return x.value; });
  c.colors = [].map.call(document.querySelectorAll('.sbC:checked'), function(x){ return x.value; });
  if ($('sbInkL')){ c.inkLight = $('sbInkL').value; c.inkDark = $('sbInkD').value; c.accent = $('sbAcc').value; }
  return c;
}
function persist(){ var c = B.cur; return api('a=save', c).then(function(r){ if (r.error) throw new Error(r.error); var keep = B.cur; B.cur = r.store; B.cur._saved = true; B.cur.style = keep.style; return r.store; }); }
function say(t, err){ var m = $('sbMsg') || $('sbProg'); if (m){ m.textContent = t; m.className = err ? 'err' : 'mute'; } }
function loadList(){ return api('a=list').then(function(r){ if (r.error){ B.list = []; return; } B.list = r.stores || []; B.multistore = !!r.multistore; B.registry = r.registry || {}; addStoreLinks(); }); }
function addStoreLinks(){ var m = $('stlm'); if (!m) return; [].forEach.call(m.querySelectorAll('a[data-sb]'), function(a){ a.remove(); }); (B.list || []).forEach(function(s){ if (!s.live) return; m.insertAdjacentHTML('beforeend', '<a data-sb="1" href="../' + esc(s.slug) + '/" target="ttstore" rel="noopener">' + esc(s.name) + ' store ↗</a><a data-sb="1" href="../' + esc(s.slug) + '/custom/" target="ttstore" rel="noopener">' + esc(s.name) + ': custom page ↗</a>'); }); }


function heroCard(c){
  var sp = c.heroSpots || [], d0 = c.designs[0], im = d0 ? '../' + c.slug + '/' + (d0.light || d0.dark) : '';
  var h = '<div class="card"><div class="big">Hero photo and live prints (like the Urban Canvas hero)</div>';
  if (!c._saved) return h + '<p class="mute">Save the details first, then add a hero photo above.</p></div>';
  if (!c.hero) return h + '<p class="mute" style="margin:4px 0">Upload a hero photo above (best: someone in a blank black or white crewneck, seen from the back or front) and press Save details. Then click the shirts on the photo to place the live print. The print changes with the headline word on the store.</p></div>';
  h += '<p class="mute" style="margin:4px 0">Click on a shirt in the photo to place a print there' + (B.place > -1 ? ' <b>(click to move print ' + (B.place + 1) + ')</b>' : '') + '. Up to 6 prints. Use the size slider and the ink button for each one.</p>';
  h += '<div id="sbHeroBox" style="position:relative;max-width:640px;line-height:0;cursor:crosshair;border-radius:10px;overflow:hidden" onclick="TTSB.heroClick(event)"><img src="../' + esc(c.slug) + '/' + esc(c.hero) + '?v=' + (c.updated || 0) + '" alt="" style="width:100%;display:block">' +
    sp.map(function(s, i){ return '<div style="position:absolute;left:' + (s[0] * 100) + '%;top:' + (s[1] * 100) + '%;width:' + (s[2] * 100) + '%;transform:translate(-50%,-50%);outline:2px dashed #C9A24E;pointer-events:none">' + (im ? '<img src="' + esc(im) + '" alt="" style="width:100%;display:block;opacity:.92">' : '') + '<span style="position:absolute;top:-8px;left:-8px;background:#C9A24E;color:#1B1714;font:700 12px/1 system-ui;padding:3px 6px;border-radius:9px">' + (i + 1) + '</span></div>'; }).join('') + '</div>';
  h += sp.map(function(s, i){ return '<div class="chips" style="margin-top:6px;align-items:center"><b>Print ' + (i + 1) + '</b> <label class="mute">Size <input type="range" min="5" max="60" value="' + Math.round(s[2] * 100) + '" oninput="TTSB.heroW(' + i + ', this.value)" style="vertical-align:middle"></label> <button class="btn sm ghost" onclick="TTSB.heroInk(' + i + ')">Ink: ' + (s[3] === 'dark' ? 'dark (on light shirt)' : 'light (on dark shirt)') + '</button> <button class="btn sm ghost" onclick="TTSB.heroMove(' + i + ')">Move</button> <button class="btn sm red" onclick="TTSB.heroDel(' + i + ')">Remove</button></div>'; }).join('');
  h += '<p style="margin-top:8px"><button class="btn" onclick="TTSB.heroSave()">Save hero prints</button> <span class="mute" id="sbHeroMsg"></span></p></div>';
  return h;
}
function frames(url){
  return '<div style="display:flex;gap:16px;flex-wrap:wrap;align-items:flex-start;margin-top:10px"><div><p class="mute" style="margin:0 0 4px">Desktop</p><div style="width:640px;max-width:100%;height:400px;overflow:hidden;border:1px solid #ddd;border-radius:8px"><iframe src="' + esc(url) + '" style="width:1280px;height:800px;border:0;transform:scale(.5);transform-origin:0 0"></iframe></div></div>' +
    '<div><p class="mute" style="margin:0 0 4px">Phone (390 wide)</p><iframe src="' + esc(url) + '" style="width:390px;height:700px;border:6px solid #1B1714;border-radius:22px"></iframe></div></div>';
}

window.TTSB = {
  html: html, bind: function(){ bind(); if (B.list === null) loadList().then(rerender); },
  init: function(){ loadList(); },
  newStore: function(){ B.cur = blank(); B.mode = 'edit'; B.check = null; rerender(); },
  edit: function(slug){ api('a=get&slug=' + encodeURIComponent(slug)).then(function(r){ if (r.error) return alert(r.error); B.cur = r.store; B.cur._saved = true; B.mode = 'edit'; B.check = null; rerender(); }); },
  back: function(){ B.mode = 'list'; B.cur = null; loadList().then(rerender); },
  save: function(){
    var c = readForm(); say('Saving…');
    var files = [['sbLogo', 'logo'], ['sbHero', 'hero']];
    persist().then(function(){
      return files.reduce(function(p, f){ return p.then(function(){ var el = $(f[0]); if (!el || !el.files[0]) return; return new Promise(function(res, rej){ var im = new Image(); im.onload = function(){ (f[1] === 'hero' ? toJpg(shrink(im, 1920), .86) : toBlob(shrink(im, 600))).then(function(b){ return up(B.cur.slug, f[1] === 'hero' ? 'hero.jpg' : f[1] + '.png', b); }).then(function(r){ B.cur[f[1]] = r.path; res(); }).catch(rej); }; im.onerror = function(){ rej(new Error('Could not read the ' + f[1] + ' image.')); }; im.src = URL.createObjectURL(el.files[0]); }); }); }, Promise.resolve());
    }).then(function(){ return persist(); }).then(function(){ B.busy = ''; rerender(); say('Saved.'); }).catch(function(e){ say(e.message, true); });
  },
  genWords: function(){
    var c = readForm(); c.style = 'words';
    var lines = ($('sbList').value || '').split('\n').map(function(l){ var p = l.split('|'); return {name:(p[0] || '').trim(), ref:(p[1] || '').trim()}; }).filter(function(x){ return x.name; });
    if (!lines.length) return say('Type at least one design.', true);
    var n = 0, P = null, tag = (c.tag || c.name || '').trim(); B.busy = 'Loading the Urban Canvas design engine…'; $('sbProg').textContent = B.busy;
    if ($('sbReplace') && $('sbReplace').checked) B.cur.designs = [];
    pfLoad().then(function(w){ P = w;
      return lines.reduce(function(p, L){ return p.then(function(){
        n++; $('sbProg').textContent = 'Making design ' + n + ' of ' + lines.length + ': ' + L.name + '…';
        var id = slugify(L.name).slice(0, 30) + '-' + Math.random().toString(36).slice(2, 6), d = {id:id, name:L.name.toUpperCase().slice(0, 40), ref:L.ref.slice(0, 60), light:'', dark:'', print:[]};
        // light = light ink for dark shirts (TT 'dark' palette); dark = dark ink for light shirts (TT 'light' palette)
        var jobs = [['light', 'dark'], ['dark', 'light']];
        return jobs.reduce(function(p2, j){ return p2.then(function(){
          var big = ttRender(P, L.name, L.ref, tag, j[1], true), clean = ttRender(P, L.name, L.ref, tag, j[1], false);
          return toBlob(big, true).then(function(b){ return up(c.slug, B.cur.name.replace(/[^A-Za-z0-9]+/g, '-') + '_' + id + '_' + j[0] + '-ink_apparel_300dpi.png', b, 'print'); })
            .then(function(r){ d.print.push(r.print); return toBlob(webCard(clean)); })
            .then(function(b){ return up(c.slug, 'd-' + id + '-' + j[0] + '.png', b); })
            .then(function(r){ d[j[0]] = r.path; });
        }); }, Promise.resolve()).then(function(){ B.cur.designs.push(d); });
      }); }, Promise.resolve());
    }).then(function(){ return persist(); }).then(function(){ B.busy = 'Made ' + lines.length + ' designs (web images in the store, 300 DPI print files in Library › Print files › ' + B.cur.name + ').'; rerender(); })
      .catch(function(e){ B.busy = ''; say(e.message, true); });
  },
  upGraphics: function(){
    var c = readForm(); c.style = 'graphics'; var fs = $('sbFiles').files; if (!fs.length) return say('Choose design files first.', true);
    var list = [].slice.call(fs), n = 0;
    list.reduce(function(p, file){ return p.then(function(){
      n++; $('sbProg').textContent = 'Uploading ' + n + ' of ' + list.length + ': ' + file.name + '…';
      var base = file.name.replace(/\.[a-z0-9]+$/i, ''), id = slugify(base).slice(0, 30) + '-' + Math.random().toString(36).slice(2, 6);
      var d = {id:id, name:base.replace(/[-_]+/g, ' ').trim().toUpperCase().slice(0, 40), ref:'', light:'', dark:'', print:[]};
      return up(c.slug, B.cur.name.replace(/[^A-Za-z0-9]+/g, '-') + '_' + id + '_original.' + (file.name.split('.').pop() || 'png'), file, 'print')
        .then(function(r){ d.print.push(r.print); return new Promise(function(res, rej){ var im = new Image(); im.onload = function(){ res(im); }; im.onerror = function(){ rej(new Error(file.name + ' is not an image.')); }; im.src = URL.createObjectURL(file); }); })
        .then(function(im){ return toBlob(shrink(im, 1200)); })
        .then(function(b){ return up(c.slug, 'd-' + id + '.png', b); })
        .then(function(r){ d.light = r.path; d.dark = r.path; B.cur.designs.push(d); });
    }); }, Promise.resolve())
      .then(function(){ return persist(); }).then(function(){ B.busy = 'Uploaded ' + list.length + ' designs. Originals are in Library › Print files › ' + B.cur.name + '.'; rerender(); })
      .catch(function(e){ say(e.message, true); });
  },

  heroClick: function(ev){
    var box = $('sbHeroBox'); if (!box || !B.cur) return; var r = box.getBoundingClientRect();
    var x = Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width)), y = Math.max(0, Math.min(1, (ev.clientY - r.top) / r.height));
    var sp = B.cur.heroSpots = B.cur.heroSpots || [];
    if (B.place > -1 && sp[B.place]) { sp[B.place][0] = +x.toFixed(3); sp[B.place][1] = +y.toFixed(3); B.place = -1; }
    else if (sp.length < 6) sp.push([+x.toFixed(3), +y.toFixed(3), 0.2, 'light']);
    else return;
    readForm(); rerender();
  },
  heroW: function(i, v){ var s = B.cur.heroSpots[i]; if (s) { s[2] = Math.max(.05, Math.min(.6, v / 100)); var b = $('sbHeroBox'); if (b && b.children[i + 1]) b.children[i + 1].style.width = (s[2] * 100) + '%'; } },
  heroInk: function(i){ var s = B.cur.heroSpots[i]; if (s) { s[3] = s[3] === 'dark' ? 'light' : 'dark'; readForm(); rerender(); } },
  heroMove: function(i){ B.place = i; readForm(); rerender(); },
  heroDel: function(i){ B.cur.heroSpots.splice(i, 1); B.place = -1; readForm(); rerender(); },
  heroSave: function(){ readForm(); var m = $('sbHeroMsg'); if (m) m.textContent = 'Saving…'; persist().then(function(){ return api('a=preview', {slug:B.cur.slug}); }).then(function(r){ if (r.error) throw new Error(r.error); B.check = '<p class="pos">Hero saved and the private preview is rebuilt: <a href="' + esc(r.url) + '" target="ttstore">open it</a> or press "See preview on desktop + phone" below.</p>'; rerender(); }).catch(function(e){ var m2 = $('sbHeroMsg'); if (m2) { m2.textContent = e.message; m2.className = 'err'; } }); },
  frames: function(which){ var c = B.cur, u = '../' + c.slug + '/' + (which === 'live' ? '' : 'preview.html') + '?x=' + Date.now(); var o = $('sbOut'); if (o) o.innerHTML = frames(u); },
  rebuild: function(){
    if (!confirm('Rebuild every live store from the latest Urban Canvas design? Each store keeps its own name, designs, hero and settings. Every page that gets replaced is backed up first (Library › Site backups › stores) and can be restored from the store\'s "Versions / undo" button.')) return;
    var m = $('sbRb'); if (m) m.textContent = 'Rebuilding…';
    api('a=rebuild', {}).then(function(r){ var t = r.error ? r.error : (r.stores || []).map(function(x){ return x.slug + ': ' + (x.ok ? 'updated' : 'FAILED (' + x.error + ')'); }).join(' · ') || 'No live stores to update.'; var m2 = $('sbRb'); if (m2) { m2.textContent = t; m2.className = r.error ? 'err' : 'pos'; } });
  },
  versions: function(){
    api('a=versions', {slug:B.cur.slug}).then(function(r){ var o = $('sbOut'); if (!o) return; if (r.error) return o.innerHTML = '<p class="err">' + esc(r.error) + '</p>';
      o.innerHTML = '<p class="mute">Every time the live page is replaced, the old one is kept (newest 12). Restoring keeps the current page as a version too.</p>' + ((r.versions || []).length ? '<table>' + r.versions.map(function(v){ return '<tr><td>' + esc(new Date(v.time * 1000).toLocaleString()) + '</td><td class="r"><button class="btn sm" onclick="TTSB.restore(\'' + esc(v.name) + '\')">Restore this version</button></td></tr>'; }).join('') + '</table>' : '<p class="mute">No earlier versions yet.</p>'); });
  },
  restore: function(name){ if (!confirm('Put the live ' + B.cur.name + ' page back to this version?')) return; api('a=rollback', {slug:B.cur.slug, name:name}).then(function(r){ var o = $('sbOut'); if (o) o.innerHTML = r.error ? '<p class="err">' + esc(r.error) + '</p>' : '<p class="pos">Restored. The page you replaced was saved as ' + esc(r.saved_current_as || '') + '.</p>'; }); },
  domain: function(){
    readForm(); var o = $('sbOut'); if (o) o.innerHTML = '<p class="mute">Checking ' + esc(B.cur.domain) + '…</p>';
    persist().then(function(){ return api('a=domaincheck', {slug:B.cur.slug}); }).then(function(r){ if (!o) return; if (r.error) return o.innerHTML = '<p class="err">' + esc(r.error) + '</p>';
      var ok = r.checks.every(function(x){ return x.lands_on_store; });
      o.innerHTML = (ok ? '<p class="pos"><b>Domain works:</b> http, https and www all land on this store.</p>' : '<p class="err"><b>Not connected yet.</b> Do this in hPanel › Domains › ' + esc(r.domain) + ' › Redirects: add a <b>Permanent (301)</b> redirect from <b>' + esc(r.domain) + '</b> (and www) to <b>' + esc(r.store_url) + '</b>. Then press "Check my domain" again.</p>') +
        '<table>' + r.checks.map(function(x){ return '<tr><td>' + (x.lands_on_store ? '<b class="pos">PASS</b>' : '<b class="neg">FIX</b>') + '</td><td>' + esc(x.url) + '</td><td>' + (x.ok ? 'HTTP ' + x.code : 'no answer') + '</td></tr>'; }).join('') + '</table>'; })
      .catch(function(e){ if (o) o.innerHTML = '<p class="err">' + esc(e.message) + '</p>'; });
  },
  launch: function(){
    api('a=launch', {slug:B.cur.slug}).then(function(r){ var o = $('sbOut'); if (!o) return; if (r.error) return o.innerHTML = '<p class="err">' + esc(r.error) + '</p>';
      o.innerHTML = '<p class="mute">Launch pack: 5 posts with their own tracked links, a welcome email and a flyer. Copy it into your posting tool.</p><textarea id="sbLaunch" rows="18" style="width:100%">' + esc(r.text) + '</textarea><p><button class="btn sm" onclick="var t=document.getElementById(\'sbLaunch\');t.select();document.execCommand(\'copy\')">Copy</button></p>'; });
  },
  del: function(i){ readForm(); B.cur.designs.splice(i, 1); persist().then(rerender).catch(function(e){ say(e.message, true); }); },
  preview: function(){ readForm(); persist().then(function(){ return api('a=preview', {slug:B.cur.slug}); }).then(function(r){ if (r.error) throw new Error(r.error); B.check = '<p class="pos">Private preview ready: <a href="' + esc(r.url) + '" target="ttstore">' + esc(r.url) + '</a> (check it on your phone too).</p>'; rerender(); }).catch(function(e){ say(e.message, true); }); },
  publish: function(){
    readForm();
    if (!confirm('Publish ' + B.cur.name + ' live at ' + location.host + '/' + B.cur.slug + '/ ?')) return;
    persist().then(function(){ return api('a=publish', {slug:B.cur.slug}); }).then(function(r){ if (r.error) throw new Error(r.error);
      B.cur.status = 'live';
      B.check = '<p class="pos"><b>Live:</b> <a href="' + esc(r.url) + '" target="ttstore">' + esc(r.url) + '</a></p>' + (r.multistore ? '' : '<p class="err">Checkout is still single-store: upload the multi-store checkout file before taking orders here.</p>');
      return loadList(); }).then(function(){ rerender(); TTSB.check(); }).catch(function(e){ say(e.message, true); });
  },
  offline: function(){ if (!confirm('Take ' + B.cur.name + ' offline? The page moves to a private preview; nothing is deleted.')) return; api('a=unpublish', {slug:B.cur.slug}).then(function(r){ if (r.error) return say(r.error, true); B.cur.status = 'offline'; B.check = '<p class="mute">Store is offline (kept as a private preview).</p>'; loadList().then(rerender); }); },
  check: function(){
    var c = B.cur, base = '../' + c.slug + '/', rows = [];
    var add = function(ok, t){ rows.push('<tr><td>' + (ok ? '<b class="pos">PASS</b>' : '<b class="neg">FIX</b>') + '</td><td>' + t + '</td></tr>'); };
    var out = $('sbOut'); if (out) out.innerHTML = '<p class="mute">Checking…</p>';
    Promise.all([
      fetch(base + '?x=' + Date.now(), {cache:'no-store'}).then(function(r){ return r.text().then(function(t){ return {s:r.status, t:t}; }); }),
      fetch(base + 'custom/?x=' + Date.now(), {cache:'no-store'}).then(function(r){ return r.text().then(function(t){ return {s:r.status, t:t}; }); }),
      fetch('../api/checkout.php').then(function(r){ return r.json(); }).catch(function(){ return {}; }),
      api('a=list'),
      fetch('../api/reviews.php?store=' + encodeURIComponent(c.name)).then(function(r){ return r.status; }),
      fetch('../api/money.php?fast=1', {headers:{'X-TT-Key':key()}}).then(function(r){ return r.json(); }).catch(function(){ return {}; })
    ].concat(c.designs.slice(0, 40).map(function(d){ return fetch(base + (d.light || d.dark), {method:'HEAD'}).then(function(r){ return r.ok; }).catch(function(){ return false; }); })))
    .then(function(r){
      var page = r[0], cp = r[1], co = r[2], lst = r[3], rv = r[4], money = r[5], imgs = r.slice(6);
      add(page.s === 200 && (page.t.indexOf('window.STORE = {') > -1 || page.t.indexOf('STORE_PATH = "/' + c.slug + '/"') > -1), 'Store page is live (' + page.s + ')');
      add(page.t.indexOf('noindex') < 0, 'Store page is visible to search engines (no "noindex")');
      add(cp.s === 200 && cp.t.indexOf("store_path: '/" + c.slug + "/'") > -1, 'Custom design page is live and sends orders to this store');
      add(imgs.every(Boolean), 'All ' + imgs.length + ' design images load');
      add(co.ready === true, 'Stripe checkout is ready');
      add(!!lst.multistore, 'Checkout is multi-store (orders labeled ' + esc(c.name) + ', customers return to this store)');
      add(lst.registry && lst.registry['/' + c.slug + '/'] === c.name, 'Store registered with checkout');
      add((money.stores || []).indexOf(c.name) > -1, 'Store shows in the Command Center store filter');
      add(rv === 200, 'Reviews section answers for this store');
      add(page.t.indexOf('/desk/') > -1, 'Owner ⚙ Command Center button is on the page');
      B.check = '<table style="margin-top:8px">' + rows.join('') + '</table><p class="mute">Also test by hand once: add to cart → checkout opens Stripe → pay a small item → order shows under this store → refund it in Stripe.</p>';
      var o = $('sbOut'); if (o) o.innerHTML = B.check;
    });
  }
};
})();
