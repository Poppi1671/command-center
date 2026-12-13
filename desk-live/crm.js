/* 3G's CRM: contacts, pipeline, tasks and market news in one branded workspace.
   Data: api/crm.php (contacts are built from group leads, outreach and customers + manual) and api/news.php. */
(function(){
var K = function(){ try { return sessionStorage.getItem('ttDesk') || ''; } catch(e){ return ''; } };
var STAGES = [['new','New'],['contacted','Contacted'],['proposal','Proposal / Quote'],['won','Won'],['lost','Lost']];
var SL = {}; STAGES.forEach(function(s){ SL[s[0]] = s[1]; });
var BRANDS = ['Threaded Truths','Say What You Want','GGFG','GPTS','Grahams Rainbows Blessing Hands','Dr. Robert D Graham'];
var S = {view:'overview', c:[], tasks:[], today:'', loaded:false, q:'', fb:'', fs:'', fst:'', open:'', news:null, topic:'markets', busy:false};
try { S.view = localStorage.getItem('ttCrmView') || 'overview'; } catch(e){}
function e(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function $(id){ return document.getElementById(id); }
function money(n){ n = +n || 0; return '$' + n.toLocaleString('en-US', {maximumFractionDigits: n >= 1000 ? 0 : 2}); }
function nice(s){ if (!s) return ''; var d = new Date(String(s).length === 10 ? s + 'T12:00:00' : s); return isNaN(d) ? String(s) : d.toLocaleDateString('en-US', {month:'short', day:'numeric'}); }
function ago(t){ var s = Math.max(1, Math.round(Date.now()/1000 - t)); if (s < 3600) return Math.round(s/60) + 'm ago'; if (s < 86400) return Math.round(s/3600) + 'h ago'; return Math.round(s/86400) + 'd ago'; }
function who(c){ return c.name || c.org || c.email || 'Unnamed contact'; }
function initials(c){ var w = who(c).replace(/[^A-Za-z ]/g,'').trim().split(/\s+/); return ((w[0]||'?')[0] + ((w[1]||'')[0]||'')).toUpperCase(); }
function api(body){ return fetch('../api/crm.php', {method:'POST', headers:{'Content-Type':'application/json','X-TT-Key':K()}, body:JSON.stringify(body)}).then(function(r){ return r.json(); }); }
function load(){
  return fetch('../api/crm.php', {headers:{'X-TT-Key':K()}, cache:'no-store'}).then(function(r){ return r.json(); }).then(function(d){
    if (d.error){ var b = $('crmBody'); if (b) b.innerHTML = '<div class="empty">' + e(d.error) + '</div>'; return; }
    S.c = (d.contacts || []).filter(function(c){ return !c.hidden; }); S.tasks = d.tasks || []; S.campaigns = d.campaigns || []; S.ideas = d.ideas || []; S.today = d.today; S.loaded = true; draw();
  }).catch(function(){ var b = $('crmBody'); if (b) b.innerHTML = '<div class="empty">Could not reach the server.</div>'; });
}
function loadNews(force){
  return fetch('../api/news.php' + (force ? '?refresh=1' : ''), {headers:{'X-TT-Key':K()}, cache:'no-store'}).then(function(r){ return r.json(); }).then(function(d){ if (!d.error){ S.news = d; draw(); } }).catch(function(){});
}
function byId(id){ for (var i = 0; i < S.c.length; i++) if (S.c[i].id === id) return S.c[i]; return null; }
function filtered(){
  var q = S.q.toLowerCase();
  return S.c.filter(function(c){
    if (S.fb && c.brand !== S.fb) return false;
    if (S.fs && c.source !== S.fs) return false;
    if (S.fst && c.stage !== S.fst) return false;
    if (q && [c.name,c.org,c.email,c.phone,(c.tags||[]).join(' '),c.brand].join(' ').toLowerCase().indexOf(q) < 0) return false;
    return true;
  });
}
function openTasks(){ return S.tasks.filter(function(t){ return !t.done; }); }

/* ---------- views ---------- */
function vOverview(){
  var open = S.c.filter(function(c){ return c.stage !== 'won' && c.stage !== 'lost'; });
  var pipe = open.reduce(function(a,c){ return a + (+c.value||0); }, 0);
  var won = S.c.filter(function(c){ return c.stage === 'won'; }).reduce(function(a,c){ return a + (+c.value||0); }, 0);
  var due = openTasks().filter(function(t){ return t.due && t.due <= S.today; });
  var fu = S.c.filter(function(c){ return c.next && c.next <= S.today && c.stage !== 'won' && c.stage !== 'lost'; });
  var max = 1, counts = STAGES.map(function(s){ var n = S.c.filter(function(c){ return c.stage === s[0]; }).length; if (n > max) max = n; return n; });
  var brands = {}; S.c.forEach(function(c){ brands[c.brand || 'Other'] = (brands[c.brand || 'Other'] || 0) + 1; });
  var notes = []; S.c.forEach(function(c){ (c.notes||[]).forEach(function(n){ notes.push({c:c, n:n}); }); });
  notes.sort(function(a,b){ return a.n.t < b.n.t ? 1 : -1; });
  var head = S.news && S.news.topics && S.news.topics.markets ? S.news.topics.markets.items.slice(0,5) : [];
  return ticker() +
  '<div class="crm-kpis">' +
    kpi('Contacts', S.c.length.toLocaleString(), open.length + ' active') +
    kpi('Open pipeline', money(pipe), open.length + ' open deals') +
    kpi('Won value', money(won), S.c.filter(function(c){ return c.stage === 'won'; }).length + ' won') +
    kpi('Due now', String(due.length + fu.length), due.length + ' tasks · ' + fu.length + ' follow-ups', due.length + fu.length ? 'hot' : '') +
  '</div><div class="crm-g2">' +
  '<section class="crm-card"><h3>Pipeline by stage</h3>' + STAGES.map(function(s,i){ return '<button class="crm-bar" onclick="TTCRM.go(\'pipeline\')"><span>' + s[1] + '</span><i><b style="width:' + Math.max(2, counts[i]/max*100) + '%" class="st-' + s[0] + '"></b></i><em>' + counts[i] + '</em></button>'; }).join('') +
  '<h3 style="margin-top:18px">Contacts by brand</h3><div class="crm-chips">' + Object.keys(brands).sort(function(a,b){ return brands[b]-brands[a]; }).map(function(b){ return '<button class="crm-chip" onclick="TTCRM.filterBrand(\'' + e(b).replace(/'/g,'') + '\')">' + e(b) + ' <b>' + brands[b] + '</b></button>'; }).join('') + '</div></section>' +
  '<section class="crm-card"><h3>Needs you now</h3>' + (due.length || fu.length ?
     due.slice(0,6).map(taskRow).join('') + fu.slice(0,8).map(function(c){ return '<button class="crm-row" onclick="TTCRM.open(\'' + c.id + '\')"><span class="crm-av">' + initials(c) + '</span><span><b>' + e(who(c)) + '</b><small>Follow-up ' + (c.next < S.today ? 'overdue since ' : 'today, ') + nice(c.next) + ' · ' + e(c.brand) + '</small></span><em class="crm-pill st-' + c.stage + '">' + SL[c.stage] + '</em></button>'; }).join('')
     : '<p class="mute">You are all caught up. Add a task or work the pipeline.</p>') + '</section></div>' +
  '<div class="crm-g2"><section class="crm-card"><h3>Recent activity</h3>' + (notes.length ? notes.slice(0,8).map(function(x){ return '<button class="crm-row" onclick="TTCRM.open(\'' + x.c.id + '\')"><span class="crm-av sm">' + initials(x.c) + '</span><span><b>' + e(who(x.c)) + '</b><small>' + e(x.n.kind === 'call' ? 'Call: ' : x.n.kind === 'email' ? 'Email: ' : '') + e(x.n.text.slice(0,90)) + '</small></span><em class="mute">' + nice(x.n.t) + '</em></button>'; }).join('') : '<p class="mute">Notes, calls and emails you log show here.</p>') + '</section>' +
  '<section class="crm-card"><h3>Market headlines <button class="crm-link" onclick="TTCRM.go(\'news\')">All news →</button></h3>' + (head.length ? head.map(newsRow).join('') : '<p class="mute">Loading headlines…</p>') + '</section></div>';
}
function kpi(l, v, s, cls){ return '<div class="crm-kpi ' + (cls||'') + '"><small>' + l + '</small><b>' + v + '</b><em>' + s + '</em></div>'; }
function selects(){
  var srcs = {}; S.c.forEach(function(c){ srcs[c.source] = 1; });
  var brands = {}; BRANDS.forEach(function(b){ brands[b] = 1; }); S.c.forEach(function(c){ if (c.brand) brands[c.brand] = 1; });
  return '<div class="crm-filters"><input id="crmQ" type="search" placeholder="Search name, group, email, tag…" value="' + e(S.q) + '" oninput="TTCRM.search(this.value)">' +
   sel('fb', 'All brands', Object.keys(brands)) + sel('fs', 'All sources', Object.keys(srcs)) +
   '<select onchange="TTCRM.set(\'fst\',this.value)"><option value="">All stages</option>' + STAGES.map(function(s){ return '<option value="' + s[0] + '"' + (S.fst === s[0] ? ' selected' : '') + '>' + s[1] + '</option>'; }).join('') + '</select>' +
   (S.q || S.fb || S.fs || S.fst ? '<button class="btn sm ghost" onclick="TTCRM.clear()">Clear</button>' : '') + '</div>';
}
function sel(k, all, list){ return '<select onchange="TTCRM.set(\'' + k + '\',this.value)"><option value="">' + all + '</option>' + list.map(function(x){ return '<option' + (S[k] === x ? ' selected' : '') + '>' + e(x) + '</option>'; }).join('') + '</select>'; }
function vContacts(){
  var list = filtered();
  return selects() + '<div class="crm-card flush"><div class="crm-tablehead"><b>' + list.length + ' contacts</b><span><button class="btn sm ghost" onclick="TTCRM.csv()">Export CSV</button></span></div>' +
  '<div class="crm-tablewrap"><table class="crm-table"><thead><tr><th>Contact</th><th>Score</th><th>Brand</th><th>Stage</th><th>Value</th><th>Next follow-up</th><th>Source</th></tr></thead><tbody>' +
  (list.length ? list.slice(0, 400).map(function(c){ return '<tr onclick="TTCRM.open(\'' + c.id + '\')"><td><span class="crm-av sm">' + initials(c) + '</span><span><b>' + e(who(c)) + '</b><small>' + e(c.org && c.name ? c.org : (c.email || c.phone || '')) + '</small></span></td><td>' + scoreBadge(c) + '</td><td>' + e(c.brand) + '</td><td><em class="crm-pill st-' + c.stage + '">' + SL[c.stage] + '</em></td><td>' + (+c.value ? money(c.value) : '—') + '</td><td' + (c.next && c.next < S.today && c.stage !== 'won' && c.stage !== 'lost' ? ' class="late"' : '') + '>' + (c.next ? nice(c.next) : '—') + '</td><td class="mute">' + e(c.source) + '</td></tr>'; }).join('') : '<tr><td colspan="7" class="mute" style="padding:24px">No contacts match.</td></tr>') +
  '</tbody></table></div></div>';
}
function scoreBadge(c){ var n = TTCRM.score ? TTCRM.score(c) : 0; return '<em class="crm-score ' + (n >= 70 ? 'hot' : n >= 40 ? 'warm' : 'cool') + '" title="Lead score">' + n + '</em>'; }
function vPipeline(){
  var list = filtered();
  return selects() + '<div class="crm-board">' + STAGES.map(function(s){
    var col = list.filter(function(c){ return c.stage === s[0]; });
    var tot = col.reduce(function(a,c){ return a + (+c.value||0); }, 0);
    return '<div class="crm-col" data-stage="' + s[0] + '" ondragover="event.preventDefault();this.classList.add(\'over\')" ondragleave="this.classList.remove(\'over\')" ondrop="TTCRM.drop(event,\'' + s[0] + '\')"><header class="st-' + s[0] + '"><b>' + s[1] + '</b><span>' + col.length + ' · ' + money(tot) + '</span></header><div class="crm-colbody">' +
      col.slice(0, 150).map(function(c){ return '<article draggable="true" ondragstart="event.dataTransfer.setData(\'text\',\'' + c.id + '\')" onclick="TTCRM.open(\'' + c.id + '\')"><b>' + e(who(c)) + '</b><small>' + e(c.brand) + (c.org && c.name ? ' · ' + e(c.org) : '') + '</small><div>' + (+c.value ? '<em>' + money(c.value) + '</em>' : '') + (c.next ? '<span class="' + (c.next < S.today ? 'late' : '') + '">' + nice(c.next) + '</span>' : '') + '</div></article>'; }).join('') +
      (col.length > 150 ? '<p class="mute">+' + (col.length - 150) + ' more. Use search to narrow.</p>' : '') + '</div></div>';
  }).join('') + '</div><p class="mute" style="margin-top:8px">Drag a card to another column to move the deal.</p>';
}
function taskRow(t){ var c = t.cid ? byId(t.cid) : null; var late = t.due && t.due < S.today && !t.done;
  return '<div class="crm-task' + (t.done ? ' done' : '') + '"><button class="crm-check" aria-label="Mark done" onclick="TTCRM.toggle(\'' + t.tid + '\')">' + (t.done ? '✓' : '') + '</button><span><b>' + e(t.title) + '</b><small>' + (t.due ? '<i class="' + (late ? 'late' : '') + '">' + (late ? 'Overdue · ' : '') + nice(t.due) + '</i> · ' : '') + (c ? '<a href="#" onclick="TTCRM.open(\'' + c.id + '\');return false">' + e(who(c)) + '</a>' : 'General') + '</small></span><button class="crm-x" aria-label="Delete task" onclick="TTCRM.delTask(\'' + t.tid + '\')">×</button></div>'; }
function vTasks(){
  var o = openTasks(), late = o.filter(function(t){ return t.due && t.due < S.today; }), tod = o.filter(function(t){ return t.due === S.today; }),
      up = o.filter(function(t){ return !t.due || t.due > S.today; }), done = S.tasks.filter(function(t){ return t.done; }).slice(-15).reverse();
  return '<form class="crm-card crm-addtask" onsubmit="TTCRM.addTask(event)"><input id="crmTT" placeholder="New task, e.g. Call Pastor Davis about the youth shirts" required><input id="crmTD" type="date" value="' + S.today + '"><button class="btn">Add task</button></form>' +
   grp('Overdue', late, 'late') + grp('Today', tod) + grp('Upcoming', up) + grp('Done', done, 'done');
}
function grp(t, list, cls){ return '<section class="crm-card"><h3 class="' + (cls||'') + '">' + t + ' <span class="mute">' + list.length + '</span></h3>' + (list.length ? list.map(taskRow).join('') : '<p class="mute">Nothing here.</p>') + '</section>'; }
function ticker(){
  var q = S.news && S.news.quotes || [];
  if (!q.length) return '';
  return '<div class="crm-ticker">' + q.map(function(x){ var up = x.chg >= 0; return '<span><b>' + e(x.name) + '</b> ' + x.price.toLocaleString('en-US', {maximumFractionDigits: x.price > 100 ? 0 : 2}) + (x.chg == null ? '' : ' <em class="' + (up ? 'up' : 'dn') + '">' + (up ? '▲' : '▼') + ' ' + Math.abs(x.chg).toFixed(2) + '%</em>') + '</span>'; }).join('') + '<small>Delayed · change vs prior close</small></div>';
}
function newsRow(n){ return '<a class="crm-news" href="' + e(n.link) + '" target="_blank" rel="noopener"><b>' + e(n.title) + '</b><small>' + e(n.source) + (n.t ? ' · ' + ago(n.t) : '') + '</small></a>'; }
function vNews(){
  if (!S.news) return '<div class="empty">Loading market news…</div>';
  var t = S.news.topics || {}, cur = t[S.topic] || {items:[]};
  return ticker() + '<div class="crm-newsbar"><div class="crm-chips">' + Object.keys(t).map(function(k){ return '<button class="crm-chip' + (k === S.topic ? ' on' : '') + '" onclick="TTCRM.topic(\'' + k + '\')">' + e(t[k].label) + '</button>'; }).join('') + '</div><button class="btn sm ghost" onclick="TTCRM.refreshNews(this)">Refresh</button></div>' +
   '<div class="crm-newsgrid">' + (cur.items.length ? cur.items.map(newsRow).join('') : '<p class="mute">No headlines right now. Try Refresh.</p>') + '</div><p class="mute" style="font-size:12px">Headlines from Google News, updated every 15 minutes. Quotes delayed. For information only, not investment advice.</p>';
}
function drawer(){
  var c = byId(S.open); if (!c) return '';
  var tasks = S.tasks.filter(function(t){ return t.cid === c.id; });
  var tel = String(c.phone||'').replace(/[^0-9+]/g,'');
  return '<div class="crm-scrim" onclick="TTCRM.close()"></div><aside class="crm-drawer" role="dialog" aria-label="Contact details">' +
   '<header><span class="crm-av lg">' + initials(c) + '</span><div><h2>' + e(who(c)) + '</h2><small>' + e(c.source) + ' · ' + e(c.brand) + '</small></div><button class="crm-x" onclick="TTCRM.close()" aria-label="Close">×</button></header>' +
   '<div class="crm-qa">' + (c.email ? '<a class="btn sm" href="mailto:' + e(c.email) + '" onclick="TTCRM.log(\'email\')">Email</a>' : '') + (tel ? '<a class="btn sm" href="tel:' + e(tel) + '" onclick="TTCRM.log(\'call\')">Call</a><a class="btn sm ghost" href="sms:' + e(tel) + '">Text</a>' : '') + (c.website ? '<a class="btn sm ghost" target="_blank" rel="noopener" href="' + e(/^https?:/.test(c.website) ? c.website : 'https://' + c.website) + '">Website</a>' : '') + '</div>' +
   '<div class="crm-stagebar">' + STAGES.map(function(s){ return '<button class="' + (c.stage === s[0] ? 'on st-' + s[0] : '') + '" onclick="TTCRM.stage(\'' + c.id + '\',\'' + s[0] + '\')">' + s[1] + '</button>'; }).join('') + '</div>' +
   '<form class="crm-form" onsubmit="TTCRM.save(event)">' +
     fld('name','Name',c.name) + fld('org','Group / business',c.org) + fld('email','Email',c.email,'email') + fld('phone','Phone',c.phone,'tel') +
     '<label>Brand<select name="brand">' + BRANDS.concat(BRANDS.indexOf(c.brand) < 0 && c.brand ? [c.brand] : []).map(function(b){ return '<option' + (b === c.brand ? ' selected' : '') + '>' + e(b) + '</option>'; }).join('') + '</select></label>' +
     fld('value','Deal value ($)',c.value || '','number') + fld('next','Next follow-up',c.next,'date') + fld('tags','Tags (comma separated)',(c.tags||[]).join(', ')) +
     '<div class="crm-formfoot"><button class="btn">Save changes</button><span id="crmSaved" class="mute"></span></div></form>' +
   '<section><h3>Log activity</h3><div class="crm-note"><textarea id="crmN" rows="3" placeholder="What happened? e.g. Spoke with Pastor, wants 60 shirts by Nov 15"></textarea><div><select id="crmNK"><option value="note">Note</option><option value="call">Call</option><option value="email">Email</option><option value="meeting">Meeting</option></select><button class="btn sm" onclick="TTCRM.note()">Save to timeline</button></div></div></section>' +
   '<section><h3>Tasks</h3>' + tasks.map(taskRow).join('') + '<form class="crm-addtask in" onsubmit="TTCRM.addTask(event,\'' + c.id + '\')"><input id="crmTT2" placeholder="Add a task for this contact" required><input id="crmTD2" type="date" value="' + S.today + '"><button class="btn sm">Add</button></form></section>' +
   '<section><h3>Timeline</h3>' + ((c.notes||[]).length ? c.notes.slice().reverse().map(function(n){ return '<div class="crm-tl"><i class="k-' + e(n.kind) + '"></i><div><small>' + e(n.kind) + ' · ' + nice(n.t) + '</small><p>' + e(n.text) + '</p></div></div>'; }).join('') : '<p class="mute">No activity yet.</p>') + '</section>' +
   (c.address ? '<p class="mute">' + e(c.address) + '</p>' : '') +
   '<p><button class="crm-link danger" onclick="TTCRM.hide(\'' + c.id + '\')">' + (c.source === 'Manual' ? 'Delete contact' : 'Hide from CRM') + '</button></p></aside>';
}
function fld(n, l, v, t){ return '<label>' + l + '<input name="' + n + '" type="' + (t||'text') + '" value="' + e(v) + '"' + (t === 'number' ? ' step="0.01" min="0"' : '') + '></label>'; }
function newForm(){
  return '<div class="crm-scrim" onclick="TTCRM.close()"></div><aside class="crm-drawer" role="dialog" aria-label="New contact"><header><div><h2>New contact</h2><small>Add a lead, partner or customer</small></div><button class="crm-x" onclick="TTCRM.close()" aria-label="Close">×</button></header>' +
   '<form class="crm-form" onsubmit="TTCRM.create(event)">' + fld('name','Name','') + fld('org','Group / business','') + fld('email','Email','','email') + fld('phone','Phone','','tel') +
   '<label>Brand<select name="brand">' + BRANDS.map(function(b){ return '<option>' + e(b) + '</option>'; }).join('') + '</select></label>' +
   '<label>Stage<select name="stage">' + STAGES.map(function(s){ return '<option value="' + s[0] + '">' + s[1] + '</option>'; }).join('') + '</select></label>' +
   fld('value','Deal value ($)','','number') + fld('next','Next follow-up','','date') + fld('tags','Tags (comma separated)','') +
   '<div class="crm-formfoot"><button class="btn">Add contact</button></div></form></aside>';
}
function draw(){
  var box = $('crmBody'); if (!box){ S.wait = (S.wait || 0) + 1; if (S.wait < 40) setTimeout(draw, 150); return; } S.wait = 0;
  document.querySelectorAll('.crm-nav button').forEach(function(b){ b.setAttribute('aria-pressed', b.getAttribute('data-v') === S.view ? 'true' : 'false'); });
  if (!S.loaded){ box.innerHTML = '<div class="empty">Loading your CRM…</div>'; return; }
  var y = window.scrollY;
  var V = TTCRM.V; box.innerHTML = (V[S.view] || V.overview)(); if (TTCRM.after) TTCRM.after(S.view);
  var d = $('crmDrawer'); if (d) d.innerHTML = S.open === '__new' ? newForm() : drawer();
  window.scrollTo(0, y);
}
function refresh(){ return load(); }
function formData(f){ var o = {}; Array.prototype.forEach.call(f.elements, function(el){ if (el.name) o[el.name] = el.value; }); if ('value' in o) o.value = parseFloat(o.value) || 0; if ('tags' in o) o.tags = o.tags.split(',').map(function(t){ return t.trim(); }).filter(Boolean); return o; }

var CSS = '<style>' +
':root{--g-pu:#2A1140;--g-pu2:#4A1F6E;--g-vi:#7B3FA8;--g-go:#C9A24E;--g-go2:#A8812F;--g-ink:#1d1424}' +
'.crm-hero{max-width:1240px;margin:0 auto 14px;background:radial-gradient(120% 140% at 0% 0%,#5B2A85 0%,#2A1140 55%,#170822 100%);color:#fff;border-radius:20px;padding:18px 22px;display:flex;align-items:center;gap:16px;flex-wrap:wrap;box-shadow:0 10px 30px rgba(42,17,64,.25);border:1px solid rgba(201,162,78,.35)}' +
'.crm-hero img{width:58px;height:58px;border-radius:14px;border:1px solid rgba(201,162,78,.6)}.crm-hero h1{margin:0;font-size:1.35rem;letter-spacing:.02em}.crm-hero h1 span{color:var(--g-go)}.crm-hero p{margin:2px 0 0;color:#d9c8ea;font-size:13px}' +
'.crm-hero .sp{flex:1}.crm-hero .btn{background:linear-gradient(180deg,#E0BE6A,#B8913E);color:#24112f;border:0;font-weight:800}' +
'.crm-nav{max-width:1240px;margin:0 auto 14px;display:flex;gap:6px;flex-wrap:wrap;background:#fff;border:1px solid #e7dcef;border-radius:14px;padding:6px}' +
'.crm-nav button{border:0;background:none;padding:9px 16px;border-radius:10px;font-weight:700;color:#5a4a68;cursor:pointer}.crm-nav button[aria-pressed=true]{background:var(--g-pu);color:#fff;box-shadow:inset 0 -2px 0 var(--g-go)}' +
'#crmBody{max-width:1240px;margin:0 auto}.crm-card{background:#fff;border:1px solid #e7dcef;border-radius:16px;padding:16px 18px;margin-bottom:14px}.crm-card.flush{padding:0;overflow:hidden}.crm-card h3{margin:0 0 10px;font-size:15px;display:flex;justify-content:space-between;align-items:center;color:var(--g-ink)}' +
'.crm-kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:14px}@media(max-width:900px){.crm-kpis{grid-template-columns:1fr 1fr}}' +
'.crm-kpi{background:#fff;border:1px solid #e7dcef;border-radius:16px;padding:14px 16px;border-top:3px solid var(--g-vi)}.crm-kpi small{display:block;font-size:12px;text-transform:uppercase;letter-spacing:.06em;color:#7a6a88;font-weight:700}.crm-kpi b{display:block;font-size:1.7rem;color:var(--g-ink);margin:4px 0}.crm-kpi em{font-style:normal;font-size:12.5px;color:#7a6a88}.crm-kpi.hot{border-top-color:#B3261E}' +
'.crm-g2{display:grid;grid-template-columns:1fr 1fr;gap:14px}@media(max-width:900px){.crm-g2{grid-template-columns:1fr}}' +
'.crm-bar{width:100%;display:grid;grid-template-columns:120px 1fr 40px;align-items:center;gap:10px;background:none;border:0;padding:5px 0;cursor:pointer;text-align:left;font-size:13px}.crm-bar i{height:12px;background:#f3edf7;border-radius:6px;overflow:hidden}.crm-bar i b{display:block;height:100%;border-radius:6px}.crm-bar em{font-style:normal;font-weight:800;text-align:right}' +
'.st-new{background:#8E7AA3;color:#fff}.st-contacted{background:#2B6CB0;color:#fff}.st-proposal{background:#A8812F;color:#fff}.st-won{background:#3F8A4A;color:#fff}.st-lost{background:#9A9A9A;color:#fff}' +
'.crm-chips{display:flex;flex-wrap:wrap;gap:6px}.crm-chip{border:1px solid #e1d3ec;background:#faf6fd;border-radius:999px;padding:6px 12px;font-size:12.5px;cursor:pointer;color:#3d2b4d}.crm-chip b{color:var(--g-vi);margin-left:4px}.crm-chip.on{background:var(--g-pu);color:#fff;border-color:var(--g-pu)}' +
'.crm-row{width:100%;display:flex;align-items:center;gap:10px;background:none;border:0;border-bottom:1px solid #f1eaf5;padding:9px 0;text-align:left;cursor:pointer}.crm-row span:nth-child(2){flex:1;min-width:0}.crm-row small{display:block;color:#7a6a88;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.crm-row em{font-style:normal;font-size:12px}' +
'.crm-av{flex:none;display:inline-grid;place-items:center;width:34px;height:34px;border-radius:50%;background:linear-gradient(135deg,#5B2A85,#2A1140);color:var(--g-go);font-weight:800;font-size:12px;border:1px solid rgba(201,162,78,.5)}.crm-av.sm{width:28px;height:28px;font-size:11px}.crm-av.lg{width:52px;height:52px;font-size:17px}' +
'.crm-score{display:inline-block;min-width:30px;text-align:center;font-style:normal;font-weight:800;font-size:12px;border-radius:8px;padding:3px 6px}.crm-score.hot{background:#FBE3E1;color:#9B1C1C}.crm-score.warm{background:#FBF0D9;color:#7A5A12}.crm-score.cool{background:#EEF0F4;color:#4A5468}' +
'.crm-pill{display:inline-block;font-style:normal;font-size:11.5px;font-weight:700;border-radius:999px;padding:3px 9px;white-space:nowrap}' +
'.crm-filters{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px}.crm-filters input{flex:1;min-width:220px}.crm-filters select,.crm-filters input{border:1px solid #e1d3ec;border-radius:10px;padding:9px 12px;background:#fff}' +
'.crm-tablehead{display:flex;justify-content:space-between;align-items:center;padding:12px 16px;border-bottom:1px solid #efe6f4}.crm-tablewrap{overflow:auto;max-height:68vh}' +
'.crm-table{width:100%;border-collapse:collapse;font-size:13.5px}.crm-table th{position:sticky;top:0;background:#faf6fd;text-align:left;font-size:11.5px;text-transform:uppercase;letter-spacing:.05em;color:#7a6a88;padding:10px 14px}.crm-table td{padding:10px 14px;border-top:1px solid #f3edf7;vertical-align:middle}.crm-table tr{cursor:pointer}.crm-table tbody tr:hover{background:#fbf8fd}' +
'.crm-table td:first-child{display:flex;gap:10px;align-items:center}.crm-table td small{display:block;color:#7a6a88;font-size:12px}.late{color:#B3261E!important;font-weight:700}' +
'.crm-board{display:grid;grid-template-columns:repeat(5,minmax(220px,1fr));gap:10px;overflow-x:auto;padding-bottom:6px}.crm-col{background:#f6f1fa;border-radius:14px;display:flex;flex-direction:column;min-height:300px;border:2px solid transparent}.crm-col.over{border-color:var(--g-go)}' +
'.crm-col header{border-radius:12px 12px 0 0;padding:10px 12px;display:flex;justify-content:space-between;align-items:center;font-size:13px}.crm-col header span{font-size:12px;opacity:.9}.crm-colbody{padding:8px;display:flex;flex-direction:column;gap:8px;max-height:64vh;overflow:auto}' +
'.crm-col article{background:#fff;border:1px solid #e7dcef;border-radius:10px;padding:10px;cursor:grab;font-size:13px}.crm-col article:hover{border-color:var(--g-go)}.crm-col article small{display:block;color:#7a6a88;font-size:12px;margin-top:2px}.crm-col article div{display:flex;justify-content:space-between;margin-top:6px;font-size:12px}.crm-col article em{font-style:normal;font-weight:800;color:var(--g-go2)}' +
'.crm-task{display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid #f1eaf5}.crm-task span{flex:1}.crm-task small{display:block;color:#7a6a88;font-size:12px}.crm-task small i{font-style:normal}.crm-task.done b{text-decoration:line-through;color:#9a8ca6}' +
'.crm-check{width:22px;height:22px;border-radius:6px;border:2px solid var(--g-vi);background:#fff;color:#fff;cursor:pointer;font-weight:900;line-height:1}.crm-task.done .crm-check{background:var(--g-vi)}.crm-x{border:0;background:none;font-size:20px;color:#9a8ca6;cursor:pointer;padding:0 6px}' +
'.crm-addtask{display:flex;gap:8px;flex-wrap:wrap}.crm-addtask input{flex:1;min-width:200px;border:1px solid #e1d3ec;border-radius:10px;padding:9px 12px}.crm-addtask input[type=date]{flex:none;min-width:0}.crm-addtask.in{margin-top:8px}' +
'.crm-ticker{display:flex;gap:18px;flex-wrap:wrap;align-items:center;background:#170822;color:#efe6f7;border-radius:14px;padding:10px 16px;margin-bottom:14px;font-size:13px;border:1px solid rgba(201,162,78,.35)}.crm-ticker b{color:var(--g-go)}.crm-ticker em{font-style:normal;font-weight:700}.crm-ticker .up{color:#7FD08A}.crm-ticker .dn{color:#FF9C94}.crm-ticker small{margin-left:auto;color:#a996bd;font-size:11px}' +
'.crm-newsbar{display:flex;justify-content:space-between;gap:10px;align-items:center;margin-bottom:12px;flex-wrap:wrap}.crm-newsgrid{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px}@media(max-width:800px){.crm-newsgrid{grid-template-columns:1fr}}' +
'.crm-news{display:block;background:#fff;border:1px solid #e7dcef;border-left:3px solid var(--g-go);border-radius:12px;padding:12px 14px;text-decoration:none;color:var(--g-ink);margin-bottom:8px}.crm-news:hover{border-color:var(--g-vi)}.crm-news b{display:block;font-size:14px;line-height:1.35}.crm-news small{color:#7a6a88;font-size:12px}' +
'.crm-link{border:0;background:none;color:var(--g-vi);font-weight:700;cursor:pointer;font-size:13px}.crm-link.danger{color:#B3261E}' +
'.crm-scrim{position:fixed;inset:0;background:rgba(23,8,34,.45);z-index:80}.crm-drawer{position:fixed;top:0;right:0;bottom:0;width:min(520px,100%);background:#fff;z-index:81;overflow:auto;padding:18px 20px;box-shadow:-10px 0 40px rgba(23,8,34,.3)}' +
'.crm-drawer header{display:flex;gap:12px;align-items:center;margin:-18px -20px 14px;padding:18px 20px;background:linear-gradient(135deg,#4A1F6E,#2A1140);color:#fff}.crm-drawer header div{flex:1}.crm-drawer header h2{margin:0;font-size:1.2rem}.crm-drawer header small{color:#d9c8ea}.crm-drawer header .crm-x{color:#fff}' +
'.crm-drawer section{margin-top:16px}.crm-drawer h3{font-size:14px;margin:0 0 8px}.crm-qa{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px}' +
'.crm-stagebar{display:flex;border:1px solid #e1d3ec;border-radius:10px;overflow:hidden;margin-bottom:14px}.crm-stagebar button{flex:1;border:0;background:#faf6fd;padding:8px 4px;font-size:11.5px;font-weight:700;cursor:pointer;color:#5a4a68;border-right:1px solid #eee}' +
'.crm-form{display:grid;grid-template-columns:1fr 1fr;gap:10px}.crm-form label{display:flex;flex-direction:column;font-size:12px;font-weight:700;color:#5a4a68;gap:4px}.crm-form input,.crm-form select{border:1px solid #e1d3ec;border-radius:9px;padding:8px 10px;font-size:14px;font-weight:400}.crm-formfoot{grid-column:1/-1;display:flex;gap:10px;align-items:center}' +
'.crm-note textarea{width:100%;box-sizing:border-box;border:1px solid #e1d3ec;border-radius:10px;padding:10px;font:inherit}.crm-note div{display:flex;gap:8px;justify-content:flex-end;margin-top:6px}.crm-note select{border:1px solid #e1d3ec;border-radius:9px;padding:6px}' +
'.crm-tl{display:flex;gap:10px;padding:8px 0;border-bottom:1px solid #f3edf7}.crm-tl i{flex:none;width:10px;height:10px;border-radius:50%;background:var(--g-vi);margin-top:5px}.crm-tl i.k-call{background:#3F8A4A}.crm-tl i.k-email{background:#2B6CB0}.crm-tl i.k-meeting{background:var(--g-go2)}.crm-tl small{color:#7a6a88;text-transform:capitalize;font-size:11.5px}.crm-tl p{margin:2px 0 0;font-size:13.5px;white-space:pre-wrap}' +
'</style>';

window.TTCRM = {
  html: function(){
    setTimeout(function(){ load(); if (!S.news) loadNews(); }, 0);
    return CSS + '<div class="crm-hero"><img src="brand/3gs-mark.webp" alt="3G\'s"><div><h1>3G\'S <span>CRM</span></h1><p>Every lead, partner and customer across all brands. Excellence Is A Habit.</p></div><span class="sp"></span><button class="btn" onclick="TTCRM.newContact()">+ New contact</button></div>' +
      '<nav class="crm-nav">' + TTCRM.NAV.map(function(v){ return '<button data-v="' + v[0] + '" aria-pressed="' + (S.view === v[0]) + '" onclick="TTCRM.go(\'' + v[0] + '\')">' + v[1] + '</button>'; }).join('') + '</nav>' +
      '<div id="crmBody"><div class="empty">Loading your CRM…</div></div><div id="crmDrawer"></div>';
  },
  go: function(v){ S.view = v; try { localStorage.setItem('ttCrmView', v); } catch(e){} draw(); },
  open: function(id){ S.open = id; draw(); },
  close: function(){ S.open = ''; draw(); },
  newContact: function(){ S.open = '__new'; draw(); },
  search: function(v){ S.q = v; clearTimeout(S.t); S.t = setTimeout(function(){ draw(); var i = $('crmQ'); if (i){ i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 200); },
  set: function(k, v){ S[k] = v; draw(); },
  clear: function(){ S.q = S.fb = S.fs = S.fst = ''; draw(); },
  filterBrand: function(b){ S.fb = b; TTCRM.go('contacts'); },
  topic: function(k){ S.topic = k; draw(); },
  refreshNews: function(b){ if (b) b.textContent = 'Refreshing…'; loadNews(true); },
  stage: function(id, st){ var c = byId(id); if (c) c.stage = st; draw(); api({op:'edit', id:id, data:{stage:st}}).then(function(){ api({op:'note', id:id, kind:'stage', text:'Moved to ' + SL[st]}).then(refresh); }); },
  drop: function(ev, st){ ev.preventDefault(); var id = ev.dataTransfer.getData('text'); if (id) TTCRM.stage(id, st); },
  save: function(ev){ ev.preventDefault(); var d = formData(ev.target); api({op:'edit', id:S.open, data:d}).then(function(r){ var s = $('crmSaved'); if (s) s.textContent = r.ok ? 'Saved ✓' : (r.error || 'Not saved'); refresh(); }); },
  create: function(ev){ ev.preventDefault(); var d = formData(ev.target); api({op:'add', data:d}).then(function(r){ if (r.ok){ S.open = r.id; } refresh(); }); },
  note: function(){ var t = $('crmN').value.trim(); if (!t) return; api({op:'note', id:S.open, kind:$('crmNK').value, text:t}).then(refresh); },
  log: function(kind){ var id = S.open; setTimeout(function(){ api({op:'note', id:id, kind:kind, text:(kind === 'call' ? 'Call started' : 'Email opened') + ' from the CRM'}).then(refresh); }, 300); },
  addTask: function(ev, cid){ ev.preventDefault(); var t = $(cid ? 'crmTT2' : 'crmTT').value.trim(), d = $(cid ? 'crmTD2' : 'crmTD').value; if (!t) return; api({op:'task', data:{title:t, due:d, cid:cid || ''}}).then(refresh); },
  toggle: function(tid){ var t = S.tasks.filter(function(x){ return x.tid === tid; })[0]; if (!t) return; t.done = !t.done; draw(); api({op:'task', tid:tid, data:{done:t.done}}).then(refresh); },
  delTask: function(tid){ if (!confirm('Delete this task?')) return; api({op:'task', tid:tid, delete:true}).then(refresh); },
  hide: function(id){ var c = byId(id); if (!c || !confirm(c.source === 'Manual' ? 'Delete this contact?' : 'Hide this contact from the CRM? The original record is kept.')) return; api({op:'hide', id:id, on:true}).then(function(){ S.open = ''; refresh(); }); },
  csv: function(){
    var rows = [['Name','Group','Email','Phone','Brand','Stage','Value','Next follow-up','Source','Tags']].concat(filtered().map(function(c){ return [c.name,c.org,c.email,c.phone,c.brand,SL[c.stage],c.value,c.next,c.source,(c.tags||[]).join('; ')]; }));
    var s = rows.map(function(r){ return r.map(function(x){ return '"' + String(x == null ? '' : x).replace(/"/g,'""') + '"'; }).join(','); }).join('\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([s], {type:'text/csv'})); a.download = '3Gs-CRM-contacts.csv'; a.click();
  }
};
TTCRM.V = {overview:vOverview, contacts:vContacts, pipeline:vPipeline, tasks:vTasks, news:vNews};
TTCRM.NAV = [['overview','Overview'],['contacts','Contacts'],['pipeline','Pipeline'],['tasks','Tasks'],['news','Market News']];
TTCRM._ = {S:S, e:e, money:money, nice:nice, ago:ago, api:api, refresh:refresh, draw:draw, filtered:filtered, who:who, initials:initials, SL:SL, STAGES:STAGES, BRANDS:BRANDS, byId:byId, newsRow:newsRow, ticker:ticker, kpi:kpi, loadNews:loadNews};
setInterval(function(){ var b = document.getElementById('crmBody'); if (b && S.loaded && b.firstElementChild && b.firstElementChild.className === 'empty' && /Loading/.test(b.textContent)) draw(); }, 400);
document.addEventListener('keydown', function(ev){ if (ev.key === 'Escape' && S.open){ TTCRM.close(); } });
})();
