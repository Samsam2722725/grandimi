# monte-167.py <reaction.mp4> <dossier des images de page.cjs> <sortie.mp4>
# Page : node page.cjs <dossier> "age=18&taille=167&poids=60&mere=162&pere=174&res=167"
# Réaction de 2,83 s (« Fallait faire ça avant ! ») à 13,5 s (« … quasiment mort »), cadre à côté du nom incrusté en bas à droite.
import sys,subprocess as sp,numpy as np
from PIL import Image
V,P,O=sys.argv[1:4];T0,N=85/30,320;W,H=576,1026
raw=sp.run(['ffmpeg','-v','error','-i',V,'-vf',f'fps=30,trim=start_frame={85}:end_frame={85+N},setpts=PTS-STARTPTS,scale=in_color_matrix=bt709:out_range=pc,format=rgb24','-f','rawvideo','-'],capture_output=True).stdout
F=np.frombuffer(raw,np.uint8).reshape(-1,H,W,3);assert len(F)==N,len(F)
pg={k:np.asarray(Image.open(f'{P}/p{k}.png').convert('RGB'))[:2242] for k in ('0','A','B','A2','B2')}
X,Y,X1,Y1=411,922,1080,1394;SRC=(31,351.5,487,673.7)
def etat(n):                       # mêmes rythmes que la vidéo copiée : 1,06 s visible, 0,19 s caché, tremblement
    t=n/30
    if t<.25:return '0'
    u=(t-.25)%1.25
    if u>1.06:return '0'
    return ('A' if int(u/.1875)%2==0 else 'B')+('2' if t>=8.0 else '')
A=f'atrim={T0:.4f}:{T0+N/30:.4f},asetpts=PTS-STARTPTS,afade=t=in:d=0.015,afade=t=out:st={N/30-.04:.3f}:d=0.035,volume={sys.argv[4] if len(sys.argv)>4 else 0}dB,alimiter=limit=0.84:level=false:attack=3:release=60,aresample=44100'
p=sp.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','1080x2242','-r','30','-i','-','-i',V,'-map','0:v','-map','1:a','-af',A,'-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-crf','15','-preset','medium','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv','-c:a','aac','-b:a','192k','-t',f'{N/30:.4f}','-movflags','+faststart',O],stdin=sp.PIPE)
for n in range(N):
    o=pg[etat(n)].copy();o[Y:Y1,X:X1]=np.asarray(Image.fromarray(F[n]).resize((X1-X,Y1-Y),Image.LANCZOS,box=SRC));p.stdin.write(o.tobytes())
p.stdin.close();sys.exit(p.wait())
