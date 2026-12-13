/* 3G's Command Center: THE NARRATOR (TTNAR).
   One narration engine for everything. Paste a script, pick a voice, make the audio,
   and share a link that plays it with the slides. Backend: ../api/narrator.php */
(function(){
var TABS = {narr:'The Narrator'};
var S = {list:null, cur:null, msg:'', busy:false, meta:null, view:'list'};
var DECK = [
{"k":"cover","title":"The Outreach Machine","img":"/narrate/slides/cover.jpg","text":"This is the Outreach Machine. One call list, one set of scripts, one scoreboard, pointed at whichever business you pick. It was built on October thirty-first, twenty twenty-six, and from here to the end of the year it is how we go and get customers."},
{"k":"problem","title":"Posting was never the problem","img":"/narrate/slides/problem.jpg","text":"Posting was never the problem. Ads and graphics are conversion assets. They work on people who already found you. What we did not have was a way to go and get a customer on purpose. Forty Orlando churches sat in a spreadsheet nobody opened. Now, you open the tab, and the next call is already at the top."},
{"k":"one-machine","title":"One machine, four businesses","img":"/narrate/slides/one-machine.jpg","text":"One machine runs four businesses. G P T S airport transfers, where we hold a flat rate for a property's guests. Orlando group orders, three shirt designs free in twenty-four hours. G G F G fundraising, where the group keeps five dollars a shirt and puts up nothing. And three G's A I Web Solutions, a free written website audit. Each one carries its own goal."},
{"k":"switcher","title":"Tap the name, everything re-aims","img":"/narrate/slides/switcher.jpg","text":"You tap the name at the top, and everything re-aims. Different leads. Different scripts. Different prices. Different deadlines. Different goal. The number beside each name is how many leads that business has waiting on you."},
{"k":"scoreboard","title":"The number, not the feeling","img":"/narrate/slides/scoreboard.jpg","text":"Every business has one number that tells you whether it worked. Underneath it: calls made, how many got something sent, who is interested, who has been quoted, and how many are still untouched. If the top number is not moving, nothing else on the screen matters."},
{"k":"calllist","title":"Call these now","img":"/narrate/slides/calllist.jpg","text":"Call these now. The list sorts itself. Interested first, then anyone waiting on a quote, then everyone due a follow-up. The green button dials. The last note is right there, so you remember who you spoke to before they even pick up. Ten calls a day is the whole job."},
{"k":"outcomes","title":"One tap after every call","img":"/narrate/slides/outcomes.jpg","text":"After every call, you tap what happened. You never pick a date. No answer sets you back in two days. Call back, one day. Interested, one day. Sent it, three days. Not now, three weeks. Nothing falls through, and nothing has to be remembered. That is the part that makes follow-up actually happen."},
{"k":"script","title":"The words are already written","img":"/narrate/slides/script.jpg","text":"The words are already written. Their name, their business, your price, all filled in before you open it. And the right one is flagged for you. Never called them? The phone script. Interested? The email. Already sent it? The day-three follow-up. Copy, paste, send, then tap what happened."},
{"k":"prices","title":"It cannot quote you into a loss","img":"/narrate/slides/prices.jpg","text":"It cannot quote you into a loss. Margins are worked out from your real cost table every single time the page loads. Blank cost, Stripe, the seven percent tax we absorb, and one-box postage. Crewneck and hoodie prices are solved backwards to hold the same share. Try to build a page under thirty-five percent, and it refuses, and tells you which tier to pick instead."},
{"k":"rates","title":"Every business carries its own card","img":"/narrate/slides/rates.jpg","text":"Every business carries its own card. Switch to G P T S and the ladder becomes the rate card. Switch to A I Web Solutions and it becomes the five packages. Every price came off your own live pages. None were invented. And underneath each card sit the rules you do not break."},
{"k":"inbound","title":"They can come to you too","img":"/narrate/slides/inbound.jpg","text":"They can come to you, too. Four free-offer pages are live, one per business. A flat rate for your guests. Three shirt designs, free. A fundraiser that costs the group nothing. A free website audit. Every form lands in that business's call list and emails you the moment it is sent. The flyers carry a Q R code straight to the page."},
{"k":"editable","title":"Every word is yours to change","img":"/narrate/slides/editable.jpg","text":"Every word is yours to change. The businesses are data, not code. Open Edit this business and change the name, the brand, the phone, the offer line, who you call, the rate card, the rules, the dates, and every script, word for word. Start a brand new business from scratch, or put any one back the way it shipped. A fifth business takes minutes, not a rebuild."},
{"k":"nextbuild","title":"What we build next","img":"/narrate/slides/nextbuild.jpg","text":"Here is what we build next, and what it replaces. A Lead Finder instead of Apollo. Sequences instead of Close and HubSpot. Send from the tool instead of Lemlist. Source tracking instead of CallRail. A money forecast instead of Pipedrive. That stack runs four hundred to nine hundred dollars a month. We build it once, and we own it."},
{"k":"firstmove","title":"Ten calls. Today.","img":"/narrate/slides/firstmove.jpg","text":"The single next move is ten calls today. Open the Outreach Machine. Work Call these now from the top down, and tap what happened after every single one. The machine does not make the call. It makes sure the right call is always on top, the words are ready, and nobody gets forgotten. Kings don't quit."}
];
function $(i){ return document.getElementById(i); }
function e(s){ return String(s==null?'':s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function q(s){ return String(s==null?'':s).replace(/\\/g,'\\\\').replace(/'/g,"\\'"); }
function K(){ try { return sessionStorage.getItem('ttDesk') || ''; } catch(x){ return ''; } }
function get(p){ return fetch('../api/narrator.php' + p, {headers:{'X-TT-Key':K()}, cache:'no-store'}).then(function(r){ return r.json(); }); }
function post(b){ return fetch('../api/narrator.php', {method:'POST', headers:{'Content-Type':'application/json','X-TT-Key':K()}, body:JSON.stringify(b)}).then(function(r){ return r.json(); }); }
function load(){ return get('?a=list').then(function(d){ S.list = d.projects || []; S.meta = d; draw(); }); }
function copy(t, btn){ var done=function(){ var o=btn.getAttribute('data-l')||btn.textContent; btn.setAttribute('data-l',o); btn.textContent='Copied ✓'; setTimeout(function(){btn.textContent=o;},1500); };
  if (navigator.clipboard) navigator.clipboard.writeText(t).then(done, function(){ window.prompt('Copy this:', t); }); else window.prompt('Copy this:', t); }

function blank(){ return {id:'', title:'', sub:'', voice:'onyx', model:'gpt-4o-mini-tts', speed:1, tone_key:'authority', tone:'', live:true, items:[{k:'s1',title:'',text:'',img:'',hash:''}]}; }
function meter(){
  var m = S.meta || {}; if (!m.cap) return '';
  var pct = Math.min(100, Math.round((m.used||0)/m.cap*100));
  return '<div class="nr-meter"><div class="nr-bar"><i style="width:'+pct+'%"></i></div><span>'+(m.used||0).toLocaleString()+' of '+(m.cap||0).toLocaleString()+' characters used this month</span></div>';
}
function vList(){
  var h = '<h2 class="nr-h">🎙 The Narrator</h2><p class="nr-mute">One voice engine for everything: decks, landing pages, ads, walkthroughs. Paste a script, pick a voice, make the audio, and send one link that plays it.</p>' + meter();
  if (S.meta && !S.meta.ready) h += '<div class="nr-err">The voice engine is not switched on for this server yet. Add the key in api/services-config.php and it works everywhere.</div>';
  h += '<div class="nr-acts"><button class="nr-b gold" onclick="TTNAR.make()">➕ New narration</button>' +
       '<button class="nr-b" onclick="TTNAR.fromDeck()">🎯 Narrate the Outreach Machine deck</button>' +
       '<button class="nr-b" onclick="TTNAR.refresh()">↻ Refresh</button></div>';
  if (S.msg) h += '<div class="nr-msg">'+e(S.msg)+'</div>';
  var L = S.list || [];
  if (!L.length) return h + '<div class="nr-empty">Nothing narrated yet. Tap <b>Narrate the Outreach Machine deck</b> to hear what it sounds like.</div>';
  return h + L.map(function(p){
    return '<div class="nr-card"><div class="nr-head"><div><b class="nr-t">'+e(p.title)+'</b><div class="nr-sub">'+p.done+' of '+p.items+' lines ready · voice '+e(p.voice)+(p.live?'':' · not shared yet')+'</div></div>'+
      (p.done===p.items&&p.items?'<em class="nr-ok">Ready</em>':'<em class="nr-wait">'+(p.items-p.done)+' to go</em>')+'</div>'+
      '<div class="nr-acts"><button class="nr-b" onclick="TTNAR.open(\''+q(p.id)+'\')">Open</button>'+
      '<a class="nr-b" href="'+e(p.url)+'" target="_blank" rel="noopener">▶ Play it</a>'+
      '<button class="nr-b sm" onclick="TTNAR.copyText(this,\''+q(p.url)+'\')">Copy the link</button></div></div>';
  }).join('');
}
function vEdit(){
  var P = S.cur, m = S.meta || {};
  var done = P.items.filter(function(x){ return x.hash; }).length;
  var h = '<div class="nr-acts"><button class="nr-b" onclick="TTNAR.back()">← All narrations</button></div>';
  h += '<h2 class="nr-h">'+e(P.title || 'New narration')+'</h2>' + meter();
  if (S.msg) h += '<div class="nr-msg">'+e(S.msg)+'</div>';
  h += '<div class="nr-card"><b class="nr-lb">The basics</b><div class="nr-form">' +
    '<label>Name<input value="'+e(P.title)+'" oninput="TTNAR.set(\'title\',this.value)" placeholder="The Outreach Machine"></label>' +
    '<label>Subtitle<input value="'+e(P.sub)+'" oninput="TTNAR.set(\'sub\',this.value)" placeholder="Narrated walkthrough"></label>' +
    '<label>Voice<select onchange="TTNAR.set(\'voice\',this.value)">' + Object.keys(m.voices||{}).map(function(k){ return '<option value="'+e(k)+'"'+(P.voice===k?' selected':'')+'>'+e(m.voices[k])+'</option>'; }).join('') + '</select></label>' +
    '<label>How it should sound<select onchange="TTNAR.set(\'tone_key\',this.value)">' + Object.keys(m.tones||{}).map(function(k){ return '<option value="'+e(k)+'"'+(P.tone_key===k?' selected':'')+'>'+e(k.charAt(0).toUpperCase()+k.slice(1))+'</option>'; }).join('') + '</select></label>' +
    '<label>Quality<select onchange="TTNAR.set(\'model\',this.value)">' + Object.keys(m.models||{}).map(function(k){ return '<option value="'+e(k)+'"'+(P.model===k?' selected':'')+'>'+e(m.models[k])+'</option>'; }).join('') + '</select></label>' +
    '<label>Speed<input type="number" step="0.05" min="0.7" max="1.3" value="'+e(P.speed)+'" oninput="TTNAR.set(\'speed\',this.value)"></label>' +
    '</div><p class="nr-mute" style="margin-bottom:0">Changing the voice, tone or speed means the lines get made again.</p></div>';
  h += '<div class="nr-card"><b class="nr-lb">The script · '+done+' of '+P.items.length+' ready</b>' +
    P.items.map(function(it,i){
      return '<div class="nr-item"><div class="nr-row"><span class="nr-n">'+(i+1)+'</span>' +
        '<input class="nr-ti" value="'+e(it.title)+'" oninput="TTNAR.item('+i+',\'title\',this.value)" placeholder="Slide title (optional)">' +
        (it.hash?'<em class="nr-ok">voiced</em>':'<em class="nr-wait">not voiced</em>')+
        '<button class="nr-b sm" onclick="TTNAR.del('+i+')">✕</button></div>' +
        '<textarea rows="3" oninput="TTNAR.item('+i+',\'text\',this.value)" placeholder="What the narrator says here">'+e(it.text)+'</textarea>' +
        '<input class="nr-img" value="'+e(it.img)+'" oninput="TTNAR.item('+i+',\'img\',this.value)" placeholder="Picture for this slide (optional) e.g. /narrate/slides/cover.jpg">' +
        (it.hash && P.id ? '<div class="nr-acts"><button class="nr-b sm" onclick="TTNAR.listen(\''+q(P.id)+'\','+i+',this)">▶ Listen</button></div>' : '') +
        '</div>';
    }).join('') +
    '<div class="nr-acts"><button class="nr-b sm" onclick="TTNAR.add()">+ Add a line</button>' +
    '<button class="nr-b sm" onclick="TTNAR.paste()">📋 Paste a whole script</button></div></div>';
  h += '<div class="nr-card"><div class="nr-acts">' +
    '<button class="nr-b gold" onclick="TTNAR.save()">Save</button>' +
    '<button class="nr-b green" onclick="TTNAR.build()">🎙 Make the audio</button>' +
    (P.id ? '<a class="nr-b" href="/narrate/?p='+encodeURIComponent(P.id)+'" target="_blank" rel="noopener">▶ Play it</a>' +
            '<button class="nr-b sm" onclick="TTNAR.copyText(this,\''+q(location.origin+'/narrate/?p='+P.id)+'\')">Copy the link</button>' +
            '<button class="nr-b sm" onclick="TTNAR.remove()">Delete</button>' : '') +
    '</div><p class="nr-mute" style="margin-bottom:0">Making the audio runs in batches, so a long script takes a few taps. It only pays for lines it has not voiced before.</p></div>';
  return h;
}
function draw(){ var b=$('nrBody'); if(!b) return; if(!S.list && !S.cur){ b.innerHTML='<div class="nr-empty">Loading…</div>'; return; } b.innerHTML = S.cur ? vEdit() : vList(); }
var CSS = '<style>' +
'.nr-wrap{font:16px/1.5 system-ui,-apple-system,Segoe UI,sans-serif;color:#2A241E;max-width:1000px;margin:0 auto}' +
'.nr-h{font-size:1.5rem;margin:14px 0 8px}.nr-mute{color:#6b5d4a;margin-bottom:12px}' +
'.nr-acts{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0}' +
'.nr-b{appearance:none;border:2px solid #2A241E;background:#fff;color:#2A241E;font:800 15px/1 system-ui;padding:12px 15px;border-radius:12px;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center}' +
'.nr-b.gold{background:#C9A24E;border-color:#C9A24E;color:#14110D}.nr-b.green{background:#1F8A4C;border-color:#1F8A4C;color:#fff}' +
'.nr-b.sm{font-size:13px;padding:8px 11px;border-width:1px}' +
'.nr-card{background:#fff;border:2px solid #e7dcc8;border-radius:14px;padding:14px 16px;margin-bottom:12px}' +
'.nr-lb{display:block;font-size:1.05rem;margin-bottom:10px}' +
'.nr-head{display:flex;justify-content:space-between;gap:10px;align-items:flex-start}' +
'.nr-t{font-size:1.15rem;display:block}.nr-sub{font-size:14px;color:#6b5d4a;margin-top:2px}' +
'.nr-ok{font-style:normal;font-size:12px;font-weight:800;background:#e3f3ea;color:#1c5340;border-radius:999px;padding:4px 10px;white-space:nowrap}' +
'.nr-wait{font-style:normal;font-size:12px;font-weight:800;background:#fef3c7;color:#92400e;border-radius:999px;padding:4px 10px;white-space:nowrap}' +
'.nr-form{display:grid;grid-template-columns:1fr 1fr;gap:10px}' +
'.nr-form label{display:flex;flex-direction:column;gap:4px;font-size:13px;font-weight:700;color:#5b4d3a}' +
'.nr-form input,.nr-form select,.nr-item textarea,.nr-item input{font:inherit;font-size:15px;border:2px solid #e0d3c0;border-radius:10px;padding:10px 11px;width:100%;box-sizing:border-box}' +
'.nr-item{border:2px solid #efe4d0;border-radius:12px;padding:11px;margin-bottom:9px;background:#FBF6EE}' +
'.nr-item textarea{min-height:76px;line-height:1.5;margin-bottom:7px}' +
'.nr-row{display:flex;gap:8px;align-items:center;margin-bottom:7px}' +
'.nr-n{background:#14110D;color:#F3D27A;font:800 14px/1 system-ui;border-radius:8px;padding:9px 11px}' +
'.nr-img{font-size:13px!important;color:#6b5d4a}' +
'.nr-msg{background:#e3f3ea;border:2px solid #2E7D5E;color:#1c5340;border-radius:12px;padding:11px 14px;margin:10px 0;font-weight:700}' +
'.nr-err{background:#fff1f3;border:2px solid #E11D48;color:#9f1239;border-radius:12px;padding:12px 14px;font-weight:700;margin:10px 0}' +
'.nr-empty{background:#FBF6EE;border:2px dashed #d9c9a8;border-radius:14px;padding:18px;color:#5b4d3a}' +
'.nr-meter{margin:10px 0}.nr-bar{background:#efe4d0;border-radius:999px;height:10px;overflow:hidden}' +
'.nr-bar i{display:block;height:100%;background:linear-gradient(90deg,#C9A24E,#F3D27A)}' +
'.nr-meter span{font-size:13px;color:#6b5d4a}' +
'@media(max-width:760px){.nr-form{grid-template-columns:1fr}}' +
'</style>';
window.TTNAR = {
  has: function(t){ return !!TABS[t]; },
  html: function(){ setTimeout(function(){ if (!S.list) load(); else draw(); }, 0); return CSS + '<div class="nr-wrap"><div id="nrBody"><div class="nr-empty">Loading…</div></div></div>'; },
  bind: function(){ draw(); },
  refresh: function(){ S.msg=''; S.list=null; draw(); load(); },
  back: function(){ S.cur=null; S.msg=''; S.list=null; draw(); load(); },
  make: function(){ S.cur = blank(); S.msg=''; draw(); window.scrollTo(0,0); },
  fromDeck: function(){ S.cur = blank(); S.cur.title='The Outreach Machine'; S.cur.sub='Narrated walkthrough · 14 slides';
    S.cur.items = DECK.map(function(x){ return {k:x.k, title:x.title, text:x.text, img:x.img, hash:''}; });
    S.msg='Loaded the 14-slide walkthrough. Pick a voice, Save, then Make the audio.'; draw(); window.scrollTo(0,0); },
  set: function(k,v){ S.cur[k] = (k==='speed') ? parseFloat(v)||1 : v; if (k==='voice'||k==='tone_key'||k==='model'||k==='speed') { S.cur.items.forEach(function(it){ it.hash=''; }); draw(); } },
  item: function(i,f,v){ S.cur.items[i][f]=v; if (f==='text') S.cur.items[i].hash=''; },
  add: function(){ S.cur.items.push({k:'s'+(S.cur.items.length+1),title:'',text:'',img:'',hash:''}); draw(); },
  del: function(i){ S.cur.items.splice(i,1); draw(); },
  paste: function(){
    var t = window.prompt('Paste the whole script. Leave a blank line between slides.');
    if (!t) return;
    var parts = t.split(/\n\s*\n/).map(function(x){ return x.trim(); }).filter(Boolean);
    S.cur.items = parts.map(function(x,i){
      var m = x.match(/^##\s*(.+?)\n([\s\S]+)$/);
      return {k:'s'+(i+1), title:m?m[1].trim():'', text:(m?m[2]:x).trim(), img:'', hash:''};
    });
    S.msg = 'Split into ' + S.cur.items.length + ' lines.'; draw();
  },
  copyText: function(btn,t){ copy(t,btn); },
  listen: function(id,i,btn){ var au=new Audio('../api/narrator.php?a=play&p='+encodeURIComponent(id)+'&i='+i); au._tt=1; btn.textContent='▶ Playing'; au.onended=function(){btn.textContent='▶ Listen';}; au.play().catch(function(){ btn.textContent='Could not play'; }); },
  save: function(){
    if (S.busy) return;
    if (!String(S.cur.title||'').trim()){ S.msg='Give it a name first.'; draw(); return; }
    S.busy=true; S.msg='Saving…'; draw();
    var b = JSON.parse(JSON.stringify(S.cur)); b.a='save';
    post(b).then(function(r){ S.busy=false;
      if (r.error){ S.msg=r.error; draw(); return; }
      S.cur = r.project; S.msg='Saved. Now tap Make the audio.'; draw(); });
  },
  build: function(){
    if (S.busy) return;
    if (!S.cur.id){ S.msg='Save it first.'; draw(); return; }
    S.busy=true; S.msg='Making the audio…'; draw();
    var step = function(){
      post({a:'make', id:S.cur.id}).then(function(r){
        if (r.project) S.cur = r.project;
        if (S.meta && r.used != null) S.meta.used = r.used;
        if (r.error){ S.busy=false; S.msg=r.error; draw(); return; }
        if (r.left > 0 && r.made > 0){ S.msg='Making the audio… '+r.left+' lines to go.'; draw(); setTimeout(step, 400); return; }
        S.busy=false;
        S.msg = r.left > 0 ? ('Stopped with '+r.left+' lines to go. Tap Make the audio again.') : 'Done. Every line is voiced — tap Play it.';
        draw();
      });
    };
    step();
  },
  remove: function(){
    if (!S.cur.id) return;
    if (!confirm('Delete this narration? The link stops working.')) return;
    post({a:'delete', id:S.cur.id}).then(function(){ S.cur=null; S.list=null; S.msg='Deleted.'; draw(); load(); });
  }
};
(function(){
  function add(){
    var nav = document.getElementById('tabs');
    if (!nav || !nav.querySelector('button[data-t]')) return setTimeout(add, 250);
    if (nav.querySelector('button[data-t="narr"]')) return;
    var b = document.createElement('button');
    b.type='button'; b.dataset.t='narr'; b.setAttribute('aria-pressed','false');
    b.innerHTML = '🎙 The Narrator <span class="n" id="n-narr" hidden></span>';
    var first = nav.querySelector('button[data-t="orl"]');
    if (first && first.nextSibling) nav.insertBefore(b, first.nextSibling); else nav.insertBefore(b, nav.firstChild);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', add); else add();
})();
})();
