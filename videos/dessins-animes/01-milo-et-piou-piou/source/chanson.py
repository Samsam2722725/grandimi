# Version retenue : python chanson.py psola -4 SORTIE 0.8 1
import onnx, numpy as np, onnxruntime as ort, os, re, json, soundfile as sf, pyworld as pw
from scipy.signal import butter, sosfilt, fftconvolve
from kokoro_onnx.tokenizer import Tokenizer
if not os.path.exists('k/kd.onnx'):
    m=onnx.load('k/kokoro.onnx'); m.graph.output.append(onnx.helper.make_tensor_value_info('/encoder/Clip_output_0',onnx.TensorProto.FLOAT,None)); onnx.save(m,'k/kd.onnx')
so=ort.SessionOptions();so.intra_op_num_threads=1;S=ort.InferenceSession('k/kd.onnx',so); V=np.load('k/voices.bin')['ff_siwis']; T=Tokenizer(); SR=24000; import sys; METH=sys.argv[1]; TR=int(sys.argv[2]); OUT=sys.argv[3]
L=["Hop, hop, hop, dans le jardin,","Milo saute avec ses copains !","Mais Piou-Piou, petit poussin,","a très peur de l'eau ce matin !",
"Ne pleure pas, petit Piou-Piou,","on est là, on pense à tout !","Une planche, un grand courage,","et voilà un beau passage !",
"Un pas, deux pas, tout doucement,","Piou-Piou avance en chantant !","Bravo Piou-Piou, tu l'as fait,","un arc-en-ciel apparaît !",
"Hop, hop, hop, main dans la main,","tous ensemble on va plus loin !","Quand on s'aide entre copains,","on n'a plus peur de rien !"]
M=[[60,64,67,67,69,67,64],[62,65,67,69,67,65,64,62],[69,69,67,64,65,64,60],[65,65,69,67,65,64,65,62],
[64,64,67,65,64,65,67],[69,69,72,71,69,67,69],[65,65,69,67,65,67,69],[67,67,71,69,67,69,67],
[60,62,64,64,65,64,62,64],[65,65,64,65,67,69,67],[69,69,72,69,67,69,71],[72,71,69,67,69,71,72],
[60,64,67,67,69,67,64],[62,65,67,69,67,65,67],[69,69,67,65,64,65,67],[67,69,71,69,67,72]]
CH=['C','G','Am','F','C','F','F','G','C','F','F','G','C','G','F','C']
N={'C':[60,64,67],'G':[59,62,67],'Am':[57,60,64],'F':[57,60,65]}
BPM=96; B=60/BPM; BAR=4*B; TOT=40.0; hz=lambda n:440*2**((n-69)/12)
VOW='aeiouyøœəɛɔɑ'
def tts(p):
    t=T.tokenize(p); s=V[len(t)].reshape(1,256).astype(np.float32)
    a,d=S.run(None,{'tokens':[[0,*t,0]],'style':s,'speed':np.array([float(sys.argv[4])],np.float32)}); return a.squeeze().astype(np.float64),d.squeeze()
voix=np.zeros(int((TOT+1)*SR)); choeur=np.zeros_like(voix); info=[]
def psola(a,As,Ds,notes,ons):
    import parselmouth as pm; from parselmouth.praat import call
    a=np.concatenate([a,np.zeros(int(.3*SR))]); snd=pm.Sound(a,SR); mp=call(snd,'To Manipulation',.005,90,500)
    dt=call('Create DurationTier','d',0,snd.duration); call(dt,'Add point',max(As[0]-.0005,.0001),1.0)
    for i in range(len(As)-1):
        r=(Ds[i+1]-Ds[i])/max(As[i+1]-As[i],1e-3); call(dt,'Add point',As[i]+.0002,r); call(dt,'Add point',As[i+1]-.0002,r)
    call(dt,'Add point',As[-1]+.0005,1.0)
    pt=call('Create PitchTier','p',0,snd.duration); td=np.arange(Ds[0],Ds[-1],.005)
    mid=np.array([notes[max(0,np.searchsorted(ons,t+.02,side='right')-1)] for t in td],float)
    ker=np.hanning(13);ker/=ker.sum(); mid=np.convolve(np.pad(mid,6,mode='edge'),ker,'valid')
    last=np.array([t-ons[max(0,np.searchsorted(ons,t,side='right')-1)] for t in td]); mid+=.18*np.clip((last-.18)/.2,0,1)*np.sin(2*np.pi*5.4*td)
    ts=np.interp(td,Ds,As)
    for t,m in zip(ts,mid): call(pt,'Add point',float(t),float(hz(m)))
    call([pt,mp],'Replace pitch tier'); call([dt,mp],'Replace duration tier')
    y=call(mp,'Get resynthesis (overlap-add)').values[0]; o=int(As[0]*SR); return y[o:o+int((Ds[-1]-Ds[0])*SR)]
def sing(a,anch_src,anch_dst,notes,ons,form):
    notes=[n+TR for n in notes]
    if METH=='psola': return psola(a,anch_src,anch_dst,notes,ons)
    f0,tt=pw.harvest(a,SR,frame_period=5); sp=pw.cheaptrick(a,f0,tt,SR); ap=pw.d4c(a,f0,tt,SR)
    n=int((anch_dst[-1]-anch_dst[0])/.005); td=anch_dst[0]+np.arange(n)*.005
    idx=np.clip(np.interp(td,anch_dst,anch_src)/.005,0,len(f0)-1); i=np.round(idx).astype(int)
    ii=np.floor(idx).astype(int); w=(idx-ii)[:,None]; jj=np.minimum(ii+1,len(f0)-1)
    sp2=np.exp((1-w)*np.log(sp[ii])+w*np.log(sp[jj])); ap2=(1-w)*ap[ii]+w*ap[jj]
    k=np.arange(sp.shape[1]); src=np.clip(k/form,0,sp.shape[1]-1); fl=np.floor(src).astype(int); fr=src-fl; ce=np.minimum(fl+1,sp.shape[1]-1)
    sp2=sp2[:,fl]*(1-fr)+sp2[:,ce]*fr
    mid=np.array([notes[max(0,np.searchsorted(ons,t+.02,side='right')-1)] for t in td],float)
    ker=np.hanning(13);ker/=ker.sum(); mid=np.convolve(np.pad(mid,6,mode='edge'),ker,'valid')
    last=np.array([t-ons[max(0,np.searchsorted(ons,t,side='right')-1)] for t in td])
    vib=.22*np.clip((last-.18)/.2,0,1)*np.sin(2*np.pi*5.6*td)
    f=hz(mid+vib)*(f0[i]>0)
    y=pw.synthesize(f.copy(order='C'),sp2.copy(order='C'),np.clip(ap2,0,1).copy(order='C'),SR,5); return y
def ligne(b):
    txt,mel=L[b],M[b];res=[]
    p=T.phonemize(txt,'fr-fr').replace('ɑ̃tʁ ','ɑ̃tʁə ').replace('dusm','dusəm').replace('yn pl','ynə pl'); a,d=tts(p); toks=[c for c in p if c in T.vocab]
    os.makedirs('k/raw',exist_ok=True); sf.write(f'k/raw/{sys.argv[4]}_{b}.wav',a,SR)
    e=np.concatenate([[0],np.cumsum(d)])*600/SR; st=e[1:1+len(toks)]; en=e[2:2+len(toks)]
    v=[]; 
    for i,c in enumerate(toks):
        if c in VOW: v.append(i)
    info=[];info.append((txt,p,len(v),len(mel)))
    if len(v)!=len(mel): print('!!',txt,p,len(v),len(mel)); return [],info
    n=len(mel); pos=np.arange(n)*.5
    if n==8: pos=np.arange(8)*.5-.5 if b not in(1,) else np.arange(8)*.5
    if n==6: pos=np.array([0,.5,1,1.5,2,3.0])
    on=b*BAR+pos*B
    if b==0 or on[0]<.1: on=on+(.12 if b==0 else 0)
    A=[];D=[]
    for j,i in enumerate(v):
        k=i
        while k-1>=0 and toks[k-1] not in VOW and toks[k-1] not in ' ,.!?;:' and toks[k-1] not in '̃': k-=1
        cs=st[k]; vs=st[i]; dc=min(vs-cs,.16)
        if j and D and on[j]-dc<=D[-1]+.05: dc=max(.02,on[j]-D[-1]-.05)
        if vs>cs+.004: A.append(cs);D.append(on[j]-dc)
        A.append(vs);D.append(on[j])
    last=[i for i,c in enumerate(toks) if c not in ' ,.!?;:'][-1]
    A.append(max(en[last],A[-1]+.08)); fin=b*BAR+(3.35 if n!=8 else (3.2 if b!=1 else 3.95))*B; fin=max(fin,on[-1]+.3)
    if b==15: fin=b*BAR+3.7*B
    D.append(fin); A.append(A[-1]+.1);D.append(fin+.1)
    A=np.array(A);D=np.array(D)
    for buf,form,tr,g,layer in((0,1.0,0,1,0),(1,1.0,-5 if CH[b]!='F' else -3,.16,2)):
        if layer: continue
        if layer==2: 
            sc=[n for n in range(48,84) if n%12 in(0,2,4,5,7,9,11)]
            nn=[sc[sc.index(x)-2] for x in mel]
        else: nn=mel
        y=sing(a,A,D,nn,on,form); y/=np.sqrt(np.mean(y**2))+1e-9
        o=int((D[0]+(.018 if layer==1 else .01 if layer else 0))*SR); fd=int(.02*SR); y[:fd]*=np.linspace(0,1,fd); y[-fd*3:]*=np.linspace(1,0,fd*3)
        if o<0:y=y[-o:];o=0
        res.append((buf,o,.1*g*y))
    return res,info
from multiprocessing import get_context
with get_context('fork').Pool(4) as P_: R=P_.map(ligne,range(16),1)
for r,i in R:
    info+=i
    for bf,o,y in r:
        z=(voix,choeur)[bf]; q=min(len(y),len(z)-o); z[o:o+q]+=y[:q]
for x in info: print(x)
# instruments
rng=np.random.default_rng(3); mus=np.zeros((2,len(voix)))
def put(x,t,g,pan=.5):
    o=int(t*SR); q=min(len(x),mus.shape[1]-o)
    if q>0: mus[0,o:o+q]+=x[:q]*g*np.cos(pan*np.pi/2)*1.41; mus[1,o:o+q]+=x[:q]*g*np.sin(pan*np.pi/2)*1.41
def uke(n,dur=.9):
    P=SR/hz(n);p=int(P);x=rng.uniform(-1,1,p);x=np.convolve(x,np.ones(3)/3,'same');o=np.zeros(int(dur*SR));o[:p]=x
    for s in range(p,len(o),p):
        e=min(s+p,len(o)); prev=o[s-p:s]; r=np.roll(prev,1); o[s:e]=(.996*(.5*prev+.5*r))[:e-s]
    return o*np.exp(-np.arange(len(o))/SR*3)
def xyl(n):
    t=np.arange(int(.7*SR))/SR;f=hz(n);return (np.sin(2*np.pi*f*t)*np.exp(-t*7)+.35*np.sin(2*np.pi*f*3.9*t)*np.exp(-t*22))*np.minimum(1,t/.002)
def bass(n,d=.5):
    t=np.arange(int(d*SR))/SR;f=hz(n);return (np.sin(2*np.pi*f*t)+.25*np.sin(4*np.pi*f*t))*np.exp(-t*4)*np.minimum(1,t/.006)
def noise(d,lo,hi,dec):
    x=rng.normal(size=int(d*SR)); return sosfilt(butter(2,[lo,hi],'band',fs=SR,output='sos'),x)*np.exp(-np.arange(len(x))/SR*dec)
for b in range(16):
    c=N[CH[b]]; t0=b*BAR; soft=b in(2,3,4)
    for k,(p,up) in enumerate([(0,0),(1,0),(1.5,1),(2.5,1),(3,0),(3.5,1)]):
        nn=[c[0]+0,c[1],c[2],c[0]+12]; nn=nn[::-1] if up else nn
        for j,n in enumerate(nn): put(uke(n+TR),t0+p*B+j*.012,.10*(.65 if soft else 1)*(.7 if up else 1),.35)
    root=c[0] if CH[b]!='G' else 55; root={'C':48,'G':43,'Am':45,'F':41}[CH[b]]
    put(bass(root+TR),t0,.20); put(bass(root+7+TR),t0+2*B,.16)
    for p in(1,3):
        if not soft: 
            for r in range(3): put(noise(.12,900,4500,38),t0+p*B+r*.009,.10,.4+.1*r)
    for p in np.arange(0,4,.5): put(noise(.05,5000,10500,70),t0+p*B,.035 if p%1 else .05,.7)
    fill={0:[(3.5,67)],1:[(3,71),(3.5,74)],2:[(3,76),(3.5,72)],3:[(3,77),(3.5,74)]}.get(b%4,[])
    top=[c[i%3]+12*(1+(i//3)) for i in (0,1,2,3)]
    for i,n in enumerate(top): put(xyl(n+12+TR),t0+(2.5+i*.375)*B if b%2 else t0+(3+i*.25)*B,.055,.72)
for i,n in enumerate([72,76,79,84]): put(xyl(n+12+TR),15*BAR+3*B+i*.07,.09,.6)
t=np.arange(int(.32*SR))/SR; ir=rng.normal(size=(2,len(t)))*np.exp(-t*16); ir/=np.sqrt((ir**2).sum(1,keepdims=True))
hp=butter(2,130,'high',fs=SR,output='sos'); v=sosfilt(hp,voix)+sosfilt(hp,choeur)
v*=1.5
def pic(x,f,g,q):
    from scipy.signal import lfilter
    A=10**(g/40);w=2*np.pi*f/SR;al=np.sin(w)/(2*q);b=[1+al*A,-2*np.cos(w),1-al*A];a=[1+al/A,-2*np.cos(w),1-al/A];return lfilter(np.array(b)/a[0],np.array(a)/a[0],x)
if int(sys.argv[5]): v=pic(pic(pic(v,380,-3,.9),2800,6,.7),4500,4,.8)
mix=np.stack([v+.07*fftconvolve(v,ir[c])[:len(v)] for c in(0,1)])
np.save(OUT+'_mus.npy',mus); mus2=mus*1.9
def out(x,f):
    x=x[:,:int(TOT*SR)].copy(); k=int(.35*SR); x[:,-k:]*=np.linspace(1,0,k); x*=.89/np.abs(x).max(); sf.write(f,x.T,SR)
out(mix+mus2,OUT+'_chanson.wav'); out(mix,OUT+'_voix.wav')
