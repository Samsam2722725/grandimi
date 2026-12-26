# Bas du corps : le fauteuil rouge est retiré et le maillot est prolongé jusqu'en bas (le fond vert l'avait mangé).
import cv2,numpy as np,os,sys
from scipy.ndimage import gaussian_filter1d as G,median_filter as MF
B=508;ici=os.path.dirname(os.path.abspath(__file__));RNG=np.random.default_rng(3);GR=cv2.GaussianBlur(RNG.normal(0,1,(576,1024)).astype(np.float32),(0,0),.8)*3.2
def base(i):
    d=np.load(f'{ici}/pp/{i:04d}.npz');f=d['f'].astype(np.float32);n=d['n'].copy();f[503:]=f[502];n[503:B]=n[502];n[B:]=0;return f,n
def clair(f,n):
    b,v,r=f[...,0],f[...,1],f[...,2];c=((np.minimum(np.minimum(b,v),r)>62)&(np.abs(r-b)<48)&(n>0)).astype(np.uint8);c=cv2.morphologyEx(c,cv2.MORPH_OPEN,np.ones((5,5),np.uint8));K,L,S,_=cv2.connectedComponentsWithStats(c);return (L==1+np.argmax(S[1:,4])).astype(np.uint8)
def mesure(i):
    f,n=base(i);c=clair(f,n);k,l,s,_=cv2.connectedComponentsWithStats((1-n[:B]).astype(np.uint8),connectivity=4);ya=None
    for j in range(1,k):
        x,y,w,h,a=s[j]
        if 380<y<484 and a>120 and 150<x<330 and (l[495:B]==j).any() and l[B-1,0]!=j and (ya is None or a>ya[1]):ya=(y,a)
    R=range(ya[0]+9,min(ya[0]+18,500)) if ya else range(440,460);q=[np.where(c[y])[0][0] for y in R if c[y].any()]
    return float(np.median(q)) if q else np.nan
def cotes():
    p=f'{ici}/cotes.npy'
    if os.path.exists(p):return np.load(p)
    from multiprocessing import Pool
    with Pool(4) as q:v=np.array(q.map(mesure,range(37,363),chunksize=8))
    x=np.arange(len(v));g=np.isfinite(v);v=np.interp(x,x[g],v[g]);v=G(MF(v,7),1.0);np.save(p,v);return v
def refait(i,S):
    f,n=base(i);S=int(round(S));b,v,r=f[...,0],f[...,1],f[...,2];X=np.arange(1024)
    red=(r>1.42*np.maximum(b,v))&(r>45)&((X<S+95)&(X>=S-(45 if 255<=i<=337 else 8 if i>337 else 20)))[None]&(np.arange(576)>(425 if 255<=i<=345 else 400))[:,None];red=cv2.dilate(red.astype(np.uint8),np.ones((3,3),np.uint8));ok=(n>0)&(red==0)
    hem=np.full(1024,B)
    for x in range(S,731):
        if not ok[430:470,x].any():continue
        y=430+int(np.argmax(ok[430:470,x]));z=np.where(~ok[y:B,x])[0];hem[x]=y+z[0] if len(z) else B
    # partie gauche : de S jusqu'au premier endroit où le maillot touche vraiment le bas
    e=S
    while e<650 and (hem[e:e+10]<B-1).any():e+=1
    h=hem.astype(float);w=e-S;q=np.zeros(1024,bool);q[S:e]=1
    for a in np.split(np.arange(e,731),np.where(np.diff((hem[e:731]<B-1).astype(int))!=0)[0]+1):   # petites encoches ailleurs
        if len(a) and hem[a[0]]<B-1 and hem[a].min()>482:
            q[a]=1;h[a]=np.minimum(G(MF(h[a],7,mode='nearest'),2,mode='nearest'),h[a]+1)
    if w>4:h[S:e]=np.minimum(G(MF(h[S:e],9,mode='nearest'),3,mode='nearest'),h[S:e]+2)
    f0=f.copy();n[400:B,:S][red[400:B,:S]>0]=0
    for x in np.where(q)[0]:
        t=h[x]-4;H=24;y0=int(t-H);L=B+4-y0;src=y0+(np.arange(L)/(L-1))**1.0*H;xs=x+0*src
        col=cv2.remap(f0,np.full((L,1),x,np.float32),src.astype(np.float32)[:,None],cv2.INTER_LINEAR)[:,0];f[y0:y0+L,x]=col;n[y0:B,x]=1
    z=np.zeros((576,1024),np.float32)
    for x in np.where(q)[0]:z[int(h[x])-8:B,x]=1
    zz=cv2.GaussianBlur(z,(0,0),2)[...,None];lis=cv2.GaussianBlur(f,(0,0),sigmaX=2.2,sigmaY=.8);f=f*(1-zz)+lis*zz
    om=1-.30*np.exp(-np.clip(X-S,0,None)/16.)[None]*np.clip((np.arange(576)-430)/45,0,1)[:,None];f=np.where(z[...,None]>0,(f*om[...,None]+GR[...,None]),f)
    # poignet de manche mangé par le fond vert : liseré bleu marine rétabli entre le bras et la manche
    if i>=255:
        c=cv2.morphologyEx(n,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(17,17)));aj=((c>0)&(n==0)&(X<S-8)[None]&(np.arange(576)<395)[:,None]&(i<333));n[aj]=1;aj=np.clip(cv2.GaussianBlur(aj.astype(np.float32),(0,0),1.2)*1.6,0,1)[...,None];f=f*(1-aj)+np.array([58,34,30.])*aj
    if i>=255:   # derniers bouts de fauteuil : liserés étroits collés au flanc gauche
        c2=clair(f,n)
        for y in range(385,B):
            q=np.where((n[y]>0)&(c2[y]==0)&(X>=S-(55 if i<=302 or 317<=i<=331 else 14))&(X<S+4))[0]
            if len(q) and (len(q)<26 or (i<=300 and y>430)):n[y,q]=0
            if y>465 and i<=331:n[y,:S-1]=0
        o=cv2.morphologyEx(n,cv2.MORPH_OPEN,np.ones((5,5),np.uint8));zo=((X<S+2)&(X>S-(60 if i<=302 or 317<=i<=331 else 16)))[None]&(np.arange(576)>385)[:,None];n=np.where(zo,o,n).astype(np.uint8)
    # rien du fauteuil à gauche du corps, sous l'aisselle
    k,l,s,_=cv2.connectedComponentsWithStats(n)
    for j in range(1,k):
        if s[j,4]<900:n[l==j]=0
    m=cv2.copyMakeBorder(n[:B],0,30,0,0,cv2.BORDER_REPLICATE).astype(np.float32);m=(cv2.GaussianBlur(m,(0,0),1.6)>.5).astype(np.uint8);y=np.arange(B)[:,None];lo=(y>400)&(X<S+140)[None];n[:B]=np.where(lo,m[:B],n[:B])
    return f.clip(0,255),n
if __name__=='__main__':
    from multiprocessing import Pool
    C=cotes();os.makedirs(f'{ici}/pf',exist_ok=True);cv2.setNumThreads(1)
    def t(i):
        j={72:71,73:74}.get(i,i);f,n=refait(j,C[j-37]);np.savez_compressed(f'{ici}/pf/{i:04d}.npz',f=f.astype(np.uint8),n=n);a=n[...,None];o=(f*a+np.array([200,120,200.])*(1-a)).astype(np.uint8)[340:B,130:740];cv2.putText(o,str(i),(4,20),0,.7,(0,0,255),2);return o
    globals()['t']=t
    from multiprocessing import get_context
    with get_context('fork').Pool(4) as p:T=p.map(t,range(37,363),chunksize=8)
    S=T[::int(sys.argv[1])] if len(sys.argv)<3 else T[int(sys.argv[2])-37:int(sys.argv[3])-37:int(sys.argv[1])]
    while len(S)%5:S.append(S[0]*0)
    cv2.imwrite(f'{ici}/o.png',np.vstack([np.hstack([cv2.resize(x,(480,132)) for x in S[j:j+5]]) for j in range(0,len(S),5)]))
