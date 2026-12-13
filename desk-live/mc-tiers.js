/* Motion Card builder tabs (11/27/2026): 🛒 Store · 💼 Business Basic · 👑 Business Top Tier.
   Same idea as the regular sites: Basic = standard photo card, Top Tier = Signature cinematic card.
   The tab is saved with the card (field "tier"). Prices match the website: Store $597 + $49/mo, Basic $397 + $29/mo, Top Tier $797 + $49/mo. */
(function () {
  var T = {
    store: {icon: '🛒', name: 'Store Motion Card', price: '$597 setup + $49/mo', note: 'Products, prices and one-tap checkout. Import a Shopify store, or tap 💳 Insert 3GS Checkout to add your own products as slots.'},
    basic: {icon: '💼', name: 'Business Motion Card · Basic', price: '$397 setup + $29/mo', note: 'The standard card: real photos, services, call, text, book, save contact, Grace AI receptionist and scan tracking.'},
    top: {icon: '👑', name: 'Business Motion Card · Top Tier', price: '$797 setup + $49/mo', note: 'Signature cinematic look: premium moving photo sets, TV / lobby screen, desktop card, a 3GS Checkout pay button, plus everything in Basic.'}
  };
  function $(id) { return document.getElementById(id); }
  var sel = $('tier'); if (!sel) return;
  var css = document.createElement('style');
  css.textContent = '#mcTabs{display:flex;gap:10px;flex-wrap:wrap;margin:10px 0 6px}#mcTabs button{flex:1;min-width:210px;text-align:left;border:3px solid #e3dccb;background:#fff;border-radius:14px;padding:12px 14px;cursor:pointer;font:700 17px system-ui;color:#142A4F}'
    + '#mcTabs button small{display:block;font-weight:600;font-size:13.5px;color:#6b6457;margin-top:2px}#mcTabs button.on{border-color:#C9A227;background:#fffaea;box-shadow:0 6px 18px rgba(201,162,39,.25)}'
    + '#mcNote{background:#142A4F;color:#fff;border-radius:12px;padding:12px 16px;margin-bottom:10px;font-size:15.5px}#mcNote b{color:#e2c35a}';
  document.head.appendChild(css);
  var bar = document.createElement('div'); bar.id = 'mcTabs'; bar.setAttribute('role', 'tablist');
  bar.innerHTML = Object.keys(T).map(function (k) { return '<button type="button" role="tab" data-t="' + k + '">' + T[k].icon + ' ' + T[k].name + '<small>' + T[k].price + '</small></button>'; }).join('');
  var note = document.createElement('div'); note.id = 'mcNote';
  var h1 = document.querySelector('h1'); (h1 && h1.parentNode ? h1.parentNode : document.body).insertBefore(note, h1 ? h1.nextSibling : null); note.parentNode.insertBefore(bar, note);
  var store = $('stUrl') ? $('stUrl').closest('.card') : null;
  var ps = $('photoset'), allSets = ps ? [].map.call(ps.options, function (o) { return o.textContent; }) : [];
  function apply(t, user) {
    if (!T[t]) t = 'basic'; sel.value = t;
    [].forEach.call(bar.children, function (b) { b.classList.toggle('on', b.dataset.t === t); b.setAttribute('aria-selected', b.dataset.t === t); });
    note.innerHTML = '<b>' + T[t].icon + ' ' + T[t].name + ' · ' + T[t].price + '</b><br>' + T[t].note;
    if (store) store.style.display = t === 'store' ? '' : 'none';
    if (ps && allSets.length) {   // Top Tier gets the premium cinematic sets; Basic the standard sets; Store all
      var keep = allSets.filter(function (n) { var prem = /premium/i.test(n); return t === 'top' ? prem : t === 'basic' ? !prem : true; });
      if (!keep.length) keep = allSets; var cur = ps.value;
      ps.innerHTML = keep.map(function (n) { return '<option>' + n.replace(/</g, '&lt;') + '</option>'; }).join('');
      ps.value = keep.indexOf(cur) > -1 ? cur : keep[0];
      if (user && keep.indexOf(cur) < 0 && $('usephotos')) $('usephotos').click();   // switching tiers swaps to a matching photo set
    }
    if (user && t === 'store' && $('svct') && !$('svct').value.trim()) { $('svct').value = 'Shop'; $('svct').dispatchEvent(new Event('input', {bubbles: true})); }
  }
  bar.onclick = function (e) { var b = e.target.closest('button[data-t]'); if (b) apply(b.dataset.t, true); };
  // a saved card that is opened (or a store import) sets the tab
  sel.addEventListener('change', function () { apply(sel.value, false); });
  if ($('stGo')) $('stGo').addEventListener('click', function () { apply('store', true); });
  apply(sel.value || 'basic', false);
})();
