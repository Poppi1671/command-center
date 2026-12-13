/* Command Center › 📣 Posts — the Post Machine (Oct 18, 2026)
   Pick a brand → pick what to push → get Facebook, Instagram, Reel and Story copy with a real product photo,
   a 1080×1080 / 1080×1920 branded image, Copy + Share buttons (Share opens Facebook / Instagram on the phone),
   a 7-day plan, and a posted log. Real store photos only. Nothing here posts by itself. */
(function(){
'use strict';
var BASE = 'https://urbancanvasapparelco.com';
var IMG = BASE + '/assets/img/';
var COVER = function(id){ return BASE + '/api/digital.php?a=cover&p=' + id; };
var BUY = function(id){ return BASE + '/api/digital.php?a=page&p=' + id; };
var PHONE = '352-931-3768';
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function $(id){ return document.getElementById(id); }
function pick(a, n){ return a[n % a.length]; }

/* ---------- catalog: real offers, real photos ---------- */
var WORDS = ['REDEEMED','UNASHAMED','FORGIVEN','CHOSEN'];
var VERSE = {REDEEMED:'Psalm 107:2', UNASHAMED:'Romans 1:16', FORGIVEN:'Ephesians 1:7', CHOSEN:'1 Peter 2:9'};
function ucItem(item, label, price, note){
  var imgs = [];
  ['black','gray','white'].forEach(function(c){ WORDS.forEach(function(w){ imgs.push(IMG + 'photo_' + (item ? item + '_' : '') + c + '_' + w + '.webp'); }); });
  return {t: label, price: price, note: note, imgs: imgs, link: BASE + '/#order', kind: 'product', word: true};
}
var B = {
 uc: {name:'Urban Canvas Co.', short:'Urban Canvas', mark:'✝', handle:'@urbancanvasco', site:'urbancanvasapparelco.com', link: BASE + '/',
  color:'#C9A24E', ink:'#0F0E0D', tag:'Faith you can wear. Wear the Truth.',
  phrases:['Built By Faith','Kings Don\'t Quit','Walk Like Royalty','Excellence Is A Habit','Discipline Wins','Progress Over Perfection'],
  hashtags:['#UrbanCanvasCo','#WearTheTruth','#FaithApparel','#BuiltByFaith','#KingsDontQuit','#ChristianClothing','#ScriptureOnMyBack','#FaithOverFear','#DavenportFL','#ChurchShirts','#PressedByHand','#SmallBusinessFlorida'],
  offers:[
   ucItem('', 'One Word crewneck', '$54.50', 'One bold word on the back, the Scripture beneath it'),
   ucItem('hood', 'One Word hoodie', '$73.50', 'Heavyweight, pressed by hand'),
   ucItem('tee', 'One Word tee', '$35.50', 'Soft tee, word across the back'),
   {t:'Matching Jogging Suit', price:'$115.50', note:'Crewneck + joggers + socks, save $11', imgs:['black','gray','white'].map(function(c){ return IMG + 'set_' + c + '_REDEEMED.webp'; }).concat(['black','gray','white'].map(function(c){ return IMG + 'set_' + c + '_CHOSEN.webp'; })), link: BASE + '/#new', kind:'bundle', word:true},
   {t:'Full Armor Set', price:'$204.50', note:'Top, joggers, socks, hat, mug and tumbler. Ephesians 6:11', imgs:[IMG+'g_set.webp', IMG+'set_black_REDEEMED.webp', IMG+'set_gray_UNASHAMED.webp'], link: BASE + '/#bundles', kind:'bundle', word:true},
   ucItem('hat', 'Dad hat', '$37.50', 'Your word, stitched look, everyday wear'),
   ucItem('mug', 'Word mug', '$32.50', 'Morning coffee with your word on it'),
   ucItem('tum', 'Word tumbler', '$40', 'Keeps it cold, keeps it bold'),
   ucItem('tote', 'Word tote', '$32.50', 'Church bag, market bag, everyday bag'),
   {t:'Church & group orders', price:'group pricing', note:'12+ of the same item: crewnecks $50, tees $32.50, hoodies $67.50. 24+ even less.', imgs:[IMG+'g_rack.webp', IMG+'g_hang.webp', IMG+'g_flat.webp'], link: BASE + '/group/', kind:'group'},
   {t:'FREE: 7-Day Declaration Journal', price:'free', note:'7 words, 7 KJV verses, 7 declarations. 18 pages. Code FAITH10 inside.', imgs:[COVER('fb00000000a1')], link: BASE + '/#freeBook', kind:'free'},
   {t:'$6.99: Kings Don\'t Quit — 30 Declarations', price:'$6.99', note:'30 mornings for men who lead. Code KING15 inside.', imgs:[COVER('fb00000000a2')], link: BUY('fb00000000a2'), kind:'ebook'}
  ]},
 swyw: {name:'Say What You Want', short:'Say What You Want', mark:'🧵', handle:'@saywhatyouwanttees', site:'urbancanvasapparelco.com/say-what-you-want', link: BASE + '/say-what-you-want/',
  color:'#C9A24E', ink:'#0F0E0D', tag:'Say what you want to say. Wear it proud.',
  phrases:['Your words. Your shirt.','Pressed by hand in Florida','One shirt or fifty','Say it. Wear it.'],
  hashtags:['#SayWhatYouWant','#CustomTees','#CustomShirts','#FamilyReunionShirts','#ChurchTees','#TeamShirts','#FloridaMade','#PressedByHand','#SmallBusiness','#BirthdayShirts','#MatchingShirts'],
  offers:[
   {t:'Custom tee: your words', price:'$35.50', note:'Type it, pick the color, we press it', imgs:['black','gray','white'].map(function(c){ return IMG + 'photo_tee_' + c + '_YOURWORD.webp'; }), link: BASE + '/say-what-you-want/#order', kind:'product'},
   {t:'Custom hoodie', price:'$73.50', note:'Heavyweight hoodie with your saying', imgs:['black','gray','white'].map(function(c){ return IMG + 'photo_hood_' + c + '_YOURWORD.webp'; }), link: BASE + '/say-what-you-want/#order', kind:'product'},
   {t:'Family reunion & group shirts', price:'group pricing', note:'12+ tees $32.50 each, 24+ $30.50. Mixed sizes count together.', imgs:[IMG+'g_rack.webp', IMG+'g_hang.webp', IMG+'photo_gray_YOURWORD.webp'], link: BASE + '/say-what-you-want/#order', kind:'group'},
   {t:'Mugs, tumblers & totes with your words', price:'from $32.50', note:'Gifts that say exactly what you mean', imgs:[IMG+'photo_mug_white_YOURWORD.webp', IMG+'photo_tum_black_YOURWORD.webp', IMG+'photo_tote_gray_YOURWORD.webp'], link: BASE + '/say-what-you-want/#order', kind:'product'},
   {t:'FREE: 101 Sayings That Sell on a Shirt', price:'free', note:'Steal a line or spark your own. 14 pages. Code SAY5 inside.', imgs:[COVER('fb00000000a3')], link: BASE + '/say-what-you-want/#freeBook', kind:'free'},
   {t:'$6.99: The Shirt Slogan Formula', price:'$6.99', note:'Write a shirt that sells in 24 pages. Code SLOGAN10.', imgs:[COVER('fb00000000a4')], link: BUY('fb00000000a4'), kind:'ebook'}
  ]},
 dv: {name:'DigiVault Creatives', short:'DigiVault', mark:'📘', handle:'@digivaultcreatives', site:'digivault-creatives.com', link:'https://digivault-creatives.com/',
  color:'#C9A24E', ink:'#0F0E0D', tag:'Stop guessing. Follow the Blueprint.',
  phrases:['Excellence Is A Habit','Stop guessing. Follow the Blueprint.','Seven programs. One Academy.','Look inside first.'],
  hashtags:['#DigiVaultCreatives','#Blueprint','#AIIncome','#SideHustle','#DigitalProducts','#Ebook','#SelfImprovement','#FinancialFreedom','#Wellness','#ExcellenceIsAHabit','#DrRobertDGraham'],
  offers:[
   {t:'The Complete Vault — all 7 programs', price:'$97', note:'Every book, workbook, 30-day challenge and journal', imgs:[BASE+'/digivault/assets/look-aiincome-8.jpg', BASE+'/digivault/assets/look-financial-8.jpg', BASE+'/digivault/assets/look-confidence-8.jpg'], link:'https://digivault-creatives.com/#bundle', kind:'bundle'},
   {t:'The AI Income Blueprint', price:'$37', note:'Your first paid AI project, step by step', imgs:[BASE+'/digivault/assets/look-aiincome-3.jpg', BASE+'/digivault/assets/look-aiincome-5.jpg'], link:'https://digivault-creatives.com/#programs', kind:'product'},
   {t:'Financial Security After 50', price:'$37', note:'A calm plan for the next 20 years', imgs:[BASE+'/digivault/assets/look-financial-3.jpg', BASE+'/digivault/assets/look-financial-5.jpg'], link:'https://digivault-creatives.com/#programs', kind:'product'},
   {t:'The Wellness Blueprint', price:'$27', note:'30 days, one habit at a time', imgs:[BASE+'/digivault/assets/look-wellness-3.jpg', BASE+'/digivault/assets/look-wellness-5.jpg'], link:'https://digivault-creatives.com/#programs', kind:'product'},
   {t:'The Fasting Blueprint', price:'$27', note:'Faith, focus and a clear plan', imgs:[BASE+'/digivault/assets/look-fasting-3.jpg', BASE+'/digivault/assets/look-fasting-5.jpg'], link:'https://digivault-creatives.com/#programs', kind:'product'},
   {t:'The Confidence Blueprint', price:'$27', note:'Walk in, speak up, follow through', imgs:[BASE+'/digivault/assets/look-confidence-3.jpg', BASE+'/digivault/assets/look-confidence-5.jpg'], link:'https://digivault-creatives.com/#programs', kind:'product'},
   {t:'The Meaningful Life Blueprint', price:'$27', note:'Purpose you can act on this week', imgs:[BASE+'/digivault/assets/look-meaning-3.jpg', BASE+'/digivault/assets/look-meaning-5.jpg'], link:'https://digivault-creatives.com/#programs', kind:'product'},
   {t:'Pets & Wellness Blueprint', price:'$27', note:'Healthier pet, happier home', imgs:[BASE+'/digivault/assets/look-pets-3.jpg', BASE+'/digivault/assets/look-pets-5.jpg'], link:'https://digivault-creatives.com/#programs', kind:'product'},
   {t:'FREE: The AI Income Quick Start', price:'free', note:'The first steps to your first paid AI project', imgs:[COVER('d16a00000000')], link:'https://digivault-creatives.com/#free', kind:'free'},
   {t:'$6.99: 25 AI Prompts That Make Money This Week', price:'$6.99', note:'Copy, paste, get paid', imgs:[COVER('fb00000000a5')], link: BUY('fb00000000a5'), kind:'ebook'}
  ]},
 academy: {name:'The Blueprint Academy', short:'Blueprint Academy', mark:'🎓', handle:'@theblueprintacademy', site:'urbancanvasapparelco.com/academy', link: BASE + '/academy/',
  color:'#C9A24E', ink:'#0F0E0D', tag:'Premium. Practical. Beginner-friendly.',
  phrases:['Helping People Help Themselves','Live the Blueprint','Progress Over Perfection','Excellence Is A Habit'],
  hashtags:['#BlueprintAcademy','#LearnAI','#AIForBeginners','#AIIncome','#OnlineCourse','#SideHustle','#Entrepreneur','#HelpingPeopleHelpThemselves','#DrRobertDGraham','#Over50Entrepreneur'],
  offers:[
   {t:'Academy membership', price:'$27/month', note:'Every course, worksheets, community, new lessons monthly. Cancel anytime.', imgs:[COVER('d16a00000000'), BASE+'/digivault/assets/look-aiincome-8.jpg'], link: BASE + '/academy/#join', kind:'product'},
   {t:'FREE: The AI Income Quick Start', price:'free', note:'3 services you can sell by Friday. No tech skills.', imgs:[COVER('d16a00000000')], link: BASE + '/academy/#freeBook', kind:'free'},
   {t:'$6.99: 25 AI Prompts That Make Money This Week', price:'$6.99', note:'Ready to run. 30 pages.', imgs:[COVER('fb00000000a5')], link: BUY('fb00000000a5'), kind:'ebook'}
  ]},
 ggfg: {name:'Grahams Global Fundraising Group', short:'GGFG', mark:'🤝', handle:'@grahamsglobalfundraising', site:'grahamsglobalfundraisinggroup.com', link:'https://grahamsglobalfundraisinggroup.com/',
  color:'#D4AF37', ink:'#0D1F2D', tag:'Helping People Help Themselves',
  phrases:['No upfront cost. Zero risk.','We only succeed when you do.','Helping People Help Themselves','Raise more for your mission. We handle the work.'],
  hashtags:['#Fundraising','#ChurchFundraiser','#SchoolFundraiser','#TeamFundraiser','#Nonprofit','#PTA','#YouthMinistry','#HelpingPeopleHelpThemselves','#CentralFlorida','#GGFG','#ZeroRiskFundraiser'],
  offers:[
   {t:'Zero-risk apparel fundraiser', price:'$0 to start', note:'Custom design, online ordering page, flyers, printing, packing, delivery. Your group earns on every item.', imgs:[IMG+'g_rack.webp', IMG+'g_hang.webp', IMG+'set_black_CHOSEN.webp'], link:'https://grahamsglobalfundraisinggroup.com/#start', kind:'service'},
   {t:'Book a 15-minute call', price:'free', note:'Pastors, principals, coaches: 15 minutes, no pressure', imgs:[IMG+'g_flat.webp'], link:'https://calendly.com/robert-graham1671', kind:'service'},
   {t:'FREE: The Zero-Risk Fundraiser Playbook', price:'free', note:'The math, the 21-day plan, 3 scripts. 16 pages.', imgs:[COVER('fb00000000a6')], link:'https://grahamsglobalfundraisinggroup.com/#freeBook', kind:'free'},
   {t:'$6.99: The 14-Day Fundraiser Countdown', price:'$6.99', note:'Day-by-day plan with an owner for every step', imgs:[COVER('fb00000000a7')], link: BUY('fb00000000a7'), kind:'ebook'}
  ]},
 gpts: {name:'Grahams Pristine Transportation', short:'Pristine Drive', mark:'🚘', handle:'@pristinedrive', site:'pristinedrive.online', link:'https://pristinedrive.online/',
  color:'#C9A24E', ink:'#0F0E0D', tag:'Everyday rides, elevated.',
  phrases:['One driver. One vehicle. One standard.','Flight tracked. Curb ready.','No surge. No guessing.','Arrive elevated.'],
  hashtags:['#PristineDrive','#OrlandoAirport','#MCO','#AirportTransfer','#BlackCarService','#CentralFlorida','#Davenport','#Kissimmee','#Disney','#PrivateDriver','#Chauffeur','#GPTS'],
  offers:[
   {t:'Airport transfer (1–4 passengers)', price:'$130', note:'Meet and greet, flight tracking included', imgs:[], link:'https://pristinedrive.online/#book', kind:'service'},
   {t:'Airport transfer, group (5–6)', price:'$160', note:'Full-size comfort for the whole party', imgs:[], link:'https://pristinedrive.online/#book', kind:'service'},
   {t:'Point-to-point ride', price:'$95', note:'Local rides across Central Florida, door to door', imgs:[], link:'https://pristinedrive.online/#book', kind:'service'},
   {t:'Hourly charter', price:'ask', note:'Weddings, events, corporate travel, as-directed', imgs:[], link:'https://executiveairporttransportationservices.online/', kind:'service'},
   {t:'FREE: The Road Warrior Quick Start (for drivers)', price:'free', note:'7 moves that turn Uber, Lyft and delivery into real profit. Code ROAD10 inside.', imgs:[COVER('fb00000000a8')], link:'https://pristinedrive.online/#freeBook', kind:'free'},
   {t:'$6.99: The Road Warrior Profit Playbook', price:'$6.99', note:'From driver to owner. 29 pages. Code ROAD15.', imgs:[COVER('fb00000000a9')], link: BUY('fb00000000a9'), kind:'ebook'}
  ]}
};
var ORDER = ['uc','swyw','dv','academy','ggfg','gpts'];

/* ---------- copy engine ---------- */
var ANGLES = [
 ['hook','🪝 Hook'], ['benefit','✅ Benefit'], ['story','📖 Story'], ['urgency','⏰ Urgency'], ['question','💬 Engagement'], ['faith','🙏 Faith'], ['proof','🏆 Proof'], ['freebie','🎁 Free gift']
];
function T(brand, o, seed){
  var b = B[brand], w = pick(WORDS, seed), v = VERSE[w], ph = pick(b.phrases, seed), price = o.price, free = o.kind === 'free';
  var name = o.t.replace(/^(FREE|\$6\.99): /, ''), link = o.link;
  var city = 'Davenport, FL';
  var lines = {
   hook: {
    uc: ['One word across your back. Scripture right beneath it.', name + ' · ' + price + '. Pressed by hand in ' + city + '.', 'Add a hat, mug or tumbler to any top and save.'],
    swyw: ['Say what you want. Wear it proud.', name + ' · ' + price + '. Your words, your colors, pressed by hand.', 'One shirt or fifty.'],
    dv: ['Stop guessing. Follow the Blueprint.', name + ' · ' + price + '. ' + o.note + '.', 'Instant download.'],
    academy: ['Watching AI tutorials is not a plan. This is.', name + ' · ' + price + '. ' + o.note, ''],
    ggfg: ['Your next fundraiser shouldn\'t cost you a dime to start.', name + ': ' + o.note, 'No upfront cost. Zero risk. We only succeed when you do.'],
    gpts: ['Your ride is already waiting.', name + ' · ' + price + '. ' + o.note + '.', 'No surge. No guessing. Call or text ' + PHONE + '.']
   },
   benefit: {
    uc: ['Here is what you get with the ' + name + ':', '• ' + o.note + '\n• Your word (' + w + ', ' + v + ') or write your own\n• Pressed by hand in ' + city + ', ships in 1–2 business days', price + '.'],
    swyw: ['What you get:', '• ' + o.note + '\n• Any color, any size S–5XL\n• Pressed by hand in Florida, ships fast', price + '.'],
    dv: ['Inside ' + name + ':', '• ' + o.note + '\n• Workbook pages you actually fill in\n• Download it the second you pay', price + '.'],
    academy: ['Membership means:', '• Every course in the Academy\n• Printable worksheets for each lesson\n• Community with Dr. Robert D. Graham\n• Cancel anytime', price + '.'],
    ggfg: ['Here is what GGFG does for your group:', '• Custom design\n• Online ordering page\n• Flyers and social posts\n• Printing, packing and delivery', 'Cost to your organization: $0.'],
    gpts: ['The ' + name + ':', '• ' + o.note + '\n• One driver, one vehicle, no shared rides\n• Licensed and insured, flight tracking included', price + '. Book at ' + b.site + '.']
   },
   story: {
    uc: ['I started pressing shirts in my garage in ' + city + ' with one rule: every piece carries the Truth.', 'The ' + name + ' is still made the same way. One word on the back. The verse beneath it. By hand.', ph + '.'],
    swyw: ['Somebody asked me, "Can you put anything on a shirt?"', 'Yes. Your family reunion, your team, your business, your inside joke. Pressed by hand, one at a time.', 'That is what ' + b.name + ' is.'],
    dv: ['I did not write these programs from theory. I wrote them from the years it took me to learn it the hard way.', name + ' is the shortcut I wish somebody handed me.', ph],
    academy: ['At 55 I built a portfolio of businesses with AI as my staff.', 'The Blueprint Academy is me handing you the exact playbooks, in plain English, for beginners.', ph + '.'],
    ggfg: ['Every pastor and coach I talk to says the same thing: "We need the money, we do not have the time."', 'So GGFG runs the whole fundraiser for you. You keep the time. Your group keeps the profit.', 'Helping People Help Themselves.'],
    gpts: ['One driver. One vehicle. One standard.', 'That is how Grahams Pristine Transportation started and how every ride still runs. The ' + name + ' is ' + price + '.', 'Arrive elevated.']
   },
   urgency: {
    uc: ['Christmas orders close December 12.', name + ' · ' + price + '. Pressed by hand, so the queue fills first come, first served.', 'Order this week → ' + b.site],
    swyw: ['Reunion, game day, church event coming up?', 'Custom ' + name.toLowerCase() + ' ship in 1–2 business days after proof approval. ' + price + '.', 'Send your words today → ' + b.site],
    dv: ['Today is the best day to stop guessing.', name + ' · ' + price + '. Download it in the next 2 minutes.', '→ ' + b.site],
    academy: ['New lessons drop monthly. Join this month and you are in for all of them.', name + ' · ' + price, '→ ' + b.site],
    ggfg: ['Holiday fundraisers need to launch NOW to deliver before Christmas.', 'GGFG can have your ordering page live this week. No upfront cost.', 'Book a 15-minute call → calendly.com/robert-graham1671'],
    gpts: ['Flying out this week?', 'Lock in the ' + name + ' at ' + price + ' now. Flight tracked, curb ready.', 'Book → ' + b.site + ' · ' + PHONE]
   },
   question: {
    uc: ['Black, gray or white?', 'Which color would you wear ' + w + ' on? Drop your answer below. 👇', 'Then go build yours → ' + b.site],
    swyw: ['Finish this sentence: "If I had a shirt, it would say ____."', 'Best answer gets pressed. Comment below. 👇', b.site],
    dv: ['Be honest: which one do you need first?', '💰 AI Income · 🏦 Financial Security · 🌿 Wellness · 🙏 Fasting · 💪 Confidence · 🧭 Meaning', 'Comment the emoji. I will point you to the right Blueprint.'],
    academy: ['What is stopping you from making your first $500 with AI?', 'A) I don\'t know where to start  B) No time  C) Tech scares me  D) Nobody showed me', 'Comment the letter. I built the Academy for every one of these.'],
    ggfg: ['Pastors, principals, coaches: what is your fundraising goal this season?', '$2,500? $5,000? $10,000? Comment the number and I will tell you exactly how many supporters you need.', 'No upfront cost. Zero risk.'],
    gpts: ['Early flight people: what time is "too early"?', '4 AM pickups are my normal. Flight tracked, curb ready, ' + price + '.', 'Tag the friend who is always late to the airport. ✈️']
   },
   faith: {
    uc: [w + '. ' + v + '.', 'Wear it on your back so you remember it in your heart. The ' + name + ', ' + price + '.', ph + '.'],
    swyw: ['Your words carry weight. Put them where people can read them.', name + ' · ' + price + '.', 'Say it. Wear it.'],
    dv: ['"Write the vision; make it plain." Habakkuk 2:2', 'That is the whole idea behind ' + name + '. A plan you can actually follow. ' + price + '.', ph],
    academy: ['Faith without works is dead. So is a dream without a plan.', 'The Academy is the plan. ' + price + '.', ph + '.'],
    ggfg: ['Your mission deserves funding without the stress.', 'GGFG runs the fundraiser, your church keeps the focus on the work God gave you.', 'Helping People Help Themselves.'],
    gpts: ['Excellence Proven Since 1/6/1971.', 'Every ride, same standard: on time, clean vehicle, calm driver. ' + name + ' · ' + price + '.', 'Built By Faith.']
   },
   proof: {
    uc: ['Pressed by hand. Checked twice. Shipped in 1–2 business days.', 'That is why churches and groups keep coming back for the ' + name + '. ' + price + '.', 'Reviews on the site → ' + b.site],
    swyw: ['Real shirts, real people, real words.', name + ' · ' + price + '. Proof photo before we press. Reprint if we miss.', b.site],
    dv: ['Seven programs. Complete books, workbooks and 30-day challenges. Not a 9-page PDF.', name + ' · ' + price + '. Look inside first on the site.', b.site],
    academy: ['Six modules, a final exam and a certificate of completion.', 'Built by Dr. Robert D. Graham, D.H.L. ' + price + '.', b.site],
    ggfg: ['Churches, schools, nonprofits and teams across Central Florida.', 'Custom design, ordering page, printing, delivery, all handled. Cost to the group: $0.', 'Ask for a reference call.'],
    gpts: ['Licensed. Insured. Flight tracked. Kia Telluride X-Line Prestige.', name + ' · ' + price + '.', 'Book → ' + b.site]
   },
   freebie: {
    uc: ['FREE today: the 7-Day Declaration Journal.', '7 words, 7 KJV verses, 7 declarations you say out loud. Plus a 10% code for the shirt that matches your word.', 'Join the list → ' + b.site],
    swyw: ['FREE: 101 Sayings That Sell on a Shirt.', 'Steal a line or spark your own. Plus $5 off your first custom tee inside.', 'Grab it → ' + b.site],
    dv: ['FREE: The AI Income Quick Start.', 'The first steps to your first paid AI project. Then the $27 Blueprints when you are ready.', 'Download → ' + b.site],
    academy: ['FREE: The AI Income Quick Start.', '3 services you can sell by Friday. No tech skills. Instant PDF.', '→ ' + b.site],
    ggfg: ['FREE for leaders: The Zero-Risk Fundraiser Playbook.', 'The real math, the 21-day plan, and 3 scripts your team can read word for word.', 'Download → ' + b.site],
    gpts: ['Drive for Uber, Lyft or DoorDash? FREE: The Road Warrior Quick Start.', 'Know your daily floor in 5 minutes. Kill the 3 costs eating your pay. Plus 10% off with ROAD10.', '→ ' + b.site]
   }
  };
  return lines;
}
function build(brand, oi, angle, seed){
  var b = B[brand], o = b.offers[oi], L = T(brand, o, seed)[angle][brand];
  var tags = b.hashtags.slice(); var pickTags = []; for (var i = 0; i < 9; i++) pickTags.push(tags[(seed + i * 3) % tags.length]);
  pickTags = pickTags.filter(function(v, i, s){ return s.indexOf(v) === i; });
  var fb = L[0] + '\n\n' + L[1] + (L[2] ? '\n\n' + L[2] : '') + (/http|\.com|\.online/.test(L[1] + L[2]) ? '' : '\n\n→ ' + b.site);
  var ig = L[0] + '\n\n' + L[1].replace(/\n•/g, '\n•') + (L[2] ? '\n\n' + L[2].replace(/→ .*$/, 'Link in bio.') : '') + '\n.\n.\n' + pickTags.join(' ');
  var reel = 'HOOK (first 2 seconds): "' + L[0].replace(/\.$/, '') + '"\nSHOW: ' + (o.kind === 'free' || o.kind === 'ebook' ? 'the cover, then flip 3 pages on screen' : o.kind === 'service' ? 'the vehicle door opening, then the road' : 'the press lifting, then the ' + o.t.toLowerCase() + ' on a hanger') + '\nSAY: "' + L[1].split('\n')[0].replace(/^• /, '') + '"\nEND CARD: "' + (L[2] || b.tag) + '" + ' + b.site;
  var story = L[0] + '\n' + (o.price === 'free' ? 'FREE · tap the link' : o.price + ' · tap the link') + '\n' + b.site;
  var head = L[0].replace(/\.$/, '');
  return {fb: fb, ig: ig, reel: reel, story: story, head: head, tags: pickTags, o: o, b: b};
}

/* ---------- state ---------- */
var S = {brand: 'uc', oi: 0, angle: 'hook', seed: 0, imgi: 0, custom: null, size: 'sq', log: [], plan: {}, view: 'make'};
try { S.log = JSON.parse(localStorage.getItem('ttPostsLog') || '[]'); S.plan = JSON.parse(localStorage.getItem('ttPostsPlan') || '{}'); } catch(e){}
function save(){ try { localStorage.setItem('ttPostsLog', JSON.stringify(S.log.slice(-500))); localStorage.setItem('ttPostsPlan', JSON.stringify(S.plan)); } catch(e){} }
function curImg(){ var o = B[S.brand].offers[S.oi]; if (S.custom) return S.custom; return o.imgs.length ? o.imgs[S.imgi % o.imgs.length] : ''; }

/* ---------- image card (1080×1080 or 1080×1920) ---------- */
function fonts(){ if (window.__ttPostFonts) return window.__ttPostFonts; window.__ttPostFonts = fetch('/index.html', {cache: 'force-cache'}).then(function(r){ return r.text(); }).then(function(t){ var css = ''; ['TTAnton', 'TTCinzel'].forEach(function(f){ var k = t.indexOf("@font-face{font-family:'" + f + "'"); if (k > -1){ var e = t.indexOf('}', t.indexOf("format('woff2')", k)); css += t.slice(k, e + 1); } }); var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st); return document.fonts && document.fonts.load ? Promise.all([document.fonts.load('100px TTAnton'), document.fonts.load('700 40px TTCinzel')]) : null; }).catch(function(){}); return window.__ttPostFonts; }
function loadImg(src){ return new Promise(function(res){ if (!src) return res(null); var i = new Image(); i.crossOrigin = 'anonymous'; i.onload = function(){ res(i); }; i.onerror = function(){ res(null); }; i.src = src + (src.indexOf('data:') === 0 ? '' : (src.indexOf('?') > -1 ? '&' : '?') + 'cc=1'); }); }
function wrapText(g, text, maxW){ var w = String(text || '').split(/\s+/), lines = [], cur = ''; w.forEach(function(x){ var t = cur ? cur + ' ' + x : x; if (g.measureText(t).width > maxW && cur){ lines.push(cur); cur = x; } else cur = t; }); if (cur) lines.push(cur); return lines; }
function card(P, size){
  var W = 1080, H = size === 'story' ? 1920 : 1080, c = document.createElement('canvas'); c.width = W; c.height = H; var g = c.getContext('2d');
  var b = P.b, ink = b.ink, gold = b.color;
  return Promise.all([fonts(), loadImg(curImg())]).then(function(r){
    var im = r[1];
    g.fillStyle = ink; g.fillRect(0, 0, W, H);
    if (im){ var ph = size === 'story' ? 1180 : 760, s = Math.max(W / im.width, ph / im.height), iw = im.width * s, ih = im.height * s; g.drawImage(im, (W - iw) / 2, (ph - ih) / 2, iw, ih);
      var gr = g.createLinearGradient(0, ph - 360, 0, ph + 10); gr.addColorStop(0, 'rgba(15,14,13,0)'); gr.addColorStop(1, ink); g.fillStyle = gr; g.fillRect(0, ph - 360, W, 370); }
    else { for (var i = 0; i < 40; i++){ g.fillStyle = 'rgba(201,162,78,' + (0.03 + (i % 3) * 0.02) + ')'; g.fillRect(0, i * (H / 40), W, H / 80); } }
    var top = size === 'story' ? 1180 : 760;
    g.fillStyle = gold; g.fillRect(0, top, W, 8);
    g.textAlign = 'left'; g.fillStyle = gold; g.font = '700 30px TTCinzel, Georgia, serif'; g.fillText(b.name.toUpperCase(), 60, top + 70);
    g.fillStyle = '#F3ECDF'; var fs = size === 'story' ? 92 : 78; g.font = fs + 'px TTAnton, Impact, sans-serif';
    var lines = wrapText(g, P.head.toUpperCase(), W - 120).slice(0, 3); lines.forEach(function(l, i){ g.fillText(l, 60, top + 170 + i * (fs + 8)); });
    var y = top + 170 + lines.length * (fs + 8) + 30;
    g.fillStyle = gold; g.font = '700 40px system-ui, Arial, sans-serif'; var pr = P.o.price === 'free' ? 'FREE' : P.o.price; g.fillText(pr + '  ·  ' + P.o.t.replace(/^(FREE|\$6\.99): /, ''), 60, y);
    g.fillStyle = '#BDB3A3'; g.font = '600 34px system-ui, Arial, sans-serif'; g.fillText(b.site, 60, H - 70);
    g.textAlign = 'right'; g.fillStyle = gold; g.font = '700 26px TTCinzel, Georgia, serif'; g.fillText('EXCELLENCE PROVEN SINCE 1/6/1971', W - 60, H - 70);
    return c;
  });
}

/* ---------- UI ---------- */
var CSS = '<style>' +
'#pm{max-width:1180px;margin:0 auto}.pm-hero{background:radial-gradient(120% 140% at 0% 0%,#3a2e22 0%,#1B1714 55%,#120f0c 100%);color:#F5EBDA;border-radius:20px;padding:22px 26px;border:1px solid rgba(201,162,78,.55);margin-bottom:14px;display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;align-items:center}' +
'.pm-hero h1{margin:4px 0 2px;font-size:1.7rem;color:#fff}.pm-hero p{margin:0;color:#E8DCC6}.pm-eye{font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:#C9A24E;font-weight:800}' +
'.pm-stat{display:flex;gap:10px}.pm-stat div{background:rgba(255,255,255,.06);border:1px solid rgba(201,162,78,.4);border-radius:12px;padding:8px 14px;text-align:center}.pm-stat b{display:block;font-size:1.4rem;color:#E3C57F}.pm-stat span{font-size:11px;color:#D9C9A8;text-transform:uppercase;letter-spacing:.08em}' +
'.pm-views{display:flex;gap:8px;margin-bottom:12px;flex-wrap:wrap}.pm-views button{border:2px solid #C9A24E;background:#fff;border-radius:999px;padding:9px 16px;font-weight:800;cursor:pointer}.pm-views button[aria-pressed=true]{background:#C9A24E;color:#14110d}' +
'.pm-brands{display:grid;grid-template-columns:repeat(6,1fr);gap:8px;margin-bottom:12px}@media(max-width:900px){.pm-brands{grid-template-columns:repeat(3,1fr)}}' +
'.pm-brand{border:2px solid #eadfcc;background:#fff;border-radius:14px;padding:10px 8px;cursor:pointer;text-align:center;font-weight:800;font-size:13px;line-height:1.2}.pm-brand span{display:block;font-size:22px;margin-bottom:4px}.pm-brand[aria-pressed=true]{border-color:#C9A24E;background:#FFF7E3;box-shadow:0 6px 16px -8px rgba(27,23,20,.35)}' +
'.pm-row{display:grid;grid-template-columns:1.1fr .9fr;gap:14px}@media(max-width:900px){.pm-row{grid-template-columns:1fr}}' +
'.pm-card{background:#fff;border:1px solid #eadfcc;border-radius:16px;padding:14px 16px;box-shadow:0 2px 8px rgba(27,23,20,.05)}.pm-card h2{font-size:1rem;margin:0 0 8px}' +
'.pm-offers{display:flex;flex-direction:column;gap:6px;max-height:330px;overflow:auto}.pm-offer{display:flex;gap:10px;align-items:center;border:1.5px solid #eee5d6;border-radius:12px;padding:8px;cursor:pointer;background:#FBF7EF;text-align:left}.pm-offer[aria-pressed=true]{border-color:#C9A24E;background:#FFF7E3}.pm-offer img{width:52px;height:52px;object-fit:cover;border-radius:8px;background:#1B1714;flex:none}.pm-offer b{display:block;font-size:14px}.pm-offer small{color:#6b6157}.pm-offer em{margin-left:auto;font-style:normal;font-weight:800;color:#8a6a24;white-space:nowrap}' +
'.pm-angles{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}.pm-angles button{border:1.5px solid #eadfcc;background:#fff;border-radius:999px;padding:7px 12px;font-weight:700;cursor:pointer;font-size:13px}.pm-angles button[aria-pressed=true]{background:#1B1714;color:#F5EBDA;border-color:#1B1714}' +
'.pm-out{display:grid;gap:10px}.pm-box{border:1px solid #eadfcc;border-radius:12px;overflow:hidden}.pm-bh{display:flex;justify-content:space-between;align-items:center;background:#FBF6EE;padding:7px 10px;font-weight:800;font-size:13px}.pm-bh span{color:#8a7f72;font-weight:600;font-size:12px}.pm-box textarea{width:100%;border:0;padding:10px;font:14px/1.45 system-ui,sans-serif;min-height:120px;resize:vertical;background:#fff;color:#1B1714}' +
'.pm-btn{border:1.5px solid #8F6E25;background:#C9A24E;color:#1B1714;border-radius:999px;padding:8px 14px;font-weight:800;cursor:pointer;font-size:13px}.pm-btn.ghost{background:#fff;border-color:#C9A24E;color:#6b5420}.pm-btn.dark{background:#1B1714;color:#F5EBDA;border-color:#1B1714}.pm-btn.fb{background:#1877F2;border-color:#145db8;color:#fff}.pm-btn.ig{background:linear-gradient(45deg,#F58529,#DD2A7B,#8134AF);border-color:#8134AF;color:#fff}' +
'.pm-img{position:relative;background:#1B1714;border-radius:12px;overflow:hidden;aspect-ratio:1/1;display:grid;place-items:center}.pm-img canvas,.pm-img img{width:100%;height:100%;object-fit:cover;display:block}.pm-img.story{aspect-ratio:9/16;max-height:520px}' +
'.pm-thumbs{display:flex;gap:6px;overflow:auto;padding:6px 0}.pm-thumbs img{width:54px;height:54px;object-fit:cover;border-radius:8px;border:2px solid transparent;cursor:pointer;background:#1B1714}.pm-thumbs img[aria-pressed=true]{border-color:#C9A24E}' +
'.pm-acts{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}.pm-note{font-size:12.5px;color:#6b6157;margin-top:8px}' +
'.pm-plan{display:grid;grid-template-columns:repeat(7,1fr);gap:8px}@media(max-width:900px){.pm-plan{grid-template-columns:1fr}}.pm-day{background:#fff;border:1px solid #eadfcc;border-radius:14px;padding:10px}.pm-day h3{margin:0 0 6px;font-size:14px}.pm-slot{display:flex;gap:8px;align-items:flex-start;border-top:1px solid #f2ebdf;padding:8px 0;font-size:13px}.pm-slot input{margin-top:3px}.pm-slot b{display:block}.pm-slot button{margin-top:4px}' +
'.pm-log{width:100%;font-size:13px;border-collapse:collapse}.pm-log td,.pm-log th{text-align:left;padding:6px 8px;border-bottom:1px solid #f2ebdf}' +
'.pm-toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#1B1714;color:#F5EBDA;padding:12px 18px;border-radius:999px;font-weight:800;z-index:9999;box-shadow:0 10px 30px rgba(0,0,0,.35)}' +
'</style>';

function toast(t){ var d = document.createElement('div'); d.className = 'pm-toast'; d.textContent = t; document.body.appendChild(d); setTimeout(function(){ d.remove(); }, 1800); }
function copy(text){ return navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(text).then(function(){ toast('Copied ✓'); }) : (function(){ var ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); toast('Copied ✓'); return Promise.resolve(); })(); }
function streak(){ var days = {}; S.log.forEach(function(l){ days[l.day] = 1; }); var n = 0, d = new Date(); for (;;){ var k = d.toISOString().slice(0, 10); if (!days[k]) break; n++; d.setDate(d.getDate() - 1); } return n; }
function today(){ return new Date().toISOString().slice(0, 10); }
function weekPlan(){
  var days = [], d = new Date(), rot = ['uc','gpts','ggfg','dv','swyw','academy','uc'];
  var ang = ['hook','freebie','question','benefit','story','urgency','proof'];
  for (var i = 0; i < 7; i++){ var x = new Date(d); x.setDate(d.getDate() + i); var k = x.toISOString().slice(0, 10);
    var b1 = rot[i % rot.length], b2 = rot[(i + 3) % rot.length];
    days.push({day: k, label: x.toLocaleDateString('en-US', {weekday: 'short', month: 'short', day: 'numeric'}), slots: [
      {t: '8 AM', brand: b1, oi: i % B[b1].offers.length, angle: ang[i % ang.length]},
      {t: '7 PM', brand: b2, oi: (i + 1) % B[b2].offers.length, angle: 'question'}
    ]}); }
  return days;
}

function page(){
  var b = B[S.brand], P = build(S.brand, S.oi, S.angle, S.seed);
  var h = CSS + '<div id="pm">';
  h += '<div class="pm-hero"><div><div class="pm-eye">📣 The Post Machine</div><h1>Post at the drop of a dime.</h1><p>Pick a brand, pick the offer, tap <b>Copy</b> or <b>Share</b>. Real photos only. Nothing posts by itself.</p></div>' +
       '<div class="pm-stat"><div><b>' + S.log.filter(function(l){ return l.day === today(); }).length + '</b><span>posted today</span></div><div><b>' + streak() + '</b><span>day streak</span></div><div><b>' + S.log.length + '</b><span>all time</span></div></div></div>';
  h += '<div class="pm-views">' + [['make','✍️ Make a post'],['plan','📅 This week'],['log','🧾 Posted log'],['accounts','🔗 Accounts']].map(function(v){ return '<button type="button" data-view="' + v[0] + '" aria-pressed="' + (S.view === v[0]) + '">' + v[1] + '</button>'; }).join('') + '</div>';
  if (S.view === 'make'){
    h += '<div class="pm-brands">' + ORDER.map(function(k){ return '<button type="button" class="pm-brand" data-brand="' + k + '" aria-pressed="' + (S.brand === k) + '"><span>' + B[k].mark + '</span>' + esc(B[k].short) + '</button>'; }).join('') + '</div>';
    h += '<div class="pm-row"><div>';
    h += '<div class="pm-card"><h2>1. What are we pushing?</h2><div class="pm-offers">' + b.offers.map(function(o, i){ return '<button type="button" class="pm-offer" data-oi="' + i + '" aria-pressed="' + (S.oi === i) + '">' + (o.imgs[0] ? '<img src="' + esc(o.imgs[0]) + '" alt="">' : '<span style="width:52px;height:52px;border-radius:8px;background:#1B1714;color:#C9A24E;display:grid;place-items:center;font-size:22px;flex:none">' + b.mark + '</span>') + '<span><b>' + esc(o.t) + '</b><small>' + esc(o.note) + '</small></span><em>' + esc(o.price) + '</em></button>'; }).join('') + '</div></div>';
    h += '<div class="pm-card" style="margin-top:12px"><h2>2. Angle</h2><div class="pm-angles">' + ANGLES.map(function(a){ return '<button type="button" data-angle="' + a[0] + '" aria-pressed="' + (S.angle === a[0]) + '">' + a[1] + '</button>'; }).join('') + '<button type="button" class="pm-btn ghost" data-remix="1">🔀 Remix</button></div>';
    h += '<div class="pm-out">' + [['fb','Facebook post', P.fb], ['ig','Instagram caption', P.ig], ['reel','Reel / TikTok script', P.reel], ['story','Story text', P.story]].map(function(x){ return '<div class="pm-box"><div class="pm-bh">' + x[1] + ' <span>' + x[2].length + ' chars</span><button type="button" class="pm-btn" data-copy="' + x[0] + '">Copy</button></div><textarea id="pmT_' + x[0] + '">' + esc(x[2]) + '</textarea></div>'; }).join('') + '</div></div>';
    h += '</div><div>';
    var im = curImg();
    h += '<div class="pm-card"><h2>3. Picture (real photo, branded)</h2><div class="pm-img' + (S.size === 'story' ? ' story' : '') + '" id="pmImg">' + (im ? '<img src="' + esc(im) + '" alt="">' : '<div style="color:#C9A24E;text-align:center;padding:30px"><div style="font-size:40px">' + b.mark + '</div>No photo on file for this one yet.<br>Tap <b>Use my photo</b> and pick a real one from your phone.</div>') + '</div>';
    h += '<div class="pm-thumbs">' + P.o.imgs.slice(0, 12).map(function(s, i){ return '<img src="' + esc(s) + '" data-imgi="' + i + '" aria-pressed="' + (!S.custom && S.imgi % Math.max(1, P.o.imgs.length) === i) + '" alt="">'; }).join('') + '</div>';
    h += '<div class="pm-acts"><label class="pm-btn ghost" style="cursor:pointer">📷 Use my photo<input type="file" accept="image/*" id="pmFile" hidden></label>' +
         '<button type="button" class="pm-btn ghost" data-size="sq" ' + (S.size === 'sq' ? 'style="background:#1B1714;color:#F5EBDA"' : '') + '>Square 1080</button><button type="button" class="pm-btn ghost" data-size="story" ' + (S.size === 'story' ? 'style="background:#1B1714;color:#F5EBDA"' : '') + '>Story 1080×1920</button>' +
         '<button type="button" class="pm-btn dark" id="pmMake">✨ Make branded card</button><button type="button" class="pm-btn ghost" id="pmDl" hidden>⬇ Download</button><button type="button" class="pm-btn ghost" id="pmRaw">⬇ Photo only</button></div>';
    h += '<div class="pm-acts"><button type="button" class="pm-btn fb" id="pmShareFb">📘 Share to Facebook</button><button type="button" class="pm-btn ig" id="pmShareIg">📸 Share to Instagram</button><button type="button" class="pm-btn" id="pmPosted">✅ I posted it</button></div>';
    h += '<div class="pm-note"><b>On your phone:</b> Share sends the picture + caption straight to the Facebook or Instagram app. <b>On a computer:</b> it copies the caption and opens the site; the picture downloads so you can attach it.</div>';
    h += '<div class="pm-note">Link for this post: <b>' + esc(P.o.link) + '</b> · Page: <b>' + esc(b.handle) + '</b></div></div>';
    h += '</div></div>';
  } else if (S.view === 'plan'){
    var W = weekPlan();
    h += '<div class="pm-card" style="margin-bottom:12px"><h2>This week: 2 posts a day, every brand, zero ad spend</h2><div class="pm-note">Morning = sell or give. Evening = an engagement question (comments are free reach). Tap <b>Open</b> to load it into the Post Machine, post it, then tick the box.</div></div>';
    h += '<div class="pm-plan">' + W.map(function(d){ return '<div class="pm-day"><h3>' + esc(d.label) + '</h3>' + d.slots.map(function(s, i){ var id = d.day + '_' + i, done = !!S.plan[id]; return '<div class="pm-slot"><input type="checkbox" data-plan="' + id + '"' + (done ? ' checked' : '') + '><div><b>' + s.t + ' · ' + esc(B[s.brand].short) + '</b>' + esc(B[s.brand].offers[s.oi].t) + '<br><span style="color:#8a6a24">' + esc(ANGLES.filter(function(a){ return a[0] === s.angle; })[0][1]) + '</span><br><button type="button" class="pm-btn ghost" data-open="' + s.brand + '|' + s.oi + '|' + s.angle + '">Open →</button></div></div>'; }).join('') + '</div>'; }).join('') + '</div>';
  } else if (S.view === 'log'){
    h += '<div class="pm-card"><h2>Posted log</h2>' + (S.log.length ? '<table class="pm-log"><tr><th>When</th><th>Brand</th><th>Offer</th><th>Angle</th><th>Where</th></tr>' + S.log.slice().reverse().slice(0, 100).map(function(l){ return '<tr><td>' + esc(l.at) + '</td><td>' + esc(B[l.brand] ? B[l.brand].short : l.brand) + '</td><td>' + esc(l.offer) + '</td><td>' + esc(l.angle) + '</td><td>' + esc(l.where || '') + '</td></tr>'; }).join('') + '</table><div class="pm-acts"><button type="button" class="pm-btn ghost" id="pmCsv">⬇ Export CSV</button></div>' : '<div class="pm-note">Nothing logged yet. Tap <b>I posted it</b> after each post and this fills in. Discipline Wins.</div>') + '</div>';
  } else {
    h += '<div class="pm-card"><h2>Accounts (one Facebook Page + one Instagram per brand)</h2><table class="pm-log"><tr><th>Brand</th><th>Handle</th><th>Site</th><th>Open</th></tr>' + ORDER.map(function(k){ var x = B[k]; return '<tr><td>' + x.mark + ' ' + esc(x.name) + '</td><td>' + esc(x.handle) + '</td><td>' + esc(x.site) + '</td><td><a href="https://www.facebook.com/' + esc(x.handle.slice(1)) + '" target="_blank" rel="noopener">Facebook</a> · <a href="https://www.instagram.com/' + esc(x.handle.slice(1)) + '/" target="_blank" rel="noopener">Instagram</a></td></tr>'; }).join('') + '</table>' +
         '<div class="pm-note">Set up order: facebook.com/pages/create → name, category, bio → add website + phone → profile photo (brand mark) + cover (real product photo). Then Instagram app → Add account → Create new (business) → same handle → link to the Page. Then connect both in Metricool.</div>' +
         '<div class="pm-acts"><a class="pm-btn fb" href="https://www.facebook.com/pages/create" target="_blank" rel="noopener">Create a Facebook Page</a><a class="pm-btn ig" href="https://www.instagram.com/accounts/emailsignup/" target="_blank" rel="noopener">Create an Instagram</a><a class="pm-btn ghost" href="https://app.metricool.com/brands/connections?blogId=7331796" target="_blank" rel="noopener">Connect in Metricool</a></div></div>';
  }
  h += '</div>';
  return h;
}

var lastCanvas = null;
function bind(){
  var r = $('pm'); if (!r) return;
  r.querySelectorAll('[data-view]').forEach(function(b){ b.onclick = function(){ S.view = b.dataset.view; rerender(); }; });
  r.querySelectorAll('[data-brand]').forEach(function(b){ b.onclick = function(){ S.brand = b.dataset.brand; S.oi = 0; S.imgi = 0; S.custom = null; lastCanvas = null; rerender(); }; });
  r.querySelectorAll('[data-oi]').forEach(function(b){ b.onclick = function(){ S.oi = +b.dataset.oi; S.imgi = 0; S.custom = null; lastCanvas = null; rerender(); }; });
  r.querySelectorAll('[data-angle]').forEach(function(b){ b.onclick = function(){ S.angle = b.dataset.angle; rerender(); }; });
  r.querySelectorAll('[data-remix]').forEach(function(b){ b.onclick = function(){ S.seed++; S.imgi++; rerender(); }; });
  r.querySelectorAll('[data-copy]').forEach(function(b){ b.onclick = function(){ copy($('pmT_' + b.dataset.copy).value); }; });
  r.querySelectorAll('[data-imgi]').forEach(function(i){ i.onclick = function(){ S.imgi = +i.dataset.imgi; S.custom = null; lastCanvas = null; rerender(); }; });
  r.querySelectorAll('[data-size]').forEach(function(b){ b.onclick = function(){ S.size = b.dataset.size; lastCanvas = null; rerender(); }; });
  r.querySelectorAll('[data-plan]').forEach(function(c){ c.onchange = function(){ S.plan[c.dataset.plan] = c.checked ? 1 : 0; save(); }; });
  r.querySelectorAll('[data-open]').forEach(function(b){ b.onclick = function(){ var p = b.dataset.open.split('|'); S.brand = p[0]; S.oi = +p[1]; S.angle = p[2]; S.view = 'make'; S.custom = null; lastCanvas = null; rerender(); window.scrollTo(0, 0); }; });
  var f = $('pmFile'); if (f) f.onchange = function(){ var fl = f.files && f.files[0]; if (!fl) return; var rd = new FileReader(); rd.onload = function(){ S.custom = rd.result; lastCanvas = null; rerender(); }; rd.readAsDataURL(fl); };
  function P(){ return build(S.brand, S.oi, S.angle, S.seed); }
  function makeCard(){ var box = $('pmImg'); box.innerHTML = '<div style="color:#C9A24E;padding:30px">Making your card…</div>'; return card(P(), S.size).then(function(c){ lastCanvas = c; box.innerHTML = ''; box.appendChild(c); var dl = $('pmDl'); if (dl) dl.hidden = false; return c; }); }
  if ($('pmMake')) $('pmMake').onclick = makeCard;
  if ($('pmDl')) $('pmDl').onclick = function(){ if (!lastCanvas) return; var a = document.createElement('a'); a.download = S.brand + '-' + S.size + '-' + Date.now() + '.png'; a.href = lastCanvas.toDataURL('image/png'); a.click(); };
  if ($('pmRaw')) $('pmRaw').onclick = function(){ var s = curImg(); if (!s) return toast('No photo for this offer yet'); var a = document.createElement('a'); a.href = s; a.download = s.split('/').pop().split('?')[0] || 'photo.jpg'; a.target = '_blank'; a.click(); };
  function share(where){
    var p = P(), text = where === 'ig' ? p.ig : p.fb; var url = where === 'ig' ? 'https://www.instagram.com/' : 'https://www.facebook.com/';
    var go = function(file){
      if (navigator.share){ var data = {text: text}; if (file && navigator.canShare && navigator.canShare({files: [file]})) data.files = [file];
        return navigator.share(data).then(function(){ logPost(where); }).catch(function(){ copy(text).then(function(){ window.open(url, '_blank'); }); }); }
      return copy(text).then(function(){ if (lastCanvas){ var a = document.createElement('a'); a.download = S.brand + '-' + Date.now() + '.png'; a.href = lastCanvas.toDataURL('image/png'); a.click(); } window.open(url, '_blank'); });
    };
    var ready = lastCanvas ? Promise.resolve(lastCanvas) : (curImg() ? makeCard() : Promise.resolve(null));
    ready.then(function(c){ if (!c) return go(null); c.toBlob(function(bl){ go(bl ? new File([bl], S.brand + '.png', {type: 'image/png'}) : null); }, 'image/png'); });
  }
  if ($('pmShareFb')) $('pmShareFb').onclick = function(){ share('fb'); };
  if ($('pmShareIg')) $('pmShareIg').onclick = function(){ share('ig'); };
  function logPost(where){ var p = P(); S.log.push({at: new Date().toLocaleString('en-US', {month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit'}), day: today(), brand: S.brand, offer: p.o.t, angle: S.angle, where: where || ''}); save(); toast('Logged. ' + streak() + '-day streak 👑'); rerender(); }
  if ($('pmPosted')) $('pmPosted').onclick = function(){ logPost('manual'); };
  if ($('pmCsv')) $('pmCsv').onclick = function(){ var rows = [['when','brand','offer','angle','where']].concat(S.log.map(function(l){ return [l.at, l.brand, l.offer, l.angle, l.where || '']; })); var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([rows.map(function(r){ return r.map(function(v){ return '"' + String(v).replace(/"/g, '""') + '"'; }).join(','); }).join('\n')], {type: 'text/csv'})); a.download = 'posted-log.csv'; a.click(); };
}
function rerender(){ var m = document.getElementById('main'); if (!m || !$('pm')) return; var y = window.scrollY; m.innerHTML = page(); bind(); window.scrollTo(0, y); }

window.TTPOSTS = {html: function(){ setTimeout(bind, 0); return page(); }, bind: bind, open: function(brand, oi, angle){ S.brand = brand || S.brand; S.oi = oi || 0; S.angle = angle || 'hook'; S.view = 'make'; }};

/* hook into the desk without touching index.html: tab button + render fallback via TTAMB */
(function hook(){
  var nav = document.getElementById('tabs'); if (!nav || !window.TTAMB){ return setTimeout(hook, 150); }
  if (!nav.querySelector('button[data-t="posts"]')){ var btn = document.createElement('button'); btn.dataset.t = 'posts'; btn.setAttribute('aria-pressed', 'false'); btn.textContent = '📣 Posts'; var after = nav.querySelector('button[data-t="oe"]'); if (after && after.nextSibling) nav.insertBefore(btn, after.nextSibling); else nav.appendChild(btn); }
  var A = window.TTAMB, has = A.has, html = A.html, bnd = A.bind;
  A.has = function(t){ return t === 'posts' || has.call(A, t); };
  A.html = function(t){ return t === 'posts' ? TTPOSTS.html() : html.call(A, t); };
  A.bind = function(t){ var cur = nav.querySelector('button[data-t][aria-pressed="true"]'); if ((t === 'posts') || (cur && cur.dataset.t === 'posts')) return bind(); return bnd.call(A, t); };
})();
})();
