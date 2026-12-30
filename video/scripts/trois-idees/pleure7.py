# Troisième vidéo : il pleure, il hurle, zoom sur le lien au moment du cri, fin sans tableau de bord (h43.html, V32 : autre compte)
import cv2,numpy as np,sys,subprocess
VIT=1.1;s=.86;ox=-31;BAS=1495;BS=854;Z0=960;LZ=540;el=lambda n:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(n,n))
N1=245;N=390;FIN=N/30
def src(n):return min(270,1+round((n-1)*VIT)) if n<=N1 else n-N1
def gars(n):
    g=cv2.imread(f'../../n6/r/{n:04d}.png').astype(np.float32);b,v,r=g[...,0],g[...,1],g[...,2]
    m=(v-np.maximum(b,r)<20).astype(np.uint8);m[BS:]=0
    k,l,st,_=cv2.connectedComponentsWithStats(m)
    for q in range(1,k):
        if st[q,4]<2500:m[l==q]=0
    k,l,st,_=cv2.connectedComponentsWithStats(1-m)
    for q in range(1,k):
        if st[q,4]<200:m[l==q]=1
    m=(cv2.GaussianBlur(m.astype(np.float32),(0,0),1.3)>.5).astype(np.uint8);m[BS-6:BS+4]=m[BS-7];g[BS-5:BS+4]=g[BS-6]
    g[...,1]=np.minimum(v,np.maximum(b,r)+2)
    q=cv2.erode(m,el(7)).astype(np.float32);w=cv2.GaussianBlur(q,(0,0),2.4)[...,None];e=cv2.GaussianBlur(g*q[...,None],(0,0),2.4)/(w+1e-3);kk=np.clip(w*50,0,1)*(1-cv2.GaussianBlur(q,(0,0),1)[...,None]);g=g*(1-kk)+e*kk
    al=cv2.GaussianBlur(cv2.erode(m,el(3)).astype(np.float32),(0,0),.9);al[BS-8:BS+4]=al[BS-9]
    M=np.float32([[s,0,ox],[0,s,BAS-(BS-2)*s-Z0]]);S=(LZ,BAS-Z0);C=cv2.warpAffine(g,M,S,flags=cv2.INTER_CUBIC);A=cv2.warpAffine(al,M,S,flags=cv2.INTER_LINEAR).clip(0,1);C=C+.15*(C-cv2.GaussianBlur(C,(0,0),1.5));return C.clip(0,255),(A*A*(3-2*A))[...,None]
def une(n):
    o=cv2.imread(f'../f_h43/{n:04d}.jpg').astype(np.float32);c,A=gars(src(n));o[Z0:BAS,:LZ]=o[Z0:BAS,:LZ]*(1-A)+c*A;return o.clip(0,255).round().astype(np.uint8)
if __name__=='__main__':
    from multiprocessing import get_context
    cv2.setNumThreads(1)
    if len(sys.argv)>1:
        with get_context('fork').Pool(4) as p:T=p.map(une,[int(x) for x in sys.argv[1].split(',')])
        T=[cv2.resize(x[250:1510],None,fx=.55,fy=.55,interpolation=cv2.INTER_AREA) for x in T];cv2.imwrite('../n/c.png',np.vstack([np.hstack(T[j:j+4]) for j in range(0,len(T),4)]));sys.exit()
    T1=N1/30
    fc=(f"[1:a]asplit=2[x][y];[x]aresample=48000,rubberband=tempo={VIT},asetpts=N/SR/TB,apad,atrim=0:{T1:.4f},afade=t=out:st={T1-.04:.3f}:d=0.04[a];[y]aresample=48000,atrim=0:{FIN-T1:.4f},asetpts=PTS-STARTPTS[b];[a][b]concat=n=2:v=0:a=1,volume=2dB[v];[2:a]aresample=48000,volume=.3,adelay=6900:all=1[w];[v][w]amix=inputs=2:duration=first:normalize=0,alimiter=limit=.9:level=false,afade=t=out:st={FIN-.08:.3f}:d=0.08[o]")
    p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s','1080x1920','-r','30','-i','-','-i','../../n6/ref.mp4','-i','sfx/whoosh.wav','-filter_complex',fc,'-map','0:v','-map','[o]','-vf','scale=out_color_matrix=bt709','-c:v','libx264','-crf','14','-preset','medium','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','192k','-t',f'{FIN:.4f}','-movflags','+faststart','../../V32-pleure.mp4'],stdin=subprocess.PIPE)
    with get_context('fork').Pool(4) as pool:
        for im in pool.imap(une,range(1,N+1),chunksize=4):p.stdin.write(im.tobytes())
    p.stdin.close();sys.exit(p.wait())
