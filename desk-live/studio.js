/* 3G's Post & Flyer Studio: branded social posts, stories, covers and print flyers, made in the browser.
   Used by marketing_kit.js (Marketing tab > Q4 Launch Kit > Post & Flyer Studio). No outside services. */
(function(){
var FMT = {
  post:  {n:'Social post', s:'1080\u00d71080', w:1080, h:1080},
  story: {n:'Story / Reel cover', s:'1080\u00d71920', w:1080, h:1920},
  pin:   {n:'Pinterest pin', s:'1000\u00d71500', w:1000, h:1500},
  cover: {n:'Facebook cover', s:'1640\u00d7624', w:1640, h:624},
  flyer: {n:'Flyer (print)', s:'8.5\u00d711 in', w:2550, h:3300, print:'letter'},
  half:  {n:'Half-page handout', s:'8.5\u00d75.5 in', w:2550, h:1650, print:'letter landscape'}
};
var BR = {
  g3:  {n:"3G's Apparel Group", bg1:'#1d1710', bg2:'#0a0806', acc:'#D4AF37', ink:'#F6EEDC', soft:'#cdbf9f', logo:'brand/3gs-crest.png', site:'threadedtruthsapparelco.com', phone:'352-931-3768', tag:'Built By Faith \u00b7 Excellence Is A Habit', hash:'#3GsApparelGroup #BuiltByFaith #ExcellenceIsAHabit #DavenportFL #ShopSmall'},
  tt:  {n:'Urban Canvas Co.', bg1:'#2a1440', bg2:'#120821', acc:'#E0BE6A', ink:'#F7F0FB', soft:'#cdb8dc', logo:'brand/3gs-crest.png', site:'threadedtruthsapparelco.com', phone:'352-931-3768', tag:'Wear What You Believe', hash:'#UrbanCanvasCo #FaithApparel #ChristianShirts #BuiltByFaith #DavenportFL'},
  sw:  {n:'Say What You Want Custom Tees', bg1:'#0f2a4a', bg2:'#071526', acc:'#F2B544', ink:'#F3F7FC', soft:'#b9cbe0', logo:'brand/3gs-crest.png', site:'saywhatyouwantcustomtees.com', phone:'352-931-3768', tag:'Your Words. Your Shirt.', hash:'#SayWhatYouWant #CustomTees #CustomShirts #DTFPrinting #DavenportFL'},
  ggfg:{n:'Grahams Global Fundraising Group', bg1:'#1A3A5C', bg2:'#0D1F2D', acc:'#D4AF37', ink:'#F9F5EF', soft:'#c6d3e0', logo:'brand/ggfg-logo.webp', site:'grahamsglobalfundraisinggroup.com', phone:'855-979-6873 | 352-931-3768', tag:'Helping People Help Themselves', hash:'#Fundraiser #ChurchFundraiser #SchoolFundraiser #TeamFundraiser #GGFG'}
};
var TPL = {
  spot:   {n:'Product Spotlight', b:'tt', h:'Wear What You Believe', m:'Soft 100% cotton. DTF printed and pressed by hand in Davenport, FL.', o:'$35.50', d:'', c:'Shop now'},
  promo:  {n:'Sale / Promo', b:'g3', h:'Black Friday Sale', m:'Our biggest deal of the year on custom tees, hoodies and more.', o:'20% OFF', d:'Nov 27 \u2013 Nov 30', c:'Shop the sale'},
  event:  {n:'Event / Deadline', b:'sw', h:'Christmas Orders Are Open', m:'Custom shirts for family, church, team or business. Ready in 5\u20137 business days.', o:'', d:'Order by Dec 12', c:'Start your order'},
  church: {n:'Church Group Order', b:'tt', h:'Matching Shirts for Your Ministry', m:'Choir, outreach day, anniversary or youth group. Custom designs and group pricing.', o:'Group pricing', d:'', c:'Call or text for a quote'},
  fund:   {n:'Fundraiser (GGFG)', b:'ggfg', h:'Raise Money with Zero Upfront Cost', m:'We design custom apparel for your church, school or team. Supporters order online. You earn from every item.', o:'FREE', d:'', c:'Start your fundraiser'},
  quote:  {n:'Testimonial', b:'g3', h:'"The quality is amazing and they were done fast!"', m:'\u2014 Happy customer, Davenport FL', o:'', d:'', c:'Order yours today'}
};
var S = {f:'post', t:'spot', b:'tt', h:'', m:'', o:'', d:'', c:'', photo:null, photoName:''};
var IMG = {};
try { var sv = JSON.parse(localStorage.getItem('ttStudio') || 'null'); if (sv) for (var k in sv) if (k !== 'photo') S[k] = sv[k]; } catch(x){}
if (!S.h) applyTpl(S.t);
function applyTpl(t){ var p = TPL[t]; S.t = t; S.b = p.b; S.h = p.h; S.m = p.m; S.o = p.o; S.d = p.d; S.c = p.c; }
function keep(){ try { var c = {}; for (var k in S) if (k !== 'photo') c[k] = S[k]; localStorage.setItem('ttStudio', JSON.stringify(c)); } catch(x){} }
function e(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function img(src, cb){ if (IMG[src]) return IMG[src].complete ? cb(IMG[src]) : IMG[src].addEventListener('load', function(){ cb(IMG[src]); });
  var i = new Image(); IMG[src] = i; i.onload = function(){ cb(i); }; i.onerror = function(){ cb(null); }; i.src = src; }

/* ---------- drawing ---------- */
function rr(x, a, b, w, h, r){ x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
function wrap(x, text, maxW){ var words = String(text).split(/\s+/), lines = [], cur = ''; words.forEach(function(w){ var t = cur ? cur + ' ' + w : w; if (x.measureText(t).width > maxW && cur){ lines.push(cur); cur = w; } else cur = t; }); if (cur) lines.push(cur); return lines; }
/* fit text into a box: shrink font until lines fit maxLines and height */
function fit(x, text, font, size, minSize, maxW, maxH, lh){ var s = size, L; do { x.font = font.replace('#', s); L = wrap(x, text, maxW); if (L.length * s * lh <= maxH) break; s -= Math.max(2, Math.round(s * 0.06)); } while (s > minSize); return {lines:L, size:s}; }
function draw(cv, done){
  var F = FMT[S.f], B = BR[S.b], W = F.w, H = F.h, x = cv.getContext('2d'); cv.width = W; cv.height = H;
  var u = Math.min(W, H) / 1080, land = W / H > 1.4, pad = 70 * u;
  var g = x.createRadialGradient(W * 0.3, H * 0.25, 10, W * 0.5, H * 0.5, Math.max(W, H) * 0.8); g.addColorStop(0, B.bg1); g.addColorStop(1, B.bg2); x.fillStyle = g; x.fillRect(0, 0, W, H);
  // gold frame
  x.strokeStyle = B.acc; x.lineWidth = 6 * u; rr(x, 24 * u, 24 * u, W - 48 * u, H - 48 * u, 26 * u); x.stroke();
  x.globalAlpha = .35; x.lineWidth = 2 * u; rr(x, 36 * u, 36 * u, W - 72 * u, H - 72 * u, 20 * u); x.stroke(); x.globalAlpha = 1;
  img(B.logo, function(logo){ img(S.photo || '', function(ph){
    if (!S.photo) ph = null;
    // header: logo + brand name
    var lh = 120 * u, ly = pad;
    if (logo){ var lw = lh * logo.width / logo.height; x.drawImage(logo, pad, ly, lw, lh); } else lw = 0;
    x.fillStyle = B.acc; x.font = '800 ' + Math.round(34 * u) + 'px Georgia, serif'; x.textBaseline = 'middle';
    var nameL = wrap(x, B.n.toUpperCase(), W - pad * 2 - lw - 30 * u); nameL.slice(0, 2).forEach(function(l, i){ x.fillText(l, pad + lw + 24 * u, ly + lh / 2 + (i - (Math.min(nameL.length, 2) - 1) / 2) * 40 * u); });
    var top = ly + lh + 36 * u, foot = 120 * u, bottom = H - pad - foot;
    // layout areas
    var tx = pad, tw = W - pad * 2, photoBox = null;
    if (ph){
      if (land){ var pw = Math.min(W * 0.42, (bottom - top) * 1.1); photoBox = [W - pad - pw, top, pw, bottom - top]; tw = W - pad * 3 - pw; }
      else { var phh = (bottom - top) * (S.f === 'story' ? 0.45 : 0.46); photoBox = [pad, top, W - pad * 2, phh]; top += phh + 36 * u; }
    }
    if (photoBox){ x.save(); rr(x, photoBox[0], photoBox[1], photoBox[2], photoBox[3], 24 * u); x.clip();
      var sc = Math.max(photoBox[2] / ph.width, photoBox[3] / ph.height); x.drawImage(ph, photoBox[0] + (photoBox[2] - ph.width * sc) / 2, photoBox[1] + (photoBox[3] - ph.height * sc) / 2, ph.width * sc, ph.height * sc); x.restore();
      x.strokeStyle = B.acc; x.lineWidth = 4 * u; rr(x, photoBox[0], photoBox[1], photoBox[2], photoBox[3], 24 * u); x.stroke(); }
    // offer badge (top-right of text area or over photo)
    var k = S.f === 'story' ? 1.4 : H / W > 1.2 ? 1.3 : 1, quote = S.t === 'quote', HD, MS;
    function block(y, dry){
      var avail = bottom - y;
      if (S.o){ x.font = '900 ' + Math.round(54 * u * k) + 'px Georgia, serif'; var ow = Math.min(x.measureText(S.o).width + 70 * u * k, tw), bh = 92 * u * k;
        var over = photoBox && !land, bx = over ? photoBox[0] + photoBox[2] - ow - 20 * u : tx, by = over ? photoBox[1] + 20 * u : y;
        if (!dry){ x.fillStyle = B.acc; rr(x, bx, by, ow, bh, bh / 2); x.fill(); x.fillStyle = B.bg2; x.textBaseline = 'middle'; x.textAlign = 'center'; x.fillText(S.o, bx + ow / 2, by + bh * 0.52, ow - 30 * u); x.textAlign = 'left'; }
        if (!over){ y += bh + 30 * u; avail -= bh + 30 * u; } }
      var hs = (land ? 84 : 92) * k;
      var hd = HD || (HD = fit(x, S.h, (quote ? 'italic ' : '') + '800 #px Georgia, serif', Math.round(hs * u), Math.round(36 * u), tw, avail * 0.55, 1.12));
      x.fillStyle = B.ink; x.textBaseline = 'top'; hd.lines.forEach(function(l){ x.font = (quote ? 'italic ' : '') + '800 ' + hd.size + 'px Georgia, serif'; if (!dry) x.fillText(l, tx, y); y += hd.size * 1.12; });
      y += 18 * u * k; if (!dry){ x.fillStyle = B.acc; x.fillRect(tx, y, 110 * u * k, 6 * u * k); } y += 34 * u * k;
      if (S.m){ var ms = MS || (MS = fit(x, S.m, '500 #px Helvetica, Arial, sans-serif', Math.round((land ? 34 : 40) * u * k), Math.round(20 * u), tw, Math.max(60 * u, bottom - y - 190 * u * k), 1.35));
        x.fillStyle = B.soft; ms.lines.forEach(function(l){ x.font = '500 ' + ms.size + 'px Helvetica, Arial, sans-serif'; if (!dry) x.fillText(l, tx, y); y += ms.size * 1.35; }); y += 22 * u * k; }
      if (S.d){ x.font = '800 ' + Math.round(38 * u * k) + 'px Helvetica, Arial, sans-serif'; x.fillStyle = B.acc; if (!dry) x.fillText('\u23f0 ' + S.d, tx, y, tw); y += 60 * u * k; }
      if (S.c){ x.font = '800 ' + Math.round(36 * u * k) + 'px Helvetica, Arial, sans-serif'; var ch = 80 * u * k, cw = Math.min(x.measureText(S.c + '  \u2192').width + 64 * u * k, tw); var cy = Math.min(y + 6 * u, bottom - ch - 4 * u);
        if (!dry){ x.fillStyle = B.acc; rr(x, tx, cy, cw, ch, ch / 2); x.fill(); x.fillStyle = B.bg2; x.textBaseline = 'middle'; x.fillText(S.c + '  \u2192', tx + 32 * u * k, cy + ch * 0.52, cw - 50 * u * k); }
        y = cy + ch; }
      return y;
    }
    var used = block(top, true) - top, off = Math.max(0, (bottom - top - used) / 2);
    block(top + off, false);
    // footer
    var fy = H - pad - foot + 30 * u; x.globalAlpha = .4; x.fillStyle = B.acc; x.fillRect(pad, fy - 16 * u, W - pad * 2, 2 * u); x.globalAlpha = 1;
    x.textBaseline = 'top'; x.fillStyle = B.ink; x.font = '700 ' + Math.round(30 * u) + 'px Helvetica, Arial, sans-serif'; x.fillText('\ud83d\udcde ' + B.phone + '    \ud83c\udf10 ' + B.site, pad, fy + 4 * u, W - pad * 2);
    x.fillStyle = B.acc; x.font = 'italic 600 ' + Math.round(26 * u) + 'px Georgia, serif'; x.fillText(B.tag, pad, fy + 50 * u, W - pad * 2);
    if (done) done();
  }); });
}

/* ---------- caption ---------- */
function caption(){ var B = BR[S.b]; return [S.h, S.m, S.o ? '\ud83d\udd25 ' + S.o : '', S.d ? '\u23f0 ' + S.d : '', (S.c || 'Shop now') + ': ' + B.site, '\ud83d\udcde ' + B.phone, '', B.hash].filter(function(v, i){ return v || i === 6; }).join('\n'); }

/* ---------- UI ---------- */
function opt(o, cur){ return Object.keys(o).map(function(k){ return '<option value="' + k + '"' + (k === cur ? ' selected' : '') + '>' + e(o[k].n) + (o[k].s ? ' (' + o[k].s + ')' : '') + '</option>'; }).join(''); }
function fld(k, label, ph, area){ return '<label>' + label + (area ? '<textarea rows="3" oninput="TTSTUDIO.set(\'' + k + '\',this.value)" placeholder="' + ph + '">' + e(S[k]) + '</textarea>' : '<input value="' + e(S[k]) + '" oninput="TTSTUDIO.set(\'' + k + '\',this.value)" placeholder="' + ph + '">') + '</label>'; }
function html(){
  setTimeout(render, 0);
  return '<div class="st"><div class="st-form">' +
   '<label>Template<select onchange="TTSTUDIO.tpl(this.value)">' + opt(TPL, S.t) + '</select></label>' +
   '<div class="st-row"><label>Format<select onchange="TTSTUDIO.set(\'f\',this.value,1)">' + opt(FMT, S.f) + '</select></label>' +
   '<label>Brand<select onchange="TTSTUDIO.set(\'b\',this.value,1)">' + opt(BR, S.b) + '</select></label></div>' +
   fld('h', 'Headline', 'Big message') + fld('m', 'Message', 'One or two short sentences', 1) +
   '<div class="st-row">' + fld('o', 'Offer / price badge', 'e.g. 20% OFF') + fld('d', 'Deadline', 'e.g. Order by Dec 12') + '</div>' + fld('c', 'Button text', 'e.g. Shop now') +
   '<label>Photo <span class="mute">(optional, from your phone or computer)</span><input type="file" accept="image/*" onchange="TTSTUDIO.photo(this)"></label>' + (S.photo ? '<button class="btn sm ghost" onclick="TTSTUDIO.nophoto()">Remove photo</button>' : '') +
   '<div class="st-act"><button class="btn" onclick="TTSTUDIO.png()">Download PNG</button>' + (FMT[S.f].print ? '<button class="btn ghost" onclick="TTSTUDIO.print()">Print / Save PDF</button>' : '') + '</div>' +
   '<label>Caption <span class="mute">ready to paste</span><textarea id="stCap" rows="7" readonly>' + e(caption()) + '</textarea></label><button class="btn sm ghost" onclick="TTSTUDIO.copyCap(this)">Copy caption</button>' +
   '</div><div class="st-prev"><canvas id="stCv"></canvas><p class="mute" id="stInfo">' + e(FMT[S.f].n + ' \u00b7 ' + FMT[S.f].s) + '</p></div></div>' + CSS;
}
var tmr; function render(){ clearTimeout(tmr); tmr = setTimeout(function(){ var cv = document.getElementById('stCv'); if (cv) draw(cv); var c = document.getElementById('stCap'); if (c) c.value = caption(); }, 120); }
function rerender(){ var b = document.querySelector('.st'); if (b) b.outerHTML = html(); }
window.TTSTUDIO = {
  html: html,
  set: function(k, v, full){ S[k] = v; keep(); if (full) rerender(); else render(); },
  tpl: function(t){ applyTpl(t); keep(); rerender(); },
  prefill: function(o){ for (var k in o) S[k] = o[k]; keep(); },
  photo: function(inp){ var f = inp.files && inp.files[0]; if (!f) return; var r = new FileReader(); r.onload = function(){ S.photo = r.result; delete IMG[S.photo]; rerender(); }; r.readAsDataURL(f); },
  nophoto: function(){ S.photo = null; rerender(); },
  png: function(){ var cv = document.createElement('canvas'); draw(cv, function(){ cv.toBlob(function(b){ var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = (BR[S.b].n + ' ' + TPL[S.t].n + ' ' + FMT[S.f].n).replace(/[^A-Za-z0-9]+/g, '_') + '.png'; document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 500); }, 'image/png'); }); },
  print: function(){ var cv = document.createElement('canvas'); draw(cv, function(){ var u = cv.toDataURL('image/png'), w = window.open(''); if (!w) return alert('Allow pop-ups to print.');
    w.document.write('<!doctype html><title>Flyer</title><style>@page{size:' + FMT[S.f].print + ';margin:0}html,body{margin:0}img{width:100%;height:100vh;object-fit:contain;display:block}</style><img src="' + u + '" onload="setTimeout(function(){print()},300)">'); w.document.close(); }); },
  copyCap: function(b){ var s = caption(); var ok = function(){ var o = b.textContent; b.textContent = 'Copied \u2713'; setTimeout(function(){ b.textContent = o; }, 1200); }; if (navigator.clipboard) navigator.clipboard.writeText(s).then(ok, function(){ prompt('Copy:', s); }); else prompt('Copy:', s); }
};
var CSS = '<style>.st{display:grid;grid-template-columns:minmax(260px,380px) 1fr;gap:18px;align-items:start}.st-form{display:flex;flex-direction:column;gap:10px}.st-form label{display:flex;flex-direction:column;gap:4px;font-size:12px;font-weight:700;color:#5b4d66}' +
 '.st-form input,.st-form select,.st-form textarea{font:inherit;font-size:14px;font-weight:400;border:1px solid #e0d3ea;border-radius:10px;padding:8px 10px;background:#fff;color:#24112f}.st-row{display:grid;grid-template-columns:1fr 1fr;gap:8px}.st-act{display:flex;gap:8px;flex-wrap:wrap}' +
 '.st-prev{position:sticky;top:10px;background:#f4eef8;border-radius:14px;padding:14px;text-align:center}.st-prev canvas{max-width:100%;max-height:72vh;border-radius:8px;box-shadow:0 8px 24px rgba(36,17,47,.25)}' +
 '@media(max-width:800px){.st{grid-template-columns:1fr}.st-prev{position:static;order:-1}}</style>';
})();
