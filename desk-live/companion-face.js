/* 3G's Companion - living avatar v3 (11/12/2026). Real lip sync in the browser, no outside service.
   Reads the voice every frame (WebAudio), turns it into mouth shapes (visemes):
   closed (M/B/P and silence), A (open), E/I (wide), O/U (round), S/F/T (teeth), then draws
   a moving jaw, mouth opening, teeth, tongue and lips over the avatar's own mouth. Moods kept from v2.
   Same API as v2: new CompanionFace(canvas); setImage(src, meta); setMeta(m); setMood(m); speak(mime, b64, onend); stop(); idle(). */
(function(){
if(window.CompanionFace&&window.CompanionFace.v>=3.1)return;
var AC=null;
var MOODS={happy:{tilt:0.02,bob:3,glow:'rgba(201,162,78,.75)',tint:null,speed:650},calm:{tilt:0.012,bob:1.5,glow:'rgba(201,162,78,.45)',tint:null,speed:900},thoughtful:{tilt:0.03,bob:1,glow:'rgba(120,140,200,.45)',tint:'rgba(40,60,120,.10)',speed:1400},concerned:{tilt:0.008,bob:0.6,glow:'rgba(160,120,120,.45)',tint:'rgba(60,30,30,.14)',speed:1100},laugh:{tilt:0.04,bob:6,glow:'rgba(240,200,90,.9)',tint:null,speed:260}};
function clamp(v,a,b){return v<a?a:(v>b?b:v)}
function Face(canvas){this.cv=canvas;this.img=null;this.meta={mx:0.5,my:0.66,mw:0.18};this.mood='calm';this.raf=0;this.cur=null;this.box={a:0};this.t0=performance.now();
  this.m={open:0,width:1,teeth:0,round:0};this.lip='rgb(150,80,80)';this.idle();}
Face.prototype.setImage=function(src,meta){var s=this;return new Promise(function(res){var im=new Image();im.crossOrigin='anonymous';im.onload=function(){s.img=im;var k=Math.min(1,720/im.width);s.cv.width=Math.round(im.width*k);s.cv.height=Math.round(im.height*k);if(meta)s.meta=meta;s.sampleLip();s.draw(null);res(true)};im.onerror=function(){res(false)};im.src=src})};
Face.prototype.setMeta=function(m){this.meta=m;this.sampleLip();this.draw(null)};
Face.prototype.setMood=function(m){this.mood=m||'calm';if(this.onmood)this.onmood(this.mood)};
/* lip color from the avatar itself, so the drawn lips match the art */
Face.prototype.sampleLip=function(){try{var W=this.cv.width,H=this.cv.height,o=document.createElement('canvas');o.width=W;o.height=H;var c=o.getContext('2d');c.drawImage(this.img,0,0,W,H);
  var mx=this.meta.mx*W,my=this.meta.my*H,mw=this.meta.mw*W,d=c.getImageData(Math.round(mx-mw*0.15),Math.round(my+mw*0.03),Math.max(2,Math.round(mw*0.3)),Math.max(2,Math.round(mw*0.08))).data,r=0,g=0,b=0,n=0;
  for(var i=0;i<d.length;i+=4){r+=d[i];g+=d[i+1];b+=d[i+2];n++}r=r/n;g=g/n;b=b/n;
  /* push toward a natural lip tone and darken a little */
  r=Math.round(r*0.8);g=Math.round(g*0.72);b=Math.round(b*0.72);this.lip='rgb('+r+','+g+','+b+')';}catch(e){this.lip='rgb(150,80,80)'}};
/* turn one frame of audio into a mouth shape */
Face.prototype.viseme=function(an,fbuf,tbuf){
  an.getByteTimeDomainData(tbuf);var rms=0;for(var i=0;i<tbuf.length;i++){var v=(tbuf[i]-128)/128;rms+=v*v}rms=Math.sqrt(rms/tbuf.length);
  an.getByteFrequencyData(fbuf);var hz=(AC?AC.sampleRate:44100)/2/fbuf.length;
  function band(a,b){var s=0,n=0;for(var j=Math.floor(a/hz);j<=Math.min(fbuf.length-1,Math.ceil(b/hz));j++){s+=fbuf[j];n++}return n?s/n:0}
  var e1=band(90,300),e2=band(300,1000),e3=band(1000,2600),e4=band(3500,8000),sum=e1+e2+e3+e4+1;
  var f1=e2/sum,f2=e3/sum,fr=e4/sum,lo=e1/sum,loud=clamp((rms-0.018)*6.5,0,1);
  var T={open:0,width:1,teeth:0,round:0};
  if(loud>0.02){
    T.open=clamp(loud*(0.35+1.25*f1+0.25*lo),0,1);
    T.round=clamp((lo+f1*0.6-f2*1.2)*1.6-0.25,0,1);           /* O / U */
    T.width=clamp(0.92+0.9*(f2-0.22)-0.38*T.round,0.62,1.22);  /* E / I wide, O round */
    T.teeth=clamp(fr*3.2+f2*0.9-0.25,0,1);                     /* S / F / T / E */
    if(fr>0.3&&f1<0.22)T.open=Math.min(T.open,0.28);           /* hissing sounds: teeth almost together */
  }
  var m=this.m,sm=(window.ccTune&&window.ccTune.smooth)||3,up=[0.5,0.36,0.24,0.17,0.12][sm-1]||0.24,down=[0.28,0.2,0.13,0.09,0.07][sm-1]||0.13; /* 11/16: smoother mouth (was 0.5/0.28) */
  for(var k in T){var a=T[k]>m[k]?up:down;m[k]+=(T[k]-m[k])*a}
  return m;};
/* 11/16: natural blinking. Eye spots come from the look (meta.e). Lids use skin sampled around each eye. */
Face.prototype.sampleSkin=function(W,H){var out=[];try{var o=document.createElement('canvas');o.width=W;o.height=H;var c=o.getContext('2d');c.drawImage(this.img,0,0,W,H);var e=this.meta.e,ew=e.ew*W;
  [[e.lx,e.ly],[e.rx,e.ry]].forEach(function(p){var x=p[0]*W,y=p[1]*H,sz=Math.max(4,Math.round(ew*1.4));var d=c.getImageData(Math.round(x-sz/2),Math.round(y-sz/2),sz,sz).data,r=0,g=0,b=0,n=0;
    for(var i=0;i<d.length;i+=4){var L=0.3*d[i]+0.59*d[i+1]+0.11*d[i+2];if(L>55&&L<215&&d[i]>d[i+2]){r+=d[i];g+=d[i+1];b+=d[i+2];n++}}
    out.push(n?'rgb('+Math.round(r/n*0.9)+','+Math.round(g/n*0.88)+','+Math.round(b/n*0.88)+')':'rgb(140,95,70)')})}catch(err){}return out};
Face.prototype.blink=function(c,W,H,t){var e=this.meta&&this.meta.e;if(!e||!e.ew)return;if(window.ccTune&&window.ccTune.blink===false)return;
  if(this.bW!==W||this.bImg!==this.img){this.bW=W;this.bImg=this.img;this.skin=null}
  if(!this.nb)this.nb=t+1500+Math.random()*2500;
  var k=0;if(t>=this.nb){var d=t-this.nb;if(d<75)k=d/75;else if(d<95)k=1;else if(d<205)k=1-(d-95)/110;else{this.nb=t+2600+Math.random()*3400;if(Math.random()<0.18)this.nb=t+260}}
  if(k<=0.03)return;
  if(!this.skin)this.skin=this.sampleSkin(W,H);
  var ew=e.ew*W,eh=ew*0.5,s=this;
  [[e.lx,e.ly],[e.rx,e.ry]].forEach(function(p,i){var x=p[0]*W,y=p[1]*H,col=s.skin[i]||'rgb(140,95,70)';
    c.save();c.beginPath();c.ellipse(x,y,ew*0.58,eh*0.62,0,0,Math.PI*2);c.clip();
    var top=y-eh*0.62,lid=top+eh*1.24*k;c.fillStyle=col;c.fillRect(x-ew,top,ew*2,lid-top);
    c.strokeStyle='rgba(25,15,10,.8)';c.lineWidth=Math.max(1.2,ew*0.07);c.beginPath();c.moveTo(x-ew*0.6,lid-eh*0.05);c.quadraticCurveTo(x,lid+eh*0.18*k,x+ew*0.6,lid-eh*0.05);c.stroke();c.restore()})};
Face.prototype.draw=function(an,fbuf,tbuf){if(!this.img)return;var cv=this.cv,W=cv.width,H=cv.height,c=cv.getContext('2d'),M=MOODS[this.mood]||MOODS.calm,t=performance.now()-this.t0;
  var m=an?this.viseme(an,fbuf,tbuf):(function(s){var mm=s.m;for(var k in mm)mm[k]+=((k==='width'?1:0)-mm[k])*0.3;return mm})(this);
  var talk=m.open+m.teeth*0.2;
  c.save();c.clearRect(0,0,W,H);
  this.tk=(this.tk||0)+((an?talk:0)-(this.tk||0))*0.06; /* 11/16: slow head nod, not a bounce per syllable */
  var bob=Math.sin(t/M.speed)*M.bob+this.tk*2.2,tilt=Math.sin(t/(M.speed*1.7))*M.tilt;
  c.translate(W/2,H/2+bob);c.rotate(tilt);var br=1.004+0.004*Math.sin(t/1700);c.scale(br,br); /* 11/16: breathing */c.translate(-W/2,-H/2);c.drawImage(this.img,0,0,W,H);if(this.meta&&this.meta.e)this.blink(c,W,H,t);
  var mx=this.meta.mx*W,my=this.meta.my*H,mw=this.meta.mw*W;
  if(m.open>0.03||m.teeth>0.05){
    var jaw=m.open*mw*0.30;                                   /* how far the chin drops */
    /* 1. moving jaw: lift the lower face and slide it down */
    var sw=Math.round(mw*2.3),sh=Math.round(mw*1.6),sx=Math.round(mx-sw/2),sy=Math.round(my),o=document.createElement('canvas');o.width=sw;o.height=sh;var oc=o.getContext('2d'),f=this.img;
    oc.drawImage(f,sx*(f.width/W),sy*(f.height/H),sw*(f.width/W),sh*(f.height/H),0,0,sw,sh);oc.globalCompositeOperation='destination-in';
    var g=oc.createLinearGradient(0,0,0,sh);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(0.05,'rgba(0,0,0,1)');g.addColorStop(0.6,'rgba(0,0,0,1)');g.addColorStop(1,'rgba(0,0,0,0)');oc.fillStyle=g;oc.fillRect(0,0,sw,sh);
    var h=oc.createLinearGradient(0,0,sw,0);h.addColorStop(0,'rgba(0,0,0,0)');h.addColorStop(0.22,'rgba(0,0,0,1)');h.addColorStop(0.78,'rgba(0,0,0,1)');h.addColorStop(1,'rgba(0,0,0,0)');oc.fillStyle=h;oc.fillRect(0,0,sw,sh);
    /* 2. mouth opening */
    var hw=mw*0.40*m.width,top=my-mw*0.015,gap=Math.max(1.2,jaw*0.95+m.teeth*mw*0.025),bot=top+gap,cy=top+gap/2;
    c.save();c.beginPath();c.moveTo(mx-hw,cy);c.bezierCurveTo(mx-hw*0.55,top-gap*0.18,mx+hw*0.55,top-gap*0.18,mx+hw,cy);c.bezierCurveTo(mx+hw*0.55,bot+gap*0.22,mx-hw*0.55,bot+gap*0.22,mx-hw,cy);c.closePath();
    var cg=c.createLinearGradient(0,top,0,bot);cg.addColorStop(0,'#3a1212');cg.addColorStop(1,'#150505');c.fillStyle=cg;c.fill();c.clip();
    /* 3. teeth (upper always a little, lower when wide open) and tongue */
    var th=gap*(0.22+0.38*m.teeth);c.fillStyle='rgba(244,238,228,'+clamp(0.35+m.teeth*0.65,0,0.96)+')';c.fillRect(mx-hw*0.78,top-1,hw*1.56,th);
    c.fillStyle='rgba(0,0,0,.14)';for(var q=-2;q<=2;q++)c.fillRect(mx+q*hw*0.22-0.5,top,1,th);
    if(m.open>0.55){c.fillStyle='rgba(236,230,220,.75)';c.fillRect(mx-hw*0.6,bot-gap*0.16,hw*1.2,gap*0.16)}
    if(m.open>0.35){c.fillStyle='rgba(170,72,76,.9)';c.beginPath();c.ellipse(mx,bot-gap*0.12,hw*0.6,gap*0.32,0,0,7);c.fill()}
    c.restore();
    /* 4. lower face moves down with the jaw (drawn over the mouth's bottom edge) */
    c.drawImage(o,sx,sy+jaw*0.85+gap*0.15);
    /* 5. lips: upper lip follows the opening, lower lip rides the jaw */
    c.save();c.globalAlpha=0.38;c.lineCap='round';c.strokeStyle=this.lip;
    c.lineWidth=Math.max(1,mw*0.022);c.beginPath();c.moveTo(mx-hw*1.04,cy);c.bezierCurveTo(mx-hw*0.5,top-gap*0.25,mx+hw*0.5,top-gap*0.25,mx+hw*1.04,cy);c.stroke();
    c.lineWidth=Math.max(1.2,mw*0.03);c.beginPath();c.moveTo(mx-hw*1.0,cy);c.bezierCurveTo(mx-hw*0.5,bot+gap*0.3,mx+hw*0.5,bot+gap*0.3,mx+hw*1.0,cy);c.stroke();
    /* soft shadow in the corners so the mouth sits in the face */
    c.restore();c.fillStyle='rgba(40,15,15,.18)';c.beginPath();c.arc(mx-hw*1.02,cy,mw*0.025,0,7);c.fill();c.beginPath();c.arc(mx+hw*1.02,cy,mw*0.025,0,7);c.fill();
  }
  if(M.tint){c.fillStyle=M.tint;c.fillRect(0,0,W,H)}
  c.restore();cv.style.boxShadow='0 0 22px '+M.glow;};
Face.prototype.idle=function(){var s=this;cancelAnimationFrame(s.raf);var last=0;function loop(ts){if(ts-last>33){last=ts;s.draw(null)}s.raf=requestAnimationFrame(loop)}s.raf=requestAnimationFrame(loop)};
Face.prototype.stop=function(){if(this.cur){try{this.cur.pause()}catch(e){}this.cur=null}this.box.a=0;this.idle()};
Face.prototype.speak=function(mime,b64,onend){var s=this;if(s.cur){try{s.cur.pause()}catch(e){}}
  var au=new Audio('data:'+(mime||'audio/mpeg')+';base64,'+b64);au._tt=1;s.cur=au;var an=null,fb=null,tb=null;
  try{if(!AC)AC=new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();var src=AC.createMediaElementSource(au);an=AC.createAnalyser();an.fftSize=1024;an.smoothingTimeConstant=0.65;fb=new Uint8Array(an.frequencyBinCount);tb=new Uint8Array(an.fftSize);src.connect(an);an.connect(AC.destination)}catch(e){an=null}
  cancelAnimationFrame(s.raf);function loop(){s.draw(an,fb,tb);s.raf=requestAnimationFrame(loop)}
  au.onended=function(){s.cur=null;s.box.a=0;s.idle();if(onend)onend()};au.onerror=function(){s.cur=null;s.idle()};
  return au.play().then(loop).catch(function(){s.cur=null;s.idle()})};
Face.v=3.1;
window.CompanionFace=Face;
})();
