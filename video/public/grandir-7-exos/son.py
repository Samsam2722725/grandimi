"""Musique et bruitages d'origine, calés sur film.js (128 BPM). python son.py sortie.wav"""
import sys, numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
SR=48000; B=60/128; FIN=154; N=int((FIN*B)*SR); rng=np.random.default_rng(4)
mus=np.zeros((N+SR*3,2)); bas=np.zeros_like(mus); bat=np.zeros_like(mus); fx=np.zeros_like(mus)
hz=lambda m:440*2**((m-69)/12)
def T(d): return np.arange(int(d*SR))/SR
def filt(x,f,t='low',o=2): return sosfilt(butter(o,f,t,fs=SR,output='sos'),x,axis=0)
def pose(dst,t,x,g=1,p=0):
    i=int(t*SR)
    if i<0 or i>=len(dst): return
    x=x[:len(dst)-i]; dst[i:i+len(x),0]+=x*g*np.cos((p+1)*np.pi/4)*1.2; dst[i:i+len(x),1]+=x*g*np.sin((p+1)*np.pi/4)*1.2
def saw(f,t,n=9): return sum(np.sin(2*np.pi*f*k*t+k*.3)/k for k in range(1,n) if f*k<SR/2.3)
# instruments
def kick():
    t=T(.32); return np.tanh(2.2*np.sin(2*np.pi*(46*t+ (150-46)*.028*(1-np.exp(-t/.028))))*np.exp(-t/.11))
def clap():
    t=T(.22); n=filt(rng.standard_normal(len(t)),[900,6500],'band'); e=np.exp(-t/.055)+.7*np.exp(-np.abs(t-.012)/.004)+.6*np.exp(-np.abs(t-.024)/.004); return n*e*.6
def hat(d=.03):
    t=T(d*5); return filt(rng.standard_normal(len(t)),7500,'high')*np.exp(-t/d)*.5
def basse(m,d):
    t=T(d); f=hz(m); x=np.tanh(1.6*(np.sin(2*np.pi*f*t)+.45*saw(f,t,7)))*np.minimum(1,t/.004)*np.minimum(1,(d-t)/.02); return filt(x,900)
def pluck(m,d=.5,br=1):
    t=T(d); f=hz(m); return (saw(f,t,10)*np.exp(-t/(.07*br))+.6*np.sin(2*np.pi*f*t)*np.exp(-t/.16))*np.minimum(1,t/.002)*.5
def cloche(m,d=1.1):
    t=T(d); f=hz(m); return (np.sin(2*np.pi*f*t)+.45*np.sin(2*np.pi*f*2.01*t)*np.exp(-t/.2)+.25*np.sin(2*np.pi*f*4.1*t)*np.exp(-t/.07))*np.exp(-t/.33)*np.minimum(1,t/.002)*.5
def nappe(ms,d):
    t=T(d+.2); x=0
    for m in ms:
        for c in (-.07,.06): x=x+saw(hz(m+c),t,7)
    return filt(x,1500)*np.minimum(1,t/.05)*np.clip((d+.2-t)/.2,0,1)*.1
K,C=kick(),clap()
ACC=[(41,[65,68,72]),(37,[65,68,73]),(44,[63,68,72]),(39,[63,67,70])]   # fa m, ré b, la b, mi b
MEL=[[(0,77),(.75,75),(1.5,72),(2.5,68),(3,70),(3.5,72)],[(0,73),(1,72),(1.5,68),(2.5,65),(3.5,68)],[(0,72),(.75,75),(1.5,80),(2.5,79),(3,75)],[(0,75),(.5,74),(1,75),(2,70),(3,67),(3.5,70)]]
def section(b):
    if b<16: return 'intro'
    if 72<=b<108: return 'calme2'
    if 108<=b<113: return 'doux'
    if 113<=b<118: return 'dodo'
    if 118<=b<131: return 'monte'
    return 'plein'
side=np.ones(len(mus))
for b in range(FIN):
    t=b*B; s=section(b); bar=(b//4)%4; f,ac=ACC[bar]
    if s not in('dodo','doux') and not (s=='intro' and b%2 and b<10) and b not in(130,):
        pose(bat,t,K,.95 if s!='monte' else .7); i=int(t*SR); e=np.minimum(1,.35+np.arange(int(.2*SR))/(.2*SR)*.65); side[i:i+len(e)]=np.minimum(side[i:i+len(e)],e[:len(side)-i])
    if s in('plein','calme2') and b%2: pose(bat,t,C,.5)
    if s in('plein','calme2','monte') : pose(bat,t+B/2,hat(.028),.34,.2)
    if s=='plein':
        for q in(.25,.75): pose(bat,t+q*B,hat(.012),.16,-.3)
    if s not in('dodo','doux'):
        for q in ([0,.5] if s!='plein' else [0,.5,.75]): pose(bas,t+q*B,basse(f-(0 if q!=.75 else -12),B*(.42 if q!=.75 else .2)),.42)
    if b%4==0: pose(mus,t,nappe(ac,4*B if s!='monte' else 4*B),.5 if s in('dodo','doux') else .36)
    for q in range(4 if s in('plein','monte') else 2):
        d=1/(4 if s in('plein','monte') else 2); m=ac[(b*4+q*(1 if d==.25 else 2))%3]+(12 if (q+b)%3==0 else 0)
        pose(mus,t+q*d*B,cloche(m+12,.8) if s in('dodo','doux') else pluck(m),.13 if s!='plein' else .17,.45*(-1)**q)
    if s in('plein','calme2') and b%4==0:
        for q,m in MEL[bar]:
            if b+q<FIN: pose(mus,(b+q)*B,pluck(m,.7,2)+.5*cloche(m+12,.7),.21 if s=='plein' else .13,-.1)
    if s in('dodo','doux') and b%4==0:
        for q,m in MEL[bar][::2]: pose(mus,(b+q)*B,cloche(m,1.4),.22)
# roulements et montées
for b0,n in((14,8),(129,8)):
    for k in range(n): pose(bat,(b0+k*(2/n))*B,C,.12+.3*k/n)
def montee(d):
    t=T(d); x=rng.standard_normal(len(t)); o=np.zeros_like(x); 
    for i in range(12): a,z=int(i*len(x)/12),int((i+1)*len(x)/12); o[a:z]=filt(x[a:z],[300+i*330,900+i*620],'band')
    return o*(t/d)**2
pose(fx,14*B,montee(2*B),.3); pose(fx,127*B,montee(4*B),.3)
def souffle(d=.3,f=1400):
    t=T(d); return filt(rng.standard_normal(len(t)),[f*.4,f*2],'band')*np.sin(np.pi*t/d)**2
def boum():
    t=T(1.1); return np.sin(2*np.pi*(38*t+60*.05*(1-np.exp(-t/.05))))*np.exp(-t/.3)+.25*filt(rng.standard_normal(len(t)),3000,'high')*np.exp(-t/.35)
for b in(16,131): pose(fx,b*B,boum(),.5)
# bruitages
def pop(f=520,d=.09):
    t=T(d); return np.sin(2*np.pi*(f*t+f*1.2*t*t/d*.5))*np.exp(-t/(d*.35))
def ding(m=84): return cloche(m,.9)+.5*cloche(m+7,.9)
def cui(n=2):
    o=np.zeros(int((n*.11+.1)*SR))
    for k in range(n):
        t=T(.085); f=3000+rng.uniform(-200,500); x=np.sin(2*np.pi*(f*t+900*np.sin(np.pi*t/.085)*.02))*np.sin(np.pi*t/.085); i=int(k*.11*SR); o[i:i+len(x)]+=x
    return o
def glisse(f0,f1,d): 
    t=T(d); f=f0*(f1/f0)**(t/d); return np.sin(2*np.pi*np.cumsum(f)/SR+.5*np.sin(2*np.pi*7*t))*np.minimum(1,t/.02)*np.clip((d-t)/.05,0,1)
def miaou():
    t=T(.55); u=t/.55; f=520+330*np.sin(np.pi*u**.7)-90*u; ph=2*np.pi*np.cumsum(f)/SR; x=sum(np.sin(k*ph)/k**(.7+1.2*abs(u-.45)) for k in range(1,9)); return filt(x,[600,3200],'band')*np.sin(np.pi*u)**.6*.5
def tic(f=2300): t=T(.03); return np.sin(2*np.pi*f*t)*np.exp(-t/.006)
def pouf(): t=T(.16); return (np.sin(2*np.pi*(80*t+90*.02*(1-np.exp(-t/.02))))+.4*filt(rng.standard_normal(len(t)),1800))*np.exp(-t/.045)
def eau(): 
    t=T(.12); f0=rng.uniform(500,900); return np.sin(2*np.pi*(f0*t+f0*3*t*t))*np.exp(-t/.03)
def scintille(): 
    o=np.zeros(int(1.3*SR))
    for k in range(9): x=cloche(84+[0,3,7,10,12,15,19,22,24][k],.5); i=int(k*.055*SR); o[i:i+len(x)]+=x[:len(o)-i]*.6
    return o
P=lambda t,x,g,p=0: pose(fx,t,x,g,p)
CUTS=[4.5,7.25,10.25,14,16,19,23,27,28.75,32,36,40,44,52,56,60,64,68,72,76,80,84,88,92,96,100,104,108,111,118,122,124.25,126.5,131,133.25,136,148,151]
for b in CUTS: P(b*B,pop(430),.2)
for b in(16,32,44,60,72,111,122,136,148): P(b*B-.12,souffle(.28),.2)
for b in(4.5,10.25,19,23,32,44,52,60,64,72,76,88,92,100,104,111,118,124.25,133.25,136,148,151): P((b+1)*B,pop(640),.2)
for b in(19,32,44,60,72,88,100): P(b*B+.05,ding(84),.28)
P(.5,cui(2),.12,-.4); P(1.24,pop(300,.16),.3)
for k in range(16): P(4.5*B+k*.17,tic(2300 if k%2 else 1900),.12)
for t in(.45,.95,1.42): P(10.25*B+t+.1,glisse(260,120,.16),.22); P(10.25*B+t+.16,pouf(),.35)
for k in range(9): P(10.25*B+.6+k*.12,eau(),.09,rng.uniform(-.6,.6))
P(14*B,pouf(),.6); P(27*B+.25,cui(3),.14,.4); P(28.75*B+.05,glisse(500,1150,.22),.12); P(28.75*B+.3,cui(2),.12,.4)
for b0,b1 in((32,36),(36,40),(40,44)):
    for k in range(-1,int((b1-b0))+1):
        t=b0*B+(k+.62)*B-.1
        if b0*B<=t<b1*B: P(t,pouf(),.38); P(t+.17,glisse(230,430,.12),.09)
for b in(40,41.5,43): P(b*B,cui(1),.1,.4)
P(56*B+.2,cui(3),.13,-.4); P(56*B+1.2,cui(2),.12,-.4); P(68*B+1.0,ding(88),.18); P(68*B+.2,cui(2),.1,.4)
P(72*B+.75,miaou(),.24,.3); P(80*B+1.1,miaou(),.14,.2)
P(84*B+.25,cui(2),.1); P(84*B+1.26,glisse(420,1300,.3),.17); P(84*B+1.4,cui(3),.13)
P(96*B+.3,filt(rng.standard_normal(int(1.0*SR)),260)*np.hanning(int(1.0*SR)),.5); P(96*B+1.36,pouf(),.75); P(96*B+1.45,cui(2),.12,-.4)
P(104*B+.12,glisse(300,620,.7),.09); P(108*B+.7,miaou()*.7,.1,.2)
P(113.5*B,tic(1200),.5); P(113.5*B+.03,tic(700),.4)
for k in range(3): 
    t=T(.8); P(113.5*B+.45+k*.72,filt(rng.standard_normal(len(t)),[150,520],'band')*np.sin(np.pi*t/.8)**2*(1+.6*np.sin(2*np.pi*26*t)),.6)
for k in range(12): P(118*B+.15+k*.13,eau(),.1,rng.uniform(-.6,.6))
P(118*B+.1,glisse(180,420,1.4),.07)
for k in range(9): P(122*B+.15+k*.08,tic(1500+k*110),.13)
P(124.25*B,ding(86),.26)
for k,t in enumerate((.42,.72,1.0,1.28)): P(126.5*B+t,pop(380+k*90,.13),.34); P(126.5*B+t+.03,cui(1),.08)
P(126.5*B+1.55,glisse(260,1500,.5),.2); P(131*B,scintille(),.22); P(133.25*B+.1,cui(2),.1)
P(136*B+.15,glisse(300,700,.5)*.4,.1)
for k in range(12): P(136*B+.2+k*.065,tic(1700+k*70),.1)
P(136*B+1.2,ding(89),.45); P(148*B+.42,pop(500,.12),.32); P(148*B+.6,cui(1),.1,.3); P(151*B+.3,cui(2),.12,.3)
# mixage
mus=filt(mus,170,'high'); a,b=int(113*B*SR),int(118*B*SR); mus[a:b]=filt(mus[a:b],2600)
i0=int(14.6*B*SR); mus[:i0]=filt(mus[:i0],3200)
ir=rng.standard_normal((int(.9*SR),2))*np.exp(-np.arange(int(.9*SR))/SR/.22)[:,None]; ir=filt(ir,5000)/18
rev=np.stack([fftconvolve(mus[:,k]+.6*fx[:,k],ir[:,k])[:len(mus)] for k in(0,1)],1)
hb=filt(bat,500,'high')
x=(mus*1.75+1.5*filt(mus,1100,'high')+rev*.5)*side[:,None]**.8+bas*side[:,None]*.62+.5*filt(bas,300,'high')*side[:,None]+bat*.5+hb*1.5+fx*1.5
x+=.55*filt(x,900,'high',1)+.9*filt(x,3500,'high',1)
x=x[:N]; x[-int(.012*SR):]*=np.linspace(1,0,int(.012*SR))[:,None]; x=np.tanh(x/np.percentile(np.abs(x),99.6)*.95)*.89
import soundfile; soundfile.write(sys.argv[1],x,SR)
