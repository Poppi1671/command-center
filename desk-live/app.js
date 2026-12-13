/* 3G Command app helper: registers the app, opens the tab from the home-screen shortcut, and shows install tips on phones. */
(function(){
if ('serviceWorker' in navigator) window.addEventListener('load', function(){ navigator.serviceWorker.register('/desk/sw.js', {scope:'/desk/'}).catch(function(){}); });
function go(){ var t = (location.hash || '').replace('#', ''); if (!t) return; var b = document.querySelector('#tabs button[data-t="' + t + '"]'); if (b) b.click(); else setTimeout(go, 400); }
window.addEventListener('load', function(){ setTimeout(go, 600); });
var standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
var dismissed = false; try { dismissed = localStorage.getItem('ttAppTip') === '1'; } catch(x){}
if (standalone || dismissed || !/iphone|ipad|android/i.test(navigator.userAgent)) return;
var deferred = null; window.addEventListener('beforeinstallprompt', function(e){ e.preventDefault(); deferred = e; var b = document.getElementById('ttInstall'); if (b) b.hidden = false; });
window.addEventListener('load', function(){
  var ios = /iphone|ipad/i.test(navigator.userAgent), d = document.createElement('div');
  d.setAttribute('style', 'position:fixed;left:12px;right:108px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:9999;background:#0D0B08;color:#F6EEDC;border:1px solid #D4AF37;border-radius:14px;padding:12px 14px;font:14px system-ui;display:flex;gap:10px;align-items:center;box-shadow:0 8px 24px rgba(0,0,0,.35)');
  d.innerHTML = '<img src="/desk/app/icon-192.png" alt="" style="width:40px;height:40px;border-radius:10px"><div style="flex:1;min-width:0"><b style="color:#E0BE6A">Put 3G Command on your phone</b><br>' + (ios ? 'Tap the Share button, then <b>Add to Home Screen</b>.' : 'Tap <b>Install</b>, or the browser menu then <b>Add to Home screen</b>.') + '</div>' + (ios ? '' : '<button id="ttInstall" hidden style="background:#D4AF37;color:#0D0B08;border:0;border-radius:8px;padding:8px 12px;font-weight:800">Install</button>') + '<button id="ttTipX" aria-label="Close" style="background:none;border:0;color:#F6EEDC;font-size:20px">×</button>';
  document.body.appendChild(d);
  var ib = document.getElementById('ttInstall'); if (ib){ if (deferred) ib.hidden = false; ib.onclick = function(){ if (deferred){ deferred.prompt(); deferred = null; d.remove(); } }; }
  document.getElementById('ttTipX').onclick = function(){ d.remove(); try { localStorage.setItem('ttAppTip', '1'); } catch(x){} };
});
})();
