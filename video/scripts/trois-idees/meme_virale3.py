# python meme_h3.py h8|h7|h6|h5|h4|nu|site [images] — image de fond d'origine (fond_origine.png), aucun texte ; « site » ajoute seulement le zoom final sur grandimi.com
import sys;from meme_streamer_base import *
from meme_detour import propre
V=sys.argv[1];liste=[int(x) for x in sys.argv[2].split(',')] if len(sys.argv)>2 else None;FOND=cv2.imread('fond_origine.png').astype(np.float32)
VIT=1.1;D0=37;N=int((363-D0)/VIT);T0=4.41;DU=.75;BAS=1495;s=1.0545;ox=-190.7;oy=965.4;Z0=960
def fond(n,t):
    if V in('h4','h5','h6','h7','h8','h9','h12'): return cv2.imread(f'../f_{V}/{n:04d}.jpg').astype(np.float32)   # version retenue : page h4
    if V=='nu':
        
        # glissement vertical fluide du schéma vers le tableau de bord ; la personne ne bouge pas
        u=min(1,max(0,(t-T0)/DU));e=u**3*(10-15*u+6*u*u);o=FOND.copy();H=BAS-424
        if e>0:
            d=cv2.imread(f'../../tri/s4v/{max(1,n-round(T0*30)):04d}.png').astype(np.float32);P=np.vstack([FOND[424:BAS],d]);o[424:BAS]=cv2.warpAffine(P,np.float32([[1,0,0],[0,1,-e*H]]),(1080,H),flags=cv2.INTER_LINEAR)
            global PG;PG=(d,1495-e*H,min(1,max(0,(e-.92)/.08)))
        return o
    # plongée dans l'image d'origine, qui s'efface, pendant que le nom du site arrive (page h3)
    u=min(1,(t-T0)/.62);e=8*u**4 if u<.5 else 1-(-2*u+2)**4/2;z=1+5*e;b=FOND[424:BAS];M=np.float32([[z,0,870*(1-z)],[0,z,1020*(1-z)]]);b=cv2.warpAffine(b,M,(1080,BAS-424),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    k=min(1,max(0,(u-.3)/.4));b=b*(1-k)+np.array([251,254,254.])*k;h=cv2.imread(f'../f_h3/{n:04d}.jpg').astype(np.float32)[424:BAS]/255;a=min(1,max(0,(u-.42)/.18));o=FOND.copy();o[424:BAS]=b*(1-a+a*h);return o
PG=None
def une(n):
    global PG;PG=None;t=(n-1)/30;o=fond(n,t);d=np.load(f'../../det/pf/{min(362,D0+round((n-1)*VIT)):04d}.npz');f=d['f'].astype(np.float32);a=d['n']
    g=cv2.bilateralFilter(f.clip(0,255).astype(np.uint8),5,14,3).astype(np.float32);al=cv2.erode(a,np.ones((3,3),np.uint8)).astype(np.float32);al[504:]=al[503];g[506:]=g[505]
    # couleur du bord prise à l'intérieur du sujet
    q=cv2.erode(a,np.ones((5,5),np.uint8)).astype(np.float32);w=cv2.GaussianBlur(q,(0,0),2.2)[...,None];et=cv2.GaussianBlur(g*q[...,None],(0,0),2.2)/(w+1e-3);k=np.clip(w*50,0,1)*(1-cv2.GaussianBlur(q,(0,0),.7)[...,None]);g=g*(1-k)+et*k
    M=np.float32([[s,0,ox],[0,s,oy-Z0]]);S=(780,BAS-Z0)
    C=cv2.warpAffine(g,M,S,flags=cv2.INTER_LANCZOS4,borderMode=cv2.BORDER_REPLICATE);A=cv2.warpAffine(cv2.GaussianBlur(al,(0,0),1.5),M,S,flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
    A=np.clip((A-.36)/.34,0,1);A=A*A*(3-2*A)
    C=C+.7*(C-cv2.GaussianBlur(C,(0,0),1.6))+.2*(C-cv2.GaussianBlur(C,(0,0),14));m=np.clip(C/255,0,1)**.9;m=m+.16*(m-.5)*(1-np.abs(2*m-1));gr=m.mean(2,keepdims=True);m=gr+(m-gr)*1.08
    TL=T0+.35 if V=='nu' else {'h7':7.72,'h8':7.72,'h9':7.7,'h12':7.7}.get(V,8.12)
    if V in('h5','h6','h7','h8','h9','h12','nu') and t>TL:   # fond noir : lueur douce derrière la personne pour que le casque et la barbe se détachent
        lu=cv2.GaussianBlur(np.pad(A,((0,60),(60,0)),mode='edge'),(0,0),16)[:-60,60:,None]*min(1,(t-TL)/.3);pass
    z=o[Z0:BAS,:780];om=cv2.GaussianBlur(np.pad(A,((0,40),(0,0)),mode='edge'),(0,0),20)[:-40,:,None];A=A[...,None];o[Z0:BAS,:780]=z*(1-A)+m.clip(0,1)*255*A
    if PG:   # la barre d'onglets du site passe devant la personne
        d,h,c=PG;bt=h+980;cb=round(1495+61*c);y0=max(int(np.floor(bt)),424)
        if y0<cb:
            pg=cv2.warpAffine(d,np.float32([[1,0,0],[0,1,h-y0]]),(1080,cb-y0),borderMode=cv2.BORDER_REPLICATE);o[y0:cb]=pg
    return o.clip(0,255).round().astype(np.uint8)
if __name__=='__main__':
    from multiprocessing import get_context
    cv2.setNumThreads(1)
    if liste:
        with get_context('fork').Pool(4) as p: T=p.map(une,liste)
        T=[cv2.resize(x[400:1570],None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA) for x in T];c=4;cv2.imwrite('../n/c.png',np.vstack([np.hstack(T[j:j+c]) for j in range(0,len(T),c)]));sys.exit()
    # le mot « pousser » finit à 1,27 s : silence jusque-là, puis fondu très court
    fc=f'[1:a]aresample=48000,atrim={D0/30:.4f},asetpts=PTS-STARTPTS,volume=0:enable=\'lt(t,0.045)\',afade=t=in:st=0.045:d=0.02,atempo=1.1[v0];[2:a]aresample=48000,volume=.2,adelay={int(T0*1000)}:all=1[v1];[3:a]aresample=48000,volume=.28,adelay={int(T0*1000+720)}:all=1[v2];[4:a]aresample=48000,volume=.28,adelay=9350:all=1[v3];[v0][v1][v2][v3]amix=inputs=4:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=7,aresample=48000[a]'
    if V=='nu': fc=fc[:fc.index('[v0]')]+'[v0];[2:a]aresample=48000,volume=.3,adelay=4410:all=1[v1];[v0][v1]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=7,aresample=48000[a]'
    fc=f'[1:a]aresample=48000,atrim={D0/30:.4f},asetpts=PTS-STARTPTS,volume=0:enable=\'lt(t,0.045)\',afade=t=in:st=0.045:d=0.02,rubberband=tempo=1.1,volume=4.5dB[v0];[2:a]aresample=48000,volume=.3,adelay=4410:all=1[v1];[v0][v1]amix=inputs=2:duration=first:normalize=0,alimiter=limit=.84:level=false[a]'
    cmd=['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s','1080x1920','-r','30','-i','-','-i','vert.mp4','-i','sfx/whoosh.wav','-i','sfx/pop.wav','-i','sfx/pop.wav','-filter_complex',fc,'-map','0:v','-map','[a]','-vf','scale=out_color_matrix=bt709','-c:v','libx264','-crf','16','-preset','fast','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','192k','-t',f'{N/30:.4f}','-movflags','+faststart','../../V1b.mp4']
    p=subprocess.Popen(cmd,stdin=subprocess.PIPE)
    with get_context('fork').Pool(4) as pool:
        for im in pool.imap(une,range(1,N+1),chunksize=4): p.stdin.write(im.tobytes())
    p.stdin.close();sys.exit(p.wait())
