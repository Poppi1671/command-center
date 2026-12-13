/* Back / Home buttons on every separate Command Center page (11/22/2026).
   Loaded by demo.js, which every desk page already includes. Does nothing on the main desk page or inside a tool frame. */
(function(){
  if (window.top !== window) return;
  var page = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  if (page === '' || page === 'index.html' || page === 'heat.html') return;
  function go(){
    if (document.getElementById('ccPageNav')) return;
    var st = document.createElement('style');
    st.textContent = '#ccPageNav{position:fixed!important;z-index:99990;left:14px!important;bottom:14px!important;top:auto!important;right:auto!important;width:auto!important;height:auto!important;margin:0!important;padding:0!important;border:0!important;background:none!important;box-shadow:none!important;display:flex!important;align-items:flex-end;gap:8px}' +
      '#ccPageNav a,#ccPageNav button{height:auto!important;max-height:none;align-self:flex-end!important;flex:0 0 auto!important;line-height:1.2!important}' +
      '#ccPageNav a,#ccPageNav button{font:800 17px system-ui,-apple-system,"Segoe UI",sans-serif;border:2px solid #C9A24E;background:#111A2B;color:#F3D27A;border-radius:999px;padding:11px 18px;min-height:48px;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;box-shadow:0 6px 20px rgba(0,0,0,.3)}' +
      '#ccPageNav a:hover,#ccPageNav button:hover,#ccPageNav a:focus-visible,#ccPageNav button:focus-visible{background:#C9A24E;color:#14110D;outline:none}' +
      '.tts-float{bottom:84px!important}body{padding-bottom:80px}' +
      '@media print{#ccPageNav{display:none!important}}';
    document.head.appendChild(st);
    var n = document.createElement('nav'); n.id = 'ccPageNav'; n.setAttribute('aria-label', 'Go back');
    n.innerHTML = '<button type="button" id="ccPageBack">← Back</button><a href="index.html">🏠 Command Center</a>';
    document.body.appendChild(n);
    document.getElementById('ccPageBack').onclick = function(){
      var same = document.referrer && document.referrer.indexOf(location.origin) === 0;
      if (same && history.length > 1) history.back(); else location.href = 'index.html';
    };
  }
  /* Lift other bottom-left floating buttons (theme pack quick links) above this bar so nothing overlaps. */
  function lift(){
    var nav = document.getElementById('ccPageNav'); if (!nav) return;
    var kids = document.body.children;
    for (var i = 0; i < kids.length; i++) {
      var e = kids[i]; if (e === nav || e.__ccLift || !/^(A|BUTTON|DIV|NAV)$/.test(e.tagName)) continue;
      var cs = getComputedStyle(e); if (cs.position !== 'fixed') continue;
      var r = e.getBoundingClientRect(); if (!r.width || r.left > 240 || r.width > 420 || r.bottom < innerHeight - 220) continue;
      e.__ccLift = 1; e.style.setProperty('bottom', ((parseFloat(cs.bottom) || 0) + 66) + 'px', 'important');
    }
  }
  if (document.body) go(); else document.addEventListener('DOMContentLoaded', go);
  [400, 1500, 3200].forEach(function(t){ setTimeout(lift, t); });
})();
