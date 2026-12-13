/* Print Studio ⚡ Power tools (Oct 2026)
   1. Magic layouts: type your words, get 16 finished layouts.
   2. Collection Builder: one design -> every garment and color: mockups, 300 DPI print files, listings, Shopify CSV, ZIP or Library.
   3. Vectorize: turn a blurry logo or screenshot into clean, sharp vector art.
   4. Print-ready fix + cost: fixes thin lines, soft edges, off-center or oversized art; shows film cost and profit.
   5. Safety check: flags trademark / copyright risk (built-in list, plus an optional AI check with the picture). */
(function(){
'use strict';
var A = window.TTSTUDIO_API; if (!A) return;
var $ = function(id){ return document.getElementById(id); };
var PXI = A.PXI, canvas = A.canvas, S = A.S;
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function say(t, bad){ A.status(t, bad); }
function key(){ try { return sessionStorage.getItem('ttDesk') || ''; } catch(e){ return ''; } }
function ls(k, d){ try { var v = JSON.parse(localStorage.getItem('ttPro_' + k)); return v == null ? d : v; } catch(e){ return d; } }
function lsSet(k, v){ try { localStorage.setItem('ttPro_' + k, JSON.stringify(v)); } catch(e){} }
function load(src){ return new Promise(function(res, rej){ var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = function(){ rej(new Error('could not load ' + src)); }; document.head.appendChild(s); }); }
function lum(hex){ var m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return 0.5; var n = parseInt(m[1], 16); return (0.299 * (n >> 16) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255)) / 255; }
function slug(t){ return String(t || 'design').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'design'; }
function tc(t){ return String(t).toLowerCase().replace(/(^|\s|-)\S/g, function(m){ return m.toUpperCase(); }); }
function mainWords(){ var t = []; A.walkAll(function(o){ if (A.isText(o) && String(o.text || '').trim()) t.push(o); }); t.sort(function(a, b){ return b.getScaledHeight() - a.getScaledHeight(); }); return t.slice(0, 2).sort(function(a, b){ return a.getBoundingRect(true).top - b.getBoundingRect(true).top; }).map(function(o){ return String(o.text).replace(/\s+/g, ' ').trim(); }).join(' '); }
function texts(){ var out = []; A.walkAll(function(o){ if (A.isText(o) && o.text) out.push(String(o.text).replace(/\s+/g, ' ').trim()); }); return out; }
var PRICE = {tee:[35.50, 38.50, 40.00], crew:[54.50, 57.50, 59.50], hood:[73.50, 76.50, 78.50]};
var GARS = {tee:'T-shirt', crew:'Crewneck', hood:'Hoodie'}, CHEX = {black:'#1B1917', gray:'#A9A7A3', white:'#FFFFFF'}, CNAME = {black:'Black', gray:'Heather Gray', white:'White'};

/* ---------- panel ---------- */
var css = document.createElement('style');
css.textContent = '#p-pow h4{margin:14px 0 6px;font-size:13px;letter-spacing:.06em;text-transform:uppercase}#p-pow h4:first-child{margin-top:0}#p-pow .pw{border:1px solid var(--line);border-radius:12px;padding:10px;margin-bottom:10px;background:#fff}' +
  '#p-pow input,#p-pow select{width:100%;margin:3px 0}#mlList{display:grid;grid-template-columns:repeat(2,1fr);gap:6px;margin-top:8px}#mlList button{border:1px solid var(--line);border-radius:10px;padding:0;background:#f5f1ea;cursor:pointer;overflow:hidden}#mlList img{width:100%;display:block}' +
  '#mlList span{display:block;font-size:11px;font-weight:700;padding:3px}.pro-r{font-size:12.5px;line-height:1.45;margin-top:6px}.pro-r li{margin:2px 0}.pro-bad{color:#B91C1C}.pro-ok{color:#15803D}.pro-warn{color:#B45309}' +
  '#colM{position:fixed;inset:0;background:rgba(20,16,12,.72);z-index:60;display:grid;place-items:center;padding:16px}#colM[hidden]{display:none}#colM .bx{background:#fff;border-radius:16px;padding:16px;max-width:min(96vw,980px);width:100%;max-height:94vh;overflow:auto}' +
  '#colGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;margin-top:10px}#colGrid figure{margin:0;border:1px solid var(--line);border-radius:10px;overflow:hidden;background:#f3efe8}#colGrid img{width:100%;display:block}#colGrid figcaption{font-size:11px;font-weight:700;padding:4px 6px}' +
  '.pro-ck{display:inline-flex;gap:5px;align-items:center;margin:3px 10px 3px 0;font-size:13px}.pro-bar{height:8px;border-radius:99px;background:#eee;overflow:hidden;margin:8px 0}.pro-bar i{display:block;height:100%;width:0;background:#C9A24E;transition:width .3s}';
document.head.appendChild(css);
var tabs = $('ltabs'), up = $('p-up');
if (!tabs || !up) return;
var tb = document.createElement('button'); tb.dataset.p = 'pow'; tb.setAttribute('aria-pressed', 'false'); tb.textContent = '⚡ Power tools'; tabs.appendChild(tb);
var P = document.createElement('div'); P.id = 'p-pow'; P.hidden = true; up.parentNode.insertBefore(P, up.nextSibling);
P.innerHTML =
  '<div class="pw"><h4>✨ Magic layouts</h4><div class="hint">Type your words. Get 16 finished, print-ready layouts in seconds.</div>' +
  '<input id="mlT" maxlength="40" placeholder="e.g. KINGS DON\'T QUIT"><input id="mlS" maxlength="34" placeholder="Small line (optional): EST. 2026 · DAVENPORT, FL">' +
  '<button class="btn sm gold full" id="mlGo" style="margin-top:4px">Make my layouts</button><div id="mlList"></div></div>' +
  '<div class="pw"><h4>🏭 Collection Builder</h4><div class="hint">Turn this design into every garment and color: real mockups, 300 DPI print files, listings and a Shopify import file.</div><button class="btn sm dark full" id="colOpen" style="margin-top:6px">Build a collection from this design</button></div>' +
  '<div class="pw"><h4>🛠 Print-ready fix</h4><div class="hint">Fixes lines too thin to transfer, see-through pixels, specks, off-center or oversized art. Lists anything you should look at.</div><button class="btn sm gold full" id="fxGo" style="margin-top:6px">Fix print problems</button><div id="fxOut" class="pro-r"></div></div>' +
  '<div class="pw"><h4>💲 Cost &amp; profit for this print</h4><div class="grid2">' +
  '<label class="f">Blank cost $<input id="cBlank" type="number" step="0.25" min="0"></label><label class="f">Film + ink $ / sq in<input id="cFilm" type="number" step="0.005" min="0"></label>' +
  '<label class="f">Press &amp; labor $<input id="cLab" type="number" step="0.25" min="0"></label><label class="f">Selling price $<input id="cPrice" type="number" step="0.5" min="0"></label></div>' +
  '<button class="btn sm full" id="costGo" style="margin-top:4px">Figure my cost &amp; profit</button><div id="costOut" class="pro-r"></div></div>' +
  '<div class="pw"><h4>🛡 Safety check</h4><div class="hint">Checks your words for brands, teams, characters and famous slogans before you print or list.</div><button class="btn sm full" id="ipGo" style="margin-top:6px">Check this design</button><div id="ipOut" class="pro-r"></div></div>';

/* ---------- 1. Magic layouts ---------- */
function layouts(phrase, sub){
  var P0 = phrase.toUpperCase().replace(/\s+/g, ' ').trim(), w = P0.split(' '), n = w.length, half = Math.max(1, Math.ceil(n / 2));
  var w1 = w.slice(0, n > 1 ? half : 1).join(' '), w2 = n > 1 ? w.slice(half).join(' ') : P0, last = w[n - 1], first = w.slice(0, n - 1).join(' ') || P0;
  sub = (sub || '').toUpperCase().trim() || 'EST. ' + new Date().getFullYear();
  var R = [
    ['Stacked bold', 'stacked', [[[w1, 'b', 'i'], [w2, 'b', 'g'], [sub, 't', 'i']]]],
    ['Arch & crown', 'arch', [w1, 'crown', w2, sub]],
    ['Script + block', 'script', [tc(w1), w2, sub]],
    ['Badge', 'badge', [first, last.length <= 8 ? last : last.slice(0, 8), sub, {frame:'ring', icon:'star'}]],
    ['Sunburst', 'rays', [P0, sub]],
    ['Seal', 'seal', [first, last.length <= 8 ? last : last.slice(0, 8), sub]],
    ['Laurel', 'laurel', [P0, sub]],
    ['Ribbon', 'ribbon', [w1, w2, sub, 'crown']],
    ['Sunset', 'sunset', [tc(P0), sub]],
    ['Classic', 'verse', [P0, sub]],
    ['Halftone', 'halftone', [w1, w2]],
    ['Framed', 'box', [[sub, P0, 'EST. ' + new Date().getFullYear()]]],
    ['Speed', 'speed', [w1, w2, sub]],
    ['Stars', 'est', [P0, sub]],
    ['Heart', 'heart', [tc(w1), w2, sub]],
    ['Quote', 'quote', [tc(P0), sub]]
  ];
  var h = 0; for (var i = 0; i < P0.length; i++) h = (h * 31 + P0.charCodeAt(i)) % 9973;
  return R.map(function(r, i){ return {cat:'Magic', n:r[0], recipe:r[1], args:r[2], k:20000 + h * 20 + i}; });
}
var ML = [];
$('mlGo').onclick = function(){
  var t = $('mlT').value.trim(); if (!t){ $('mlT').focus(); say('Type your words first.', true); return; }
  ML = layouts(t, $('mlS').value); var box = $('mlList'); box.innerHTML = ML.map(function(x, i){ return '<button data-i="' + i + '" title="' + esc(x.n) + '"><img alt="" src="data:image/gif;base64,R0lGODlhAQABAAAAACw="><span>' + esc(x.n) + '</span></button>'; }).join('');
  say('Making your layouts…');
  var i = 0; (function next(){ if (i >= ML.length){ say('16 layouts ready. Tap one to use it, then make it yours.'); return; } var k = i++; A.renderThumb(ML[k]).then(function(u){ var im = box.querySelector('[data-i="' + k + '"] img'); if (im) im.src = u; }, function(){}).then(function(){ setTimeout(next, 0); }); })();
};
$('mlT').addEventListener('keydown', function(e){ if (e.key === 'Enter') $('mlGo').click(); });
$('mlList').addEventListener('click', function(e){ var b = e.target.closest('button'); if (!b) return; var t = ML[+b.dataset.i];
  if (canvas.getObjects().length && !confirm('Replace the current design with this layout? (Undo brings it back.)')) return;
  say('Loading fonts…'); A.applyTpl(t).then(function(){ say('Layout ready: “' + t.n + '”. Click any word to change it.'); }); });

/* ---------- 5. Safety check (built-in list) ---------- */
var IP = [
  ['Sportswear & fashion brands', /\b(nike|just do it|air jordan|jumpman|adidas|three stripes|under armour|puma|reebok|new balance|supreme|off[- ]white|gucci|louis vuitton|chanel|prada|versace|balenciaga|fendi|dior|burberry|ralph lauren|polo ralph|tommy hilfiger|calvin klein|north face|patagonia|columbia sportswear|carhartt|levi'?s|yeezy|fear of god|bape|stussy|life is good|salt life)\b/i],
  ['Food, drink & household brands', /\b(coca[- ]cola|coke|pepsi|starbucks|mcdonald'?s|burger king|wendy'?s|taco bell|chick[- ]fil[- ]a|dunkin|krispy kreme|budweiser|bud light|coors|miller lite|corona|jack daniel'?s|jim beam|crown royal|hennessy|patr[oó]n|jose cuervo|fireball|red bull|monster energy|gatorade|hershey'?s|reese'?s|oreo|doritos|cheetos|skittles|m&m'?s|stanley tumbler|yeti cooler|iphone|tesla)\b/i],
  ['Cars & machines', /\b(built ford tough|ford motor|chevy|chevrolet|ram trucks|jeep|toyota|harley[- ]davidson|john deere|caterpillar|mercedes[- ]benz|bmw|porsche|ferrari|lamborghini|corvette|camaro)\b/i],
  ['Characters, movies & games', /\b(disney|mickey|minnie|donald duck|goofy|pixar|toy story|frozen|elsa|olaf|moana|stitch|lilo|marvel|avengers|spider[- ]?man|iron man|captain america|hulk|thor|wakanda|black panther|dc comics|batman|superman|wonder woman|joker|harley quinn|star wars|jedi|darth vader|yoda|grogu|mandalorian|harry potter|hogwarts|pok[eé]mon|pikachu|nintendo|mario|luigi|zelda|sonic|minecraft|fortnite|roblox|among us|hello kitty|sanrio|barbie|bluey|peppa pig|paw patrol|cocomelon|sesame street|elmo|spongebob|looney tunes|bugs bunny|scooby[- ]doo|garfield|snoopy|peanuts|grinch|dr\.? seuss|cat in the hat|winnie the pooh|shrek|minions|despicable me|lion king|simba|care bears|my little pony|transformers|teenage mutant|ninja turtles|power rangers|star trek|game of thrones|stranger things|friends tv|the office|yellowstone|grey'?s anatomy|squid game|wednesday addams|beetlejuice|jurassic park|ghostbusters|top gun|rocky balboa|scarface|godfather)\b/i],
  ['Pro sports leagues & teams', /\b(nfl|nba|mlb|nhl|mls|wnba|ncaa|super bowl|march madness|final four|world series|stanley cup|olympics?|fifa|world cup|buccaneers|steelers|packers|49ers|niners|raiders|bengals|chargers|colts|texans|titans|commanders|vikings|seahawks|lakers|celtics|knicks|76ers|sixers|cavaliers|mavericks|nuggets|clippers|trail blazers|grizzlies|pelicans|timberwolves|yankees|red sox|dodgers|mets|cubs|astros|phillies|blue jays|orioles|white sox|mariners|padres|rockies|diamondbacks|brewers|maple leafs|canadiens|blackhawks|red wings|oilers|canucks|golden knights|kraken|islanders|flyers|sabres|tampa bay lightning|miami dolphins|dallas cowboys|new england patriots|kansas city chiefs|philadelphia eagles|chicago bulls|miami heat|orlando magic|atlanta braves|tampa bay rays|miami marlins|golden state warriors|sacramento kings|utah jazz|detroit lions|green bay)\b/i],
  ['Colleges', /\b(gators|seminoles|noles|crimson tide|roll tide|razorbacks|longhorns|hook 'em|sooners|buckeyes|wolverines|fighting irish|notre dame|nittany lions|hawkeyes|tar heels|blue devils|jayhawks|gamecocks|clemson|hokies|lsu|ole miss|fsu|usf bulls|ucf knights|go dawgs|war eagle|gig 'em|boomer sooner|geaux tigers)\b/i],
  ['Music, celebrities & public figures', /\b(taylor swift|swiftie|eras tour|beyonc[eé]|drake|kanye|rihanna|travis scott|bad bunny|elvis|michael jackson|tupac|2pac|biggie|notorious b\.?i\.?g|bob marley|whitney houston|dolly parton|morgan wallen|luke combs|kendrick lamar|nicki minaj|cardi b|lebron|jordan 23|kobe|messi|ronaldo|tom brady|serena williams|oprah|obama|trump|biden|maga|let'?s go brandon)\b/i],
  ['Famous slogans owned by companies', /\b(i'?m lovin'? it|have it your way|taste the rainbow|think different|because you'?re worth it|the happiest place on earth|got milk|melts in your mouth|finger lickin'? good|eat fresh|the ultimate driving machine|like a good neighbor|what happens in vegas|keep calm and carry on|hakuna matata|to infinity and beyond|may the force be with you|winter is coming|that'?s what she said|how you doin)\b/i]
];
var SAFE_NOTE = 'Your own words, Bible verses and your own brands (Urban Canvas, Kings Don\'t Quit, Excellence Proven Since 1/6/1971) are fine.';
function ipScan(){
  var all = texts().join(' \n '), hits = [];
  IP.forEach(function(r){ var re = new RegExp(r[1].source, 'gi'), m, seen = {}; while ((m = re.exec(all))){ var w = m[0].toLowerCase(); if (!seen[w]){ seen[w] = 1; hits.push({what:m[0], cat:r[0]}); } } });
  return {text:all, hits:hits};
}
function smallJpeg(){ var c = A.exportCanvas(40), k = Math.min(1, 512 / Math.max(c.width, c.height)), t = A.mk(Math.round(c.width * k), Math.round(c.height * k)), g = t.getContext('2d'); g.fillStyle = S.gcol === 'check' ? '#FFFFFF' : S.gcol; g.fillRect(0, 0, t.width, t.height); g.drawImage(c, 0, 0, t.width, t.height); return t.toDataURL('image/jpeg', 0.8); }
function ipHtml(r){
  var h = r.hits.length ? '<b class="pro-bad">⚠ Possible trademark or copyright risk:</b><ul>' + r.hits.map(function(x){ return '<li><b>' + esc(x.what) + '</b> · ' + esc(x.cat) + '</li>'; }).join('') + '</ul>Change these words before you print or sell, unless you have written permission.' :
    '<b class="pro-ok">✓ No brand, team or character names found in the words.</b> ' + SAFE_NOTE;
  return h + (A.selImg() || canvas.getObjects().some(function(o){ return o.type === 'image'; }) ? '<div class="pro-warn" style="margin-top:4px">This design has a picture. Pictures are not checked by the list: make sure it is yours or licensed, or use the AI check.</div>' : '') +
    '<button class="btn sm" id="ipAi" style="margin-top:6px">Ask AI for a deeper check (words + picture)</button>';
}
$('ipGo').onclick = function(){ var r = ipScan(), o = $('ipOut'); if (!r.text.trim() && !canvas.getObjects().length){ o.textContent = 'Add something to the design first.'; return; } o.innerHTML = ipHtml(r); bindAi(r); };
function bindAi(r){ var b = $('ipAi'); if (!b) return; b.onclick = function(){ b.disabled = true; b.textContent = 'Checking…';
  fetch('/api/ai_image.php?a=ipcheck', {method:'POST', headers:{'X-TT-Key':key(), 'Content-Type':'application/json'}, body:JSON.stringify({words:r.text, image:smallJpeg()})}).then(function(x){ return x.json().catch(function(){ return {error:'Server error. Is the new api/ai_image.php uploaded?'}; }); })
    .then(function(d){ var o = document.createElement('div'); o.style.marginTop = '6px';
      if (d.error){ o.innerHTML = '<span class="pro-bad">' + esc(d.error) + '</span>'; }
      else { var cl = d.risk === 'high' ? 'pro-bad' : d.risk === 'medium' ? 'pro-warn' : 'pro-ok';
        o.innerHTML = '<b class="' + cl + '">AI check: ' + esc(d.risk.toUpperCase()) + ' risk</b>' + (d.items.length ? '<ul>' + d.items.map(function(x){ return '<li><b>' + esc(x.what) + '</b>: ' + esc(x.owner) + '</li>'; }).join('') + '</ul>' : '') + (d.advice ? '<div>' + esc(d.advice) + '</div>' : '') + '<div class="hint">A helpful check, not legal advice.</div>'; }
      b.replaceWith(o); }); }; }

/* ---------- 4. Print-ready fix ---------- */
function bounds(){ var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, n = 0; canvas.getObjects().forEach(function(o){ if (!o.visible) return; var r = o.getBoundingRect(true, true); n++; x0 = Math.min(x0, r.left); y0 = Math.min(y0, r.top); x1 = Math.max(x1, r.left + r.width); y1 = Math.max(y1, r.top + r.height); }); return n ? {x0:x0, y0:y0, x1:x1, y1:y1} : null; }
function moveAll(dx, dy, k, cx, cy){ canvas.discardActiveObject(); canvas.getObjects().forEach(function(o){ var c = o.getCenterPoint(); if (k && k !== 1){ o.set({scaleX:o.scaleX * k, scaleY:o.scaleY * k}); c = new fabric.Point(cx + (c.x - cx) * k, cy + (c.y - cy) * k); } o.setPositionByOrigin(new fabric.Point(c.x + dx, c.y + dy), 'center', 'center'); o.setCoords(); }); }
function semiFrac(c){ var g = c.getContext('2d'), d = g.getImageData(0, 0, c.width, c.height).data, n = 0, s = 0, st = Math.max(1, Math.floor(d.length / 4 / 200000)); for (var p = 0; p < d.length / 4; p += st){ var a = d[p * 4 + 3]; if (a){ n++; if (a > 8 && a < 247) s++; } } return n ? s / n : 0; }
function fixAll(){
  if (!canvas.getObjects().length){ $('fxOut').textContent = 'Add something to the design first.'; return; }
  var done = [], look = [], W = S.W * PXI, H = S.H * PXI, dtf = S.prod === 'apparel' || S.prod === 'custom' || /tote|hat|jog/.test(S.prod);
  // thin outlines and hairlines
  A.walkAll(function(o){
    if (o.stroke && o.strokeWidth > 0){ var eff = o.strokeWidth * (o.strokeUniform ? 1 : (o.scaleX || 1)) / PXI; if (eff < 0.02){ var want = 0.025 * PXI / (o.strokeUniform ? 1 : (o.scaleX || 1)); o.set({strokeWidth:want}); o.dirty = true; done.push('Thickened a thin outline on “' + (o.name || o.type) + '” to 0.025″ so it transfers.'); } }
    if ((o.type === 'rect' || o.type === 'line') && !A.isText(o)){ var hh = o.getScaledHeight() / PXI, ww = o.getScaledWidth() / PXI; if (Math.min(hh, ww) > 0 && Math.min(hh, ww) < 0.03){ if (hh < ww) o.set({scaleY:o.scaleY * 0.04 / hh}); else o.set({scaleX:o.scaleX * 0.04 / ww}); o.setCoords(); done.push('Made a hairline on “' + (o.name || o.type) + '” 0.04″ thick.'); } }
    if (A.isText(o)){ var th = o.getScaledHeight() / PXI; if (th < 0.18 && String(o.text).trim()) look.push('Small text “' + esc(String(o.text).slice(0, 24)) + '” is only ' + th.toFixed(2) + '″ tall. Text under about 0.2″ can blur or lose detail.'); }
  });
  // images: soft edges and specks
  canvas.getObjects().filter(function(o){ return o.type === 'image'; }).forEach(function(o){
    var el = o._element; if (dtf && semiFrac(el) > 0.03){ A.swap(o, A.T_despeck(A.T_hard(el)), {k:1}); done.push('Cleaned soft, see-through edges and specks on “' + (o.name || 'image') + '” (DTF prints them weak).'); }
    var dpi = Math.round(el.width * (o.ttDetail || 1) / (o.getScaledWidth() / PXI)); if (dpi < 150) look.push('“' + esc(o.name || 'Image') + '” is only ' + dpi + ' DPI at this size. Select it and use ✨ AI upscale or Vectorize.');
  });
  // too big for the print area, or off-center
  var b = bounds(), m = 0.02 * Math.min(W, H);
  if (b){ var bw = b.x1 - b.x0, bh = b.y1 - b.y0;
    if (b.x0 < -1 || b.y0 < -1 || b.x1 > W + 1 || b.y1 > H + 1){ var k = Math.min((W - 2 * m) / bw, (H - 2 * m) / bh, 1), cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2; moveAll(W / 2 - cx, H / 2 - cy, k, cx, cy); done.push('Pulled the design back inside the print area' + (k < 1 ? ' and scaled it to fit' : '') + '.'); b = bounds(); }
    var off = ((b.x0 + b.x1) / 2 - W / 2) / PXI; if (S.pl !== 'chest' && Math.abs(off) > 0.25){ moveAll(-off * PXI, 0); done.push('Centered the design (it was ' + Math.abs(off).toFixed(2) + '″ off).'); } }
  canvas.requestRenderAll(); if (done.length) A.snap(true); A.refresh && A.refresh();
  $('fxOut').innerHTML = (done.length ? '<b class="pro-ok">Fixed:</b><ul>' + done.map(function(x){ return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '<b class="pro-ok">✓ Nothing needed fixing.</b>') + (look.length ? '<b class="pro-warn">Take a look:</b><ul>' + look.map(function(x){ return '<li>' + x + '</li>'; }).join('') + '</ul>' : '') + (done.length ? '<div class="hint">Undo brings back the original.</div>' : '');
  say(done.length ? done.length + ' fix' + (done.length > 1 ? 'es' : '') + ' made.' : 'Print-ready check done.');
}
$('fxGo').onclick = fixAll;

/* ---------- cost & profit ---------- */
var BLANK = ls('blank', {tee:4.25, crew:9.00, hood:13.50}), FILM = ls('film', 0.025), LAB = ls('lab', 1.00);
function curG(){ return S.prod === 'apparel' ? S.gar : null; }
function costInit(){ var g = curG(); $('cBlank').value = g ? BLANK[g] : ls('blankOther', 3.00); $('cFilm').value = FILM; $('cLab').value = LAB; $('cPrice').value = g ? PRICE[g][0] : 32.50; }
costInit();
tb.addEventListener('click', costInit);
$('costGo').onclick = function(){
  var g = curG(), blank = +$('cBlank').value || 0, film = +$('cFilm').value || 0, lab = +$('cLab').value || 0, price = +$('cPrice').value || 0;
  if (g){ BLANK[g] = blank; lsSet('blank', BLANK); } else lsSet('blankOther', blank); lsSet('film', film); lsSet('lab', lab);
  if (!canvas.getObjects().length){ $('costOut').textContent = 'Add something to the design first.'; return; }
  var c = A.exportCanvas(50), st = A.inkStats(c);
  if (!st.box){ $('costOut').textContent = 'Nothing would print.'; return; }
  var bw = (st.box[2] - st.box[0] + 1) / 50 + 0.25, bh = (st.box[3] - st.box[1] + 1) / 50 + 0.25, sq = bw * bh, filmC = sq * film;
  var stripe = price * 0.035 + 0.30, tax = price * 7 / 107, cost = blank + filmC + lab, profit = price - cost - stripe - tax, pct = price ? profit / price * 100 : 0;
  var cl = pct >= 35 ? 'pro-ok' : pct >= 25 ? 'pro-warn' : 'pro-bad';
  $('costOut').innerHTML = '<table style="width:100%;font-size:12.5px"><tr><td>Film + ink (' + bw.toFixed(1) + '″ × ' + bh.toFixed(1) + '″ = ' + sq.toFixed(0) + ' sq in)</td><td style="text-align:right">$' + filmC.toFixed(2) + '</td></tr>' +
    '<tr><td>Blank</td><td style="text-align:right">$' + blank.toFixed(2) + '</td></tr><tr><td>Press &amp; labor</td><td style="text-align:right">$' + lab.toFixed(2) + '</td></tr>' +
    '<tr><td>Stripe fee (3.5% + 30¢)</td><td style="text-align:right">$' + stripe.toFixed(2) + '</td></tr><tr><td>Sales tax you cover (7%)</td><td style="text-align:right">$' + tax.toFixed(2) + '</td></tr>' +
    '<tr style="border-top:1px solid #ddd"><td><b>Profit at $' + price.toFixed(2) + '</b></td><td style="text-align:right"><b class="' + cl + '">$' + profit.toFixed(2) + ' (' + pct.toFixed(0) + '%)</b></td></tr></table>' +
    (pct < 35 ? '<div class="pro-bad">Below your 35% minimum. Raise the price to $' + Math.ceil((cost + 0.30) / (1 - 0.035 - 7 / 107 - 0.35) * 2) / 2 + ' or make the print smaller.</div>' : '<div class="pro-ok">Above your 35% minimum. ✓</div>') +
    '<div class="hint">Shipping is paid by the customer. Edit the costs above to match your real numbers; they are saved on this computer.</div>';
};

/* ---------- 3. Vectorize ---------- */
var itP = null;
function tracer(){ return itP || (itP = load('vendor/imagetracer-1.2.6.js')); }
function vectorize(n){
  var o = A.selImg(); if (!o) return; var src = o._element, k = Math.min(1, 1200 / Math.max(src.width, src.height)), c = A.mk(Math.round(src.width * k), Math.round(src.height * k));
  c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
  say('Tracing your art into sharp vector shapes…');
  tracer().then(function(){ return new Promise(function(res){ setTimeout(res, 30); }); }).then(function(){
    var im = c.getContext('2d').getImageData(0, 0, c.width, c.height);
    var svg = ImageTracer.imagedataToSVG(im, {numberofcolors:n, colorsampling:2, colorquantcycles:3, ltres:1, qtres:1, pathomit:Math.max(4, Math.round(c.width / 150)), blurradius:n <= 4 ? 1 : 0, roundcoords:1, strokewidth:0, linefilter:true, viewbox:true, desc:false});
    return new Promise(function(res){ fabric.loadSVGFromString(svg, function(objs, opt){ res({objs:objs, opt:opt}); }); });
  }).then(function(r){
    var keep = r.objs.filter(function(p){ var f = String(p.fill || ''), a = /rgba?\([^)]*,\s*([\d.]+)\)$/.exec(f); return p.opacity !== 0 && !(a && +a[1] < 0.05) && p.fillOpacity !== 0; });
    if (!keep.length){ say('Nothing to trace. Try more colors.', true); return; }
    var g = fabric.util.groupSVGElements(keep, r.opt), cp = o.getCenterPoint(), sw = o.getScaledWidth();
    g.set({name:'Vector art', ttKind:'shape'}); g.scaleToWidth(sw); g.set({angle:o.angle || 0});
    canvas.remove(o); canvas.add(g); g.setPositionByOrigin(cp, 'center', 'center'); g.setCoords(); canvas.setActiveObject(g); canvas.requestRenderAll(); A.snap(true); A.refresh && A.refresh();
    say('Vectorized into ' + keep.length + ' shapes. It prints sharp at any size. Undo if you want the original back.');
  }).catch(function(e){ say('Could not vectorize (' + e.message + ').', true); });
}
var pb = $('propBody');
function inject(){
  if (!pb || $('vecBox') || !pb.querySelector('[data-t="up"]')) return;
  var d = document.createElement('div'); d.className = 'sect'; d.id = 'vecBox';
  d.innerHTML = '<b>✏️ Vectorize</b> <span class="hint">blurry logo → crisp vector art</span><div class="row" style="margin-top:6px;gap:6px"><select id="vecN" style="flex:1"><option value="2">2 colors (one-color logo)</option><option value="4" selected>4 colors</option><option value="8">8 colors</option><option value="16">16 colors (detailed)</option></select><button class="btn sm gold" id="vecGo" style="flex:0 0 auto">Vectorize</button></div>' +
    '<div class="hint" style="margin-top:4px">Best for logos, text and flat art. For photos, use AI upscale instead.</div>';
  var ai = $('aiBox'); if (ai && ai.nextSibling) pb.insertBefore(d, ai.nextSibling); else { var first = pb.querySelector('.sect'); if (first) pb.insertBefore(d, first); else pb.appendChild(d); }
  $('vecGo').onclick = function(){ vectorize(+$('vecN').value); };
}
if (pb) new MutationObserver(inject).observe(pb, {childList:true, subtree:true});

/* ---------- 2. Collection Builder ---------- */
var M = document.createElement('div'); M.id = 'colM'; M.hidden = true; document.body.appendChild(M);
M.innerHTML = '<div class="bx"><div class="row" style="gap:8px;flex-wrap:wrap"><b style="font-size:17px;flex:1">🏭 Collection Builder</b><button class="btn sm" id="colX" style="flex:0 0 auto">Close</button></div>' +
  '<div class="hint">One design → every garment and color: real mockups, 300 DPI print files, listing copy and a Shopify import file. Takes about a minute.</div>' +
  '<div class="row" style="gap:10px;flex-wrap:wrap;margin-top:8px;align-items:flex-start"><div style="flex:1;min-width:220px"><label class="f">Collection name</label><input id="colN" maxlength="40"></div>' +
  '<div style="flex:1;min-width:220px"><label class="f">Garments</label>' + Object.keys(GARS).map(function(g){ return '<label class="pro-ck"><input type="checkbox" class="colG" value="' + g + '" checked>' + GARS[g] + '</label>'; }).join('') + '</div>' +
  '<div style="flex:1;min-width:220px"><label class="f">Colors</label>' + Object.keys(CNAME).map(function(c){ return '<label class="pro-ck"><input type="checkbox" class="colC" value="' + c + '" checked>' + CNAME[c] + '</label>'; }).join('') + '</div></div>' +
  '<label class="pro-ck" style="margin-top:6px"><input type="checkbox" id="colInk" checked> Make a dark-ink version for white shirts (light ink disappears on white)</label>' +
  '<div class="row" style="gap:8px;margin-top:8px"><button class="btn gold" id="colGo" style="flex:0 0 auto">Build my collection</button><span class="hint" id="colSt" style="flex:1"></span></div><div class="pro-bar"><i id="colBar"></i></div>' +
  '<div id="colIp" class="pro-r"></div><div id="colGrid"></div>' +
  '<div class="row" id="colAct" hidden style="gap:8px;flex-wrap:wrap;margin-top:10px"><button class="btn gold" id="colZip" style="flex:0 0 auto">⬇ Download everything (ZIP)</button><button class="btn dark" id="colLib" style="flex:0 0 auto">Save to Library</button><button class="btn" id="colCsv" style="flex:0 0 auto">⬇ Shopify import CSV</button><span class="hint" id="colAct2" style="flex:1"></span></div></div>';
$('colX').onclick = function(){ M.hidden = true; };
$('colOpen').onclick = function(){
  if (!canvas.getObjects().length){ say('Add something to the design first.', true); return; }
  var t = [mainWords()].filter(Boolean); $('colN').value = $('colN').value || tc((t[0] || A.fileName().replace(/^STUDIO_|\.png$/g, '').replace(/[_-]+/g, ' ')).slice(0, 40));
  var r = ipScan(); $('colIp').innerHTML = r.hits.length ? '<b class="pro-bad">⚠ Safety check: ' + r.hits.map(function(x){ return esc(x.what); }).join(', ') + ' may be a trademark. Fix it before you list this collection.</b>' : '';
  M.hidden = false;
};
var OUT = null;
function blobOf(c, type, q){ return new Promise(function(res){ c.toBlob(res, type, q); }); }
function restoreTo(j){ return new Promise(function(res){ A.restore(j, function(){ res(); }); }); }
function darkInk(){ var map = {}; A.colorsIn().forEach(function(c){ var hex = String(c.c || c).toUpperCase(); if (/^#[0-9A-F]{6}$/.test(hex) && lum(hex) > 0.72) map[hex] = '#1C1815'; }); if (Object.keys(map).length) A.swapColors(map); return Object.keys(map).length; }
function csvCell(v){ v = String(v == null ? '' : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
function parseListing(t){ var g = function(h){ var m = new RegExp(h + '\\n([\\s\\S]*?)(\\n\\n[A-Z ()0-9]+\\n|$)').exec(t); return m ? m[1].trim() : ''; }; return {title:g('TITLE'), desc:g('DESCRIPTION'), tags:g('TAGS \\(13\\)')}; }
function shopifyCsv(o){
  var H = ['Handle','Title','Body (HTML)','Vendor','Product Category','Type','Tags','Published','Option1 Name','Option1 Value','Option2 Name','Option2 Value','Variant SKU','Variant Grams','Variant Inventory Tracker','Variant Inventory Policy','Variant Fulfillment Service','Variant Price','Variant Requires Shipping','Variant Taxable','Image Src','Image Position','Status'];
  var rows = [H], GR = {tee:227, crew:590, hood:862}, TY = {tee:'T-Shirt', crew:'Sweatshirt', hood:'Hoodie'};
  o.gars.forEach(function(g){ var L = parseListing(o.listing[g]), h = slug(o.name) + '-' + g, first = true;
    o.colors.forEach(function(c){ ['S','M','L','XL','2XL','3XL'].forEach(function(z){ var t = z === '2XL' ? 1 : z === '3XL' ? 2 : 0;
      rows.push([h, first ? L.title : '', first ? '<p>' + esc(L.desc).replace(/\n\n/g, '</p><p>').replace(/\n/g, '<br>') + '</p>' : '', first ? 'Threaded Truths' : '', '', first ? TY[g] : '', first ? L.tags : '', first ? 'TRUE' : '', 'Color', CNAME[c], 'Size', z,
        (slug(o.name) + '-' + g + '-' + c + '-' + z).toUpperCase(), GR[g], '', 'continue', 'manual', PRICE[g][t].toFixed(2), 'TRUE', 'TRUE', '', '', first ? 'draft' : '']); first = false; }); }); });
  return rows.map(function(r){ return r.map(csvCell).join(','); }).join('\n');
}
$('colGo').onclick = function(){
  var gars = [].map.call(document.querySelectorAll('.colG:checked'), function(x){ return x.value; }), colors = [].map.call(document.querySelectorAll('.colC:checked'), function(x){ return x.value; });
  if (!gars.length || !colors.length){ $('colSt').textContent = 'Pick at least one garment and one color.'; return; }
  var name = $('colN').value.trim() || 'Collection', sl = slug(name), inkOn = $('colInk').checked, j0 = A.json(), keepMK = {g:A.MK.g, col:A.MK.col}, side = S.pl;
  var steps = gars.length * (colors.length + 1), done = 0, out = {name:name, gars:gars, colors:colors, files:[], mock:[], listing:{}}, grid = $('colGrid'), btn = $('colGo');
  btn.disabled = true; grid.innerHTML = ''; $('colAct').hidden = true; S.prod = 'apparel';
  var tick = function(t){ done++; $('colBar').style.width = Math.round(done / steps * 100) + '%'; $('colSt').textContent = t; };
  var seq = Promise.resolve();
  gars.forEach(function(g){
    seq = seq.then(function(){ return restoreTo(j0); }).then(function(){ A.setGar(g, CHEX.black); A.MK.g = g;
      out.listing[g] = A.listing(gars.indexOf(g));
      return A.pngBlob(A.postFile(A.exportCanvas(300))).then(function(b){ out.files.push({path:'print-files/' + sl + '_' + g + '_' + side + (colors.indexOf('white') > -1 && inkOn ? '_light-ink' : '') + '.png', blob:b}); tick(GARS[g] + ': print file made'); }); });
    colors.forEach(function(c){
      seq = seq.then(function(){ var p = Promise.resolve(), swapped = 0;
        if (c === 'white' && inkOn){ swapped = darkInk(); }
        A.setGar(g, CHEX[c]); A.MK.g = g; A.MK.col = c;
        if (c === 'white' && inkOn && swapped) p = A.pngBlob(A.postFile(A.exportCanvas(300))).then(function(b){ out.files.push({path:'print-files/' + sl + '_' + g + '_' + side + '_dark-ink-for-white.png', blob:b}); });
        return p.then(function(){ return A.drawMock(); }).then(function(){ return blobOf($('mkC'), 'image/jpeg', 0.9); }).then(function(b){
          var path = 'mockups/' + sl + '_' + g + '_' + c + '.jpg'; out.mock.push({path:path, blob:b, label:GARS[g] + ' · ' + CNAME[c]}); out.files.push({path:path, blob:b});
          var f = document.createElement('figure'); f.innerHTML = '<img alt=""><figcaption>' + esc(GARS[g] + ' · ' + CNAME[c]) + '</figcaption>'; f.querySelector('img').src = URL.createObjectURL(b); grid.appendChild(f);
          tick(GARS[g] + ' · ' + CNAME[c] + ': mockup made'); return restoreTo(j0); }); });
    });
  });
  seq.then(function(){
    gars.forEach(function(g){ out.files.push({path:'listings/' + sl + '_' + g + '.txt', blob:new Blob([out.listing[g] + '\n\nCOLORS: ' + colors.map(function(c){ return CNAME[c]; }).join(', ') + '\nSIZES: S–3XL\nPRICE: $' + PRICE[g][0].toFixed(2) + ' (2XL $' + PRICE[g][1].toFixed(2) + ', 3XL $' + PRICE[g][2].toFixed(2) + ')\n'], {type:'text/plain'})}); });
    out.csv = shopifyCsv(out); out.files.push({path:'shopify-products.csv', blob:new Blob([out.csv], {type:'text/csv'})});
    out.files.push({path:'README.txt', blob:new Blob(['COLLECTION: ' + name + '\n\nmockups/      real-product mockups, ready for listings and social posts\nprint-files/  300 DPI print files (light ink for black and gray; dark-ink version for white shirts)\nlistings/     title, description and 13 tags for Etsy, Shopify or your store\nshopify-products.csv  Shopify > Products > Import. Products come in as DRAFTS so you can add the mockup pictures and check them before they go live.\n\nMade with Print Studio · Urban Canvas Command Center\n'], {type:'text/plain'})});
    OUT = out; $('colAct').hidden = false; $('colSt').textContent = 'Done: ' + out.mock.length + ' mockups, ' + out.files.filter(function(f){ return /print-files/.test(f.path); }).length + ' print files, ' + gars.length + ' listings and a Shopify file.'; say('Collection ready.');
  }).catch(function(e){ $('colSt').textContent = 'Something went wrong: ' + e.message; }).then(function(){ btn.disabled = false; A.MK.g = keepMK.g; A.MK.col = keepMK.col; return restoreTo(j0); }).then(function(){ A.refresh && A.refresh(); });
};
var zipP = null;
function zipReady(){ return zipP || (zipP = load('vendor/jszip-3.10.1.min.js')); }
function dl(blob, name){ var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); }
$('colZip').onclick = function(){ if (!OUT) return; $('colAct2').textContent = 'Zipping…'; zipReady().then(function(){ var z = new JSZip(), root = z.folder(slug(OUT.name)); OUT.files.forEach(function(f){ root.file(f.path, f.blob); }); return z.generateAsync({type:'blob'}); }).then(function(b){ dl(b, slug(OUT.name) + '-collection.zip'); $('colAct2').textContent = 'Downloaded.'; }, function(e){ $('colAct2').textContent = 'Zip failed: ' + e.message; }); };
$('colCsv').onclick = function(){ if (OUT) dl(new Blob([OUT.csv], {type:'text/csv'}), slug(OUT.name) + '-shopify-products.csv'); };
function lib(a, body, q){ var o = {method:'POST', headers:{'X-TT-Key':key()}}; if (body instanceof FormData) o.body = body; else { o.headers['Content-Type'] = 'application/json'; o.body = JSON.stringify(body); } return fetch('/api/library.php?a=' + a + (q || ''), o).then(function(r){ return r.json().catch(function(){ return {error:'Server error'}; }); }); }
$('colLib').onclick = function(){ if (!OUT) return; var nm = OUT.name.replace(/[^A-Za-z0-9 ._()&+,#@-]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40) || 'Collection', root = '1_Print_Files/Collections/' + nm, st = $('colAct2');
  st.textContent = 'Saving to Library…';
  lib('mkdir', {dir:'1_Print_Files', name:'Collections'}).then(function(){ return lib('mkdir', {dir:'1_Print_Files/Collections', name:nm}); })
    .then(function(){ return Promise.all(['mockups', 'print-files', 'listings'].map(function(d){ return lib('mkdir', {dir:root, name:d}); })); })
    .then(function(){ var groups = {}; OUT.files.forEach(function(f){ var d = f.path.indexOf('/') > -1 ? root + '/' + f.path.split('/')[0] : root; (groups[d] = groups[d] || []).push(f); });
      return Object.keys(groups).reduce(function(p, d){ return p.then(function(){ var fd = new FormData(); fd.append('a', 'upload'); fd.append('dir', d); groups[d].forEach(function(f){ fd.append('f[]', f.blob, f.path.split('/').pop()); }); return lib('upload', fd); }); }, Promise.resolve()); })
    .then(function(r){ st.textContent = r && r.error ? 'Library: ' + r.error : 'Saved to Library › Print files › Collections › ' + nm + '.'; }, function(e){ st.textContent = 'Could not save: ' + e.message; }); };

window.TTPRO = {layouts:layouts, ipScan:ipScan, fixAll:fixAll, vectorize:vectorize};
})();
