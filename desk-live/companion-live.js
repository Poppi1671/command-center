/* 3G's Companion - Live conversation v1 (11/17/2026).
   Gold "Live" button next to Looks / Tune. When on, Dr. Graham keeps listening, answers, then listens again, with no limit.
   Tap "Tap to talk" (or tap his face) while he is speaking to cut him off and talk. Say "goodbye" or "end live" to stop. */
(function(){
if(window.ccLiveV>=1)return;window.ccLiveV=1;
var LIVE=false,pend=0,endAfter=false,wd=null,lock=null,silent=0;   /* silent = listens in a row that heard nothing */
function $(i){return document.getElementById(i)}
/* know when his voice is playing */
var op=HTMLMediaElement.prototype.play;
HTMLMediaElement.prototype.play=function(){if(this._tt)window.ccLiveAu=this;return op.apply(this,arguments)};
function speaking(){var a=window.ccLiveAu;return !!(a&&!a.paused&&!a.ended)}
/* know when a question is on its way, and catch "goodbye" */
var of=window.fetch;
window.fetch=function(u,o){var isChat=typeof u==='string'&&/\/api\/companion\.php\?a=(chat|speak)/.test(u);
  if(isChat){pend++;if(u.indexOf('a=chat')>=0)silent=0;if(u.indexOf('a=chat')>=0)try{var b=JSON.parse((o&&o.body)||'{}');if(LIVE&&/\b(good ?bye|bye dr|end live|stop listening|that'?s all for now)\b/i.test(b.text||''))endAfter=true}catch(e){}}
  var p=of.apply(this,arguments);if(isChat)p.then(function(){setTimeout(function(){pend--},2500)},function(){pend--});return p};
function micIdle(){var m=$('ccMic');return m&&!/listen|record|stop|…/i.test(m.textContent)}
var st=document.createElement('style');
st.textContent='#ccLiveBtn{margin:6px 0 0 6px;display:inline-block;background:#D4AF37;color:#14110D;border:0;border-radius:999px;padding:7px 14px;font-weight:800;font-size:14px;cursor:pointer;min-height:36px}'+
'#ccLiveBtn.on{box-shadow:0 0 0 3px rgba(212,175,55,.45);animation:ccLp 1.6s ease-in-out infinite}'+
'@keyframes ccLp{0%,100%{box-shadow:0 0 0 2px rgba(212,175,55,.35)}50%{box-shadow:0 0 0 7px rgba(212,175,55,.12)}}'+
'#ccFace.ccLiveOn{outline:3px solid rgba(212,175,55,.55);outline-offset:3px;border-radius:14px}';
document.head.appendChild(st);
function label(){var b=$('ccLiveBtn');if(!b)return;if(!LIVE){b.className='';b.textContent='📞 Live';return}
  b.className='on';b.textContent=speaking()?'✋ Tap to talk':(micIdle()?'● Live: thinking…':'● Live: listening');
  var f=$('ccFace');if(f)f.classList.add('ccLiveOn')}
function interrupt(){var a=window.ccLiveAu;if(!a||!speaking())return false;try{a.pause()}catch(e){}var h=a.onended;a.onended=null;if(h)h();else tick();return true}
function tick(){if(!LIVE)return;
  /* 11/29/2026: stop after 3 silent listens in a row, so the mic does not click on and off forever */
  if(silent>=3&&!speaking()&&pend===0){silent=0;off('Live paused: I did not hear anything. Tap 📞 Live when you are ready to talk.');return}
  if(endAfter&&!speaking()&&pend===0){off('Live ended. Tap Live to talk again.');return}
  if(!speaking()&&pend===0&&micIdle()&&!endAfter){silent++;var v=$('ccVm');if(v)v.checked=true;var m=$('ccMic');if(m)m.click()}
  label()}
function on(){silent=0;if(!window.ccCur){var d=$('ccMood');if(d)d.textContent='Open Dr. Graham first.';return}
  LIVE=true;endAfter=false;window._ccStop=0;var v=$('ccVm');if(v)v.checked=true;
  try{if(navigator.wakeLock)navigator.wakeLock.request('screen').then(function(l){lock=l},function(){})}catch(e){}
  clearInterval(wd);wd=setInterval(tick,1500);tick();
  var d=$('ccMood');if(d)d.textContent='Live: just talk. Tap his face to cut in. Say "goodbye" to stop.'}
function off(msg){LIVE=false;endAfter=false;clearInterval(wd);window._ccStop=1;
  if(!micIdle()){var m=$('ccMic');if(m)m.click()}
  try{if(lock)lock.release()}catch(e){}lock=null;var f=$('ccFace');if(f)f.classList.remove('ccLiveOn');label();
  var d=$('ccMood');if(d&&msg)d.textContent=msg}
function build(){var row=$('ccBtnRow');if(!row||$('ccLiveBtn'))return;
  var b=document.createElement('button');b.id='ccLiveBtn';b.type='button';row.appendChild(b);
  b.onclick=function(){if(LIVE&&interrupt())return;if(LIVE)off('Live is off.');else on()};
  var f=$('ccFace');if(f)f.addEventListener('click',function(){if(LIVE)interrupt()});
  label()}
setInterval(function(){build();if(LIVE)label()},700);
})();
