/* 3G's Command Center - "My voice" for Bobby (11/12/2026).
   Adds a 🎙 My voice button to the companion dock. Records Dr. Graham reading a short script,
   saves it on the server, and has ElevenLabs make his voice so Bobby talks like him. */
(function(){
if(window.__vcLoaded)return;window.__vcLoaded=1;
var API='/api/companion.php?a=';
function key(){try{return sessionStorage.getItem('ttDesk')||''}catch(e){return''}}
function call(a,body){return fetch(API+a,{method:'POST',headers:{'Content-Type':'application/json','X-TT-Key':key()},body:JSON.stringify(body||{})}).then(function(r){return r.json()}).catch(function(){return{ok:false,err:'No connection. Try again.'}})}
function $(i){return document.getElementById(i)}
var SCRIPT=[
'Hi, this is Dr. Robert D. Graham. Excellence proven since January sixth, nineteen seventy-one.',
'I build websites for local businesses here in Central Florida. Plumbers, dentists, chiropractors, roofers.',
'When a customer finds you on their phone, your site has about three seconds to earn the call. That is why we build them fast and clean.',
'Excellence is a habit. Kings don\'t quit. Discipline wins, and progress beats perfection every single day.',
'Good morning! You have six calls today. Let\'s start with JR Champions Plumbing, then the dentists.',
'Are you serious? That\'s great news! Congratulations, I\'m proud of you.',
'Hold on, let me check that for you. Okay, here is what I found.',
'One, two, three, four, five, six, seven, eight, nine, ten. Thank you, and God bless.'];
var css='#vcBtn{background:transparent;border:1px solid #d4af37;color:#d4af37;border-radius:14px;padding:3px 9px;font:700 12px system-ui;cursor:pointer;margin-right:6px}'+
'#vcPan{position:absolute;inset:0;z-index:20;background:#0f1b2b;color:#f3ead7;overflow:auto;padding:16px;font:15px/1.45 system-ui;border-radius:inherit}'+
'#vcPan h3{margin:0 0 6px;color:#d4af37;font:800 19px system-ui}#vcPan .st{border:1px solid rgba(212,175,55,.35);border-radius:12px;padding:12px;margin:10px 0;background:rgba(255,255,255,.03)}'+
'#vcPan .n{display:inline-block;width:24px;height:24px;border-radius:50%;background:#d4af37;color:#0f1b2b;text-align:center;font-weight:800;margin-right:6px}'+
'#vcPan b.ok{color:#5fd39b}#vcPan input{width:100%;box-sizing:border-box;padding:10px;border-radius:9px;border:1px solid #d4af37;background:#081320;color:#fff;font:15px system-ui;margin:6px 0}'+
'#vcPan button{border:0;border-radius:10px;padding:10px 14px;font:800 15px system-ui;cursor:pointer;margin:4px 4px 0 0}#vcPan .g{background:#d4af37;color:#0f1b2b}#vcPan .gr{background:#2E7D5E;color:#fff}#vcPan .x{background:transparent;color:#d4af37;border:1px solid #d4af37}'+
'#vcPan .rec{background:#d4af37;color:#0f1b2b}#vcPan .rec.on{background:#fff;color:#b3261e;box-shadow:0 0 0 2px #b3261e}#vcKey{-webkit-text-security:disc}#vcScript{background:#fffdf9;color:#0d1f2d;border-radius:10px;padding:12px;font:600 17px/1.55 Georgia,serif;margin-top:8px;max-height:230px;overflow:auto}#vcScript p{margin:0 0 9px}'+
'#vcMeter{height:10px;background:#081320;border-radius:6px;overflow:hidden;margin-top:8px}#vcMeter i{display:block;height:100%;width:0;background:#5fd39b;transition:width .08s}#vcMsg{min-height:22px;margin-top:8px;font-weight:700}';
function addCss(){if($('vcCss'))return;var s=document.createElement('style');s.id='vcCss';s.textContent=css;document.head.appendChild(s)}
var rec=null,chunks=[],stream=null,timer=0,t0=0,blob=null,mime='';
function msg(t,ok){var m=$('vcMsg');if(m){m.textContent=t;m.style.color=ok?'#5fd39b':'#ffcf6b'}}
function cid(){var s=$('ccDockS');return s?s.value:''}
function open(){addCss();var P=$('ccDockP');if(!P)return;if($('vcPan')){$('vcPan').remove();return}
  if(getComputedStyle(P).position==='static')P.style.position='relative';
  var d=document.createElement('div');d.id='vcPan';
  d.innerHTML='<h3>🎙 Make Bobby sound like you</h3><div>Three steps. About 3 minutes.</div>'+
  '<div class="st"><span class="n">1</span><b>Paste your ElevenLabs key</b> <span id="vcK"></span><div style="font-size:13px;opacity:.8">elevenlabs.io → Profile → API Keys → copy. Paste it here yourself.</div><input id="vcKey" type="text" name="xi_key_paste" autocomplete="off" autocapitalize="off" spellcheck="false" data-lpignore="true" data-1p-ignore placeholder="Paste ElevenLabs API key (starts with sk_)"><button class="g" id="vcKeyB">Save key</button></div>'+
  '<div class="st"><span class="n">2</span><b>Record your voice</b> <span id="vcS"></span><div style="font-size:13px;opacity:.8">Quiet room. Phone or headset mic is best. Read everything below in your normal voice. About 1 to 2 minutes.</div>'+
  '<div id="vcScript">'+SCRIPT.map(function(x){return'<p>'+x+'</p>'}).join('')+'</div>'+
  '<div id="vcMeter"><i></i></div><button class="rec" id="vcRec">● Start recording</button><button class="x" id="vcPlay" disabled>▶ Play it back</button><button class="g" id="vcSave" disabled>Save recording</button> <span id="vcT"></span></div>'+
  '<div class="st"><span class="n">3</span><b>Put your voice on Bobby</b> <span id="vcC"></span><div><button class="g" id="vcMake">Make my voice</button><label style="margin-left:8px"><input type="checkbox" id="vcOn" style="width:auto;margin:0 4px 0 0">Bobby uses my voice</label></div></div>'+
  '<div id="vcMsg"></div><button class="x" id="vcClose">Close</button>';
  P.appendChild(d);setTimeout(function(){var k=$('vcKey');if(k)k.value=''},300);
  $('vcClose').onclick=function(){stopRec();d.remove()};
  $('vcKeyB').onclick=saveKey;$('vcRec').onclick=function(){rec&&rec.state==='recording'?stopRec():startRec()};
  $('vcPlay').onclick=function(){if(blob){var a=new Audio(URL.createObjectURL(blob));a.play()}};
  $('vcSave').onclick=saveRec;$('vcMake').onclick=make;
  $('vcOn').onchange=function(){call('vcon',{on:this.checked}).then(function(r){msg(r.ok?(r.on?'Bobby now talks in your voice.':'Bobby is back to his own voice.'):r.err,r.ok)})};
  status();}
function status(){call('vcstatus').then(function(r){if(!r.ok)return;
  $('vcK').innerHTML=r.haskey?'<b class="ok">✓ saved</b>':'';$('vcS').innerHTML=r.samples?'<b class="ok">✓ '+r.samples+' saved</b>':'';
  $('vcC').innerHTML=r.cloned?'<b class="ok">✓ your voice is made</b>':'';$('vcOn').checked=!!r.on;$('vcOn').disabled=!r.cloned})}
function saveKey(){var k=$('vcKey').value.trim();if(!k){msg('Paste the key first.');return}msg('Checking the key…');
  call('vckey',{key:k}).then(function(r){$('vcKey').value='';msg(r.ok?'Key saved.':r.err,r.ok);status()})}
function startRec(){if(!navigator.mediaDevices||!window.MediaRecorder){msg('This browser cannot record. Use Chrome.');return}
  navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,channelCount:1}}).then(function(s){stream=s;chunks=[];blob=null;
    mime=['audio/webm;codecs=opus','audio/webm','audio/mp4','audio/ogg'].filter(function(m){return MediaRecorder.isTypeSupported(m)})[0]||'';
    rec=new MediaRecorder(s,mime?{mimeType:mime,audioBitsPerSecond:128000}:undefined);rec.ondataavailable=function(e){if(e.data.size)chunks.push(e.data)};
    rec.onstop=function(){blob=new Blob(chunks,{type:rec.mimeType||mime||'audio/webm'});$('vcPlay').disabled=false;$('vcSave').disabled=false;msg('Done. Play it back, then press Save recording.',true)};
    rec.start(1000);t0=Date.now();$('vcRec').textContent='■ Stop recording';$('vcRec').classList.add('on');msg('Recording… read the script.',true);meter(s);
    timer=setInterval(function(){var sec=Math.round((Date.now()-t0)/1000);$('vcT').textContent=sec+' sec'+(sec<45?' (keep going)':' ✓');if(sec>=180)stopRec()},500);
  }).catch(function(){msg('Chrome blocked the mic. Click the lock icon in the address bar and allow the microphone.')})}
function meter(s){try{var ac=new(window.AudioContext||window.webkitAudioContext)(),an=ac.createAnalyser(),b=new Uint8Array(256);ac.createMediaStreamSource(s).connect(an);an.fftSize=512;
  (function loop(){if(!rec||rec.state!=='recording'){ac.close();var i=document.querySelector('#vcMeter i');if(i)i.style.width='0';return}an.getByteTimeDomainData(b);var m=0;for(var k=0;k<b.length;k++)m=Math.max(m,Math.abs(b[k]-128));var i2=document.querySelector('#vcMeter i');if(i2)i2.style.width=Math.min(100,m/1.1)+'%';requestAnimationFrame(loop)})()}catch(e){}}
function stopRec(){clearInterval(timer);if(rec&&rec.state==='recording')rec.stop();if(stream)stream.getTracks().forEach(function(t){t.stop()});stream=null;var b=$('vcRec');if(b){b.textContent='● Record again';b.classList.remove('on')}}
function saveRec(){if(!blob)return;var sec=(Date.now()-t0)/1000;msg('Saving your recording…');var fr=new FileReader();
  fr.onload=function(){var b64=String(fr.result).split(',')[1];call('vcsample',{b64:b64,mime:blob.type,fresh:true}).then(function(r){msg(r.ok?'Recording saved. Now press Make my voice.':r.err,r.ok);status()})};fr.readAsDataURL(blob)}
function make(){msg('Making your voice… about 20 seconds.',true);$('vcMake').disabled=true;
  call('vcclone',{id:cid()}).then(function(r){$('vcMake').disabled=false;
    if(!r.ok){msg(r.err);return}msg('Your voice is on Bobby. Listen.',true);status();
    if(r.audio){if(window.FACE&&FACE.speak)FACE.speak('audio/mpeg',r.audio);else new Audio('data:audio/mpeg;base64,'+r.audio).play()}})}
function inject(){var h=$('ccDockH');if(!h||$('vcBtn'))return;var b=document.createElement('button');b.id='vcBtn';b.type='button';b.textContent='🎙 My voice';b.title='Make Bobby sound like you';b.onclick=open;
  var x=$('ccDockX');h.insertBefore(b,x||null)}
setInterval(inject,1500);
/* direct link: /desk/#voice opens Bobby + the voice panel with the key box ready */
if(/voice/.test(location.hash)){var tries=0,iv=setInterval(function(){tries++;var P=$('ccDockP'),B=$('ccDockBtn');if(!P||!B||!$('vcBtn')){if(tries>40)clearInterval(iv);return}
  clearInterval(iv);if(getComputedStyle(P).display==='none')B.click();setTimeout(function(){if(!$('vcPan'))open();setTimeout(function(){var k=$('vcKey');if(k){k.style.boxShadow='0 0 0 6px #5fd39b';k.style.fontSize='22px';k.style.padding='18px';k.focus()}},500)},900)},500)}
})();
