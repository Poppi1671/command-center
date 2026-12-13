/* Command Center › Print queue › 🎞 Today's film: turns every word & verse print on the press list into
   300 DPI print files (same maker as "Print file") and sends them, with quantities, to the Gang sheet. */
(function(){
'use strict';
var SUB = {mug: 1, tum: 1, sock: 1};           // sublimation, not DTF film
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function box(){ var b = document.getElementById('ttFilm'); if (b) return b;
  b = document.createElement('div'); b.id = 'ttFilm';
  b.style.cssText = 'position:fixed;inset:0;background:rgba(15,14,13,.55);z-index:9998;display:grid;place-items:center;padding:16px';
  b.innerHTML = '<div style="background:#fff;border-radius:16px;max-width:520px;width:100%;padding:20px;box-shadow:0 20px 50px rgba(0,0,0,.35);font:15px system-ui"><b style="font-size:18px">🎞 Today\'s film</b><div id="ttFilmMsg" style="margin:10px 0"></div><div style="height:10px;border-radius:99px;background:#EFE7D8;overflow:hidden"><i id="ttFilmBar" style="display:block;height:100%;width:0;background:#C9A24E;transition:width .3s"></i></div><div id="ttFilmNote" style="margin-top:10px;color:#6B6158;font-size:13px"></div><div style="text-align:right;margin-top:12px"><button id="ttFilmX" class="btn sm ghost">Cancel</button></div></div>';
  document.body.appendChild(b); return b; }
function jobs(Q){
  var J = {}, skip = {custom: 0, camp: 0, sub: 0}, roster = 0;
  function add(o, qty){ var k = [o.word, o.ref, o.g, o.color, o.sty, o.size, o.side].join('|'); if (!J[k]){ J[k] = o; o.qty = 0; } J[k].qty += qty; }
  Q.forEach(function(x){ var q = Math.max(1, +x.qty || 1);
    if (/^CUSTOM DESIGN/.test(x.w || '')){ skip.custom += q; return; }
    if (x.camp){ skip.camp += q; return; }
    if (SUB[x.g]){ skip.sub += q; return; }
    if (x.nn) roster += q;
    var col = String(x.color || '').toLowerCase().replace(/heather\s*/, ''), base = {word: x.w || '', ref: x.r || '', g: x.g || '', color: col, sty: x.ps || 'std', size: x.size || ''};
    if (x.w){ if (x.side === 'chestback'){ add(Object.assign({}, base, {side: 'chest'}), q); add(Object.assign({}, base, {side: 'back'}), q); } else add(Object.assign({}, base, {side: x.side || ''}), q); }
    if (x.sl) add(Object.assign({}, base, {word: x.sl, ref: '', sty: 'reg', side: 'sleeve'}), q);
  });
  return {list: Object.keys(J).map(function(k){ return J[k]; }), skip: skip, roster: roster};
}
function qs(o){ return ['word=' + encodeURIComponent(o.word), o.ref ? 'ref=' + encodeURIComponent(o.ref) : '', 'g=' + encodeURIComponent(o.g), o.color ? 'color=' + encodeURIComponent(o.color) : '', 'sty=' + encodeURIComponent(o.sty), o.size ? 'size=' + encodeURIComponent(o.size) : '', o.side ? 'side=' + encodeURIComponent(o.side) : ''].filter(Boolean).join('&'); }
function render(o){ return new Promise(function(res, rej){
  var f = document.createElement('iframe'); f.setAttribute('aria-hidden', 'true'); f.style.cssText = 'position:fixed;left:-9999px;top:0;width:1200px;height:900px;border:0';
  var t0 = Date.now(), done = false;
  function fin(err, v){ if (done) return; done = true; setTimeout(function(){ f.remove(); }, 50); err ? rej(err) : res(v); }
  f.onload = function(){ (function wait(){ var w = f.contentWindow; if (!w) return fin(new Error('no frame'));
    if (w.TTPF_READY && w.TTPF_CUR){ w.TTPF_READY.then(function(){ setTimeout(function(){ try { var c = w.TTPF_CUR(); if (!c) throw new Error('no file'); var o2 = document.createElement('canvas'); o2.width = c.width; o2.height = c.height; o2.getContext('2d').drawImage(c, 0, 0); fin(null, o2); } catch(e){ fin(e); } }, 250); }, fin); return; }
    if (Date.now() - t0 > 45000) return fin(new Error('timed out')); setTimeout(wait, 200); })(); };
  f.src = 'print-files.html?v=12&film=1&' + qs(o); document.body.appendChild(f); }); }
function label(o){ return [o.word, o.ref].filter(Boolean).join(' ') + ' · ' + o.g + ' ' + (o.size || '') + ' ' + (o.color || '') + (o.side ? ' · ' + o.side : '') + (o.sty !== 'std' ? ' · ' + o.sty : ''); }

window.TTFILM = {
  run: function(el){
    var Q = []; try { Q = JSON.parse(el.getAttribute('data-film')); } catch(e){}
    var J = jobs(Q), L = J.list, b = box(), msg = document.getElementById('ttFilmMsg'), bar = document.getElementById('ttFilmBar'), note = document.getElementById('ttFilmNote'), stop = false;
    document.getElementById('ttFilmX').onclick = function(){ stop = true; b.remove(); };
    var sk = []; if (J.skip.custom) sk.push(J.skip.custom + ' customer design' + (J.skip.custom > 1 ? 's' : '') + ' (add their files with “Print file”)');
    if (J.skip.camp) sk.push(J.skip.camp + ' group-page piece' + (J.skip.camp > 1 ? 's' : '') + ' (art is in Design Studio)');
    if (J.skip.sub) sk.push(J.skip.sub + ' mug / tumbler / sock piece' + (J.skip.sub > 1 ? 's' : '') + ' (sublimation, not film)');
    if (J.roster) sk.push(J.roster + ' team name' + (J.roster > 1 ? 's' : '') + ' & number' + (J.roster > 1 ? 's' : '') + ' (use “Open roster in Design Studio” › Gang sheet)');
    note.innerHTML = sk.length ? 'Not on this film: ' + esc(sk.join('; ')) + '.' : '';
    if (!L.length){ msg.textContent = 'There are no word or verse prints on the press list to put on film.'; document.getElementById('ttFilmX').textContent = 'Close'; return; }
    var out = [], fails = [], i = 0, P = window;
    (function next(){
      if (stop) return;
      if (i >= L.length){
        P.TTGANG = P.TTGANG || {items: [], seq: 0}; P.TTGANG.inbox = (P.TTGANG.inbox || []).concat(out);
        var n = out.reduce(function(a, x){ return a + x.qty; }, 0);
        msg.innerHTML = '<b>' + out.length + ' print file' + (out.length > 1 ? 's' : '') + ' (' + n + ' prints)</b> are on the gang sheet.' + (fails.length ? '<br><span style="color:#B91C1C">Could not make: ' + esc(fails.join(', ')) + '</span>' : '');
        bar.style.width = '100%'; document.getElementById('ttFilmX').textContent = 'Close';
        setTimeout(function(){ if (!fails.length) b.remove(); if (window.TT && TT.go) TT.go('gang'); }, fails.length ? 1200 : 600); return;
      }
      var o = L[i]; msg.innerHTML = 'Making ' + (i + 1) + ' of ' + L.length + ': <b>' + esc(label(o)) + '</b> × ' + o.qty; bar.style.width = Math.round(i / L.length * 100) + '%';
      render(o).then(function(c){ out.push({name: (o.word + (o.side ? ' ' + o.side : '') + ' ' + o.g + ' ' + o.size).trim(), canvas: c, dpi: 300, qty: o.qty}); }, function(){ fails.push(o.word + ' ' + o.g); }).then(function(){ i++; next(); });
    })();
  }
};
})();
