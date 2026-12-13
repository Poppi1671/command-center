/* Crown Outreach Engine front end */
(function(){
'use strict';
var API = (window.OE_API || '/api/oe.php');
var $ = function(s, r){ return (r || document).querySelector(s); };
var $$ = function(s, r){ return [].slice.call((r || document).querySelectorAll(s)); };
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function ls(k, v){ try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch(e){ return null; } }
function key(){ var d = ''; try { d = sessionStorage.getItem('ttDesk') || ''; } catch(e){} return d || ls('oeKey') || window.OE_KEY || ''; }
function api(a, body){
  return fetch(API + '?a=' + a, {method: body ? 'POST' : 'GET', headers: {'X-TT-Key': key(), 'Content-Type': 'application/json'}, body: body ? JSON.stringify(body) : undefined, cache: 'no-store'})
    .then(function(r){ return r.json().catch(function(){ return {ok:false, err:'Server error ' + r.status}; }); })
    .then(function(j){ if (j && j.err === 'locked') { showLock(); throw new Error('locked'); } return j; });
}
function msg(el, t, kind){ el = typeof el === 'string' ? $(el) : el; el.className = 'msg show ' + (kind || ''); el.innerHTML = t; }
function fmtT(t){ if (!t) return ''; var d = new Date(t * 1000); return d.toLocaleDateString() + ' ' + d.toLocaleTimeString([], {hour:'numeric', minute:'2-digit'}); }

/* ---------- businesses ---------- */
var BIZ_DEFAULT = {
  GGFG: {name:'Grahams Global Fundraising Group', short:'GGFG', phone:'855-979-6873 | 352-931-3768', site:'https://grahamsglobalfundraisinggroup.com', tagline:'Helping People Help Themselves', signer:'Dr. Robert D. Graham', color:'#1A3A5C', accent:'#D4AF37', address:'', friend:'Friend'},
  UC: {name:'Urban Canvas Co.', short:'Urban Canvas', phone:'352-931-3768', site:'https://urbancanvasapparelco.com', tagline:'Built By Faith', signer:'Dr. Robert D. Graham', color:'#14110F', accent:'#C9A24E', address:'', friend:'Friend'},
  SWYW: {name:'Say What You Want Custom Tees', short:'Say What You Want', phone:'352-931-3768', site:'https://saywhatyouwantcustomtees.com', tagline:'Your words. Our press.', signer:'Dr. Robert D. Graham', color:'#14110F', accent:'#C9A24E', address:'', friend:'Friend'},
  GPTS: {name:'Grahams Pristine Transportation Service', short:'GPTS', phone:'', site:'', tagline:'', signer:'Dr. Robert D. Graham', color:'#0D1F2D', accent:'#D4AF37', address:'', friend:'Friend'},
  BA: {name:'The Blueprint Academy', short:'Blueprint Academy', phone:'', site:'', tagline:'Excellence Is A Habit', signer:'Dr. Robert D. Graham', color:'#0D1F2D', accent:'#D4AF37', address:'', friend:'Friend'},
  GRBH: {name:'Grahams Rainbows Blessing Hands', short:'GRBH', phone:'', site:'', tagline:'Helping People Help Themselves', signer:'Dr. Robert D. Graham & Te\'ne\'Ki Graham', color:'#2E7D5E', accent:'#D4AF37', address:'', friend:'Friend'}
};
var S = {settings:{biz:{}, sender:{}}, contacts:[], suppress:[], campaigns:[], templates:[], biz: ls('oeBiz') || 'GGFG', leads:[], edit:null, stats:null};
function B(){ return Object.assign({}, BIZ_DEFAULT[S.biz] || {}, (S.settings.biz || {})[S.biz] || {}); }

/* ---------- niches ---------- */
var NICHES = {
  GGFG: ['church','school','private school','nonprofit','sports team','youth league','community center','daycare','college','club','fraternity','senior living'],
  UC: ['church','sports team','school','gym','club','fraternity','nonprofit','business','event venue'],
  SWYW: ['business','sports team','school','church','club','event venue','salon','restaurant','gym','real estate'],
  GPTS: ['hotel','resort','event venue','wedding venue','real estate','law firm','medical office','senior living','funeral home','business'],
  BA: ['business','church','nonprofit','school','real estate','insurance','salon','restaurant','construction','medical office','law firm','auto repair'],
  GRBH: ['church','nonprofit','community center','school','senior living','library']
};

/* ---------- ready sequences ---------- */
var SEQ = [
 {biz:'GGFG', name:'GGFG · Churches (4 emails)', steps:[
  {subject:'A no-cost fundraiser for {{org}}', subjectB:'{{first_name|Pastor}}, an idea for {{org}}', body:'Hi {{first_name|Pastor}},\n\nI\'m {{my_name}} with Grahams Global Fundraising Group here in Central Florida. We help churches like {{org}} raise money with custom apparel and simple product drives, with no upfront cost and zero risk to the church.\n\nWe handle the designs, the ordering and the delivery. Your members just share it and the ministry earns from every sale.\n\nWould you be open to a quick 10-minute call this week to see if it fits {{org}}?\n\nHelping People Help Themselves,\n{{my_name}}\n{{my_phone}}\n{{my_site}}'},
  {delay:3, subject:'Re: a no-cost fundraiser for {{org}}', body:'Hi {{first_name|Pastor}},\n\nJust following up on my note. Many churches use our program for youth trips, building funds, outreach and missions.\n\nThere is nothing to buy up front and we only succeed when you do.\n\nIs there a better person at {{org}} I should talk to about fundraising?\n\n{{my_name}}\n{{my_phone}}'},
  {delay:4, subject:'3 ways churches in {{city}} are raising money', body:'Hi {{first_name|Pastor}},\n\nHere are three simple ways churches are using our program:\n\n1. Ministry shirts and hoodies with your church name and a verse\n2. Event apparel for VBS, revivals, anniversaries and outreach days\n3. A family product drive that keeps earning all year\n\nWe design it free and your members order online. Want me to send a free sample design for {{org}}?\n\n{{my_name}}'},
  {delay:7, subject:'Should I close your file?', body:'Hi {{first_name|Pastor}},\n\nI don\'t want to fill your inbox. If fundraising isn\'t a priority right now, just let me know and I\'ll close your file.\n\nIf it is, reply "yes" and I\'ll send a free design and a one-page plan for {{org}}.\n\nGod bless,\n{{my_name}}\n{{my_phone}}'}
 ]},
 {biz:'GGFG', name:'GGFG · Schools & PTOs (3 emails)', steps:[
  {subject:'Free fundraiser for {{org}} (no upfront cost)', subjectB:'Spirit wear that raises money for {{org}}', body:'Hello {{first_name|there}},\n\nI\'m {{my_name}} with Grahams Global Fundraising Group. We run spirit wear and product fundraisers for schools and PTOs in {{city}} with no upfront cost and no inventory to manage.\n\nWe create the designs, families order online, and the school earns from every sale. We deliver everything.\n\nCould we set up a quick call to see if it fits {{org}} this semester?\n\n{{my_name}}\n{{my_phone}}\n{{my_site}}'},
  {delay:4, subject:'Spirit wear ready before the holidays', body:'Hi {{first_name|there}},\n\nA quick follow-up. Spirit wear and holiday gift drives are our most popular school fundraisers this time of year.\n\nWe can have a free design for {{org}} to you in 48 hours. Want one?\n\n{{my_name}}'},
  {delay:7, subject:'Last note from me', body:'Hi {{first_name|there}},\n\nI\'ll stop reaching out after this one. If a no-cost fundraiser would help {{org}}, just reply and I\'ll take care of the rest.\n\nThank you for all you do for the students,\n{{my_name}}\n{{my_phone}}'}
 ]},
 {biz:'GGFG', name:'GGFG · Sports teams & leagues (3 emails)', steps:[
  {subject:'Fund the season for {{org}}', subjectB:'{{first_name|Coach}}, free team fundraiser', body:'Hi {{first_name|Coach}},\n\nI\'m {{my_name}} with Grahams Global Fundraising Group. We help teams and leagues in {{city}} pay for uniforms, travel and fees with fan gear fundraisers, with no upfront cost.\n\nParents and fans order online, we print and deliver, and the team earns from every sale.\n\nWant a free design with your team name to see how it looks?\n\n{{my_name}}\n{{my_phone}}'},
  {delay:3, subject:'Fan gear that pays for the season', body:'Hi {{first_name|Coach}},\n\nFollowing up. Teams use our program for tournament travel, equipment and end-of-season events.\n\nThere is nothing to buy up front. Reply "design" and I\'ll make one free for {{org}}.\n\n{{my_name}}'},
  {delay:7, subject:'Should I check back next season?', body:'Hi {{first_name|Coach}},\n\nIf now isn\'t the right time, no problem. Should I check back before next season?\n\n{{my_name}}\n{{my_phone}}'}
 ]},
 {biz:'GGFG', name:'GGFG · Nonprofits (3 emails)', steps:[
  {subject:'More funding for {{org}}, no upfront cost', subjectB:'A partnership idea for {{org}}', body:'Hello {{first_name|there}},\n\nI\'m {{my_name}} with Grahams Global Fundraising Group. We partner with nonprofits in {{city}} on apparel and product campaigns that raise steady funds with no upfront cost and zero risk.\n\nWe handle design, ordering and delivery so your team can stay focused on the mission.\n\nWould a short call this week work to explore a campaign for {{org}}?\n\nHelping People Help Themselves,\n{{my_name}}\n{{my_phone}}\n{{my_site}}'},
  {delay:4, subject:'Awareness shirts that fund the mission', body:'Hi {{first_name|there}},\n\nOne idea: awareness shirts for your next event or giving day. Supporters wear the message and every sale funds {{org}}.\n\nCan I send a free sample design?\n\n{{my_name}}'},
  {delay:7, subject:'Closing the loop', body:'Hi {{first_name|there}},\n\nI\'ll close the loop here. If a no-cost campaign would help {{org}}, just reply anytime.\n\nGrateful for the work you do,\n{{my_name}}\n{{my_phone}}'}
 ]},
 {biz:'UC', name:'Urban Canvas · Church & group orders (3 emails)', steps:[
  {subject:'Matching faith apparel for {{org}}', subjectB:'{{first_name|Friend}}, shirts for your whole group', body:'Hi {{first_name|Friend}},\n\nI\'m {{my_name}} from Urban Canvas Co. We make heavyweight faith apparel, pressed by hand in Davenport, FL, with group pricing for 12 pieces or more.\n\nYour church name, a verse, your colors. We design it free.\n\nWant to see a free mockup for {{org}}?\n\n{{my_site}}\n{{my_phone}}'},
  {delay:4, subject:'Free design for {{org}}', body:'Hi {{first_name|Friend}},\n\nFollowing up. Choirs, men\'s and women\'s ministries, youth groups and outreach teams love matching crewnecks and hoodies.\n\nReply with your group size and I\'ll send a free design and a quote.\n\n{{my_name}}'},
  {delay:7, subject:'Last call before the holiday rush', body:'Hi {{first_name|Friend}},\n\nHoliday orders fill up fast. If you want shirts for {{org}} this season, reply and we\'ll lock in your spot.\n\n{{my_name}}\n{{my_site}}'}
 ]},
 {biz:'SWYW', name:'Say What You Want · Businesses & teams (2 emails)', steps:[
  {subject:'Custom shirts for {{org}}', subjectB:'Your logo on every shirt, {{first_name|friend}}', body:'Hi {{first_name|there}},\n\nI\'m {{my_name}} with Say What You Want Custom Tees in Central Florida. We make staff shirts, event tees and team gear with your logo or your words, designed free and pressed by hand.\n\nWant a free mockup for {{org}}?\n\n{{my_site}}\n{{my_phone}}'},
  {delay:5, subject:'Quick follow-up', body:'Hi {{first_name|there}},\n\nJust checking in. Reply with how many shirts you need and I\'ll send a free design and price for {{org}}.\n\n{{my_name}}'}
 ]},
 {biz:'GPTS', name:'GPTS · Hotels & venues (3 emails)', steps:[
  {subject:'Reliable guest transportation for {{org}}', subjectB:'A transportation partner for {{org}}', body:'Hello {{first_name|there}},\n\nI\'m {{my_name}} with Grahams Pristine Transportation Service. We provide on-time airport and event transportation for guests in Central Florida.\n\nWe\'d love to be the trusted ride your front desk recommends. Could we set up a quick call?\n\n{{my_name}}\n{{my_phone}}\n{{my_site}}'},
  {delay:4, subject:'Making your guests\' arrival easy', body:'Hi {{first_name|there}},\n\nFollowing up. A dependable transportation partner means happier guests and better reviews for {{org}}.\n\nCan I send our rates and a referral card for your front desk?\n\n{{my_name}}'},
  {delay:7, subject:'Closing the loop', body:'Hi {{first_name|there}},\n\nIf transportation for your guests is ever needed, just reply. We\'re ready when you are.\n\n{{my_name}}\n{{my_phone}}'}
 ]}
];

/* ---------- lock ---------- */
function showLock(){ $('#locked').style.display = 'block'; $$('.pane').forEach(function(p){ p.classList.remove('on'); }); }
$('#keyGo').onclick = function(){ try { sessionStorage.setItem('ttDesk', $('#keyIn').value.trim()); } catch(e){ window.OE_KEY = $('#keyIn').value.trim(); } location.reload(); };

/* ---------- tabs & business switch ---------- */
$$('#nav button').forEach(function(b){ b.onclick = function(){ $$('#nav button').forEach(function(x){ x.classList.toggle('on', x === b); }); $$('.pane').forEach(function(p){ p.classList.toggle('on', p.id === 't-' + b.dataset.t); }); if (b.dataset.t === 'stats') loadStats(); if (b.dataset.t === 'contacts') renderContacts(); if (b.dataset.t === 'set') fillSettings(); ls('oeTab', b.dataset.t); }; });
function fillBizSelect(){ $('#biz').innerHTML = Object.keys(BIZ_DEFAULT).map(function(k){ var b = Object.assign({}, BIZ_DEFAULT[k], (S.settings.biz || {})[k] || {}); return '<option value="' + k + '"' + (k === S.biz ? ' selected' : '') + '>' + esc(b.short || b.name) + '</option>'; }).join(''); }
$('#biz').onchange = function(){ S.biz = this.value; ls('oeBiz', S.biz); refreshBiz(); };
function refreshBiz(){
  $('#fNiche').innerHTML = (NICHES[S.biz] || NICHES.GGFG).map(function(n){ return '<option>' + n + '</option>'; }).join('');
  $('#kTpl').innerHTML = '<option value="">Start from a ready sequence…</option>' + SEQ.map(function(q, i){ return q.biz === S.biz ? '<option value="' + i + '">' + esc(q.name) + '</option>' : ''; }).join('') + SEQ.map(function(q, i){ return q.biz !== S.biz ? '<option value="' + i + '">(other) ' + esc(q.name) + '</option>' : ''; }).join('');
  renderContacts(); renderCampaigns(); fillSettings();
}

/* ---------- LEAD FINDER ---------- */
$('#fGo').onclick = function(){
  var niche = $('#fNiche2').value.trim() || $('#fNiche').value;
  var b = this; b.disabled = true; $('#fInfo').textContent = 'Searching the map…'; $('#fMsg').className = 'msg';
  api('find', {niche: niche, keyword: $('#fKw').value.trim(), place: $('#fPlace').value.trim(), miles: +$('#fMiles').value || 15, limit: +$('#fMax').value || 120}).then(function(j){
    b.disabled = false; $('#fInfo').textContent = '';
    if (!j.ok) { msg('#fMsg', esc(j.err || 'Search failed'), 'bad'); return; }
    var have = {}; S.contacts.forEach(function(c){ if (c.biz === S.biz) have[(c.org || '').toLowerCase()] = 1; });
    S.leads = j.leads.map(function(l){ l.niche = niche; l.sel = true; l.known = !!have[l.name.toLowerCase()]; if (l.known) l.sel = false; return l; });
    renderLeads(); $('#fRes').style.display = 'block';
    msg('#fMsg', 'Found <b>' + j.count + '</b> ' + esc(niche) + ' listings near ' + esc(j.center.name.split(',').slice(0, 2).join(',')) + '. ' + S.leads.filter(function(l){ return l.website; }).length + ' have a website. Tap <b>Find their emails</b>.', 'good');
  }).catch(function(e){ b.disabled = false; if (e.message !== 'locked') msg('#fMsg', 'Search failed. Try again.', 'bad'); });
};
function renderLeads(){
  $('#fCount').textContent = S.leads.length + ' leads · ' + S.leads.filter(function(l){ return l.email; }).length + ' with email';
  $('#fBody').innerHTML = S.leads.map(function(l, i){
    var em = l.email ? esc(l.email) + ' <span class="pill p-' + (l.conf || 'high') + '">' + (l.conf === 'guess' ? 'guessed' : l.conf === 'medium' ? 'other domain' : 'found') + '</span>' + (l.alt && l.alt.length ? '<div class="small">also: ' + l.alt.map(esc).join(', ') + '</div>' : '') : (l.state_ === 'busy' ? '<span class="small">checking…</span>' : l.state_ === 'none' ? '<span class="small">none found</span>' : '');
    return '<tr><td><input type="checkbox" data-i="' + i + '"' + (l.sel ? ' checked' : '') + '></td><td><b>' + esc(l.name) + '</b>' + (l.known ? ' <span class="pill">already in contacts</span>' : '') + '<div class="small">' + esc([l.denom, l.kind].filter(Boolean).join(' · ').replace(/_/g, ' ')) + '</div></td><td>' + em + '</td><td>' + esc(l.phone || '') + '</td><td>' + (l.website ? '<a href="' + esc(l.website) + '" target="_blank" rel="noopener">' + esc(l.website.replace(/^https?:\/\/(www\.)?/, '').slice(0, 34)) + '</a>' : '<span class="small">–</span>') + '</td><td>' + esc(l.city || '') + '</td></tr>';
  }).join('');
}
$('#fBody').addEventListener('change', function(e){ var i = e.target.getAttribute('data-i'); if (i != null) S.leads[+i].sel = e.target.checked; });
$('#fAll').onchange = function(){ var v = this.checked; S.leads.forEach(function(l){ l.sel = v; }); renderLeads(); };
$('#fEnrich').onclick = function(){
  var todo = S.leads.filter(function(l){ return l.sel && !l.email; }); var b = this; b.disabled = true; var done = 0, found = 0, guess = $('#fGuess').checked;
  function next(){
    if (!todo.length) { b.disabled = false; $('#fProg').textContent = 'Done: ' + found + ' emails found.'; renderLeads(); return; }
    var l = todo.shift(); l.state_ = 'busy'; renderLeads();
    var p = l.website ? Promise.resolve({website: l.website}) : api('findsite', {name: l.name, city: l.city || $('#fPlace').value});
    p.then(function(s){ if (s.website) l.website = s.website; if (!l.website) return {emails: [], guesses: []}; return api('enrich', {website: l.website}); })
     .then(function(r){ done++; var em = (r.emails || []); if (em.length) { l.email = em[0].email; l.conf = em[0].conf; l.src = em[0].src; l.alt = em.slice(1, 3).map(function(x){ return x.email; }); found++; } else if (guess && r.guesses && r.guesses.length) { l.email = r.guesses[0].email; l.conf = 'guess'; l.src = r.guesses[0].src; } else l.state_ = 'none'; if (!l.phone && r.phones && r.phones[0]) l.phone = r.phones[0]; })
     .catch(function(){ done++; l.state_ = 'none'; })
     .then(function(){ if (l.state_ === 'busy') l.state_ = ''; $('#fProg').textContent = 'Checked ' + done + ' · found ' + found + ' · ' + todo.length + ' left'; renderLeads(); setTimeout(next, 250); });
  }
  next(); next();
};
$('#fAdd').onclick = function(){
  var tag = $('#fTag').value.trim(); var rows = S.leads.filter(function(l){ return l.sel && l.email; }).map(function(l){ return {biz: S.biz, email: l.email, org: l.name, city: l.city, state: l.state, phone: l.phone, website: l.website, niche: l.niche, tags: [l.niche].concat(tag ? [tag] : []).concat(l.conf === 'guess' ? ['guessed'] : []), src: 'lead finder · ' + (l.src || ''), conf: l.conf || 'high'}; });
  if (!rows.length) { msg('#fMsg', 'No selected leads have an email yet.', 'bad'); return; }
  api('contacts_add', {rows: rows}).then(function(j){ msg('#fMsg', '✅ Added <b>' + j.added + '</b> contacts' + (j.dupes ? ' (' + j.dupes + ' were already there)' : '') + '.', 'good'); loadContacts(); });
};

/* ---------- CONTACTS ---------- */
function loadContacts(){ return api('contacts').then(function(j){ S.contacts = j.contacts || []; S.suppress = j.suppress || []; renderContacts(); fillTagSelects(); audCount(); }); }
function bizContacts(){ return S.contacts.filter(function(c){ return c.biz === S.biz; }); }
function filtered(){
  var q = $('#cQ').value.trim().toLowerCase(), st = $('#cSt').value, tg = $('#cTag').value, cf = $('#cConf').value;
  return bizContacts().filter(function(c){ if (st && c.status !== st) return false; if (tg && (c.tags || []).indexOf(tg) < 0) return false; if (cf === 'guess' && c.conf !== 'guess') return false; if (cf === 'high' && c.conf === 'guess') return false; if (q && [c.email, c.first, c.org, c.city].join(' ').toLowerCase().indexOf(q) < 0) return false; return true; });
}
function renderContacts(){
  var list = filtered(); $('#cCount').textContent = list.length + ' of ' + bizContacts().length + ' contacts';
  $('#cBody').innerHTML = list.slice(0, 800).map(function(c){ return '<tr><td><input type="checkbox" data-c="' + c.id + '"></td><td><b>' + esc(c.first || '') + '</b> ' + esc(c.email) + (c.conf === 'guess' ? ' <span class="pill p-guess">guessed</span>' : '') + '<div class="small">' + esc(c.phone || '') + '</div></td><td>' + esc(c.org || '') + '<div class="small">' + esc(c.city || '') + '</div></td><td><span class="pill st-' + esc(c.status) + '">' + esc(c.status) + '</span></td><td>' + (c.tags || []).map(function(t){ return '<span class="pill">' + esc(t) + '</span>'; }).join('') + '</td><td class="small">' + fmtT(c.last || c.add) + '</td></tr>'; }).join('');
}
['#cQ', '#cSt', '#cTag', '#cConf'].forEach(function(s){ $(s).addEventListener('input', renderContacts); });
$('#cAll').onchange = function(){ var v = this.checked; $$('#cBody input').forEach(function(x){ x.checked = v; }); };
function selIds(){ return $$('#cBody input:checked').map(function(x){ return x.getAttribute('data-c'); }); }
function bulk(body, done){ var ids = selIds(); if (!ids.length) { alert('Select contacts first.'); return; } body.ids = ids; api('contacts_update', body).then(function(){ loadContacts(); if (done) done(); }); }
$('#cTagBtn').onclick = function(){ var t = prompt('Tag to add:'); if (t) bulk({addTag: t.trim()}); };
$('#cReplied').onclick = function(){ bulk({set: {status: 'replied'}}); };
$('#cWon').onclick = function(){ bulk({set: {status: 'won'}}); };
$('#cDel').onclick = function(){ if (confirm('Remove the selected contacts?')) bulk({'delete': true}); };
function fillTagSelects(){ var t = {}; bizContacts().forEach(function(c){ (c.tags || []).forEach(function(x){ t[x] = (t[x] || 0) + 1; }); }); var opts = Object.keys(t).sort().map(function(x){ return '<option value="' + esc(x) + '">' + esc(x) + ' (' + t[x] + ')</option>'; }).join(''); var a = $('#cTag').value, k = $('#kAudTag').value; $('#cTag').innerHTML = '<option value="">All tags</option>' + opts; $('#kAudTag').innerHTML = '<option value="">All contacts</option>' + opts; $('#cTag').value = a; $('#kAudTag').value = k; }
$('#cExport').onclick = function(){ var rows = [['email', 'first', 'organization', 'city', 'state', 'phone', 'website', 'status', 'tags', 'source']].concat(filtered().map(function(c){ return [c.email, c.first, c.org, c.city, c.state, c.phone, c.website, c.status, (c.tags || []).join('|'), c.src]; })); var csv = rows.map(function(r){ return r.map(function(v){ v = String(v == null ? '' : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(','); }).join('\n'); var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], {type: 'text/csv'})); a.download = S.biz + '-contacts.csv'; a.click(); };
function parseRows(txt){ return txt.split(/\r?\n/).map(function(l){ return l.split(/\t|,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(function(x){ return x.trim().replace(/^"|"$/g, ''); }); }).filter(function(r){ return r[0]; }); }
function importRows(rows){ var tag = $('#cImpTag').value.trim(); var head = rows[0].map(function(h){ return h.toLowerCase(); }); var hasHead = head.some(function(h){ return /email/.test(h); }); var ix = function(re, d){ var i = head.findIndex(function(h){ return re.test(h); }); return hasHead ? i : d; };
  var ie = ix(/email/, 0), ifn = ix(/first|name/, 1), io = ix(/org|church|school|company|organization/, 2), ic = ix(/city/, 3), ip = ix(/phone/, 4);
  var data = (hasHead ? rows.slice(1) : rows).map(function(r){ var e = (r[ie] || '').match(/[^\s<>@]+@[^\s<>@]+\.[a-z]{2,}/i); return e ? {biz: S.biz, email: e[0], first: ifn >= 0 ? r[ifn] : '', org: io >= 0 ? r[io] : '', city: ic >= 0 ? r[ic] : '', phone: ip >= 0 ? r[ip] : '', tags: tag ? [tag] : [], src: 'import', conf: 'import'} : null; }).filter(Boolean);
  if (!data.length) { alert('No emails found in that data.'); return; }
  api('contacts_add', {rows: data}).then(function(j){ alert('Added ' + j.added + ' contacts' + (j.dupes ? ', ' + j.dupes + ' already there' : '')); $('#cPaste').value = ''; loadContacts(); }); }
$('#cOld').onclick = function(){ var b = this; b.disabled = true; b.textContent = 'Bringing them in…'; api('import_old', {}).then(function(j){ b.disabled = false; b.textContent = '⬇ Bring in my old Outreach contacts & letters'; if (!j.ok) { alert(j.err); return; } $('#cOldMsg').className = 'msg show good'; $('#cOldMsg').innerHTML = '✅ Added <b>' + j.added + '</b> contacts' + (j.dupes ? ' (' + j.dupes + ' already here)' : '') + ' and <b>' + j.letters + '</b> saved letters (find them in ✉️ Campaigns). Your old tool was not changed.'; loadContacts(); loadCampaigns(); }); };
$('#cImport').onclick = function(){ var f = $('#cFile').files[0]; if (f) { f.text().then(function(t){ importRows(parseRows(t)); }); } else if ($('#cPaste').value.trim()) importRows(parseRows($('#cPaste').value)); };

/* ---------- CAMPAIGNS ---------- */
var MERGE = ['first_name', 'org', 'city', 'my_name', 'my_phone', 'my_site'];
$('#kMerge').innerHTML = 'Insert: ' + MERGE.map(function(m){ return '<button type="button" data-m="' + m + '">{{' + m + '}}</button>'; }).join('');
var lastField = null;
document.addEventListener('focusin', function(e){ if (e.target.closest && e.target.closest('#kSteps') && /INPUT|TEXTAREA/.test(e.target.tagName)) lastField = e.target; });
$('#kMerge').onclick = function(e){ var m = e.target.getAttribute('data-m'); if (!m || !lastField) return; var t = '{{' + m + '}}', s = lastField.selectionStart || lastField.value.length; lastField.value = lastField.value.slice(0, s) + t + lastField.value.slice(lastField.selectionEnd || s); lastField.focus(); preview(); };
function loadCampaigns(){ return api('campaigns').then(function(j){ S.campaigns = j.campaigns || []; S.templates = j.templates || []; renderCampaigns(); }); }
function renderCampaigns(){
  var list = S.campaigns.filter(function(c){ return c.biz === S.biz; });
  $('#kList').innerHTML = list.length ? '<div class="tbl"><table><thead><tr><th>Campaign</th><th>Emails</th><th>State</th><th></th></tr></thead><tbody>' + list.map(function(c){ return '<tr><td><b>' + esc(c.name) + '</b><div class="small">' + fmtT(c.upd) + '</div></td><td>' + c.steps.length + '</td><td><span class="pill">' + esc(c.state) + '</span></td><td><button class="btn ghost" data-ed="' + c.id + '">Open</button> ' + (c.state === 'running' ? '<button class="btn ghost" data-pa="' + c.id + '">⏸ Pause</button>' : c.state === 'paused' ? '<button class="btn ghost" data-re="' + c.id + '">▶ Resume</button>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<p class="small">No campaigns yet for this business.</p>';
}
$('#kList').onclick = function(e){ var t = e.target, id;
  if ((id = t.getAttribute('data-ed'))) openEditor(JSON.parse(JSON.stringify(S.campaigns.find(function(c){ return c.id === id; }))));
  if ((id = t.getAttribute('data-pa'))) api('campaign_pause', {id: id}).then(loadCampaigns);
  if ((id = t.getAttribute('data-re'))) api('campaign_pause', {id: id, resume: 1}).then(loadCampaigns); };
$('#kNew').onclick = function(){ openEditor({biz: S.biz, name: '', steps: [{subject: '', subjectB: '', body: 'Hi {{first_name|there}},\n\n\n\n{{my_name}}\n{{my_phone}}'}]}); };
$('#kTpl').onchange = function(){ var q = SEQ[+this.value]; if (!q) return; openEditor({biz: S.biz, name: q.name.replace(/\s*\(.*\)$/, ''), steps: JSON.parse(JSON.stringify(q.steps))}); this.value = ''; };
function openEditor(cp){ S.edit = cp; $('#kEdit').style.display = 'block'; $('#kName').value = cp.name || ''; renderSteps(); var d = new Date(Date.now() + 5 * 60000); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); $('#kStart').value = d.toISOString().slice(0, 16); $('#kMsg').className = 'msg'; audCount(); $('#kEdit').scrollIntoView({behavior: 'smooth'}); }
function renderSteps(){
  $('#kSteps').innerHTML = S.edit.steps.map(function(s, i){ return '<div class="step" data-s="' + i + '"><h3>' + (i === 0 ? '📨 First email' : '↪ Follow-up ' + i) + (i ? ' <span class="small">sent</span> <input type="number" data-f="delay" value="' + (s.delay || 3) + '" min="1" max="60" style="width:70px;display:inline-block;padding:6px"> <span class="small">days after the last one (if no reply)</span> <button type="button" class="btn ghost" data-rm="' + i + '" style="padding:4px 10px;float:right">✕</button>' : '') + '</h3>' +
    '<label>Subject</label><input type="text" data-f="subject" value="' + esc(s.subject) + '">' + (i === 0 ? '<label style="margin-top:8px">Subject B <span class="small">(A/B test: half get this one)</span></label><input type="text" data-f="subjectB" value="' + esc(s.subjectB || '') + '">' : '') +
    '<label style="margin-top:8px">Message</label><textarea data-f="body">' + esc(s.body) + '</textarea>' +
    '<div class="bar"><select data-f="style" class="f" style="max-width:240px"><option value="brand"' + (s.style !== 'plain' ? ' selected' : '') + '>Branded design</option><option value="plain"' + (s.style === 'plain' ? ' selected' : '') + '>Plain personal email (best for cold outreach)</option></select><button type="button" class="btn dark" data-ai="' + i + '">✨ AI rewrite</button></div></div>'; }).join('');
  preview();
}
$('#kSteps').addEventListener('input', function(e){ var st = e.target.closest('.step'); if (!st) return; var i = +st.getAttribute('data-s'), f = e.target.getAttribute('data-f'); if (f) { S.edit.steps[i][f] = f === 'delay' ? +e.target.value : e.target.value; preview(i); } });
$('#kSteps').addEventListener('click', function(e){ var r = e.target.getAttribute('data-rm'); if (r != null) { S.edit.steps.splice(+r, 1); renderSteps(); } var ai = e.target.getAttribute('data-ai'); if (ai != null) aiRewrite(+ai, e.target); });
$('#kAddStep').onclick = function(){ S.edit.steps.push({delay: 3, subject: 'Following up', body: 'Hi {{first_name|there}},\n\nJust following up on my last note.\n\n{{my_name}}'}); renderSteps(); };
function mergeLocal(s){ var b = B(); var m = {first_name: 'James', org: 'Grace Church', city: 'Davenport', my_name: b.signer, my_phone: b.phone, my_site: b.site, business: b.name}; return String(s || '').replace(/\{\{\s*([a-z_]+)\s*(?:\|\s*([^}]*))?\}\}/gi, function(_, k, d){ return m[k.toLowerCase()] || (d || '').trim(); }); }
var pvStep = 0;
function preview(i){ if (i != null) pvStep = i; var s = S.edit && S.edit.steps[pvStep] || S.edit && S.edit.steps[0]; if (!s) return; var b = B(); var body = esc(mergeLocal(s.body)).replace(/https?:\/\/[^\s<]+/g, function(u){ return '<a href="#" style="color:' + b.color + '">' + u + '</a>'; }); var paras = body.split(/\n\s*\n/).map(function(p){ return '<p style="margin:0 0 14px">' + p.replace(/\n/g, '<br>') + '</p>'; }).join('');
  var foot = esc(b.name) + ' · ' + esc(b.address || '⚠ add your mailing address in Settings') + '<br><u>Unsubscribe</u>';
  var html = s.style === 'plain' ? '<div style="font:16px/1.55 Arial;color:#1d1d1d;padding:14px"><p style="color:#666;font-size:13px">Subject: <b>' + esc(mergeLocal(s.subject)) + '</b></p>' + paras + '<p style="font-size:12px;color:#777">' + foot + '</p></div>'
   : '<div style="background:#F4F1EA;padding:14px 8px;font-family:Arial"><p style="color:#666;font-size:13px;margin:0 0 8px">Subject: <b>' + esc(mergeLocal(s.subject)) + '</b></p><div style="max-width:600px;margin:0 auto;background:#fff;border-radius:12px;overflow:hidden;border:1px solid #e6e0d4"><div style="background:' + b.color + ';padding:16px;text-align:center;border-bottom:4px solid ' + b.accent + '">' + (b.logo ? '<img src="' + esc(b.logo) + '" style="max-height:50px;display:block;margin:0 auto 6px">' : '') + '<div style="font:700 17px Georgia;color:#fff">' + esc(b.name) + '</div><div style="font:italic 13px Georgia;color:' + b.accent + '">' + esc(b.tagline || '') + '</div></div><div style="padding:22px;font:16px/1.6 Arial;color:#1d1d1d">' + paras + '</div><div style="padding:12px 22px 18px;font:12px Arial;color:#777;border-top:1px solid #eee">' + foot + '</div></div></div>';
  $('#kPrev').srcdoc = html; spamCheck(s); }
var SPAM = ['free money', 'act now', 'guarantee', '100%', 'risk-free', 'winner', 'cash', 'click here', 'urgent', 'limited time', '$$$', 'no obligation', 'buy now', 'cheap', 'congratulations', 'double your', 'earn money', 'make money'];
function spamCheck(s){ var t = (s.subject + ' ' + s.body).toLowerCase(); var pts = 100, tips = [];
  SPAM.forEach(function(w){ if (t.indexOf(w) > -1) { pts -= 8; tips.push('Avoid the phrase “' + w + '”.'); } });
  if (/[A-Z]{5,}/.test(s.subject)) { pts -= 10; tips.push('Too many CAPITALS in the subject.'); }
  if ((s.subject.match(/!/g) || []).length > 1) { pts -= 8; tips.push('Use at most one ! in the subject.'); }
  if (s.subject.length > 60) { pts -= 5; tips.push('Shorter subject (under 60 letters) gets more opens.'); }
  var links = (s.body.match(/https?:\/\//g) || []).length; if (links > 2) { pts -= 8 * (links - 2); tips.push('Use 1–2 links at most.'); }
  if (s.body.length > 1600) { pts -= 6; tips.push('Shorter emails get more replies.'); }
  if (!/\?/.test(s.body)) { pts -= 5; tips.push('Ask one clear question to get replies.'); }
  if (!/\{\{\s*(first_name|org)/.test(s.subject + s.body)) { pts -= 6; tips.push('Personalize with {{first_name}} or {{org}}.'); }
  pts = Math.max(0, pts); $('#kScore').textContent = pts + '/100 ' + (pts >= 85 ? '✅ great' : pts >= 65 ? '⚠ okay' : '❌ risky'); $('#kScore').style.color = pts >= 85 ? '#2E7D5E' : pts >= 65 ? '#9a6b00' : '#B3261E'; $('#kTips').innerHTML = tips.map(function(x){ return '• ' + esc(x); }).join('<br>'); }
function aiAsk(prompt){ return fetch('https://text.pollinations.ai/openai', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({model: 'openai', messages: [{role: 'system', content: 'You write short, warm, professional cold outreach emails for a faith-friendly Central Florida business. No hype, no spam words, no fake claims, one clear question. Keep merge tags like {{first_name|Pastor}}, {{org}}, {{city}}, {{my_name}}, {{my_phone}} exactly as written.'}, {role: 'user', content: prompt}]})}).then(function(r){ return r.json(); }).then(function(j){ return j.choices[0].message.content.trim(); }); }
function aiRewrite(i, btn){ var s = S.edit.steps[i]; btn.disabled = true; btn.textContent = '✨ writing…';
  aiAsk('Rewrite this email to be warmer and more likely to get a reply. Under 130 words. Return ONLY JSON {"subject":"...","body":"..."}.\nBusiness: ' + B().name + '\nSubject: ' + s.subject + '\nBody:\n' + s.body)
   .then(function(t){ var j = JSON.parse(t.replace(/^```(json)?|```$/g, '').trim()); if (j.subject) s.subject = j.subject; if (j.body) s.body = j.body; renderSteps(); })
   .catch(function(){ alert('The AI writer is busy. Try again in a moment.'); })
   .then(function(){ btn.disabled = false; btn.textContent = '✨ AI rewrite'; }); }
function audience(){ var tg = $('#kAudTag').value, st = $('#kAudSt').value, cf = $('#kAudConf').value; var sup = {}; S.suppress.forEach(function(e){ sup[e] = 1; });
  return bizContacts().filter(function(c){ if (sup[c.email] || ['unsubscribed', 'bounced', 'replied', 'won'].indexOf(c.status) > -1) return false; if (tg && (c.tags || []).indexOf(tg) < 0) return false; if (st && c.status !== st) return false; if (cf === 'nog' && c.conf === 'guess') return false; return true; }); }
function audCount(){ if (!S.edit) return; var n = audience().length; $('#kAudN').textContent = n + ' contacts will get this campaign'; }
['#kAudTag', '#kAudSt', '#kAudConf'].forEach(function(s){ $(s).addEventListener('change', audCount); });
function saveCp(){ S.edit.name = $('#kName').value.trim() || 'Campaign ' + new Date().toLocaleDateString(); S.edit.biz = S.edit.biz || S.biz; return api('campaign_save', {campaign: S.edit}).then(function(j){ if (j.ok) S.edit.id = j.id; return loadCampaigns().then(function(){ return j; }); }); }
$('#kSave').onclick = function(){ saveCp().then(function(j){ msg('#kMsg', j.ok ? '💾 Saved.' : esc(j.err), j.ok ? 'good' : 'bad'); }); };
$('#kClose').onclick = function(){ $('#kEdit').style.display = 'none'; S.edit = null; };
$('#kTest').onclick = function(){ var to = prompt('Send a test to which email?', ls('oeTestTo') || ''); if (!to) return; ls('oeTestTo', to); var s = S.edit.steps[pvStep] || S.edit.steps[0]; api('test_send', {biz: S.biz, to: to, subject: s.subject, body: s.body, style: s.style}).then(function(j){ msg('#kMsg', j.ok ? '🧪 Test sent to ' + esc(to) + '. Check your inbox (and spam).' : 'Test failed: ' + esc(j.err || j.msg), j.ok ? 'good' : 'bad'); }); };
$('#kLaunch').onclick = function(){ var b = B(); if (!b.address) { msg('#kMsg', 'Add your mailing address in ⚙️ Settings first. The law requires it in every email.', 'bad'); return; }
  var snd = (S.settings.sender || {})[S.biz]; if ((!snd || !snd.pass) && !S.serverMailbox) { msg('#kMsg', 'Add your sending mailbox in ⚙️ Settings first.', 'bad'); return; }
  var aud = audience(); if (!aud.length) { msg('#kMsg', 'No contacts match who gets it.', 'bad'); return; }
  if (!confirm('Launch "' + ($('#kName').value || 'this campaign') + '" to ' + aud.length + ' contacts? It sends slowly, only during your sending hours.')) return;
  saveCp().then(function(j){ if (!j.ok) throw new Error(j.err); var start = Math.floor(new Date($('#kStart').value).getTime() / 1000) || Math.floor(Date.now() / 1000); return api('campaign_launch', {id: S.edit.id, contactIds: aud.map(function(c){ return c.id; }), start: start}); })
   .then(function(j){ msg('#kMsg', '🚀 Launched! ' + j.queued + ' contacts are queued. Keep this page open and the engine will send them.', 'good'); loadCampaigns(); pumpOn(true); })
   .catch(function(e){ msg('#kMsg', 'Could not launch: ' + esc(e.message), 'bad'); }); };

/* ---------- NEWSLETTER ---------- */
var NB = {story: ['📖 Story', 'Share a win, a testimony or what you have been working on.'], offer: ['🎁 Offer', 'What can they order or join this month? Add a link.'], event: ['📅 Event', 'Date, time, place and how to sign up.'], verse: ['✝️ Verse or quote', 'A short encouragement.'], thanks: ['🙏 Thank-you', 'Thank your partners, customers and supporters.']};
var NBL = [];
function renderNB(){ $('#nBlocks').innerHTML = NBL.map(function(b, i){ return '<div class="step"><h3>' + NB[b.t][0] + ' <button type="button" class="btn ghost" data-nrm="' + i + '" style="padding:4px 10px;float:right">✕</button></h3><input type="text" data-ni="' + i + '" data-nf="h" placeholder="Heading" value="' + esc(b.h) + '"><textarea data-ni="' + i + '" data-nf="b" style="min-height:90px;margin-top:6px" placeholder="' + esc(NB[b.t][1]) + '">' + esc(b.b) + '</textarea></div>'; }).join(''); }
$$('[data-nb]').forEach(function(x){ x.onclick = function(){ NBL.push({t: x.getAttribute('data-nb'), h: '', b: ''}); renderNB(); }; });
$('#nBlocks').addEventListener('input', function(e){ var i = e.target.getAttribute('data-ni'); if (i != null) NBL[+i][e.target.getAttribute('data-nf')] = e.target.value; });
$('#nBlocks').addEventListener('click', function(e){ var i = e.target.getAttribute('data-nrm'); if (i != null) { NBL.splice(+i, 1); renderNB(); } });
$('#nAI').onclick = function(){ var b = this; b.disabled = true; b.textContent = '✨ writing…';
  aiAsk('Write a short monthly newsletter for ' + B().name + ' (' + (B().tagline || '') + '). Headline: ' + ($('#nHead').value || 'This month') + '. Return ONLY JSON {"subject":"...","blocks":[{"t":"story|offer|event|verse|thanks","h":"heading","b":"2-3 sentences"}]} with 3-4 blocks. Do not invent specific dates, prices or testimonials; use [brackets] where Robert must fill in details.')
   .then(function(t){ var j = JSON.parse(t.replace(/^```(json)?|```$/g, '').trim()); if (j.subject) $('#nSubj').value = j.subject; NBL = (j.blocks || []).filter(function(x){ return NB[x.t]; }); renderNB(); })
   .catch(function(){ alert('The AI writer is busy. Try again in a moment.'); })
   .then(function(){ b.disabled = false; b.textContent = '✨ Write it for me'; }); };
$('#nMake').onclick = function(){ if (!NBL.length) { alert('Add at least one block.'); return; } var body = ($('#nHead').value ? $('#nHead').value + '\n\n' : '') + 'Hi {{first_name|friend}},\n\n' + NBL.map(function(b){ return (b.h ? b.h.toUpperCase() + '\n' : '') + b.b; }).join('\n\n') + '\n\n{{my_name}}\n{{my_site}}';
  $$('#nav button')[2].click(); openEditor({biz: S.biz, name: 'Newsletter · ' + ($('#nHead').value || new Date().toLocaleDateString()), steps: [{subject: $('#nSubj').value || ($('#nHead').value || 'News from ' + B().short), body: body, style: 'brand'}]}); $('#kAudSt').value = ''; audCount(); };

/* ---------- REPORTS ---------- */
function pct(a, b){ return b ? Math.round(100 * a / b) + '%' : '–'; }
function loadStats(){ api('stats').then(function(j){ S.stats = j; var t = j.total;
  $('#sKpi').innerHTML = [['Sent', t.sent], ['Opened', t.opens + ' <small>' + pct(t.opens, t.sent) + '</small>'], ['Clicked', t.clicks + ' <small>' + pct(t.clicks, t.sent) + '</small>'], ['Waiting to send', j.waiting], ['Unsubscribed', t.unsubs], ['Failed', t.failed]].map(function(k){ return '<div>' + k[0] + '<b>' + k[1] + '</b></div>'; }).join('');
  var cps = {}; S.campaigns.forEach(function(c){ cps[c.id] = c; });
  $('#sBody').innerHTML = Object.keys(j.per).map(function(id){ var p = j.per[id], c = cps[id] || {name: '(deleted)', steps: [{}]}; return '<tr><td><b>' + esc(c.name) + '</b></td><td>' + p.sent + '</td><td>' + p.opened + ' (' + pct(p.opened, p.sent) + ')</td><td>' + p.clicked + '</td><td class="small">' + esc((c.steps[0] || {}).subject || '') + '<br><b>' + pct(p.A.o, p.A.s) + ' opens</b></td><td class="small">' + esc((c.steps[0] || {}).subjectB || '–') + '<br><b>' + pct(p.B.o, p.B.s) + ' opens</b></td><td>' + esc(c.state || '') + '</td></tr>'; }).join('') || '<tr><td colspan="7" class="small">Nothing sent yet.</td></tr>';
  var byId = {}; S.contacts.forEach(function(c){ byId[c.id] = c; });
  var hot = Object.keys(j.recentOpens).map(function(id){ return [byId[id], j.recentOpens[id]]; }).filter(function(x){ return x[0] && x[0].status !== 'replied'; }).sort(function(a, b){ return b[1] - a[1]; }).slice(0, 25);
  $('#sHot').innerHTML = hot.length ? hot.map(function(x){ var c = x[0]; return '<div class="step"><b>' + esc(c.org || c.email) + '</b> · ' + esc(c.first || '') + ' ' + (c.phone ? '· <a href="tel:' + esc(c.phone) + '">📞 ' + esc(c.phone) + '</a>' : '') + ' <span class="small">opened ' + fmtT(x[1]) + '</span></div>'; }).join('') : '<p class="small">No opens yet.</p>';
  $('#sRecent').innerHTML = j.recent.map(function(r){ return '<tr><td class="small">' + fmtT(r.at) + '</td><td>' + esc(r.to) + '</td><td>' + (r.ok ? '✅ sent' : '⚠ ' + esc(r.msg)) + '</td></tr>'; }).join(''); }); }

/* ---------- SIGN-UP FORM ---------- */
$('#gMake').onclick = function(){ var b = B(); var url = location.origin + '/api/oe.php?a=join';
  var code = '<form action="' + url + '" method="post" onsubmit="event.preventDefault();var f=this;fetch(f.action,{method:\'POST\',body:new FormData(f)}).then(function(r){return r.json()}).then(function(j){f.innerHTML=j.ok?\'<p style=&quot;font-weight:700&quot;>Thank you! We will be in touch.</p>\':\'<p>Please check your email and try again.</p>\'})" style="max-width:420px;padding:18px;border:2px solid ' + b.accent + ';border-radius:14px;font-family:system-ui;background:#fff">\n<h3 style="margin:0 0 10px;color:' + b.color + '">' + esc($('#gTitle').value) + '</h3>\n<input name="first" placeholder="First name" style="width:100%;padding:10px;margin:4px 0;border:1px solid #ccc;border-radius:8px">\n<input name="org" placeholder="Church / school / organization" style="width:100%;padding:10px;margin:4px 0;border:1px solid #ccc;border-radius:8px">\n<input name="email" type="email" required placeholder="Email" style="width:100%;padding:10px;margin:4px 0;border:1px solid #ccc;border-radius:8px">\n<input name="website_hp" style="display:none" tabindex="-1" autocomplete="off">\n<input type="hidden" name="biz" value="' + S.biz + '">\n<button style="width:100%;padding:12px;margin-top:6px;border:0;border-radius:999px;background:' + b.accent + ';color:#111;font-weight:800">' + esc($('#gBtn').value) + '</button>\n<p style="font-size:11px;color:#777;margin:8px 0 0">We respect your inbox. Unsubscribe anytime.</p>\n</form>';
  $('#gCode').value = code; var page = location.origin + '/join/?biz=' + S.biz; $('#gLink').href = page; $('#gQR').innerHTML = ''; if (window.QRCode) new QRCode($('#gQR'), {text: page, width: 200, height: 200, colorDark: '#0D1F2D'}); };
$('#gCopy').onclick = function(){ navigator.clipboard.writeText($('#gCode').value).then(function(){ $('#gCopy').textContent = '✅ Copied'; setTimeout(function(){ $('#gCopy').textContent = '📋 Copy code'; }, 2000); }); };

/* ---------- SETTINGS ---------- */
function fillSettings(){ var b = B(), s = (S.settings.sender || {})[S.biz] || {}; $('#setBizName').textContent = '· ' + (b.short || b.name); $('#srvNote').innerHTML = S.serverMailbox ? '✅ Your store mailbox <b>' + esc(S.serverMailbox) + '</b> is already set up on the server. If you leave the password empty here, emails send from it.' : '';
  [['bName', 'name'], ['bAddr', 'address'], ['bPhone', 'phone'], ['bSite', 'site'], ['bTag', 'tagline'], ['bSigner', 'signer'], ['bLogo', 'logo'], ['bColor', 'color'], ['bAccent', 'accent']].forEach(function(p){ $('#' + p[0]).value = b[p[1]] || ''; });
  $('#sFrom').value = s.from || ''; $('#sFromName').value = s.fromName || b.signer || ''; $('#sReply').value = s.replyTo || ''; $('#sHost').value = s.host || 'smtp.hostinger.com'; $('#sPort').value = s.port || 465; $('#sUser').value = s.user || ''; $('#sPass').value = s.pass || ''; $('#sCap').value = s.cap || 40; $('#sFromHr').value = s.from_hr != null ? s.from_hr : 8; $('#sToHr').value = s.to_hr || 18; }
$('#setSave').onclick = function(){ var biz = Object.assign({}, S.settings.biz || {}); biz[S.biz] = {name: $('#bName').value, short: (BIZ_DEFAULT[S.biz] || {}).short, address: $('#bAddr').value, phone: $('#bPhone').value, site: $('#bSite').value, tagline: $('#bTag').value, signer: $('#bSigner').value, logo: $('#bLogo').value, color: $('#bColor').value || '#1A3A5C', accent: $('#bAccent').value || '#D4AF37', friend: 'Friend'};
  var old = (S.settings.sender || {})[S.biz] || {}; var snd = {}; snd[S.biz] = {from: $('#sFrom').value.trim(), fromName: $('#sFromName').value.trim(), replyTo: $('#sReply').value.trim(), host: $('#sHost').value.trim(), port: +$('#sPort').value || 465, user: $('#sUser').value.trim() || $('#sFrom').value.trim(), pass: $('#sPass').value, cap: +$('#sCap').value || 40, from_hr: +$('#sFromHr').value, to_hr: +$('#sToHr').value || 18, since: old.since || Math.floor(Date.now() / 1000), helo: location.hostname};
  api('settings_save', {biz: biz, sender: snd}).then(function(){ return loadSettings(); }).then(function(){ msg('#setMsg', '💾 Saved.', 'good'); }); };
$('#setTest').onclick = function(){ var to = $('#sTestTo').value.trim(); if (!to) { alert('Type an email to send the test to.'); return; } msg('#setMsg', 'Sending test…'); api('test_send', {biz: S.biz, to: to, subject: 'Your Crown Outreach mailbox works', body: 'Hi {{first_name}},\n\nThis is a test from the Crown Outreach Engine. If you see this, sending works.\n\n{{my_name}}'}).then(function(j){ msg('#setMsg', j.ok ? '✅ Test sent. Check the inbox (and spam folder).' : '❌ ' + esc(j.err || j.msg) + '<br><span class="small">Check the email, password, server and port.</span>', j.ok ? 'good' : 'bad'); }); };
function loadSettings(){ return api('settings').then(function(j){ S.settings = j.settings || {biz: {}, sender: {}}; S.serverMailbox = j.serverMailbox || ''; if (Array.isArray(S.settings.biz)) S.settings.biz = {}; if (Array.isArray(S.settings.sender)) S.settings.sender = {}; fillBizSelect(); fillSettings(); }); }

/* ---------- PUMP (sending engine) ---------- */
var pumpT = null, pumpBusy = false;
function pumpOn(on){ clearInterval(pumpT); pumpT = null; $('#pump').classList.toggle('on', !!on); if (on) { pumpT = setInterval(pumpTick, 45000); pumpTick(); } else $('#pump span').textContent = 'Engine: off'; ls('oePump', on ? '1' : '0'); }
function pumpTick(){ if (pumpBusy) return; pumpBusy = true; api('pump', {}).then(function(j){ var t = Object.keys(j.today || {}).map(function(k){ return k + ' ' + j.today[k]; }).join(' · ');
  $('#pump span').textContent = 'Engine on · ' + (j.sent && j.sent.length ? 'just sent ' + j.sent.length + ' · ' : '') + (j.waiting || 0) + ' waiting' + (t ? ' · today: ' + t : ''); if (j.sent && j.sent.length) loadContacts(); }).catch(function(){}).then(function(){ pumpBusy = false; }); }
$('#pump').onclick = function(){ pumpOn(!pumpT); };

/* ---------- start ---------- */
if (!key()) { showLock(); return; }
fillBizSelect();
Promise.all([loadSettings(), loadContacts(), loadCampaigns()]).then(function(){ refreshBiz(); var t = ls('oeTab'); if (t && t !== 'find') { var b = $('#nav button[data-t="' + t + '"]'); if (b) b.click(); } if (ls('oePump') === '1') pumpOn(true); }).catch(function(){});
})();
