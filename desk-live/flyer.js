/* Command Center › 🎉 Fundraisers › 🖨 Flyer + QR: a print-ready 8.5×11 flyer (300 DPI) and a 1080×1350 social post
   for any group page, with a scan-to-order QR code. Never shows the group's per-item share. */
(function(){
'use strict';
var GN = {tee:'T-shirts', crew:'Crewnecks', hood:'Hoodies'};
var C = {ink:'#1B1714', gold:'#C9A24E', gold2:'#E3C57F', cream:'#FBF7EF', line:'#E7DCC6', mute:'#6B6158'};
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function money(n){ n = +n || 0; return '$' + (n % 1 ? n.toFixed(2) : String(n)); }
function day(d){ return d ? new Date(d + 'T12:00:00').toLocaleDateString('en-US', {weekday:'long', month:'long', day:'numeric'}) : ''; }
function loadScript(src){ return new Promise(function(res, rej){ if (window.qrcode) return res(); var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); }
function img(src){ return new Promise(function(res){ if (!src) return res(null); var i = new Image(); i.onload = function(){ res(i); }; i.onerror = function(){ res(null); }; i.src = src; }); }
function qrCanvas(text, px){ var q = qrcode(0, 'M'); q.addData(text); q.make(); var n = q.getModuleCount(), m = 4, s = Math.floor(px / (n + m * 2)), c = document.createElement('canvas'); c.width = c.height = s * (n + m * 2); var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#000';
  for (var r = 0; r < n; r++) for (var k = 0; k < n; k++) if (q.isDark(r, k)) g.fillRect((k + m) * s, (r + m) * s, s, s); return c; }
function fit(g, text, maxW, size, weight, family, min){ var s = size; do { g.font = weight + ' ' + s + 'px ' + family; if (g.measureText(text).width <= maxW) break; s -= Math.max(1, Math.round(s * 0.04)); } while (s > (min || 10)); return s; }
function wrap(g, text, maxW){ var w = String(text || '').split(/\s+/), lines = [], cur = ''; w.forEach(function(x){ var t = cur ? cur + ' ' + x : x; if (g.measureText(t).width > maxW && cur){ lines.push(cur); cur = x; } else cur = t; }); if (cur) lines.push(cur); return lines; }
function rr(g, x, y, w, h, r){ g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

var SERIF = 'TTCinzel, Georgia, "Times New Roman", serif', SANS = 'system-ui, -apple-system, "Segoe UI", Arial, sans-serif', BOLD = 'TTAnton, Impact, "Arial Black", "Arial Narrow Bold", sans-serif';
/* the store's own Anton + Cinzel fonts (embedded in the store page), same as the Print File Maker */
function fonts(){ if (window.__ttFlyFonts) return window.__ttFlyFonts; window.__ttFlyFonts = fetch('/index.html', {cache: 'force-cache'}).then(function(r){ return r.text(); }).then(function(t){ var css = ''; ['TTAnton', 'TTCinzel'].forEach(function(f){ var k = t.indexOf("@font-face{font-family:'" + f + "'"); if (k > -1){ var e = t.indexOf('}', t.indexOf("format('woff2')", k)); css += t.slice(k, e + 1); } }); var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st); return document.fonts && document.fonts.load ? Promise.all([document.fonts.load('100px TTAnton'), document.fonts.load('700 40px TTCinzel')]) : null; }).catch(function(){}); return window.__ttFlyFonts; }

/* draw a flyer of W×H. u = unit (1 = 300 DPI letter). */
function draw(c, W, H, mock, qr, kind){
  var p = c.public || {}, fund = c.type === 'fund', g = document.createElement('canvas'); g.width = W; g.height = H; var x = g.getContext('2d'), u = W / 2550, pad = 150 * u;
  x.fillStyle = C.cream; x.fillRect(0, 0, W, H);
  // top band
  var bandH = 300 * u; x.fillStyle = C.ink; x.fillRect(0, 0, W, bandH); x.fillStyle = C.gold; x.fillRect(0, bandH, W, 10 * u);
  x.textAlign = 'center'; x.fillStyle = C.gold2; fit(x, String(c.brand || 'Grahams Global Fundraising Group').toUpperCase(), W - pad * 2, 82 * u, '700', SERIF); x.fillText(String(c.brand || 'Grahams Global Fundraising Group').toUpperCase(), W / 2, 150 * u);
  x.fillStyle = '#F3ECDF'; x.font = 'italic 52px ' + SERIF; x.font = 'italic ' + Math.round(52 * u) + 'px ' + SERIF; x.fillText('Helping People Help Themselves', W / 2, 235 * u);
  // headline
  var y = bandH + 150 * u, head = (fund ? 'SUPPORT ' : '') + String(c.org || '').toUpperCase();
  x.fillStyle = C.gold; x.font = '800 ' + Math.round(54 * u) + 'px ' + SANS; x.fillText(fund ? 'FUNDRAISER · ORDER YOUR SHIRT' : 'GROUP ORDER · ORDER YOUR SHIRT', W / 2, y); y += 40 * u;
  x.fillStyle = C.ink; var hs = fit(x, head, W - pad * 2, 170 * u, '400', BOLD, 60 * u); y += hs; x.fillText(head, W / 2, y);
  x.fillStyle = C.mute; var ts = fit(x, c.title || '', W - pad * 2, 84 * u, '700', SERIF, 40 * u); y += ts + 20 * u; x.fillText(c.title || '', W / 2, y);
  // picture + QR row
  var top = y + 60 * u, rowH = kind === 'post' ? H - top - 640 * u : Math.min(1330 * u, H - top - 1260 * u), leftW = W * 0.56;
  x.save(); rr(x, pad, top, leftW - pad, rowH, 40 * u); x.fillStyle = '#fff'; x.fill(); x.strokeStyle = C.line; x.lineWidth = 6 * u; x.stroke(); x.clip();
  if (mock){ var k = Math.min((leftW - pad) / mock.width, rowH / mock.height), mw = mock.width * k, mh = mock.height * k; x.drawImage(mock, pad + (leftW - pad - mw) / 2, top + (rowH - mh) / 2, mw, mh); }
  else { x.fillStyle = C.mute; x.font = '600 ' + Math.round(60 * u) + 'px ' + SANS; x.fillText('Add a mockup picture to this page', pad + (leftW - pad) / 2, top + rowH / 2); }
  x.restore();
  var rx = leftW + 70 * u, rw = W - pad - rx, cx = rx + rw / 2, qs = Math.min(rw, 760 * u);
  x.fillStyle = C.ink; x.font = '400 ' + Math.round(96 * u) + 'px ' + BOLD; x.fillText('SCAN TO ORDER', cx, top + 90 * u);
  x.fillStyle = '#fff'; rr(x, cx - qs / 2 - 20 * u, top + 130 * u, qs + 40 * u, qs + 40 * u, 30 * u); x.fill(); x.strokeStyle = C.gold; x.lineWidth = 8 * u; x.stroke();
  x.imageSmoothingEnabled = false; x.drawImage(qr, cx - qs / 2, top + 150 * u, qs, qs); x.imageSmoothingEnabled = true;
  var yy = top + 150 * u + qs + 90 * u; x.fillStyle = C.mute; x.font = '600 ' + Math.round(40 * u) + 'px ' + SANS;
  var short = String(c.url || '').replace(/^https?:\/\//, ''); fit(x, short, rw, 40 * u, '600', SANS, 22 * u); x.fillText(short, cx, yy);
  // prices
  yy += 100 * u; var items = p.items || {};
  Object.keys(items).forEach(function(k){ x.fillStyle = C.ink; x.font = '700 ' + Math.round(62 * u) + 'px ' + SANS; x.fillText((GN[k] || items[k].name) + '  ' + money(items[k].price), cx, yy); yy += 84 * u; });
  // goal + deadline band
  y = top + rowH + 70 * u; var bh = 230 * u; x.fillStyle = C.ink; rr(x, pad, y, W - pad * 2, bh, 34 * u); x.fill();
  x.fillStyle = C.gold2; x.font = '400 ' + Math.round(96 * u) + 'px ' + BOLD;
  var l1 = c.ends ? 'ORDER BY ' + day(c.ends).toUpperCase() : 'ORDER TODAY'; fit(x, l1, W - pad * 2 - 80 * u, 96 * u, '400', BOLD, 40 * u); x.fillText(l1, W / 2, y + 115 * u);
  x.fillStyle = '#F3ECDF'; x.font = '600 ' + Math.round(50 * u) + 'px ' + SANS;
  var l2 = fund ? (+c.goal ? 'Help us reach our goal of ' + money(+c.goal) + '!' : 'Every shirt helps our group!') : (c.delivery === 'group' ? 'Everything is delivered together to ' + c.org + '.' : 'Shirts ship to your door.'); fit(x, l2, W - pad * 2 - 80 * u, 50 * u, '600', SANS, 26 * u); x.fillText(l2, W / 2, y + 190 * u);
  y += bh + 90 * u;
  if (kind !== 'post'){
    // how it works
    var steps = [['1', 'SCAN', 'Point your phone camera at the code.'], ['2', 'PICK', 'Choose your shirt, color and size.'], ['3', 'PAY', 'Secure checkout by card. Done!']], sw = (W - pad * 2) / 3;
    steps.forEach(function(s, n){ var sx = pad + sw * n + sw / 2; x.fillStyle = C.gold; x.beginPath(); x.arc(sx, y + 50 * u, 50 * u, 0, Math.PI * 2); x.fill(); x.fillStyle = C.ink; x.font = '800 ' + Math.round(58 * u) + 'px ' + SANS; x.fillText(s[0], sx, y + 72 * u);
      x.font = '400 ' + Math.round(70 * u) + 'px ' + BOLD; x.fillText(s[1], sx, y + 190 * u); x.fillStyle = C.mute; x.font = '500 ' + Math.round(40 * u) + 'px ' + SANS; wrap(x, s[2], sw - 60 * u).forEach(function(t, i){ x.fillText(t, sx, y + 255 * u + i * 52 * u); }); });
    y += 400 * u;
    if (p.story || c.story){ x.fillStyle = C.ink; x.font = 'italic ' + Math.round(48 * u) + 'px ' + SERIF; wrap(x, '“' + String(p.story || c.story).slice(0, 220) + '”', W - pad * 2.4).slice(0, 3).forEach(function(t, i){ x.fillText(t, W / 2, y + i * 62 * u); }); }
  }
  // footer
  x.fillStyle = C.ink; x.fillRect(0, H - 170 * u, W, 170 * u); x.fillStyle = C.gold2; x.font = '600 ' + Math.round(40 * u) + 'px ' + SANS;
  x.fillText('Printed by hand in Davenport, FL · 855-979-6873 · 352-931-3768', W / 2, H - 75 * u);
  return g;
}
function dpi300(blob){ return blob.arrayBuffer().then(function(ab){ var src = new Uint8Array(ab), ch = new Uint8Array(21), dv = new DataView(ch.buffer), T = [];
  for (var n = 0; n < 256; n++){ var cc = n; for (var k = 0; k < 8; k++) cc = cc & 1 ? 0xEDB88320 ^ (cc >>> 1) : cc >>> 1; T[n] = cc >>> 0; }
  dv.setUint32(0, 9); ch.set([112, 72, 89, 115], 4); dv.setUint32(8, 11811); dv.setUint32(12, 11811); ch[16] = 1; var cr = 0xFFFFFFFF; for (var i = 4; i < 17; i++) cr = T[(cr ^ ch[i]) & 255] ^ (cr >>> 8); dv.setUint32(17, (cr ^ 0xFFFFFFFF) >>> 0);
  var out = new Uint8Array(src.length + 21); out.set(src.subarray(0, 33), 0); out.set(ch, 33); out.set(src.subarray(33), 54); return new Blob([out], {type: 'image/png'}); }); }
function save(canvas, name, hi){ canvas.toBlob(function(b){ (hi ? dpi300(b) : Promise.resolve(b)).then(function(bb){ var a = document.createElement('a'); a.href = URL.createObjectURL(bb); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 1500); }); }, hi || /\.png$/.test(name) ? 'image/png' : 'image/jpeg', .92); }

window.TTFLY = {
  open: function(c){
    if (!c || !c.url) return alert('Save the page first.');
    var m = document.createElement('div'); m.style.cssText = 'position:fixed;inset:0;background:rgba(15,14,13,.6);z-index:9998;overflow:auto;padding:16px';
    m.innerHTML = '<div style="background:#fff;border-radius:16px;max-width:980px;margin:0 auto;padding:18px;font:15px system-ui"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><b style="font-size:19px">🖨 Flyer + QR · ' + esc(c.title) + '</b><button class="btn sm ghost" data-x>Close</button></div><p id="flyMsg" style="color:#6B6158">Making your flyer…</p><div id="flyOut" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:14px"></div></div>';
    document.body.appendChild(m); m.querySelector('[data-x]').onclick = function(){ m.remove(); };
    var slug = String(c.id || 'group').replace(/[^a-z0-9-]/gi, '');
    Promise.all([loadScript('vendor/qrcode-1.4.4.js?v=1'), fonts()]).then(function(){ return img(c.imgs ? '../api/campaign.php?a=img&c=' + encodeURIComponent(c.id) + '&n=0&v=' + (c.updated || 0) : ''); }).then(function(mock){
      var qr = qrCanvas(c.url, 900), fly = draw(c, 2550, 3300, mock, qr, 'flyer'), post = draw(c, 1080, 1350, mock, qrCanvas(c.url, 400), 'post');
      var out = m.querySelector('#flyOut'); m.querySelector('#flyMsg').innerHTML = 'Print the flyer on letter paper (8.5×11, “actual size”). Post the square on Facebook and Instagram, and text it to the group. <b>Test the QR with your phone camera</b> before you print a stack.';
      function card(cv, title, btns){ var d = document.createElement('div'); d.style.cssText = 'border:1px solid #E7DCC6;border-radius:12px;padding:10px'; var im = new Image(); im.src = cv.toDataURL('image/jpeg', .8); im.style.cssText = 'width:100%;border-radius:8px;display:block'; im.alt = title; d.innerHTML = '<b>' + esc(title) + '</b>'; d.appendChild(im); var r = document.createElement('div'); r.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;margin-top:8px'; btns.forEach(function(b){ var e = document.createElement('button'); e.className = 'btn sm' + (b[2] ? '' : ' ghost'); e.textContent = b[0]; e.onclick = b[1]; r.appendChild(e); }); d.appendChild(r); out.appendChild(d); }
      card(fly, 'Flyer · 8.5×11 in · 300 DPI', [['Download PNG (print)', function(){ save(fly, slug + '_flyer_8.5x11_300dpi.png', true); }, 1], ['Print now', function(){ var w = window.open(''); if (!w) return; w.document.write('<title>Flyer</title><style>@page{size:letter;margin:0}body{margin:0}img{width:8.5in;height:11in;display:block}</style><img src="' + fly.toDataURL('image/jpeg', .95) + '" onload="setTimeout(function(){print()},300)">'); w.document.close(); }]]);
      card(post, 'Social post · 1080×1350', [['Download JPG', function(){ save(post, slug + '_post_1080x1350.jpg', false); }, 1]]);
      card(qr, 'QR code only', [['Download PNG', function(){ save(qr, slug + '_qr.png', false); }, 1]]);
    }).catch(function(){ m.querySelector('#flyMsg').textContent = 'Could not load the QR tool. Refresh the page and try again.'; });
  }
};
})();
