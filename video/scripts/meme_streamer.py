import sys;from meme_streamer_base import *
import meme_streamer_base as comp
v=sys.argv[1];liste=[int(x) for x in sys.argv[2].split(',')] if len(sys.argv)>2 else None
X='/home/user/grandimi/video/public/sfx/'
conf={'a':(319,39,'viral.mp4',[('whoosh',1.0,.2),('crack',7.0,.25)]),'b':(363,0,'vert.mp4',[('slam',1.5,.2),('ding',7.65,.14)]),'c':(319,39,'viral.mp4',[('tick',.9,.25),('tick',2.15,.25),('tick',3.75,.25),('tick',5.25,.25),('ding',8.05,.16)]),'d':(402,-39,'vert.mp4',[('roulement',0,.12),('tick',.35,.25),('tick',.8,.25),('slam',2.78,.2),('ding',8.7,.14)]),
 'e2':(402,-39,'vert.mp4',[('roulement',0,.12),('slam',2.78,.22),('whoosh',4.65,.2),('ding',6.35,.15)]),
 'd2':(402,-39,'vert.mp4',[('roulement',0,.12),('tick',.35,.25),('tick',.8,.25),('slam',2.78,.22)]),
 'g2':(402,-39,'vert.mp4',[('roulement',0,.12),('tick',.35,.25),('tick',.8,.25),('slam',2.78,.22)]),
 'f2':(402,-39,'vert.mp4',[('roulement',0,.12),('tick',.2,.25),('tick',.65,.25),('tick',1.1,.25),('tick',1.55,.25),('slam',2.78,.22),('whoosh',4.65,.15),('ding',5.9,.15)]),
 'e':(402,-39,'vert.mp4',[('roulement',0,.12),('tick',.1,.2),('slam',2.78,.22),('whoosh',4.65,.2),('crack',9.95,.25)]),
 'f':(402,-39,'vert.mp4',[('roulement',0,.12),('tick',.2,.25),('tick',.65,.25),('tick',1.1,.25),('tick',1.55,.25),('slam',2.78,.22),('ding',8.7,.14)])}[v]
N,d,au,sons=conf
COUPE=v in ('d2','e2','f2','g2')   # réaction dès la première image : la vidéo commence sur « Fallait faire ça avant ! »
if COUPE:
    N=319;sons=[(s,max(0,t-2.8),g) for s,t,g in sons if t>2.7]
    CLE={'e2':(22,85,3,1.3),'f2':(18,92,4,1.45),'d2':(26,78,3,1.2),'g2':(20,88,2,1.35)}[v]   # détourage refait pour chaque vidéo
    NAV0={'e2':6.35,'f2':5.9}.get(v,2.8)
    z=cv2.imread(f'w/r_{v[0]}.png');h=z.shape[0];z=z[round(h*688/760):];NAV=cv2.resize(z,(817,round(z.shape[0]*817/z.shape[1])),interpolation=cv2.INTER_AREA)
    def onglets(f,t):
        q=min(1,max(0,(t-NAV0+.05)/.25))
        if q==0: return f
        q=1-(1-q)**3;h=NAV.shape[0];b=np.repeat(NAV[:,:1],1080,1);b[:,131:948]=NAV;y=1612+round((1-q)*60);f[y:y+h]=(f[y:y+h]*(1-q)+b*q).astype(np.uint8);f[y+h:1760+60]=0;return f
if v in 'bc':
    comp.M=np.float32([[1.35,0,-270],[0,1.35,1600-507*1.35]]);comp.B0,comp.B1=0,1600
vide=Image.new('RGBA',(W,H),(0,0,0,0))
T={'a':(texte(HOOK,541),texte(['T’as moins de 21 ans ?','Calcule ce qu’il te reste'],550)),'b':(texte(['Quand ton pote','découvre enfin sa','taille adulte estimée'],184),)*2,'c':(vide,)*2,'e2':0,'f2':0,'d2':0,'g2':0,'e':(vide,)*2,'f':(vide,)*2,'d':(texte(['Moi à 21 ans quand je vois','ce que j’aurais pu prendre','à 17 ans'],170),)*2}[v]
if v=='d': T=(texte(['Moi à 21 ans qui rentre','mes infos de mes 17 ans'],205),texte(['J’aurais pu faire','1m83'],205));BT=85
if v=='e': T=(texte(['Quand tu sais enfin comment','grandir, mais que t’as','déjà plus de 21 ans'],170),texte(['T’as moins de 21 ans ?','Calcule ce qu’il te reste'],205));BT=325
if v=='f': BT=999
tt=lambda *l,p=62:texte(list(l),(318 if len(l)==2 else 332)-(len(l)-1)*p*.57,p,p*1.14)
PH={'e2':[(0,tt('Quand tu sais enfin','comment grandir, mais que','t’as déjà plus de 21 ans',p=58)),(5.3,tt('À 14 ans,','il te restait 15 cm')),(9.46,tt('T’as moins de 21 ans ?','Calcule ce qu’il te reste'))],
 'd2':[(0,tt('Moi à 21 ans qui rentre','mes infos de mes 17 ans')),(5.3,tt('J’aurais pu faire','1m83'))],'g2':[(0,tt('Moi à 21 ans qui rentre','mes infos de mes 15 ans')),(5.3,tt('J’aurais pu faire','1m78'))],'f2':[(0,vide)]}.get(v)
def tx(n):
    if PH: return [x for a,x in PH if (n-1)/30>=a-.001][-1]
    return T[0] if n<BT else T[1]
OR,RO,BL=(255,130,60),(255,62,48),(80,185,255)
def rim(n):
    t=(n-1)/30
    if v[0] in 'dg' or t<2.8: return OR
    if v=='e2': return RO if t<5 else BL if t<6.35 else OR
    if v=='f2': return RO if t<5 else OR
    if v=='e': return BL if 5.0<t<9.9 else RO
    return OR if 5.05<t<9.8 else RO
def une(n):
    if COUPE:
        o=max(85,n+83);f=cv2.imread(f'f_{v}/{o:04d}.jpg')[...,::-1]
        return onglets(pro(f,max(46,n+44),tx(o),rim(o),cle=CLE),(o-1)/30)
    f=cv2.imread(f'f_{v}/{n:04d}.jpg')[...,::-1]
    if d<0: return pro(f,max(1,n+d),tx(n),rim(n),1-(1-min(1,max(0,(n-36)/9)))**3)
    return image(f,n+d,T[0] if n<249 else T[1])
if liste:
    cv2.imwrite(f't_{v}.jpg',np.hstack([cv2.resize(une(n)[200:1760],None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA) for n in liste]));sys.exit()
cmd=['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r','30','-i','-','-i',au];fc='[1:a]aresample=48000'+(',atrim=1.465,asetpts=PTS-STARTPTS,afade=t=in:d=0.015,anull' if COUPE else ',adelay=1300:all=1' if d<0 else '')+'[v0];';
for i,(s,t,g) in enumerate(sons): cmd+=['-i',X+s+'.wav'];fc+=f'[{i+2}:a]aresample=48000,volume={g},adelay={int(t*1000)}:all=1[v{i+1}];'
fc+=''.join(f'[v{i}]' for i in range(len(sons)+1))+f'amix=inputs={len(sons)+1}:duration=first:normalize=0,alimiter=limit=.97[a]'
cmd+=['-filter_complex',fc,'-map','0:v','-map','[a]','-vf','scale=out_color_matrix=bt709','-c:v','libx264','-crf','16','-preset','fast','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','192k','-t',f'{N/30:.4f}','-movflags','+faststart',f'v2_{v}.mp4']
p=subprocess.Popen(cmd,stdin=subprocess.PIPE)
for n in range(1,N+1): p.stdin.write(une(n).tobytes())
p.stdin.close();sys.exit(p.wait())
