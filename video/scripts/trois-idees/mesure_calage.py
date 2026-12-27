# correspondance exacte des images (échelle fixée), fenêtre large
import cv2,numpy as np
from multiprocessing import Pool
import sys;sys.path.insert(0,'n4');from mes import src
cv2.setNumThreads(1)
P={'a':(.78,-97,782),'b':(.735,-49,784)}
def un(a):
    r,k=a;s,ox,yb=P[k];R=cv2.imread(f'n4/r/{r:04d}.png',0).astype(np.float32);R=cv2.GaussianBlur(R,(0,0),1);L=[]
    c=1+(r-1)*1.13 if k=='a' else 2+(r-304)*1.1
    for n in range(max(1,int(c)-22),min(int(c)+23,333 if k=='a' else 417)):
        G,m,B=src(k,n);M=np.float32([[s,0,ox],[0,s,yb-B*s]]);g=cv2.warpAffine(G,M,(576,1024),flags=cv2.INTER_AREA).astype(np.float32);w=cv2.warpAffine(m,M,(576,1024),flags=cv2.INTER_NEAREST).astype(bool);w[:480]=0;w[775:]=0;w[:,:5]=0;w[:,330:]=0
        g=cv2.GaussianBlur(g,(0,0),1);best=min(np.abs(np.roll(R,(dy,dx),(0,1))[w]-g[w]).mean() for dy in(-3,0,3) for dx in(-3,0,3));L.append((best,n))
    L.sort();return r,k,[(n,round(float(v),1)) for v,n in L[:3]]
if __name__=='__main__':
    J=[(r,'a') for r in(1,6,12,16,21,30,42,52,62,83,104,145,186,207,248,289,300,302)]+[(r,'b') for r in(303,304,306,320,331,351,372,392,413,434,438)]
    with Pool(3) as p:
        for q in p.imap(un,J):print(*q,flush=True)
