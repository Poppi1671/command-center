/* Command Center: Q4 Scoreboard. Are we on pace for the Q4 true-profit goal, and did today's work happen?
   Reads api/money.php (cents) and api/crm.php. Writes nothing to the server; the daily checklist lives in this browser. */
(function(){
var K = function(){ try { return sessionStorage.getItem('ttDesk') || ''; } catch(e){ return ''; } };
var S = {m:null, c:null, loaded:false};
var DATES = [['2026-11-27', 'Black Friday'], ['2026-12-01', 'Giving Tuesday'], ['2026-12-12', 'Christmas order cutoff'], ['2026-12-31', 'Q4 ends']];
var PLAN = [['Group orders', 'groups', 24, '2 a week · ~30 shirts each', 11000], ['GGFG fundraisers', 'funds', 8, '~75 items each', 7200], ['Online orders', 'online', 300, 'Black Friday → Christmas push', 4500], ['Repeat, referrals, custom', 'other', 0, 'steady trickle', 2500]];
var TASKS = ['Contact 10 groups from the send queue', 'Follow up with everyone due today', 'Post once with a store link', 'Clear "Needs you now" on the Dashboard', 'Log every call and text in the CRM'];
function e(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function $(id){ return document.getElementById(id); }
function m(cents){ var d = Math.round((+cents || 0) / 100); return (d < 0 ? '-$' : '$') + Math.abs(d).toLocaleString('en-US'); }
function api(p){ return fetch('../api/' + p, {headers:{'X-TT-Key':K()}, cache:'no-store'}).then(function(r){ return r.json(); }).catch(function(){ return {}; }); }
function day(d){ return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function load(){ Promise.all([api('money.php'), api('crm.php')]).then(function(r){ S.m = r[0] || {}; S.c = r[1] || {}; S.loaded = true; draw(); }); }
function checks(){ try { return JSON.parse(localStorage.getItem('ttQ4day_' + day(new Date())) || '[]'); } catch(e){ return []; } }
function view(){
  var now = new Date(), y = now.getFullYear(), start = new Date(y, 9, 1), end = new Date(y, 11, 31, 23, 59);
  var totalDays = 92, elapsed = Math.min(totalDays, Math.max(0, Math.floor((now - start) / 864e5) + 1)), left = Math.max(1, totalDays - elapsed + 1);
  var set = (S.m.settings || {}), goal = (+set.q4_goal || 25000) * 100, q4 = ((S.m.periods || {}).q4 || {}), profit = +q4.profit || 0;
  var pct = goal ? Math.min(1, profit / goal) : 0, paceTarget = goal * elapsed / totalDays, ahead = profit - paceTarget, perDay = Math.max(0, (goal - profit) / left);
  // CRM activity
  var cs = (S.c.contacts || []), wk = new Date(now - 7 * 864e5).toISOString(), today = day(now);
  var touches7 = 0, touchesToday = 0, wonWeek = 0, groupsWon = 0, fundsWon = 0, due = 0;
  cs.forEach(function(c){
    (c.notes || []).forEach(function(n){
      if (/^(call|email|text|meeting)$/.test(n.kind) && n.t >= wk){ touches7++; if (n.t.slice(0, 10) === today) touchesToday++; }
      if (n.kind === 'stage' && /Won/.test(n.text) && n.t >= wk) wonWeek++;
    });
    if (c.stage === 'won' && c.source !== 'Customer'){ if (/fundrais|ggfg/i.test((c.tags || []).join(' ') + ' ' + c.brand)) fundsWon++; else groupsWon++; }
    if (c.next && c.next <= today && c.stage !== 'won' && c.stage !== 'lost') due++;
  });
  var actual = {groups:groupsWon, funds:fundsWon, online:+q4.orders || 0, other:null};
  var done = checks();
  var status = ahead >= 0 ? ['ahead', 'On pace', 'You are ' + m(ahead) + ' ahead of where the goal needs you today.'] : ['behind', 'Behind pace', 'You are ' + m(-ahead) + ' behind where the goal needs you today. Group orders close the gap fastest.'];
  return '<div class="sb-hero"><div><small>Q4 ' + y + ' · TRUE PROFIT GOAL</small><h2>' + m(profit) + ' <span>of ' + m(goal) + '</span></h2>' +
    '<div class="sb-bar" role="img" aria-label="' + Math.round(pct * 100) + '% of goal; pace marker at ' + Math.round(paceTarget / goal * 100) + '%"><i style="width:' + (pct * 100).toFixed(1) + '%"></i><b style="left:' + Math.min(100, paceTarget / goal * 100).toFixed(1) + '%" title="Where you should be today"></b></div>' +
    '<p class="sb-' + status[0] + '"><strong>' + status[1] + '.</strong> ' + status[2] + '</p></div>' +
    '<div class="sb-kpis"><div><b>' + left + '</b><span>days left</span></div><div><b>' + m(perDay) + '</b><span>profit needed per day</span></div><div><b>' + (+q4.orders || 0) + '</b><span>Q4 orders</span></div></div></div>' +
   '<div class="sb-grid"><section class="sb-card"><h3>This week</h3>' +
    meter('Groups contacted', touches7, 50) + meter('Deals won', wonWeek, 3) + '<p class="mute" style="margin:8px 0 0">Targets: 50 contacts and 2 group orders + 1 fundraiser a week. Log calls, texts and emails in the CRM so they count.</p>' +
    (due ? '<button class="btn" style="margin-top:12px" onclick="TTQ4.go(\'crm\')">Work ' + due + ' follow-up' + (due > 1 ? 's' : '') + ' due now →</button>' : '') + '</section>' +
   '<section class="sb-card"><h3>Today\'s 5 <span class="mute">' + done.length + '/5 · ' + touchesToday + ' contacts logged</span></h3>' +
    TASKS.map(function(t, i){ var on = done.indexOf(i) >= 0; return '<label class="sb-task' + (on ? ' on' : '') + '"><input type="checkbox"' + (on ? ' checked' : '') + ' onchange="TTQ4.tick(' + i + ',this.checked)"> ' + e(t) + '</label>'; }).join('') + '</section></div>' +
   '<section class="sb-card"><h3>The plan to ' + m(goal) + '</h3><table class="sb-table"><thead><tr><th>Source</th><th>How</th><th class="r">Q4 target</th><th class="r">Done so far</th><th class="r">Planned profit</th></tr></thead><tbody>' +
    PLAN.map(function(p){ var a = actual[p[1]]; return '<tr><td><b>' + p[0] + '</b></td><td class="mute">' + p[3] + '</td><td class="r">' + (p[2] || '—') + '</td><td class="r">' + (a == null ? '—' : a + (p[2] ? ' <span class="mute">(' + Math.round(a / p[2] * 100) + '%)</span>' : '')) + '</td><td class="r">$' + p[4].toLocaleString('en-US') + '</td></tr>'; }).join('') +
    '</tbody></table><p class="mute" style="margin:8px 0 0">Planned profit assumes about $15 per shirt and $12 per fundraiser item after costs. Group orders and fundraisers carry roughly three-quarters of the goal.</p></section>' +
   '<section class="sb-card"><h3>Dates that matter</h3><div class="sb-dates">' + DATES.map(function(d){ var n = Math.ceil((new Date(d[0] + 'T12:00:00') - now) / 864e5); return n < 0 ? '' : '<div><b>' + n + '</b><span>days to ' + d[1] + '</span><em>' + new Date(d[0] + 'T12:00:00').toLocaleDateString('en-US', {month:'short', day:'numeric'}) + '</em></div>'; }).join('') + '</div></section>';
}
function meter(l, v, t){ var p = Math.min(100, t ? v / t * 100 : 0); return '<div class="sb-m"><div><span>' + l + '</span><b>' + v + ' / ' + t + '</b></div><i><u style="width:' + p.toFixed(0) + '%"></u></i></div>'; }
function draw(){ var b = $('sbBody'); if (!b) return; b.innerHTML = S.loaded ? view() : '<div class="empty">Loading your scoreboard…</div>'; }
var CSS = '<style>#sbBody{max-width:1180px;margin:0 auto}' +
 '.sb-hero{display:grid;grid-template-columns:1.6fr 1fr;gap:18px;background:radial-gradient(120% 140% at 0% 0%,#5B2A85 0%,#2A1140 55%,#170822 100%);color:#fff;border-radius:20px;padding:22px 24px;border:1px solid rgba(201,162,78,.4);margin-bottom:14px}@media(max-width:860px){.sb-hero{grid-template-columns:1fr}}' +
 '.sb-hero small{color:#E0BE6A;letter-spacing:.14em;font-weight:800;font-size:11.5px}.sb-hero h2{margin:4px 0 12px;font:700 40px/1 Georgia,serif}.sb-hero h2 span{font-size:18px;color:#d9c8ea;font-weight:400}' +
 '.sb-bar{position:relative;height:16px;background:rgba(255,255,255,.14);border-radius:99px}.sb-bar i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#B8913E,#E7C774);min-width:4px}.sb-bar b{position:absolute;top:-5px;width:3px;height:26px;background:#fff;border-radius:2px;transform:translateX(-1px)}' +
 '.sb-hero p{margin:12px 0 0;color:#efe4f8}.sb-ahead strong{color:#9be3a6}.sb-behind strong{color:#ffb4ab}' +
 '.sb-kpis{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;align-self:center}.sb-kpis div{background:rgba(255,255,255,.08);border-radius:14px;padding:12px;text-align:center}.sb-kpis b{display:block;font-size:24px;color:#E0BE6A}.sb-kpis span{font-size:12px;color:#d9c8ea}' +
 '.sb-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}@media(max-width:860px){.sb-grid{grid-template-columns:1fr}}' +
 '.sb-card{background:#fff;border:1px solid #e7dcef;border-radius:16px;padding:16px 18px;margin-bottom:14px}.sb-card h3{margin:0 0 12px;font-size:15px;display:flex;justify-content:space-between}' +
 '.sb-m{margin-bottom:12px}.sb-m div{display:flex;justify-content:space-between;font-size:14px;margin-bottom:4px}.sb-m i{display:block;height:10px;background:#f1eaf5;border-radius:99px;overflow:hidden}.sb-m u{display:block;height:100%;background:#7B3FA8;border-radius:99px}' +
 '.sb-task{display:flex;gap:10px;align-items:center;padding:9px 10px;border:1px solid #efe4f5;border-radius:10px;margin-bottom:6px;cursor:pointer;font-size:14px}.sb-task.on{background:#E3F2E5;border-color:#bfe0c4;text-decoration:line-through;color:#4a6b4f}.sb-task input{width:18px;height:18px;accent-color:#3F8A4A}' +
 '.sb-table{width:100%;border-collapse:collapse;font-size:14px}.sb-table th{text-align:left;font-size:11.5px;text-transform:uppercase;color:#7a6a88;padding:6px 8px;border-bottom:1px solid #eee}.sb-table td{padding:9px 8px;border-bottom:1px solid #f3edf7}.sb-table .r{text-align:right;white-space:nowrap}' +
 '.sb-dates{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}@media(max-width:700px){.sb-dates{grid-template-columns:1fr 1fr}}.sb-dates div{border:1px solid #efe4f5;border-radius:14px;padding:12px;text-align:center}.sb-dates b{display:block;font-size:26px;color:#2A1140}.sb-dates span{display:block;font-size:13px}.sb-dates em{font-style:normal;font-size:12px;color:#A8812F;font-weight:700}' +
 '</style>';
window.TTQ4 = {
  html: function(){ setTimeout(load, 0); return CSS + '<div id="sbBody"><div class="empty">Loading your scoreboard…</div></div>'; },
  tick: function(i, on){ var d = checks().filter(function(x){ return x !== i; }); if (on) d.push(i); try { localStorage.setItem('ttQ4day_' + day(new Date()), JSON.stringify(d)); } catch(e){} draw(); },
  go: function(t){ var b = document.querySelector('#tabs button[data-t="' + t + '"]'); if (b) b.click(); }
};
setInterval(function(){ var b = $('sbBody'); if (b && S.loaded && /Loading/.test(b.textContent) && b.firstElementChild && b.firstElementChild.className === 'empty') draw(); }, 400);
})();
