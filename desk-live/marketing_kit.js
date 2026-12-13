/* 3G's Q4 Launch Kit: adds a "Q4 Launch Kit" panel to the top of the Marketing tab.
   Google Business Profile kit, 14-day social launch for both stores, GGFG outreach batch, follow-ups and key dates.
   Load after crm_plus.js. Checkbox progress is saved per browser. */
(function(){
function boot(){
if (!window.TTCRM || !TTCRM.V || !TTCRM.V.marketing) return setTimeout(boot, 300);
if (TTCRM._kit) return; TTCRM._kit = 1;
var base = TTCRM.V.marketing;
function e(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
var K = {tab:'gbp', done:{}};
try { K.done = JSON.parse(localStorage.getItem('ttKitDone') || '{}'); K.tab = localStorage.getItem('ttKitTab') || 'gbp'; } catch(x){}
function save(){ try { localStorage.setItem('ttKitDone', JSON.stringify(K.done)); localStorage.setItem('ttKitTab', K.tab); } catch(x){} }
var TXT = {};
function cp(id, label){ return '<button class="btn sm ghost" onclick="TTKIT.copy(\'' + id + '\',this)">' + (label || 'Copy') + '</button>'; }
function chk(id, text){ return '<label class="kit-chk"><input type="checkbox"' + (K.done[id] ? ' checked' : '') + ' onchange="TTKIT.tick(\'' + id + '\',this.checked)"> <span>' + text + '</span></label>'; }

/* ---------- Google Business Profile ---------- */
TXT.gbpDesc = "3G's Apparel Group is a faith-driven custom apparel company based in Davenport, FL, serving Polk County, Kissimmee, Orlando and all of Central Florida. We design and print custom t-shirts, hoodies, crewnecks, hats, totes, mugs and tumblers with vibrant, long-lasting DTF printing. Every piece is pressed by hand and checked before it leaves our shop. We specialize in church apparel, family reunion shirts, school spirit wear, team shirts, business uniforms, event shirts and fundraiser apparel for nonprofits and community groups. Shop our Urban Canvas and Say What You Want collections online, or let us design something custom for your group. Built By Faith. Excellence Is A Habit.";
TXT.gbpServices = "Custom T-Shirt Printing (DTF)\nChurch & Ministry Apparel\nFamily Reunion Shirts\nSchool Spirit Wear\nTeam Shirts\nBusiness & Staff Uniforms\nEvent & Campaign Shirts\nFundraiser Apparel Programs\nCustom Hoodies & Crewnecks\nCustom Hats, Totes, Mugs & Tumblers\nDesign Help";
TXT.gbpPost = "Christmas orders are open! Custom shirts for your church, family, team or business, DTF printed and pressed by hand right here in Central Florida. Ready in 5\u20137 business days after design approval. Last day for Christmas orders: December 12. Tap \"Order online\" to start.";
TXT.gbpReview = "Thank you for trusting 3G's Apparel Group! Would you take 30 seconds to leave us a Google review? It helps other families and churches find us: [review link]";
var GBP = [['Business name',"3G's Apparel Group"],['Business type','Online retail + local services (or Service business)'],['Primary category','Custom T-shirt store'],['More categories','Print shop \u00b7 Promotional products supplier \u00b7 Clothing store \u00b7 Sportswear store'],['Customers visit a location?','No (address hidden)'],['Address (verification only)','6043 Hwy 17-92 N, Unit 184, Davenport, FL 33896'],['Service areas','Davenport \u00b7 Haines City \u00b7 Poinciana \u00b7 Kissimmee \u00b7 Celebration \u00b7 Lakeland \u00b7 Winter Haven \u00b7 Orlando'],['Phone','(352) 931-3768'],['Website','https://threadedtruthsapparelco.com'],['Hours','Mon\u2013Sat 9 AM\u20137 PM (set your real hours)']];
function vGbp(){
  return '<div class="kit-g2"><div><h4>Setup fields</h4><table class="kit-t">' + GBP.map(function(r, i){ TXT['g' + i] = r[1]; return '<tr><th>' + e(r[0]) + '</th><td>' + e(r[1]) + '</td><td>' + cp('g' + i) + '</td></tr>'; }).join('') + '</table>' +
   '<h4>Images</h4><div class="kit-imgs">' +
   [['brand/gbp-logo-720.png','Logo 720\u00d7720'],['brand/gbp-cover-1024x576.png','Cover 1024\u00d7576'],['brand/3gs-logo-name-1080.png','Logo + name 1080']].map(function(m){ return '<a href="' + m[0] + '" download><img src="' + m[0] + '" alt=""><span>' + m[1] + ' \u2193</span></a>'; }).join('') + '</div></div>' +
   '<div><h4>Description <span class="mute">687/750</span> ' + cp('gbpDesc') + '</h4><p class="kit-box">' + e(TXT.gbpDesc) + '</p>' +
   '<h4>Services ' + cp('gbpServices') + '</h4><pre class="kit-box">' + e(TXT.gbpServices) + '</pre>' +
   '<h4>First post ' + cp('gbpPost') + '</h4><p class="kit-box">' + e(TXT.gbpPost) + '</p>' +
   '<h4>Review request text ' + cp('gbpReview') + '</h4><p class="kit-box">' + e(TXT.gbpReview) + '</p>' +
   '<h4>Checklist</h4>' + chk('g1','Create profile at business.google.com/create') + chk('g2','Verify (video: Unit 184 door, press + printer, finished shirts)') + chk('g3','Upload logo, cover + 10 photos') + chk('g4','Add description, services, products') + chk('g5','Publish first post') + chk('g6','Get first 5 reviews') + '</div></div>';
}

/* ---------- Social launch: 14 days, both stores ---------- */
var TT = 'threadedtruthsapparelco.com', SW = 'saywhatyouwantcustomtees.com';
var HT_TT = '#UrbanCanvasCo #FaithApparel #ChristianShirts #BuiltByFaith #DavenportFL #CentralFlorida';
var HT_SW = '#SayWhatYouWant #CustomTees #CustomShirts #DTFPrinting #DavenportFL #OrlandoSmallBusiness';
var SOC = [
 ['Both','Launch announcement','Two stores. One mission. \ud83d\udc51 3G\'s Apparel Group is officially open online: Urban Canvas for faith-filled apparel, and Say What You Want for shirts that carry YOUR message. Every piece DTF printed and pressed by hand in Davenport, FL. Shop now: ' + TT + ' | ' + SW, '#3GsApparelGroup #BuiltByFaith #ExcellenceIsAHabit #DavenportFL #ShopSmall', 'Cover image + both store logos'],
 ['Threaded Truths','Collection reveal','Wear what you believe. The Urban Canvas faith collection is here: tees, hoodies and crewnecks that speak before you do. Which one is your favorite? \ud83d\udc47 Shop: ' + TT, HT_TT, 'Carousel of 4\u20135 faith designs'],
 ['Say What You Want','How it works','Got something to say? Put it on a shirt. 1) Tell us your words 2) We design it 3) DTF printed and pressed by hand, ready in 5\u20137 business days. Start yours: ' + SW, HT_SW, '3-step graphic or short video'],
 ['Both','Behind the press','This is where it happens. \ud83d\udd25 Every 3G\'s shirt is pressed by hand and checked before it leaves our shop. Quality you can feel. Shop both stores: ' + TT + ' | ' + SW, '#BehindTheScenes #DTFPrinting #SmallBusiness #BuiltByFaith', '15-sec video: press opening, peel'],
 ['Threaded Truths','Church & ministry','Churches: matching shirts for your choir, ministry team, outreach day or anniversary. Custom designs, group pricing, done right. DM us or visit ' + TT, HT_TT + ' #ChurchShirts', 'Group photo or mockup of a church tee'],
 ['Say What You Want','Family reunion','Family reunion coming up? Let\'s make it unforgettable. Custom reunion shirts with your family name, year and colors. Order by Dec 12 for Christmas gatherings: ' + SW, HT_SW + ' #FamilyReunion', 'Reunion shirt mockup'],
 ['Both','Customer love / ask','We\'re building something special in Central Florida and we\'d love your support. Share this post with one person who needs a custom shirt this season. \u2764\ufe0f ' + TT, '#ShopLocal #CentralFlorida #3GsApparelGroup', 'Logo with name 1080'],
 ['Threaded Truths','Scripture tee spotlight','Faith that speaks. Our best-selling message tee, soft 100% cotton with a print that lasts wash after wash. Shop: ' + TT, HT_TT, 'Close-up of best seller'],
 ['Say What You Want','Business uniforms','Your business, your brand, on every shirt. Staff uniforms and event tees with your logo, made in Davenport. Request a quote: ' + SW, HT_SW + ' #BusinessUniforms', 'Logo-on-shirt mockup'],
 ['Both','Fundraiser (GGFG)','Raising money for your church, school or team? Grahams Global Fundraising Group runs free apparel fundraisers: no upfront cost, zero risk. We design it, your supporters order online, you earn. Learn more: grahamsglobalfundraisinggroup.com', '#Fundraiser #ChurchFundraiser #SchoolFundraiser #TeamFundraiser #GGFG', 'GGFG logo + "Free Fundraiser" text'],
 ['Threaded Truths','Hoodie season','Hoodie season in Florida means 68\u00b0 and we\'re ready. \ud83d\ude04 Faith hoodies, now available: ' + TT, HT_TT + ' #HoodieSeason', 'Hoodie on model'],
 ['Say What You Want','Gift idea','The most personal gift this Christmas: a shirt that says exactly what you want. Inside jokes, names, dates, photos. Last day for Christmas orders: Dec 12. ' + SW, HT_SW + ' #ChristmasGift #PersonalizedGifts', 'Gift-wrapped shirt'],
 ['Both','Black Friday teaser','Something big is coming Black Friday. \ud83d\udc40 Turn on notifications so you don\'t miss it. ' + TT + ' | ' + SW, '#BlackFriday #ComingSoon #3GsApparelGroup', 'Dark teaser graphic'],
 ['Both','Week-2 recap + CTA','Thank you for an amazing launch! Every order, share and kind word means the world. Christmas orders are open now. Order by Dec 12. Excellence Is A Habit. \ud83d\udc51 ' + TT + ' | ' + SW, '#ThankYou #BuiltByFaith #ExcellenceIsAHabit', 'Photo of Dr. Graham at the press']
];
function vSocial(){
  var d0 = new Date(2026, 9, 12);
  return '<p class="mute">Post once a day on Facebook and Instagram, around 6\u20138 PM. Pin the Day 1 post on both pages. Every caption includes the store link.</p><div class="kit-soc">' + SOC.map(function(p, i){
    var d = new Date(d0.getTime() + i * 86400000), id = 's' + i; TXT[id] = p[2] + '\n\n' + p[3];
    var col = p[0] === 'Both' ? '#A8812F' : p[0] === 'Threaded Truths' ? '#6E44A8' : '#2B6CB0';
    return '<div class="kit-post' + (K.done[id] ? ' done' : '') + '"><div class="kit-ph"><b>Day ' + (i + 1) + ' \u00b7 ' + d.toLocaleDateString('en-US', {weekday:'short', month:'short', day:'numeric'}) + '</b><em style="--c:' + col + '">' + e(p[0]) + '</em></div><h5>' + e(p[1]) + '</h5><p>' + e(p[2]) + '</p><small>' + e(p[3]) + '</small><div class="kit-pf"><span class="mute">\ud83d\udcf7 ' + e(p[4]) + '</span>' + cp(id, 'Copy caption') + '<button class="btn sm" onclick="TTKIT.make(' + i + ')">Make image</button></div>' + chk(id, 'Posted') + '</div>';
  }).join('') + '</div>';
}

/* ---------- GGFG outreach ---------- */
var OUT = [['First Baptist Church of Davenport','Church'],['Berakah Community Church','Church'],['Four Corners Baptist (Pastor McQueer)','Church'],['Davenport Broncos Cheer & Dance','Team'],['Davenport Christian Prep (Principal Maldonado)','School'],['N Zone Sports ChampionsGate','Team'],['Poinciana Christian Church','Church'],['AVOS','Nonprofit'],["Esther's School (Principal Gallardo)",'School'],['Landmark Baptist (Pastor Parsons)','Church'],['NorthRidge Church (Pastor Myers)','Church'],['First Baptist Church of Kissimmee','Church'],['Auburndale Elementary PTO','School'],['Lakeland Eagles Youth Football','Team'],['Plant City Dolphins Youth Football','Team']];
function vOut(){
  var n = OUT.filter(function(o, i){ return K.done['o' + i]; }).length;
  return '<p>15 personalized emails are saved in <b>Gmail \u2192 Drafts</b>, written from your own saved letters. Send 5 a day so they don\'t land in spam. <a href="https://mail.google.com/mail/u/0/#drafts" target="_blank" rel="noopener">Open Gmail drafts \u2197</a></p>' +
   '<div class="kit-bar"><i style="width:' + Math.round(n / OUT.length * 100) + '%"></i></div><p class="mute">' + n + ' of 15 sent</p>' +
   '<div class="kit-out">' + OUT.map(function(o, i){ return chk('o' + i, '<b>' + e(o[0]) + '</b> <span class="mute">' + o[1] + ' \u00b7 ' + (i < 5 ? 'Day 1' : i < 10 ? 'Day 2' : 'Day 3') + '</span>'); }).join('') + '</div>' +
   '<p class="mute">When someone replies YES: send your Calendly link (calendly.com/robert-graham1671) and mark them in the Outreach Command Center.</p>';
}

/* ---------- Follow-ups & key dates ---------- */
var DATES = [['Oct 24','Tiffany Jeffers: friendly reminder ($139.93 due Oct 31)','On Google Calendar'],['Oct 31','Tiffany Jeffers: balance due. Mark invoice Paid, release shirts','On Google Calendar'],['Nov 1','Tiffany Jeffers: past-due notice if unpaid','On Google Calendar'],['Nov 27','Black Friday: biggest sales day','On Google Calendar'],['Dec 1','Giving Tuesday: GGFG fundraiser push','On Google Calendar'],['Dec 12','Last day for Christmas custom orders','On Google Calendar'],['Dec 31','Final day: $25K Q4 true-profit goal','On Google Calendar']];
function vDates(){
  return '<table class="kit-t">' + DATES.map(function(d){ return '<tr><th>' + d[0] + '</th><td>' + e(d[1]) + '</td><td class="mute">' + d[2] + '</td></tr>'; }).join('') + '</table>' +
   '<h4>Your to-dos (need you)</h4>' + chk('t1','Send Tiffany the payment-plan email (Gmail draft, add her email + payment link)') + chk('t2','Stripe: create $50 and $139.93 payment links for invoice 3G-20261007-001') + chk('t3','Stripe: create 10% coupon with codes COMEBACK10 and THANKYOU10') + chk('t4','Upload 3Gs_ALL_UPGRADES.zip to the sites') + chk('t5','Finish Google Business Profile + verification video');
}

function vStudio(){ return window.TTSTUDIO ? TTSTUDIO.html() : '<p class="mute">Studio is loading... (make sure studio.js is added to the page)</p>'; }
var TABS = [['gbp','Google Business Profile',vGbp],['social','Social Launch (14 days)',vSocial],['studio','Post & Flyer Studio',vStudio],['out','GGFG Outreach',vOut],['dates','Follow-ups & Dates',vDates]];
function kit(){
  var all = Object.keys(K.done).filter(function(k){ return K.done[k]; }).length;
  var t = TABS.filter(function(x){ return x[0] === K.tab; })[0] || TABS[0];
  return '<section class="crm-card kit"><div class="kit-top"><div><small>Q4 LAUNCH KIT</small><h3>Everything ready to launch</h3></div><span class="mute">' + all + ' items checked off</span></div>' +
   '<div class="kit-tabs">' + TABS.map(function(x){ return '<button class="' + (x[0] === t[0] ? 'on' : '') + '" onclick="TTKIT.tab(\'' + x[0] + '\')">' + x[1] + '</button>'; }).join('') + '</div>' +
   '<div id="kitBody">' + t[2]() + '</div></section>';
}
function redraw(){ var b = document.querySelector('.kit'); if (b) b.outerHTML = kit(); }
window.TTKIT = {
  make: function(i){ var p = SOC[i]; if (!window.TTSTUDIO) return;
    var b = p[0] === 'Threaded Truths' ? 'tt' : p[0] === 'Say What You Want' ? 'sw' : /GGFG/.test(p[1]) ? 'ggfg' : 'g3';
    var first = p[2].split(/(?<=[.!?])\s+/)[0].replace(/https?:\/\/\S+|[a-z]+\.(com|online)\S*/g, '').trim();
    var rest = p[2].replace(first, '').replace(/(Shop( now)?|Start yours|Learn more|Request a quote|DM us or visit|Shop both stores|Shop now)?:?\s*\S+\.com.*$/i, '').trim();
    TTSTUDIO.prefill({t:'spot', b:b, f:'post', h:p[1] === 'Launch announcement' ? 'Two Stores. One Mission.' : first.slice(0, 70), m:rest.slice(0, 160), o:'', d:/Dec 12/.test(p[2]) ? 'Order by Dec 12' : '', c:b === 'ggfg' ? 'Start your fundraiser' : 'Shop now'});
    K.tab = 'studio'; save(); redraw(); var k = document.querySelector('.kit'); if (k) k.scrollIntoView({behavior:'smooth'}); },
  tab: function(t){ K.tab = t; save(); redraw(); },
  tick: function(id, v){ K.done[id] = !!v; save(); if (/^[os]/.test(id)) redraw(); },
  copy: function(id, b){ var s = TXT[id] || ''; var ok = function(){ if (b){ var o = b.textContent; b.textContent = 'Copied \u2713'; setTimeout(function(){ b.textContent = o; }, 1200); } };
    if (navigator.clipboard) navigator.clipboard.writeText(s).then(ok, function(){ prompt('Copy:', s); }); else prompt('Copy:', s); }
};
var CSS = '<style>.kit-top{display:flex;justify-content:space-between;align-items:flex-end;gap:8px;flex-wrap:wrap}.kit-top small{color:#A8812F;font-weight:800;letter-spacing:1px}.kit-top h3{margin:2px 0 8px}' +
 '.kit-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0 14px}.kit-tabs button{border:1px solid #e7dcef;background:#fff;border-radius:999px;padding:7px 14px;font-weight:700;cursor:pointer}.kit-tabs button.on{background:#24112f;color:#F3D88A;border-color:#24112f}' +
 '.kit-g2{display:grid;grid-template-columns:1fr 1fr;gap:18px}.kit h4{margin:14px 0 6px;display:flex;gap:8px;align-items:center}.kit-t{width:100%;border-collapse:collapse;table-layout:fixed}.kit-t td:last-child{width:64px;text-align:right}.kit-t td{overflow-wrap:anywhere}.kit-t th{text-align:left;font-size:12px;color:#6b5d74;width:34%;padding:7px 8px 7px 0;vertical-align:top}.kit-t td{padding:7px 4px;border-bottom:1px solid #f1eaf5;vertical-align:top}' +
 '.kit-box{background:#FBF8FD;border:1px solid #efe4f5;border-radius:10px;padding:10px 12px;margin:0;white-space:pre-wrap;font:inherit;font-size:14px}' +
 '.kit-imgs{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.kit-imgs a{display:block;text-decoration:none;color:inherit;font-size:12px;text-align:center}.kit-imgs img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:10px;background:#0d0b08;display:block;margin-bottom:4px}' +
 '.kit-chk{display:flex;gap:8px;align-items:flex-start;padding:6px 0;cursor:pointer}.kit-chk input{margin-top:3px;accent-color:#A8812F;width:16px;height:16px}' +
 '.kit-soc{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:10px}.kit-post{border:1px solid #efe4f5;border-radius:12px;padding:12px;display:flex;flex-direction:column;gap:6px}.kit-post.done{opacity:.55}.kit-post p{margin:0;font-size:14px}.kit-post small{color:#6E44A8}.kit-post h5{margin:0;font-size:15px}' +
 '.kit-ph{display:flex;justify-content:space-between;gap:6px;font-size:13px}.kit-ph em{font-style:normal;font-weight:800;font-size:11px;color:#fff;background:var(--c);border-radius:999px;padding:2px 8px}.kit-pf{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px;font-size:12px;margin-top:auto}' +
 '.kit-bar{height:10px;background:#f1eaf5;border-radius:99px;overflow:hidden}.kit-bar i{display:block;height:100%;background:linear-gradient(90deg,#B8913E,#E0BE6A)}.kit-out{columns:2;column-gap:18px}' +
 '@media(max-width:800px){.kit-g2{grid-template-columns:1fr}.kit-out{columns:1}}</style>';
TTCRM.V.marketing = function(){ var h = base.apply(this, arguments); var i = h.indexOf('<div class="pm-pillars">'); return CSS + (i > 0 ? h.slice(0, i) + kit() + h.slice(i) : kit() + h); };
}
boot();
})();
