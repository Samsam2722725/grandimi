# vraie réaction (fond vert) dans le carré du calculateur ; usage : streamer.py fond-vert.mp4 fond.png sortie.mp4 [test.png]
import numpy as np,subprocess as sp,sys
from PIL import Image
from scipy import ndimage as nd
FV,FOND,OUT=sys.argv[1:4]
D=43;N=319;W,H=1024,576
CX,CY,CW,CH=198,86,441,417            # recadrage : la coupe nette du buste (y=503) tombe sur le bas du carré
X,Y,L,A=528,548,412,390
raw=sp.run(['ffmpeg','-v','error','-i',FV,'-vf','scale=in_color_matrix=auto:out_range=pc,format=rgb24','-f','rawvideo','-'],capture_output=True).stdout
V=np.frombuffer(raw,np.uint8).reshape(-1,H,W,3)
fond=Image.open(FOND).convert('RGB').crop((0,0,1080,1920));F=np.asarray(fond).astype(np.float32)
yy,xx=np.mgrid[0:A,0:L].astype(np.float32);xx/=L;yy/=A
lum=np.exp(-(((xx-.42)/.62)**2+((yy-.38)/.7)**2))
B=np.stack([20+20*lum,18+17*lum,26+26*lum],-1)
g=np.exp(-(((xx-1.02)/.32)**2+((yy-.3)/.5)**2))[...,None];B=B+g*np.array([46,6,34],np.float32)   # même lueur rose que sur son casque
rng=np.random.default_rng(1)
def carre(k):
    f=V[min(k,len(V)-1)][CY:CY+CH,CX:CX+CW].astype(np.float32)
    v=f[...,1]-np.maximum(f[...,0],f[...,2]);a=1-np.clip((v-18)/70,0,1)
    m=a>.5;l,n=nd.label(m);t=nd.sum(m,l,range(1,n+1));p=np.isin(l,[i+1 for i,q in enumerate(t) if q<260]);a[nd.binary_dilation(p,iterations=2)&~nd.binary_dilation(m&~p,iterations=2)]=0
    a=nd.gaussian_filter(nd.grey_erosion(a,size=(3,3)),.8);a=np.clip((a-.25)/.6,0,1)
    a[-4:]=a[-5]
    f[...,1]=np.minimum(f[...,1],np.maximum(f[...,0],f[...,2])*1.0+4)
    # couleur étendue vers l'extérieur : aucun liseré vert
    s=(a>.92).astype(np.float32);w=nd.gaussian_filter(s,3);e=np.stack([nd.gaussian_filter(f[...,c]*s,3) for c in range(3)],-1)/(w[...,None]+1e-4)
    f=np.where((a>.92)[...,None],f,np.where((w>.01)[...,None],e,f));f[-4:]=f[-5]
    r=lambda x:np.asarray(Image.fromarray(x).resize((L,A),Image.LANCZOS))
    f=np.stack([r(f[...,c].astype(np.float32)) for c in range(3)],-1);a=np.clip(r(a.astype(np.float32)),0,1)[...,None]
    f=f*1.08+4
    return (B*(1-a)+f*a+rng.normal(0,1.1,(A,L,1))).clip(0,255)
def image(n):
    o=F.copy();o[Y:Y+A,X:X+L]=carre(D+n);return o.round().astype(np.uint8)
if len(sys.argv)>4:
    T=[carre(D+n).astype(np.uint8) for n in range(5,N,20)][:16];Image.fromarray(np.vstack([np.hstack(T[i:i+4]) for i in range(0,16,4)])).save(sys.argv[4]);sys.exit()
p=sp.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','1080x1920','-r','30','-i','-','-ss',f'{D/30:.4f}','-i',FV,'-map','0:v','-map','1:a','-af',f'aresample=44100,volume=4dB,alimiter=limit=.89:level=false,afade=t=in:d=0.01,afade=t=out:st={N/30-.05:.3f}:d=0.05','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-crf','14','-preset','medium','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv','-c:a','aac','-b:a','192k','-ac','2','-t',f'{N/30:.4f}','-movflags','+faststart',OUT],stdin=sp.PIPE)
for n in range(N):p.stdin.write(image(n).tobytes())
p.stdin.close();sys.exit(p.wait())
