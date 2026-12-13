/* 3G's Command Center: RIGHT NOW (TTNOW).
   Sits at the top of the Dashboard and answers one question before any chart does:
   what is the single next thing to do. Pulls from the print queue, the call list,
   The Wall and the spend meter. Read-only - it never changes anything. */
(function(){
var S = {calls:null, wall:null, costs:null, at:0, loading:false, done:false};
function e(s){ return String(s==null?'':s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function K(){ try { return sessionStorage.getItem('ttDesk') || ''; } catch(x){ return ''; } }
function j(u, opt){ return fetch(u, opt || {headers:{'X-TT-Key':K()}, cache:'no-store'})
  .then(function(r){ return r.json(); }).catch(function(){ return null; }); }
function today(){ var d=new Date(); d.setHours(0,0,0,0); return d; }
function ymd(d){ return d.toISOString().slice(0,10); }
function m2(n){ var v=+n||0; return '$'+v.toFixed(v<1&&v>0?4:2); }

function load(){
  if (S.loading) return Promise.resolve();
  S.loading = true;
  var K2 = {headers:{'X-TT-Key':K()}, cache:'no-store'};
  return Promise.all([
    j('../api/machine.php?a=all&b=orlando', K2),
    fetch('../api/wall.php', {method:'POST', headers:{'Content-Type':'application/json','X-TT-Key':K()},
      body:JSON.stringify({a:'admin', op:'dash'})}).then(function(r){ return r.json(); }).catch(function(){ return null; }),
    j('../api/costs.php', K2)
  ]).then(function(r){
    S.calls = r[0]; S.wall = r[1]; S.costs = r[2]; S.at = Date.now(); S.loading = false; S.done = true;
  });
}

/* every outstanding thing, worst first */
function jobs(){
  var out = [], t = ymd(today());

  // leads due today or overdue
  if (S.calls && S.calls.all) {
    var due = S.calls.all.filter(function(L){
      return !L.archived && !L.spam && L.stage !== 'won' && L.stage !== 'lost' && L.next && L.next <= t; });
    var late = due.filter(function(L){ return L.next < t; }).length;
    if (due.length) out.push({
      n: due.length, w: 90 + late,
      t: due.length + ' call' + (due.length===1?'':'s') + ' due' + (late ? ' (' + late + ' already late)' : ''),
      s: late ? 'Somebody has been waiting on you.' : 'The machine has the words ready.',
      b: 'Open the call list', go: 'machine', cls: late ? 'neg' : ''
    });
  }
  // The Wall: first posts held, reports
  if (S.wall && S.wall.stats) {
    var st = S.wall.stats;
    if (st.held) out.push({ n: st.held, w: 70,
      t: st.held + ' post' + (st.held===1?'':'s') + ' waiting for you',
      s: 'A new member cannot be seen until you let them through.',
      b: 'Open The Wall', go: 'wall', cls: 'neg' });
    if (st.reports) out.push({ n: st.reports, w: 95,
      t: st.reports + ' report' + (st.reports===1?'':'s') + ' on The Wall',
      s: 'Somebody flagged a post.', b: 'Look at it', go: 'wall', cls: 'neg' });
    if (!st.posts && !st.held) out.push({ n: 0, w: 40,
      t: 'The Wall is empty',
      s: 'An empty room turns people around. Put one post up before you hand out the link.',
      b: 'Post the first one', go: 'wall' });
    else if (st.members && st.members < 10) out.push({ n: st.members, w: 20,
      t: st.members + ' member' + (st.members===1?'':'s') + ' on The Wall',
      s: 'Print the card and drop one in every package you ship.',
      b: 'Get the invite kit', go: 'wall' });
  }
  // spend: anything at or near its limit
  if (S.costs && S.costs.tools) {
    S.costs.tools.forEach(function(x){
      if (x.cap > 0 && x.usd >= x.cap) out.push({ n: 0, w: 85,
        t: x.name + ' has hit its limit', s: 'It has stopped spending until you raise it or the month turns.',
        b: 'Open Running costs', go: 'costs', cls: 'neg' });
      else if (x.cap > 0 && x.usd >= x.cap * 0.8) out.push({ n: 0, w: 45,
        t: x.name + ' is close to its limit', s: m2(x.usd) + ' of ' + m2(x.cap) + ' this month.',
        b: 'Open Running costs', go: 'costs' });
    });
  }
  out.sort(function(a,b){ return b.w - a.w; });
  return out;
}

window.TTNOW = {
  block: function(){
    if (!S.done) return '';
    var J = jobs();
    if (!J.length) return '<div class="card" style="border-left:4px solid var(--green)">' +
      '<div class="big">Nothing is waiting on you.</div>' +
      '<p class="mute" style="margin:4px 0 0">No calls due, nothing held on The Wall, nothing over its limit. ' +
      'Good day to make something.</p></div>';
    var top = J[0], rest = J.slice(1, 4);
    var h = '<div class="card alert' + (top.cls === 'neg' ? ' red' : '') + '">' +
      '<div class="l" style="color:var(--mute);font-size:12px;text-transform:uppercase;letter-spacing:.05em">Right now</div>' +
      '<div class="big" style="font-size:1.25rem;margin:2px 0 2px">' + e(top.t) + '</div>' +
      '<p class="mute" style="margin:0 0 6px">' + e(top.s) + '</p>' +
      '<button class="btn" onclick="TTNOW.go(\'' + e(top.go) + '\')">' + e(top.b) + '</button>';
    if (rest.length) {
      h += '<div class="chips" style="margin-top:10px">' + rest.map(function(x){
        return '<button class="chip" onclick="TTNOW.go(\'' + e(x.go) + '\')">' + e(x.t) + '</button>'; }).join('') + '</div>';
    }
    return h + '</div>';
  },
  go: function(tab){
    var b = document.querySelector('nav#tabs button[data-t="' + tab + '"]');
    if (b) { b.click(); return; }
    if (window.TT && TT.go) TT.go(tab);
  },
  refresh: function(){ S.done=false; load().then(repaint); }
};

/* This finishes loading AFTER the Dashboard has already drawn, so it has to ask the
   Dashboard to draw again. If that module is not there, re-click the tab instead. */
function repaint(){
  var b = document.querySelector('nav#tabs button[data-t="dash"]');
  if (!b || b.getAttribute('aria-pressed') !== 'true') return;   // he is looking at something else
  if (window.TTDASH && TTDASH.bind) { TTDASH.bind(); return; }
  b.click();
}
(function start(){
  var tries = 0;
  function go(){
    if (!K()) { if (++tries > 240) return; return setTimeout(go, 1500); }   // wait until he signs in, give up after an hour
    load().then(repaint);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function(){ setTimeout(go, 900); });
  else setTimeout(go, 900);
})();
})();
