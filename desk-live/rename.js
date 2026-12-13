/* Command Center display rename: shows the store as "Urban Canvas" everywhere on screen.
   Order records keep their saved store label, so filters and reports keep matching. Text on screen only. */
(function(){
var RE=/Threaded Truths Apparel Co\.?|THREADED TRUTHS APPAREL CO\.?|Threaded Truths|THREADED TRUTHS/g;
function fix(s){ return s.replace(RE,function(m){ return /^THREADED/.test(m) ? 'URBAN CANVAS CO.' : 'Urban Canvas Co.'; }); }
function walk(n){
  if (n.nodeType === 3){ if (RE.test(n.nodeValue)){ RE.lastIndex = 0; var pe = n.parentNode; if (pe && pe.tagName === 'OPTION' && !pe.hasAttribute('value')) pe.setAttribute('value', pe.textContent); n.nodeValue = fix(n.nodeValue); } RE.lastIndex = 0; return; }
  if (n.nodeType !== 1) return;
  var t = n.tagName; if (t === 'SCRIPT' || t === 'STYLE' || t === 'TEXTAREA') return;
  ['placeholder','title','aria-label','alt'].forEach(function(a){ var v = n.getAttribute && n.getAttribute(a); if (v && /Threaded Truths|THREADED TRUTHS/.test(v)) n.setAttribute(a, fix(v)); });
  if (t === 'INPUT' && n.type !== 'hidden' && n.readOnly && /Threaded Truths/.test(n.value)) n.value = fix(n.value);
  for (var c = n.firstChild; c; c = c.nextSibling) walk(c);
}
function run(){ walk(document.body); if (/Threaded Truths/.test(document.title)) document.title = fix(document.title); }
var q = false;
function later(){ if (q) return; q = true; requestAnimationFrame(function(){ q = false; run(); }); }
function start(){ run(); new MutationObserver(later).observe(document.body, {childList: true, subtree: true, characterData: true}); }
if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
