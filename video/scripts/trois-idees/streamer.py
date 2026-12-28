# Cinquième vidéo : le vrai streamer, image agrandie proprement (sr.py), nouveau fond, tableau de bord de la vidéo à 8 K (h26.html)
import cv2,numpy as np,sys,subprocess
T1=9.65;L2=3.3;FIN=T1+L2;N=round(FIN*30);D0=43.5;VIT=1.1;BAS=1495;s=1.0545;ox=-190.7;oy=965.4;Z0=960;SW=780
import glob,os;DISPO=[int(os.path.basename(f)[:4]) for f in glob.glob('../../n8/s/????.jpg')]
el=lambda n:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(n,n))
def src(n):
    t=(n-1)/30;k=n-1 if t<T1 else n-1-round(T1*30);return min(DISPO,key=lambda q:abs(q-(D0+k*VIT)))
def gars(i):
    a=(np.load(f'../../det/pf/{i:04d}.npz')['n']>0).astype(np.float32);g=cv2.imread(f'../../n8/s/{i:04d}.jpg').astype(np.float32);a[465:]=cv2.morphologyEx(a[465:],cv2.MORPH_OPEN,np.ones((1,13),np.uint8));a[504:]=a[503];k_,l_,st,_=cv2.connectedComponentsWithStats((a>0).astype(np.uint8));a[np.isin(l_,[q for q in range(1,k_) if st[q,4]<900])]=0;g[1010:]=g[1009]
    A=cv2.resize(cv2.GaussianBlur(cv2.erode(a,el(3)),(0,0),1.5),None,fx=2,fy=2,interpolation=cv2.INTER_CUBIC);A=np.clip((A-.38)/.3,0,1);A=A*A*(3-2*A)
    M=np.float32([[s/2,0,ox],[0,s/2,oy-Z0]]);S=(SW,BAS-Z0);C=cv2.warpAffine(cv2.GaussianBlur(g,(0,0),.6),M,S,flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE);A=cv2.warpAffine(cv2.GaussianBlur(A,(0,0),.7),M,S,flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    C=C+.35*(C-cv2.GaussianBlur(C,(0,0),1.3));m=np.clip(C/255,0,1)**.9;m=m+.12*(m-.5)*(1-np.abs(2*m-1));r=m.mean(2,keepdims=True);return (r+(m-r)*1.05).clip(0,1)*255,A[...,None]
def une(n):
    o=cv2.imread(f'../f_h26/{n:04d}.jpg').astype(np.float32);C,A=gars(src(n));o[Z0:BAS,:SW]=o[Z0:BAS,:SW]*(1-A)+C*A;return o.clip(0,255).round().astype(np.uint8)
if __name__=='__main__':
    from multiprocessing import get_context
    cv2.setNumThreads(1)
    if len(sys.argv)>1:
        T=[cv2.resize(une(int(x))[250:1510],None,fx=.55,fy=.55,interpolation=cv2.INTER_AREA) for x in sys.argv[1].split(',')];cv2.imwrite('../../n8/c.png',np.vstack([np.hstack(T[j:j+4]) for j in range(0,len(T),4)]));sys.exit()
    v="aresample=48000,rubberband=tempo=1.1,asetpts=N/SR/TB,apad"
    fc=f"[1:a]atrim=1.45,asetpts=PTS-STARTPTS,asplit=2[x][y];[x]{v},atrim=0:{T1},afade=t=out:st={T1-.04}:d=0.04[a];[y]{v},atrim=0:{L2}[b];[a][b]concat=n=2:v=0:a=1,volume=6dB[v];[2:a]aresample=48000,volume=.3,adelay=6000:all=1[w];[v][w]amix=inputs=2:duration=first:normalize=0,alimiter=limit=.9:level=false,afade=t=out:st={FIN-.06:.3f}:d=0.06[o]"
    p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s','1080x1920','-r','30','-i','-','-i','../../n7/ref.mp4','-i','sfx/whoosh.wav','-filter_complex',fc,'-map','0:v','-map','[o]','-vf','scale=out_color_matrix=bt709','-c:v','libx264','-crf','14','-preset','medium','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','192k','-t',f'{N/30:.4f}','-movflags','+faststart','../../V17-streamer.mp4'],stdin=subprocess.PIPE)
    with get_context('fork').Pool(4) as pool:
        for im in pool.imap(une,range(1,N+1),chunksize=4):p.stdin.write(im.tobytes())
    p.stdin.close();sys.exit(p.wait())
