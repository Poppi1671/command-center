/* Print Studio · AI art generator.
   Pro: OpenAI image model through api/ai_image.php (your key stays on your server; transparent PNGs).
   Free (beta): Pollinations community service, no key, best effort. Results drop straight onto the design as layers. */
(function(){
'use strict';
var $ = function(id){ return document.getElementById(id); }, API = window.TTSTUDIO_API;
window.TTAI = {setPrompt:function(t){ $('aiPrompt').value = t; A.mode = 'text'; }, api:function(a, b){ return api(a, b); }};
var A = {eng:'pro', mode:'text', style:'vintage', col:'full', turn:'clean line art illustration, bold black outlines', photo:null, pro:null};
var STYLES = [
  ['vintage','Vintage badge','vintage distressed badge illustration, retro americana, screen-print look'],
  ['retro','Retro 70s','retro 1970s sunset style illustration, bold rounded shapes'],
  ['cartoon','Bold cartoon','bold cartoon illustration, thick clean outlines, flat colors'],
  ['mascot','Mascot logo','sports mascot logo illustration, aggressive confident pose, thick outlines'],
  ['line','Line art','clean single-weight line art, minimal, elegant'],
  ['water','Watercolor','soft watercolor painting with crisp silhouette edges'],
  ['real','Realistic','highly detailed realistic illustration, dramatic lighting'],
  ['icon','Minimal icon','minimal flat vector icon, simple geometric shapes'],
  ['glass','Stained glass','stained glass window style, bold black leading lines, jewel colors'],
  ['graffiti','Graffiti','urban graffiti street art style, spray paint texture'],
  ['pop','Pop art','pop art comic style, halftone dots, bold outlines'],
  ['chrome','3D chrome','glossy 3D chrome metal style'],
  ['wood','Woodcut','woodcut engraving style, fine hatching, black ink'],
  ['tattoo','Tattoo flash','traditional tattoo flash style, bold lines, limited palette'],
  ['kawaii','Cute kawaii','cute kawaii style, rounded shapes, happy expression'],
  ['psy','Psychedelic','psychedelic groovy style, flowing shapes, vibrant colors']
];
var IDEAS = ['a lion wearing a gold crown, roaring, facing forward','praying hands with sunrise rays behind them','an eagle soaring over mountain peaks','a basketball on fire with motion lines','a vintage pickup truck carrying a Christmas tree','a crown with laurel leaves and a cross in the center','a dove carrying an olive branch','a family tree with roots and hearts','a heavy-duty flatbed tow truck, side view','a heart made of hands holding each other','a microphone with music notes and stars','a graduation cap with a diploma and stars','a open Bible with light rays shining out','a chess king piece wearing sunglasses','a sunflower field under a big sun'];
var BLOCK = /\b(disney|mickey|minnie|marvel|spider-?man|batman|superman|avengers|pok[eé]mon|pikachu|nike|jumpman|adidas|gucci|louis vuitton|chanel|supreme|nfl|nba|mlb|nhl|cowboys|lakers|yankees|patriots|barbie|hello kitty|spongebob|simpsons|super mario|sonic the|star wars|harry potter|coca-?cola|mcdonald'?s|looney|bugs bunny|snoopy|peanuts|bluey|paw patrol|frozen elsa)\b/i;
var COLS = {full:'vivid full color', brand:'limited palette of metallic gold, black and cream only', one:'single solid color only, one-color screen print look', bw:'black and white only, no gray'};

function seg(id, k, after){ $(id).addEventListener('click', function(e){ var b = e.target.closest('button'); if (!b) return; A[k] = b.dataset.v; [].forEach.call($(id).children, function(x){ x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); after && after(); }); }
$('aiStyle').innerHTML = STYLES.map(function(s, i){ return '<button data-v="' + s[0] + '" aria-pressed="' + (i === 0) + '">' + s[1] + '</button>'; }).join('');
seg('aiStyle', 'style'); seg('aiCol', 'col'); seg('aiTurn', 'turn');
seg('aiEng', 'eng', function(){ $('aiProOpts').hidden = A.eng !== 'pro'; status(); });
seg('aiMode', 'mode', function(){ $('aiPhotoBox').hidden = A.mode !== 'photo'; $('aiPrompt').placeholder = A.mode === 'photo' ? 'Optional: anything to add (e.g. add a crown, keep the smile)' : 'e.g. a lion wearing a gold crown, roaring, facing forward'; });
var IDB = window.TTIDEAS || [], IF = {q:'', tag:'', niche:''};
function useIdea(x){ $('aiPrompt').value = x[1]; var b = document.querySelector('#aiStyle [data-v="' + x[4] + '"]'); if (b) b.click(); var m = document.querySelector('#aiMode [data-v=text]'); if (m && A.mode !== 'text') m.click(); say('Loaded “' + x[0] + '”. Adjust anything, then Generate.'); $('aiPrompt').focus(); }
function drawIdeas(){
  var niches = IDB.map(function(x){ return x[2]; }).filter(function(n, i, a){ return a.indexOf(n) === i; }).sort();
  if (!$('ifNiche').options.length) $('ifNiche').innerHTML = '<option value="">Every niche (' + niches.length + ')</option>' + niches.map(function(n){ return '<option>' + n + '</option>'; }).join('');
  var q = IF.q.toLowerCase().trim(), words = q.split(/\s+/).filter(Boolean), list = IDB.filter(function(x){ var hay = (x[0] + ' ' + x[1] + ' ' + x[2] + ' ' + x[3]).toLowerCase(); return (!IF.tag || x[3].split(' ').indexOf(IF.tag) > -1) && (!IF.niche || x[2] === IF.niche) && words.every(function(w){ return hay.indexOf(w) > -1; }); });
  var badge = function(t){ return t.split(' ').map(function(k){ return {hot:'🔥', pop:'⭐', q4:'🎄', evg:''}[k] || ''; }).join(''); };
  $('ifCount').textContent = list.length + ' of ' + IDB.length + ' ideas';
  $('ifList').innerHTML = list.length ? list.map(function(x){ return '<button class="btn sm" data-i="' + IDB.indexOf(x) + '" style="justify-content:space-between;text-align:left;font-weight:600;background:#fff"><span><b>' + x[0] + '</b> <span class="hint">· ' + x[2] + '</span></span><span>' + badge(x[3]) + '</span></button>'; }).join('') : '<span class="hint">No ideas match. Try another word, or type your own below.</span>';
}
$('ifQ').addEventListener('input', function(){ IF.q = this.value; drawIdeas(); });
$('ifNiche').addEventListener('change', function(){ IF.niche = this.value; drawIdeas(); });
$('ifTag').addEventListener('click', function(e){ var b = e.target.closest('button'); if (!b) return; IF.tag = b.dataset.v; [].forEach.call(this.children, function(x){ x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); drawIdeas(); });
$('ifList').addEventListener('click', function(e){ var b = e.target.closest('[data-i]'); if (b) useIdea(IDB[+b.dataset.i]); });
$('aiIdea').onclick = function(){ var pool = IDB.filter(function(x){ return /hot|pop/.test(x[3]); }); if (pool.length) useIdea(pool[Math.floor(Math.random() * pool.length)]); else $('aiPrompt').value = IDEAS[Math.floor(Math.random() * IDEAS.length)]; };
drawIdeas();
function say(t, err){ var s = $('aiSt'); s.textContent = t || ''; s.className = 'status' + (err ? ' err' : ''); }

function api(a, body){ return fetch('/api/ai_image.php?a=' + a, {method: body ? 'POST' : 'GET', headers: {'X-TT-Key': API.key(), 'Content-Type': 'application/json'}, body: body ? JSON.stringify(body) : undefined}).then(function(r){ return r.json().catch(function(){ return {error:'Server error (' + r.status + '). Is api/ai_image.php uploaded?'}; }); }); }
function status(){
  if (A.eng === 'free'){ $('aiStat').innerHTML = 'Free community service: no key needed, slower, square-ish images, no transparency (the background is removed for you). Good for ideas; use Pro for final prints.'; return; }
  if (!API.key()){ $('aiStat').innerHTML = 'Open Print Studio from the Command Center (logged in) to use Pro.'; return; }
  api('status').then(function(d){ A.pro = d; if (d.error){ $('aiStat').textContent = d.error; return; }
    $('aiStat').innerHTML = d.configured ? 'Pro connected · key …' + d.key_end + ' · ' + d.model + ' · this month: <b>' + d.month.images + '</b> images ≈ $' + d.month.cost.toFixed(2) : 'Pro needs your OpenAI API key: open <b>Settings (Pro)</b> below. Or switch to Free (beta).';
    if (d.model) $('aiModel').placeholder = d.model; });
}
$('aiSave').onclick = function(){ var k = $('aiKey').value.trim(), m = $('aiModel').value.trim(), tm = $('aiTModel').value.trim(), body = {}; if (k) body.key = k; if (m) body.model = m; if (tm) body.text_model = tm;
  if (!k && !m && !tm){ say('Paste your key or a model name first.', true); return; }
  if (k && !/^sk-[A-Za-z0-9_\-]{20,}$/.test(k)){ say('That does not look like an OpenAI key (it starts with sk-).', true); return; }
  api('settings', body).then(function(d){ if (d.error){ say(d.error, true); return; } $('aiKey').value = ''; say('Settings saved.'); status(); }); };

$('aiPhoto').onchange = function(){ var f = this.files[0]; if (!f) return; var r = new FileReader(); r.onload = function(){ A.photo = r.result; $('aiPhotoName').textContent = f.name; }; r.readAsDataURL(f); this.value = ''; };
function photoData(){ if (A.photo) return A.photo; var o = API.selImg(); if (!o) return null; var el = o._element, k = Math.min(1, 1536 / Math.max(el.width, el.height)), c = API.mk(el.width * k, el.height * k), g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(el, 0, 0, c.width, c.height); return c.toDataURL('image/png'); }

function buildPrompt(subject){
  var st = STYLES.filter(function(s){ return s[0] === A.style; })[0], dark = API.inkLight();
  var p = subject + '. Style: ' + st[2] + '. Colors: ' + COLS[A.col] + '.';
  if ($('aiPrint').checked) p += ' A single centered t-shirt graphic, isolated on a plain solid ' + (A.eng === 'pro' && $('aiTr').checked ? 'transparent' : 'white') + ' background, nothing touching the edges, no mockup, no shirt, no frame, no border, high contrast, crisp clean edges, bold readable shapes, print-ready for DTF printing' + (dark ? ', designed to stand out on a dark shirt' : '') + '. No text, no letters, no words, no watermark.';
  return p;
}
function toCanvas(src){ return new Promise(function(res, rej){ var im = new Image(); im.crossOrigin = 'anonymous'; im.onload = function(){ var c = API.mk(im.naturalWidth, im.naturalHeight); c.getContext('2d').drawImage(im, 0, 0); res(c); }; im.onerror = function(){ rej(new Error('image did not load')); }; im.src = src; }); }
function hasPlainBg(c){ var g = c.getContext('2d'), d = g.getImageData(0, 0, c.width, c.height).data, W = c.width, H = c.height, n = 0, opq = 0; [[0,0],[W-1,0],[0,H-1],[W-1,H-1],[W>>1,0],[0,H>>1],[W-1,H>>1],[W>>1,H-1]].forEach(function(p){ var i = (p[1] * W + p[0]) * 4; n++; if (d[i + 3] > 200) opq++; }); return opq >= 5; }
function finish(c){ if ($('aiAuto').checked && hasPlainBg(c) && window.TTSTUDIO_API.T) return window.TTSTUDIO_API.T.bg(c, 'auto', 34, null, true); return c; }
var RESULTS = [];
function show(list){
  RESULTS = list; $('aiOut').innerHTML = list.map(function(c, i){ var k = 260 / Math.max(c.width, c.height), t = API.mk(c.width * k, c.height * k); t.getContext('2d').drawImage(c, 0, 0, t.width, t.height);
    return '<div style="border:1px solid var(--line);border-radius:10px;padding:5px;background:repeating-conic-gradient(#e9e4dc 0 25%,#fff 0 50%) 0 0/14px 14px"><img src="' + t.toDataURL() + '" style="width:100%;display:block;border-radius:6px"><div class="grid2" style="margin-top:5px"><button class="btn sm gold" data-add="' + i + '">Add</button><button class="btn sm" data-dl="' + i + '">Save</button></div></div>'; }).join('');
}
$('aiOut').addEventListener('click', function(e){ var a = e.target.closest('[data-add]'), d = e.target.closest('[data-dl]');
  if (a){ var c = RESULTS[+a.dataset.add], im = API.addImageCanvas(c, 'AI art', {fill:0.85}); im.ttOrig = im.ttRestore; API.status('AI art added. Use the tools on the right to clean it up, then run the print check.'); }
  if (d){ RESULTS[+d.dataset.dl].toBlob(function(b){ var l = document.createElement('a'); l.href = URL.createObjectURL(b); l.download = 'AI-ART_' + Date.now() + '.png'; document.body.appendChild(l); l.click(); l.remove(); }, 'image/png'); } });

$('aiGo').onclick = function(){
  var subject = $('aiPrompt').value.trim(), photo = A.mode === 'photo';
  if (!subject && !photo){ say('Describe the art first, or tap 💡 for an idea.', true); return; }
  if (BLOCK.test(subject)){ say('That mentions a brand or a famous character. We can only print original art. Describe your own version instead.', true); return; }
  var n = +$('aiN').value, size = $('aiShape').value, btn = $('aiGo'); btn.disabled = true;
  var done = function(){ btn.disabled = false; };
  if (A.eng === 'free'){
    if (photo){ say('“From a photo” needs Pro.', true); done(); return; }
    var wh = size.split('x'), p = buildPrompt(subject), jobs = [];
    say('Generating ' + n + ' image' + (n > 1 ? 's' : '') + ' (free, can take up to a minute)…');
    for (var i = 0; i < n; i++) jobs.push(toCanvas('https://image.pollinations.ai/prompt/' + encodeURIComponent(p) + '?width=' + wh[0] + '&height=' + wh[1] + '&seed=' + Math.floor(Math.random() * 1e9) + '&nologo=true&model=flux').then(finish).catch(function(){ return null; }));
    Promise.all(jobs).then(function(r){ r = r.filter(Boolean); if (!r.length) say('The free service did not answer. Try again in a minute, or use Pro.', true); else { show(r); say(r.length + ' ready. Tap Add to put one on the design.'); } done(); });
    return;
  }
  if (!API.key()){ say('Open Print Studio from the Command Center (logged in) to use Pro.', true); done(); return; }
  var body = {prompt: photo ? ('Redraw this photo as a ' + A.turn + '. Keep the person or subject recognizable. ' + (subject ? subject + '. ' : '') + buildPrompt('').replace(/^\. Style: [^.]*\./, '')) : buildPrompt(subject), n:n, size:size, quality:$('aiQ').value, transparent:$('aiTr').checked};
  if (photo){ var pd = photoData(); if (!pd){ say('Select a photo on the design or choose one above.', true); done(); return; } body.image = pd; }
  say('Generating ' + n + ' image' + (n > 1 ? 's' : '') + '… (about 20–60 seconds)');
  api(photo ? 'edit' : 'gen', body).then(function(d){
    if (d.error){ say(d.error, true); done(); return; }
    return Promise.all(d.images.map(function(u){ return toCanvas(u).then(function(c){ return d.transparent ? c : finish(c); }); })).then(function(r){ show(r); say(r.length + ' ready (' + d.model + (d.transparent ? ', transparent' : '') + '). Tap Add to put one on the design.'); status(); done(); });
  }).catch(function(e){ say('Could not generate (' + e.message + ').', true); done(); });
};
document.querySelector('#ltabs [data-p=ai]').addEventListener('click', status);
})();
