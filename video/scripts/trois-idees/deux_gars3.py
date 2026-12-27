# Réactions calées image par image sur la référence (cle_ref.py : 11 premières images et main droite).
# Même montage que la vidéo du 24/12 (plongée sur « grandimi », cercle noir, tableau de bord), avec deux réactions sur fond vert restaurées (sr/tout.py).
import cv2,numpy as np,sys,subprocess
from cle_ref import cle
VA,VB=1.155,1.1;DA,DB=.293,9.866;NA=302;T1=NA/30;TD=7.68;N=438;FIN=N/30;X=np.arange(1152);Y=np.arange(2048)[:,None]
G={'a':dict(B=666,s=.78*1.875/2,ox=-97*1.875),'b':dict(B=943,s=.735*1.875/2,ox=-49*1.875)}
BAS=1495;Z0=880;LZ=860;el=lambda n:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(n,n))
def gars(k,n):
    p=G[k];B=p['B']*2;g=cv2.imread(f"../../sr/{k}/{n:04d}.jpg").astype(np.float32);b,v,r=g[...,0],g[...,1],g[...,2]
    m=(v-np.maximum(b,r)<(66 if k=='b' else 58)).astype(np.uint8);m[B:]=0
    kk,l,st,_=cv2.connectedComponentsWithStats(m);pl=st[1:,4].max()
    for q in range(1,kk):
        x,w,a=st[q,0],st[q,2],st[q,4]
        if a<(1000 if k=='b' else 6000) or (x>860 and a<48000) or (x>940 and x+w>1120):m[l==q]=0
    kk,l,st,_=cv2.connectedComponentsWithStats(1-m)
    for q in range(1,kk):
        if st[q,4]<260:m[l==q]=1
    m[B-10:]=m[B-11];g[B-10:]=g[B-11]
    if m[:,1136].any():m[:,1138:]=m[:,1136:1137];g[:,1134:]=g[:,1132:1133]
    def tours(q):return [z for z in np.split(q,np.where(np.diff(q)>1)[0]+1) if len(z)>12] if len(q) else []
    for z in tours(np.where(m[:B,1128])[0]) if not(k=='a' and n<62) else []:
        bas=z[-1]>=B-24;L=len(z);h=L if bas else L/2;c0=z[-1] if bas else z.mean();d=min(92 if k=='b' else 24,.4*L)
        for yy in z:m[yy,int(1140-d*(1-max(0,1-((yy-c0)/h)**2)**.5)):]=0
    hi=np.where(m.any(1))[0][0]
    if k=='b' and hi<1096:
        for z in tours(np.where(m[hi+6])[0]):
            L=len(z);d=min(32,.3*L)
            for xx in z:m[:int(hi+d*(1-max(0,1-((xx-z.mean())/(L/2))**2)**.5)),xx]=0
    m=(cv2.GaussianBlur(m.astype(np.float32),(0,0),2.6)>.5).astype(np.uint8);m[B-10:]=m[B-14]
    g[...,1]=np.minimum(v,np.maximum(b,r)+4);b,v,r=g[...,0],g[...,1],g[...,2]
    if k=='b':ja=(v>.8*r)&(r-b>28)&(r>60)&((X<300)|(X>840))[None]&(n<60)
    else:ja=(v>.70*r)&(b<.62*r)&(r-b>30)&(r>70)
    ja=np.clip(cv2.GaussianBlur(ja.astype(np.float32),(0,0),4.4)*1.6,0,1)[...,None];lu=.114*b+.587*v+.299*r
    C=(.68,.92,1.28) if k=='b' else (.74,.90,1.30);g=g*(1-ja)+np.dstack([lu*c for c in C])*ja
    # bord : on rentre de 2 px (1 px d'origine) et on prend la couleur à l'intérieur
    q=cv2.erode(m,el(11)).astype(np.float32);w=cv2.GaussianBlur(q,(0,0),4)[...,None];et=cv2.GaussianBlur(g*q[...,None],(0,0),4)/(w+1e-3);kk=np.clip(w*50,0,1)*(1-cv2.GaussianBlur(q,(0,0),1.4)[...,None]);g=g*(1-kk)+et*kk
    al=cv2.erode(m,el(5),borderType=cv2.BORDER_REPLICATE).astype(np.float32);al*=(np.clip((1142-X)/30,0,1)[None] if not(k=='a' and n<62) else 1)
    if k=='b':al*=np.clip((Y-1086)/22,0,1)
    al[B-10:]=al[B-16];s=p['s'];M=np.float32([[s,0,p['ox']],[0,s,BAS-(B-2)*s-Z0]]);S=(LZ,BAS-Z0);al=cv2.GaussianBlur(al,(0,0),1.5)
    # réduction propre : léger flou avant de passer de 2x à la taille finale
    C=cv2.warpAffine(cv2.GaussianBlur(g,(0,0),.55),M,S,flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE);A=cv2.warpAffine(al,M,S,flags=cv2.INTER_LINEAR).clip(0,1);A=A*A*(3-2*A)
    return finir(C,k),A[...,None]
def finir(C,k):
    c=np.clip((C+.22*(C-cv2.GaussianBlur(C,(0,0),2)))/255,0,1)**(.88 if k=='b' else .94);c=c+.08*(c-.5)*(1-np.abs(2*c-1));return c.clip(0,1)*255
def ref(i):
    x,a=cle(i);h=1.875/2;M=np.float32([[h,0,0],[0,h,BAS-(782-560)*1.875-Z0]]);S=(LZ,BAS-Z0);a=cv2.GaussianBlur(a,(0,0),1.3)
    C=cv2.warpAffine(x,M,S,flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE);A=cv2.warpAffine(a,M,S,flags=cv2.INTER_LINEAR).clip(0,1);A=A*A*(3-2*A);return finir(C,'a'),A[...,None]
def reaction(n):
    t=(n-1)/30
    if n<12:return ref(n)
    if n<=NA:
        c,A=gars('a',max(1,min(332,round(1+(t-DA)*30*VA))))
        if n<62:
            c2,A2=ref(n);w=np.clip((np.arange(LZ)-(630 if n<36 else 556))/14,0,1)[None,:,None];B=A*(1-w)+A2*w;c=(c*A*(1-w)+c2*A2*w)/np.maximum(B,1e-4);A=B
        return c,A
    return gars('b',round(1.3+(t-DB)*30*VB))
def une(n):
    t=(n-1)/30;o=cv2.imread(f'../f_h15/{n:04d}.jpg').astype(np.float32);F=o[1404:1560].copy()
    c,A=reaction(n)
    o[Z0:BAS,:LZ]=o[Z0:BAS,:LZ]*(1-A)+c*A
    a=min(1,max(0,(t-TD-.12)/.15))
    if a>0:o[1404:1560]=o[1404:1560]*(1-a)+F*a          # barre d'onglets devant la personne
    return o.clip(0,255).round().astype(np.uint8)
if __name__=='__main__':
    from multiprocessing import get_context
    cv2.setNumThreads(1)
    if len(sys.argv)>1:
        L=[int(x) for x in sys.argv[1].split(',')]
        with get_context('fork').Pool(4) as p:T=p.map(une,L)
        T=[cv2.resize(x[400:1570],None,fx=.55,fy=.55,interpolation=cv2.INTER_AREA) for x in T];c=4
        while len(T)%c:T.append(T[0]*0)
        cv2.imwrite('../n/c.png',np.vstack([np.hstack(T[j:j+c]) for j in range(0,len(T),c)]));sys.exit()
    fc=(f"[1:a]aresample=48000,rubberband=tempo={VA},asetpts=N/SR/TB,adelay={int(DA*1000)}:all=1,asetpts=N/SR/TB,apad,atrim=0:{T1:.4f},asetpts=PTS-STARTPTS,volume=-1.5dB,afade=t=out:st={T1-.04:.3f}:d=0.04[a];"
        f"[2:a]aresample=48000,rubberband=tempo={VB},asetpts=N/SR/TB,atrim={T1-DB:.4f}:{FIN-DB:.4f},asetpts=PTS-STARTPTS,volume=3dB[b];[a][b]concat=n=2:v=0:a=1[v];[3:a]aresample=48000,volume=.2,adelay=7260:all=1[w];[v][w]amix=inputs=2:duration=first:normalize=0,alimiter=limit=.9:level=false,afade=t=out:st={FIN-.08:.3f}:d=0.08[o]")
    p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s','1080x1920','-r','30','-i','-','-i','../../n2/a.mp4','-i','../../n2/b.mp4','-i','sfx/whoosh.wav','-filter_complex',fc,'-map','0:v','-map','[o]','-vf','scale=out_color_matrix=bt709','-c:v','libx264','-crf','14','-preset','medium','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','192k','-t',f'{FIN:.4f}','-movflags','+faststart','../../V6-deux-reactions.mp4'],stdin=subprocess.PIPE)
    with get_context('fork').Pool(4) as pool:
        for im in pool.imap(une,range(1,N+1),chunksize=4):p.stdin.write(im.tobytes())
    p.stdin.close();sys.exit(p.wait())
