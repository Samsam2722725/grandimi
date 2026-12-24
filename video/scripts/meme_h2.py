# python meme_h2.py [images] — mème hypophyse, 2e version : départ quand le bras se lève (image 37 du fond vert), détourage de detour.py
import sys;from meme_streamer_base import *
from meme_detour import propre
liste=[int(x) for x in sys.argv[1].split(',')] if len(sys.argv)>1 else None
D0=37;N=363-D0;T0=7.26;BAS=1496;s=1.16;ox=-206;Z0=960
HK=np.asarray(texte(HOOK,541)).astype(np.float32);HA=HK[...,3:]/255;HC=HK[...,2::-1]
def une(n):
    t=(n-1)/30;o=cv2.imread(f'../f_h2/{n:04d}.jpg').astype(np.float32);f,a=propre(D0+n-1)
    g=cv2.bilateralFilter(f.clip(0,255).astype(np.uint8),5,14,3).astype(np.float32);al=cv2.erode(a,np.ones((3,3),np.uint8)).astype(np.float32);al[499:]=np.maximum(al[499:],al[498]);g[501:]=g[500]
    # couleur du bord prise à l'intérieur du sujet
    q=cv2.erode(a,np.ones((5,5),np.uint8)).astype(np.float32);w=cv2.GaussianBlur(q,(0,0),2.2)[...,None];et=cv2.GaussianBlur(g*q[...,None],(0,0),2.2)/(w+1e-3);k=np.clip(w*50,0,1)*(1-cv2.GaussianBlur(q,(0,0),.7)[...,None]);g=g*(1-k)+et*k
    M=np.float32([[s,0,ox],[0,s,BAS-506*s-Z0]]);S=(780,BAS-Z0)
    C=cv2.warpAffine(g,M,S,flags=cv2.INTER_LANCZOS4,borderMode=cv2.BORDER_REPLICATE);A=cv2.warpAffine(cv2.GaussianBlur(al,(0,0),1.5),M,S,flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
    A=np.clip((A-.36)/.34,0,1);A=A*A*(3-2*A)
    C=C+.7*(C-cv2.GaussianBlur(C,(0,0),1.6))+.2*(C-cv2.GaussianBlur(C,(0,0),14));m=np.clip(C/255,0,1)**.9;m=m+.16*(m-.5)*(1-np.abs(2*m-1));gr=m.mean(2,keepdims=True);m=gr+(m-gr)*1.08
    z=o[Z0:BAS,:780];om=cv2.GaussianBlur(np.pad(A,((0,40),(0,0)),mode='edge'),(0,0),20)[:-40,:,None];z=z*(1-.2*om);A=A[...,None];o[Z0:BAS,:780]=z*(1-A)+m.clip(0,1)*255*A
    h=1-min(1,max(0,(t-T0)/.2))
    if h>0: o=o*(1-HA*h)+HC*HA*h
    return o.clip(0,255).round().astype(np.uint8)
if __name__=='__main__':
    from multiprocessing import get_context
    cv2.setNumThreads(1)
    if liste:
        with get_context('fork').Pool(4) as p: T=p.map(une,liste)
        T=[x[930:1500,:760] for x in T];c=4;cv2.imwrite('../n/c.png',np.vstack([np.hstack(T[j:j+c]) for j in range(0,len(T),c)]));sys.exit()
    # le mot « pousser » finit à 1,27 s : silence jusque-là, puis fondu très court
    fc=f'[1:a]aresample=48000,atrim={D0/30:.4f},asetpts=PTS-STARTPTS,volume=0:enable=\'lt(t,0.045)\',afade=t=in:st=0.045:d=0.02[v0];[2:a]aresample=48000,volume=.2,adelay={int(T0*1000)}:all=1[v1];[3:a]aresample=48000,volume=.28,adelay={int(T0*1000+720)}:all=1[v2];[4:a]aresample=48000,volume=.28,adelay=9350:all=1[v3];[v0][v1][v2][v3]amix=inputs=4:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=7,aresample=48000[a]'
    cmd=['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s','1080x1920','-r','30','-i','-','-i','vert.mp4','-i','sfx/whoosh.wav','-i','sfx/pop.wav','-i','sfx/pop.wav','-filter_complex',fc,'-map','0:v','-map','[a]','-vf','scale=out_color_matrix=bt709','-c:v','libx264','-crf','16','-preset','fast','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','192k','-t',f'{N/30:.4f}','-movflags','+faststart','../cta_h2.mp4']
    p=subprocess.Popen(cmd,stdin=subprocess.PIPE)
    with get_context('fork').Pool(4) as pool:
        for im in pool.imap(une,range(1,N+1),chunksize=4): p.stdin.write(im.tobytes())
    p.stdin.close();sys.exit(p.wait())
