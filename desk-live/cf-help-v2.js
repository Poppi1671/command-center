/* Crown Studio: built-in directions (cf-help.js) */
(function(){
if (window.__cfHelp) return; window.__cfHelp = 1;

var QUICK = [
 ['👕 Make a shirt design', [
  'Tap <b>Size</b>: pick T-shirt, Crewneck or Hoodie, then Front, Back or Left chest, then the shirt color.',
  'Tap <b>Templates</b> and pick a ready design. Or start from scratch with <b>Text</b>.',
  'Tap any word on the shirt to change it. Pick a font or a style (Gold foil, Varsity and more).',
  'Add art from <b>🧩 Elements</b>, <b>✨ AI art</b> or <b>Art · uploads</b>.',
  'Tap <b>Mockup</b> to see it on the real shirt.',
  'Tap <b>🖨 Send to Print Files</b>. It goes to your print queue at 300 DPI, ready to press.'
 ]],
 ['📱 Make a social post', [
  'Tap <b>📱 Social · Video</b>.',
  'Open <b>⚡ Post generator</b>. Type your words, for example <i>Kings Don\'t Quit hoodie drop</i>.',
  'Pick how many posts, then tap make. Choose the <b>Shirt mockup</b> look to show it on a shirt.',
  'Or open <b>🧩 Templates</b>: pick Drop, Sale, Verse, Event, Group orders, Holiday, Countdown or Review.',
  'Tap <b>Every social size</b> to get the same post sized for Instagram, Stories, Facebook and Pinterest.',
  'Download and post. Write captions with <b>AI writer</b>.'
 ]],
 ['🎬 Make a video (Reels / TikTok)', [
  'Tap <b>📱 Social · Video</b> and open <b>🎬 Video maker</b>.',
  'Add your pictures or designs as scenes.',
  'Add music from <b>Free music</b>, or tap <b>Record voice</b> and talk.',
  'Turn on <b>Auto captions</b>, and your words show on screen as you speak (Chrome).',
  'Tap <b>Save video</b> to get an MP4. Tap <b>Save project</b> to finish it later. Find it again with <b>📂 Open</b>.'
 ]],
 ['🎭 Make a cartoon that talks', [
  'Tap <b>🎭 Cartoon · Animate</b>.',
  'Describe your character, pick a style and tap make.',
  'Pick a move (wave, bounce, talk and more). Set it to <b>Talk</b>.',
  'Tap <b>Record voice</b>. The mouth moves while you speak. Add a speech bubble or title.',
  'Tap <b>Save video</b> for an MP4, or <b>Save project</b> to come back later.'
 ]],
 ['✨ Make AI art', [
  'Tap <b>✨ AI art</b>. Pick <b>Pro</b> for the best quality, or <b>Free</b>.',
  'Describe what you want, or tap a style (Line art, Cartoon, Vintage, Pop art, Mascot, Memorial).',
  'Need help with words? Use <b>📝 Prompts</b> or <b>🪄 Prompt Lab</b> to write a strong prompt for you.',
  'Art too small or blurry? Tap <b>📦 Packs</b> then <b>AI upscale</b> to make it sharp for printing.'
 ]]
];

var TABS = [
 ['size','Size','Choose what you are printing on: T-shirt, Crewneck or Hoodie; Front, Back or Left chest; and the shirt color. Pick <b>Transparent</b> for a file with no background.'],
 ['tpl','Templates','672 ready designs: Faith, Bible verses, Quotes, Family reunion, Church, Sports teams, Fundraisers, Holidays, Business, Memorial and your store designs. Tap one, then change the words.'],
 ['text','Text','Add a big heading, subheading, small text or <b>arched text</b>. Tap a style (Varsity, Gold foil, Old English, Western and more) or a font. Select the text first, then tap the style.'],
 ['els','🧩 Elements','Icons and graphics. <b>One color (DTF)</b> prints cleanest. Also full-color art and emoji. Tap one to add it.'],
 ['ai','✨ AI art','Make new art from words or from a photo. <b>Pro</b> gives the best results. Styles: Line art, Cartoon, Vintage engraving, Pop art, Memorial portrait, Mascot. Trending ideas are at the bottom.'],
 ['pr','📝 Prompts','Builds AI art prompts for you. Tap <b>Surprise me</b>, or <b>Build 3 prompts</b>, then <b>AI upgrade</b> to make them stronger.'],
 ['el','Art library','Badges, seals, rings, laurel wreaths, shields and frames. Great behind a word or logo.'],
 ['shape','Shapes','Lines, boxes, circles, triangles and a <b>Photo spot</b> to drop a picture into.'],
 ['up','Art · uploads','Add your own art or photos. <b>Save</b> keeps your design. <b>Back up design</b> saves a copy file you can open later.'],
 ['pow','⚡ Power tools','<b>Magic layouts</b> makes new layouts from your design. <b>Collection Builder</b> turns one design into a full collection. <b>Print-ready fix</b> fixes print problems. <b>Cost · profit</b> shows your profit. <b>Safety check</b> checks the design before printing.'],
 ['ads','📣 Ads · flyers','Make ads, flyers, posters and business cards. 1. pick the size, 2. pick a layout, 3. background, 4. add your real product photos, 5. stickers (SALE, % OFF, NEW).'],
 ['cff','🔤 Fonts+','Hundreds more fonts. Search (e.g. <i>western</i>) or pick a group: Display, Script, Serif, Sans, Typewriter. Select your text, then tap a font. Star your favorites.'],
 ['cfg','🧩 Graphics','Search thousands of free icons that are OK to sell on shirts: cross, crown, lion, dove, praying hands, sports and more.'],
 ['cfe','✨ Effects','Select text or art first, then tap: Outline, Gold halo, Shadow, 3D block, Neon, Gold metallic, Chrome, Retro sunset, Vintage distressed or Glitter. <b>Reset</b> removes effects.'],
 ['cfp','📦 Packs','Import design bundles (ZIP), make a seamless pattern, add a die-cut border, and <b>AI upscale</b> small art to sharp 300 DPI.'],
 ['cfm','📱 Social · Video','Brand kit, <b>⚡ Post generator</b>, <b>🧩 Templates</b>, Every social size, <b>🎬 Video maker</b> (music, voice, auto captions, save project), free stock photos and the AI writer for captions and hashtags.'],
 ['cfl','🪄 Prompt Lab','<b>Generator</b>: builds pro prompts for shirts, posts and ads. <b>Extractor</b>: add a picture and it writes the prompt to make art like it. Tap <b>Use in ✨ AI art</b> to make it.'],
 ['cfa','🎭 Cartoon · Animate','Make a cartoon character, then animate it: 14 moves, talking mouth, speech bubbles, titles, music and voice. Auto captions, save video (MP4) and save project to finish later.']
];

var BAR = [
 ['↶ Undo / ↷ Redo','Take back or bring back your last change.'],
 ['Duplicate / Delete','Copy or remove the selected item.'],
 ['Center / Middle / Fill width','Line up the selected item on the shirt.'],
 ['Group / Align','Lock items together or line them up.'],
 ['− Fit +','Zoom out, fit to screen, zoom in.'],
 ['Mockup','See your design on the real shirt photo.'],
 ['Before / after','Compare with how it looked before.'],
 ['New design','Start fresh. Save first.'],
 ['🖨 Send to Print Files','Sends the design to your print queue at 300 DPI.'],
 ['⬇ Download 300 DPI','Saves a print-ready PNG to your device.']
];

var TIPS = [
 'Always tap <b>Mockup</b> before printing. It catches mistakes.',
 'For DTF, strong colors and thick lines print best. Very thin lines can peel.',
 'Run <b>⚡ Power tools → Safety check</b> before sending a big group order.',
 'Use <b>Save project</b> on videos and cartoons so you never lose work.',
 'Only use real product photos in ads and posts.'
];

function el(t, c, h){ var e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; }
var css = el('style', null, '#cfHelpBtn{display:block;width:100%;margin:0 0 10px;background:#C9A24E;color:#14110F;border:2px solid #1B1714;border-radius:999px;font:800 18px system-ui,sans-serif;padding:12px 16px;cursor:pointer}' +
 '.cfHelpMini{float:right;background:none;border:1.5px solid #C9A24E;color:#8A6D2E;border-radius:999px;font:700 13px system-ui,sans-serif;padding:4px 10px;cursor:pointer;margin:0 0 6px 8px}' +
 '#cfHelp{position:fixed;inset:0;z-index:100000;background:#14110F;color:#F6F0E4;overflow:auto;font:19px/1.55 system-ui,sans-serif;display:none}' +
 '#cfHelp.on{display:block}#cfHelp .in{max-width:760px;margin:0 auto;padding:20px 18px 80px}' +
 '#cfHelp h1{color:#C9A24E;font-size:30px;margin:6px 0 4px}#cfHelp h2{color:#C9A24E;font-size:23px;margin:26px 0 8px;border-bottom:1px solid #5A4B2C;padding-bottom:6px}' +
 '#cfHelp .x{position:sticky;top:8px;display:block;margin:0 0 6px auto;background:#C9A24E;color:#14110F;border:0;border-radius:999px;font:800 20px system-ui;padding:10px 20px;cursor:pointer;z-index:2}' +
 '#cfHelp input{width:100%;box-sizing:border-box;font-size:20px;padding:14px 16px;border-radius:14px;border:2px solid #C9A24E;background:#1E1A16;color:#F6F0E4;margin:12px 0 4px}' +
 '#cfHelp details{background:#1E1A16;border:1.5px solid #5A4B2C;border-radius:14px;margin:10px 0;padding:4px 14px}#cfHelp details[open]{border-color:#C9A24E}' +
 '#cfHelp summary{cursor:pointer;font-weight:800;font-size:21px;padding:10px 0;color:#F6F0E4}#cfHelp ol{margin:4px 0 12px;padding-left:26px}#cfHelp li{margin:6px 0}' +
 '#cfHelp .tab{background:#1E1A16;border-left:4px solid #C9A24E;border-radius:10px;padding:10px 14px;margin:8px 0}#cfHelp .tab b.t{color:#C9A24E;font-size:20px;display:block}' +
 '#cfHelp .go{background:none;border:1.5px solid #C9A24E;color:#C9A24E;border-radius:999px;font:700 15px system-ui;padding:5px 12px;margin-top:6px;cursor:pointer}' +
 '#cfHelp .hl{outline:3px solid #C9A24E}#cfHelp .sub{color:#CFC4B2;margin:0}');
document.head.appendChild(css);

var ov = el('div'); ov.id = 'cfHelp';
var h = '<div class="in"><button class="x" data-x>✕ Close</button><h1>👑 Crown Studio: how to</h1><p class="sub">Pick what you want to make, or search below.</p>' +
 '<input data-q placeholder="Search: video, captions, mockup, print, AI…">';
h += '<h2>Start here</h2>';
QUICK.forEach(function(q, i){ h += '<details data-s' + (i === 0 ? ' open' : '') + '><summary>' + q[0] + '</summary><ol>' + q[1].map(function(s){ return '<li>' + s + '</li>'; }).join('') + '</ol></details>'; });
h += '<h2>Every tab</h2>';
TABS.forEach(function(t){ h += '<div class="tab" data-s data-tab="' + t[0] + '"><b class="t">' + t[1] + '</b>' + t[2] + '<br><button class="go" data-go="' + t[0] + '">Open ' + t[1] + ' →</button></div>'; });
h += '<h2>Buttons under the shirt</h2>';
BAR.forEach(function(b){ h += '<div class="tab" data-s><b class="t">' + b[0] + '</b>' + b[1] + '</div>'; });
h += '<h2>Pro tips</h2><ol>' + TIPS.map(function(t){ return '<li data-s>' + t + '</li>'; }).join('') + '</ol></div>';
ov.innerHTML = h; document.body.appendChild(ov);

function open(tab){
  ov.classList.add('on'); ov.scrollTop = 0;
  [].forEach.call(ov.querySelectorAll('.hl'), function(n){ n.classList.remove('hl'); });
  if (tab) { var t = ov.querySelector('[data-tab="' + tab + '"]'); if (t) { t.classList.add('hl'); setTimeout(function(){ t.scrollIntoView({block:'center'}); }, 30); } }
}
function close(){ ov.classList.remove('on'); }
window.TTHELP = { open: open, close: close };
ov.addEventListener('click', function(e){
  if (e.target.hasAttribute('data-x') || e.target === ov) close();
  var g = e.target.getAttribute && e.target.getAttribute('data-go');
  if (g) { var b = document.querySelector('#ltabs button[data-p="' + g + '"]'); close(); if (b) { b.click(); b.scrollIntoView({block:'nearest'}); } }
});
document.addEventListener('keydown', function(e){ if (e.key === 'Escape') close(); });
ov.querySelector('[data-q]').addEventListener('input', function(){
  var q = this.value.trim().toLowerCase();
  [].forEach.call(ov.querySelectorAll('[data-s]'), function(n){ var hit = !q || n.textContent.toLowerCase().indexOf(q) > -1; n.style.display = hit ? '' : 'none'; if (hit && q && n.tagName === 'DETAILS') n.open = true; });
});

function addButtons(){
  var lt = document.getElementById('ltabs');
  if (lt && !document.getElementById('cfHelpBtn')) { var b = el('button', null, '❓ How to use Crown Studio'); b.id = 'cfHelpBtn'; b.type = 'button'; b.onclick = function(){ open(); }; lt.parentNode.insertBefore(b, lt); }
  TABS.forEach(function(t){ var p = document.getElementById('p-' + t[0]); if (p && !p.querySelector(':scope > .cfHelpMini')) { var m = el('button', 'cfHelpMini', '❓ Help'); m.type = 'button'; m.onclick = function(){ open(t[0]); }; p.insertBefore(m, p.firstChild); } });
}
addButtons(); setTimeout(addButtons, 1500); setTimeout(addButtons, 4000);
if (/[?&]help=1/.test(location.search)) open();
})();
