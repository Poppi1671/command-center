/* Digital store engine (Store Builder · digital). Runs the shop, cart, checkout, free download,
   Look inside, reviews, contact, newsletter and chat on a digital store page. Payments: api/digital.php (Stripe). */
(function(){
var C = window.DSTORE || {}, $ = function(i){ return document.getElementById(i); };
var P = {}; (C.products || []).forEach(function(p){ P[p.id] = p; });
var B = C.bundle && P[C.bundle] ? P[C.bundle] : null;
var F = C.free && P[C.free] ? P[C.free] : null;
var LIST = (C.products || []).filter(function(p){ return p.price > 0 && (!B || p.id !== B.id); });
var IN_B = {}; (C.bundleIncludes && C.bundleIncludes.length ? C.bundleIncludes : LIST.map(function(p){ return p.id; })).forEach(function(i){ IN_B[i] = 1; });
var CK = 'dvCart_' + (C.slug || 'store');
var first = C.featured && P[C.featured] && (!B || C.featured !== B.id) ? C.featured : (LIST[0] || {}).id;
var S = {id: first, mode: LIST.length ? 'one' : 'bundle', look: null, page: 0, rating: 0};
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function money(c){ c = Number(c || 0); return '$' + (c % 100 ? (c / 100).toFixed(2) : String(c / 100)); }
function cover(id){ return '/api/digital.php?a=cover&p=' + encodeURIComponent(id); }
function api(path, body){ return fetch(path, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)}).then(function(r){ return r.json(); }); }
function toast(t){ var e = $('toast'); if (!e) return; e.textContent = t; e.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function(){ e.hidden = true; }, 2800); }
function descHtml(d){
  var out = '', ul = '';
  String(d || '').split(/\n/).forEach(function(l){ l = l.trim(); if (!l) return; if (/^[-•]\s+/.test(l)){ ul += '<li>' + esc(l.replace(/^[-•]\s+/, '')) + '</li>'; return; } if (ul){ out += '<ul>' + ul + '</ul>'; ul = ''; } out += '<p' + (/^(Educational|Not )/.test(l) ? ' class="fine"' : '') + '>' + esc(l) + '</p>'; });
  return out + (ul ? '<ul>' + ul + '</ul>' : '');
}
var singlesTotal = LIST.filter(function(p){ return IN_B[p.id]; }).reduce(function(a, p){ return a + p.price; }, 0);

// ---------- shop ----------
function cur(){ return S.mode === 'bundle' && B ? B : P[S.id]; }
function renderShop(){
  var g = $('dvGrid'); if (!g) return;
  g.innerHTML = LIST.map(function(p){ return '<button type="button" class="dv-tile" data-id="' + esc(p.id) + '" aria-pressed="' + (p.id === S.id && S.mode === 'one') + '"><img src="' + cover(p.id) + '" alt="" loading="lazy"><b>' + esc(p.title.replace(/:\s*Complete Program$/i, '')) + '</b><small>' + money(p.price) + '</small></button>'; }).join('');
  [].forEach.call(g.querySelectorAll('.dv-tile'), function(b){ b.onclick = function(){ S.id = b.dataset.id; S.mode = 'one'; renderShop(); var w = document.querySelector('#dvShop .s2win'); if (w && window.innerWidth < 960) w.scrollIntoView({behavior: 'smooth', block: 'start'}); }; });
  var p = cur(); if (!p) return;
  var win = $('dvWin');
  if (S.mode === 'bundle' && B) win.innerHTML = '<div class="dv-fan">' + LIST.filter(function(x){ return IN_B[x.id]; }).slice(0, 7).map(function(x){ return '<img src="' + cover(x.id) + '" alt="">'; }).join('') + '</div>';
  else win.innerHTML = '<img class="dv-cover" src="' + cover(p.id) + '" alt="' + esc(p.title) + ' cover">' + ((C.looks || {})[p.id] && C.looks[p.id].length ? '<button type="button" class="btn btn-gold dv-lookbtn" id="dvLookBtn">👀 Look inside</button>' : '');
  if ($('dvLookBtn')) $('dvLookBtn').onclick = function(){ openLook(p.id); };
  $('s2capT').textContent = p.title.replace(/:\s*Complete Program$/i, '');
  $('s2capS').textContent = (p.format || 'PDF') + ' · instant download' + (S.mode === 'bundle' ? ' · all ' + LIST.filter(function(x){ return IN_B[x.id]; }).length + ' programs' : '');
  var m = $('dvModes');
  if (B && LIST.length){
    m.hidden = false;
    var one = P[S.id] || LIST[0];
    m.innerHTML = '<button type="button" data-m="one" aria-pressed="' + (S.mode === 'one') + '">This program<small>' + money(one.price) + '</small></button>' +
      '<button type="button" data-m="bundle" aria-pressed="' + (S.mode === 'bundle') + '">' + esc(B.title.replace(/^The\s+/i, '').replace(/:.*$/, '')) + '<small class="save">' + money(B.price) + (singlesTotal > B.price ? ' · save ' + money(singlesTotal - B.price) : '') + '</small></button>';
    [].forEach.call(m.querySelectorAll('button'), function(b){ b.onclick = function(){ S.mode = b.dataset.m; renderShop(); }; });
  } else m.hidden = true;
  $('dvIncl').innerHTML = descHtml(p.desc);
  $('dvSum').innerHTML = [p.title.replace(/:\s*Complete Program$/i, ''), p.format || 'PDF', 'Instant download', 'Yours to keep'].map(function(x){ return '<span>' + esc(x) + '</span>'; }).join('');
  var was = S.mode === 'bundle' && singlesTotal > p.price ? '<s>' + money(singlesTotal) + '</s>' : '';
  $('dvPrice').innerHTML = '<span>' + esc(S.mode === 'bundle' ? 'All programs, one payment' : 'One program') + '</span><span>' + was + '<strong>' + money(p.price) + '</strong></span>';
}
if ($('addcart')) $('addcart').onclick = function(){ var p = cur(); if (p) add(p.id); };

// ---------- cart ----------
function cart(){ try { var c = JSON.parse(localStorage.getItem(CK) || '[]'); return Array.isArray(c) ? c.filter(function(i){ return P[i] && P[i].price > 0; }) : []; } catch(e){ return []; } }
function setCart(c){ try { localStorage.setItem(CK, JSON.stringify(c)); } catch(e){} drawCart(); }
function add(id){
  var c = cart();
  if (c.indexOf(id) > -1){ toast('Already in your cart.'); openCart(); return; }
  if (B && id === B.id){ var had = c.filter(function(x){ return IN_B[x]; }).length; c = c.filter(function(x){ return !IN_B[x]; }); c.push(id); if (had) toast('Swapped ' + had + ' program' + (had > 1 ? 's' : '') + ' for the full Vault.'); }
  else if (B && IN_B[id] && c.indexOf(B.id) > -1){ toast('Already included in ' + B.title.replace(/:.*$/, '') + '.'); openCart(); return; }
  else c.push(id);
  setCart(c); openCart();
}
function drawCart(){
  var c = cart(), n = c.length, sub = c.reduce(function(a, i){ return a + P[i].price; }, 0);
  if ($('cartCount')) $('cartCount').textContent = n; if ($('mbCount')) $('mbCount').textContent = n;
  if ($('cartBtn')) $('cartBtn').setAttribute('aria-label', 'Cart, ' + n + ' item' + (n === 1 ? '' : 's'));
  if ($('cartEmpty')) $('cartEmpty').hidden = n > 0; if ($('cartFoot')) $('cartFoot').hidden = !n;
  $('cartList').innerHTML = c.map(function(i, k){ var p = P[i]; return '<div class="dv-line"><img src="' + cover(i) + '" alt=""><div><b>' + esc(p.title) + '</b><small>' + esc(p.format || 'PDF') + ' · instant download</small><button type="button" class="dv-rm" data-k="' + k + '">Remove</button></div><b>' + money(p.price) + '</b></div>'; }).join('');
  [].forEach.call($('cartList').querySelectorAll('.dv-rm'), function(b){ b.onclick = function(){ var c2 = cart(); c2.splice(+b.dataset.k, 1); setCart(c2); }; });
  var notes = '';
  var inSum = c.filter(function(i){ return IN_B[i]; }).reduce(function(a, i){ return a + P[i].price; }, 0);
  if (B && c.indexOf(B.id) < 0 && inSum >= B.price) notes += '<li><b>Better deal:</b> your programs add up to ' + money(inSum) + '. Get all ' + Object.keys(IN_B).length + ' for ' + money(B.price) + ' instead.<br><button type="button" class="dv-swap" id="dvSwap">Switch to ' + esc(B.title.replace(/:.*$/, '')) + '</button></li>';
  if ($('cartNotes')) $('cartNotes').innerHTML = notes;
  if ($('dvSwap')) $('dvSwap').onclick = function(){ add(B.id); };
  if ($('cartSub')) $('cartSub').textContent = money(sub); if ($('cartTotal')) $('cartTotal').textContent = money(sub);
}
function openCart(){ var d = $('cartDrawer'); if (d){ d.hidden = false; document.documentElement.style.overflow = 'hidden'; } }
function closeCart(){ var d = $('cartDrawer'); if (d){ d.hidden = true; document.documentElement.style.overflow = ''; } }
['cartBtn', 'mbCart'].forEach(function(i){ if ($(i)) $(i).onclick = openCart; });
['cartClose', 'cartKeep'].forEach(function(i){ if ($(i)) $(i).onclick = closeCart; });
if ($('cartDrawer')) $('cartDrawer').addEventListener('click', function(e){ if (e.target === this) closeCart(); });
document.addEventListener('keydown', function(e){ if (e.key === 'Escape'){ closeCart(); closeLook(); } });
if ($('cartCheckout')) $('cartCheckout').onclick = function(){
  var c = cart(), m = $('cartMsg'), btn = this; if (!c.length) return;
  btn.disabled = true; m.hidden = false; m.textContent = 'Opening secure checkout…';
  api('/api/digital.php?a=cart', {items: c, back: C.path, store: C.name}).then(function(d){ if (d.url){ location.href = d.url; return; } throw new Error(d.error || 'Checkout did not open. Please try again.'); })
    .catch(function(e){ m.textContent = e.message || 'Checkout did not open. Please try again.'; btn.disabled = false; });
};
if (/[?&]ordered=1/.test(location.search)){ try { localStorage.removeItem(CK); } catch(e){} if ($('orderDone')) $('orderDone').hidden = false; }

// ---------- look inside ----------
function openLook(id){ var l = (C.looks || {})[id]; if (!l || !l.length) return; S.look = id; S.page = 0; drawLook(); $('dvModal').hidden = false; }
function closeLook(){ if ($('dvModal')) $('dvModal').hidden = true; }
function drawLook(){ var p = P[S.look], l = C.looks[S.look]; $('dvMt').textContent = p.title.replace(/:\s*Complete Program$/i, ''); $('dvMi').src = l[S.page]; $('dvMn').textContent = (S.page + 1) + ' of ' + l.length; $('dvMp').textContent = money(p.price); }
if ($('dvModal')){
  $('dvMx').onclick = closeLook; $('dvModal').addEventListener('click', function(e){ if (e.target === this) closeLook(); });
  $('dvMprev').onclick = function(){ var l = C.looks[S.look]; S.page = (S.page + l.length - 1) % l.length; drawLook(); };
  $('dvMnext').onclick = function(){ var l = C.looks[S.look]; S.page = (S.page + 1) % l.length; drawLook(); };
  $('dvMbuy').onclick = function(){ closeLook(); add(S.look); };
}

// ---------- bundle section ----------
if ($('dvBundleAdd') && B) $('dvBundleAdd').onclick = function(){ add(B.id); };
[].forEach.call(document.querySelectorAll('[data-go-bundle]'), function(a){ a.addEventListener('click', function(){ if (B){ S.mode = 'bundle'; renderShop(); } }); });

// ---------- free download ----------
if ($('dvFree') && F) $('dvFree').onsubmit = function(e){
  e.preventDefault(); var em = $('dvFreeEmail').value.trim(), msg = $('dvFreeMsg'), btn = this.querySelector('button');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)){ msg.textContent = 'Please enter a valid email.'; return; }
  btn.disabled = true; msg.textContent = 'Sending…';
  var fd = new URLSearchParams(); fd.append('p', F.id); fd.append('email', em); fd.append('first', ($('dvFreeName') || {}).value || ''); fd.append('website_hp', ''); fd.append('json', '1');
  fetch('/api/digital.php?a=free', {method: 'POST', body: fd}).then(function(r){ return r.json(); }).then(function(d){
    if (!d.ok) throw new Error(d.error || 'Please try again.');
    $('dvFree').outerHTML = '<div><a class="go2 dv-dl" href="' + esc(d.url) + '">⬇ Download your free copy</a><p class="dv-fmsg">We also emailed the link to ' + esc(em) + '.</p></div>';
  }).catch(function(err){ msg.textContent = err.message === 'Failed to fetch' ? 'Please try again.' : (err.message || 'Please try again.'); btn.disabled = false; });
};

// ---------- menu + help tabs ----------
if ($('mnavBtn') && $('mnav')) $('mnavBtn').onclick = function(){ var o = $('mnav').hidden; $('mnav').hidden = !o; this.setAttribute('aria-expanded', o); };
if ($('mnav')) $('mnav').addEventListener('click', function(e){ if (e.target.closest('a')){ $('mnav').hidden = true; if ($('mnavBtn')) $('mnavBtn').setAttribute('aria-expanded', 'false'); } });
var tabs = document.querySelectorAll('#help .s3tabs [role=tab]'), panels = document.querySelectorAll('#help .s3panels > section');
function showTab(k){ [].forEach.call(tabs, function(t, i){ t.setAttribute('aria-selected', i === k); }); [].forEach.call(panels, function(p, i){ p.classList.toggle('s-off', i !== k); }); }
[].forEach.call(tabs, function(t, i){ t.onclick = function(){ showTab(i); }; });
[].forEach.call(document.querySelectorAll('a[href="#contact"],a[href="#faq"],a[href="#reviews"]'), function(a){ a.addEventListener('click', function(){ var k = {'#reviews':0,'#faq':1,'#contact':2}[a.getAttribute('href')]; if (k != null) showTab(k); }); });
[].forEach.call(document.querySelectorAll('a[href^="#policy-"]'), function(a){ a.addEventListener('click', function(){ var d = document.querySelector(a.getAttribute('href')); if (d && d.tagName === 'DETAILS') d.open = true; }); });

// ---------- reviews ----------
function stars(n){ return '★★★★★'.slice(0, n) + '☆☆☆☆☆'.slice(0, 5 - n); }
function loadReviews(){
  fetch('/api/reviews.php?store=' + encodeURIComponent(C.name)).then(function(r){ return r.json(); }).then(function(d){
    var l = d.reviews || [], list = $('rvList'); if (!list) return;
    [].forEach.call(list.querySelectorAll('.dv-rv'), function(x){ x.remove(); });
    if ($('rvEmpty')) $('rvEmpty').hidden = l.length > 0;
    if ($('rvSum')){ $('rvSum').hidden = !l.length; if (l.length){ var avg = l.reduce(function(a, r){ return a + (+r.rating || 0); }, 0) / l.length; $('rvAvg').textContent = avg.toFixed(1); $('rvCount').textContent = l.length + ' review' + (l.length > 1 ? 's' : ''); } }
    l.forEach(function(r){ list.insertAdjacentHTML('beforeend', '<div class="rv dv-rv"><span class="st" style="color:#C9A24E;letter-spacing:2px">' + stars(+r.rating || 5) + '</span> <b>' + esc(r.name) + '</b>' + (r.word ? ' · ' + esc(r.word) : '') + '<p style="margin:.3rem 0 0">' + esc(r.text) + '</p></div>'); });
  }).catch(function(){});
}
loadReviews();
[].forEach.call(document.querySelectorAll('#rvStars button'), function(b){ b.onclick = function(){ S.rating = +b.dataset.r; [].forEach.call(document.querySelectorAll('#rvStars button'), function(x){ x.setAttribute('aria-pressed', +x.dataset.r <= S.rating); }); }; });
if ($('rvForm')) $('rvForm').addEventListener('submit', function(e){
  e.preventDefault(); var n = $('rvNote') || $('rvMsg') || this.querySelector('[role=status]'), send = $('rvSend');
  var body = {name: ($('rvName') || {}).value || '', rating: S.rating, word: ($('rvProd') || {}).value || '', product: ($('rvProd') || {}).value || '', text: ($('rvText') || {}).value || '', website: ($('rvSite') || {}).value || '', store: C.name};
  function say(t){ if (n){ n.hidden = false; n.textContent = t; } else toast(t); }
  if (!body.rating || !body.name.trim() || body.text.trim().length < 10){ say('Please pick a star rating, add your first name and write at least one sentence.'); return; }
  if (send) send.disabled = true; say('Sending…');
  api('/api/reviews.php', body).then(function(d){ say(d.ok ? (d.live ? 'Thank you! Your review is now live.' : 'Thank you! Your review will appear after a quick check.') : (d.error || 'Please try again.')); if (d.ok){ $('rvForm').reset(); S.rating = 0; loadReviews(); } }).catch(function(){ say('Please try again.'); }).then(function(){ if (send) send.disabled = false; });
}, true);

// ---------- newsletter + contact ----------
function sub(formId, emailId, siteId, noteId, src){ var f = $(formId); if (!f) return; f.addEventListener('submit', function(e){ e.preventDefault(); var n = $(noteId); api('/api/subscribe.php', {email: $(emailId).value, website: ($(siteId) || {}).value || '', source: C.name + ' · ' + src}).then(function(d){ if (n){ n.hidden = false; n.textContent = d.ok ? 'You are on the list. Thank you!' : (d.error || 'Please try again.'); } }).catch(function(){ if (n){ n.hidden = false; n.textContent = 'Please try again.'; } }); }, true); }
sub('newsForm', 'newsEmail', 'newsSite', 'newsNote', 'help'); sub('footNews', 'footEmail', 'footSite', 'footNote', 'footer');
if ($('contactForm')) $('contactForm').addEventListener('submit', function(e){
  e.preventDefault(); var f = this, m = $('contactMsg'), v = function(k){ var x = f.elements[k]; return x ? x.value : ''; };
  m.hidden = false; m.textContent = 'Sending…';
  api('/api/contact.php', {name: v('name'), email: v('email'), topic: (C.name + ' · ' + (v('topic') || 'Question')).slice(0, 60), message: v('message') + (v('order') ? '\nOrder: ' + v('order') : ''), website: v('website')})
    .then(function(d){ m.textContent = d.ok ? 'Thank you! We will reply by email.' : (d.error || 'Please try again.'); if (d.ok) f.reset(); }).catch(function(){ m.textContent = 'Please try again.'; });
}, true);

// ---------- chat ----------
var CH = null; try { CH = JSON.parse(localStorage.getItem('dvChat_' + C.slug) || 'null'); } catch(e){}
function chatDraw(d){ var log = $('chatLog'); if (!log) return; log.innerHTML = (d.msgs || []).map(function(m){ return '<div class="msg ' + (m.from === 'owner' ? 'them' : 'me') + '" style="margin:6px 0;' + (m.from === 'owner' ? '' : 'text-align:right') + '"><span style="display:inline-block;padding:8px 12px;border-radius:14px;background:' + (m.from === 'owner' ? '#F3ECDF' : '#C9A24E') + ';color:#1B1714;max-width:85%">' + esc(m.text) + '</span></div>'; }).join(''); log.scrollTop = 1e6; }
function chatMode(){ if ($('chatStart')) $('chatStart').hidden = !!CH; if ($('chatMore')) $('chatMore').hidden = !CH; }
function chatPoll(){ if (!CH || $('chatPanel').hidden) return; fetch('/api/chat.php?id=' + encodeURIComponent(CH.id) + '&token=' + encodeURIComponent(CH.token)).then(function(r){ return r.json(); }).then(function(d){ if (d.msgs) chatDraw(d); else if (d.error){ CH = null; try { localStorage.removeItem('dvChat_' + C.slug); } catch(e){} chatMode(); } }).catch(function(){}); }
if ($('chatBtn') && $('chatPanel')){
  $('chatBtn').onclick = function(){ var o = $('chatPanel').hidden; $('chatPanel').hidden = !o; this.setAttribute('aria-expanded', o); chatMode(); if (o) chatPoll(); };
  if ($('chatClose')) $('chatClose').onclick = function(){ $('chatPanel').hidden = true; $('chatBtn').setAttribute('aria-expanded', 'false'); };
  setInterval(chatPoll, 15000);
  if ($('chatStart')) $('chatStart').addEventListener('submit', function(e){ e.preventDefault(); var er = $('chErr');
    var body = {name: $('chName').value, email: $('chEmail').value, phone: ($('chPhone') || {}).value || '', message: $('chMsg').value, website: ($('chSite') || {}).value || '', optin: ($('chOpt') || {}).checked ? 1 : 0, page: location.pathname, cart: cart().map(function(i){ return P[i].title; }).join(', ')};
    api('/api/chat.php', body).then(function(d){ if (d.error){ er.hidden = false; er.textContent = d.error; return; } er.hidden = true; CH = {id: d.id, token: d.token}; try { localStorage.setItem('dvChat_' + C.slug, JSON.stringify(CH)); } catch(x){} chatMode(); chatDraw(d); }).catch(function(){ er.hidden = false; er.textContent = 'Please try again.'; });
  }, true);
  if ($('chatMore')) $('chatMore').addEventListener('submit', function(e){ e.preventDefault(); var t = $('chMsg2'), er = $('chErr2'); if (!t.value.trim()) return;
    api('/api/chat.php', {id: CH.id, token: CH.token, message: t.value}).then(function(d){ if (d.error){ er.hidden = false; er.textContent = d.error; return; } er.hidden = true; t.value = ''; chatDraw(d); }).catch(function(){ er.hidden = false; er.textContent = 'Please try again.'; });
  }, true);
}

renderShop(); drawCart();
})();
