/* Command Center page start-up (12/07/2026). Loaded first, in <head>, on every desk page.
   1) Demo mode: ?demo=1 turns it on for this tab, ?demo=0 turns it off; demo.js loads only in a demo tab.
   2) Remember me: the device keeps a revocable DEVICE PASS (localStorage ttDeskR = {t, e}), never the desk password.
      A page opened without a sign-in swaps the pass for this tab's sign-in (sessionStorage only) via api/device.php.
      Old saves ({k, e}) still work and are upgraded by the desk to a pass. If anything fails, the normal sign-in shows.
      Lock (or "Sign out all devices" in Settings) cancels passes. */
(function(){
  try {
    var S = window.sessionStorage, L = window.localStorage, q = location.search;
    if (/[?&]demo=1/.test(q)) { S.setItem('ccDemo', '1'); S.setItem('ttDesk', 'demo-mode-sample-data'); }
    if (/[?&]demo=0/.test(q)) { S.removeItem('ccDemo'); if (S.getItem('ttDesk') === 'demo-mode-sample-data') S.removeItem('ttDesk'); }
    if (!S.getItem('ttDesk')) {
      var r = null; try { r = JSON.parse(L.getItem('ttDeskR') || 'null'); } catch (e) {}
      if (r && r.e > Date.now()) {
        if (r.k) S.setItem('ttDesk', r.k);                       // older save (or a team key): works as before
        else if (r.t) {
          var x = new XMLHttpRequest();
          x.open('POST', '/api/device.php?a=redeem', false);       // synchronous on purpose: page scripts read the sign-in right after this
          x.setRequestHeader('Content-Type', 'application/json');
          try { x.send(JSON.stringify({token: r.t})); } catch (e) {}
          if (x.status === 200) { var d = JSON.parse(x.responseText || '{}'); if (d && d.key) S.setItem('ttDesk', d.key); }
          else if (x.status === 403) L.removeItem('ttDeskR');       // pass cancelled or expired: sign in again
        }
      } else if (r) L.removeItem('ttDeskR');
    }
    if (!window.CC_DEMO && S.getItem('ccDemo') === '1') document.write('<script src="/desk/demo.js?v=4"><\/script>');
  } catch (e) {}
})();
