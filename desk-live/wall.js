/* 3G's Command Center: THE WALL (TTWALL).
   His own member network - approve, pin, announce, moderate, and watch it grow.
   Backend: ../api/wall.php   Member page: /wall/ */
(function(){
var TABS = {wall:'The Wall'};
var S = {d:null, view:'dash', msg:'', err:'', busy:false, say:{text:'',ch:'news',pin:true}, set:null, chans:null};
function $(i){ return document.getElementById(i); }
function e(s){ return String(s==null?'':s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function q(s){ return String(s==null?'':s).replace(/\\/g,'\\\\').replace(/'/g,"\\'"); }
function K(){ try { return sessionStorage.getItem('ttDesk') || ''; } catch(x){ return ''; } }
function post(b){ return fetch('../api/wall.php', {method:'POST', headers:{'Content-Type':'application/json','X-TT-Key':K()}, body:JSON.stringify(b)}).then(function(r){ return r.json(); }); }
function op(o, extra){ var b = {a:'admin', op:o}; for (var k in (extra||{})) b[k]=extra[k]; return post(b); }
function when(ts){ var s = Math.floor(Date.now()/1000) - (+ts||0);
  if (s<60) return 'just now'; if (s<3600) return Math.floor(s/60)+'m ago'; if (s<86400) return Math.floor(s/3600)+'h ago';
  if (s<604800) return Math.floor(s/86400)+'d ago';
  return new Date((+ts||0)*1000).toLocaleDateString(undefined,{month:'short',day:'numeric'}); }
function load(){ return op('dash').then(function(d){
  if (d.error){ S.err = d.error; draw(); return; }
  S.d = d; S.set = JSON.parse(JSON.stringify(d.settings||{})); S.chans = JSON.parse(JSON.stringify(d.channels||[])); draw(); }); }

function tile(l,v,s,cls){ return '<div class="card tile"><div class="l">'+e(l)+'</div><div class="v '+(cls||'')+'">'+e(v)+'</div><div class="s">'+e(s||'')+'</div></div>'; }
function nav(){
  var V = [['dash','Wall'],['members','Members'],['invite','Invite people'],['setup','Setup']];
  return '<div class="filters">'+V.map(function(v){
    return '<button class="btn'+(S.view===v[0]?'':' ghost')+' sm" onclick="TTWALL.go(\''+v[0]+'\')">'+e(v[1])+'</button>'; }).join('')+
    (S.d&&S.d.url?'<a class="btn ghost sm" href="'+e(S.d.url)+'" target="_blank" rel="noopener">Open The Wall ↗</a>':'')+'</div>';
}
function postCard(P, acts){
  var m = P.by||{};
  var h = '<div class="card"><div class="row"><div><b>'+e(m.name||'someone')+'</b>'+
    (m.role_name&&m.role_name!=='Member'?' <span class="pill">'+e(m.role_name)+'</span>':'')+
    ' <span class="mute">'+(m.handle?'@'+e(m.handle)+' · ':'')+e(when(P.at))+' · '+e(P.ch)+'</span></div>'+
    (P.pinned?'<span class="pill st-approved">📌 Pinned</span>':'')+'</div>';
  if (P.text) h += '<p class="msgbody" style="white-space:pre-wrap;margin:8px 0 0">'+e(P.text)+'</p>';
  if (P.img && P.img.length) h += '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">'+P.img.map(function(i){
    return '<img src="../api/wall.php?a=img&i='+e(i)+'" alt="" style="width:110px;height:110px;object-fit:cover;border-radius:10px;border:1px solid var(--line)">'; }).join('')+'</div>';
  if (P.tag && P.tag.url) h += '<p class="mute" style="margin:8px 0 0">🏷️ '+e(P.tag.title||'')+' '+e(P.tag.price||'')+' → <a href="'+e(P.tag.url)+'" target="_blank" rel="noopener">link</a></p>';
  var nc = (P.comments && P.comments.length) ? P.comments.length : (P.ncomm||0);
  if (nc) h += '<p class="mute" style="margin:8px 0 0">\uD83D\uDCAC '+nc+' comment'+(nc===1?'':'s')+'</p>';
  if (acts) h += '<div>'+acts+'</div>';
  return h+'</div>';
}
function vDash(){
  var d = S.d; if (!d) return '<div class="empty">Loading…</div>';
  var s = d.stats||{};
  var h = '<h2>🧱 The Wall</h2>'+nav();
  if (S.msg) h += '<div class="card alert"><b>'+e(S.msg)+'</b></div>';
  if (S.err) h += '<div class="card alert red"><b class="err">'+e(S.err)+'</b></div>';
  h += '<div class="grid">'+
    tile('Members', s.members||0, (s.new7||0)+' new this week')+
    tile('Posts', s.posts||0, (s.posts7||0)+' this week')+
    tile('Talking', (s.active7||0), 'posted in 7 days')+
    tile('Shoppable', s.shoppable||0, 'posts with a product', (s.shoppable?'pos':''))+
    '</div>';
  if (s.held || s.reports) h += '<div class="card alert"><b>'+
    (s.held?(s.held+' post'+(s.held===1?'':'s')+' waiting on you. '):'')+
    (s.reports?(s.reports+' report'+(s.reports===1?'':'s')+' to look at.'):'')+'</b></div>';

  h += '<h2>Say something to everybody</h2><div class="card">'+
    '<textarea id="sayT" rows="3" placeholder="Christmas order deadline is December 12…">'+e(S.say.text)+'</textarea>'+
    '<div class="filters" style="margin-top:8px"><select class="f" id="sayC" style="max-width:220px">'+
    (d.channels||[]).map(function(c){ return '<option value="'+e(c.key)+'"'+(S.say.ch===c.key?' selected':'')+'>'+e(c.name)+'</option>'; }).join('')+'</select>'+
    '<label class="toggle"><input type="checkbox" id="sayP"'+(S.say.pin?' checked':'')+'> Pin it to the top</label>'+
    '<button class="btn" onclick="TTWALL.say()"'+(S.busy?' disabled':'')+'>'+(S.busy?'Posting…':'Post it')+'</button></div>'+
    '<p class="mute">It goes up as you, straight away. No approval needed.</p></div>';

  if ((d.held||[]).length){
    h += '<h2>Waiting for you ('+d.held.length+')</h2>'+d.held.map(function(P){
      return postCard(P, '<button class="btn sm" onclick="TTWALL.act(\'approve\',\''+q(P.id)+'\')">Let it through</button>'+
        '<button class="btn ghost sm" onclick="TTWALL.act(\'hide\',\''+q(P.id)+'\')">Keep it down</button>'+
        '<button class="btn red sm" onclick="TTWALL.act(\'kill\',\''+q(P.id)+'\')">Delete</button>'); }).join('');
  }
  if ((d.reports||[]).length){
    h += '<h2>Reported ('+d.reports.length+')</h2>'+d.reports.map(function(R){
      return postCard(R.post, '<p class="mute" style="margin:6px 0">Reported by '+e(R.by)+(R.why?': “'+e(R.why)+'”':'')+'</p>'+
        '<button class="btn sm" onclick="TTWALL.done(\''+q(R.id)+'\')">It is fine</button>'+
        '<button class="btn ghost sm" onclick="TTWALL.act(\'hide\',\''+q(R.post.id)+'\')">Take it down</button>'+
        '<button class="btn red sm" onclick="TTWALL.act(\'kill\',\''+q(R.post.id)+'\')">Delete</button>'); }).join('');
  }
  h += '<h2>Latest on the wall</h2>';
  if (!(d.recent||[]).length) h += '<div class="empty">Nothing posted yet. Put the first one up with <b>Say something to everybody</b>, then send people the link.</div>';
  else h += d.recent.map(function(P){
    return postCard(P, (P.hidden?'<span class="pill">Hidden</span> <button class="btn ghost sm" onclick="TTWALL.act(\'show\',\''+q(P.id)+'\')">Put it back</button>':
        '<button class="btn ghost sm" onclick="TTWALL.act(\''+(P.pinned?'unpin':'pin')+'\',\''+q(P.id)+'\')">'+(P.pinned?'Unpin':'📌 Pin')+'</button>'+
        '<button class="btn ghost sm" onclick="TTWALL.act(\'hide\',\''+q(P.id)+'\')">Take it down</button>')); }).join('');
  return h;
}
function vMembers(){
  var d = S.d; if (!d) return '<div class="empty">Loading…</div>';
  var h = '<h2>👥 Members</h2>'+nav();
  if (S.msg) h += '<div class="card alert"><b>'+e(S.msg)+'</b></div>';
  var M = d.members||[];
  if (!M.length) return h+'<div class="empty">Nobody has joined yet. Share the link: <b>'+e(d.url||'/wall/')+'</b></div>';
  h += '<div class="card"><table><tr><th>Who</th><th>Posts</th><th>What they are</th><th class="r"></th></tr>'+
    M.map(function(m){
      return '<tr><td><b>'+e(m.name)+'</b><div class="mute">@'+e(m.handle)+(m.town?' · '+e(m.town):'')+'</div></td>'+
        '<td>'+(m.posts||0)+'<div class="mute">'+e(when(m.joined))+'</div></td>'+
        '<td><select class="f" style="max-width:160px" onchange="TTWALL.role(\''+q(m.id)+'\',this.value)">'+
        Object.keys(d.roles||{}).map(function(r){ return '<option value="'+e(r)+'"'+(m.role===r?' selected':'')+'>'+e(d.roles[r])+'</option>'; }).join('')+'</select></td>'+
        '<td class="r">'+(m.banned?'<button class="btn ghost sm" onclick="TTWALL.ban(\''+q(m.id)+'\',0)">Let back in</button>':
          '<button class="btn red sm" onclick="TTWALL.ban(\''+q(m.id)+'\',1)">Ban</button>')+'</td></tr>'; }).join('')+'</table></div>';
  return h;
}
function vInvite(){
  var d = S.d; if (!d) return '<div class="empty">Loading\u2026</div>';
  var url = d.url || '';
  var h = '<h2>\uD83D\uDCE3 Invite people</h2>'+nav();
  if (S.msg) h += '<div class="card alert"><b>'+e(S.msg)+'</b></div>';
  h += '<div class="card"><b>The link</b><p class="mute">One link. No password on the other end \u2014 they put in a name and an email and we send a code.</p>'+
    '<input id="wlU" value="'+e(url)+'" readonly onclick="this.select()">'+
    '<button class="btn" onclick="TTWALL.copy()">Copy the link</button>'+
    '<a class="btn ghost" href="'+e(url)+'" target="_blank" rel="noopener">Open it \u2197</a></div>';

  h += '<div class="card"><b>The code to scan</b>'+
    '<p class="mute">Put this on a flyer, a packing slip, a table at church, the back of a business card. It goes straight to The Wall.</p>'+
    '<div style="display:flex;gap:16px;flex-wrap:wrap;align-items:flex-start">'+
    '<img src="../wall/join-qr.png" alt="Scan to join The Wall" style="width:190px;height:190px;border:1px solid var(--line);border-radius:12px;background:#fff">'+
    '<div style="flex:1;min-width:220px">'+
    '<p class="mute">Three ready to use. Right-click \u2192 Save, or tap and hold on a phone.</p>'+
    '<a class="btn ghost sm" href="../wall/join-qr.png" download>The code on its own</a>'+
    '<a class="btn ghost sm" href="../wall/invite-card.png" download>Printable card (4\u00d76, 300 DPI)</a>'+
    '<a class="btn ghost sm" href="../wall/invite-square.png" download>Square, for Instagram</a>'+
    '</div></div></div>';

  h += '<div class="card"><b>Where to put it, in order</b>'+
    '<table><tr><th>Where</th><th>What it costs you</th><th>Why it works</th></tr>'+
    '<tr><td><b>In every package you ship</b></td><td>One printed card</td><td>They already bought. They already like it. Cheapest member you will ever get.</td></tr>'+
    '<tr><td><b>Your Instagram bio</b></td><td>Nothing</td><td>People who follow and never buy will still join a room.</td></tr>'+
    '<tr><td><b>Group-order flyers</b></td><td>Nothing, it is already printing</td><td>A church that orders once can see the next group\u2019s shirts.</td></tr>'+
    '<tr><td><b>Your ambassadors</b></td><td>One message</td><td>Give them the Ambassadors room and their posts carry a buy button.</td></tr>'+
    '</table></div>';

  h += '<div class="card"><b>Say the first thing</b><p class="mute">An empty room keeps people out. Put one post up before you send anybody the link \u2014 <b>Wall \u2192 Say something to everybody</b>.</p>'+
    '<button class="btn" onclick="TTWALL.go(\'dash\')">Go and post it</button></div>';
  return h;
}
function vSetup(){
  var d = S.d, s = S.set||{}; if (!d) return '<div class="empty">Loading…</div>';
  var names = {classic:'Classic (cream)',heavens:'Heavens',navy:'GGFG Navy',ocean:'Ocean',emerald:'Emerald',forest:'Forest',midnight:'Midnight Gold',ember:'Ember',purple:'Royal Purple',rose:'Rose Gold',slate:'Slate'};
  var h = '<h2>⚙️ Setup</h2>'+nav();
  if (S.msg) h += '<div class="card alert"><b>'+e(S.msg)+'</b></div>';
  if (S.err) h += '<div class="card alert red"><b class="err">'+e(S.err)+'</b></div>';
  h += '<div class="card"><b>What members see</b>'+
    '<p class="mute">Your link: <b>'+e(d.url||'')+'</b></p>'+
    '<label class="mute">Name of it</label><input id="stN" value="'+e(s.name||'')+'">'+
    '<label class="mute">One line under the name</label><input id="stT" value="'+e(s.tagline||'')+'">'+
    '<label class="mute">The welcome</label><textarea id="stW" rows="3">'+e(s.welcome||'')+'</textarea>'+
    '<label class="mute">The look members see</label><select class="f" id="stTh">'+
      Object.keys(names).map(function(k){ return '<option value="'+e(k)+'"'+((s.theme||'classic')===k?' selected':'')+'>'+e(names[k])+'</option>'; }).join('')+'</select>'+
    '<div class="filters" style="margin-top:8px">'+
      '<label class="toggle"><input type="checkbox" id="stM"'+((s.mode||'dark')==='dark'?' checked':'')+'> Dark</label>'+
      '<label class="toggle"><input type="checkbox" id="stO"'+(s.open?' checked':'')+'> Open to new members</label>'+
      '<label class="toggle"><input type="checkbox" id="stMo"'+(s.moderate?' checked':'')+'> Hold a new member\'s first post</label></div>'+
    '<label class="mute">House rules, one per line</label><textarea id="stR" rows="4">'+e((s.rules||[]).join('\n'))+'</textarea>'+
    '<label class="mute">Shops the green buy button may point at, one per line</label>'+
    '<textarea id="stS" rows="4">'+e((s.shops||[]).join('\n'))+'</textarea>'+
    '<p class="mute">A member tagging a product can only link to these. Subdomains count. Anything else is refused, so nobody can put a fake checkout on your wall.</p>'+
    '<button class="btn" onclick="TTWALL.saveSet()"'+(S.busy?' disabled':'')+'>'+(S.busy?'Saving…':'Save')+'</button>'+
    '<p class="mute">The look is whatever theme you pick here — members see your brand, not their own settings.</p></div>';

  h += '<div class="card"><b>Channels</b><p class="mute">The rooms inside The Wall. Drag nothing — just change the words and the order.</p>'+
    '<table><tr><th>Icon</th><th>Name</th><th>What it is for</th><th>Who posts</th><th class="r">Order</th></tr>'+
    (S.chans||[]).map(function(c,i){
      return '<tr><td><input value="'+e(c.icon||'')+'" style="width:60px" oninput="TTWALL.ch('+i+',\'icon\',this.value)"></td>'+
        '<td><input value="'+e(c.name||'')+'" oninput="TTWALL.ch('+i+',\'name\',this.value)"></td>'+
        '<td><input value="'+e(c.blurb||'')+'" oninput="TTWALL.ch('+i+',\'blurb\',this.value)"></td>'+
        '<td><select class="f" onchange="TTWALL.ch('+i+',\'post\',this.value)"><option value="all"'+(c.post!=='admin'?' selected':'')+'>Everybody</option>'+
        '<option value="admin"'+(c.post==='admin'?' selected':'')+'>Only you</option></select></td>'+
        '<td class="r"><input class="num" value="'+e(c.order||i+1)+'" oninput="TTWALL.ch('+i+',\'order\',this.value)"></td></tr>'; }).join('')+'</table>'+
    '<button class="btn ghost sm" onclick="TTWALL.addCh()">➕ Add a channel</button>'+
    '<button class="btn" onclick="TTWALL.saveCh()"'+(S.busy?' disabled':'')+'>Save channels</button></div>';
  return h;
}
function draw(){
  var b = $('wlBody'); if (!b) return;
  b.innerHTML = S.view==='members' ? vMembers() : (S.view==='setup' ? vSetup() : (S.view==='invite' ? vInvite() : vDash()));
}

window.TTWALL = {
  has: function(t){ return !!TABS[t]; },
  html: function(){ setTimeout(function(){ if (!S.d) load(); else draw(); }, 0);
    return '<div id="wlBody"><div class="empty">Loading The Wall\u2026</div></div>'; },
  bind: function(){ draw(); },
  go: function(v){ S.view=v; S.msg=''; S.err=''; draw(); window.scrollTo(0,0); },
  copy: function(){
    var el = $('wlU'); if (!el) return;
    var t = el.value;
    var done = function(){ S.msg='Link copied. Paste it anywhere.'; draw(); };
    if (navigator.clipboard) navigator.clipboard.writeText(t).then(done, function(){ el.select(); document.execCommand('copy'); done(); });
    else { el.select(); document.execCommand('copy'); done(); }
  },
  refresh: function(){ S.d=null; load(); },
  act: function(o,p){
    if (o==='kill' && !window.confirm('Delete it for good?')) return;
    op(o,{p:p}).then(function(r){ S.msg = r.error?'':'Done.'; S.err=r.error||''; load(); });
  },
  done: function(r){ op('doner',{r:r}).then(function(){ load(); }); },
  role: function(m,v){ op('role',{m:m,role:v}).then(function(){ S.msg='Changed.'; load(); }); },
  ban: function(m,on){ op(on?'ban':'unban',{m:m}).then(function(){ S.msg=on?'Banned.':'Back in.'; load(); }); },
  say: function(){
    if (S.busy) return;
    var t = ($('sayT')||{}).value||'';
    if (!t.trim()){ S.err='Write it first.'; draw(); return; }
    S.busy=true; S.say={text:t, ch:($('sayC')||{}).value||'news', pin:!!($('sayP')||{}).checked}; S.err=''; draw();
    op('say',{text:t, ch:S.say.ch, pin:S.say.pin}).then(function(r){
      S.busy=false;
      if (r.error){ S.err=r.error; draw(); return; }
      S.say={text:'',ch:'news',pin:true}; S.msg='Up on the wall.'; load();
    });
  },
  saveSet: function(){
    if (S.busy) return; S.busy=true; S.err=''; S.msg='';
    var s = {name:($('stN')||{}).value, tagline:($('stT')||{}).value, welcome:($('stW')||{}).value,
      theme:($('stTh')||{}).value, mode:(($('stM')||{}).checked?'dark':'light'),
      open:!!($('stO')||{}).checked, moderate:!!($('stMo')||{}).checked,
      rules:String(($('stR')||{}).value||'').split('\n').map(function(x){return x.trim();}).filter(Boolean),
      shops:String(($('stS')||{}).value||'').split('\n').map(function(x){return x.trim();}).filter(Boolean)};
    draw();
    op('settings',{settings:s}).then(function(r){
      S.busy=false;
      if (r.error){ S.err=r.error; draw(); return; }
      S.msg='Saved. Members see it on their next refresh.'; load();
    });
  },
  ch: function(i,k,v){ if (S.chans && S.chans[i]) S.chans[i][k]=v; },
  addCh: function(){
    var k = window.prompt('A short one-word key for it (letters and numbers only):','newroom');
    if (!k) return;
    S.chans.push({key:String(k).toLowerCase().replace(/[^a-z0-9]/g,''), name:'New room', blurb:'', post:'all', order:S.chans.length+1, icon:'💬'});
    draw();
  },
  saveCh: function(){
    if (S.busy) return; S.busy=true; S.err=''; draw();
    op('channels',{channels:S.chans}).then(function(r){
      S.busy=false;
      if (r.error){ S.err=r.error; draw(); return; }
      S.msg='Channels saved.'; load();
    });
  }
};
(function(){
  function add(){
    var nav = document.getElementById('tabs');
    if (!nav || !nav.querySelector('button[data-t]')) return setTimeout(add, 250);
    if (nav.querySelector('button[data-t="wall"]')) return;
    var b = document.createElement('button');
    b.type='button'; b.dataset.t='wall'; b.setAttribute('aria-pressed','false');
    b.innerHTML = '🧱 The Wall <span class="n" id="n-wall" hidden></span>';
    var after = nav.querySelector('button[data-t="lab"]') || nav.querySelector('button[data-t="narr"]') || nav.querySelector('button[data-t="orl"]');
    if (after && after.nextSibling) nav.insertBefore(b, after.nextSibling); else nav.insertBefore(b, nav.firstChild);
    /* desk/social.html has been live since Oct 27 with no button on it. Give it one. */
    if (!nav.querySelector('a[data-t="social"]')) {
      var a = document.createElement('a');
      a.href = 'social.html'; a.dataset.t = 'social';
      a.textContent = '\uD83D\uDCF1 Social';
      a.style.cssText = 'flex:0 0 auto;border:1px solid var(--line);background:#fff;border-radius:999px;padding:7px 13px;font:600 14px system-ui;color:var(--ink);text-decoration:none;display:inline-block';
      if (b.nextSibling) nav.insertBefore(a, b.nextSibling); else nav.appendChild(a);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', add); else add();
})();
})();
