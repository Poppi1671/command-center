/* Urban Canvas Command Center: Print-ready art.
   Turns a customer's image into a DTF / sublimation print file: background removal, clean edges,
   trimmed, sized to the product's print area at the chosen DPI (default 300), plus editing tools (rotate, flip, crop, color, sharpen, outline, one-color, padding) and PNG / JPG / WebP export with the DPI stamped in. */
(function(){
var SPECS = {
  back:   {name:'Apparel back print (crewneck, hoodie, tee)', w:14, h:16, dtf:true},
  front:  {name:'Apparel front center', w:12, h:13, dtf:true},
  chest:  {name:'Apparel left chest', w:4, h:4, dtf:true},
  tote:   {name:'Tote', w:12, h:12, dtf:true},
  hat:    {name:'Dad hat (front)', w:3.6, h:2.4, dtf:true},
  jog:    {name:'Joggers (left pocket)', w:3.6, h:2.4, dtf:true},
  mug:    {name:'Mug 15 oz (one side)', w:4.4, h:3.0, dtf:false},
  mugwrap:{name:'Mug 15 oz (full wrap)', w:8.5, h:3.5, dtf:false},
  tum:    {name:'Tumbler (vertical)', w:2.4, h:7, dtf:false},
  sock:   {name:'Socks (print 2)', w:2.6, h:1.8, dtf:false},
  custom: {name:'Custom size (poster, sticker, anything)', w:36, h:48, dtf:true}
};
// print area by garment size (max width × max height, inches); same chart as the customer page
var CHART = {
  back:  {S:[10,12.5], M:[11,13.5], L:[12,15], XL:[12,16], '2XL':[13,16], '3XL':[14,16]},
  front: {S:[9,10], M:[10,11], L:[10,12], XL:[11,12], '2XL':[11.5,13], '3XL':[12,13]}
};
var A = {gsize:'', hood:false, img:null, name:'', srcW:0, srcH:0, prod:'back', bg:'auto', tol:28, hard:true, mirror:false, sizeMode:'fit', customW:'', customH:'', preview:'black', out:null, info:null, busy:false,
  dpi:300, unit:'in', rot:0, flipH:false, flipV:false, crop:[0,0,0,0], bright:0, contrast:0, sat:0, sharp:0, up:1, solid:false, solidColor:'#000000', outline:0, outlineColor:'#ffffff', pad:0, fmt:'png', jpgBg:'#ffffff'};
var UNITF = {in:1, cm:2.54, mm:25.4};
var $ = function(id){ return document.getElementById(id); };
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function cv(w,h){ var c=document.createElement('canvas'); c.width=Math.max(1,Math.round(w)); c.height=Math.max(1,Math.round(h)); return c; }

/* ---------- image processing ---------- */
function removeBg(c, mode, tol){
  if (mode === 'none') return;
  var g=c.getContext('2d'), W=c.width, H=c.height, img=g.getImageData(0,0,W,H), d=img.data;
  var ref;
  if (mode === 'whiteall'){ // every near-white pixel, including holes inside letters
    var g0=c.getContext('2d'), im0=g0.getImageData(0,0,c.width,c.height), d0=im0.data, tw=tol*tol*3;
    for (var j=0;j<d0.length;j+=4){ var r0=255-d0[j], g1=255-d0[j+1], b0=255-d0[j+2], dd=r0*r0+g1*g1+b0*b0; if (dd<=tw) d0[j+3]=0; else if (dd<=tw*4) d0[j+3]=Math.round(d0[j+3]*Math.min(1,(Math.sqrt(dd)-Math.sqrt(tw))/Math.sqrt(tw))); }
    g0.putImageData(im0,0,0); return; }
  if (mode === 'white') ref=[255,255,255]; else if (mode === 'black') ref=[0,0,0];
  else { // auto: most common edge color
    var cnt={}, best=null, bn=0, step=Math.max(1,Math.floor((W+H)/400));
    function add(x,y){ var i=(y*W+x)*4; if (d[i+3]<20) return; var k=(d[i]>>4)+','+(d[i+1]>>4)+','+(d[i+2]>>4); cnt[k]=(cnt[k]||0)+1; if (cnt[k]>bn){ bn=cnt[k]; best=[d[i],d[i+1],d[i+2]]; } }
    for (var x=0;x<W;x+=step){ add(x,0); add(x,H-1); } for (var y=0;y<H;y+=step){ add(0,y); add(W-1,y); }
    if (!best) return; ref=best;
  }
  var t2=tol*tol*3, seen=new Uint8Array(W*H), stack=[];
  function near(i){ var dr=d[i]-ref[0], dg=d[i+1]-ref[1], db=d[i+2]-ref[2]; return dr*dr+dg*dg+db*db<=t2; }
  function push(x,y){ var p=y*W+x; if (seen[p]) return; seen[p]=1; var i=p*4; if (d[i+3]===0 || near(i)) stack.push(p); }
  for (var a=0;a<W;a++){ push(a,0); push(a,H-1); } for (var b=0;b<H;b++){ push(0,b); push(W-1,b); }
  while (stack.length){ var p=stack.pop(), x0=p%W, y0=(p-x0)/W; d[p*4+3]=0;
    if (x0>0) push(x0-1,y0); if (x0<W-1) push(x0+1,y0); if (y0>0) push(x0,y0-1); if (y0<H-1) push(x0,y0+1); }
  // soften the fringe one pixel deep: pixels next to removed area that are close to the bg color fade out
  for (var q=0;q<W*H;q++){ var i2=q*4; if (!d[i2+3]) continue; var xq=q%W, yq=(q-xq)/W;
    var edge=(xq>0&&!d[i2-1])||(xq<W-1&&!d[i2+7])||(yq>0&&!d[i2-W*4+3])||(yq<H-1&&!d[i2+W*4+3]);
    if (edge){ var dr2=d[i2]-ref[0], dg2=d[i2+1]-ref[1], db2=d[i2+2]-ref[2]; var dist=Math.sqrt(dr2*dr2+dg2*dg2+db2*db2); if (dist<tol*3.4) d[i2+3]=Math.round(d[i2+3]*Math.min(1,dist/(tol*3.4))); } }
  g.putImageData(img,0,0);
}
function trim(c){
  var g=c.getContext('2d'), W=c.width, H=c.height, d=g.getImageData(0,0,W,H).data, x0=W,y0=H,x1=-1,y1=-1;
  for (var y=0;y<H;y++){ for (var x=0;x<W;x++){ if (d[(y*W+x)*4+3]>8){ if(x<x0)x0=x; if(x>x1)x1=x; if(y<y0)y0=y; if(y>y1)y1=y; } } }
  if (x1<0) return null;
  var o=cv(x1-x0+1,y1-y0+1); o.getContext('2d').drawImage(c,-x0,-y0); return o;
}
function hardEdges(c){ // DTF: no half-transparent pixels (they print as weak, speckled white underbase)
  var g=c.getContext('2d'), img=g.getImageData(0,0,c.width,c.height), d=img.data, soft=0, tot=0;
  for (var i=3;i<d.length;i+=4){ if (d[i]){ tot++; if (d[i]<255) soft++; d[i] = d[i]>=128 ? 255 : 0; } }
  g.putImageData(img,0,0); return tot ? soft/tot : 0;
}
function softShare(c){ var d=c.getContext('2d').getImageData(0,0,c.width,c.height).data, soft=0, tot=0; for (var i=3;i<d.length;i+=4){ if (d[i]){ tot++; if (d[i]<250) soft++; } } return tot ? soft/tot : 0; }
function scaleTo(src, w, h){ // high quality, stepwise downscale
  var c=src, cw=src.width, ch=src.height;
  while (cw/2 > w && ch/2 > h){ var n=cv(cw/2,ch/2), ng=n.getContext('2d'); ng.imageSmoothingQuality='high'; ng.drawImage(c,0,0,n.width,n.height); c=n; cw=n.width; ch=n.height; }
  var o=cv(w,h), og=o.getContext('2d'); og.imageSmoothingEnabled=true; og.imageSmoothingQuality='high'; og.drawImage(c,0,0,w,h); return o;
}
function orient(c){
  var r=((A.rot%360)+360)%360, w=c.width, h=c.height;
  if (!r && !A.flipH && !A.flipV) return c;
  var o=(r===90||r===270)?cv(h,w):cv(w,h), g=o.getContext('2d');
  g.translate(o.width/2,o.height/2); g.rotate(r*Math.PI/180); g.scale(A.flipH?-1:1, A.flipV?-1:1); g.drawImage(c,-w/2,-h/2); return o;
}
function cropPct(c){
  var k=A.crop; if (!k[0]&&!k[1]&&!k[2]&&!k[3]) return c;
  var x0=Math.round(c.width*k[3]/100), x1=Math.round(c.width*(1-k[1]/100)), y0=Math.round(c.height*k[0]/100), y1=Math.round(c.height*(1-k[2]/100));
  if (x1-x0<4 || y1-y0<4) return c;
  var o=cv(x1-x0,y1-y0); o.getContext('2d').drawImage(c,-x0,-y0); return o;
}
function adjust(c){
  if (!A.bright && !A.contrast && !A.sat) return;
  var g=c.getContext('2d'), img=g.getImageData(0,0,c.width,c.height), d=img.data, C=A.contrast, f=(259*(C+255))/(255*(259-C)), B=A.bright*2.55, S=1+A.sat/100;
  for (var i=0;i<d.length;i+=4){ if (!d[i+3]) continue;
    var r=f*(d[i]-128)+128+B, gg=f*(d[i+1]-128)+128+B, b=f*(d[i+2]-128)+128+B, gr=0.299*r+0.587*gg+0.114*b;
    r=gr+(r-gr)*S; gg=gr+(gg-gr)*S; b=gr+(b-gr)*S;
    d[i]=r<0?0:r>255?255:r; d[i+1]=gg<0?0:gg>255?255:gg; d[i+2]=b<0?0:b>255?255:b; }
  g.putImageData(img,0,0);
}
function sharpen(c, amt){
  if (amt<=0) return;
  var W=c.width, H=c.height, g=c.getContext('2d'), img=g.getImageData(0,0,W,H), d=img.data, src=new Uint8ClampedArray(d), a=amt/100*0.7;
  for (var y=1;y<H-1;y++){ for (var x=1;x<W-1;x++){ var i=(y*W+x)*4; if (!src[i+3]) continue;
    for (var k=0;k<3;k++){ var v=src[i+k]*(1+4*a)-a*(src[i+k-4]+src[i+k+4]+src[i+k-W*4]+src[i+k+W*4]); d[i+k]=v<0?0:v>255?255:v; } } }
  g.putImageData(img,0,0);
}
function hexRgb(h){ var m=/^#?([0-9a-f]{6})$/i.exec(h||''); if (!m) return [0,0,0]; var n=parseInt(m[1],16); return [n>>16, (n>>8)&255, n&255]; }
function recolor(c, hex){
  var rgb=hexRgb(hex), g=c.getContext('2d'), img=g.getImageData(0,0,c.width,c.height), d=img.data;
  for (var i=0;i<d.length;i+=4){ if (d[i+3]){ d[i]=rgb[0]; d[i+1]=rgb[1]; d[i+2]=rgb[2]; } } g.putImageData(img,0,0);
}
function addOutline(o, wpx, hex){
  wpx=Math.round(wpx); if (wpx<1) return o;
  var tint=cv(o.width,o.height), tg=tint.getContext('2d'); tg.drawImage(o,0,0); tg.globalCompositeOperation='source-in'; tg.fillStyle=hex; tg.fillRect(0,0,tint.width,tint.height);
  var out=cv(o.width+2*wpx,o.height+2*wpx), g=out.getContext('2d');
  for (var ring=1; ring<=4; ring++){ var r=wpx*ring/4, n=Math.max(12,Math.min(72,Math.round(r*3)));
    for (var a=0;a<n;a++){ var th=a/n*Math.PI*2; g.drawImage(tint, wpx+Math.cos(th)*r, wpx+Math.sin(th)*r); } }
  g.drawImage(o,wpx,wpx); return out;
}
function padCanvas(o, px){ px=Math.round(px); if (px<1) return o; var out=cv(o.width+2*px,o.height+2*px); out.getContext('2d').drawImage(o,px,px); return out; }
var MAXPX = 80e6;
function process(){
  if (!A.img) return;
  var s=SPECS[A.prod], dpi=A.dpi||300;
  var c=cv(A.img.naturalWidth||A.img.width, A.img.naturalHeight||A.img.height); c.getContext('2d').drawImage(A.img,0,0);
  c=orient(c); c=cropPct(c); adjust(c);
  removeBg(c, A.bg, A.tol);
  var t=trim(c); if (!t){ A.out=null; A.info={err:'Nothing left after background removal. Lower the strength or choose "Keep background".'}; return; }
  if (A.solid) recolor(t, A.solidColor);
  var srcPx=t.width, enhanced=false;
  if (A.up>1){ var u=cv(t.width*A.up, t.height*A.up), ug=u.getContext('2d'); ug.imageSmoothingEnabled=true; ug.imageSmoothingQuality='high'; ug.drawImage(t,0,0,u.width,u.height); t=u; enhanced=true; if (!A.sharp) sharpen(t,35); }
  if (A.sharp>0) sharpen(t,A.sharp);
  var wIn=s.w, hIn=s.h;
  if (CHART[A.prod] && A.gsize && CHART[A.prod][A.gsize]){ wIn=CHART[A.prod][A.gsize][0]; hIn=CHART[A.prod][A.gsize][1]; if (A.hood && A.prod==='front') hIn=Math.min(hIn, 9); }
  var cw=+A.customW>0 ? +A.customW : 0, ch=+A.customH>0 ? +A.customH : 0;
  if (A.sizeMode==='custom' && (cw||ch)){ wIn=cw||99; hIn=ch||99; }
  var margin=(+A.outline||0)+(+A.pad||0);
  var bw=Math.max(0.2, wIn-2*margin), bh=Math.max(0.2, hIn-2*margin);
  var k=Math.min(bw*dpi/t.width, bh*dpi/t.height), capped=false;
  var ow=Math.max(1,Math.round(t.width*k)), oh=Math.max(1,Math.round(t.height*k));
  var totalW=ow+2*Math.round(margin*dpi), totalH=oh+2*Math.round(margin*dpi);
  if (totalW*totalH>MAXPX){ var kk=Math.sqrt(MAXPX/(totalW*totalH)); k*=kk; capped=true; ow=Math.max(1,Math.round(t.width*k)); oh=Math.max(1,Math.round(t.height*k)); }
  var o=scaleTo(t, ow, oh);
  var softBefore=softShare(o), hardened=0;
  if (A.hard) hardened=hardEdges(o);
  if (A.outline>0){ o=addOutline(o, A.outline*dpi, A.outlineColor); if (A.hard) hardEdges(o); }
  if (A.pad>0) o=padCanvas(o, A.pad*dpi);
  if (A.mirror){ var m=cv(o.width,o.height), mg=m.getContext('2d'); mg.translate(m.width,0); mg.scale(-1,1); mg.drawImage(o,0,0); o=m; }
  var srcDpi=Math.round(srcPx / (ow/dpi));
  A.out=o;
  A.info={wIn:(o.width/dpi), hIn:(o.height/dpi), px:o.width+' × '+o.height, srcDpi:srcDpi, scale:k, soft:softBefore, hardened:hardened, removed:A.bg!=='none', trimmedFrom:(c.width+' × '+c.height), capped:capped, enhanced:enhanced, over:(o.width/dpi>s.w*1.001||o.height/dpi>s.h*1.001)};
}
/* ---------- PNG / JPG / WebP with the chosen DPI stamped in ---------- */
var CRC=(function(){var t=[];for(var n=0;n<256;n++){var c=n;for(var k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0;}return t})();
function crc(b){var c=0xFFFFFFFF;for(var i=0;i<b.length;i++)c=CRC[(c^b[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0;}
function withDpi(ab){ var ppm=Math.round((A.dpi||300)/0.0254), src=new Uint8Array(ab), ch=new Uint8Array(21), dv=new DataView(ch.buffer);
  dv.setUint32(0,9); ch.set([112,72,89,115],4); dv.setUint32(8,ppm); dv.setUint32(12,ppm); ch[16]=1; dv.setUint32(17,crc(ch.subarray(4,17)));
  var out=new Uint8Array(src.length+21); out.set(src.subarray(0,33),0); out.set(ch,33); out.set(src.subarray(33),54); return out; }
function jpgDpi(ab){ var u=new Uint8Array(ab); if (u[2]===0xFF && u[3]===0xE0 && u[6]===0x4A && u[7]===0x46){ u[13]=1; u[14]=(A.dpi>>8)&255; u[15]=A.dpi&255; u[16]=(A.dpi>>8)&255; u[17]=A.dpi&255; } return u; }
function extOf(){ return A.fmt==='jpg'?'jpg':(A.fmt==='webp'?'webp':'png'); }
function pngBlob(){ return new Promise(function(res){
  if (A.fmt==='jpg'){ var f=cv(A.out.width,A.out.height), fg=f.getContext('2d'); fg.fillStyle=A.jpgBg; fg.fillRect(0,0,f.width,f.height); fg.drawImage(A.out,0,0);
    f.toBlob(function(b){ b.arrayBuffer().then(function(ab){ res(new Blob([jpgDpi(ab)],{type:'image/jpeg'})); }); },'image/jpeg',0.95); return; }
  if (A.fmt==='webp'){ A.out.toBlob(function(b){ res(b); },'image/webp',0.95); return; }
  A.out.toBlob(function(b){ b.arrayBuffer().then(function(ab){ res(new Blob([withDpi(ab)],{type:'image/png'})); }); },'image/png'); }); }
function fileName(){ var base=(A.label||A.name||'customer-art').replace(/\.[a-z0-9]+$/i,'').replace(/[^A-Za-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,40)||'customer-art';
  return 'CUSTOM_'+base+'_'+A.prod+(A.mirror?'_mirrored':'')+'_'+(A.info&&A.info.wIn?Math.round(A.info.wIn*10)/10+'in':'')+'_'+(A.dpi||300)+'dpi.'+extOf(); }

/* ---------- UI ---------- */
function grade(){
  var i=A.info; if (!i || i.err) return '';
  var d=i.srcDpi, cls, txt;
  if (d>=280){ cls='pos'; txt='Sharp. The original has enough detail for this size.'; }
  else if (d>=200){ cls=''; txt='Good. Slight softness up close, fine on a shirt from arm\'s length.'; }
  else if (d>=150){ cls='warn'; txt='Soft. Ask the customer for a bigger file, or print smaller. If they do not have one, offer artwork setup: $75 with 1 revision.'; }
  else { cls='neg'; txt='Too low for this size. It will print blurry. Ask the customer for the original photo or a larger file, or choose a smaller print size. If they do not have one, offer artwork setup: $75 with 1 revision.'; }
  return '<div class="card '+(cls==='neg'?'alert red':cls==='warn'?'alert':'')+'"><b class="'+cls+'"'+(cls==='warn'?' style="color:#B7791F"':'')+'>Image quality: '+d+' DPI from the original</b><br><span class="mute">'+txt+'</span></div>';
}
function dispLen(v){ return (+v>0) ? String(+(+v*UNITF[A.unit]).toFixed(2)) : ''; }
function sl(id,label,val,min,max,unit,step){ return '<label class="mute">'+label+' <b id="'+id+'V">'+val+unit+'</b><input type="range" id="'+id+'" min="'+min+'" max="'+max+'" step="'+(step||1)+'" value="'+val+'"></label>'; }
function html(){
  var opts=Object.keys(SPECS).map(function(k){ var s=SPECS[k]; return '<option value="'+k+'"'+(A.prod===k?' selected':'')+'>'+esc(s.name)+' · up to '+s.w+'" × '+s.h+'"</option>'; }).join('');
  var h='<h2>Print-ready art from a customer\'s image</h2><div class="card"><p class="mute" style="margin-top:0">Upload the customer\'s image, pick the product, and get a transparent PNG sized to your print area at the DPI you choose (300 is the print standard), with editing tools below. Only print art the customer owns or has permission to use (no brand logos, team logos or cartoon characters).</p>'+
    '<label class="btn" style="cursor:pointer">Choose image<input type="file" id="artFile" accept="image/png,image/jpeg,image/webp,image/gif,image/bmp,image/svg+xml" hidden></label> <span class="mute" id="artName">'+(A.name?esc(A.name)+' · '+A.srcW+' × '+A.srcH+' px':'PNG, JPG or WebP. Bigger is better.')+'</span>'+
    '<div class="two" style="margin-top:10px"><label class="mute">Product and print area<select class="f" id="artProd">'+opts+'</select></label>'+
    '<label class="mute">Order or customer name (for the file name)<input id="artLabel" spellcheck="true" lang="en-US" value="'+esc(A.label||'')+'" placeholder="e.g. Smith-church-order"></label></div>'+
    (CHART[A.prod] ? '<div class="two" style="margin-top:8px"><label class="mute">Shirt size (sets the print size)<select class="f" id="artGs"><option value="">Largest print area</option>'+['S','M','L','XL','2XL','3XL'].map(function(z){ var c=CHART[A.prod][z]; return '<option value="'+z+'"'+(A.gsize===z?' selected':'')+'>'+z+' · up to '+c[0]+'" × '+(A.hood&&A.prod==='front'?Math.min(c[1],9):c[1])+'"</option>'; }).join('')+'</select></label><label class="mute" style="display:flex;align-items:flex-end;gap:6px"><input type="checkbox" id="artHood" style="width:auto"'+(A.hood?' checked':'')+'> Hoodie (keeps front print above the pocket)</label></div>' : '')+
    '<div class="two" style="margin-top:8px"><label class="mute">Background<select class="f" id="artBg"><option value="auto">Remove background (auto)</option><option value="white">Remove white background</option><option value="black">Remove black background</option><option value="whiteall">Remove all white (also inside letters)</option><option value="none">Keep background (photo with square edges)</option></select></label>'+
    '<label class="mute">Removal strength <span id="artTolV">'+A.tol+'</span><input type="range" id="artTol" min="4" max="90" value="'+A.tol+'"></label></div>'+
    '<div class="two" style="margin-top:8px"><label class="mute">Size<select class="f" id="artSize"><option value="fit">Fill the print area (largest that fits)</option><option value="custom">Set my own size</option></select></label>'+
    '<label class="mute">Units<select class="f" id="artUnit"><option value="in"'+(A.unit==='in'?' selected':'')+'>Inches</option><option value="cm"'+(A.unit==='cm'?' selected':'')+'>Centimeters</option><option value="mm"'+(A.unit==='mm'?' selected':'')+'>Millimeters</option></select></label></div>'+
    '<div class="two" style="margin-top:8px"><label class="mute">Width ('+A.unit+')<input id="artW" type="number" step="0.1" min="0.1" value="'+dispLen(A.customW)+'" placeholder="e.g. 10"'+(A.sizeMode==='custom'?'':' disabled')+'></label>'+
    '<label class="mute">Height ('+A.unit+', optional)<input id="artH" type="number" step="0.1" min="0.1" value="'+dispLen(A.customH)+'" placeholder="empty = keep shape"'+(A.sizeMode==='custom'?'':' disabled')+'></label></div>'+
    '<div style="margin-top:8px"><span class="mute">Resolution (DPI)</span> <input id="artDpi" type="number" min="50" max="1200" step="1" value="'+A.dpi+'" style="width:90px"> '+
    [72,150,200,300,400,600].map(function(n){ return '<button class="btn sm '+(A.dpi===n?'':'ghost')+'" onclick="TTART.dpi('+n+')">'+n+'</button>'; }).join(' ')+
    ' <span class="mute">300 = standard DTF / sublimation. 150 for big posters, 600 for fine detail on small prints.</span></div>'+
    '<div class="two" style="margin-top:8px"><label class="mute">File type<select class="f" id="artFmt"><option value="png"'+(A.fmt==='png'?' selected':'')+'>PNG (transparent, best for printing)</option><option value="jpg"'+(A.fmt==='jpg'?' selected':'')+'>JPG (solid background)</option><option value="webp"'+(A.fmt==='webp'?' selected':'')+'>WebP (small file, no DPI tag)</option></select></label>'+
    '<label class="mute">JPG background color<input id="artJpgBg" type="color" value="'+A.jpgBg+'"></label></div>'+
    '<div class="chips" style="margin-top:10px"><label class="chip toggle"><input type="checkbox" id="artHard"'+(A.hard?' checked':'')+'> Clean hard edges (DTF)</label>'+
    '<label class="chip toggle"><input type="checkbox" id="artMirror"'+(A.mirror?' checked':'')+'> Mirror (sublimation, if your printer software doesn\'t)</label></div></div>';
  h += '<div class="card"><div class="row"><span class="big">Edit tools</span><button class="btn sm ghost" onclick="TTART.resetEdits()">Reset edits</button></div>'+
    '<div style="margin-top:8px"><button class="btn sm ghost" onclick="TTART.rot(-90)">⟲ Rotate left</button> <button class="btn sm ghost" onclick="TTART.rot(90)">⟳ Rotate right</button> <button class="btn sm '+(A.flipH?'':'ghost')+'" onclick="TTART.flip(\'H\')">Flip left–right</button> <button class="btn sm '+(A.flipV?'':'ghost')+'" onclick="TTART.flip(\'V\')">Flip up–down</button></div>'+
    '<div class="two" style="margin-top:8px">'+sl('artCt','Crop top',A.crop[0],0,45,'%')+sl('artCb','Crop bottom',A.crop[2],0,45,'%')+sl('artCl','Crop left',A.crop[3],0,45,'%')+sl('artCr','Crop right',A.crop[1],0,45,'%')+'</div>'+
    '<div class="two" style="margin-top:8px">'+sl('artBr','Brightness',A.bright,-100,100,'')+sl('artCo','Contrast',A.contrast,-100,100,'')+sl('artSa','Color strength',A.sat,-100,100,'')+sl('artSh','Sharpen',A.sharp,0,100,'')+'</div>'+
    '<div class="two" style="margin-top:8px"><label class="mute">Make bigger (adds smooth detail, not real detail)<select class="f" id="artUp"><option value="1"'+(A.up===1?' selected':'')+'>No (use as is)</option><option value="2"'+(A.up===2?' selected':'')+'>2× smoother upscale</option><option value="3"'+(A.up===3?' selected':'')+'>3× smoother upscale</option></select></label>'+
    '<label class="mute"><input type="checkbox" id="artSolid"'+(A.solid?' checked':'')+' style="width:auto"> One-color print (turn the whole design into one color) <input id="artSolidC" type="color" value="'+A.solidColor+'"></label></div>'+
    '<div class="two" style="margin-top:8px">'+sl('artOl','Outline / sticker border ('+A.unit+')',+(A.outline*UNITF[A.unit]).toFixed(2),0,+(1*UNITF[A.unit]).toFixed(1),A.unit,(0.05*UNITF[A.unit]).toFixed(2))+
    '<label class="mute">Outline color <input id="artOlC" type="color" value="'+A.outlineColor+'"></label>'+sl('artPd','Empty margin around the art ('+A.unit+')',+(A.pad*UNITF[A.unit]).toFixed(2),0,+(2*UNITF[A.unit]).toFixed(1),A.unit,(0.05*UNITF[A.unit]).toFixed(2))+'</div></div>';
  h += '<div class="card"><div class="row"><span class="big">Customer uploads</span><button class="btn sm ghost" onclick="TTART.listUploads(true)">Refresh</button></div><div id="artUps" class="mute">'+upsHTML()+'</div></div>';
  if (!A.img) return h + '<div class="empty">Choose an image to start.</div>';
  var i=A.info||{};
  h += grade();
  h += '<div class="card"><div class="row"><span class="big">Preview</span><span class="filters" style="margin:0">'+['black','gray','white','check'].map(function(p){ return '<button class="btn sm '+(A.preview===p?'':'ghost')+'" onclick="TTART.prev(\''+p+'\')">'+({black:'On black',gray:'On gray',white:'On white',check:'Transparency'})[p]+'</button>'; }).join('')+'</span></div>'+
    '<div id="artStage" style="margin-top:8px;border-radius:10px;padding:14px;display:grid;place-items:center;min-height:220px;'+stageBg()+'"><canvas id="artCv" style="max-width:100%;max-height:460px;height:auto;width:auto"></canvas></div>'+
    (i.err ? '<p class="err">'+esc(i.err)+'</p>' :
    '<table style="margin-top:8px"><tr><td>Print size</td><td class="r"><b>'+i.wIn.toFixed(2)+'" × '+i.hIn.toFixed(2)+'"</b></td></tr><tr><td>Pixels</td><td class="r">'+i.px+' at '+A.dpi+' DPI'+(i.capped?' <span class="neg">· capped to keep the file a safe size</span>':'')+'</td></tr>'+(i.enhanced?'<tr><td>Upscaled</td><td class="r">'+A.up+'× smoother (quality grade still uses the original)</td></tr>':'')+
    '<tr><td>Background</td><td class="r">'+(i.removed?'removed, transparent':'kept')+'</td></tr><tr><td>Edges</td><td class="r">'+(A.hard?'hard (DTF safe)':'soft')+(i.soft>0.02&&!A.hard&&SPECS[A.prod].dtf?' <span class="neg">· turn on hard edges for DTF</span>':'')+'</td></tr>'+
    '<tr><td>Print area for this product</td><td class="r">up to '+SPECS[A.prod].w+'" × '+SPECS[A.prod].h+'"'+(i.over?' <span class="neg">· this is bigger than the print area</span>':'')+'</td></tr><tr><td>In '+(A.unit==='in'?'centimeters':'inches')+'</td><td class="r">'+(A.unit==='in'?(i.wIn*2.54).toFixed(1)+' × '+(i.hIn*2.54).toFixed(1)+' cm':(i.wIn).toFixed(2)+' × '+(i.hIn).toFixed(2)+' in')+'</td></tr></table>'+
    '<div class="noprint"><button class="btn" onclick="TTART.download()">Download '+extOf().toUpperCase()+'</button><button class="btn ghost" onclick="TTART.save()">Save to Library</button> <span class="mute" id="artMsg"></span></div>')+'</div>';
  h += '<p class="mute">Saved files go to Library › Print files › Customer_Art. Check the preview on the garment color you will print before you press.</p>';
  return h;
}
function stageBg(){ return A.preview==='check' ? 'background:repeating-conic-gradient(#ddd 0 25%,#fff 0 50%) 0 0/20px 20px' : 'background:'+({black:'#1B1917',gray:'#A9A7A3',white:'#F4F2EE'})[A.preview]; }
function paint(){ var c=$('artCv'); if (!c || !A.out) return; var k=Math.min(1, 1600/Math.max(A.out.width,A.out.height)); c.width=Math.round(A.out.width*k); c.height=Math.round(A.out.height*k); var g=c.getContext('2d'); g.imageSmoothingQuality='high'; g.drawImage(A.out,0,0,c.width,c.height); }
function rerender(){ var m=document.getElementById('main'); if (!m) return; m.innerHTML=html(); bind(); paint(); }
function run(){ if (A.busy) return; A.busy=true; var n=$('artName'); if (n) n.textContent='Working…'; setTimeout(function(){ try { process(); } catch(e){ A.info={err:'Could not process this image ('+e.message+').'}; } A.busy=false; rerender(); }, 30); }
function bind(){
  var f=$('artFile'); if (!f) return;
  $('artBg').value=A.bg; $('artSize').value=A.sizeMode;
  f.onchange=function(){ var file=f.files[0]; if (!file) return; A.name=file.name; var url=URL.createObjectURL(file), im=new Image();
    im.onload=function(){ A.img=im; A.srcW=im.naturalWidth; A.srcH=im.naturalHeight; A.hard=SPECS[A.prod].dtf; run(); };
    im.onerror=function(){ var n=$('artName'); if (n) n.textContent='That file could not be opened as an image. Try a PNG or JPG.'; }; im.src=url; };
  $('artProd').onchange=function(){ A.prod=this.value; A.hard=SPECS[A.prod].dtf; run(); };
  $('artBg').onchange=function(){ A.bg=this.value; run(); };
  $('artTol').oninput=function(){ $('artTolV').textContent=this.value; }; $('artTol').onchange=function(){ A.tol=+this.value; run(); };
  $('artSize').onchange=function(){ A.sizeMode=this.value; run(); };
  $('artW').onchange=function(){ var v=+this.value; A.customW=v>0 ? v/UNITF[A.unit] : ''; run(); };
  $('artH').onchange=function(){ var v=+this.value; A.customH=v>0 ? v/UNITF[A.unit] : ''; run(); };
  $('artUnit').onchange=function(){ A.unit=this.value; rerender(); };
  $('artDpi').onchange=function(){ var v=Math.round(+this.value); A.dpi=(v>=50&&v<=1200)?v:300; run(); };
  $('artFmt').onchange=function(){ A.fmt=this.value; rerender(); };
  $('artJpgBg').onchange=function(){ A.jpgBg=this.value; };
  function sld(id,fn){ var e=$(id); if (!e) return; e.oninput=function(){ var u=e.parentNode.querySelector('b'); if (u) u.textContent=this.value+(u.textContent.replace(/^-?[0-9.]+/,'')); }; e.onchange=function(){ fn(+this.value); run(); }; }
  if ($('artCt')) {
    sld('artCt',function(v){ A.crop[0]=v; }); sld('artCb',function(v){ A.crop[2]=v; }); sld('artCl',function(v){ A.crop[3]=v; }); sld('artCr',function(v){ A.crop[1]=v; });
    sld('artBr',function(v){ A.bright=v; }); sld('artCo',function(v){ A.contrast=v; }); sld('artSa',function(v){ A.sat=v; }); sld('artSh',function(v){ A.sharp=v; });
    sld('artOl',function(v){ A.outline=v/UNITF[A.unit]; }); sld('artPd',function(v){ A.pad=v/UNITF[A.unit]; });
    $('artUp').onchange=function(){ A.up=+this.value; run(); };
    $('artSolid').onchange=function(){ A.solid=this.checked; run(); }; $('artSolidC').onchange=function(){ A.solidColor=this.value; if (A.solid) run(); };
    $('artOlC').onchange=function(){ A.outlineColor=this.value; if (A.outline>0) run(); };
  }
  $('artLabel').oninput=function(){ A.label=this.value; };
  if ($('artGs')) { $('artGs').onchange=function(){ A.gsize=this.value; run(); }; $('artHood').onchange=function(){ A.hood=this.checked; run(); }; }
  $('artHard').onchange=function(){ A.hard=this.checked; run(); };
  $('artMirror').onchange=function(){ A.mirror=this.checked; run(); };
}
/* ---------- customer uploads (from the store's Print Your Own Design page) ---------- */
var UPS = null, UPS_BUSY = false;
function onArt(){ var b = document.querySelector('nav button[data-t="art"]'); return !!b && b.getAttribute('aria-pressed') === 'true'; }
function key(){ try { return sessionStorage.getItem('ttDesk') || ''; } catch(e){ return ''; } }
function upsHTML(){
  if (UPS === null) return 'Loading…';
  if (UPS.error) return esc(UPS.error);
  if (!UPS.length) return 'No customer uploads yet. They arrive from threadedtruthsapparelco.com/custom/ and are saved in Library › Print files › Customer_Uploads.';
  return '<table>'+UPS.slice(0,12).map(function(u){ var n=u.p.split('/').pop(), id=n.split('__')[0];
    return '<tr><td><b>'+esc(id)+'</b><br><span class="mute">'+esc(n.split('__')[1]||n)+' · '+new Date(u.m*1000).toLocaleString()+'</span></td><td class="r"><button class="btn sm" onclick="TTART.openPath(\''+esc(u.p.replace(/'/g,''))+'\',\''+esc(id)+'\')">Open</button></td></tr>'; }).join('')+'</table>';
}
function listUploads(force){
  if (UPS_BUSY) return UPS_BUSY;
  if (UPS && !force) return Promise.resolve(UPS);
  UPS_BUSY = fetch('../api/library.php?a=list', {headers:{'X-TT-Key':key()}}).then(function(r){ return r.json(); }).then(function(d){
    UPS = d.error ? {error:d.error} : (d.items||[]).filter(function(i){ return !i.d && i.p.indexOf('1_Print_Files/Customer_Uploads/') === 0; }).sort(function(a,b){ return b.m - a.m; });
  }).catch(function(){ UPS = {error:'Could not load customer uploads.'}; }).then(function(){ UPS_BUSY = false; var e = $('artUps'); if (e) e.innerHTML = upsHTML(); return UPS; });
  return UPS_BUSY;
}
function openPath(p, label){
  if (window.TT && !onArt()) TT.go('art');
  var n = $('artName'); if (n) n.textContent = 'Opening '+label+'…';
  fetch('../api/library.php?a=link&p='+encodeURIComponent(p), {headers:{'X-TT-Key':key()}}).then(function(r){ return r.json(); })
  .then(function(d){ if (!d.url) throw new Error(d.error || 'no link'); return fetch(d.url); })
  .then(function(r){ if (!r.ok) throw new Error('download failed'); return r.blob(); })
  .then(function(b){ var im = new Image(); im.onload = function(){ A.img = im; A.name = p.split('/').pop(); A.label = label; A.srcW = im.naturalWidth; A.srcH = im.naturalHeight; A.hard = SPECS[A.prod].dtf; run(); }; im.onerror = function(){ var n2 = $('artName'); if (n2) n2.textContent = 'That file could not be opened as an image.'; }; im.src = URL.createObjectURL(b); })
  .catch(function(e){ var n3 = $('artName'); if (n3) n3.textContent = 'Could not open '+label+' ('+e.message+').'; });
}
var PRODMAP = {crew:'back', hood:'back', tee:'back', tote:'tote', hat:'hat', jog:'jog', mug:'mugwrap', tum:'tum', sock:'sock'};
function openUpload(id, g, side, size){
  if (g && PRODMAP[g]){ A.prod = (g === 'crew' || g === 'hood' || g === 'tee') ? (side === 'front' ? 'front' : 'back') : PRODMAP[g]; }
  A.gsize = (CHART[A.prod] && CHART[A.prod][size]) ? size : ''; A.hood = g === 'hood'; A.sizeMode = 'fit';
  listUploads(true).then(function(list){
    var hit = (list && list.filter) ? list.filter(function(u){ return u.p.split('/').pop().indexOf(id + '__') === 0; })[0] : null;
    if (hit) openPath(hit.p, id); else { if (window.TT && !onArt()) TT.go('art'); var n = $('artName'); if (n) n.textContent = 'Upload '+id+' was not found in Library › Print files › Customer_Uploads.'; }
  });
}
window.TTART = {
  html: html, bind: function(){ bind(); paint(); if (UPS === null) listUploads(); },
  listUploads: listUploads, openPath: openPath, openUpload: openUpload,
  dpi: function(n){ A.dpi=n; run(); },
  rot: function(d){ A.rot=(A.rot+d+360)%360; run(); },
  flip: function(a){ if (a==='H') A.flipH=!A.flipH; else A.flipV=!A.flipV; run(); },
  resetEdits: function(){ A.rot=0; A.flipH=false; A.flipV=false; A.crop=[0,0,0,0]; A.bright=0; A.contrast=0; A.sat=0; A.sharp=0; A.up=1; A.solid=false; A.outline=0; A.pad=0; run(); },
  prev: function(p){ A.preview=p; var s=$('artStage'); if (s) s.setAttribute('style', s.getAttribute('style').replace(/background:[^;]*(;|$)/, stageBg()+';')); rerender(); },
  download: function(){ if (!A.out) return; pngBlob().then(function(b){ var a=document.createElement('a'); a.href=URL.createObjectURL(b); a.download=fileName(); document.body.appendChild(a); a.click(); a.remove(); }); },
  save: function(){ if (!A.out) return; var msg=$('artMsg'), K=''; try { K=sessionStorage.getItem('ttDesk')||''; } catch(e){}
    msg.textContent='Saving…';
    fetch('../api/library.php?a=mkdir',{method:'POST',headers:{'X-TT-Key':K,'Content-Type':'application/json'},body:JSON.stringify({dir:'1_Print_Files',name:'Customer_Art'})})
    .then(function(){ return pngBlob(); })
    .then(function(b){ var fd=new FormData(); fd.append('a','upload'); fd.append('dir','1_Print_Files/Customer_Art'); fd.append('f[]', b, fileName());
      return fetch('../api/library.php?a=upload',{method:'POST',headers:{'X-TT-Key':K},body:fd}).then(function(r){ return r.json(); }); })
    
    .then(function(d){ if (!d.error && window.TT && TT.libReset) TT.libReset(); msg.textContent = d.error ? d.error : 'Saved to Library › Print files › Customer_Art as '+((d.saved&&d.saved[0]&&d.saved[0].name)||fileName()); })
    .catch(function(){ msg.textContent='Could not save. Use Download instead.'; }); }
};
})();
