/* Print Studio · image prompt generator.
   Builds detailed prompts from simple choices (works with no key), or upgrades a rough idea with AI (Pro).
   One tap sends a prompt to the AI art tab; copy buttons format it for Midjourney, Artistly, Canva and others. */
(function(){
'use strict';
var $ = function(id){ return document.getElementById(id); };
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function pick(a){ return a[Math.floor(Math.random() * a.length)]; }
var L = {
  sty:['Auto','vintage distressed badge illustration','retro 1970s sunset illustration','bold cartoon with thick outlines','sports mascot logo','clean line art','watercolor painting','hyper-detailed realistic illustration','minimal flat vector','stained glass','graffiti street art','pop art comic','glossy 3D render','woodcut engraving','traditional tattoo flash','cute kawaii','psychedelic 70s','cinematic photograph','editorial fashion photograph','oil painting','charcoal sketch','low-poly geometric','neon synthwave','embroidered patch look','chalk lettering board'],
  mood:['Auto','bold and powerful','joyful and uplifting','peaceful and reverent','fierce and determined','nostalgic and warm','playful and fun','elegant and luxurious','mysterious and dramatic','proud and regal','hopeful'],
  light:['Auto','golden hour sunlight','soft studio lighting','dramatic rim light','heavenly light rays from above','neon glow','bright even daylight','moody low-key lighting','sunset backlight','flat graphic (no lighting)'],
  comp:['Auto','centered, symmetrical','close-up portrait','full body, front view','three-quarter view','top-down flat lay','wide scene with space at top for text','circular badge composition','dynamic diagonal action angle','low angle hero shot'],
  pal:['Auto','metallic gold, black and cream','full vivid color','black and white','one color only','red, white and blue','pastel','earth tones','neon brights','royal purple and gold','navy and gold','sunset orange, pink and purple']
};
var SUB = ['a lion wearing a crown','an eagle with spread wings','praying hands','a roaring bear','a classic pickup truck','a crown with laurel leaves','a dove with an olive branch','a basketball player dunking','a heavy-duty flatbed tow truck','a sunflower','a cross on a hill at sunrise','a chess king piece','a vintage microphone','a family of four holding hands','a graduation cap','a boxing glove','a lighthouse in a storm','a wolf howling at the moon'];
var ACT = ['roaring','soaring','standing proud','charging forward','resting calmly','breaking through chains','looking up to the sky','mid-motion','surrounded by light'];
var SET = ['plain background','mountain range','city skyline','open field at dawn','stormy sea','starry night sky','church steps','basketball court','highway at sunset'];
var USE = {
  tee:{name:'t-shirt graphic', tail:'single centered t-shirt graphic, isolated on a plain solid background, nothing touching the edges, bold clean shapes, high contrast, crisp edges, print-ready for DTF printing, no text, no letters, no mockup', neg:'text, letters, words, watermark, mockup, t-shirt, frame, border, blurry, low resolution, cropped'},
  mock:{name:'product mockup photo', tail:'lifestyle product photo of a person wearing a plain t-shirt with the design on the chest, natural pose, shallow depth of field, 50mm lens, true-to-life fabric texture, commercial photography', neg:'distorted hands, extra fingers, warped text, logos, watermark, blurry'},
  flat:{name:'flat-lay product photo', tail:'flat-lay product photo of a folded t-shirt on a clean styled surface with simple props, top-down, soft shadows, commercial ecommerce photography', neg:'clutter, people, logos, watermark, blurry'},
  social:{name:'social media image', tail:'eye-catching scroll-stopping social media image, strong focal point, clean negative space for a headline, modern premium look', neg:'tiny details, clutter, watermark, misspelled text'},
  logo:{name:'logo / emblem', tail:'simple memorable emblem logo, vector style, flat colors, works at small sizes, centered on a plain background, no text', neg:'text, letters, gradients, photo realism, clutter, watermark'},
  poster:{name:'flyer / poster art', tail:'poster artwork with a strong focal point and open space at top and bottom for event text, print quality', neg:'text, letters, watermark, clutter'},
  mug:{name:'mug or tumbler wrap', tail:'wide seamless wrap-around design that reads well on a curved mug, bold shapes, clean plain background, no text', neg:'text, letters, watermark, mockup, mug'}
};
var AR = {'1:1':'1024x1024','4:5':'1024x1536','9:16':'1024x1536','2:3':'1024x1536','3:2':'1536x1024','16:9':'1536x1024'};
function fill(id, list){ $(id).innerHTML = list.map(function(v){ return '<option>' + esc(v) + '</option>'; }).join(''); }
fill('pSty', L.sty); fill('pMood', L.mood); fill('pLight', L.light); fill('pComp', L.comp); fill('pPal', L.pal);
function useNeg(){ $('pNeg').placeholder = USE[$('pUse').value].neg; }
$('pUse').onchange = useNeg; useNeg();
function v(id, list){ var x = $(id).value; return x === 'Auto' ? (list ? pick(list.slice(1)) : '') : x; }
function say(t, err){ var s = $('pSt'); s.textContent = t || ''; s.className = 'status' + (err ? ' err' : ''); }

function one(seed){
  var u = USE[$('pUse').value], sub = $('pSub').value.trim() || pick(SUB), act = $('pAct').value.trim() || (seed ? pick(ACT) : ''), set = $('pSet').value.trim();
  if (!set) set = $('pUse').value === 'tee' || $('pUse').value === 'logo' || $('pUse').value === 'mug' ? '' : pick(SET);
  var sty = v('pSty', L.sty), mood = v('pMood', L.mood), light = v('pLight', L.light), comp = v('pComp', L.comp), pal = v('pPal', L.pal), extra = $('pExtra').value.trim();
  var p = sub + (act ? ', ' + act : '') + (set ? ', ' + set : '') + '. ' + sty.charAt(0).toUpperCase() + sty.slice(1) + ', ' + mood + ' mood, ' + light + ', ' + comp + ' composition, color palette: ' + pal + '.' + (extra ? ' ' + extra.replace(/\.?$/, '.') : '') + ' ' + u.tail.charAt(0).toUpperCase() + u.tail.slice(1) + '.';
  var cap = function(t){ return t.charAt(0).toUpperCase() + t.slice(1); };
  return {title: cap(mood.split(' ')[0]) + ' · ' + cap(light.split(' ').slice(0, 2).join(' ')), prompt: p.replace(/\s+/g, ' '), negative: $('pNeg').value.trim() || u.neg};
}
var OUT = [];
function show(list){
  OUT = list; var ar = $('pAr').value;
  $('pOut').innerHTML = list.map(function(x, i){ return '<div class="card" style="margin:8px 0 0;padding:10px;background:#FFFDF8"><b style="font-size:12.5px;text-transform:uppercase;letter-spacing:.05em;color:#8a6a24">' + esc(x.title) + '</b><p style="margin:6px 0;font-size:13px;line-height:1.45" contenteditable="true" data-p="' + i + '">' + esc(x.prompt) + '</p><div class="hint">Avoid: ' + esc(x.negative) + '</div>' +
    '<div class="grid2" style="margin-top:6px"><button class="btn sm gold" data-use="' + i + '">✨ Make it in AI art</button><button class="btn sm" data-cp="' + i + '">Copy</button><button class="btn sm" data-mj="' + i + '">Copy for Midjourney</button><button class="btn sm" data-sv="' + i + '">☆ Save</button></div></div>'; }).join('');
}
function text(i){ var el = document.querySelector('#pOut [data-p="' + i + '"]'); return el ? el.textContent.trim() : OUT[i].prompt; }
function copy(t){ (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function(){ say('Copied.'); }, function(){ var ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); say('Copied.'); } catch(e){ say('Select the text and copy it.', true); } ta.remove(); }); }
$('pOut').addEventListener('click', function(e){ var b = e.target.closest('button'); if (!b) return; var i = +(b.dataset.use || b.dataset.cp || b.dataset.mj || b.dataset.sv);
  if (b.dataset.use != null){ window.TTAI && TTAI.setPrompt(text(i)); var sh = $('aiShape'); if (sh) sh.value = AR[$('pAr').value] || '1024x1024'; var pr = $('aiPrint'); if (pr) pr.checked = $('pUse').value === 'tee' || $('pUse').value === 'logo' || $('pUse').value === 'mug'; var mode = document.querySelector('#aiMode [data-v=text]'); if (mode) mode.click(); document.querySelector('#ltabs [data-p=ai]').click(); }
  else if (b.dataset.cp != null) copy(text(i) + (OUT[i].negative ? '\nAvoid: ' + OUT[i].negative : ''));
  else if (b.dataset.mj != null) copy(text(i) + ' --ar ' + $('pAr').value + (OUT[i].negative ? ' --no ' + OUT[i].negative.split(',').slice(0, 8).map(function(s){ return s.trim(); }).join(', ') : ''));
  else if (b.dataset.sv != null) save({title:OUT[i].title, prompt:text(i), negative:OUT[i].negative, use:$('pUse').value}); });
$('pBuild').onclick = function(){ show([one(false), one(true), one(true)]); say('3 prompts ready. Tap a prompt to edit it.'); };
$('pRand').onclick = function(){ $('pSub').value = pick(SUB); $('pAct').value = pick(ACT); ['pSty','pMood','pLight','pComp','pPal'].forEach(function(id){ var o = $(id).options; $(id).selectedIndex = 1 + Math.floor(Math.random() * (o.length - 1)); }); $('pBuild').click(); };
$('pAI').onclick = function(){ var idea = [$('pSub').value, $('pAct').value, $('pSet').value, $('pExtra').value].filter(Boolean).join(', ');
  ['pSty','pMood','pLight','pComp','pPal'].forEach(function(id){ if ($(id).value !== 'Auto') idea += ', ' + $(id).value; });
  if (!idea.trim()){ say('Type a subject or idea first.', true); return; }
  if (!window.TTAI){ say('AI is not available here.', true); return; }
  var b = this; b.disabled = true; say('Writing prompts with AI…');
  TTAI.api('prompt', {idea:idea, use:USE[$('pUse').value].name + ', aspect ' + $('pAr').value, n:3}).then(function(d){ b.disabled = false; if (d.error){ say(d.error + ' (Build 3 prompts works without AI.)', true); return; } show(d.prompts); say('AI wrote ' + d.prompts.length + ' prompts. Tap one to edit it.'); })
  .catch(function(e){ b.disabled = false; say('Could not reach AI (' + e.message + ').', true); }); };

/* saved prompts (this computer) */
function load(){ try { return JSON.parse(localStorage.getItem('ttPrompts') || '[]'); } catch(e){ return []; } }
function store(l){ try { localStorage.setItem('ttPrompts', JSON.stringify(l.slice(0, 80))); } catch(e){} }
function save(x){ var l = load(); l.unshift(x); store(l); list(); say('Saved.'); }
function list(){ var l = load(); $('pSaved').innerHTML = l.length ? l.map(function(x, i){ return '<div><span title="' + esc(x.prompt) + '">' + esc(x.title) + ' · ' + esc(x.prompt.slice(0, 48)) + '…</span><span style="flex:0 0 auto"><button class="btn sm" data-o="' + i + '">Open</button> <button class="btn sm" data-x="' + i + '">✕</button></span></div>'; }).join('') : '<span class="hint">Saved prompts show up here.</span>'; }
$('pSaved').addEventListener('click', function(e){ var o = e.target.closest('[data-o]'), x = e.target.closest('[data-x]'), l = load();
  if (o){ var it = l[+o.dataset.o]; if (it.use) $('pUse').value = it.use; show([it]); }
  if (x){ l.splice(+x.dataset.x, 1); store(l); list(); } });
list();
})();
