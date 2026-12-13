/* Store Builder: adds "📚 Digital stores" next to the apparel stores (Oct 15 2026).
   Apparel mode is the untouched Store Builder. Digital mode opens dstore.html (same store look, digital products). */
(function(){
var MODE = 'apparel'; try { MODE = localStorage.getItem('ttSBMode') || 'apparel'; } catch(e){}
function bar(){
  var b = function(m, t){ return '<button type="button" class="btn' + (MODE === m ? '' : ' ghost') + '" style="font-size:15px;padding:9px 16px" aria-pressed="' + (MODE === m) + '" onclick="TTDSB.mode(\'' + m + '\')">' + t + '</button>'; };
  return '<div class="dsb-sw" role="group" aria-label="Store type" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:0 0 12px">' + b('apparel', '👕 Apparel stores') + b('digital', '📚 Digital stores') + '<span class="mute" style="font-size:13px">Same store look. Digital stores sell your ebooks and courses.</span></div>';
}
function frame(){ return '<iframe src="dstore.html?v=1" title="Store Builder: digital stores" style="width:100%;height:calc(100vh - 170px);min-height:1100px;border:0;border-radius:12px;background:#F9F5EF"></iframe>'; }
function hook(){
  if (!window.TTSB || !TTSB.html) return setTimeout(hook, 200);
  if (TTSB.__dsb) return; TTSB.__dsb = 1;
  var h = TTSB.html, bd = TTSB.bind;
  TTSB.html = function(){ return bar() + (MODE === 'digital' ? frame() : h.apply(this, arguments)); };
  if (bd) TTSB.bind = function(){ if (MODE !== 'digital') return bd.apply(this, arguments); };
}
window.TTDSB = {mode: function(m){ MODE = m; try { localStorage.setItem('ttSBMode', m); } catch(e){} if (window.TT && TT.go) TT.go('build'); }};
hook();
})();
