/* All Sites panel — Command Center. Edit the SITES list to add or update a site. */
(function(){
var SITES=[
 {
  "n": "Gifts4us Shopping Center (MAIN STORE)",
  "d": "gifts4us.site",
  "st": "live",
  "biz": "Gifts4us",
  "type": "Shopify store: 11 shops, 51 products, one cart",
  "forms": "Shopify checkout, Free US shipping, 5 policies set",
  "notes": "Nov 26: launched. Shops: Batana Glow, Wash Day & Curl Care, Gifts, Host & Baker, Cozy Winter, Pet Lovers, Faith-Inspired, Faith Christmas, Gods of Drip, Say What You Want. All 7 small stores link here. gifts4us.site CONNECTED Nov 26 and set as main address (SSL on). Dec 6: FIRST SALE, order #1001, $43.19, Cocktail Smoker Kit, through the Shop app. Dec 10: full store check, all 51 products pass. Dec 12 Christmas cutoff bar up, delivery times added, Google descriptions fixed."
 },
 {
  "n": "Gifts4us Digital · The Digital 5",
  "d": "gifts4us.fun",
  "st": "live",
  "biz": "Gifts4us",
  "type": "Motion Card → Shopify Digital Downloads (instant PDF delivery)",
  "forms": "Buy buttons → Shopify checkout (cart links, UTM gifts4us-fun). Footer policies, support@gifts4us.online",
  "notes": "Nov 26: launched. 5 products: Starting Over After 50 book+toolkit $14.99, Prayer & Gratitude Journal $9.99, Home & Life Planner $9.99, Words for the Walls $7.99, Social Media Starter Kit $19.99. PDFs on Google Drive, delivered by Shopify Digital Products app. Dec 10: expired Black Friday offer removed, last-minute gift message added."
 },
 {
  "n": "Batana Glow · The Trending 7",
  "d": "gifts4us.space",
  "st": "live",
  "biz": "Gifts4us",
  "type": "Store page → Shopify checkout (7 products, 9 buy options)",
  "forms": "Buy buttons → Shopify checkout (Gifts4us, UTM-tagged). Footer: Shipping, Returns, Privacy, Terms, support@gifts4us.online",
  "notes": "Nov 26: launched. Nov 26: old-school store layout (one product area, card extras hidden), policy footer added, 3G's credit kept. Tested on phone: no errors, ~1s load. Gold \"Visit the Gifts4us Shopping Center\" button links to its own shop."
 },
 {
  "n": "Gifts4us · Gifts",
  "d": "gifts4us.shop",
  "st": "live",
  "biz": "Gifts4us",
  "type": "Store page → Shopify checkout",
  "forms": "Buy buttons → Shopify checkout (Gifts4us, UTM-tagged). Footer: Shipping, Returns, Privacy, Terms, support@gifts4us.online",
  "notes": "Dec 10: expired Black Friday offers removed, prices matched to the main store. Nov 26: old-school store layout (one product area, card extras hidden), policy footer added, 3G's credit kept. Tested on phone: no errors, ~1s load. Google Ads: $15/day planned. Gold \"Visit the Gifts4us Shopping Center\" button links to its own shop."
 },
 {
  "n": "Gifts4us · Cozy Holiday",
  "d": "gifts4us.store",
  "st": "live",
  "biz": "Gifts4us",
  "type": "Store page → Shopify checkout",
  "forms": "Buy buttons → Shopify checkout (Gifts4us, UTM-tagged). Footer: Shipping, Returns, Privacy, Terms, support@gifts4us.online",
  "notes": "Dec 10: expired Black Friday offers removed, prices matched to the main store. Nov 26: old-school store layout (one product area, card extras hidden), policy footer added, 3G's credit kept. Tested on phone: no errors, ~1s load. Gold \"Visit the Gifts4us Shopping Center\" button links to its own shop."
 },
 {
  "n": "Gifts4us · Pet Lover",
  "d": "gifts4us.online",
  "st": "live",
  "biz": "Gifts4us",
  "type": "Store page → Shopify checkout",
  "forms": "Buy buttons → Shopify checkout (Gifts4us, UTM-tagged). Footer: Shipping, Returns, Privacy, Terms, support@gifts4us.online",
  "notes": "Dec 10: expired Black Friday offers removed, prices matched to the main store. Nov 26: old-school store layout (one product area, card extras hidden), policy footer added, 3G's credit kept. Tested on phone: no errors, ~1s load. Gold \"Visit the Gifts4us Shopping Center\" button links to its own shop."
 },
 {
  "n": "Urban Canvas Faith Drop (faith Christmas tees)",
  "d": "teesr4us.com",
  "st": "live",
  "biz": "Apparel",
  "type": "Store page → Shopify product pages",
  "forms": "Buy buttons → Shopify checkout (Gifts4us, UTM-tagged). Footer: Shipping, Returns, Privacy, Terms, support@gifts4us.online",
  "notes": "Nov 26: old-school store layout (one product area, card extras hidden), policy footer added, 3G's credit kept. Tested on phone: no errors, ~1s load. Google Ads: $12/day planned. Gold \"Visit the Gifts4us Shopping Center\" button links to its own shop."
 },
 {
  "n": "Gods of Drip (faith streetwear)",
  "d": "godsofdrip.com",
  "st": "live",
  "biz": "Apparel",
  "type": "Store page → Shopify product pages",
  "forms": "Buy buttons → Shopify checkout (Gifts4us, UTM-tagged). Footer: Shipping, Returns, Privacy, Terms, support@gifts4us.online",
  "notes": "Nov 26: old-school store layout (one product area, card extras hidden), policy footer added, 3G's credit kept. Tested on phone: no errors, ~1s load. Google Ads: $10/day planned. Gold \"Visit the Gifts4us Shopping Center\" button links to its own shop."
 },
 {
  "n": "Urban Canvas Co. (urbancanvasapparelco.com)",
  "d": "threadedtruthsapparelco.com",
  "st": "live",
  "biz": "Apparel",
  "type": "Custom-code store",
  "forms": "Checkout (Stripe LIVE), contact, reviews, newsletter, live chat, save-my-design, FREE ebook block (7-Day Declaration Journal → $6.99 Kings Don't Quit) → api/*.php",
  "notes": "Oct 17: free-ebook funnel live (fix/free-book.js). threadedtruthsapparelco.com redirects here; files still live under domains/threadedtruthsapparelco.com/public_html."
 },
 {
  "n": "Say What You Want Holiday Drop (sayings)",
  "d": "saywhatyouwantcustomtees.com",
  "st": "live",
  "biz": "Apparel",
  "type": "Store page → Shopify product pages",
  "forms": "Buy buttons → Shopify checkout (Gifts4us, UTM-tagged). Footer: Shipping, Returns, Privacy, Terms, support@gifts4us.online",
  "notes": "Nov 26: old-school store layout (one product area, card extras hidden), policy footer added, 3G's credit kept. Tested on phone: no errors, ~1s load. (Old Stripe store files still live at threadedtruthsapparelco.com/say-what-you-want/.) Gold \"Visit the Gifts4us Shopping Center\" button links to its own shop."
 },
 {
  "n": "Pristine Drive (GPTS)",
  "d": "pristinedrive.online",
  "st": "live",
  "biz": "GPTS",
  "type": "Custom-code site",
  "forms": "Ride request → api/quote.php → engine (Order Desk Messages, Gmail, Outreach GPTS). FREE ebook block (Road Warrior Quick Start → $6.99 Profit Playbook) → api/free.php relay",
  "notes": "Oct 17: Formspree removed; service dropdown + price now included in the email. Gig-driver books live."
 },
 {
  "n": "GPTS Hub",
  "d": "transportationservices.online",
  "st": "live",
  "biz": "GPTS",
  "type": "Custom-code site",
  "forms": "Booking form → api/quote.php → engine. FREE ebook block (Road Warrior)",
  "notes": "Oct 18: connected to the engine (Formspree removed; quote → api/quote.php → Gmail + Order Desk; free ebook block live)."
 },
 {
  "n": "GPTS Executive Standard",
  "d": "executiveairporttransportationservices.online",
  "st": "live",
  "biz": "GPTS",
  "type": "Custom-code site",
  "forms": "Booking form → api/quote.php → engine. FREE ebook block (Road Warrior)",
  "notes": "Oct 18: connected to the engine (Formspree removed; quote → api/quote.php → Gmail + Order Desk; free ebook block live)."
 },
 {
  "n": "GPTS Airport Flat Rates",
  "d": "airporttransportationservices.online",
  "st": "live",
  "biz": "GPTS",
  "type": "Custom-code site",
  "forms": "Airport booking form → api/quote.php → engine. FREE ebook block (Road Warrior)",
  "notes": "Oct 18: connected to the engine (Formspree removed; quote → api/quote.php → Gmail + Order Desk; free ebook block live)."
 },
 {
  "n": "DigiVault Creatives",
  "d": "digivault-creatives.com",
  "st": "live",
  "biz": "Digital products",
  "type": "Digital product store (7 programs, bundle, free sampler)",
  "forms": "Buy buttons, free sampler → api/digital.php (Stripe LIVE, download links by email). $6.99 ice-breaker (25 AI Prompts) after signup",
  "notes": "Oct 17: 9 new books added (3 free + 4 at $6.99 + GPTS pair). Discount codes FAITH10, KING15, SAY5, SLOGAN10 live in Stripe."
 },
 {
  "n": "The Blueprint Academy",
  "d": "urbancanvasapparelco.com/academy/",
  "st": "live",
  "biz": "Academy",
  "type": "Folder inside Urban Canvas",
  "forms": "$27/mo membership (Stripe), FREE ebook block (AI Income Quick Start → $6.99 25 AI Prompts)",
  "notes": "Oct 17: free-ebook funnel live. Foundations course install still pending."
 },
 {
  "n": "Grahams Global Fundraising Group",
  "d": "grahamsglobalfundraisinggroup.com",
  "st": "live",
  "biz": "GGFG",
  "type": "Custom-code one-page site (static build on the Node.js slot)",
  "forms": "Lead form → api/lead.php → engine (Order Desk Messages, Gmail + supportdesk, Outreach GGFG). FREE ebook block (Zero-Risk Fundraiser Playbook → $6.99 14-Day Countdown)",
  "notes": "Oct 17: LIVE. Server cache turned off so forms and updates show instantly."
 },
 {
  "n": "GPTS Airport — staging copy",
  "d": "rosybrown-reindeer-373418.hostingersite.com",
  "st": "unpub",
  "biz": "GPTS",
  "type": "Temporary Hostinger domain",
  "forms": "Formspree (copy of Airport site)",
  "notes": "Same content as airporttransportationservices.online (Sep 26). Keep as staging or retire."
 },
 {
  "n": "GPTS Airport — temp slot",
  "d": "airporttransportationservices-online-121170.hostingersite.com",
  "st": "unpub",
  "biz": "GPTS",
  "type": "Temporary Hostinger domain (empty)",
  "forms": "None",
  "notes": "Only the Hostinger placeholder page. Safe to retire."
 },
 {
  "n": "AI Builder draft",
  "d": "powderblue-mink-builder-rwyou2umvlpqmnpv.hostingersite.com",
  "st": "unpub",
  "biz": "—",
  "type": "Hostinger AI Builder site",
  "forms": "Unknown (edit in AI Builder)",
  "notes": "Unnamed builder draft. Open it in hPanel → AI Builder to decide keep / publish / retire."
 },
 {
  "n": "Urban Canvas practice store",
  "d": "threadedtruthsapparelco.com/tt-practice/preview.html",
  "st": "draft",
  "biz": "Apparel",
  "type": "Folder inside Urban Canvas",
  "forms": "Practice copy",
  "notes": "Store Builder practice preview."
 },
 {
  "n": "Say What You Want (LIVE store files)",
  "d": "threadedtruthsapparelco.com/say-what-you-want/",
  "st": "live",
  "biz": "Apparel",
  "type": "Folder inside Urban Canvas",
  "forms": "Same as Urban Canvas: checkout, contact, reviews, newsletter, chat",
  "notes": "This IS the live Say What store: saywhatyouwantcustomtees.com redirects here. Edit this index.html, not the old one in domains/saywhatyouwantcustomtees.com."
 },
 {
  "n": "Queendom's Royal Opulence Mercado",
  "d": "queendomsroyalopulencemercado.com",
  "st": "unpub",
  "biz": "—",
  "type": "Hostinger Website Builder",
  "forms": "Unknown (edit in Website Builder)",
  "notes": "Older Builder site (Oct 2025). Open in hPanel to decide keep / publish / retire."
 },
 {
  "n": "Thee Cannabis Company",
  "d": "ththeecannabiscompany.online",
  "st": "unpub",
  "biz": "—",
  "type": "Hostinger Website Builder",
  "forms": "Unknown (edit in Website Builder)",
  "notes": "Builder site (Apr 2026). Open in hPanel to decide keep / publish / retire."
 },
 {
  "n": "AI Builder draft 2",
  "d": "lightgray-ferret-builder-fmmholn18alil0ck.hostingersite.com",
  "st": "unpub",
  "biz": "—",
  "type": "Hostinger AI Builder site",
  "forms": "Unknown (edit in AI Builder)",
  "notes": "Unnamed builder draft (Sep 23). Decide keep / publish / retire."
 },
 {
  "n": "Horizons site",
  "d": "html-website-735799.hostingersite.com",
  "st": "unpub",
  "biz": "—",
  "type": "Hostinger Horizons app",
  "forms": "Unknown (edit in Horizons)",
  "notes": "Horizons project (Sep 9) on a temporary domain. Edit at horizons.hostinger.com."
 }
];
var LBL={live:'Live',unpub:'Not published',draft:'Draft / internal'};
function e(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function root(d){return d.split('/')[0]}
function card(s,i){var u='https://'+s.d;var hp='https://hpanel.hostinger.com/websites/'+root(s.d);
return '<div class="ts-card"><div class="ts-top"><b>'+e(s.n)+'</b><span class="ts-pill ts-'+s.st+'">'+LBL[s.st]+'</span></div>'+
'<div class="ts-dom">'+e(s.d)+' <span class="ts-ping" id="ts-p'+i+'"></span></div>'+
'<div class="ts-row"><span>Business</span>'+e(s.biz)+'</div><div class="ts-row"><span>Type</span>'+e(s.type)+'</div><div class="ts-row"><span>Forms</span>'+e(s.forms)+'</div>'+
'<p class="ts-note">'+e(s.notes)+'</p><div class="ts-links"><a href="'+u+'" target="_blank" rel="noopener">Open site</a><a href="'+hp+'" target="_blank" rel="noopener">hPanel</a><a href="'+hp+'/files/file-manager" target="_blank" rel="noopener">Files</a></div></div>'}
function html(){var c={live:0,unpub:0,draft:0};SITES.forEach(function(s){c[s.st]++});
return '<style>.ts-sum{display:flex;gap:10px;flex-wrap:wrap;margin:4px 0 14px}.ts-sum div{background:#1B1714;color:#F5EBDA;border-radius:10px;padding:10px 14px;font-size:.9rem}.ts-sum b{display:block;font-size:1.4rem;color:#C9A24E}.ts-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:12px}.ts-card{border:1px solid rgba(27,23,20,.15);border-radius:12px;padding:14px;background:#fff}.ts-top{display:flex;justify-content:space-between;gap:8px;align-items:flex-start}.ts-pill{font-size:.72rem;font-weight:700;border-radius:999px;padding:3px 9px;white-space:nowrap}.ts-live{background:#E3F4E6;color:#1E6B34}.ts-unpub{background:#FDECEA;color:#A81E25}.ts-draft{background:#F3EEDF;color:#7A5B12}.ts-dom{font-size:.82rem;color:#6b625a;margin:4px 0 8px;word-break:break-all}.ts-row{font-size:.85rem;margin:3px 0}.ts-row span{display:inline-block;width:70px;color:#8a8076}.ts-note{font-size:.82rem;background:#FBF6EE;border-radius:8px;padding:8px;margin:8px 0}.ts-links a{margin-right:12px;font-size:.85rem;font-weight:600}.ts-ping{font-weight:700}</style>'+
'<h2>All sites</h2><p class="mute">Every site on your Hostinger plan, published or not. "Check sites" tests that each one answers.</p>'+
dvCard()+'<div class="ts-sum"><div><b>'+SITES.length+'</b>sites total</div><div><b>'+c.live+'</b>live</div><div><b>'+c.unpub+'</b>not published</div><div><b>'+c.draft+'</b>drafts</div></div>'+
'<button class="btn" onclick="TTSITES.check()">Check sites</button><div class="ts-grid" style="margin-top:12px">'+SITES.map(card).join('')+'</div>'}
function check(){SITES.forEach(function(s,i){var el=document.getElementById('ts-p'+i);if(!el)return;el.textContent='…';var done=false;var t=setTimeout(function(){if(!done){el.textContent='✕ no answer';el.style.color='#A81E25'}},9000);
fetch('https://'+s.d,{mode:'no-cors',cache:'no-store'}).then(function(){done=true;clearTimeout(t);el.textContent='✓ up';el.style.color='#1E6B34'}).catch(function(){done=true;clearTimeout(t);el.textContent='✕ down';el.style.color='#A81E25'})})}
/* DigiVault install button (Oct 14 2026): runs api/digivault_import.php with the desk key. */
var DVOUT='';
function dvBox(c,t){var col=c==='ok'?['#E3F4E6','#1E6B34']:c==='warn'?['#FFF4D6','#7A5B12']:['#FDECEA','#A81E25'];return '<div style="background:'+col[0]+';color:'+col[1]+';border-radius:10px;padding:12px 14px;margin-top:10px;font-size:.95rem;line-height:1.5">'+t+'</div>'}
function dvCard(){return '<div class="ts-dv" style="border:2px solid #C9A24E;border-radius:12px;padding:14px 16px;background:#FFFDF8;margin:0 0 14px"><b style="font-size:1.1rem">📦 DigiVault Creatives: one-time install</b><p class="mute" style="margin:6px 0 4px">Moves the 9 product files into the private folder, turns on the 9 products in Crown Publish › Digital store, and adds DigiVault to this list. Safe to run twice.</p><button class="btn" id="ts-dvbtn" style="font-size:15px;padding:10px 18px" onclick="TTSITES.dv()">Run DigiVault install</button><div id="ts-dvout">'+DVOUT+'</div></div>'}
function dvPaint(){var o=document.getElementById('ts-dvout');if(o){o.innerHTML=DVOUT;try{o.scrollIntoView({block:'nearest',behavior:'smooth'})}catch(x){}}}
function dv(){
 /* one click runs it: no pop-up box (pop-ups can be blocked or hidden). Installer is safe to run twice. */
 var k='';try{k=sessionStorage.getItem('ttDesk')||''}catch(x){}
 if(!k){DVOUT=dvBox('bad','You are signed out. Sign in to the Command Center, then press the button again.');dvPaint();return}
 var b=document.getElementById('ts-dvbtn');if(b){b.disabled=true;b.textContent='Running… please wait'}
 DVOUT=dvBox('warn','Running the install. This takes about 10 to 30 seconds.');dvPaint();
 fetch('../api/digivault_import.php',{headers:{'X-TT-Key':k},cache:'no-store'}).then(function(r){return r.json().catch(function(){return {ok:false,err:'Server error ('+r.status+'). Nothing was shown back.'}})}).catch(function(){return {ok:false,err:'Could not reach the server. Check your internet and try again.'}}).then(function(d){
  if(b){b.disabled=false;b.textContent='Run DigiVault install'}
  if(d.err||d.error){DVOUT=dvBox('bad','✕ '+e(d.err||d.error));dvPaint();return}
  var L=['Products live in the Digital store: <b>'+e(d.products_live)+' of 9</b>','Files moved to the private folder this run: <b>'+e(d.files_moved)+'</b>','All sites list: <b>'+e(d.command_center_list)+'</b>','Stripe mode: <b>'+e(d.stripe_mode)+'</b>'];
  var p=(d.problems||[]).map(function(x){return '• '+e(x)}).join('<br>');
  var head=d.ok?'✓ <b>Done. DigiVault is installed.</b>':'⚠ <b>Finished with problems.</b>';
  var tail='';if(d.stripe_mode==='TEST')tail='<br><b>Note:</b> Stripe is in TEST mode. Real buyers cannot pay until the live key is set.';else if(d.stripe_mode==='NOT SET')tail='<br><b>Note:</b> No Stripe key is set yet. Buy buttons will not take payment.';
  if(d.ok&&/added/.test(d.command_center_list||''))tail+='<br>Refresh this page to see the DigiVault card in the list below.';
  DVOUT=dvBox(d.ok?(tail.indexOf('Note')>-1?'warn':'ok'):'bad',head+'<br>'+L.join('<br>')+(p?'<br>'+p:'')+tail);dvPaint();
 });
}
window.TTSITES={html:html,check:check,dv:dv,list:SITES};
})();
