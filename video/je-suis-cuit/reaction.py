"""reaction.py <reaction fond vert.mp4> <dossier fonds> <dossier sortie> [vitesse 1.1] [n]
Pose une réaction sur fond vert dans la case de la toise (page-toise.html?gars=0&texte=0).
Le haut du cadre de la réaction tombe pile sur la ligne 1m80 : il ne la dépasse jamais."""
import sys,subprocess,os,numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import gaussian_filter as G,binary_opening
from multiprocessing import Pool
src,fonds,out=sys.argv[1:4];v=float(sys.argv[4]) if len(sys.argv)>4 else 1.1
K=1.875;HAUT,BAS=544,943            # cadre utile de la réaction (576x1024)
LIGNE,SOL,GAUCHE,DROITE=137,462.5,117,522 # case, en unités de la page
e=(SOL-LIGNE)/(BAS-HAUT)*K;X0=76*K;Y0=LIGNE*K
def lire():
    w,h=576,1024
    r=subprocess.run(['ffmpeg','-v','error','-i',src,'-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True).stdout
    return np.frombuffer(r,np.uint8).reshape(-1,h,w,3)
LIBRE=os.environ.get('LIBRE')=='1' # sans toise : même taille que dans la case, posé derrière la case orange
if LIBRE:
    e=.8158*K;X0=52.5*K;SOL=489;Y0=SOL*K-(BAS-HAUT)*e
def masque_libre():
    a=2*K;M=Image.new('L',(2160,3840),255);d=ImageDraw.Draw(M)
    d.rounded_rectangle([51.5*a,481*a,523.5*a,631*a],26*a,fill=0)
    m=np.asarray(M.resize((1080,1920),Image.BOX)).astype(np.float32)/255
    # le clip coupe les bras tout droit sur les côtés : bord net légèrement arrondi, aligné sur la case orange
    y=np.arange(1920)[:,None]/K;x=np.arange(1080)[None]/K
    rentre=1.5+13*(np.clip(440-y,0,None)/170)**2
    m=m*np.clip((x-52.5-rentre)*K+.5,0,1)*np.clip((522.5-rentre-x)*K+.5,0,1)
    return m*np.clip((507-y)*K+.5,0,1)*np.clip((y-Y0/K)/5,0,1)
def masque():
    if LIBRE:return masque_libre()
    M=Image.new('L',(1080*2,1920*2),0);d=ImageDraw.Draw(M);a=2*K
    d.rounded_rectangle([53*a,76*a,522*a,462*a],22*a,fill=255);d.rectangle([0,0,(GAUCHE+.9)*a,3840],fill=0)
    return np.asarray(M.resize((1080,1920),Image.BOX)).astype(np.float32)/255
def perso(im):
    a=im[HAUT:BAS].astype(np.float32)
    w,h=round(576*e),round((BAS-HAUT)*e)
    up=np.stack([np.asarray(Image.fromarray(a[...,c]).resize((w,h),Image.LANCZOS)) for c in range(3)],-1).clip(0,255)
    r,g,b=up[...,0],up[...,1],up[...,2];vert=g-np.maximum(r,b)
    al=1-np.clip((vert-14)/(120-14),0,1)
    al=np.clip((G(al,1.0)-.42)/.5,0,1)          # bord rentré d'un demi-pixel, adouci
    al*=G(binary_opening(al>.5,iterations=3).astype(np.float32),1.5)>.05
    # le vert qui reste sur les bords est ramené au niveau du rouge et du bleu
    up[...,1]=np.minimum(g,np.maximum(r,b)*.5+np.minimum(r,b)*.5+np.where(al>.98,6,0)+ (r-b).clip(0)*0)
    # couleur des bords prise à l'intérieur
    p=(al>.97).astype(np.float32);den=G(p,2.5)+1e-4
    for c in range(3):
        inn=G(up[...,c]*p,2.5)/den;k=np.clip(den*4,0,1)*(1-p);up[...,c]=up[...,c]*(1-k)+inn*k
    if LIBRE:                                   # la dernière ligne est prolongée derrière la case
        n=round(24*K);up=np.concatenate([up,np.repeat(up[-3:-2],n,0)]);al=np.concatenate([al[:-2],np.repeat(al[-3:-2],n+2,0)])
    return up,al
def une(n):
    im=V[min(int(n*v+.5),F-1)];up,al=perso(im)
    f=np.asarray(Image.open(f'{fonds}/{n%60:02d}.png').convert('RGB')).astype(np.float32).copy()
    y0,x0=round(Y0),round(X0);h,w=al.shape;w=min(w,1080-x0)
    A=(al[:,:w]*M[y0:y0+h,x0:x0+w])[...,None]
    f[y0:y0+h,x0:x0+w]=f[y0:y0+h,x0:x0+w]*(1-A)+up[:,:w]*A
    if not LIBRE:f=f*(1-E[...,3:])+E[...,:3]*E[...,3:]
    Image.fromarray(f.round().clip(0,255).astype(np.uint8)).save(f'{out}/{n:03d}.png',compress_level=1)
V=lire()[:-1];F=len(V);M=masque()
if not LIBRE:t=Image.open(f'{fonds}/etiquette.png').convert('RGBA');E=np.asarray(t).astype(np.float32)/255;E=np.concatenate([E[...,:3]*255,E[...,3:]],-1)
N=int(F/v)
if __name__=='__main__':
    os.makedirs(out,exist_ok=True)
    L=[int(x) for x in sys.argv[5].split(',')] if len(sys.argv)>5 else range(N)
    with Pool() as p:p.map(une,L)
    print(N,'images',N/30,'s')
