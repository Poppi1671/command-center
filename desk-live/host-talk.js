(function(){
if(window.HostTalk)return;
function K(){try{return sessionStorage.getItem('ttDesk')||''}catch(e){return ''}}
function call(a,b){return fetch('/api/companion.php?a='+a,{method:'POST',headers:{'Content-Type':'application/json','X-TT-Key':K()},body:JSON.stringify(b||{})}).then(function(r){return r.json()})}
var face=null,meta=null,win=null,cv=null,raf=0,AC=null;
function seed(){try{if(sessionStorage.getItem('htSeed'))return null;sessionStorage.setItem('htSeed','1')}catch(e){}return fetch('/desk/host-face-default.jpg').then(function(x){return x.ok?x.blob():null}).then(function(b){if(!b)return null;return new Promise(function(res){var fr=new FileReader();fr.onload=function(){res(String(fr.result).split(',')[1])};fr.readAsDataURL(b)})}).then(function(d){if(!d)return null;return call('faceset',{img:d,mx:0.48,my:0.46,mw:0.2})}).then(function(s){if(!s||!s.ok)return null;return call('faceget').then(function(r){if(!r.ok||!r.face)return null;meta=r.face;return new Promise(function(res){var im=new Image();im.onload=function(){face=im;res(im)};im.onerror=function(){res(null)};im.src='data:image/jpeg;base64,'+r.img})})}).catch(function(){return null})}
function loadFace(){if(face||!K())return Promise.resolve(face);return call('faceget').then(function(r){if(!r.ok)return null;if(!r.face)return seed();meta=r.face;return new Promise(function(res){var im=new Image();im.onload=function(){face=im;res(im)};im.onerror=function(){res(null)};im.src='data:image/jpeg;base64,'+r.img})}).catch(function(){return null})}
function mkWin(){if(win)return;win=document.createElement('div');win.style.cssText='position:fixed;right:16px;bottom:100px;z-index:9997;border:3px solid #C9A24E;border-radius:16px;background:#14110D;box-shadow:0 0 18px rgba(201,162,78,.55);overflow:hidden;display:none';cv=document.createElement('canvas');cv.style.cssText='display:block;width:230px;max-width:60vw;height:auto';var x=document.createElement('button');x.textContent='X';x.setAttribute('aria-label','Close host');x.style.cssText='position:absolute;top:4px;right:4px;background:#C9A24E;color:#14110D;border:0;border-radius:8px;font:800 14px system-ui;padding:4px 8px;cursor:pointer';x.onclick=function(){stop()};win.appendChild(cv);win.appendChild(x);document.body.appendChild(win)}
var cur=null;
function stop(){if(cur){try{cur.pause()}catch(e){}cur=null}cancelAnimationFrame(raf);if(win)win.style.display='none'}
function draw(an,buf,t,box){
var W=cv.width,H=cv.height,c=cv.getContext('2d');
var rms=0;if(an){an.getByteTimeDomainData(buf);for(var i=0;i<buf.length;i++){var v=(buf[i]-128)/128;rms+=v*v}rms=Math.sqrt(rms/buf.length)}
box.a=box.a*0.55+Math.min(1,rms*5.5)*0.45;var a=box.a;
c.clearRect(0,0,W,H);c.save();c.translate(W/2,H/2);c.rotate(Math.sin(t/900)*0.012);c.translate(-W/2,-H/2+Math.sin(t/650)*1.5+a*2);
c.drawImage(face,0,0,W,H);
var mx=meta.mx*W,my=meta.my*H,mw=meta.mw*W,open=a*mw*0.5;
if(open>0.8){
 c.fillStyle='#2b1010';c.beginPath();c.ellipse(mx,my+open*0.35,mw*0.42,Math.max(1,open*0.55),0,0,7);c.fill();
 var sw=Math.round(mw*2.2),sh=Math.round(mw*1.5);
 var o=document.createElement('canvas');o.width=sw;o.height=sh;var oc=o.getContext('2d');
 var sx=Math.round(mx-sw/2),sy=Math.round(my);
 oc.drawImage(face,sx*(face.width/W),sy*(face.height/H),sw*(face.width/W),sh*(face.height/H),0,0,sw,sh);
 oc.globalCompositeOperation='destination-in';var g=oc.createLinearGradient(0,0,0,sh);g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(0.55,'rgba(0,0,0,1)');g.addColorStop(1,'rgba(0,0,0,0)');oc.fillStyle=g;oc.fillRect(0,0,sw,sh);
 var h=oc.createLinearGradient(0,0,sw,0);h.addColorStop(0,'rgba(0,0,0,0)');h.addColorStop(0.2,'rgba(0,0,0,1)');h.addColorStop(0.8,'rgba(0,0,0,1)');h.addColorStop(1,'rgba(0,0,0,0)');oc.fillStyle=h;oc.fillRect(0,0,sw,sh);
 c.drawImage(o,sx,sy+open);
}
c.restore();
}
function size(){var w=face.width,h=face.height;var m=Math.min(1,520/w);cv.width=Math.round(w*m);cv.height=Math.round(h*m)}
function play(mime,b64,onend){
return loadFace().then(function(f){
 var au=new Audio('data:'+(mime||'audio/mpeg').split(';')[0]+';base64,'+b64);au._tt=1;
 if(!f){au.play().catch(function(){});return}
 mkWin();size();win.style.display='block';stop();win.style.display='block';cur=au;
 var an=null,buf=null;
 try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();var src=AC.createMediaElementSource(au);an=AC.createAnalyser();an.fftSize=512;buf=new Uint8Array(an.fftSize);src.connect(an);an.connect(AC.destination)}catch(e){an=null}
 var box={a:0};var t0=performance.now();
 function loop(){draw(an,buf,performance.now()-t0,box);raf=requestAnimationFrame(loop)}
 au.onended=function(){setTimeout(stop,600);if(onend)onend()};
 au.play().then(loop).catch(function(){stop()});
});
}
window.HostTalk={play:play,stop:stop,has:function(){return loadFace().then(function(f){return !!f})}};
/* Studio setup card */
if(/companion\.html/.test(location.pathname)){
var n=0,tm=setInterval(function(){n++;var hs=Array.prototype.slice.call(document.querySelectorAll('h2')).filter(function(h){return /Your Host/.test(h.textContent)})[0];if(hs&&K()){clearInterval(tm);setup(hs.parentNode)}else if(n>60)clearInterval(tm)},500)}
function setup(after){
var d=document.createElement('div');d.className='card';
d.innerHTML='<h2>Talking Host (your real face)</h2><div class="note">Upload one clear, front-facing photo. Tap on the middle of your mouth. Then press Test talk. Your face moves its mouth with the voice.</div><input id="tpf" type="file" accept="image/*"><canvas id="tpc" style="display:none;width:100%;max-width:360px;margin:10px auto;border-radius:12px;border:2px solid #C9A24E;cursor:crosshair"></canvas><div id="tpm" class="note" style="display:none">Now tap the middle of your mouth on the photo.</div><label id="tpl" style="display:none">Mouth size</label><input id="tps" type="range" min="8" max="30" value="16" style="display:none"><button id="tpv" style="display:none">Save my talking host</button><button id="tpt" class="ghost" style="display:none">Test talk</button><div id="tpmsg" class="msg"></div>';
after.parentNode.insertBefore(d,after.nextSibling);
function $(i){return d.querySelector('#'+i)}
var img=null,pt={x:0.5,y:0.7},jpg='';
function say(t,b){var m=$('tpmsg');m.textContent=t;m.style.color=b?'#ff8a80':'#8be28b'}
function redraw(){var c=$('tpc'),x=c.getContext('2d');x.drawImage(img,0,0,c.width,c.height);var r=parseInt($('tps').value,10)/100*c.width;x.strokeStyle='#C9A24E';x.lineWidth=3;x.beginPath();x.ellipse(pt.x*c.width,pt.y*c.height,r/2,r/5,0,0,7);x.stroke()}
$('tpf').onchange=function(){var f=this.files[0];if(!f)return;var rd=new FileReader();rd.onload=function(){var im=new Image();im.onload=function(){img=im;var m=Math.min(1,800/im.width),c=document.createElement('canvas');c.width=Math.round(im.width*m);c.height=Math.round(im.height*m);c.getContext('2d').drawImage(im,0,0,c.width,c.height);jpg=c.toDataURL('image/jpeg',0.88).split(',')[1];var pc=$('tpc');pc.width=c.width;pc.height=c.height;pc.style.display='block';$('tpm').style.display='block';$('tpl').style.display='block';$('tps').style.display='block';$('tpv').style.display='inline-block';pt={x:0.5,y:0.72};redraw()};im.src=rd.result};rd.readAsDataURL(f)};
$('tpc').onclick=function(e){var r=this.getBoundingClientRect();pt={x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height};redraw()};
$('tps').oninput=function(){if(img)redraw()};
$('tpv').onclick=function(){$('tpv').disabled=true;call('faceset',{img:jpg,mx:pt.x,my:pt.y,mw:parseInt($('tps').value,10)/100}).then(function(r){$('tpv').disabled=false;if(r.ok){face=null;say('Saved. Press Test talk.');$('tpt').style.display='inline-block'}else say(r.err||'Could not save',1)})};
$('tpt').onclick=function(){$('tpt').disabled=true;say('Getting the voice...');call('speak',{id:'aaaaaaaaaaaa',text:'Welcome to the Command Center. Excellence is a habit. Kings do not quit.'}).then(function(r){$('tpt').disabled=false;if(r.ok){say('');HostTalk.play('audio/mpeg',r.audio)}else say(r.err||'No voice',1)})};
$('tpt').style.display='inline-block';
}
})();
