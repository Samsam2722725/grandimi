# python meme_cta.py h|e2z|g2z|f2z [images]   — à lancer dans le dossier de travail (voir fiche.md)
# Mème du streamer, fin « zoom sur grandimi.com » (fin.js). 319 images, réaction dès la première image.
import sys;from meme_streamer_base import *
v=sys.argv[1];liste=[int(x) for x in sys.argv[2].split(',')] if len(sys.argv)>2 else None
SFX='sfx/';N=319;T0=7.03;OR,RO,BL=(255,130,60),(255,62,48),(80,185,255)
CLE={'h':(22,85,3,1.3),'e2z':(22,85,3,1.3),'f2z':(18,92,4,1.45),'g2z':(20,88,2,1.35)}[v]
sons=[('whoosh',T0,.22),('pop',T0+.72,.3),('pop',9.12,.3)]+{'h':[],'e2z':[('whoosh',1.85,.2),('ding',3.55,.12)],'f2z':[('ding',3.1,.12)],'g2z':[]}[v]
vide=Image.new('RGBA',(W,H),(0,0,0,0))
tt=lambda *l,p=62:texte(list(l),(318 if len(l)==2 else 332)-(len(l)-1)*p*.57,p,p*1.14)
PH={'h':[(0,texte(HOOK,541))],'e2z':[(0,tt('Quand tu sais enfin','comment grandir, mais que','t’as déjà plus de 21 ans',p=58)),(2.5,tt('À 14 ans,','il te restait 15 cm'))],
 'g2z':[(0,tt('Moi à 21 ans qui rentre','mes infos de mes 15 ans')),(2.5,tt('J’aurais pu faire','1m78'))],'f2z':[(0,vide)]}[v]
if v!='h':
    z=cv2.imread(f'r_{v[0]}.png');h=z.shape[0];z=z[round(h*688/760):];NAV=cv2.resize(z,(817,round(z.shape[0]*817/z.shape[1])),interpolation=cv2.INTER_AREA);NAV0={'e2z':3.55,'f2z':3.1,'g2z':-1}[v]
    def onglets(f,t):
        q=min(1,max(0,(t-NAV0+.05)/.25))
        if q==0 or t>=T0+.3: return f
        q=(1-(1-q)**3)*(1-max(0,t-T0)/.3);h=NAV.shape[0];b=np.repeat(NAV[:,:1],1080,1);b[:,131:948]=NAV;y=1612+round((1-q)*60);f[y:y+h]=(f[y:y+h]*(1-q)+b*q).astype(np.uint8);f[y+h:1820]=0;return f
def rim(t):
    if t>=T0+.2: return OR
    if v=='e2z': return RO if t<2.2 else BL if t<3.55 else OR
    if v=='f2z': return RO if t<2.2 else OR
    return OR
def txt(t):
    if t>=T0+.2: return vide
    x=[i for a,i in PH if t>=a-.001][-1]
    if t<=T0: return x
    a=np.asarray(x).copy();a[...,3]=(a[...,3]*(1-(t-T0)/.2)).astype(np.uint8);return Image.fromarray(a)
def une(n):
    t=(n-1)/30;f=cv2.imread(f'../f_{v}/{n:04d}.jpg')[...,::-1];k=max(46,n+44)
    if v=='h': return pro(f,k,txt(t),(0,0,0),bas=1496,cle=CLE,fondu=1,ombre=.22)
    return onglets(pro(f,k,txt(t),rim(t),cle=CLE),t)
if liste:
    cv2.imwrite(f'../pl/c_{v}.jpg',np.hstack([cv2.resize(une(n),None,fx=.36,fy=.36,interpolation=cv2.INTER_AREA) for n in liste]));sys.exit()
cmd=['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r','30','-i','-','-i','vert.mp4'];fc='[1:a]aresample=48000,atrim=1.465,asetpts=PTS-STARTPTS,afade=t=in:d=0.015[v0];'
for i,(s,t,g) in enumerate(sons): cmd+=['-i',SFX+s+'.wav'];fc+=f'[{i+2}:a]aresample=48000,volume={g},adelay={int(t*1000)}:all=1[v{i+1}];'
fc+=''.join(f'[v{i}]' for i in range(len(sons)+1))+f'amix=inputs={len(sons)+1}:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=7,aresample=48000[a]'
cmd+=['-filter_complex',fc,'-map','0:v','-map','[a]','-vf','scale=out_color_matrix=bt709','-c:v','libx264','-crf','17','-preset','fast','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','192k','-t',f'{N/30:.4f}','-movflags','+faststart',f'../cta_{v}.mp4']
p=subprocess.Popen(cmd,stdin=subprocess.PIPE)
cv2.setNumThreads(1)
from multiprocessing import get_context
with get_context('fork').Pool(4) as pool:
    for im in pool.imap(une,range(1,N+1),chunksize=4): p.stdin.write(im.tobytes())
p.stdin.close();sys.exit(p.wait())
