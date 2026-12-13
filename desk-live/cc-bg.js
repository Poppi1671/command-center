/* 3G's Command Center: Living Background (11/22/2026)
   A moving photo carousel behind every page (like the Signature sites), glass panels you can see through,
   Light / Dark, Carousel or Hold, speed, glass amount, and Pick your own (any of the 20 images, or upload a photo).
   Loaded by demo.js on every page. Settings live in this browser (localStorage "cc-bg2").
   Turn off: 🎨 button → "Plain". Undo: remove the cc-bg.js line from demo.js. */
(function(){
if (window.__ccBg) return; window.__ccBg = 1;
var D = document, R = D.documentElement, W = window;
var IM = [
 ['bg/gods/g1','Sky Fleet'],['bg/gods/g4','Golden World'],['bg/lion','Gold Lion'],['bg/gods/g2','Neon City'],
 ['bg/navy','The Emperor'],['bg/gods/g3','Portal'],['bg/ember','Fire Lion'],['bg/gods/g5','Ice City'],
 ['bg/purple','Crown & Scepter'],['bg/gods/g6','Floating Isles'],['bg/emerald','Emerald Bull'],['bg/gods/g7','Starship'],
 ['bg/ocean','Sea King'],['bg/gods/g8','Ocean City'],['bg/forest','Thunder King'],['bg/gods/g9','Red Fleet'],
 ['bg/rose','Rose Queen'],['bg/gods/g10','Deep Space'],['bg/midnight','The Torch'],['bg/slate','Silver Eagle']
];
function full(i){ return '/desk/' + IM[i][0] + '.jpg'; }
function thumbUrl(i){ var p = IM[i][0]; return '/desk/bg/t/' + (p.indexOf('bg/gods/') === 0 ? 'gods-' + p.slice(8) : 'bg-' + p.slice(3)) + '.webp'; }

/* ---------- settings ---------- */
var K = 'cc-bg2', S = { on: true, mode: 'dark', play: true, pick: -1, speed: 12, glass: 2, cur: 0 };
var saved = null; try { saved = JSON.parse(localStorage.getItem(K) || 'null'); } catch (e) {}
if (saved) { for (var k in saved) S[k] = saved[k]; } else { try { var m0 = localStorage.getItem('cc-mode'); if (m0 === 'light' || m0 === 'dark') S.mode = m0; } catch (e) {} }
function save(){ try { localStorage.setItem(K, JSON.stringify(S)); localStorage.setItem('cc-mode', S.mode); } catch (e) {} }
function own(){ try { return localStorage.getItem('cc-bg-own') || ''; } catch (e) { return ''; } }
var PHONE = W.matchMedia && W.matchMedia('(max-width:700px)').matches;
var CALM = W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- styles ---------- */
var css = D.createElement('style'); css.setAttribute('data-ccbg', '1');
css.textContent =
'html.ccbg{background:#070b14!important}html.ccbg.ccbg-light{background:#efe8dc!important}' +
'html.ccbg body{background-color:transparent!important;background-image:none!important}' +
'html.ccbg #ccImg,html.ccbg #ccGods,html.ccbg #ccBack,html.ccbg #ccLight{display:none!important}html.ccbg[data-cc] body::after{display:none!important}' +
'#ccbgL{position:fixed;inset:0;z-index:-1;pointer-events:none;overflow:hidden;background:#070b14;display:none}html.ccbg #ccbgL{display:block}.ccbg-light #ccbgL{background:#efe8dc}' +
'#ccbgL .p{position:absolute;inset:-2%;will-change:transform;transition:transform .9s cubic-bezier(.2,.7,.2,1)}' +
'#ccbgL .s{position:absolute;inset:-3%;background-size:cover;background-position:center;opacity:0;transition:opacity 1.8s ease;will-change:opacity,transform}#ccbgL .s.on{opacity:1}' +
'#ccbgL .k0{animation:ccbgA 26s ease-in-out infinite alternate}#ccbgL .k1{animation:ccbgB 26s ease-in-out infinite alternate}#ccbgL .k2{animation:ccbgC 26s ease-in-out infinite alternate}' +
'@keyframes ccbgA{from{transform:scale(1.02) translate3d(0,0,0)}to{transform:scale(1.14) translate3d(-2.5%,-1.5%,0)}}' +
'@keyframes ccbgB{from{transform:scale(1.14) translate3d(2%,1%,0)}to{transform:scale(1.03) translate3d(-1%,0,0)}}' +
'@keyframes ccbgC{from{transform:scale(1.04) translate3d(-2%,1.5%,0)}to{transform:scale(1.15) translate3d(1.5%,-1%,0)}}' +
'#ccbgL .n{position:absolute;inset:0;opacity:.07;mix-blend-mode:overlay;background-image:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%27160%27 height=%27160%27%3E%3Cfilter id=%27f%27%3E%3CfeTurbulence type=%27fractalNoise%27 baseFrequency=%27.9%27 numOctaves=%272%27 stitchTiles=%27stitch%27/%3E%3C/filter%3E%3Crect width=%27100%25%27 height=%27100%25%27 filter=%27url(%23f)%27/%3E%3C/svg%3E")}' +
'#ccbgL .vg{position:absolute;inset:0;background:radial-gradient(130% 100% at 50% 45%,transparent 55%,rgba(0,0,0,.55))}.ccbg-light #ccbgL .vg{background:radial-gradient(130% 100% at 50% 45%,transparent 60%,rgba(120,100,70,.18))}' +
'html.ccbg:not(.ccbg-light) [data-ccg="1"]{box-shadow:inset 0 1px 0 rgba(255,255,255,.07),0 22px 50px -24px rgba(0,0,0,.65)!important}' +
'.ccbg-light [data-ccg="1"]{box-shadow:inset 0 1px 0 rgba(255,255,255,.7),0 18px 40px -22px rgba(60,40,10,.28)!important}' +
'#ccbgP .now{margin:10px 0 0;font-size:13px;color:#F3D27A}' +
'#ccbgL .v{position:absolute;inset:0}html.ccbg:not(.ccbg-light) #ccbgL .v{background:radial-gradient(120% 90% at 70% 30%,rgba(5,8,15,.18),rgba(5,8,15,.5))}' +
'.ccbg-light #ccbgL .v{background:linear-gradient(180deg,rgba(249,245,239,.40),rgba(249,245,239,.55))}' +
'@media (prefers-reduced-motion:reduce){#ccbgL .s{animation:none!important}}' +
/* control button + panel (gold = every non-buy button) */
'#ccbgB{position:fixed;right:26px;bottom:112px;z-index:2147483000;width:50px;height:50px;border-radius:50%;border:2px solid #D4AF37;background:rgba(13,20,32,.78);color:#F5EBDA;font-size:22px;cursor:pointer;box-shadow:0 8px 24px rgba(0,0,0,.35);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}' +
'#ccbgB:hover{transform:scale(1.06)}' +
'#ccbgP{position:fixed;right:26px;bottom:172px;z-index:2147483001;width:360px;max-width:calc(100vw - 32px);max-height:calc(100vh - 200px);overflow:auto;display:none;padding:18px;border-radius:18px;border:1px solid rgba(212,175,55,.7);background:rgba(10,15,26,.88);color:#F5EBDA;font:15px/1.4 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;box-shadow:0 24px 60px rgba(0,0,0,.5);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px)}' +
'#ccbgP.on{display:block}#ccbgP h3{margin:0 0 4px;font-size:18px;color:#F3D27A}#ccbgP .sub{margin:0 0 12px;font-size:13px;opacity:.8}' +
'#ccbgP .lb{font-size:12px;letter-spacing:.08em;text-transform:uppercase;opacity:.75;margin:12px 0 6px}' +
'#ccbgP .row{display:flex;gap:6px;flex-wrap:wrap}#ccbgP button.o{flex:1 1 0;min-height:40px;padding:8px 10px;border-radius:10px;border:1px solid #D4AF37;background:transparent;color:#F5EBDA;font:600 14px system-ui,sans-serif;cursor:pointer}' +
'#ccbgP button.o.on{background:#D4AF37;color:#14110D}#ccbgP .g{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}' +
'#ccbgP .t{position:relative;aspect-ratio:16/9;border-radius:8px;border:2px solid transparent;background-size:cover;background-position:center;cursor:pointer;padding:0}#ccbgP .t.on{border-color:#F3D27A;box-shadow:0 0 0 2px rgba(243,210,122,.35)}' +
'#ccbgP .t span{position:absolute;left:0;right:0;bottom:0;font:600 10px system-ui,sans-serif;color:#fff;background:linear-gradient(transparent,rgba(0,0,0,.75));padding:6px 4px 3px;border-radius:0 0 6px 6px;text-align:left}' +
'#ccbgP .x{position:absolute;top:10px;right:12px;background:none;border:0;color:#F5EBDA;font-size:22px;cursor:pointer}' +
'@media (max-width:700px){#ccbgB{right:16px;bottom:96px;width:46px;height:46px}#ccbgP{right:16px;bottom:150px}}' +
'@media print{#ccbgL,#ccbgB,#ccbgP{display:none!important}}';
(D.head || R).appendChild(css);

/* ---------- moving background layer ---------- */
var L, A, Bk, front = 0, timer = null, order = [], oi = 0;
function build(){
  L = D.createElement('div'); L.id = 'ccbgL'; L.setAttribute('data-ccbg', '1'); L.setAttribute('aria-hidden', 'true');
  L.innerHTML = '<div class="p"><div class="s"></div><div class="s"></div></div><div class="v"></div><div class="vg"></div><div class="n"></div>';
  D.body.insertBefore(L, D.body.firstChild);
  var Pw = L.children[0]; A = Pw.children[0]; Bk = Pw.children[1];
  if (!PHONE && !CALM) { var tx = 0, ty = 0, raf = 0; W.addEventListener('pointermove', function(e){ tx = (e.clientX / innerWidth - .5) * -18; ty = (e.clientY / innerHeight - .5) * -12; if (!raf) raf = requestAnimationFrame(function(){ raf = 0; Pw.style.transform = 'translate3d(' + tx.toFixed(1) + 'px,' + ty.toFixed(1) + 'px,0)'; }); }, { passive: true }); }
}
function shuffle(){ order = []; for (var i = 0; i < IM.length; i++) order.push(i); for (var j = order.length - 1; j > 0; j--) { var r = Math.floor(Math.random() * (j + 1)); var t = order[j]; order[j] = order[r]; order[r] = t; } var p = order.indexOf(S.cur); if (p > 0) { order.splice(p, 1); order.unshift(S.cur); } oi = 0; }
function show(url, idx){
  var img = new Image();
  img.onload = img.onerror = function(){
    var nx = front ? A : Bk, old = front ? Bk : A; front = 1 - front;
    nx.style.backgroundImage = 'url("' + url + '")';
    nx.className = 's k' + (Math.floor(Math.random() * 3)) + ' on'; old.classList.remove('on');
    if (typeof idx === 'number') { S.cur = idx; save(); mark(); }
  };
  img.src = url;
}
function next(){ oi = (oi + 1) % order.length; show(full(order[oi]), order[oi]); }
function run(){
  if (timer) { clearInterval(timer); timer = null; }
  if (!S.on) return;
  if (S.pick === -2 && own()) { show(own()); return; }
  if (S.pick >= 0) { show(full(S.pick), S.pick); return; }
  if (!order.length) shuffle();
  show(full(order[oi]), order[oi]);
  if (S.play && !CALM) timer = setInterval(next, Math.max(6, S.speed) * 1000);
}

/* ---------- glass engine: makes solid panels see-through, on every page ---------- */
var ALPHA = { light: [0, .6, .78, .9], dark: [0, .46, .60, .80] };
function rgb(s){ var m = /rgba?\(([^)]+)\)/.exec(s || ''); if (!m) return null; var p = m[1].split(/[ ,\/]+/).filter(Boolean).map(parseFloat); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; }
function lum(c){ function f(v){ v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); } return .2126 * f(c.r) + .7152 * f(c.g) + .0722 * f(c.b); }
function spread(c){ return Math.max(c.r, c.g, c.b) - Math.min(c.r, c.g, c.b); }
function kindOf(c){ if (!c || c.a < .5) return ''; var l = lum(c); if (l > .55 && spread(c) <= 45) return 'L'; if (l < .06) return 'D'; return ''; }
function gradKind(s){ if (!s || s.indexOf('gradient') < 0 || s.indexOf('url(') >= 0) return ''; var cs = s.match(/rgba?\([^)]+\)/g) || []; if (!cs.length) return ''; var k = ''; for (var i = 0; i < cs.length; i++) { var kk = kindOf(rgb(cs[i])); if (!kk || (k && kk !== k)) return ''; k = kk; } return k; }
var CTL = { BUTTON:1, INPUT:1, SELECT:1, TEXTAREA:1, OPTION:1, IMG:1, VIDEO:1, CANVAS:1, SVG:1, svg:1, IFRAME:1, SCRIPT:1, STYLE:1, LINK:1, META:1, HEAD:1, TITLE:1, BR:1, PATH:1, path:1, OBJECT:1, PICTURE:1, SOURCE:1 };
var touched = [];
var KEEP = /(^|[\s_-])(canvas|artboard|art-?board|stage|mockup|print-?area|design-?area|gang-?sheet|sheet-?preview|cropper)([\s_-]|$)/i;
function put(el, p, v){ if (!el.__ccs) { el.__ccs = {}; touched.push(el); } if (!(p in el.__ccs)) el.__ccs[p] = [el.style.getPropertyValue(p), el.style.getPropertyPriority(p)]; el.style.setProperty(p, v, 'important'); }
function restore(el){ var o = el.__ccs; if (!o) return; if (o['data-ccg']) { el.removeAttribute('data-ccg'); delete o['data-ccg']; } for (var p in o) { if (o[p][0]) el.style.setProperty(p, o[p][0], o[p][1]); else el.style.removeProperty(p); } el.__ccs = null; el.__cck = null; }
function restoreAll(){ for (var i = 0; i < touched.length; i++) restore(touched[i]); touched = []; var all = D.getElementsByTagName('*'); for (var j = 0; j < all.length; j++) { all[j].__ccd = 0; all[j].__cck = null; } }
function hasText(el){ for (var n = el.firstChild; n; n = n.nextSibling) if (n.nodeType === 3 && n.nodeValue.trim()) return true; return false; }
function glassParent(el){ for (var p = el.parentElement; p && p !== D.body; p = p.parentElement) { if (p.__cck === 'L' || p.__cck === 'D') return p; } return null; }
function baseOf(el){ for (var p = el; p && p !== D.body && p !== R; p = p.parentElement) { if (p.__cck) return p.__cck; if (p.__ccd) continue; var cs = getComputedStyle(p); var k = kindOf(rgb(cs.backgroundColor)); if (k || rgb(cs.backgroundColor) && rgb(cs.backgroundColor).a >= .5) return k || 'K'; } return 'T'; }
function lighten(c, t){ return 'rgb(' + Math.round(c.r + (255 - c.r) * t) + ',' + Math.round(c.g + (255 - c.g) * t) + ',' + Math.round(c.b + (255 - c.b) * t) + ')'; }
var busy = false;
function pass(){
  if (!S.on || busy) return; busy = true;
  try {
    var dark = S.mode === 'dark', g = S.glass, vw = innerWidth, vh = innerHeight, big = vw * vh * .42;
    var all = D.body.getElementsByTagName('*'), list = [];
    for (var i = 0; i < all.length; i++) { var el = all[i]; if (el.__ccd || CTL[el.tagName] || el.closest('[data-ccbg],.ccbg-keep,[data-ccbg-keep]')) continue; if (KEEP.test((el.id || '') + ' ' + (typeof el.className === 'string' ? el.className : ''))) { el.setAttribute('data-ccbg-keep', '1'); el.__ccd = 1; el.__cck = 'K'; continue; } list.push(el); }
    var fixedUp = new Set();
    /* read everything first (fast), then write */
    var info = [];
    for (var j = 0; j < list.length; j++) {
      var e = list[j], cs = getComputedStyle(e);
      if (cs.display === 'none') { continue; }
      var r = e.getBoundingClientRect(); if (!r.width && !r.height) continue;
      var c = rgb(cs.backgroundColor), k = kindOf(c), gk = k ? '' : gradKind(cs.backgroundImage);
      if (cs.backgroundImage && cs.backgroundImage !== 'none' && !gk) k = (c && c.a >= .5) ? 'K' : '';
      if (!k && !gk && c && c.a >= .5) k = 'K';
      if (cs.position === 'fixed' || cs.position === 'sticky') { for (var up = e.parentElement; up && up !== D.body; up = up.parentElement) { fixedUp.add(up); if (up.__ccs && up.__ccs['backdrop-filter']) { up.style.setProperty('backdrop-filter', 'none', 'important'); up.style.setProperty('-webkit-backdrop-filter', 'none', 'important'); } } }
      info.push({ e: e, c: c, k: k || gk, gk: gk, w: r.width, h: r.height, fx: cs.position === 'fixed', col: rgb(cs.color), t: hasText(e), bw: parseFloat(cs.borderTopWidth) || 0, cv: !!e.querySelector(':scope > canvas') });
    }
    for (var n = 0; n < info.length; n++) {
      var o = info[n], el2 = o.e; el2.__ccd = 1;
      var area = o.w * o.h;
      if ((o.k === 'L' || o.k === 'D') && !o.cv) {
        if (area < 140 * 44) { el2.__cck = 'K'; }
        else if (area > big && o.w > vw * .55 && !o.fx) { el2.__cck = 'T'; put(el2, 'background-color', 'transparent'); if (o.gk) put(el2, 'background-image', 'none'); }
        else {
          el2.__cck = o.k; var nest = glassParent(el2), a;
          if (o.gk) put(el2, 'background-image', 'none');
          if (o.k === 'L') {
            if (dark) { a = nest ? 'rgba(255,255,255,.05)' : 'rgba(10,15,26,' + ALPHA.dark[g] + ')'; }
            else { a = 'rgba(255,252,246,' + (nest ? ALPHA.light[g] * .55 : ALPHA.light[g]) + ')'; }
          } else {
            var cc = o.c || { r: 13, g: 20, b: 32 };
            a = 'rgba(' + cc.r + ',' + cc.g + ',' + cc.b + ',' + (nest ? .35 : Math.min(.94, (dark ? ALPHA.dark[g] : ALPHA.light[g]) + .14)) + ')';
          }
          put(el2, 'background-color', a);
          if (!nest) { if (!el2.__ccs['data-ccg']) el2.__ccs['data-ccg'] = [null, '']; el2.setAttribute('data-ccg', '1'); }
          if (!nest && !PHONE && !fixedUp.has(el2) && !el2.querySelector('#ccPageNav')) { put(el2, 'backdrop-filter', 'blur(12px) saturate(1.15)'); put(el2, '-webkit-backdrop-filter', 'blur(12px) saturate(1.15)'); }
          if (dark && o.k === 'L' && o.bw) put(el2, 'border-color', 'rgba(255,255,255,.14)');
        }
      } else if (o.k) { el2.__cck = 'K'; }
    }
    if (dark) {
      /* text that now sits on dark glass or on the photo: make it light */
      for (var q = 0; q < info.length; q++) {
        var o2 = info[q]; if (!o2.t || !o2.col) continue;
        var cl = o2.col, l2 = lum(cl); if (l2 >= .3) { if (baseOf(o2.e) === 'T') put(o2.e, 'text-shadow', '0 1px 2px rgba(0,0,0,.85),0 0 14px rgba(0,0,0,.55)'); continue; }
        var base = baseOf(o2.e); if (base !== 'L' && base !== 'T') continue;
        if (base === 'T') put(o2.e, 'text-shadow', '0 1px 2px rgba(0,0,0,.85),0 0 14px rgba(0,0,0,.55)');
        put(o2.e, 'color', spread(cl) > 70 ? lighten(cl, .5) : (l2 < .08 ? '#F3EEE4' : '#CFC6B6'));
      }
      /* see-through buttons and form fields */
      var ctl = D.body.querySelectorAll('button,input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]),select,textarea');
      for (var z = 0; z < ctl.length; z++) {
        var b = ctl[z]; if (b.__ccd || b.closest('[data-ccbg],.ccbg-keep')) continue; b.__ccd = 1;
        var bs = getComputedStyle(b), bc = rgb(bs.backgroundColor), tc = rgb(bs.color), base2 = baseOf(b.parentElement || b);
        if (base2 !== 'L' && base2 !== 'T') continue;
        if (b.tagName !== 'BUTTON') { if (!bc || bc.a < .5 || kindOf(bc) === 'L') { put(b, 'background-color', 'rgba(255,255,255,.08)'); put(b, 'color', '#F3EEE4'); put(b, 'border-color', 'rgba(255,255,255,.25)'); } }
        else if ((!bc || bc.a < .3 || kindOf(bc) === 'L') && tc && lum(tc) < .3) { put(b, 'color', spread(tc) > 70 ? lighten(tc, .5) : '#F3EEE4'); if (kindOf(bc) === 'L') put(b, 'background-color', 'rgba(255,255,255,.08)'); }
      }
    }
  } catch (err) { if (W.console) console.warn('cc-bg', err); }
  busy = false;
}
var pt = null; function soon(ms){ if (pt) clearTimeout(pt); pt = setTimeout(pass, ms || 160); }

/* ---------- apply / remove ---------- */
function apply(){
  R.classList.toggle('ccbg', !!S.on); R.classList.toggle('ccbg-light', S.mode === 'light');
  if (S.on) { R.setAttribute('data-mode', S.mode); }
  restoreAll(); if (S.on) pass();
  run(); mark();
}

/* ---------- 🎨 control panel ---------- */
var P, Bt;
function seg(name, opts){ return '<div class="row" data-k="' + name + '">' + opts.map(function(o){ return '<button class="o" type="button" data-v="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</div>'; }
function panel(){
  Bt = D.createElement('button'); Bt.id = 'ccbgB'; Bt.type = 'button'; Bt.setAttribute('data-ccbg', '1'); Bt.title = 'Background: light / dark, carousel, pick your own'; Bt.setAttribute('aria-label', 'Background settings'); Bt.textContent = '🎨';
  P = D.createElement('div'); P.id = 'ccbgP'; P.setAttribute('data-ccbg', '1'); P.setAttribute('role', 'dialog'); P.setAttribute('aria-label', 'Background settings');
  var g = ''; for (var i = 0; i < IM.length; i++) g += '<button class="t" type="button" data-i="' + i + '" title="' + IM[i][1] + '" data-src="' + thumbUrl(i) + '"><span>' + IM[i][1] + '</span></button>';
  P.innerHTML = '<button class="x" type="button" aria-label="Close">×</button><h3>🎨 Background</h3><p class="sub">Moving photos behind every screen. Your pick is saved on this device.</p>' +
    '<div class="lb">Look</div>' + seg('mode', [['light', '☀ Light'], ['dark', '☾ Dark']]) +
    '<div class="lb">Photos</div>' + seg('play', [['1', '▶ Carousel'], ['0', '⏸ Hold this one']]) +
    '<div class="lb">Speed</div>' + seg('speed', [['20', 'Slow'], ['12', 'Normal'], ['7', 'Fast']]) +
    '<div class="lb">Glass</div>' + seg('glass', [['1', 'See-through'], ['2', 'Balanced'], ['3', 'Solid']]) +
    '<div class="lb">Pick your own</div><div class="g">' + g + '</div>' +
    '<div class="row" style="margin-top:8px"><button class="o" type="button" data-a="shuffle">🔀 Shuffle all</button><button class="o" type="button" data-a="own">⬆ My own photo</button></div>' +
    '<p class="now"></p><div class="row" style="margin-top:6px"><button class="o" type="button" data-a="off">Plain (turn off)</button></div><input type="file" accept="image/*" hidden>';
  D.body.appendChild(Bt); D.body.appendChild(P);
  Bt.onclick = function(){ var on = !P.classList.contains('on'); P.classList.toggle('on', on); if (on) { [].forEach.call(P.querySelectorAll('.t[data-src]'), function(t){ t.style.backgroundImage = 'url("' + t.getAttribute('data-src') + '")'; t.removeAttribute('data-src'); }); } };
  P.querySelector('.x').onclick = function(){ P.classList.remove('on'); };
  P.addEventListener('click', function(ev){
    var b = ev.target.closest('button'); if (!b || b.classList.contains('x')) return;
    var row = b.parentElement.getAttribute('data-k');
    if (row) {
      var v = b.getAttribute('data-v'); S.on = true;
      if (row === 'mode') S.mode = v;
      if (row === 'play') { S.play = v === '1'; if (S.play) S.pick = -1; else if (S.pick === -1) S.pick = S.cur; }
      if (row === 'speed') { S.speed = +v; S.play = true; S.pick = -1; }
      if (row === 'glass') S.glass = +v;
      save(); apply(); return;
    }
    if (b.classList.contains('t')) { S.on = true; S.pick = +b.getAttribute('data-i'); S.play = false; save(); apply(); return; }
    var a = b.getAttribute('data-a');
    if (a === 'shuffle') { S.on = true; S.play = true; S.pick = -1; order = []; save(); apply(); }
    if (a === 'off') { S.on = !S.on; save(); apply(); }
    if (a === 'own') P.querySelector('input[type=file]').click();
  });
  P.querySelector('input[type=file]').onchange = function(){
    var f = this.files && this.files[0]; if (!f) return; var rd = new FileReader();
    rd.onload = function(){ var im = new Image(); im.onload = function(){ var w = Math.min(1600, im.width), h = Math.round(im.height * w / im.width), cv = D.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d').drawImage(im, 0, 0, w, h);
      var url = cv.toDataURL('image/jpeg', .72); try { localStorage.setItem('cc-bg-own', url); S.on = true; S.pick = -2; S.play = false; save(); apply(); } catch (e) { alert('That photo is too big to save. Try a smaller one.'); } }; im.src = rd.result; };
    rd.readAsDataURL(f); this.value = '';
  };
}
function mark(){
  if (!P) return;
  [].forEach.call(P.querySelectorAll('[data-k]'), function(row){ var k = row.getAttribute('data-k'), cur = k === 'play' ? (S.play && S.pick === -1 ? '1' : '0') : String(S[k]);
    [].forEach.call(row.children, function(b){ b.classList.toggle('on', S.on && b.getAttribute('data-v') === cur); }); });
  [].forEach.call(P.querySelectorAll('.t'), function(t){ t.classList.toggle('on', S.on && +t.getAttribute('data-i') === (S.pick >= 0 ? S.pick : S.cur)); });
  var off = P.querySelector('[data-a=off]'); if (off) { off.textContent = S.on ? 'Plain (turn off)' : '✨ Turn the background back on'; off.classList.toggle('on', !S.on); }
  var nw = P.querySelector('.now'); if (nw) nw.textContent = !S.on ? 'Background is off.' : S.pick === -2 ? 'Now showing: your own photo' : 'Now showing: ' + IM[S.pick >= 0 ? S.pick : S.cur][1] + ' · ' + ((S.pick >= 0 ? S.pick : S.cur) + 1) + ' of ' + IM.length + (S.play && S.pick === -1 ? ' · changes every ' + S.speed + 's' : ' · held');
  var ow = P.querySelector('[data-a=own]'); if (ow) ow.classList.toggle('on', S.on && S.pick === -2);
}

/* ---------- start ---------- */
function start(){
  build(); panel(); apply();
  new MutationObserver(function(ms){
    var go = false;
    for (var i = 0; i < ms.length; i++) { var m = ms[i]; var t = m.target;
      if (t.nodeType === 1 && t.closest && t.closest('[data-ccbg]')) continue;
      if (m.type === 'attributes') { if (t === R) { if (m.attributeName === 'data-mode') { var dm = R.getAttribute('data-mode'); if (S.on && (dm === 'light' || dm === 'dark') && dm !== S.mode) { S.mode = dm; save(); setTimeout(apply, 0); } } continue; }
        if (t.__ccs) restore(t); if (t.querySelectorAll) { t.__ccd = 0; var sub = t.getElementsByTagName('*'); for (var j = 0; j < sub.length; j++) sub[j].__ccd = 0; } go = true; }
      else go = true;
    }
    if (go) soon();
  }).observe(R, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'hidden', 'data-mode', 'open'] });
  W.addEventListener('hashchange', function(){ soon(60); });
  W.addEventListener('resize', function(){ soon(300); });
  D.addEventListener('click', function(){ soon(250); }, true);
  W.CCBG = { settings: S, apply: apply, images: IM };
}
if (D.body) start(); else D.addEventListener('DOMContentLoaded', start);
})();
