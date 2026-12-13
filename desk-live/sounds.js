/* 3G's order sound picker. Replaces the "cha-ching" played when a new order comes in.
   - Adds a small sound menu right next to the "Start listening" button (or bottom-left if not found).
   - Any short sound effect the Command Center plays (audio not on the page) is swapped for your choice.
   - Code can also call TTSOUND.play() directly. Choice + volume are saved per browser. */
(function(){
var SND = {
  shopify:   'Shopify cha-ching (your real sound)',
  shop:      'Cash register ka-ching (Shopify-style)',
  sale:      'Sale cha-ching (store-app style)',
  original:  'Original cha-ching',
  register:  'Cash register (ka-ching)',
  chime:     'Gold chime',
  coins:     'Coin shower',
  fanfare:   'Victory fanfare',
  choir:     'Hallelujah choir',
  bell:      'Church bell',
  custom:    'My own sound (upload)',
  off:       'Silent'
};
var P = {s:'shopify', v:0.8, custom:''};
try { var sv = JSON.parse(localStorage.getItem('ttSound') || 'null'); if (sv) for (var k in sv) P[k] = sv[k]; } catch(x){}
function keep(){ try { localStorage.setItem('ttSound', JSON.stringify(P)); } catch(x){ alert('That sound file is too big to save. Try one under 1 MB.'); } }
var AC; function ac(){ if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); return AC; }
function out(c){ var g = c.createGain(); g.gain.value = P.v; g.connect(c.destination); return g; }
function tone(c, dst, f, t, d, type, vol, a){ var o = c.createOscillator(), g = c.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.4, t + (a || 0.005)); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(dst); o.start(t); o.stop(t + d + 0.05); return o; }
function bellTone(c, dst, f, t, d, vol){ [1, 2.01, 2.76, 4.07].forEach(function(m, i){ tone(c, dst, f * m, t, d / (1 + i * 0.6), 'sine', (vol || 0.35) / (1 + i * 1.4)); }); }
function noise(c, dst, t, d, vol, hp){ var n = c.sampleRate * d, b = c.createBuffer(1, n, c.sampleRate), ch = b.getChannelData(0); for (var i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / n);
  var s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; f.type = 'highpass'; f.frequency.value = hp || 2000; g.gain.value = vol || 0.2; s.connect(f); f.connect(g); g.connect(dst); s.start(t); }
var SYN = {
  shop: function(c, o, t){ bellTone(c,o,1318.5,t,0.9,0.5); bellTone(c,o,1760,t+0.11,1.7,0.55); tone(c,o,3520,t+0.11,0.55,'sine',0.12); tone(c,o,5274,t+0.12,0.35,'sine',0.06); tone(c,o,2637,t+0.0,0.4,'triangle',0.1); noise(c,o,t,0.05,0.12,5000); },
  sale: function(c, o, t){
    /* CHA: a crisp 'chh' burst (drawer/shaker) ... CHING: bright bell that rings out, with a coin sparkle */
    function burst(tt, d, v, f){ var n = Math.floor(c.sampleRate * d), b = c.createBuffer(1, n, c.sampleRate), ch = b.getChannelData(0);
      for (var i = 0; i < n; i++){ var k = i / n; ch[i] = (Math.random() * 2 - 1) * Math.min(1, k * 12) * Math.pow(1 - k, 1.6); }
      var src = c.createBufferSource(), bp = c.createBiquadFilter(), g = c.createGain(); src.buffer = b; bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 0.9; g.gain.value = v;
      src.connect(bp); bp.connect(g); g.connect(o); src.start(tt); }
    burst(t, 0.15, 1.2, 4200); burst(t + 0.01, 0.11, 0.6, 7000);
    /* CHING: sharp 'ch' onset, then a big bright bell that rings out with shimmer */
    var T = t + 0.2; burst(T, 0.07, 1.4, 6500); burst(T, 0.05, 0.8, 9000);
    [[2637, 2.4, 0.6], [3951, 1.9, 0.34], [5274, 1.3, 0.2], [3322, 1.6, 0.16], [6640, 0.8, 0.08]].forEach(function(n){
      var x = tone(c, o, n[0], T + 0.02, n[1], 'sine', n[2], 0.003), lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 6; lg.gain.value = n[0] * 0.003; lfo.connect(lg); lg.connect(x.frequency); lfo.start(T); lfo.stop(T + n[1]); });
    tone(c, o, 1318.5, T + 0.02, 0.9, 'triangle', 0.16, 0.003);
    [[2637, 0.28], [3951, 0.16]].forEach(function(n){ tone(c, o, n[0], T + 0.32, 1.6, 'sine', n[1], 0.003); });
    for (var i = 0; i < 8; i++) tone(c, o, 4500 + Math.random() * 2200, T + 0.08 + i * 0.05, 0.16, 'sine', 0.09);
  },
  register: function(c, o, t){ noise(c, o, t, 0.12, 0.25, 1500); noise(c, o, t + 0.1, 0.18, 0.18, 800); bellTone(c, o, 2093, t + 0.22, 1.2, 0.45); bellTone(c, o, 2637, t + 0.3, 1.1, 0.3); },
  chime: function(c, o, t){ [1046.5, 1318.5, 1568, 2093].forEach(function(f, i){ bellTone(c, o, f, t + i * 0.11, 1.3, 0.3); }); },
  coins: function(c, o, t){ for (var i = 0; i < 9; i++){ var tt = t + i * 0.07 + Math.random() * 0.03; tone(c, o, 3000 + Math.random() * 1800, tt, 0.25, 'triangle', 0.4); tone(c, o, 5200 + Math.random() * 900, tt + 0.01, 0.12, 'sine', 0.18); } },
  fanfare: function(c, o, t){ var lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400; lp.connect(o);
    [[523.3,0,0.14],[523.3,0.16,0.14],[523.3,0.32,0.14],[659.3,0.48,0.5],[784,0.48,0.5],[1046.5,0.48,0.7]].forEach(function(n){ tone(c, lp, n[0], t + n[1], n[2] + 0.2, 'sawtooth', 0.26, 0.02); }); },
  choir: function(c, o, t){ [261.6, 329.6, 392, 523.3, 659.3].forEach(function(f){ [-4, 0, 4].forEach(function(dt){ var x = tone(c, o, f, t, 1.9, 'sine', 0.07, 0.35); x.detune.value = dt * 3; }); }); },
  bell: function(c, o, t){ bellTone(c, o, 523.3, t, 2.6, 0.5); bellTone(c, o, 523.3, t + 0.9, 2.2, 0.35); }
};
var REAL = HTMLMediaElement.prototype.play;
function play(){
  if (P.s === 'off') return Promise.resolve();
  if (P.s === 'custom' && P.custom){ var a = new Audio(P.custom); a._tt = 1; a.volume = Math.min(1, P.v); return REAL.call(a); }
  if (P.s === 'shopify'){ var sa = new Audio('/desk/sounds/shopify-chaching2.mp3'); sa._tt = 1; sa.volume = Math.min(1, P.v); return REAL.call(sa); }
  if (P.s === 'original'){ if (orig){ orig._tt = 1; orig.currentTime = 0; orig.volume = Math.min(1, P.v); return REAL.call(orig); } P.s = 'register'; }
  try { var c = ac(), fn = SYN[P.s] || SYN.chime; fn(c, out(c), c.currentTime + 0.02); } catch(x){}
  return Promise.resolve();
}
var orig = null;
/* Swap any short sound effect (audio element not placed on the page) for the chosen sound */
/* 11/29/2026: never swap a voice (narration, Grace, Companion, voice clone). Only real sound-effect files get the order sound. */
function isVoice(a){ var u = String(a.currentSrc || a.src || ''); return a._tt || /^(blob:|data:)/.test(u) || /\/api\//.test(u) || /narrat|voice|eleven|grace|companion|speech|tts/i.test(u); }
HTMLMediaElement.prototype.play = function(){
  if (this instanceof HTMLAudioElement && isVoice(this)) return REAL.apply(this, arguments);
  if (this instanceof HTMLAudioElement && !this._tt && !this.isConnected && P.s !== 'original'){ if (!orig) orig = this; return play(); }
  if (this instanceof HTMLAudioElement && !this._tt && !this.isConnected && !orig) orig = this;
  return REAL.apply(this, arguments);
};

/* ---------- menu ---------- */
function menu(){
  return '<span class="tts"><select title="Order sound" onchange="TTSOUND.pick(this.value)">' + Object.keys(SND).map(function(k){ return '<option value="' + k + '"' + (k === P.s ? ' selected' : '') + '>\ud83d\udd14 ' + SND[k] + '</option>'; }).join('') + '</select>' +
   '<input type="range" min="0" max="1" step="0.05" value="' + P.v + '" title="Volume" oninput="TTSOUND.vol(this.value)">' +
   '<button type="button" title="Test sound" onclick="TTSOUND.play()">\u25b6</button>' +
   '<input type="file" accept="audio/*" hidden onchange="TTSOUND.upload(this)"></span>';
}
var CSS = '.tts{display:inline-flex;align-items:center;gap:6px;margin-left:8px;vertical-align:middle;flex-wrap:wrap}.tts select{font:inherit;font-size:13px;border:1px solid #e0d3ea;border-radius:8px;padding:5px 6px;background:#fff;color:#24112f;max-width:210px}.tts input[type=range]{width:80px;accent-color:#B8913E}.tts button{border:1px solid #e0d3ea;background:#fff;border-radius:8px;padding:4px 10px;cursor:pointer;font-weight:800}.tts-float{position:fixed;left:12px;bottom:12px;z-index:9999;background:#fff;border:1px solid #e7dcef;border-radius:12px;padding:6px 8px;box-shadow:0 6px 18px rgba(36,17,47,.18)}';
function mount(){
  if (!document.getElementById('ttsCss')){ var st = document.createElement('style'); st.id = 'ttsCss'; st.textContent = CSS; document.head.appendChild(st); }
  if (document.querySelector('.tts')) return;
  var btn = Array.prototype.filter.call(document.querySelectorAll('button'), function(b){ return /listen/i.test(b.textContent); })[0];
  var wrap = document.createElement('span'); wrap.innerHTML = menu(); var m = wrap.firstChild;
  if (btn) btn.insertAdjacentElement('afterend', m);
  else if (mount.tries++ > 10){ var f = document.createElement('div'); f.className = 'tts-float'; f.appendChild(m); document.body.appendChild(f); }
}
mount.tries = 0;
setInterval(mount, 1500); if (document.readyState !== 'loading') mount(); else document.addEventListener('DOMContentLoaded', mount);

/* sound menu stays hidden behind one bell button until tapped */
(function(){ var c = document.createElement('style'); c.textContent = '.tts.tts-shut{display:none!important}.tts-tg{border:1px solid #C9A24E;background:transparent;color:inherit;border-radius:8px;padding:4px 9px;cursor:pointer;margin-left:8px;font-size:15px}'; document.head.appendChild(c);
  function tog(){ var m = document.querySelector('.tts'); if (!m || m.dataset.tg) return; m.dataset.tg = '1'; m.classList.add('tts-shut'); var b = document.createElement('button'); b.type = 'button'; b.className = 'tts-tg'; b.title = 'Order sound'; b.textContent = '\ud83d\udd14'; b.onclick = function(){ m.classList.toggle('tts-shut'); }; m.insertAdjacentElement('beforebegin', b); }
  setInterval(tog, 1000); })();

window.TTSOUND = {
  play: play,
  pick: function(s){ if (s === 'custom' && !P.custom){ var f = document.querySelector('.tts input[type=file]'); if (f) f.click(); return; } P.s = s; keep(); play(); },
  vol: function(v){ P.v = +v; keep(); },
  upload: function(inp){ var f = inp.files && inp.files[0]; if (!f) return; if (f.size > 1400000) return alert('Please pick a sound under 1 MB (a short MP3 works best).');
    var r = new FileReader(); r.onload = function(){ P.custom = r.result; P.s = 'custom'; keep(); play(); var s = document.querySelector('.tts select'); if (s) s.value = 'custom'; }; r.readAsDataURL(f); },
  list: SND, syn: SYN
};
})();
