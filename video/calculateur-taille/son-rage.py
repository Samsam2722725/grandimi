import numpy as np,soundfile as sf
sr=44100;N=int(sr*9.9333);rg=np.random.default_rng(5);out=np.zeros(N)
def add(x,t,g=1):
    i=int(t*sr);n=min(len(x),N-i);out[i:i+n]+=x[:n]*g
def lp(x,f):
    F=np.fft.rfft(x);q=np.fft.rfftfreq(len(x),1/sr);return np.fft.irfft(F/(1+(q/f)**4),len(x))
def hp(x,f): return x-lp(x,f)
T=lambda d:np.arange(int(sr*d))/sr
def coup(p=1):
    t=T(.5);b=np.sin(2*np.pi*(62*t+38*(1-np.exp(-t*30))/30*1.6))*np.exp(-t*13);b=np.tanh(2.2*b)
    c=lp(rg.standard_normal(len(t)),1500)*np.exp(-t*55)*1.6
    m=sum(np.sin(2*np.pi*f*t+rg.random()*6)*np.exp(-t*d) for f,d in((182,24),(311,34),(447,42)))*.22
    r=np.zeros(len(t))
    for k in range(16):                       # touches du clavier qui sautent
        u=int(sr*(.07+rg.random()*.26));l=int(sr*.012);n=rg.standard_normal(l)*np.exp(-np.arange(l)/sr*420);r[u:u+l]+=n*(.25+.4*rg.random())
    return p*(.95*b+.55*c+m+.42*hp(r,1800))
def boum(d=1.3):
    t=T(d);x=np.sin(2*np.pi*(48*t+22*(1-np.exp(-t*9))/9))*np.exp(-t*3.2);return np.tanh(3*x)*.9+lp(rg.standard_normal(len(t)),500)*np.exp(-t*9)*.5
add(lp(np.cumsum(rg.standard_normal(N))*.002-0,900)*0,0)
out+=hp(lp(rg.standard_normal(N),700),70)*.012
add(boum(),1.12,.62)
t=T(.36);add(lp(rg.standard_normal(len(t)),2600)*np.sin(np.pi*t/.36)**2,1.72,.16)
for d,g in((2.13,.5),(2.2,.32),(2.25,.2)):
    t=T(.12);add(sum(np.sin(2*np.pi*f*t)*np.exp(-t*60) for f in(1900,2750,4100))*.4+hp(rg.standard_normal(len(t)),2500)*np.exp(-t*140)*.5,d,g)
t=T(.75);k=t/.75;gr=lp(np.sign(np.sin(2*np.pi*(38*t+16*t*t)))*rg.uniform(.6,1,len(t)),420);add(gr*k**2,3.05,.22)
for i,c in enumerate((3.8,4.45,4.95,5.35,5.7,6.0)):add(coup(),c,.72+.05*i)
t=T(1.35);e=np.minimum(1,t/.18)*np.minimum(1,(1.35-t)/.12);f=1500+900*np.minimum(1,t/.7)+45*np.sin(2*np.pi*11*t);ph=2*np.pi*np.cumsum(f)/sr   # bouilloire
add((np.sin(ph)*.5+.22*np.sin(2*ph)+hp(rg.standard_normal(len(t)),3000)*.16)*e,6.12,.34)
for c in(7.5,7.68,7.86,8.04,8.22,8.4,8.58,8.76,8.94):add(coup(),c,.66)
add(coup(1.1),9.38,.95);add(boum(.55),9.38,.55)
out=np.tanh(out*1.15);out*=.9/abs(out).max();f=int(.02*sr);out[-f:]*=np.linspace(1,0,f);out[:200]*=np.linspace(0,1,200)
sf.write('rv/son2.wav',np.stack([out,out],1),sr)
