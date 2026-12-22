import json,sys,subprocess,glob,math,os
import cv2,numpy as np
from PIL import Image,ImageDraw,ImageFont
from fontTools.ttLib import TTFont
cv2.setNumThreads(1)
W,H,FPS=1080,1920,30
tl=json.load(open('an/tl.json'));N=int(tl['dur']*FPS)
R='/home/user/grandimi/video/public/episodes/partie-7/images/'
F=lambda s:ImageFont.truetype('fonts/lexend.ttf',s)
if not os.path.exists('fonts/ps.ttf'):
  t=TTFont('fonts/ps/package/files/press-start-2p-latin-400-normal.woff2');t.flavor=None;t.save('fonts/ps.ttf')
PS=lambda s:ImageFont.truetype('fonts/ps.ttf',s)
def grid(bg,line,step,lw,off):
  g=np.full((H,W,3),bg,np.float32)
  for x in range(off[0],W,step): g[:,x:x+lw]=line
  for y in range(off[1],H,step): g[y:y+lw]=line
  g=cv2.GaussianBlur(g,(0,0),1.1)
  yy,xx=np.mgrid[0:H,0:W];v=1-.35*(((xx-W/2)/W)**2+((yy-H/2)/H)**2)*2
  return g*v[...,None]
G1=grid((112,51,0),(160,100,38),66,3,(-15,50))   # BGR
G2=grid((58,27,2),(68,38,12),72,2,(30,20))
M={k:cv2.imread(f'an/m{k}.png',0).astype(np.float32)/255 for k in'ABC'}
yy,xx=np.mgrid[0:H,0:W];TEX=1-.10*(((xx//3+yy//3)%2)).astype(np.float32)
def warp(m,s,ax,ay,bx,by): # met à l'échelle s, point (ax,ay)->(bx,by)
  return cv2.warpAffine(m,np.float32([[s,0,bx-s*ax],[0,s,by-s*ay]]),(W,H),flags=cv2.INTER_AREA if s<1 else cv2.INTER_LINEAR)
def glow(m,r):
  s=cv2.resize(m,(W//4,H//4),interpolation=cv2.INTER_AREA);return cv2.resize(cv2.GaussianBlur(s,(0,0),r/4),(W,H))
def comp(im,m,col,g=.75,r=22):
  col=np.asarray(col,np.float32)
  if col.ndim==1: col=col[None,None]
  gl=glow(m,r)[...,None]*g
  im=im*(1-gl)+col*gl; tx=(TEX*1.0)[...,None]
  return im*(1-m[...,None])+col*tx*m[...,None]
def lerpc(st,p):
  p=min(max(p,0),1);k=[a for a,_ in st];return np.array([np.interp(p,k,[c[i] for _,c in st]) for i in range(3)],np.float32)
def pil(im,fn):
  p=Image.fromarray(np.clip(im,0,255).astype(np.uint8)[...,::-1]);fn(ImageDraw.Draw(p));return np.asarray(p)[...,::-1].astype(np.float32)
HC=[(0,(0,10,255)),(.25,(20,50,215)),(.5,(50,125,150)),(.75,(80,185,75)),(1,(120,245,10))]
hx=lambda c:(int(c[2]),int(c[1]),int(c[0]))
def shotA(p,t,h0=168,h1=193):
  q=q0=p*2.7;K=np.arange(0,2.75,.25);top0=np.interp(q,K,[493,471,414,386,373,364,343,311,278,268,259]);e=(493-top0)/234
  c=np.array([np.interp(q,K,a) for a in ([3,2,8,17,32,44,62,74,84,95,109],[9,9,13,41,69,93,125,149,177,201,224],[243,247,233,208,181,155,125,99,67,40,12])],np.float32);im=G1.copy()
  fy=1700+90*e;s=(fy+4-top0)/1550;z=.90+.10*e
  cx=540
  def ruler(d):
    ty=int(fy-1640*z-np.interp(q0,[0,.5,1.5,2.5],[32,68,98,56]))
    d.rectangle((cx-36*z,ty,cx+36*z,fy-40),fill=(190,196,200));d.rectangle((cx-14*z,ty,cx+14*z,fy-40),fill=(236,240,242))
    y=ty+40
    while y<fy-90: d.rectangle((cx-10*z,y,cx+(10 if int(y)%3 else 4)*z,y+5),fill=(70,84,96));y+=16*z
    d.rectangle((cx-46*z,ty-6,cx+46*z,ty+32*z),fill=(0,0,0),outline=(205,205,205),width=2)
    d.rectangle((cx-300*z,fy+2,cx+300*z,fy+38*z),fill=(104,104,104),outline=(150,150,150),width=3)
    for q in(-1,1): d.rectangle((cx+q*240*z-30*z,fy+38*z,cx+q*240*z+30*z,fy+58*z),fill=(0,0,0),outline=(120,120,120))
    d.rectangle((cx-46*z,fy-60*z,cx+46*z,fy-20*z),fill=(0,0,0));d.rectangle((cx-64*z,fy-24*z,cx+64*z,fy+2),fill=(0,0,0))
  im=pil(im,ruler)
  m=warp(M['A'],s,540,1790,cx,fy+4);im=comp(im,m,np.minimum(c*1.09,255),.7,20)
  top=fy+4-s*(1790-240)
  def lab(d):
    d.rectangle((cx-52*z,top-68*z,cx+52*z,top-6*z),fill=(0,0,0),outline=(200,200,200),width=2);d.polygon([(cx-30*z,top-6*z),(cx,top-26*z),(cx+30*z,top-6*z)],fill=(240,240,240))
    v=int(h0+(h1-h0)*e+.5);d.text((cx-80*z,top-38*z),f'{v//100}m{v%100:02}',font=F(int(58*z)),fill=hx(c),anchor='rm')
  a=pil(im,lab);x0,x1,y0,y1=max(0,int(cx-330*z)),int(cx-60*z),int(top-90*z),int(top+20*z);m=np.abs(a[y0:y1,x0:x1]-im[y0:y1,x0:x1]).max(2)/255;m=np.clip(cv2.GaussianBlur(m,(0,0),2.2)*1.1+cv2.GaussianBlur(m,(0,0),13)*.9,0,1)[...,None];a[y0:y1,x0:x1]=im[y0:y1,x0:x1]*(1-m)+np.minimum(c*1.1,255)*m   # halo du chiffre, comme l'original
  return a
def bar(im,p,c,lab,y=1775,fm='{}%'):
  def f(d):
    d.rectangle((200,y,880,y+50),fill=(4,8,30),outline=(255,255,255),width=5);d.rectangle((207,y+7,207+666*p,y+43),fill=hx(c))
    d.text((200,y+68),lab,font=PS(32),fill=(225,225,245));d.text((880,y+68),fm.format(int(min(p,.98)*100)),font=PS(32),fill=hx(c),anchor='ra')
  g=im.copy();cv2.rectangle(g,(196,y-4),(884,y+54),(255,240,230),10);im=im*.6+cv2.GaussianBlur(g,(0,0),9)*.4
  return pil(im,f)
def fill(m,lvl,col,soft=14):
  ys=np.where(m.max(1)>.5)[0];a,b=ys[0],ys[-1];y0=b-(b-a)*lvl
  k=np.clip((np.arange(H)-y0)/soft+.5,0,1)[:,None,None];return np.float32([270,270,270])*(1-k)+np.minimum(col*1.06,262)*k
bob=lambda t,a=21:a*math.sin(2*math.pi*t/.9+.6)
def shotB(p,t,lab):
  z=1+.055*max(0,1-t/.75)**2;l=min(1,.09+p*.93);c=np.float32([250,158,250])
  h=np.where(M['B'].max(1)>.5)[0];k=1476/(h[-1]-h[0])*z;m=warp(M['B'],k,540,h[0],540,194+bob(t,18));im=comp(G2.copy(),m,fill(m,l,c),.55,34);return bar(im,l,c,lab,1775,'%{}')
FC=[(0,(20,20,240)),(.31,(20,30,239)),(.36,(12,75,219)),(.54,(11,112,194)),(.62,(15,157,172)),(.75,(13,189,146)),(.93,(10,225,115)),(1,(8,249,60))]
FV=[(.47,(15,101,178)),(.57,(22,129,157)),(.64,(27,153,135)),(.73,(13,173,104)),(.81,(13,194,82)),(.93,(15,217,53)),(1,(12,243,14))]
def shotC(p,t,lab,vide=False):
  l=(min(1,1.07-.60*p) if vide else min(1,.10+p*.95));c=lerpc(FV if vide else FC,l)
  h=np.where(M['C'].max(1)>.5)[0];H0,T0=(1342,334) if vide else (1552,181);m=warp(M['C'],H0/(h[-1]-h[0]),540,h[0],540,T0+bob(t,21));im=comp(G2.copy(),m,fill(m,l,c),.6,34);return bar(im,l,c,lab)
def spine(d,cx,y0,y1,w,hot):
  n=17
  for i in range(n):
    y=y0+(y1-y0)*i/(n-1);k=.62+.5*i/(n-1);ww=w*k;r=(i>=12)
    col=tuple(int(a+(b-a)*(hot if r else 0)) for a,b in zip((232,240,250),(255,70,60)))
    d.rounded_rectangle((cx-ww,y-w*.33*k,cx+ww,y+w*.33*k),7,fill=col)
    d.polygon([(cx-ww*1.0,y-3),(cx-ww*1.9,y+9),(cx-ww*1.0,y+9)],fill=col);d.polygon([(cx+ww,y-3),(cx+ww*1.9,y+9),(cx+ww,y+9)],fill=col)
def shotS(p,t):
  z=1.75+.22*p;m=warp(M['C'],z,540,620,540,760);hot=.55+.45*math.sin(t*7)
  im=comp(G2.copy(),m,(190,95,25),.7,40)
  f=lambda y:760+z*(y-620)
  g=pil(np.zeros((H,W,3),np.float32),lambda d:spine(d,540,f(500),f(960),15*z,hot))
  a=(g.max(2)>30).astype(np.float32);a=cv2.GaussianBlur(a,(0,0),1)
  im=im+cv2.GaussianBlur(g,(0,0),22)*.8;return im*(1-a[...,None])+g*a[...,None]
def lying(cu,hot):
  S=Image.new('L',(W,H));d=ImageDraw.Draw(S)
  def cap(a,b,r0,r1):
    for q in np.linspace(0,1,60):
      x=a[0]+(b[0]-a[0])*q;y=a[1]+(b[1]-a[1])*q;r=r0+(r1-r0)*q;d.ellipse((x-r,y-r,x+r,y+r),fill=255)
  k=cu*95;by=1130
  d.ellipse((88,by-150,216,by-22),fill=255);cap((205,by-72),(270,by-62),34,40)
  cap((300,by-70),(430,by-72),66,60);cap((430,by-72),(585,by-62),60,60)
  cap((585,by-60),(770,by-52-k),58,42);cap((770,by-52-k),(950,by-36-k*.25),40,26);cap((952,by-40-k*.25),(968,by-100-k*.25),22,17)
  cap((320,by-52),(455,by-30),30,25);cap((455,by-30),(585,by-40),24,18)
  return cv2.GaussianBlur(np.asarray(S,np.float32)/255,(0,0),1.3)
LY={}
def shotL(p,t,cu):
  e=1-(1-min(1,t/.45))**3 if cu else 0;key=round(e,2)
  if key not in LY: LY[key]=lying(e,0)
  m=LY[key];im=G2.copy()
  def bed(d):
    d.rounded_rectangle((40,1142,1040,1235),30,fill=(28,62,120),outline=(150,190,255),width=5);d.rectangle((70,1235,110,1300),fill=(120,160,225));d.rectangle((970,1235,1010,1300),fill=(120,160,225))
    d.rounded_rectangle((62,1088,250,1140),26,fill=(170,200,245))
    if cu:
      x=(1-e)*420;d.rounded_rectangle((690+x,1046,880+x,1142),44,fill=(255,122,40),outline=(255,205,160),width=5)
    # lune
    d.ellipse((760,330,930,500),fill=(255,240,190))
  im=pil(im,bed);im=pil(im,lambda d:d.ellipse((705,300,875,470),fill=tuple(int(v) for v in im[385,700][::-1])))
  im=comp(im,m,(255,255,255),.55,30)
  hc=(60,235,90) if cu else (60,60,255);r=np.zeros((H,W),np.float32);cv2.ellipse(r,(520,1085),(95,46),0,0,360,1,-1);r=cv2.GaussianBlur(r,(0,0),24)*(.6+.3*math.sin(t*8))
  im=im*(1-r[...,None])+np.float32(hc)*r[...,None]
  z=1+.10*p;return cv2.warpAffine(im,np.float32([[z,0,540-z*540],[0,z,1000-z*1000]]),(W,H),borderMode=cv2.BORDER_REPLICATE)
def cover(im,z,fx,fy):
  h,w=im.shape[:2];s=max(W/w,H/h)*z;x=min(max(fx*w*s-W/2,0),w*s-W);y=min(max(fy*h*s-H/2,0),h*s-H)
  return cv2.warpAffine(im,np.float32([[s,0,-x],[0,s,-y]]),(W,H),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
PH={}
def load(p):
  if p not in PH:
    i=cv2.imread(p)
    if i.shape[1]<1100: i=cv2.resize(i,None,fx=2,fy=2,interpolation=cv2.INTER_LANCZOS4);i=cv2.addWeighted(i,1.35,cv2.GaussianBlur(i,(0,0),2),-.35,0)
    PH[p]=i
  return PH[p]
FO={'3f65d9a5db068b25':(.38,.6),'18c8303c966a5ac6':(.5,.3),'0677df5c0833a517':(.5,.5),'fe25b898ab818fa5':(.45,.5),'e4d68abd0c1a2c84':(.6,.5),'483cda6a77505e11':(.47,.5),'30addf94c6e85dfb':(.47,.5),'67f7a5369c6846af':(.7,.5),'0bd09b6952adb90c':(.45,.5),'4b6d3c391753e5ce':(.62,.5),'73d48bd12688acfe':(.5,.5),'40fdb252fc53cfa4':(.55,.65),'21ac75d9eb4e2193':(.35,.5),'7f6c8ee47df1d729':(.5,.5),'8a4bbe37ab2718d3':(.5,.5)}
def photo(i,p,k):
  fx,fy=FO[i];z=(1.04+.12*p) if k%2==0 else (1.16-.12*p)
  return cover(load(f'oi/t/{i}.jpg'),z,fx+(.05*(p-.5) if k%3==0 else 0),fy)
def page(path,y0,y1,p,z0=1,z1=1.06):
  i=load(path);s=W/i.shape[1];e=p*p*(3-2*p);y=(y0+(y1-y0)*e)*s;z=z0+(z1-z0)*p
  return cv2.warpAffine(i,np.float32([[s*z,0,540-540*z],[0,s*z,960-960*z-y*z]]),(W,H),flags=cv2.INTER_AREA,borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
LW=json.load(open('an/larg.json'));LX={}
FB=ImageFont.truetype('fonts/fallback.ttf',4*104)
ROND=set('OCSGQ');DIAG=set('AVTYXL')
def letter(ch):   # lettre Lexend ramenée à la largeur et à la graisse mesurées sur l'original (x4)
  if ch in LX: return LX[ch]
  a=Image.new('L',(1000,1000));d=ImageDraw.Draw(a)
  if ch in 'ÀÂÇÉÈÊÎÔÛ': d.text((300,662),ch.lower(),font=FB,fill=255,anchor='ls')   # accents : petite police de secours, comme l'original
  else: d.text((300,662-10),ch,font=F(4*105),fill=255,anchor='ls',stroke_width=10,stroke_fill=255)
  b=a.getbbox();g=np.asarray(a)[:,b[0]:b[2]]
  if ch.isalpha() and ch not in 'ÀÂÇÉÈÊÎÔÛ':
    w=LW.get(ch) or LW['O' if ch=='Q' else 'N']*{'Q':1,'D':1.0,'H':1.02,'L':.8,'V':1.16,'X':1.14,'Y':1.1,'J':.8,'K':1.05,'W':1.5}.get(ch,1)
    g=cv2.resize(g,(int(round(w*4)),1000),interpolation=cv2.INTER_AREA)
  LX[ch]=g;return g
def word(w):
  P=[];x=0
  for i,ch in enumerate(w):
    g=letter(ch)
    if i:
      q=w[i-1];x+=int(4*(8.3 if not({q,ch}&(ROND|DIAG)) else 5.2 if (q in ROND|DIAG and ch in ROND|DIAG) else 6.6))
    P.append((x,g));x+=g.shape[1]
  o=np.zeros((1000,x),np.uint8)
  for a,g in P:o[:,a:a+g.shape[1]]=np.maximum(o[:,a:a+g.shape[1]],g)
  k=.95*min(1,1000/(x/4));   # -5 % demandé
  o=cv2.resize(o,(int(x/4*k),int(250*k)),interpolation=cv2.INTER_AREA)
  r=np.zeros((260,W),np.uint8);x0=540-o.shape[1]//2;y0=int(132-(662-162)/4*k);y1=min(260,y0+o.shape[0]);r[y0:y1,x0:x0+o.shape[1]]=o[:y1-y0];return r
def fixe(p):
  if p not in PH: PH[p]=cv2.resize(cv2.imread(p),(W,H),interpolation=cv2.INTER_AREA).astype(np.float32)
  return PH[p].copy()
CAP={}
def caption(im,w):
  if w not in CAP:
    a=word(w)
    a=np.asarray(a,np.float32)/255;sh=cv2.GaussianBlur(np.roll(a,5,0),(0,0),7);CAP[w]=(a[...,None],np.clip(sh*1.1,0,.8)[...,None])
  a,sh=CAP[w];y=966-130;r=im[y:y+260];r=r*(1-sh);im[y:y+260]=r*(1-a)+255*a;return im
SH=tl['shots'];WD=tl['words']
from plans3d import M as M3
for i,x in M3.items():SH[i]=[SH[i][0],'3D:'+x]   # scènes 3D précalculées (d3/scene.html)
def trois(g,u):return cv2.imread(f'd3/out/{g}_{int(round(u*FPS)):04d}.jpg').astype(np.float32)
def frame(n):
  t=n/FPS+1e-6;k=max([i for i,(a,_) in enumerate(SH) if round(a*FPS)<=n] or [0]);a=SH[k][0];b=SH[k+1][0] if k+1<len(SH) else tl['dur'];u=t-a;p=min(1,max(0,u/(b-a)));s,_,g=SH[k][1].partition(':')
  if s=='3D':im=trois(g,n/FPS-round(a*FPS)/FPS)
  elif s=='A':im=shotA(p,u)
  elif s=='A2':im=shotA(p,u,170,175)
  elif s=='B':im=shotB(p,u,g)
  elif s=='CV':im=shotC(p,u,g,True)
  elif s in('C','C2'):im=shotC(p,u,g)
  elif s=='S':im=shotS(p,u)
  elif s=='L0':im=shotL(p,u,0)
  elif s=='L1':im=shotL(p,u,1)
  elif s=='P':im=photo(g,p,k)
  elif s=='N':im=cover(load(R+'anatomie.png'),1.25+.3*p,.5,.72)
  elif s in('R','W','W2'):im=fixe({'R':'an/site_routine.png','W':'an/site_taille.png','W2':'an/site_seances.png'}[s])   # vrais écrans du site, fixes
  w=[x for x in WD if round(x[0]*FPS)<=n]
  return np.clip(caption(im,w[-1][1].upper()),0,255).astype(np.uint8)
W2=(4300,4900)
if __name__=='__main__':
  if sys.argv[1]=='sheet':
    o=[]
    for i,(a,_) in enumerate(SH):
      b=SH[i+1][0] if i+1<len(SH) else tl['dur'];o.append(cv2.resize(frame(int((a+(b-a)*.6)*FPS)),(216,384),interpolation=cv2.INTER_AREA))
    while len(o)%9:o.append(o[0]*0)
    cv2.imwrite('an/sheet.png',np.vstack([np.hstack(o[i:i+9]) for i in range(0,len(o),9)]))
  else:
    j,J=int(sys.argv[1]),int(sys.argv[2]);a,b=N*j//J,N*(j+1)//J
    q=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r','30','-i','-','-c:v','libx264','-threads','1','-preset','veryfast','-crf','15','-pix_fmt','yuv420p',f'an/seg{j}.mp4'],stdin=subprocess.PIPE)
    for n in range(a,b): q.stdin.write(frame(n).tobytes())
    q.stdin.close();q.wait()
