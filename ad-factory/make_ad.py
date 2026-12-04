import sys, subprocess, json
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance
W,H,FPS=1080,1920,30
import argparse, io, os, urllib.request
ap=argparse.ArgumentParser(description="Ad Factory: 9:16 commercial from ONE real product photo")
ap.add_argument("spec"); ap.add_argument("--angle", help="angle key; default = all")
ap.add_argument("--audio", help="optional voiceover/music file to lay under the video")
ap.add_argument("--outdir", default=os.path.join(os.path.dirname(os.path.abspath(__file__)),"out"))
A=ap.parse_args(); SPEC=json.load(open(A.spec))
ph=SPEC["photo"]; raw=urllib.request.urlopen(ph).read() if ph.startswith("http") else open(ph,"rb").read()
src=Image.open(io.BytesIO(raw)).convert("RGB")
sq=min(src.size); src=src.crop(((src.width-sq)//2,(src.height-sq)//2,(src.width+sq)//2,(src.height+sq)//2)).resize((1000,1000),Image.LANCZOS)
GOLD=(212,175,55); NAVY=(13,31,45); CREAM=(249,245,239)
SERIF="/usr/share/fonts/truetype/liberation/LiberationSerif-Bold.ttf"
SANS="/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
big=src.resize((1920,1920),Image.LANCZOS)
bg=ImageEnhance.Brightness(src.resize((W,W)).resize((H,H)).crop(((H-W)//2,0,(H-W)//2+W,H)).filter(ImageFilter.GaussianBlur(40))).enhance(0.35)
def ease(t): return t*t*(3-2*t)
def pan(t,x0,x1,z0,z1,y0=0):
    z=z0+(z1-z0)*ease(t); s=int(1920*z); im=big.resize((s,s),Image.BILINEAR)
    x=int((x0+(x1-x0)*ease(t))*(s-W)); y=int(y0*(s-H)) if s>H else 0
    return im.crop((x,y,x+W,y+H))
def final(t):
    f=bg.copy(); z=0.92+0.06*ease(t); s=int(W*z); im=src.resize((s,s),Image.LANCZOS)
    f.paste(im,((W-s)//2,(H-s)//2-120)); return f
def card(f,lines,y,alpha):
    if alpha<=0: return f
    d=ImageDraw.Draw(f,"RGBA"); fonts=[ImageFont.truetype(SERIF if i==0 else SANS, sz) for i,(txt,sz) in enumerate(lines)]
    hs=[fo.getbbox(txt)[3] for fo,(txt,sz) in zip(fonts,lines)]; th=sum(hs)+28*(len(lines)-1)+90
    a=int(225*alpha); d.rectangle((60,y,W-60,y+th),fill=NAVY+(a,)); d.rectangle((60,y,72,y+th),fill=GOLD+(int(255*alpha),))
    d.rectangle((60,y+th-6,W-60,y+th),fill=GOLD+(int(255*alpha),))
    cy=y+45
    for fo,(txt,sz),h,i in zip(fonts,lines,hs,range(9)):
        col=(GOLD if i==0 else CREAM)+(int(255*alpha),); w=fo.getlength(txt); d.text(((W-w)/2,cy),txt,font=fo,fill=col); cy+=h+28
    return f
def render(cfg,out):
    AUD=["-i",A.audio,"-af","afade=t=out:st=14.5:d=1.5","-t","16"] if A.audio else ["-f","lavfi","-i","anullsrc=r=44100:cl=stereo","-shortest"]
    # scenes: (dur, framefn, text lines)
    S=[(4.0,lambda t:pan(t,0.0,0.08,1.0,1.08),cfg["t1"]),
       (4.0,lambda t:pan(t,0.30,0.42,1.05,1.15),cfg["t2"]),
       (3.5,lambda t:pan(t,1.0,0.95,1.0,1.10),cfg["t3"]),
       (4.5,final,cfg["t4"])]
    p=subprocess.Popen(["ffmpeg","-y","-loglevel","error","-f","rawvideo","-pix_fmt","rgb24","-s",f"{W}x{H}","-r",str(FPS),"-i","-",
     *AUD,"-c:v","libx264","-pix_fmt","yuv420p","-crf","19","-preset","medium","-c:a","aac","-movflags","+faststart",out],stdin=subprocess.PIPE)
    prev=None
    for si,(dur,fn,txt) in enumerate(S):
        n=int(dur*FPS)
        for i in range(n):
            t=i/(n-1); f=fn(t).copy()
            if prev is not None and i<9: f=Image.blend(prev,f,i/9)
            ta=min(1,max(0,(i-8)/10)); ta=min(ta,max(0,(n-1-i)/6)) if si<3 else ta
            y=1380 if si<3 else 1360
            f=card(f,txt,y,ta)
            if si==3:
                d=ImageDraw.Draw(f); fo=ImageFont.truetype(SANS,42); s=cfg["cta"]; w=fo.getlength(s); bx=(W-w)/2-40
                a=min(1,max(0,(i-30)/10))
                if a>0: d.rounded_rectangle((bx,1720,bx+w+80,1810),radius=45,fill=(46,125,94)); d.text(((W-w)/2,1740),s,font=fo,fill=CREAM)
            if i==n-1: prev=fn(1.0)
            p.stdin.write(f.tobytes())
    p.stdin.close(); p.wait()
os.makedirs(A.outdir,exist_ok=True)
slug=os.path.splitext(os.path.basename(A.spec))[0]
for k,cfg in SPEC["angles"].items():
    if A.angle and k!=A.angle: continue
    out=os.path.join(A.outdir,f"{slug}-{k}.mp4"); render(cfg,out); print("made",out)
