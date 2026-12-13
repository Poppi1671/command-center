/* "Insert 3GS Checkout" for every in-house builder (Site Factory, Motion Card builder) · 11/27/2026.
   Adds a gold button. Pick a live 3GS Checkout product or sales page, then:
   - Use it as the site's main button (fills the Booking / Button link field)
   - Add it as a product slot (Motion Cards: adds a line to the Services list)
   - Copy the slide-out or embedded code for any other page */
(function () {
  if (window.__g3picker) return; window.__g3picker = 1;
  var K = ''; try { K = sessionStorage.getItem('ttDesk') || ''; } catch (e) {}
  var where = /motioncard/.test(location.pathname) ? 'motioncard' : 'factory';
  var css = document.createElement('style');
  css.textContent = '#g3pk{position:fixed;right:18px;bottom:18px;z-index:99990;background:#C9A227;color:#142A4F;border:0;border-radius:999px;padding:14px 20px;font:800 16px system-ui;box-shadow:0 8px 24px rgba(0,0,0,.25);cursor:pointer}'
    + '#g3pp{position:fixed;inset:0;z-index:99991;background:rgba(13,29,56,.55);display:flex;justify-content:flex-end}#g3pp .pn{background:#fff;width:min(520px,100%);height:100%;overflow:auto;padding:18px;font:16px/1.5 system-ui;color:#16213a}'
    + '#g3pp h2{font:700 22px Georgia,serif;color:#142A4F;margin:0 0 6px}#g3pp .it{border:1.5px solid #dfe4ec;border-radius:12px;padding:12px;margin-top:10px}#g3pp .it b{color:#142A4F}'
    + '#g3pp .bt{background:#C9A227;color:#142A4F;border:0;border-radius:8px;padding:9px 12px;font:700 14px system-ui;cursor:pointer;margin:8px 6px 0 0}#g3pp .bt.gh{background:#fff;border:2px solid #C9A227}'
    + '#g3pp .x{float:right;background:#142A4F;color:#fff;border:0;border-radius:8px;width:40px;height:40px;font:800 18px system-ui;cursor:pointer}#g3pp .mute{color:#5d6a82;font-size:14px}#g3pp .ok{color:#16774a;font-weight:700}';
  document.head.appendChild(css);
  var btn = document.createElement('button'); btn.id = 'g3pk'; btn.type = 'button'; btn.textContent = '💳 Insert 3GS Checkout'; document.body.appendChild(btn);
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]; }); }
  function set(id, val) { var e = document.getElementById(id); if (!e) return false; e.value = val; e.dispatchEvent(new Event('input', {bubbles: true})); e.dispatchEvent(new Event('change', {bubbles: true})); return true; }
  function copy(t, el) { (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { el.textContent = 'Copied ✓'; }, function () { prompt('Copy this:', t); }); }
  function money(c) { return '$' + (c / 100).toFixed(2).replace(/\.00$/, ''); }
  btn.onclick = function () {
    var pp = document.createElement('div'); pp.id = 'g3pp'; pp.innerHTML = '<div class="pn"><button class="x" aria-label="Close">×</button><h2>💳 Insert 3GS Checkout</h2><p class="mute">Loading your products…</p></div>'; document.body.appendChild(pp);
    pp.onclick = function (e) { if (e.target === pp || e.target.classList.contains('x')) pp.remove(); };
    fetch('/api/sell.php?a=admin', {headers: {'X-TT-Key': K}, cache: 'no-store'}).then(function (r) { return r.json(); }).then(function (d) {
      var pn = pp.querySelector('.pn');
      if (!d.ok) { pn.innerHTML = '<button class="x">×</button><h2>Sign in first</h2><p>Open the Command Center and sign in.</p>'; return; }
      var live = d.products.filter(function (p) { return p.active; }), pages = (d.pages || []).filter(function (g) { return g.active; });
      var js = '<script src="' + d.site + '/pay/embed.js" defer><\/script>';
      var h = '<button class="x" aria-label="Close">×</button><h2>💳 Insert 3GS Checkout</h2><p class="mute">Pick what this site should sell. Buttons go straight to your 3GS Checkout.</p>';
      if (!live.length) h += '<div class="it"><b>No live products yet.</b><p class="mute">Create one in 💳 3GS Checkout → Products and turn it on.</p><a class="bt" href="checkout.html">Open 3GS Checkout</a></div>';
      live.forEach(function (p, i) {
        var url = p.url + '&src=' + where;
        h += '<div class="it"><b>' + esc(p.name) + '</b> <span class="mute">· ' + esc(p.label) + '</span><br>'
          + '<button class="bt" data-a="main" data-i="' + i + '">' + (where === 'factory' ? 'Add as a Buy now offer' : 'Use as the main button') + '</button>'
          + (where === 'motioncard' ? '<button class="bt" data-a="slot" data-i="' + i + '">Add as a product slot</button>' : '')
          + '<button class="bt gh" data-a="slide" data-i="' + i + '">Copy slide-out code</button><button class="bt gh" data-a="embed" data-i="' + i + '">Copy embedded code</button><button class="bt gh" data-a="link" data-i="' + i + '">Copy link</button><div class="mute" data-msg="' + i + '"></div></div>';
      });
      if (pages.length) { h += '<h2 style="margin-top:18px">Sales pages</h2>'; pages.forEach(function (g, j) { h += '<div class="it"><b>' + esc(g.title) + '</b><br><button class="bt" data-a="page" data-j="' + j + '">Use as the main button</button><button class="bt gh" data-a="plink" data-j="' + j + '">Copy link</button></div>'; }); }
      pn.innerHTML = h;
      pn.onclick = function (e) {
        var b = e.target.closest('[data-a]'); if (!b) { if (e.target.classList.contains('x')) pp.remove(); return; }
        var a = b.dataset.a, p = live[+b.dataset.i], g = pages[+b.dataset.j], msg = p ? pn.querySelector('[data-msg="' + b.dataset.i + '"]') : null;
        var url = p ? p.url + '&src=' + where : (g ? d.site + '/pay/page.html?s=' + g.slug : '');
        if (a === 'main' || a === 'page') {
          var ok = false, of = document.getElementById('offers');
          if (where === 'factory' && of) {   // Site Factory: the first offer card becomes a green Buy now that opens the checkout
            var lines = of.value.split('\n').filter(function (l) { return l.trim(); }), nm = p ? p.name : g.title, pr = p ? p.label : '';
            var mine = 'Buy now | ' + nm + ' | ' + ((p && p.tagline) || 'Secure checkout, instant access') + ' | ' + pr + ' | ' + url;
            var at = lines.findIndex(function (l) { return l.indexOf(url.split('&src=')[0]) > -1; }); if (at > -1) lines[at] = mine; else lines.unshift(mine);
            ok = set('offers', lines.slice(0, 3).join('\n'));
          } else { ok = set('book', url); if (document.getElementById('bookw')) set('bookw', p && p.type === 'service' ? 'Book now' : 'Buy now'); }
          if (msg) msg.innerHTML = ok ? '<span class="ok">✓ Done. The button now opens the checkout. Save or publish the site to keep it.</span>' : 'This builder has no main button field.'; else b.textContent = ok ? 'Done ✓' : 'No button field';
        } else if (a === 'slot') {
          var sv = document.getElementById('services'); if (!sv) return;
          var line = '🛒 | ' + p.name + ' | ' + p.label + ' | ' + (p.tagline || 'Tap to order') + ' | ' + url + ' | ' + (p.image || '');
          set('services', (sv.value.trim() ? sv.value.trim() + '\n' : '') + line); msg.innerHTML = '<span class="ok">✓ Added as a product slot. It opens the checkout.</span>';
        } else if (a === 'slide') copy(js + '\n<a href="' + url + '" data-3gs-checkout="' + p.slug + '">Buy now</a>', b);
        else if (a === 'embed') copy(js + '\n<div data-3gs-embed="' + p.slug + '"></div>', b);
        else copy(url, b);
      };
    }).catch(function () { pp.querySelector('.pn').innerHTML = '<button class="x">×</button><h2>Could not load</h2><p>Please try again.</p>'; });
  };
})();
