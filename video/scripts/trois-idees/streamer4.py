# La vidéo à 8 K (v7, page h9) à l'identique, nouveau fond (h32.html), streamer redécoupé et net, vitesse x1,1
import cv2,numpy as np,sys,subprocess
D0=37;VIT=1.1;N=296;T0=6.5;BAS=1495;s=1.0545;ox=-190.7;oy=965.4;Z0=960;SW=780
import glob,os;DISPO=[int(os.path.basename(f)[:4]) for f in glob.glob('../../n8/s/????.jpg')]
el=lambda n:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(n,n))
def src(n):
    return min(DISPO,key=lambda q:abs(q-(D0+(n-1)*VIT)))
def _lire():
    c=cv2.VideoCapture('../../vert.mp4');F=[]
    while 1:
        ok,f=c.read()
        if not ok:return F
        F.append(f)
BRUT=_lire()
def retouche(a,g,i):
    # trous fermés (logo Nike) : rebouchés avec l'image d'origine ; rouge vif collé au bord (chaise) : retiré
    k_,l_,st,_=cv2.connectedComponentsWithStats((a==0).astype(np.uint8),connectivity=4);t=np.isin(l_,[q for q in range(1,k_) if st[q,4]<500 and st[q,0]>0])
    b_=BRUT[i].astype(int);t&=cv2.dilate(((b_[...,1]-np.maximum(b_[...,0],b_[...,2]))>30).astype(np.uint8),el(3))==0
    if t.any():
        x,y=np.where(t)[::-1];a[t]=1;w=cv2.GaussianBlur(cv2.dilate(cv2.resize(t.astype(np.float32),None,fx=2,fy=2,interpolation=0),el(11)),(0,0),2)[...,None];g=g*(1-w)+cv2.resize(BRUT[i],None,fx=2,fy=2,interpolation=cv2.INTER_CUBIC).astype(np.float32)*w
    h=cv2.resize(g,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA);R=((h[...,2]>85)&(h[...,1]<.3*h[...,2])&(h[...,0]<.42*h[...,2])&(a>0));R[:395]=0;R=cv2.dilate(R.astype(np.uint8),el(5))
    k_,l_,st,_=cv2.connectedComponentsWithStats(R);dehors=cv2.dilate((a==0).astype(np.uint8),el(3));dehors[498:]=0;ok=[q for q in np.unique(l_[(dehors>0)&(R>0)]) if q and st[q,4]<2500];a[np.isin(l_,ok)]=0
    return a,g
def gars(i):
    a=(np.load(f'../../det/pf/{i:04d}.npz')['n']>0).astype(np.float32);g=cv2.imread(f'../../n8/s/{i:04d}.jpg').astype(np.float32);a,g=retouche(a,g,i);a[465:]=cv2.morphologyEx(a[465:],cv2.MORPH_OPEN,np.ones((1,13),np.uint8));a[425:]=cv2.morphologyEx(a[425:],cv2.MORPH_CLOSE,np.ones((1,19),np.uint8),borderType=cv2.BORDER_REPLICATE);Q=a[330:,:330];kk,ll,ss,_=cv2.connectedComponentsWithStats((Q==0).astype(np.uint8),connectivity=4);Q[np.isin(ll,[q for q in range(1,kk) if ss[q,4]<900 and ss[q,0]>0 and ss[q,1]>0 and ss[q,0]+ss[q,2]<330])]=1;a[504:]=a[503];k_,l_,st,_=cv2.connectedComponentsWithStats((a>0).astype(np.uint8));a[np.isin(l_,[q for q in range(1,k_) if st[q,4]<900])]=0;g[1010:]=g[1009]
    A=cv2.resize(cv2.erode(a,el(3)),None,fx=2,fy=2,interpolation=cv2.INTER_LINEAR);A=cv2.GaussianBlur((cv2.GaussianBlur(A,(0,0),3.4)>.5).astype(np.float32),(0,0),2.2);A=np.clip((A-.3)/.45,0,1);A=A*A*(3-2*A)
    M=np.float32([[s/2,0,ox],[0,s/2,oy-Z0]]);S=(SW,BAS-Z0);C=cv2.warpAffine(cv2.GaussianBlur(g,(0,0),.6),M,S,flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE);A=cv2.warpAffine(cv2.GaussianBlur(A,(0,0),.7),M,S,flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    C=C+.35*(C-cv2.GaussianBlur(C,(0,0),1.3));m=np.clip(C/255,0,1)**.9;m=m+.12*(m-.5)*(1-np.abs(2*m-1));r=m.mean(2,keepdims=True);return (r+(m-r)*1.05).clip(0,1)*255,A[...,None]
def une(n):
    o=cv2.imread(f'../f_h34/{n:04d}.jpg').astype(np.float32);C,A=gars(src(n));o[Z0:BAS,:SW]=o[Z0:BAS,:SW]*(1-A)+C*A;return o.clip(0,255).round().astype(np.uint8)
if __name__=='__main__':
    from multiprocessing import get_context
    cv2.setNumThreads(1)
    if len(sys.argv)>1:
        T=[cv2.resize(une(int(x))[250:1510],None,fx=.55,fy=.55,interpolation=cv2.INTER_AREA) for x in sys.argv[1].split(',')];cv2.imwrite('../../n8/c.png',np.vstack([np.hstack(T[j:j+4]) for j in range(0,len(T),4)]));sys.exit()
    L=N/30
    fc=(f"[1:a]aresample=48000,atrim={D0/30:.4f},asetpts=PTS-STARTPTS,volume=0:enable='lt(t,0.045)',afade=t=in:st=0.045:d=0.02,rubberband=tempo={VIT},asetpts=N/SR/TB,volume=4.5dB,apad,atrim=0:{L}[v0];[2:a]aresample=48000,volume=.2,adelay={int(T0*1000)}:all=1[v1];[3:a]aresample=48000,volume=.28,adelay={int(1000*(T0+.62))}:all=1[v2];[4:a]aresample=48000,volume=.28,adelay=7950:all=1[v3];"
        f"[v0][v1][v2][v3]amix=inputs=4:duration=first:normalize=0,alimiter=limit=.88:level=false,afade=t=out:st={L-.05:.3f}:d=0.05[o]")
    p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s','1080x1920','-r','30','-i','-','-i','../../n7/ref.mp4','-i','sfx/whoosh.wav','-i','sfx/pop.wav','-i','sfx/pop.wav','-filter_complex',fc,'-map','0:v','-map','[o]','-vf','scale=out_color_matrix=bt709','-c:v','libx264','-crf','14','-preset','medium','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','192k','-t',f'{N/30:.4f}','-movflags','+faststart','../../V22-streamer.mp4'],stdin=subprocess.PIPE)
    with get_context('fork').Pool(4) as pool:
        for im in pool.imap(une,range(1,N+1),chunksize=4):p.stdin.write(im.tobytes())
    p.stdin.close();sys.exit(p.wait())
