/* 3G's Apparel Group brand bar: a gold-on-purple strip under the header that slides left to right.
   Pauses on hover, and stays still for people who turn off motion in their system settings. */
(function(){
  var items = [
    ["3G'S APPAREL GROUP", 1], ['Excellence Is A Habit'], ['Built By Faith'], ['Urban Canvas Co.', 1],
    ['Kings Don’t Quit'], ['Say What You Want Custom Tees', 1], ['Walk Like Royalty'],
    ['Grahams Global Fundraising Group', 1], ['Progress Over Perfection'], ['Discipline Wins'],
    ['Helping People Help Themselves'], ['Excellence Proven Since 1/6/1971']
  ];
  function run(){
    if (document.getElementById('g3bar')) return;
    var header = document.querySelector('header'); if (!header) return;
    var one = items.map(function(x){ return '<span class="' + (x[1] ? 'g3b-strong' : '') + '">' + x[0] + '</span><img src="brand/3gs-mark.webp" alt="" aria-hidden="true">'; }).join('');
    var bar = document.createElement('div');
    bar.id = 'g3bar'; bar.setAttribute('role', 'marquee'); bar.setAttribute('aria-label', "3G's Apparel Group: Excellence Is A Habit, Built By Faith");
    bar.innerHTML = '<style>' +
      '#g3bar{position:relative;overflow:hidden;background:linear-gradient(90deg,#170822,#2A1140 30%,#3d1a5c 50%,#2A1140 70%,#170822);border-top:1px solid rgba(201,162,78,.55);border-bottom:1px solid rgba(201,162,78,.55);height:38px;display:flex;align-items:center}' +
      '#g3bar::before,#g3bar::after{content:"";position:absolute;top:0;bottom:0;width:60px;z-index:2;pointer-events:none}' +
      '#g3bar::before{left:0;background:linear-gradient(90deg,#170822,transparent)}#g3bar::after{right:0;background:linear-gradient(-90deg,#170822,transparent)}' +
      '.g3b-track{display:flex;align-items:center;white-space:nowrap;width:max-content;animation:g3slide 60s linear infinite}' +
      '#g3bar:hover .g3b-track{animation-play-state:paused}' +
      '.g3b-track span{font:600 13px/1 Georgia,"Times New Roman",serif;letter-spacing:.08em;text-transform:uppercase;color:#E9D8B0;padding:0 14px}' +
      '.g3b-track span.g3b-strong{color:#E0BE6A;font-weight:800}' +
      '.g3b-track img{width:24px;height:24px;object-fit:contain;filter:drop-shadow(0 1px 2px rgba(0,0,0,.5))}' +
      '@keyframes g3slide{from{transform:translateX(-50%)}to{transform:translateX(0)}}' +
      '@media (prefers-reduced-motion:reduce){.g3b-track{animation:none}}' +
      '</style><div class="g3b-track">' + one + one + '</div>';
    header.parentNode.insertBefore(bar, header.nextSibling);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
  setTimeout(run, 1500);
})();

/* Market ticker: turns the CRM's .crm-ticker strip into a right-to-left scrolling ticker.
   Re-applies whenever the CRM re-renders. Pauses on hover; still for reduced-motion users. */
(function(){
  var css = '.crm-ticker.tt-mv{display:block!important;flex-wrap:nowrap!important;overflow:hidden;position:relative;white-space:nowrap}' +
    '.crm-ticker.tt-mv::before,.crm-ticker.tt-mv::after{content:"";position:absolute;top:0;bottom:0;width:40px;z-index:2;pointer-events:none}' +
    '.crm-ticker.tt-mv::before{left:0;background:linear-gradient(90deg,#170822,transparent)}' +
    '.crm-ticker.tt-mv::after{right:0;background:linear-gradient(-90deg,#170822,transparent)}' +
    '.tt-tk{display:inline-flex;align-items:center;width:max-content;animation:ttTick 40s linear infinite;will-change:transform}' +
    '.tt-tk>*{margin-right:30px;flex:none;white-space:nowrap}' +
    '.crm-ticker.tt-mv:hover .tt-tk{animation-play-state:paused}' +
    '@keyframes ttTick{from{transform:translateX(0)}to{transform:translateX(-50%)}}' +
    '@media (prefers-reduced-motion:reduce){.tt-tk{animation:none}}';
  function addCss(){ if (document.getElementById('tt-tk-css')) return; var st = document.createElement('style'); st.id = 'tt-tk-css'; st.textContent = css; (document.head || document.documentElement).appendChild(st); }
  function wrap(el){
    if (el.querySelector('.tt-tk')) return;
    var kids = Array.prototype.slice.call(el.childNodes).filter(function(n){ return n.nodeType === 1 || (n.nodeType === 3 && n.textContent.trim()); });
    if (!kids.length) return;
    var track = document.createElement('div'); track.className = 'tt-tk';
    kids.forEach(function(n){ track.appendChild(n.nodeType === 3 ? (function(){ var s = document.createElement('span'); s.textContent = n.textContent; return s; })() : n); });
    el.textContent = ''; el.appendChild(track); el.classList.add('tt-mv');
    var orig = Array.prototype.slice.call(track.children), n = 0;
    function clone(c){ var k = c.cloneNode(true); k.setAttribute('aria-hidden', 'true'); return k; }
    while (track.scrollWidth < el.clientWidth && n++ < 8) orig.forEach(function(c){ track.appendChild(clone(c)); });
    Array.prototype.slice.call(track.children).forEach(function(c){ track.appendChild(clone(c)); });
    requestAnimationFrame(function(){ var half = track.scrollWidth / 2; if (half > 0) track.style.animationDuration = Math.max(20, Math.round(half / 55)) + 's'; });
  }
  function scan(){ addCss(); var els = document.querySelectorAll('.crm-ticker'); for (var i = 0; i < els.length; i++) wrap(els[i]); }
  function start(){ scan(); if (window.MutationObserver) new MutationObserver(function(){ scan(); }).observe(document.body, {childList: true, subtree: true}); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
