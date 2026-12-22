import sys;sys.path.insert(0,'.')
from te2 import T
from script import P
import soundfile as sf,numpy as np,json,unicodedata,re,difflib
n=lambda s:re.sub('[^a-z0-9]','',unicodedata.normalize('NFD',s.lower().replace('œ','oe')).encode('ascii','ignore').decode())
SP={'1':'un','3':'3','8h':'8heures','5cm':'5cm','casium':'calcium',"s'armé":'sarmer',"c'est-ce":'cestce'}
WS=[];SH={}
for t,d,s in P:
  for q,w in enumerate(d.split()):
    if q in s:SH[len(WS)]=s[q]
    WS.append(w)
ref='';st=[]
for w in WS:st.append(len(ref));ref+=SP.get(w,n(w))
hyp='';ht=[]
for x,y in[(0,3.3),(3.4,8.3),(8.3,19.4),(19.4,23.6),(23.5,29.7),(34.65,38.6),(38.9,41.2),(41,43.85),(43.8,50),(50,56.4),(56.5,60),(59.35,63.24)]:
  _,tk=T(x,y);lo=max(x,ht[-1] if ht else 0)
  for k,t in tk:
    if t<lo-.05: continue
    for c in n(k):hyp+=c;ht.append(t)
mp={}
for m in difflib.SequenceMatcher(None,ref,hyp,autojunk=False).get_matching_blocks():
  for q in range(m.size):mp[m.a+q]=ht[m.b+q]
xs=sorted(mp);tt=np.interp(st,xs,[mp[x] for x in xs])
def man(seq,ts):
  L=[w for w in WS]
  for i in range(len(L)):
    if L[i:i+len(seq)]==seq: tt[i:i+len(seq)]=ts;return
  raise SystemExit(seq)
man("les gars je sais que c'est c'est redondant c'est euh boire du lait c'est c'est comme boire de l'eau les gars faut faut boire tout".split(),[38.92,39.05,39.34,39.5,39.7,39.86,40.12,40.4,41.2,41.4,41.98,42.16,42.36,42.66,42.92,43.08,43.25,43.53,43.62,44.26,44.36,44.62,44.93,45.15,45.55])
man("du produit laitier c'est c'est c'est c'est tout simple hein mais c'est le calcium".split(),[56.55,56.7,57.02,57.7,57.95,58.15,58.45,58.62,58.84,59.16,59.42,59.58,59.74,59.88])
tt=np.maximum.accumulate(tt)
a,sr=sf.read('an/eleven.wav',dtype='float32')
keep=np.ones(len(a),bool);keep[int(29.66*sr):int(34.662*sr)]=False
e=np.convolve(np.abs(a),np.ones(600)/600,'same')<.006;run=0;lim=int(.17*sr)
for j,q in enumerate(e):
  run=run+1 if q else 0
  if run>lim:keep[j]=False
c=np.cumsum(keep)/sr;b=a[keep]
f=int(.006*sr);edge=np.where(np.diff(keep.astype(int))==1)[0]
for j in edge:
  k=int(c[j]*sr);b[max(0,k-f):k]*=np.linspace(1,0,min(f,k));b[k:k+f]*=np.linspace(0,1,len(b[k:k+f]))
k0,k1=int(c[int(34.663*sr)]*sr)-1,int(c[int(34.765*sr)]*sr);b[k0-1:k1]=0;b[k1:k1+f]*=np.linspace(0,1,f)   # reste du « que » coupé
off=c[max(0,int((tt[0])*sr))] if tt[0]>0 else 0
W=[(float(c[min(len(c)-1,int(max(t,0)*sr))]),w) for t,w in zip(tt,WS)];W[0]=(0.,W[0][1])
for i in range(1,len(W)):W[i]=(max(W[i][0],W[i-1][0]+.07),W[i][1])
S=[(W[i][0],s) for i,s in sorted(SH.items())];T_=len(b)/sr
sf.write('an/voix.wav',b,sr);json.dump({'words':W,'shots':S,'dur':T_},open('an/tl.json','w'))
print('calage',round(len(mp)/len(ref),2),'duree',round(T_,2));print(' '.join(f'{w}@{t:.2f}' for t,w in W))
d=np.diff([x for x,_ in S]+[T_]);print(np.round(d,1),'mediane',np.median(d))
