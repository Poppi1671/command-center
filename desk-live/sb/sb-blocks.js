/* 3G's Section Block Library (12/1/2026). Shared by blocks.html, the template gallery and the case-study template.
   Every block is original 3G's markup on the Liquid tokens (Command Center colors).
   Rule: green only for buy/submit buttons, gold for every other button. Testimonials use REAL reviews only. */
(function (W) {
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]; }); }
  function L(s) { return String(s || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean); }
  function P(s, n) { var p = String(s).split('|').map(function (x) { return x.trim(); }); while (p.length < n) p.push(''); return p; }
  function em(s) { return E(s).replace(/\*([^*]+)\*/g, '<em>$1</em>'); }
  function tel(s) { var d = String(s || '').replace(/[^0-9]/g, ''); if (d.length === 11 && d[0] === '1') d = d.slice(1); return d.length === 10 ? 'tel:+1' + d : ''; }
  var BKJS = '<script src="https://urbancanvasapparelco.com/booking/widget.js" defer></script>';
  function bk(f) { var t = tel(f.phone); return '<div class="sb-booking" data-3gs-booking="' + E(f.siteId) + '"' + (f.phone ? ' data-phone="' + E(f.phone) + '"' : '') + '><p class="sb-bk-fb">Prefer to call? ' + (t ? '<a href="' + t + '">' + E(f.phone) + '</a>' : E(f.phone)) + '</p></div>' + BKJS; }
  function btn(text, href, kind) { if (!text) return ''; return '<a class="sb-btn' + (kind ? ' sb-btn--' + kind : '') + '" href="' + E(href || '#') + '">' + E(text) + '</a>'; }

  var CSS = [
    '.sb{--sb-bg:var(--lq-bg,#FBF6EE);--sb-card:var(--lq-card,#fff);--sb-ink:var(--lq-ink,#1B1714);--sb-mute:var(--lq-mute,#6B6158);--sb-line:var(--lq-line,#E7DDCF);--sb-gold:var(--lq-gold,#C9A24E);--sb-mark:#7E6020;--sb-buy:var(--lq-buy,#15803D);--sb-wgold:var(--lq-w-gold,#FBF1DC);',
    '--sb-liquid:var(--lq-liquid,linear-gradient(120deg,#FBF6EE,#F5EBDA 45%,#E9D3A6));--sb-scrim:var(--lq-scrim,rgba(251,246,238,.86));--sb-serif:var(--lq-serif,"Noto Serif",Georgia,serif);--sb-sans:var(--lq-sans,"Manrope",system-ui,sans-serif);',
    'background:var(--sb-bg);color:var(--sb-ink);font:17px/1.6 var(--sb-sans);padding-block:clamp(46px,7vw,80px)}',
    '.sb *{box-sizing:border-box}.sb .sb-in{max-width:1200px;margin:0 auto;padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px))}',
    '.sb h1,.sb h2,.sb h3{font-family:var(--sb-serif);font-weight:400;letter-spacing:-.04em;line-height:1.1;margin:0 0 12px;text-wrap:balance}',
    '.sb h1{font-size:clamp(38px,7vw,77px)}.sb h2{font-size:clamp(28px,4.4vw,44px)}.sb h3{font-size:22px;letter-spacing:-.02em}',
    '.sb h1 em,.sb h2 em{color:var(--sb-mark);font-style:italic}.sb p{margin:0 0 12px;max-width:66ch}.sb .sb-mute{color:var(--sb-mute)}',
    '.sb .sb-eb{font:700 11px/1.4 var(--sb-sans);letter-spacing:.06em;text-transform:uppercase;color:var(--sb-mark);margin-bottom:10px}',
    '.sb .sb-btn{display:inline-flex;align-items:center;justify-content:center;min-height:46px;padding:12px 24px;border-radius:75px;border:1px solid var(--sb-gold);background:var(--sb-gold);color:#1B1714;font:700 15px var(--sb-sans);text-decoration:none}',
    '.sb .sb-btn--line{background:transparent;color:var(--sb-ink)}.sb .sb-btn--buy{background:var(--sb-buy);border-color:var(--sb-buy);color:#fff}',
    '.sb .sb-btn:focus-visible,.sb summary:focus-visible{outline:3px solid var(--sb-gold);outline-offset:3px}',
    '.sb .sb-acts{display:flex;flex-wrap:wrap;gap:12px;margin-top:18px}',
    '.sb .sb-card{background:var(--sb-card);border:1px solid var(--sb-line);border-radius:7px;padding:28px;min-width:0}',
    '.sb .sb-grid{display:grid;gap:18px;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr))}',
    '.sb .sb-head{margin-bottom:28px}',
    /* hero */
    '.sb-hero-liquid{background:var(--sb-liquid);background-size:160% 160%;animation:sbflow 18s cubic-bezier(.19,1,.22,1) infinite alternate}',
    '.sb-hero-liquid .sb-scrim{background:var(--sb-scrim);border:1px solid var(--sb-line);border-radius:7px;padding:clamp(22px,4vw,44px);max-width:760px}',
    '.sb-split{display:grid;gap:clamp(24px,4vw,56px);grid-template-columns:repeat(auto-fit,minmax(min(100%,380px),1fr));align-items:center}',
    '.sb-split img{width:100%;height:auto;aspect-ratio:4/3;object-fit:cover;border-radius:7px;border:1px solid var(--sb-line);display:block}',
    '.sb-ph{aspect-ratio:4/3;border-radius:7px;border:1px dashed var(--sb-gold);background:var(--sb-wgold);display:grid;place-items:center;color:var(--sb-mark);font:700 14px var(--sb-sans);text-align:center;padding:16px}',
    /* features */
    '.sb-num{font:400 34px var(--sb-serif);color:var(--sb-mark);display:block;margin-bottom:6px}',
    '.sb-list{display:grid;gap:14px 40px;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));list-style:none;margin:0;padding:0}',
    '.sb-list li{border-top:1px solid var(--sb-line);padding-top:14px}.sb-list b{display:block;font-size:18px}',
    /* pricing */
    '.sb-price{display:flex;flex-direction:column;gap:8px}.sb-price .sb-amt{font:400 44px/1 var(--sb-serif)}.sb-price .sb-per{color:var(--sb-mute);font-size:15px}',
    '.sb-price ul{list-style:none;margin:8px 0 16px;padding:0;display:grid;gap:6px}.sb-price li::before{content:"\\2713";color:var(--sb-buy);font-weight:800;margin-right:8px}',
    '.sb-price .sb-btn{margin-top:auto}.sb-feat{border:2px solid var(--sb-gold)!important}',
    '.sb-tag{display:inline-block;align-self:flex-start;padding:3px 12px;border-radius:75px;background:var(--sb-wgold);color:var(--sb-mark);border:1px solid var(--sb-line);font:700 12px var(--sb-sans)}',
    /* testimonials */
    '.sb-q{font:400 20px/1.5 var(--sb-serif);margin:0 0 14px}.sb-who{font-weight:700;font-size:15px}.sb-who span{display:block;font-weight:500;color:var(--sb-mute)}',
    '.sb-bigq{font:400 clamp(26px,4vw,40px)/1.3 var(--sb-serif);letter-spacing:-.02em;max-width:900px;margin:0 0 18px}',
    '.sb-note{font-size:14px;color:var(--sb-mute);margin-top:14px}',
    /* faq */
    '.sb details{border-bottom:1px solid var(--sb-line);padding:16px 0}.sb summary{cursor:pointer;font-weight:700;font-size:18px;list-style:none;display:flex;justify-content:space-between;gap:12px}',
    '.sb summary::-webkit-details-marker{display:none}.sb summary::after{content:"+";color:var(--sb-mark);font-weight:800}.sb details[open] summary::after{content:"\\2212"}',
    '.sb details p{margin:10px 0 0;color:var(--sb-mute)}',
    '.sb-qa{display:grid;gap:22px 48px;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr))}.sb-qa b{display:block;font-size:18px;margin-bottom:6px}',
    /* cta */
    '.sb-cta-band{background:var(--sb-liquid);background-size:160% 160%}.sb-cta-band .sb-scrim{background:var(--sb-scrim);border:1px solid var(--sb-line);border-radius:7px;padding:clamp(22px,4vw,44px);text-align:center}',
    '.sb-cta-band .sb-scrim p{margin-inline:auto}.sb-cta-band .sb-acts{justify-content:center}',
    '.sb-bar{display:flex;flex-wrap:wrap;gap:16px;align-items:center;justify-content:space-between;border:1px solid var(--sb-line);border-radius:7px;background:var(--sb-card);padding:22px 28px}',
    '.sb-bar h3{margin:0}.sb-bar .sb-ph-num{font-weight:800;color:var(--sb-mark);user-select:all}',
    /* footer */
    '.sb-foot{border-top:1px solid var(--sb-line);font-size:15px}.sb-foot a{color:var(--sb-ink);text-decoration:none}.sb-foot a:hover{color:var(--sb-mark)}',
    '.sb-fgrid{display:grid;gap:24px;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr))}.sb-fgrid ul{list-style:none;margin:0;padding:0;display:grid;gap:6px}',
    '.sb-fbrand{font:400 24px var(--sb-serif);letter-spacing:-.02em}.sb-legal{border-top:1px solid var(--sb-line);margin-top:28px;padding-top:16px;color:var(--sb-mute);font-size:13px;display:flex;flex-wrap:wrap;gap:8px 18px;justify-content:space-between}',
    '.sb-fmini{display:flex;flex-wrap:wrap;gap:10px 22px;align-items:center;justify-content:space-between}',
    /* case study */
    '.sb-cs-meta{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}.sb-cs-meta span{border:1px solid var(--sb-line);border-radius:75px;padding:4px 12px;font:700 12px var(--sb-sans);background:var(--sb-card)}',
    '.sb-steps{counter-reset:st;display:grid;gap:18px;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));list-style:none;margin:0;padding:0}',
    '.sb-steps li{border-top:2px solid var(--sb-gold);padding-top:14px}.sb-steps li::before{counter-increment:st;content:"Step " counter(st);display:block;font:700 11px var(--sb-sans);letter-spacing:.06em;text-transform:uppercase;color:var(--sb-mark);margin-bottom:6px}',
    '.sb-stat b{display:block;font:400 clamp(34px,5vw,52px)/1 var(--sb-serif);color:var(--sb-ink)}.sb-stat span{color:var(--sb-mute);font-size:14px}',
    '.sb-gal{display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr))}.sb-gal img{width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:7px;border:1px solid var(--sb-line);display:block}',
    /* booking (widget from /booking/widget.js fills .sb-booking) */
    '.sb-bk-split{display:grid;gap:clamp(24px,4vw,56px);grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));align-items:start}',
    '.sb-chips{display:flex;flex-wrap:wrap;gap:10px;list-style:none;margin:0;padding:0}.sb-chips li{border:1px solid currentColor;border-radius:999px;padding:8px 16px;font-weight:600;font-size:15px;opacity:.9}.sbm .sb .sb-chips li{border-radius:0}',
    '.sb-booking{min-width:0}.sb-bk-fb{font-weight:700;font-size:18px}.sb-bk-fb a{color:var(--sb-ink)}',
    '.sb .sb-btn--pill{background:#0A0A0A;border-color:#0A0A0A;color:#fff}.sb .sb-btn--pill-line{background:#fff;border-color:#fff;color:#0A0A0A}',
    '.sb-ed-hero{position:relative;overflow:hidden;min-height:min(92vh,980px);display:flex;align-items:flex-end;padding-block:96px 64px;background:#0A0A0A;color:#fff}',
    '.sb-ed-hero .sb-ed-img{position:absolute;inset:-2%;width:104%;height:104%;object-fit:cover;filter:grayscale(1) contrast(1.05);animation:sbdrift 24s cubic-bezier(.19,1,.22,1) infinite alternate}',
    '.sb-ed-hero .sb-ph{display:grid;place-items:center;color:#fff;background:#222}',
    '.sb-ed-shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.15) 0%,rgba(0,0,0,.35) 45%,rgba(0,0,0,.82) 100%)}',
    '.sb-ed-in{position:relative;width:100%}.sb-ed-hero h1,.sb-ed-hero .sb-eb{color:#fff}.sb-ed-hero h1 em{color:#fff}',
    '.sb-ed-lead{color:rgba(255,255,255,.86);font-size:19px;max-width:52ch}',
    '.sb-credit{position:absolute;right:16px;bottom:10px;margin:0;font-size:11px;color:rgba(255,255,255,.75);max-width:60%;text-align:right}',
    '.sb-band{padding:0}.sb-band-fig{margin:0}.sb-band-fig img{width:100%;height:clamp(320px,62vw,820px);object-fit:cover;display:block;filter:grayscale(1)}',
    '.sb-band-fig .sb-ph{height:clamp(320px,50vw,640px);border-radius:0}',
    '.sb-band-fig figcaption{display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;padding-block:16px}.sb-credit-in{font-size:11px;color:var(--sb-mute)}',
    '.sb-about-text{font-family:var(--sb-serif);font-weight:300;font-size:clamp(26px,4vw,48px);line-height:1.25;letter-spacing:-.02em;max-width:24ch;margin:8px 0 16px}',
    '.sb-stamp{position:fixed;right:max(12px,env(safe-area-inset-right,0px));top:calc(12px + env(safe-area-inset-top,0px));z-index:2147483000;background:#0A0A0A;color:#fff;border:1px solid #fff;border-radius:75px;padding:8px 14px;font:600 12px/1.2 system-ui,-apple-system,Segoe UI,sans-serif;letter-spacing:.02em}',
    '@keyframes sbdrift{0%{transform:scale(1) translate3d(0,0,0)}100%{transform:scale(1.06) translate3d(-1.5%,-1%,0)}}',
    '@media (prefers-reduced-motion:reduce){.sb-ed-hero .sb-ed-img{animation:none}}',
    '@keyframes sbflow{0%{background-position:0% 0%}100%{background-position:100% 100%}}',
    '@media (prefers-reduced-motion:reduce){.sb-hero-liquid{animation:none}}'
  ].join('\n');

  var BLOCKS = [
    {type: 'hero', name: 'Hero', variants: [
      {id: 'hero-liquid', name: 'Liquid hero', fields: {eyebrow: 'Your town · Open this week', title: 'Built to make your *phone ring.*', text: 'Say what you do, who it is for and why people pick you, in one or two plain sentences.', b1: 'Request a visit', b2: 'See services'},
        html: function (f) { return '<section class="sb sb-hero-liquid"><div class="sb-in"><div class="sb-scrim"><div class="sb-eb">' + E(f.eyebrow) + '</div><h1>' + em(f.title) + '</h1><p class="sb-mute">' + E(f.text) + '</p><div class="sb-acts">' + btn(f.b1, '#request') + btn(f.b2, '#services', 'line') + '</div></div></div></section>'; }},
      {id: 'hero-split', name: 'Split hero with photo', fields: {eyebrow: 'Family owned', title: 'Good work, *done on time.*', text: 'One sentence about the result your customer gets.', b1: 'Get a quote', b2: '', photo: '', alt: 'Describe the real photo'},
        html: function (f) { var ph = f.photo ? '<img src="' + E(f.photo) + '" alt="' + E(f.alt) + '" loading="lazy" width="1200" height="900">' : '<div class="sb-ph">Add a real photo of the business</div>';
          return '<section class="sb"><div class="sb-in sb-split"><div><div class="sb-eb">' + E(f.eyebrow) + '</div><h1>' + em(f.title) + '</h1><p class="sb-mute">' + E(f.text) + '</p><div class="sb-acts">' + btn(f.b1, '#request') + btn(f.b2, '#services', 'line') + '</div></div>' + ph + '</div></section>'; }},
      {id: 'hero-editorial', name: 'Full-screen photo hero (editorial)', fields: {eyebrow: 'Studio · Your town', title: 'Your business, *said simply.*', text: 'One short line about what you do.', b1: 'Book a consultation', b2: 'See the work', photo: '', alt: 'Describe the real photo', credit: ''},
        html: function (f) { var img = f.photo ? '<img class="sb-ed-img" src="' + E(f.photo) + '" alt="' + E(f.alt) + '" width="2000" height="1333" fetchpriority="high">' : '<div class="sb-ed-img sb-ph">Add a real photo (Photo Finder)</div>';
          return '<section class="sb sb-ed-hero">' + img + '<div class="sb-ed-shade" aria-hidden="true"></div><div class="sb-in sb-ed-in"><div class="sb-eb">' + E(f.eyebrow) + '</div><h1>' + em(f.title) + '</h1>' + (f.text ? '<p class="sb-ed-lead">' + E(f.text) + '</p>' : '') + '<div class="sb-acts">' + btn(f.b1, '#request', 'pill') + btn(f.b2, '#work', 'pill-line') + '</div></div>' + (f.credit ? '<p class="sb-credit">' + E(f.credit) + '</p>' : '') + '</section>'; }}
    ]},
    {type: 'features', name: 'Features', variants: [
      {id: 'features-cards', name: 'Three cards', fields: {eyebrow: 'What you get', title: 'Everything in *one place.*', items: 'Fast answers | Real people pick up the phone and call back the same day.\nClear prices | You see the price before any work starts.\nDone right | We stand behind the work and come back if it is not right.'},
        html: function (f) { return '<section class="sb"><div class="sb-in"><div class="sb-head"><div class="sb-eb">' + E(f.eyebrow) + '</div><h2>' + em(f.title) + '</h2></div><div class="sb-grid">' + L(f.items).map(function (x, i) { var p = P(x, 2); return '<article class="sb-card"><span class="sb-num">' + (i < 9 ? '0' : '') + (i + 1) + '</span><h3>' + E(p[0]) + '</h3><p class="sb-mute">' + E(p[1]) + '</p></article>'; }).join('') + '</div></div></section>'; }},
      {id: 'features-list', name: 'Two-column list', fields: {eyebrow: 'Services', title: 'What we *do.*', items: 'Service one | One line on what it is.\nService two | One line on what it is.\nService three | One line on what it is.\nService four | One line on what it is.'},
        html: function (f) { return '<section class="sb"><div class="sb-in"><div class="sb-head"><div class="sb-eb">' + E(f.eyebrow) + '</div><h2>' + em(f.title) + '</h2></div><ul class="sb-list">' + L(f.items).map(function (x) { var p = P(x, 2); return '<li><b>' + E(p[0]) + '</b><span class="sb-mute">' + E(p[1]) + '</span></li>'; }).join('') + '</ul></div></section>'; }}
    ]},
    {type: 'pricing', name: 'Pricing', variants: [
      {id: 'pricing-tiers', name: 'Three tiers, one featured', fields: {eyebrow: 'Pricing', title: 'Simple prices. *No surprises.*', tiers: 'Starter | $[FILL] | one time | Item one; Item two; Item three | Choose Starter\nMost popular | $[FILL] | one time | Everything in Starter; Item four; Item five | Choose this one\nPremium | $[FILL] | one time | Everything in Most popular; Item six; Item seven | Choose Premium', featured: '2', badge: 'Recommended', buy: 'yes'},
        html: function (f) { var fe = parseInt(f.featured, 10) || 0, buy = /^y/i.test(f.buy || '');
          return '<section class="sb"><div class="sb-in"><div class="sb-head"><div class="sb-eb">' + E(f.eyebrow) + '</div><h2>' + em(f.title) + '</h2></div><div class="sb-grid">' + L(f.tiers).map(function (x, i) { var p = P(x, 5);
            return '<article class="sb-card sb-price' + (i + 1 === fe ? ' sb-feat' : '') + '">' + (i + 1 === fe ? (f.badge ? '<span class="sb-tag">' + E(f.badge) + '</span>' : '') : '') + '<h3>' + E(p[0]) + '</h3><span class="sb-amt">' + E(p[1]) + '</span><span class="sb-per">' + E(p[2]) + '</span><ul>' + p[3].split(';').map(function (y) { y = y.trim(); return y ? '<li>' + E(y) + '</li>' : ''; }).join('') + '</ul>' + btn(p[4], '#request', buy ? 'buy' : '') + '</article>'; }).join('') + '</div></div></section>'; }},
      {id: 'pricing-single', name: 'Single offer', fields: {eyebrow: 'One simple offer', title: 'Website, *done for you.*', price: '$[FILL]', per: 'one time', items: 'Item one\nItem two\nItem three\nItem four', button: 'Buy now', buy: 'yes', note: 'Write the real guarantee here, or remove this line.'},
        html: function (f) { var buy = /^y/i.test(f.buy || '');
          return '<section class="sb"><div class="sb-in" style="max-width:640px"><article class="sb-card sb-price sb-feat"><div class="sb-eb">' + E(f.eyebrow) + '</div><h2>' + em(f.title) + '</h2><span class="sb-amt">' + E(f.price) + '</span><span class="sb-per">' + E(f.per) + '</span><ul>' + L(f.items).map(function (y) { return '<li>' + E(y) + '</li>'; }).join('') + '</ul>' + btn(f.button, '#buy', buy ? 'buy' : '') + (f.note ? '<p class="sb-note">' + E(f.note) + '</p>' : '') + '</article></div></section>'; }}
    ]},
    {type: 'testimonials', name: 'Testimonials', variants: [
      {id: 'testimonials-cards', name: 'Three review cards', fields: {eyebrow: 'Reviews', title: 'What customers *say.*', items: '[Paste a real review, word for word] | [First name, last initial] | [Town or source, e.g. Google review]\n[Paste a real review] | [Name] | [Source]\n[Paste a real review] | [Name] | [Source]'},
        html: function (f) { return '<section class="sb"><div class="sb-in"><div class="sb-head"><div class="sb-eb">' + E(f.eyebrow) + '</div><h2>' + em(f.title) + '</h2></div><div class="sb-grid">' + L(f.items).map(function (x) { var p = P(x, 3); return '<figure class="sb-card" style="margin:0"><blockquote class="sb-q" style="margin:0 0 14px">' + E(p[0]) + '</blockquote><figcaption class="sb-who">' + E(p[1]) + '<span>' + E(p[2]) + '</span></figcaption></figure>'; }).join('') + '</div><p class="sb-note">Real reviews only, used with permission. Never write or edit a review.</p></div></section>'; }},
      {id: 'testimonials-big', name: 'One big quote', fields: {quote: '[Paste one real review, word for word]', who: '[First name, last initial]', source: '[Source, e.g. Google review]'},
        html: function (f) { return '<section class="sb"><div class="sb-in"><figure style="margin:0"><blockquote class="sb-bigq">“' + E(f.quote) + '”</blockquote><figcaption class="sb-who">' + E(f.who) + '<span>' + E(f.source) + '</span></figcaption></figure><p class="sb-note">Real reviews only, used with permission.</p></div></section>'; }}
    ]},
    {type: 'faq', name: 'FAQ', variants: [
      {id: 'faq-accordion', name: 'Accordion', fields: {eyebrow: 'Straight answers', title: 'Questions people *ask.*', items: 'How fast can you start? | Usually within the week. Call and we will give you a real date.\nHow much does it cost? | We give you a clear price before any work starts.\nDo you guarantee the work? | Write your real guarantee here.'},
        html: function (f) { return '<section class="sb"><div class="sb-in" style="max-width:860px"><div class="sb-head"><div class="sb-eb">' + E(f.eyebrow) + '</div><h2>' + em(f.title) + '</h2></div>' + L(f.items).map(function (x) { var p = P(x, 2); return '<details><summary>' + E(p[0]) + '</summary><p>' + E(p[1]) + '</p></details>'; }).join('') + '</div></section>'; }},
      {id: 'faq-columns', name: 'Two columns', fields: {eyebrow: 'Good to know', title: 'Before you *call.*', items: 'Question one? | Short, honest answer.\nQuestion two? | Short, honest answer.\nQuestion three? | Short, honest answer.\nQuestion four? | Short, honest answer.'},
        html: function (f) { return '<section class="sb"><div class="sb-in"><div class="sb-head"><div class="sb-eb">' + E(f.eyebrow) + '</div><h2>' + em(f.title) + '</h2></div><div class="sb-qa">' + L(f.items).map(function (x) { var p = P(x, 2); return '<div><b>' + E(p[0]) + '</b><span class="sb-mute">' + E(p[1]) + '</span></div>'; }).join('') + '</div></div></section>'; }}
    ]},
    {type: 'cta', name: 'Call to action', variants: [
      {id: 'cta-liquid', name: 'Liquid band', fields: {title: 'Ready when *you are.*', text: 'Tell us what you need. We call back the same business day.', b1: 'Request a visit', b2: 'Call us', phone: '[FILL client phone]'},
        html: function (f) { return '<section class="sb sb-cta-band"><div class="sb-in"><div class="sb-scrim"><h2>' + em(f.title) + '</h2><p class="sb-mute">' + E(f.text) + '</p><div class="sb-acts">' + btn(f.b1, '#request') + btn(f.b2, tel(f.phone) || tel(f.b2) || '#request', 'line') + '</div></div></div></section>'; }},
      {id: 'cta-bar', name: 'Slim bar with phone', fields: {title: 'Questions? Talk to a real person.', phone: '[FILL client phone]', button: 'Request a call'},
        html: function (f) { return '<section class="sb"><div class="sb-in"><div class="sb-bar"><h3>' + E(f.title) + ' ' + (tel(f.phone) ? '<a class="sb-ph-num" href="' + tel(f.phone) + '">' + E(f.phone) + '</a>' : '<span class="sb-ph-num">' + E(f.phone) + '</span>') + '</h3>' + btn(f.button, '#request') + '</div></div></section>'; }}
    ]},
    {type: 'footer', name: 'Footer', variants: [
      {id: 'footer-columns', name: 'Columns', fields: {brand: 'Your Business', line: 'One line on who you serve and where.', cols: 'Explore | Services; Pricing; Reviews; FAQ\nVisit | [FILL address]; Mon to Fri, 9 to 5\nTalk to us | [FILL client phone]; Request a visit', legal: '\u00A9 2026 Your Business. All rights reserved.'},
        html: function (f) { return '<footer class="sb sb-foot"><div class="sb-in"><div class="sb-fgrid"><div><div class="sb-fbrand">' + E(f.brand) + '</div><p class="sb-mute">' + E(f.line) + '</p></div>' + L(f.cols).map(function (x) { var p = P(x, 2); return '<div><div class="sb-eb">' + E(p[0]) + '</div><ul>' + p[1].split(';').map(function (y) { y = y.trim(); return y ? '<li>' + E(y) + '</li>' : ''; }).join('') + '</ul></div>'; }).join('') + '</div><div class="sb-legal"><span>' + E(f.legal) + '</span><span>Site by 3G\u2019s Web Solutions</span></div></div></footer>'; }},
      {id: 'footer-mini', name: 'Slim', fields: {brand: 'Your Business', phone: '[FILL client phone]', legal: '\u00A9 2026 Your Business'},
        html: function (f) { return '<footer class="sb sb-foot" style="padding-block:28px"><div class="sb-in sb-fmini"><span class="sb-fbrand">' + E(f.brand) + '</span>' + (tel(f.phone) ? '<a href="' + tel(f.phone) + '"><b>' + E(f.phone) + '</b></a>' : '<span><b>' + E(f.phone) + '</b></span>') + '<span class="sb-mute">' + E(f.legal) + '</span></div></footer>'; }}
    ]},
    {type: 'casestudy', name: 'Case study', variants: [
      {id: 'cs-intro', name: 'Case study intro', fields: {eyebrow: 'Case study', title: '[Client name]: *[the result in a few words]*', text: 'One or two sentences on who the client is and what they needed.', meta: 'Industry: [FILL] | Service: [FILL] | Year: 2026'},
        html: function (f) { return '<section class="sb sb-hero-liquid"><div class="sb-in"><div class="sb-scrim"><div class="sb-eb">' + E(f.eyebrow) + '</div><h1>' + em(f.title) + '</h1><p class="sb-mute">' + E(f.text) + '</p><div class="sb-cs-meta">' + String(f.meta).split('|').map(function (x) { x = x.trim(); return x ? '<span>' + E(x) + '</span>' : ''; }).join('') + '</div></div></div></section>'; }},
      {id: 'cs-problem', name: 'The problem', fields: {eyebrow: 'The problem', title: 'What was *in the way.*', text: 'Describe the real problem in the client\u2019s words: what was not working and what it cost them.'},
        html: function (f) { return '<section class="sb"><div class="sb-in" style="max-width:860px"><div class="sb-eb">' + E(f.eyebrow) + '</div><h2>' + em(f.title) + '</h2><p class="sb-mute" style="font-size:19px">' + E(f.text) + '</p></div></section>'; }},
      {id: 'cs-process', name: 'The process', fields: {eyebrow: 'The process', title: 'How we *did it.*', items: 'Listen | What we learned on the first call.\nBuild | What we made, in plain words.\nLaunch | How it went live and what we tested.'},
        html: function (f) { return '<section class="sb"><div class="sb-in"><div class="sb-head"><div class="sb-eb">' + E(f.eyebrow) + '</div><h2>' + em(f.title) + '</h2></div><ol class="sb-steps">' + L(f.items).map(function (x) { var p = P(x, 2); return '<li><b>' + E(p[0]) + '</b><p class="sb-mute">' + E(p[1]) + '</p></li>'; }).join('') + '</ol></div></section>'; }},
      {id: 'cs-result', name: 'The result', fields: {eyebrow: 'The result', title: 'What *changed.*', stats: '[Real number] | [what it measures]\n[Real number] | [what it measures]\n[Real number] | [what it measures]', note: 'Only real, checked numbers from the client. Say where each one came from.'},
        html: function (f) { return '<section class="sb"><div class="sb-in"><div class="sb-head"><div class="sb-eb">' + E(f.eyebrow) + '</div><h2>' + em(f.title) + '</h2></div><div class="sb-grid">' + L(f.stats).map(function (x) { var p = P(x, 2); return '<div class="sb-card sb-stat"><b>' + E(p[0]) + '</b><span>' + E(p[1]) + '</span></div>'; }).join('') + '</div><p class="sb-note">' + E(f.note) + '</p></div></section>'; }},
      {id: 'cs-gallery', name: 'Gallery', fields: {eyebrow: 'The work', title: 'Screens and *photos.*', photos: ''},
        html: function (f) { var ph = L(f.photos); return '<section class="sb"><div class="sb-in"><div class="sb-head"><div class="sb-eb">' + E(f.eyebrow) + '</div><h2>' + em(f.title) + '</h2></div><div class="sb-gal">' + (ph.length ? ph.map(function (u) { var p = P(u, 2); return '<img src="' + E(p[0]) + '" alt="' + E(p[1] || 'Project screenshot') + '" loading="lazy" width="1200" height="900">'; }).join('') : '<div class="sb-ph">Add real screenshots: one link per line, then | alt text</div><div class="sb-ph">Screenshot 2</div><div class="sb-ph">Screenshot 3</div>') + '</div></div></section>'; }}
    ]},
    {type: 'booking', name: 'Booking', variants: [
      {id: 'booking-form', name: 'Booking form', fields: {eyebrow: 'Book online', title: 'Pick a time that *works for you.*', text: 'Send a request in under a minute. We call or text to confirm.', siteId: '[FILL site ID]', phone: '[FILL client phone]'},
        html: function (f) { return '<section class="sb" id="request"><div class="sb-in" style="max-width:760px"><div class="sb-head"><div class="sb-eb">' + E(f.eyebrow) + '</div><h2>' + em(f.title) + '</h2><p class="sb-mute">' + E(f.text) + '</p></div>' + bk(f) + '</div></section>'; }},
      {id: 'booking-split', name: 'Form beside how it works', fields: {eyebrow: 'Book online', title: 'Booking is *easy.*', text: 'No account, no app. Just a quick request.', items: 'Pick a service and a time | Choose the day and part of the day that suits you.\nSend your request | It takes about a minute from your phone.\nWe confirm | We call or text you to lock in the time.', siteId: '[FILL site ID]', phone: '[FILL client phone]'},
        html: function (f) { return '<section class="sb" id="request"><div class="sb-in sb-bk-split"><div><div class="sb-eb">' + E(f.eyebrow) + '</div><h2>' + em(f.title) + '</h2><p class="sb-mute">' + E(f.text) + '</p><ol class="sb-steps" style="grid-template-columns:1fr;margin-top:22px">' + L(f.items).map(function (x) { var p = P(x, 2); return '<li><b>' + E(p[0]) + '</b><p class="sb-mute">' + E(p[1]) + '</p></li>'; }).join('') + '</ol></div>' + bk(f) + '</div></section>'; }}
    ]},
    {type: 'areas', name: 'Areas we serve', variants: [
      {id: 'areas-chips', name: 'Town chips', fields: {eyebrow: 'Service area', title: 'Proudly serving *[County].*', towns: '[Town one], [Town two], [Town three], [Town four]', note: 'Not sure if we come to you? Call and ask.'},
        html: function (f) { var t = String(f.towns || '').split(/[\n,]+/).map(function (x) { return x.trim(); }).filter(Boolean); return '<section class="sb" id="areas"><div class="sb-in"><div class="sb-head"><div class="sb-eb">' + E(f.eyebrow) + '</div><h2>' + em(f.title) + '</h2></div><ul class="sb-chips">' + t.map(function (x) { return '<li>' + E(x) + '</li>'; }).join('') + '</ul>' + (f.note ? '<p class="sb-mute" style="margin-top:16px">' + E(f.note) + '</p>' : '') + '</div></section>'; }}
    ]},
    {type: 'media', name: 'Image band', variants: [
      {id: 'image-band', name: 'Full-width photo band', fields: {photo: '', alt: 'Describe the real photo', caption: 'One quiet line about the work.', credit: ''},
        html: function (f) { var img = f.photo ? '<img src="' + E(f.photo) + '" alt="' + E(f.alt) + '" loading="lazy" width="2000" height="1333">' : '<div class="sb-ph">Add a real photo (Photo Finder)</div>';
          return '<section class="sb sb-band" id="work"><figure class="sb-band-fig">' + img + '<figcaption class="sb-in">' + (f.caption ? '<span class="sb-eb">' + E(f.caption) + '</span>' : '') + (f.credit ? '<span class="sb-credit-in">' + E(f.credit) + '</span>' : '') + '</figcaption></figure></section>'; }}
    ]},
    {type: 'about', name: 'About / quote', variants: [
      {id: 'about-light', name: 'Light-weight statement', fields: {eyebrow: 'About', text: 'Write two or three plain sentences about who you are and why you do this work.', who: '[Owner name], founder'},
        html: function (f) { return '<section class="sb sb-about"><div class="sb-in"><div class="sb-eb">' + E(f.eyebrow) + '</div><p class="sb-about-text">' + em(f.text) + '</p>' + (f.who ? '<p class="sb-eb sb-about-who">' + E(f.who) + '</p>' : '') + '</div></section>'; }}
    ]}
  ];
  function find(id) { for (var i = 0; i < BLOCKS.length; i++) for (var j = 0; j < BLOCKS[i].variants.length; j++) if (BLOCKS[i].variants[j].id === id) return BLOCKS[i].variants[j]; return null; }
  function render(id, fields) { var v = find(id); if (!v) return ''; var f = {}; for (var k in v.fields) f[k] = v.fields[k]; for (var k2 in (fields || {})) f[k2] = fields[k2]; return v.html(f); }
  var MONO = [
    'html.sbm,html.sbm body{background:#fff;color:#0A0A0A}',
    '.sbm .sb{--sb-bg:#fff;--sb-card:#fff;--sb-ink:#0A0A0A;--sb-mute:#5E5E5E;--sb-line:#DADADA;--sb-gold:#0A0A0A;--sb-mark:#0A0A0A;--sb-wgold:#F2F2F2;--sb-serif:"Inter",system-ui,sans-serif;--sb-sans:"Inter",system-ui,sans-serif;--sb-liquid:radial-gradient(60% 80% at 15% 20%,#EDEDED 0%,rgba(237,237,237,0) 60%),radial-gradient(70% 90% at 80% 80%,#D8D8D8 0%,rgba(216,216,216,0) 62%),linear-gradient(120deg,#fff,#F4F4F4);--sb-scrim:rgba(255,255,255,.88);font:400 17px/1.6 "Inter",system-ui,sans-serif;padding-block:96px}',
    '.sbm .sb .sb-in{max-width:1320px}',
    '.sbm .sb h1{font:400 clamp(64px,15vw,225px)/.92 "Inter",system-ui,sans-serif;letter-spacing:-.045em;margin:0 0 24px}',
    '.sbm .sb h2{font:300 clamp(40px,6.2vw,78px)/1.04 "Inter",system-ui,sans-serif;letter-spacing:-.035em;margin:0 0 24px}',
    '.sbm .sb h3{font:400 22px/1.25 "Inter",system-ui,sans-serif;letter-spacing:-.01em}',
    '.sbm .sb h1 em,.sbm .sb h2 em{color:inherit;font-style:normal;font-weight:300}',
    '.sbm .sb .sb-eb{font:400 11px/1.4 "Inter",system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:var(--sb-ink)}',
    '.sbm .sb-ed-hero .sb-eb{color:#fff}',
    '.sbm .sb .sb-btn{border-radius:75px;min-height:48px;padding:14px 28px;font:400 15px "Inter",system-ui,sans-serif;background:#0A0A0A;border-color:#0A0A0A;color:#fff}',
    '.sbm .sb .sb-btn--line{background:#fff;color:#0A0A0A;border-color:#0A0A0A}',
    '.sbm .sb .sb-btn--pill-line{background:#fff;border-color:#fff;color:#0A0A0A}',
    '.sbm .sb .sb-btn--buy{background:#15803D;border-color:#15803D;color:#fff}',
    '.sbm .sb .sb-card,.sbm .sb img,.sbm .sb .sb-ph,.sbm .sb .sb-bar,.sbm .sb input,.sbm .sb select,.sbm .sb textarea,.sbm .sb .sb-tag,.sbm .sb .sb-cs-meta span{border-radius:0}',
    '.sbm .sb .sb-grid{gap:0;border-top:1px solid var(--sb-line)}.sbm .sb .sb-grid>.sb-card{border:0;border-bottom:1px solid var(--sb-line);border-right:1px solid var(--sb-line);padding:24px;background:transparent}',
    '.sbm .sb .sb-num{font:300 48px "Inter",system-ui,sans-serif;color:var(--sb-ink)}',
    '.sbm .sb .sb-list{gap:0 48px}.sbm .sb .sb-list li{padding-block:24px}',
    '.sbm .sb a{color:inherit}',
    '.sbm .sb-foot{padding-block:48px}.sbm .sb-foot,.sbm .sb-foot b,.sbm .sb-fbrand,.sbm .sb-legal{font-size:11px!important;letter-spacing:.08em;text-transform:uppercase;font-weight:400}',
    '.sbm .sb-about-text{font-family:"Inter",system-ui,sans-serif;font-weight:300}',
    'html.sbm.sbm-js .sb-rise{opacity:0;transform:translate3d(0,48px,0);transition:opacity 1.25s cubic-bezier(.19,1,.22,1),transform 1.25s cubic-bezier(.19,1,.22,1)}',
    'html.sbm.sbm-js .sb-rise.sb-in-view{opacity:1;transform:none}',
    '@media (prefers-reduced-motion:reduce){html.sbm.sbm-js .sb-rise{opacity:1;transform:none;transition:none}}',
    'html.sbm{--lq-gold:#0A0A0A;--lq-line:#DADADA;--lq-ink:#0A0A0A;--lq-mute:#5E5E5E;--lq-card:#fff;--lq-bg:#fff;--lq-w-gold:#F2F2F2;--lq-buy:#15803D}',
    '.sbm .tgb,.sbm .tgb *{font-family:"Inter",system-ui,sans-serif}.sbm .tgb input,.sbm .tgb select,.sbm .tgb textarea,.sbm .tgb [class*="card"],.sbm .tgb [class*="note"]{border-radius:0!important}',
    '.sbm .tgb{border-radius:0!important}'
  ].join('\n');
  var MONOJS = "<script>(function(){var d=document.documentElement;if(matchMedia('(prefers-reduced-motion: reduce)').matches||!('IntersectionObserver' in window))return;d.classList.add('sbm-js');var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('sb-in-view');io.unobserve(e.target)}})},{rootMargin:'0px',threshold:0.01});addEventListener('scroll',function(){if(innerHeight+scrollY>=document.documentElement.scrollHeight-4)document.querySelectorAll('.sb-rise:not(.sb-in-view)').forEach(function(x){x.classList.add('sb-in-view')})},{passive:true});document.querySelectorAll('.sb .sb-in>*:not(.sb-ed-in),.sb-band-fig').forEach(function(el,i){if(el.getBoundingClientRect().top<innerHeight)return;el.classList.add('sb-rise');io.observe(el)});})();<\/script>";
  var STAMP = 'Sample built by 3G’s Web Solutions';
  function page(title, sectionsHtml, desc, opt) {
    opt = opt || {};
    var bi = sectionsHtml.indexOf(BKJS); if (bi > -1) sectionsHtml = sectionsHtml.slice(0, bi + BKJS.length) + sectionsHtml.slice(bi + BKJS.length).split(BKJS).join('');   // booking widget script once per page
    var mono = opt.look === 'mono';
    return '<!doctype html><html lang="en"' + (mono ? ' class="sbm"' : '') + '><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>' + E(title) + '</title>' + (desc ? '<meta name="description" content="' + E(desc) + '">' : '') +
      '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&family=Noto+Serif:ital,wght@0,400;1,400&display=swap"><style>:root{--lq-liquid:radial-gradient(60% 80% at 12% 20%,#F3D27A 0%,rgba(243,210,122,0) 60%),radial-gradient(55% 70% at 85% 15%,#E7C9A0 0%,rgba(231,201,160,0) 60%),radial-gradient(70% 90% at 70% 90%,#C9A24E 0%,rgba(201,162,78,0) 62%),radial-gradient(50% 60% at 25% 95%,#B45309 0%,rgba(180,83,9,0) 60%),linear-gradient(120deg,#FBF6EE,#F5EBDA 45%,#E9D3A6)}body{margin:0;background:#FBF6EE}' + CSS + (mono ? MONO : '') + '</style>' + (mono ? '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;600&display=swap">' : '') + '</head><body>' + sectionsHtml + (opt.stamp ? '<div class="sb-stamp" role="note">' + E(STAMP) + '</div>' : '') + (mono ? MONOJS : '') + '</body></html>';
  }
  W.SB = {BLOCKS: BLOCKS, CSS: CSS, find: find, render: render, page: page, esc: E};
})(window);
