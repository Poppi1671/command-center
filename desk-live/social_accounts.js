/* 3G's Social Accounts: adds a "Social Accounts" card to the top of the Marketing tab.
   Every platform for Urban Canvas Co. and Say What You Want, with handle, status, bio, link,
   sign-up link, brand images and Metricool connect steps. Checkmarks are saved per browser. */
(function(){
function boot(){
if (!window.TTCRM || !TTCRM.V || !TTCRM.V.marketing || !window.TTKIT) return setTimeout(boot, 300);
if (TTCRM._soc) return; TTCRM._soc = 1;
var base = TTCRM.V.marketing;
function e(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
var S = {b:'uc', done:{}, open:''};
try { S.done = JSON.parse(localStorage.getItem('ttSocDone') || '{}'); S.b = localStorage.getItem('ttSocBrand') || 'uc'; } catch(x){}
function save(){ try { localStorage.setItem('ttSocDone', JSON.stringify(S.done)); localStorage.setItem('ttSocBrand', S.b); } catch(x){} }

var METRICOOL = 'https://app.metricool.com/brands/connections?blogId=7331796';
var B = {
 uc: {name:'Urban Canvas Co.', tag:'Wear the Truth', site:'https://urbancanvasapparelco.com', short:'urbancanvasapparelco.com',
      logo:'brand/uc-logo.png', cover:'brand/uc-cover.png', color:'#24112f',
      bioLong:'Urban Canvas Co. | Wear the Truth. Faith apparel from The Truth Collection, pressed by hand in Davenport, FL. Built By Faith. Excellence Is A Habit. Shop tees, hoodies and group orders.',
      bio150:'Faith apparel that speaks before you do ✝️ The Truth Collection 👕 Pressed by hand in Davenport, FL 👑 Built By Faith',
      bio80:'Wear the Truth ✝️ Faith apparel pressed by hand in FL',
      tags:'#UrbanCanvasCo #WearTheTruth #BuiltByFaith #FaithApparel #ExcellenceIsAHabit'},
 sw: {name:'Say What You Want Custom Tees', tag:'Say what you want to say.', site:'https://saywhatyouwantcustomtees.com', short:'saywhatyouwantcustomtees.com',
      logo:'brand/swyw-logo.png', cover:'brand/swyw-cover.png', color:'#0f2c50',
      bioLong:'Got something to say? Put it on a shirt. Custom tees, hoodies and group orders with your words and your design, pressed by hand in Davenport, FL. Reunions, birthdays, teams, churches, businesses and gifts.',
      bio150:'Got something to say? Put it on a shirt 💬👕 Your words, your design. Reunions, teams, birthdays, business. Pressed by hand in FL',
      bio80:'Your words on a shirt 💬 Custom tees pressed by hand in FL',
      tags:'#SayWhatYouWant #CustomTees #CustomShirts #FamilyReunion #ShopSmall'}
};
// [key, platform, signup url, handle for uc, handle for sw, status uc, status sw, link uc, link sw, bio key, note]
var P = [
 ['fb','Facebook Page','https://www.facebook.com/pages/creation/','Urban Canvas Co.','Say What You Want Custom Tees','live','live','https://www.facebook.com/1279750978565395','https://www.facebook.com/1432495556603314','bioLong','14 posts scheduled for each store (Oct 13–26). Last step: Settings > Page setup > Username. Use @urbancanvasapparelco (Urban Canvas) and @saywhatyouwantcustomtees (Say What You Want). Facebook asks for your password to save it.'],
 ['gbp','Google Business Profile','https://business.google.com/','Urban Canvas Co.','Say What You Want Custom Tees','verify','todo','https://business.google.com/','https://business.google.com/','bioLong','UC profile is filled in and waiting on Google verification. Only add SWYW as its own profile if it has its own phone or address; Google can suspend look-alike duplicate listings.'],
 ['ig','Instagram','https://www.instagram.com/accounts/emailsignup/','@urbancanvasapparelco','@saywhatyouwantcustomtees','todo','todo','https://www.instagram.com/urbancanvasapparelco','https://www.instagram.com/saywhatyouwantcustomtees','bio150','Sign up, then switch to a Professional (Business) account and link it to the Facebook Page. Metricool needs it linked.'],
 ['tt','TikTok','https://www.tiktok.com/signup','@urbancanvasapparelco','@saywhatyouwantcustomtees','todo','todo','https://www.tiktok.com/@urbancanvasapparelco','https://www.tiktok.com/@saywhatyouwantcustomtees','bio80','Switch to a Business account (Settings > Account) so the website link shows and Metricool can post.'],
 ['th','Threads','https://www.threads.net/','@urbancanvasapparelco','@saywhatyouwantcustomtees','todo','todo','https://www.threads.net/@urbancanvasapparelco','https://www.threads.net/@saywhatyouwantcustomtees','bio150','Created from the Instagram account in one tap once Instagram exists.'],
 ['yt','YouTube','https://www.youtube.com/account','@urbancanvasapparelco','@saywhatyouwantcustomtees','todo','todo','https://www.youtube.com/@urbancanvasapparelco','https://www.youtube.com/@saywhatyouwantcustomtees','bioLong','Create a channel with a business/brand name. Post Shorts from the same videos as TikTok/Reels.'],
 ['pin','Pinterest Business','https://www.pinterest.com/business/create/','urbancanvasapparelco','saywhatyouwantcustomtees','todo','todo','https://www.pinterest.com/urbancanvasapparelco','https://www.pinterest.com/saywhatyouwantcustomtees','bioLong','Claim the website, then make boards. The tall _pin.jpg images in the launch pack are made for Pinterest.'],
 ['x','X (Twitter)','https://x.com/i/flow/signup','@urbancanvasapp','@SWYWCustomTees','todo','todo','https://x.com/urbancanvasapp','https://x.com/SWYWCustomTees','bio150','@urbancanvasco is taken. X handles are 15 characters max.'],
 ['bs','Bluesky','https://bsky.app/','urbancanvasapparelco.bsky.social','saywhatyouwantcustomtees.bsky.social','todo','todo','https://bsky.app/profile/urbancanvasapparelco.bsky.social','https://bsky.app/profile/saywhatyouwantcustomtees.bsky.social','bio150','Posts are 300 characters max. Metricool can post here.'],
 ['li','LinkedIn Company Page','https://www.linkedin.com/company/setup/new/','Urban Canvas Co.','Say What You Want Custom Tees','todo','todo','https://www.linkedin.com/','https://www.linkedin.com/','bioLong','Created from Robert’s LinkedIn profile. Best for business uniforms, church and school group orders.'],
 ['nd','Nextdoor Business','https://business.nextdoor.com/','Urban Canvas Co.','Say What You Want Custom Tees','todo','todo','https://nextdoor.com/','https://nextdoor.com/','bioLong','Local neighbors in Davenport / Polk County. Great for reunion, team and church shirts.'],
 ['mc','Metricool (scheduler)',METRICOOL,'Brand: Urban Canvas Co.','Brand: Say What You Want','setup','setup',METRICOOL,METRICOOL,'','Metricool is connected to Claude but has no networks yet. Connect each account above in Metricool, then Claude can schedule posts there for every platform.']
];
var ST = {live:['Live','#1f7a3a','#e7f6ec'], verify:['Waiting on verification','#8a5a00','#fff4dc'], todo:['Needs sign-up','#7a2f2f','#fbeaea'], setup:['Connect accounts','#3a4a8a','#e9edfb']};

function card(){
 var b = B[S.b], key = S.b, bi = key === 'uc' ? 0 : 1;
 var n = 0, tot = 0;
 P.forEach(function(p){ tot++; if (S.done[key + p[0]] || p[5 + bi] === 'live') n++; });
 var rows = P.map(function(p, i){
  var st = ST[p[5 + bi]] || ST.todo, k = key + p[0], dn = !!S.done[k] || p[5 + bi] === 'live';
  var handle = p[3 + bi], link = p[7 + bi], bio = p[9] ? b[p[9]] : '';
  var open = S.open === k;
  return '<tr class="' + (dn ? 'soc-done' : '') + '">' +
   '<td><label class="soc-chk"><input type="checkbox" ' + (dn ? 'checked' : '') + (p[5 + bi] === 'live' ? ' disabled' : '') + ' onchange="TTSOC.done(\'' + k + '\',this.checked)"> <b>' + e(p[1]) + '</b></label></td>' +
   '<td><code>' + e(handle) + '</code> <button class="btn sm ghost" onclick="TTSOC.copy(this,' + i + ',\'h\')">Copy</button></td>' +
   '<td><span class="soc-st" style="color:' + st[1] + ';background:' + st[2] + '">' + (dn && p[5 + bi] !== 'live' ? 'Done' : st[0]) + '</span></td>' +
   '<td class="soc-links"><a href="' + e(p[2]) + '" target="_blank" rel="noopener">' + (p[0] === 'mc' ? 'Open Metricool' : 'Sign up') + '</a> · <a href="' + e(link) + '" target="_blank" rel="noopener">Open</a> · <a href="#" onclick="TTSOC.tog(\'' + k + '\');return false">' + (open ? 'Hide' : 'Details') + '</a></td></tr>' +
   (open ? '<tr class="soc-det"><td colspan="4"><p class="mute">' + e(p[10]) + '</p>' +
    (bio ? '<div class="soc-box"><b>Bio</b> <span class="mute">' + bio.length + ' characters</span> <button class="btn sm ghost" onclick="TTSOC.copy(this,' + i + ',\'b\')">Copy bio</button><p>' + e(bio) + '</p></div>' : '') +
    '<div class="soc-box"><b>Website link</b> <code>' + e(b.site) + '</code> <button class="btn sm ghost" onclick="TTSOC.copy(this,' + i + ',\'w\')">Copy</button></div></td></tr>' : '');
 }).join('');
 return '<section class="crm-card soc"><div class="soc-top"><div><small>SOCIAL ACCOUNTS</small><h3>Every platform, both stores</h3></div><span class="mute">' + n + ' of ' + tot + ' ready for ' + e(b.name) + '</span></div>' +
  '<div class="soc-tabs"><button class="' + (key === 'uc' ? 'on' : '') + '" onclick="TTSOC.brand(\'uc\')">Urban Canvas Co.</button><button class="' + (key === 'sw' ? 'on' : '') + '" onclick="TTSOC.brand(\'sw\')">Say What You Want</button></div>' +
  '<div class="soc-g"><div class="soc-imgs"><a href="' + b.logo + '" download><img src="' + b.logo + '" alt=""><span>Profile picture ↓</span></a><a href="' + b.cover + '" download><img src="' + b.cover + '" alt=""><span>Cover / banner ↓</span></a></div>' +
  '<div><p><b>' + e(b.name) + '</b> · <i>' + e(b.tag) + '</i></p><p class="mute">Same name, picture, cover and link on every platform. Use the same email and phone (352-931-3768) for every sign-up.</p>' +
  '<p><b>Hashtags</b> ' + e(b.tags) + '</p></div></div>' +
  '<table class="soc-t"><thead><tr><th>Platform</th><th>Handle</th><th>Status</th><th>Links</th></tr></thead><tbody>' + rows + '</tbody></table>' +
  '<details class="soc-mc"><summary><b>Connect everything to Metricool</b> (one place to post and reply on every site)</summary><ol>' +
  '<li>Open <a href="' + METRICOOL + '" target="_blank" rel="noopener">Metricool connections</a> and sign in.</li>' +
  '<li>Make one Metricool brand per store: “Urban Canvas Co.” and “Say What You Want”. (The free plan has 1 brand; 2 brands need the Starter plan.)</li>' +
  '<li>In each brand, click Connect on Facebook (pick that store’s Page), Instagram, TikTok, Threads, YouTube, Pinterest, X, Bluesky, LinkedIn and Google Business Profile.</li>' +
  '<li>Tell Claude “Metricool is connected”. Claude then copies the 14-day launch posts to every platform and keeps the calendar full.</li></ol></details></section>';
}
function redraw(){ var x = document.querySelector('.soc'); if (x) x.outerHTML = card(); }
function txt(i, w){ var p = P[i], b = B[S.b], bi = S.b === 'uc' ? 0 : 1; return w === 'h' ? p[3 + bi] : w === 'b' ? b[p[9]] : b.site; }
window.TTSOC = {
 brand: function(k){ S.b = k; S.open = ''; save(); redraw(); },
 done: function(k, v){ S.done[k] = !!v; save(); redraw(); },
 tog: function(k){ S.open = S.open === k ? '' : k; redraw(); },
 copy: function(btn, i, w){ var t = txt(i, w); var ok = function(){ var o = btn.textContent; btn.textContent = 'Copied'; setTimeout(function(){ btn.textContent = o; }, 1200); };
   if (navigator.clipboard) navigator.clipboard.writeText(t).then(ok, ok); else ok(); }
};
var CSS = '<style>.soc .soc-top{display:flex;justify-content:space-between;align-items:flex-end;gap:10px;flex-wrap:wrap}.soc-top small{color:#A8812F;font-weight:800;letter-spacing:1px}.soc-top h3{margin:2px 0 8px}' +
 '.soc-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0 14px}.soc-tabs button{border:1px solid #e7dcef;background:#fff;border-radius:999px;padding:7px 14px;font-weight:700;cursor:pointer}.soc-tabs button.on{background:#24112f;color:#F3D88A;border-color:#24112f}' +
 '.soc-g{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:18px;align-items:start;margin-bottom:12px}.soc-imgs{display:grid;grid-template-columns:1fr 2.6fr;gap:10px}.soc-imgs a{display:block;text-decoration:none;color:inherit;font-size:12px;font-weight:700}.soc-imgs img{width:100%;border-radius:10px;border:1px solid #efe4f5;display:block;margin-bottom:4px}' +
 '.soc-t{width:100%;border-collapse:collapse}.soc-t th{text-align:left;font-size:12px;color:#6b5d74;padding:6px 8px;border-bottom:1px solid #efe4f5}.soc-t td{padding:8px;border-bottom:1px solid #f1eaf5;vertical-align:middle;overflow-wrap:anywhere}.soc-t code{font-size:13px;background:#FBF8FD;padding:2px 6px;border-radius:6px}' +
 '.soc-st{display:inline-block;font-size:12px;font-weight:800;padding:3px 10px;border-radius:999px;white-space:nowrap}.soc-done td{opacity:.8}.soc-links a{color:#7a5a12;font-weight:700}.soc-chk{display:flex;gap:6px;align-items:center;cursor:pointer}' +
 '.soc-det td{background:#FBF8FD}.soc-box{background:#fff;border:1px solid #efe4f5;border-radius:10px;padding:8px 12px;margin:6px 0}.soc-box p{margin:6px 0 0;white-space:pre-wrap}.soc-mc{margin-top:12px;background:#FBF8FD;border:1px solid #efe4f5;border-radius:10px;padding:10px 14px}.soc-mc summary{cursor:pointer}' +
 '@media(max-width:800px){.soc-g{grid-template-columns:1fr}.soc-t thead{display:none}.soc-t tr{display:block;border-bottom:1px solid #efe4f5;padding:6px 0}.soc-t td{display:block;border:0;padding:3px 4px}}</style>';
TTCRM.V.marketing = function(){ var h = base.apply(this, arguments); return CSS + card() + h; };
}
boot();
})();
