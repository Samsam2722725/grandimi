# Deux réactions sur fond vert mises bout à bout devant le schéma (montage de la vidéo d'origine), puis le site glisse derrière la rage.
import cv2,numpy as np,sys,subprocess
VIT=1.1;NA=302;T1=NA/30;TS=T1+1.55;DU=.7;FIN=18.0;N=round(FIN*30);X=np.arange(576)
G={'a':dict(d='../../n2/a',B=666,s=.78*1.875,ox=-97*1.875,m=333),'b':dict(d='../../n2/b',B=943,s=.73*1.875,ox=-48*1.875,m=417)}
BAS=1495;Z0=880;LZ=860;FOND=cv2.imread('fond_origine.png').astype(np.float32);el=lambda n:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(n,n))
def gars(k,n):
    p=G[k];B=p['B'];g=cv2.imread(f"{p['d']}/{n:04d}.png").astype(np.float32);b,v,r=g[...,0],g[...,1],g[...,2]
    m=(v-np.maximum(b,r)<(70 if k=='b' else 60)).astype(np.uint8);m[B:]=0
    kk,l,st,_=cv2.connectedComponentsWithStats(m)
    for q in range(1,kk):
        if st[q,4]<(250 if k=='b' else 1500) or (k=='b' and st[q,0]>430 and st[q,4]<12000) or (k=='a' and st[q,0]>470 and st[q,0]+st[q,2]>560):m[l==q]=0
    kk,l,st,_=cv2.connectedComponentsWithStats(1-m)
    for q in range(1,kk):
        if st[q,4]<60:m[l==q]=1
    m[B-4:]=m[B-5];g[B-4:]=g[B-5]
    if m[:,568].any():m[:,569:]=m[:,568:569];g[:,567:]=g[:,566:567]
    def tours(q): return [z for z in np.split(q,np.where(np.diff(q)>1)[0]+1) if len(z)>6] if len(q) else []
    for z in tours(np.where(m[:B,564])[0]):
        bas=z[-1]>=B-10;L=len(z);h=L if bas else L/2;c0=z[-1] if bas else z.mean();d=min(46 if k=='b' else 12,.4*L)
        for yy in z:m[yy,int(570-d*(1-max(0,1-((yy-c0)/h)**2)**.5)):]=0
    hi=np.where(m.any(1))[0][0]
    if k=='b' and hi<548:
        for z in tours(np.where(m[hi+3])[0]):
            L=len(z);d=min(16,.3*L)
            for xx in z:m[:int(hi+d*(1-max(0,1-((xx-z.mean())/(L/2))**2)**.5)),xx]=0
    m=(cv2.GaussianBlur(m.astype(np.float32),(0,0),1.5 if k=='b' else 1.2)>.5).astype(np.uint8);m[B-4:]=m[B-7]
    g[...,1]=np.minimum(v,np.maximum(b,r)+4);b,v,r=g[...,0],g[...,1],g[...,2]
    # peau jaunie par le vert (mains surtout) : teinte de peau rétablie
    if k=='b':ja=(v>.8*r)&(r-b>28)&(r>60)&((X<150)|(X>420))[None]&(n<60 or 274<n<290)
    else:ja=(v>.70*r)&(b<.62*r)&(r-b>30)&(r>70)
    ja=np.clip(cv2.GaussianBlur(ja.astype(np.float32),(0,0),2.2)*1.6,0,1)[...,None];lu=.114*b+.587*v+.299*r
    C=(.68,.92,1.28) if k=='b' else (.74,.90,1.30);g=g*(1-ja)+np.dstack([lu*c for c in C])*ja
    q=cv2.erode(m,np.ones((5,5),np.uint8)).astype(np.float32);w=cv2.GaussianBlur(q,(0,0),2.2)[...,None];et=cv2.GaussianBlur(g*q[...,None],(0,0),2.2)/(w+1e-3);kk=np.clip(w*50,0,1)*(1-cv2.GaussianBlur(q,(0,0),.7)[...,None]);g=g*(1-kk)+et*kk
    g=cv2.bilateralFilter(g.clip(0,255).astype(np.uint8),5,12,3).astype(np.float32);al=cv2.erode(m,np.ones((3,3),np.uint8),borderType=cv2.BORDER_REPLICATE).astype(np.float32)
    al*=np.clip((571-X)/16,0,1)[None]
    if k=='b':al*=np.clip((np.arange(1024)-543)/12,0,1)[:,None]
    al[B-4:]=al[B-7];s=p['s'];oy=BAS-(B-1)*s;M=np.float32([[s,0,p['ox']],[0,s,oy-Z0]]);S=(LZ,BAS-Z0)
    C=cv2.warpAffine(g,M,S,flags=cv2.INTER_LANCZOS4,borderMode=cv2.BORDER_REPLICATE);A=cv2.warpAffine(cv2.GaussianBlur(al,(0,0),1.2),M,S,flags=cv2.INTER_CUBIC)
    A=np.clip((A-.3)/.45,0,1);A=A*A*(3-2*A)
    C=C+.6*(C-cv2.GaussianBlur(C,(0,0),1.6))+.15*(C-cv2.GaussianBlur(C,(0,0),14));c=np.clip(C/255,0,1)**(.88 if k=='b' else .94);c=c+.1*(c-.5)*(1-np.abs(2*c-1));return c.clip(0,1)*255,A[...,None]
def une(n):
    t=(n-1)/30;o=FOND.copy();u=min(1,max(0,(t-TS)/DU));e=u**3*(10-15*u+6*u*u);d=None
    if e>0:
        d=cv2.imread(f'../../tri/z6/{max(1,n-round(TS*30)):04d}.png').astype(np.float32);H=BAS-424
        o[424:BAS]=cv2.warpAffine(np.vstack([FOND[424:BAS],d]),np.float32([[1,0,0],[0,1,-e*H]]),(1080,H),flags=cv2.INTER_LINEAR)
    c,A=gars('a',min(333,1+round((n-1)*VIT))) if n<=NA else gars('b',min(417,2+round((n-NA-1)*VIT)))
    o[Z0:BAS,:LZ]=o[Z0:BAS,:LZ]*(1-A)+c*A
    if d is not None:   # onglets devant la personne
        h=BAS-e*(BAS-424);cb=round(1495+61*min(1,max(0,(e-.92)/.08)));y0=max(int(np.floor(h+980)),424)
        if y0<cb:o[y0:cb]=cv2.warpAffine(d,np.float32([[1,0,0],[0,1,h-y0]]),(1080,cb-y0),borderMode=cv2.BORDER_REPLICATE)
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
    fc=(f"[1:a]aresample=48000,rubberband=tempo=1.1,atrim=0:{T1:.4f},asetpts=PTS-STARTPTS,volume=-1.5dB,afade=t=out:st={T1-.04:.3f}:d=0.04[a];"
        f"[2:a]atrim=start={1/30:.4f},asetpts=PTS-STARTPTS,aresample=48000,rubberband=tempo=1.1,atrim=0:{FIN-T1:.4f},asetpts=PTS-STARTPTS,volume=3dB[b];[a][b]concat=n=2:v=0:a=1,alimiter=limit=.9:level=false,afade=t=out:st={FIN-.08:.3f}:d=0.08[o]")
    p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s','1080x1920','-r','30','-i','-','-i',sys.argv[2] if len(sys.argv)>2 else '../../n2/a.mp4','-i','../../n2/b.mp4','-filter_complex',fc,'-map','0:v','-map','[o]','-vf','scale=out_color_matrix=bt709','-c:v','libx264','-crf','16','-preset','fast','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','192k','-t',f'{FIN:.4f}','-movflags','+faststart','../../V4-deux-reactions.mp4'],stdin=subprocess.PIPE)
    with get_context('fork').Pool(4) as pool:
        for im in pool.imap(une,range(1,N+1),chunksize=4):p.stdin.write(im.tobytes())
    p.stdin.close();sys.exit(p.wait())
