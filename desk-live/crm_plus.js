/* 3G's CRM add-ons: Presidential Marketing System, Outreach, Product Research, lead scoring and smart suggestions.
   Loads after crm.js and plugs extra views into TTCRM. */
(function(){
if (!window.TTCRM) return;
var X = TTCRM._, S = X.S, e = X.e, money = X.money, nice = X.nice, api = X.api;
var DAY = 86400000;
/* 11/22/2026: crm.js no longer keeps S.today, so work it out here (local date, YYYY-MM-DD). */
function TODAYS(){ if (S.today) return S.today; var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function days(a, b){ return Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / DAY); }
function first(c){ var n = String(c.name || '').replace(/\(.*?\)/g, '').trim().split(/\s+/)[0]; return n || 'friend'; }
function lastTouch(c){ var n = c.notes || []; return n.length ? n[n.length - 1].t.slice(0, 10) : ''; }

/* ---------- lead score (0-100) ---------- */
TTCRM.score = function(c){
  var s = {new:10, contacted:25, proposal:45, won:30, lost:0}[c.stage] || 0;
  if (c.email) s += 15; if (c.phone) s += 5;
  s += Math.min((+c.value || 0) / 50, 20);
  var lt = lastTouch(c); if (lt && TODAYS() && days(lt, TODAYS()) <= 14) s += 15;
  if (c.next && TODAYS() && c.next <= TODAYS() && c.stage !== 'won' && c.stage !== 'lost') s += 10;
  if (c.orders) s += Math.min(c.orders * 5, 15);
  return Math.max(0, Math.min(100, Math.round(s)));
};

/* ---------- smart lists ---------- */
var LISTS = [
  ['hot', 'Hot leads (score 70+)', function(c){ return TTCRM.score(c) >= 70 && c.stage !== 'won' && c.stage !== 'lost'; }],
  ['due', 'Follow-ups due', function(c){ return c.next && c.next <= TODAYS() && c.stage !== 'won' && c.stage !== 'lost'; }],
  ['fresh', 'Outreach never contacted', function(c){ return c.source === 'Outreach' && c.stage === 'new'; }],
  ['church', 'Churches & ministries', function(c){ return /church|ministr|faith|chapel|temple|worship/i.test([c.org, (c.tags || []).join(' ')].join(' ')); }],
  ['school', 'Schools, teams & youth', function(c){ return /school|team|athlet|league|youth|cheer|football|band|pto|pta|booster/i.test([c.org, (c.tags || []).join(' ')].join(' ')); }],
  ['nonprofit', 'Nonprofits & community', function(c){ return /nonprofit|foundation|community|outreach|charity|ministr/i.test([c.org, (c.tags || []).join(' ')].join(' ')); }],
  ['proposal', 'Open proposals / quotes', function(c){ return c.stage === 'proposal'; }],
  ['stale', 'Proposals quiet 7+ days', function(c){ var lt = String(lastTouch(c) || c.created || ''); return c.stage === 'proposal' && (!/^\d{4}-\d\d-\d\d/.test(lt) || days(lt.slice(0, 10), TODAYS()) >= 7); }],
  ['customers', 'Past customers', function(c){ return c.source === 'Customer' || (c.tags || []).indexOf('customer') >= 0; }],
  ['email', 'Everyone with an email', function(c){ return !!c.email && c.stage !== 'lost'; }]
];
function list(id){ var l = LISTS.filter(function(x){ return x[0] === id; })[0]; return l ? S.c.filter(l[2]) : []; }
function listName(id){ var l = LISTS.filter(function(x){ return x[0] === id; })[0]; return l ? l[1] : id; }

/* ---------- sequence library (copy-and-paste ready) ---------- */
var SEQ = [
 {id:'ggfg-church', brand:'GGFG', name:'Church fundraiser: 3-touch', list:'church', steps:[
  ['Day 1 · Email', 'A simple, no-cost fundraiser for {{org}}', 'Hi {{first}},\n\nI\'m Dr. Robert D Graham with Grahams Global Fundraising Group. We help churches like {{org}} raise money with custom apparel your members will be proud to wear, with no upfront cost and zero risk. We only succeed when you do.\n\nHow it works:\n1. We design shirts or hoodies around your ministry or event.\n2. Members order from a private online store. We print and ship.\n3. Your church keeps a set amount from every item sold.\n\nWould you be open to a 10-minute call this week to see if it fits {{org}}?\n\nBlessings,\nDr. Robert D Graham\nGrahams Global Fundraising Group'],
  ['Day 4 · Email', 'Quick idea for {{org}}', 'Hi {{first}},\n\nFollowing up on my note about a no-cost apparel fundraiser. Churches use these for youth trips, mission work, building funds and anniversaries.\n\nI can send a free design mockup with your church name so you can see it first. Want me to put one together?\n\nDr. Robert D Graham'],
  ['Day 9 · Call / Text', '', 'Hi {{first}}, this is Robert with Grahams Global Fundraising Group. I sent a couple of notes about a no-cost shirt fundraiser for {{org}}. Happy to send a free mockup. Is that something you\'d like to see?']]},
 {id:'ggfg-school', brand:'GGFG', name:'School & team fundraiser', list:'school', steps:[
  ['Day 1 · Email', 'Fundraiser for {{org}}: no upfront cost', 'Hi {{first}},\n\nTeams and schools across Florida are funding uniforms, trips and equipment with custom spirit wear. Grahams Global Fundraising Group handles design, the online store, printing and shipping. {{org}} keeps a set amount from every sale, with nothing to pay upfront.\n\nCould I send you a free spirit-wear mockup for {{org}}?\n\nDr. Robert D Graham'],
  ['Day 5 · Email', 'Your free spirit-wear mockup', 'Hi {{first}},\n\nJust checking in. Parents love having one link to order, and coaches love not handling cash. Want the free mockup for {{org}}?\n\nDr. Robert D Graham'],
  ['Day 10 · Text', '', 'Hi {{first}}, Robert from Grahams Global Fundraising Group. Still happy to make a free spirit-wear mockup for {{org}}. Just reply YES.']]},
 {id:'quote-follow', brand:'Threaded Truths', name:'Group order quote follow-up', list:'proposal', steps:[
  ['Day 2 · Email', 'Your group order quote', 'Hi {{first}},\n\nThanks again for considering Urban Canvas for {{org}}. Any questions on the quote, sizes or colors? If you lock in this week, we can hold your production slot.\n\nExcellence Is A Habit,\nDr. Robert D Graham'],
  ['Day 6 · Text', '', 'Hi {{first}}, Robert from Urban Canvas. Want me to hold your production slot for {{org}}\'s shirts? Happy to adjust the quote.']]},
 {id:'winback', brand:'Threaded Truths', name:'Past customer win-back', list:'customers', steps:[
  ['Email', 'We saved something for you, {{first}}', 'Hi {{first}},\n\nThank you for wearing Urban Canvas. As a returning customer, here is first access to our newest faith and legacy designs.\n\nShop the new drop: https://threadedtruthsapparelco.com\n\nWalk Like Royalty,\nDr. Robert D Graham']]},
 {id:'q4', brand:'Threaded Truths', name:'Q4 holiday gift push', list:'email', steps:[
  ['Email', 'Gifts that say something this Christmas', 'Hi {{first}},\n\nMeaningful gifts beat ordinary ones. Our faith and legacy tees and hoodies are printed to order and ready to gift.\n\nOrder by December 12 for Christmas delivery: https://threadedtruthsapparelco.com\n\nBuilt By Faith,\nDr. Robert D Graham']]},
 {id:'giving-tuesday', brand:'GGFG', name:'Giving Tuesday partner push', list:'nonprofit', steps:[
  ['Email', 'Giving Tuesday is coming: an easy win for {{org}}', 'Hi {{first}},\n\nGiving Tuesday is one of the biggest giving days of the year. A limited-edition shirt gives your supporters something to wear and share, and {{org}} earns from every sale with no upfront cost.\n\nWe can have a store live within a few days. Want to talk this week?\n\nDr. Robert D Graham\nGrahams Global Fundraising Group']]},
 {id:'referral', brand:'Threaded Truths', name:'Referral ask (after a won order)', list:'customers', steps:[
  ['Email', 'Know another group that needs shirts?', 'Hi {{first}},\n\nIt was an honor serving {{org}}. If you know another church, team or group planning an event, I would be grateful for an introduction. As a thank-you, your next order gets a free design upgrade.\n\nHelping People Help Themselves,\nDr. Robert D Graham']]}
];
function fill(t, c, brand){ return String(t || '').replace(/\{\{first\}\}/g, first(c)).replace(/\{\{org\}\}/g, c.org || 'your group').replace(/\{\{brand\}\}/g, brand || c.brand || ''); }

/* ---------- smart suggestions ---------- */
function suggestions(){
  var out = [], due = list('due').length, fresh = list('fresh').length, stale = list('stale').length, cust = list('customers').length;
  var noVal = S.c.filter(function(c){ return (c.stage === 'proposal' || c.stage === 'contacted') && !(+c.value); }).length;
  var gt = givingTuesday(), gtd = days(TODAYS(), gt);
  if (due) out.push(['Work ' + due + ' follow-up' + (due > 1 ? 's' : '') + ' due now', 'Follow-ups close deals. Start with the highest score.', "TTCRM.useList('due')"]);
  if (gtd > 0 && gtd <= 60) out.push(['Giving Tuesday is in ' + gtd + ' days (' + nice(gt) + ')', 'Launch the Giving Tuesday sequence to nonprofits now so stores are live in time.', "TTCRM.startSeq('giving-tuesday')"]);
  if (fresh) out.push([fresh + ' outreach contacts never contacted', 'Send the church or school sequence. 10 a day is a steady pace.', "TTCRM.startSeq('ggfg-church')"]);
  if (stale) out.push([stale + ' quotes have gone quiet', 'A short check-in recovers many stalled group orders.', "TTCRM.startSeq('quote-follow')"]);
  if (cust) out.push([cust + ' past customers to re-engage', 'Repeat buyers are the cheapest sale you will ever make.', "TTCRM.startSeq('winback')"]);
  if (noVal) out.push([noVal + ' open deals have no dollar value', 'Add an estimate so the pipeline shows real money.', "TTCRM.go('pipeline')"]);
  if (!S.ideas || !S.ideas.length) out.push(['Score your first product idea', 'Use Product Research to check demand before you design.', "TTCRM.go('research')"]);
  return out;
}
function givingTuesday(){ var y = +TODAYS().slice(0, 4); var d = new Date(y, 10, 1); while (d.getDay() !== 4) d.setDate(d.getDate() + 1); d.setDate(d.getDate() + 21 + 5); var s = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); return s; }

/* ---------- Marketing view ---------- */
var M = {list:'', seq:'', step:0, camp:'', done:{}};
function vMarketing(){
  var sug = suggestions();
  var pillars = [['Attract','Content, social and SEO that brings people in','#7B3FA8'],['Capture','Outreach and lead forms that turn visitors into contacts','#2B6CB0'],['Convert','Sequences and offers that turn contacts into orders','#A8812F'],['Retain','Win-backs and referrals that bring buyers back','#3F8A4A']];
  return '<div class="pm-head"><div><small>3G\'S APPAREL GROUP</small><h2>Presidential Marketing System</h2><p>Attract, capture, convert and retain across every brand, from one place.</p></div></div>' +
  '<div class="pm-pillars">' + pillars.map(function(p){ return '<div style="--c:' + p[2] + '"><b>' + p[0] + '</b><span>' + p[1] + '</span></div>'; }).join('') + '</div>' +
  (sug.length ? '<section class="crm-card"><h3>Smart suggestions <span class="mute">what to do next</span></h3><div class="pm-sug">' + sug.map(function(s){ return '<button onclick="' + s[2] + '"><b>' + e(s[0]) + '</b><span>' + e(s[1]) + '</span><i>Start →</i></button>'; }).join('') + '</div></section>' : '') +
  '<div class="crm-g2"><section class="crm-card"><h3>Smart lists</h3>' + LISTS.map(function(l){ var n = S.c.filter(l[2]).length; return '<button class="pm-list' + (M.list === l[0] ? ' on' : '') + '" onclick="TTCRM.useList(\'' + l[0] + '\')"><span>' + l[1] + '</span><b>' + n + '</b></button>'; }).join('') + '</section>' +
  '<section class="crm-card"><h3>Sequence library <span class="mute">ready to send</span></h3>' + SEQ.map(function(q){ return '<button class="pm-seq' + (M.seq === q.id ? ' on' : '') + '" onclick="TTCRM.startSeq(\'' + q.id + '\')"><b>' + e(q.name) + '</b><small>' + e(q.brand) + ' · ' + q.steps.length + ' step' + (q.steps.length > 1 ? 's' : '') + ' · to ' + e(listName(q.list)) + '</small></button>'; }).join('') + '</section></div>' +
  '<section class="crm-card" id="pmWork">' + work() + '</section>' +
  campaigns() + planner();
}
function work(){
  if (!M.seq && !M.list) return '<h3>Send queue</h3><p class="mute">Pick a smart list or a sequence above. Your queue shows here with each message written and personalized, ready to send in one click.</p>';
  var q = SEQ.filter(function(x){ return x.id === M.seq; })[0];
  var aud = list(M.list || (q && q.list)).filter(function(c){ return c.email || c.phone; });
  var st = q ? q.steps[M.step] || q.steps[0] : null;
  var sent = aud.filter(function(c){ return M.done[c.id]; }).length;
  return '<h3>Send queue: ' + e(q ? q.name : listName(M.list)) + ' <span class="mute">' + aud.length + ' people · ' + sent + ' sent this session</span></h3>' +
   (q ? '<div class="pm-steps">' + q.steps.map(function(s, i){ return '<button class="' + (i === M.step ? 'on' : '') + '" onclick="TTCRM.step(' + i + ')">' + e(s[0]) + '</button>'; }).join('') + '</div>' +
     '<details class="pm-tpl"><summary>View / copy the template</summary>' + (st[1] ? '<p><b>Subject:</b> ' + e(st[1]) + '</p>' : '') + '<pre>' + e(st[2]) + '</pre><button class="btn sm ghost" onclick="TTCRM.copyTpl()">Copy template</button></details>' : '') +
   '<div class="pm-bulk"><button class="btn sm" onclick="TTCRM.saveCampaign()">Save as campaign</button><button class="btn sm ghost" onclick="TTCRM.copyEmails()">Copy all emails (BCC)</button><button class="btn sm ghost" onclick="TTCRM.exportList()">Export list CSV</button></div>' +
   '<div class="pm-queue">' + (aud.length ? aud.slice(0, 200).map(function(c){
     var subj = st ? fill(st[1], c, q.brand) : '', body = st ? fill(st[2], c, q.brand) : '';
     var tel = String(c.phone || '').replace(/[^0-9+]/g, '');
     var mail = c.email ? 'mailto:' + encodeURIComponent(c.email) + '?subject=' + encodeURIComponent(subj) + '&body=' + encodeURIComponent(body) : '';
     return '<div class="pm-q' + (M.done[c.id] ? ' done' : '') + '"><span class="crm-av sm">' + X.initials(c) + '</span><span><b>' + e(X.who(c)) + '</b><small>' + e(c.org && c.name ? c.org : (c.email || c.phone)) + ' · score ' + TTCRM.score(c) + '</small></span>' +
      (mail && (!st || /email/i.test(st[0])) ? '<a class="btn sm" href="' + e(mail) + '" onclick="TTCRM.sent(\'' + c.id + '\',\'email\')">Email</a>' : '') +
      (tel && (!st || /text|call/i.test(st[0])) ? '<a class="btn sm" href="sms:' + e(tel) + '?&body=' + encodeURIComponent(body) + '" onclick="TTCRM.sent(\'' + c.id + '\',\'text\')">Text</a><a class="btn sm ghost" href="tel:' + e(tel) + '" onclick="TTCRM.sent(\'' + c.id + '\',\'call\')">Call</a>' : '') +
      '<button class="crm-link" onclick="TTCRM.open(\'' + c.id + '\')">Open</button></div>'; }).join('') : '<p class="mute">Nobody in this list has an email or phone yet.</p>') + '</div>';
}
function campaigns(){
  var cs = (S.campaigns || []).slice().sort(function(a, b){ return a.created < b.created ? 1 : -1; });
  return '<section class="crm-card"><h3>Campaigns <span class="mute">' + cs.length + '</span></h3>' + (cs.length ? '<div class="pm-camps">' + cs.map(function(c){
    return '<div class="pm-camp"><div><b>' + e(c.name) + '</b><small>' + e(c.brand || '') + ' · ' + e(listName(c.list)) + ' · started ' + nice(c.created) + '</small></div>' +
     '<div class="pm-stats"><span><b>' + (+c.sent || 0) + '</b>sent</span><span><b>' + (+c.replies || 0) + '</b>replies</span><span><b>' + money(c.revenue || 0) + '</b>revenue</span></div>' +
     '<div class="pm-camp-act"><button class="btn sm" onclick="TTCRM.resume(\'' + c.iid + '\')">Work it</button><button class="btn sm ghost" onclick="TTCRM.campStat(\'' + c.iid + '\')">Log results</button><button class="crm-x" onclick="TTCRM.delCamp(\'' + c.iid + '\')" aria-label="Delete campaign">×</button></div></div>'; }).join('') + '</div>' : '<p class="mute">Save a send queue as a campaign to track sends, replies and revenue.</p>') + '</section>';
}
function planner(){
  var hooks = ['Excellence Is A Habit', 'Built By Faith', 'Progress Over Perfection', 'Discipline Wins', 'Kings Don\'t Quit', 'Walk Like Royalty', 'Helping People Help Themselves'];
  var plan = [['Mon','Motivation post','Quote graphic: "' + hooks[0] + '" on the newest tee. CTA: shop link.'],['Tue','Behind the scenes','Short video of a shirt being pressed. "Every order is made by hand."'],['Wed','Community win','Spotlight a church, school or team you served (with permission).'],['Thu','Product drop','Carousel of 3 designs. "' + hooks[1] + '." Limited run.'],['Fri','Offer','Free design mockup for any group order. DM "GROUP".'],['Sat','Customer photo','Repost a customer wearing the brand. Thank them by name.'],['Sun','Faith & legacy','Scripture or reflection + "' + hooks[5] + '". No hard sell.']];
  return '<section class="crm-card"><h3>Weekly content plan <span class="mute">Attract</span></h3><div class="pm-plan">' + plan.map(function(p){ return '<div><b>' + p[0] + '</b><i>' + p[1] + '</i><span>' + e(p[2]) + '</span></div>'; }).join('') + '</div></section>';
}

/* ---------- Outreach view ---------- */
function vOutreach(){
  return '<div class="pm-head slim"><div><small>CAPTURE</small><h2>Outreach Command Center</h2><p>GGFG and GPTS prospect lists, letters and follow-ups. Contacts here flow into the CRM automatically.</p></div><a class="btn" href="outreach.html" target="_blank" rel="noopener">Open full screen</a></div>' +
   '<iframe class="pm-frame" src="outreach.html" title="Outreach tool"></iframe>';
}

/* ---------- Product research view ---------- */
var R = {kw:'custom t shirts, church shirts, family reunion shirts', range:'today 12-m'};
try { var rk = localStorage.getItem('ttResKw'); if (rk) R.kw = rk; } catch(_){}
function trendsSrc(type){
  var kws = R.kw.split(',').map(function(k){ return k.trim(); }).filter(Boolean).slice(0, type === 'TIMESERIES' ? 5 : 1);
  var req = {comparisonItem: kws.map(function(k){ return {keyword:k, geo:'US', time:R.range}; }), category:0, property:''};
  var eq = 'q=' + kws.map(encodeURIComponent).join(',') + '&geo=US&date=' + encodeURIComponent(R.range);
  return 'https://trends.google.com/trends/embed/explore/' + type + '?req=' + encodeURIComponent(JSON.stringify(req)) + '&tz=240&eq=' + encodeURIComponent(eq);
}
function exploreUrl(){ return 'https://trends.google.com/trends/explore?geo=US&date=' + encodeURIComponent(R.range) + '&q=' + R.kw.split(',').map(function(k){ return encodeURIComponent(k.trim()); }).join(','); }
var SEEDS = ['custom t shirts','church shirts','family reunion shirts','christmas pajamas','faith hoodies','matching family shirts','team uniforms','black history month shirts','juneteenth shirts','graduation shirts','mothers day shirts','fundraiser shirts'];
function season(){
  var y = +TODAYS().slice(0, 4), out = [];
  function nth(m, dow, n){ var d = new Date(y, m, 1); while (d.getDay() !== dow) d.setDate(d.getDate() + 1); d.setDate(d.getDate() + 7 * (n - 1)); return d; }
  var tg = nth(10, 4, 4);
  var ev = [[new Date(y,9,31),'Halloween','Costume tees, fall drops'],[new Date(y,10,11),'Veterans Day','Honor and service designs'],[tg,'Thanksgiving','Family gathering and "grateful" tees'],[new Date(tg.getTime()+DAY),'Black Friday','Biggest sale day: bundles'],[new Date(tg.getTime()+2*DAY),'Small Business Saturday','Shop-small story posts'],[new Date(tg.getTime()+4*DAY),'Cyber Monday','Online-only offer'],[new Date(tg.getTime()+5*DAY),'Giving Tuesday','Fundraiser stores for partners'],[new Date(y,11,25),'Christmas','Faith gifts, matching pajamas'],[new Date(y+1,0,1),'New Year','"Discipline Wins" goal tees'],[(function(){ var d = new Date(y+1,0,1); while (d.getDay() !== 1) d.setDate(d.getDate()+1); d.setDate(d.getDate()+14); return d; })(),'MLK Day','Legacy and leadership designs'],[new Date(y+1,1,1),'Black History Month','Heritage collection'],[new Date(y+1,1,14),'Valentine\'s Day','Couples and family tees'],[new Date(y+1,4,10),'Mother\'s Day','Mom and grandma gifts'],[new Date(y+1,4,20),'Graduation season','Class of tees, family shirts'],[new Date(y+1,5,19),'Juneteenth','Freedom collection'],[new Date(y+1,5,1),'Family reunion season','Group order campaigns']];
  ev.forEach(function(x){ var d = x[0]; var s = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); if (s >= TODAYS()) out.push({date:s, name:x[1], idea:x[2], left:days(TODAYS(), s)}); });
  return out.sort(function(a, b){ return a.date < b.date ? -1 : 1; }).slice(0, 10);
}
function ideaScore(i){
  var d = +i.demand || 0, c = +i.competition || 0, m = +i.margin || 0, f = +i.fit || 0;
  return Math.round(d * 20 * .35 + (6 - c) * 20 * .25 + Math.min(m / 15, 1) * 100 * .2 + f * 20 * .2);
}
function vResearch(){
  var trend = S.news && S.news.topics && S.news.topics.trending ? S.news.topics.trending.items : [];
  var ideas = (S.ideas || []).map(function(i){ i._s = ideaScore(i); return i; }).sort(function(a, b){ return b._s - a._s; });
  return '<div class="pm-head"><div><small>PRESIDENTIAL PRODUCT RESEARCH</small><h2>Find demand before you design</h2><p>Compare search interest, spot rising queries, then score each idea on demand, competition, margin and brand fit.</p></div></div>' +
  '<section class="crm-card"><form class="pr-form" onsubmit="TTCRM.research(event)"><input id="prKw" value="' + e(R.kw) + '" placeholder="Up to 5 keywords, separated by commas"><select id="prRange">' + [['today 3-m','Past 90 days'],['today 12-m','Past 12 months'],['today 5-y','Past 5 years']].map(function(r){ return '<option value="' + r[0] + '"' + (R.range === r[0] ? ' selected' : '') + '>' + r[1] + '</option>'; }).join('') + '</select><button class="btn">Compare</button><a class="btn ghost" target="_blank" rel="noopener" href="' + e(exploreUrl()) + '">Open in Google Trends</a></form>' +
  '<div class="crm-chips" style="margin:10px 0">' + SEEDS.map(function(k){ return '<button class="crm-chip" onclick="TTCRM.seed(\'' + k + '\')">' + k + '</button>'; }).join('') + '</div>' +
  '<iframe class="pr-chart" title="Google Trends: interest over time" src="' + e(trendsSrc('TIMESERIES')) + '"></iframe>' +
  '<div class="crm-g2"><iframe class="pr-small" title="Google Trends: related queries" src="' + e(trendsSrc('RELATED_QUERIES')) + '"></iframe><iframe class="pr-small" title="Google Trends: interest by state" src="' + e(trendsSrc('GEO_MAP')) + '"></iframe></div>' +
  '<p class="mute" style="font-size:12px">Google Trends shows relative search interest (100 = peak), not sales. Related queries and the state map use the first keyword. If a chart is blank, use Open in Google Trends.</p></section>' +
  '<div class="crm-g2"><section class="crm-card"><h3>Score an idea <span class="mute">Presidential Score</span></h3><form class="crm-form" onsubmit="TTCRM.addIdea(event)">' +
   '<label style="grid-column:1/-1">Product idea<input name="name" required placeholder="e.g. Kings Don\'t Quit hoodie for men\'s ministry"></label>' +
   '<label>Brand<select name="brand">' + X.BRANDS.map(function(b){ return '<option>' + e(b) + '</option>'; }).join('') + '</select></label><label>Keyword checked<input name="kw" value="' + e(R.kw.split(',')[0]) + '"></label>' +
   rate('demand','Demand (Trends / Etsy volume)') + rate('competition','Competition (5 = crowded)') + '<label>Profit per sale ($)<input name="margin" type="number" min="0" step="0.5" value="12"></label>' + rate('fit','Brand fit') +
   '<div class="crm-formfoot"><button class="btn">Save idea</button><span class="mute">Score = demand 35% · low competition 25% · margin 20% · fit 20%</span></div></form></section>' +
  '<section class="crm-card"><h3>Idea board <span class="mute">' + ideas.length + '</span></h3>' + (ideas.length ? ideas.map(function(i){ var q = encodeURIComponent(i.kw || i.name);
    return '<div class="pr-idea"><em class="crm-score ' + (i._s >= 70 ? 'hot' : i._s >= 50 ? 'warm' : 'cool') + '">' + i._s + '</em><span><b>' + e(i.name) + '</b><small>' + e(i.brand) + ' · $' + (+i.margin || 0) + ' profit · ' + e(i.status || 'idea') + '</small><small class="pr-links"><a target="_blank" rel="noopener" href="https://www.etsy.com/search?q=' + q + '">Etsy</a><a target="_blank" rel="noopener" href="https://www.amazon.com/s?k=' + q + '">Amazon</a><a target="_blank" rel="noopener" href="https://www.pinterest.com/search/pins/?q=' + q + '">Pinterest</a><a target="_blank" rel="noopener" href="https://trends.google.com/trends/explore?geo=US&q=' + q + '">Trends</a></small></span>' +
     '<select onchange="TTCRM.ideaStatus(\'' + i.iid + '\',this.value)">' + ['idea','designing','testing','launched','killed'].map(function(s){ return '<option' + ((i.status || 'idea') === s ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select><button class="crm-x" onclick="TTCRM.delIdea(\'' + i.iid + '\')" aria-label="Delete idea">×</button></div>'; }).join('') : '<p class="mute">Saved ideas rank here by score.</p>') + '</section></div>' +
  '<div class="crm-g2"><section class="crm-card"><h3>Selling calendar <span class="mute">design 45 days ahead</span></h3>' + season().map(function(s){ return '<div class="pr-season' + (s.left <= 45 ? ' now' : '') + '"><b>' + nice(s.date) + '</b><span><i>' + e(s.name) + '</i><small>' + e(s.idea) + '</small></span><em>' + (s.left <= 45 ? 'Design now' : s.left + ' days') + '</em></div>'; }).join('') + '</section>' +
  '<section class="crm-card"><h3>Trending searches in the US <span class="mute">today</span></h3>' + (trend.length ? trend.slice(0, 15).map(function(t){ return '<a class="pr-trend" target="_blank" rel="noopener" href="' + e(t.link) + '"><b>' + e(t.title) + '</b>' + (t.traffic ? '<small>' + e(t.traffic) + ' searches</small>' : '') + '</a>'; }).join('') : '<p class="mute">Loading trending searches…</p>') + '<p class="mute" style="font-size:12px">Spot a moment that fits a brand? Score it, design fast, post same day.</p></section></div>';
}
function rate(n, l){ return '<label>' + l + '<select name="' + n + '">' + [1,2,3,4,5].map(function(v){ return '<option' + (v === 3 ? ' selected' : '') + '>' + v + '</option>'; }).join('') + '</select></label>'; }

/* ---------- actions ---------- */
function curQueue(){ var q = SEQ.filter(function(x){ return x.id === M.seq; })[0]; return list(M.list || (q && q.list)); }
Object.assign(TTCRM, {
  useList: function(id){ M.list = id; M.seq = ''; M.step = 0; TTCRM.go('marketing'); setTimeout(function(){ var w = document.getElementById('pmWork'); if (w) w.scrollIntoView({behavior:'smooth'}); }, 50); },
  startSeq: function(id){ var q = SEQ.filter(function(x){ return x.id === id; })[0]; M.seq = id; M.list = q ? q.list : ''; M.step = 0; TTCRM.go('marketing'); setTimeout(function(){ var w = document.getElementById('pmWork'); if (w) w.scrollIntoView({behavior:'smooth'}); }, 50); },
  step: function(i){ M.step = i; X.draw(); },
  copyTpl: function(){ var q = SEQ.filter(function(x){ return x.id === M.seq; })[0]; if (!q) return; var s = q.steps[M.step]; navigator.clipboard.writeText((s[1] ? 'Subject: ' + s[1] + '\n\n' : '') + s[2]); },
  copyEmails: function(){ var em = curQueue().map(function(c){ return c.email; }).filter(Boolean); navigator.clipboard.writeText(em.join(', ')); alert(em.length + ' emails copied. Paste into BCC so addresses stay private.'); },
  exportList: function(){ var rows = [['First name','Name','Group','Email','Phone','Brand','Stage','Score']].concat(curQueue().map(function(c){ return [first(c), c.name, c.org, c.email, c.phone, c.brand, X.SL[c.stage], TTCRM.score(c)]; }));
    var s = rows.map(function(r){ return r.map(function(x){ return '"' + String(x == null ? '' : x).replace(/"/g, '""') + '"'; }).join(','); }).join('\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([s], {type:'text/csv'})); a.download = '3Gs-list-' + (M.list || 'export') + '.csv'; a.click(); },
  sent: function(id, kind){
    M.done[id] = true; var q = SEQ.filter(function(x){ return x.id === M.seq; })[0];
    var c = X.byId(id), data = c && c.stage === 'new' ? {stage:'contacted'} : {};
    var nx = new Date(); nx.setDate(nx.getDate() + 4); data.next = nx.getFullYear() + '-' + String(nx.getMonth() + 1).padStart(2, '0') + '-' + String(nx.getDate()).padStart(2, '0');
    setTimeout(function(){ api({op:'bulk', ids:[id], data:data, kind:kind, text:(q ? q.name + ' · ' + q.steps[M.step][0] : 'Marketing ' + kind) + ' sent'}).then(function(){
      if (M.camp){ var cp = (S.campaigns || []).filter(function(x){ return x.iid === M.camp; })[0]; if (cp) api({op:'item', col:'campaigns', iid:M.camp, data:{sent:(+cp.sent || 0) + 1}}); }
      X.refresh(); }); }, 400);
  },
  saveCampaign: function(){ var q = SEQ.filter(function(x){ return x.id === M.seq; })[0]; var name = prompt('Campaign name', q ? q.name + ' · ' + nice(TODAYS()) : listName(M.list) + ' · ' + nice(TODAYS())); if (!name) return;
    api({op:'item', col:'campaigns', data:{name:name, seq:M.seq, list:M.list || (q && q.list), brand:q ? q.brand : '', sent:0, replies:0, revenue:0}}).then(function(r){ M.camp = r.iid; X.refresh(); }); },
  resume: function(iid){ var c = (S.campaigns || []).filter(function(x){ return x.iid === iid; })[0]; if (!c) return; M.camp = iid; M.seq = c.seq || ''; M.list = c.list || ''; M.step = 0; X.draw(); var w = document.getElementById('pmWork'); if (w) w.scrollIntoView({behavior:'smooth'}); },
  campStat: function(iid){ var c = (S.campaigns || []).filter(function(x){ return x.iid === iid; })[0]; if (!c) return; var r = prompt('Replies so far', c.replies || 0); if (r === null) return; var v = prompt('Revenue from this campaign ($)', c.revenue || 0); if (v === null) return; api({op:'item', col:'campaigns', iid:iid, data:{replies:+r || 0, revenue:+v || 0}}).then(X.refresh); },
  delCamp: function(iid){ if (confirm('Delete this campaign? Contacts and notes stay.')) api({op:'item', col:'campaigns', iid:iid, delete:true}).then(X.refresh); },
  research: function(ev){ ev.preventDefault(); R.kw = document.getElementById('prKw').value; R.range = document.getElementById('prRange').value; try { localStorage.setItem('ttResKw', R.kw); } catch(_){} X.draw(); },
  seed: function(k){ R.kw = k; try { localStorage.setItem('ttResKw', k); } catch(_){} X.draw(); },
  addIdea: function(ev){ ev.preventDefault(); var d = {}; Array.prototype.forEach.call(ev.target.elements, function(el){ if (el.name) d[el.name] = el.value; }); d.status = 'idea'; api({op:'item', col:'ideas', data:d}).then(X.refresh); },
  ideaStatus: function(iid, s){ api({op:'item', col:'ideas', iid:iid, data:{status:s}}).then(X.refresh); },
  delIdea: function(iid){ if (confirm('Delete this idea?')) api({op:'item', col:'ideas', iid:iid, delete:true}).then(X.refresh); }
});
TTCRM.V.marketing = vMarketing; TTCRM.V.outreach = vOutreach; TTCRM.V.research = vResearch;
TTCRM.NAV = [['overview','Overview'],['contacts','Contacts'],['pipeline','Pipeline'],['marketing','Marketing'],['outreach','Outreach'],['research','Product Research'],['tasks','Tasks'],['news','Market News']];
var base = TTCRM.html;
TTCRM.html = function(){ return PCSS + base(); };
var PCSS = '<style>' +
'.pm-head{max-width:1240px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;background:linear-gradient(135deg,#FBF6EE,#F4ECFA);border:1px solid #e7dcef;border-radius:16px;padding:16px 20px;margin-bottom:14px}.pm-head small{font-size:11px;letter-spacing:.14em;font-weight:800;color:#A8812F}.pm-head h2{margin:2px 0;color:#2A1140}.pm-head p{margin:0;color:#5a4a68;font-size:13.5px}' +
'.pm-pillars{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:14px}@media(max-width:900px){.pm-pillars{grid-template-columns:1fr 1fr}}.pm-pillars div{background:#fff;border:1px solid #e7dcef;border-top:4px solid var(--c);border-radius:14px;padding:12px 14px}.pm-pillars b{display:block;color:var(--c);font-size:15px}.pm-pillars span{font-size:12.5px;color:#5a4a68}' +
'.pm-sug{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:10px}.pm-sug button{text-align:left;background:#FBF8FD;border:1px solid #e7dcef;border-left:4px solid #C9A24E;border-radius:12px;padding:12px;cursor:pointer;display:flex;flex-direction:column;gap:4px}.pm-sug button:hover{border-color:#7B3FA8}.pm-sug b{color:#2A1140}.pm-sug span{font-size:12.5px;color:#5a4a68}.pm-sug i{font-style:normal;font-weight:800;color:#7B3FA8;font-size:12.5px}' +
'.pm-list,.pm-seq{width:100%;display:flex;justify-content:space-between;align-items:center;gap:8px;text-align:left;background:none;border:0;border-bottom:1px solid #f1eaf5;padding:9px 6px;cursor:pointer;border-radius:8px}.pm-list:hover,.pm-seq:hover,.pm-list.on,.pm-seq.on{background:#F4ECFA}.pm-list b{color:#7B3FA8}.pm-seq{flex-direction:column;align-items:flex-start;gap:2px}.pm-seq small{color:#7a6a88;font-size:12px}' +
'.pm-steps{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px}.pm-steps button{border:1px solid #e1d3ec;background:#fff;border-radius:999px;padding:6px 12px;font-size:12.5px;cursor:pointer}.pm-steps button.on{background:#2A1140;color:#fff;border-color:#2A1140}' +
'.pm-tpl{background:#FBF8FD;border:1px solid #efe4f5;border-radius:10px;padding:8px 12px;margin-bottom:10px}.pm-tpl summary{cursor:pointer;font-weight:700;color:#7B3FA8}.pm-tpl pre{white-space:pre-wrap;font:13px/1.5 inherit;background:#fff;border:1px solid #efe4f5;border-radius:8px;padding:10px}' +
'.pm-bulk{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px}.pm-queue{max-height:520px;overflow:auto}.pm-q{display:flex;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid #f1eaf5}.pm-q>span:nth-child(2){flex:1;min-width:0}.pm-q small{display:block;color:#7a6a88;font-size:12px}.pm-q.done{opacity:.55}.pm-q.done b::after{content:" ✓ sent";color:#3F8A4A;font-size:12px}' +
'.pm-camps{display:flex;flex-direction:column;gap:8px}.pm-camp{display:grid;grid-template-columns:1.4fr 1fr auto;gap:12px;align-items:center;border:1px solid #efe4f5;border-radius:12px;padding:10px 12px}@media(max-width:800px){.pm-camp{grid-template-columns:1fr}}.pm-camp small{display:block;color:#7a6a88;font-size:12px}.pm-stats{display:flex;gap:16px}.pm-stats span{font-size:11.5px;color:#7a6a88;text-align:center}.pm-stats b{display:block;font-size:16px;color:#2A1140}.pm-camp-act{display:flex;gap:6px;align-items:center}' +
'.pm-plan{display:grid;grid-template-columns:repeat(7,1fr);gap:8px}@media(max-width:1000px){.pm-plan{grid-template-columns:1fr 1fr}}.pm-plan div{background:#FBF8FD;border:1px solid #efe4f5;border-radius:12px;padding:10px;font-size:12.5px}.pm-plan b{color:#A8812F}.pm-plan i{display:block;font-style:normal;font-weight:800;color:#2A1140;margin:2px 0}.pm-plan span{color:#5a4a68}' +
'.pm-head.slim{margin-bottom:10px}.pm-frame{width:100%;height:82vh;border:1px solid #e7dcef;border-radius:16px;background:#fff}' +
'.pr-form{display:flex;gap:8px;flex-wrap:wrap}.pr-form input{flex:1;min-width:240px;border:1px solid #e1d3ec;border-radius:10px;padding:9px 12px}.pr-form select{border:1px solid #e1d3ec;border-radius:10px;padding:9px}' +
'.pr-chart{width:100%;height:420px;border:0;border-radius:12px;background:#fff}.pr-small{width:100%;height:440px;border:0;border-radius:12px;background:#fff}' +
'.pr-idea{display:flex;align-items:center;gap:10px;padding:9px 0;border-bottom:1px solid #f1eaf5}.pr-idea span{flex:1;min-width:0}.pr-idea small{display:block;color:#7a6a88;font-size:12px}.pr-links a{margin-right:10px;color:#7B3FA8;font-weight:700}.pr-idea select{border:1px solid #e1d3ec;border-radius:8px;padding:4px}' +
'.pr-season{display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid #f1eaf5}.pr-season b{width:56px;font-size:12.5px;color:#7a6a88}.pr-season span{flex:1}.pr-season i{font-style:normal;font-weight:800;display:block}.pr-season small{color:#7a6a88;font-size:12px}.pr-season em{font-style:normal;font-size:12px;color:#7a6a88}.pr-season.now em{color:#9B1C1C;font-weight:800}' +
'.pr-trend{display:flex;justify-content:space-between;gap:10px;padding:8px 0;border-bottom:1px solid #f1eaf5;text-decoration:none;color:#1d1424}.pr-trend small{color:#A8812F;font-weight:700;white-space:nowrap}' +
'</style>';
})();
