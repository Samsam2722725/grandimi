import sys;from meme_streamer_base import *
import meme_streamer_base as comp
v=sys.argv[1];liste=[int(x) for x in sys.argv[2].split(',')] if len(sys.argv)>2 else None
X='/home/user/grandimi/video/public/sfx/'
conf={'a':(319,39,'viral.mp4',[('whoosh',1.0,.2),('crack',7.0,.25)]),'b':(363,0,'vert.mp4',[('slam',1.5,.2),('ding',7.65,.14)]),'c':(319,39,'viral.mp4',[('tick',.9,.25),('tick',2.15,.25),('tick',3.75,.25),('tick',5.25,.25),('ding',8.05,.16)]),'d':(402,-39,'vert.mp4',[('roulement',0,.12),('tick',.35,.25),('tick',.8,.25),('slam',2.78,.2),('ding',8.7,.14)])}[v]
N,d,au,sons=conf
if v!='a':
    comp.M=np.float32([[1.35,0,-270],[0,1.35,1600-507*1.35]]);comp.B0,comp.B1=0,1600
vide=Image.new('RGBA',(W,H),(0,0,0,0))
T={'a':(texte(HOOK,541),texte(['T’as moins de 21 ans ?','Calcule ce qu’il te reste'],550)),'b':(texte(['Quand ton pote','découvre enfin sa','taille adulte estimée'],184),)*2,'c':(vide,)*2,'d':(texte(['Moi à 21 ans quand je vois','ce que j’aurais pu prendre','à 17 ans'],170),)*2}[v]
def une(n):
    f=cv2.imread(f'f_{v}/{n:04d}.jpg')[...,::-1]
    if v=='d':
        # le streamer entre par le bas quand l'audio commence
        e=min(1,max(0,(n-36)/9));comp.M=np.float32([[1.35,0,-270],[0,1.35,1600-507*1.35+620*(1-e)**3]])
    return image(f,max(1,n+d),T[0] if n<249 else T[1])
if liste:
    cv2.imwrite(f't_{v}.jpg',np.hstack([cv2.resize(une(n)[130:1640],None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA) for n in liste]));sys.exit()
cmd=['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r','30','-i','-','-i',au];fc='[1:a]aresample=48000'+(',adelay=1300:all=1' if v=='d' else '')+'[v0];';
for i,(s,t,g) in enumerate(sons): cmd+=['-i',X+s+'.wav'];fc+=f'[{i+2}:a]aresample=48000,volume={g},adelay={int(t*1000)}:all=1[v{i+1}];'
fc+=''.join(f'[v{i}]' for i in range(len(sons)+1))+f'amix=inputs={len(sons)+1}:duration=first:normalize=0,alimiter=limit=.97[a]'
cmd+=['-filter_complex',fc,'-map','0:v','-map','[a]','-vf','scale=out_color_matrix=bt709','-c:v','libx264','-crf','16','-preset','fast','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','192k','-t',f'{N/30:.4f}','-movflags','+faststart',f'v2_{v}.mp4']
p=subprocess.Popen(cmd,stdin=subprocess.PIPE)
for n in range(1,N+1): p.stdin.write(une(n).tobytes())
p.stdin.close();sys.exit(p.wait())
