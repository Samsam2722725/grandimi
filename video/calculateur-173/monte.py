# monte.py <original.mp4> <dossier des images de page.cjs> <sortie.mp4> : 1080×2242, 17,0 s, réaction et son de l'original
import sys,subprocess as sp,numpy as np
from PIL import Image
V,P,O=sys.argv[1:4];W,H,NF=576,1196,273
raw=sp.run(['ffmpeg','-v','error','-i',V,'-frames:v',str(NF),'-vf','scale=in_color_matrix=bt709:out_range=pc,format=rgb24','-f','rawvideo','-'],capture_output=True).stdout
F=np.frombuffer(raw,np.uint8).reshape(-1,H,W,3)
pg={k:np.asarray(Image.open(f'{P}/p{k}.png').convert('RGB'))[:2242] for k in '0AB'}
k=1.875;X,Y,X1,Y1=411,922,1080,1394          # carré de l'original (219-576 × 491-744) à la même place
def etat(f):
    z=f[340:480,270:460].astype(int);n=((z[...,0]>200)&(z[...,1]<110)&(z[...,2]<110)).sum();return '0' if n<300 else 'A' if n>1410 else 'B'
def image(i):
    f=F[i];o=pg[etat(f)].copy();o[Y:Y1,X:X1]=np.asarray(Image.fromarray(f).resize((X1-X,Y1-Y),Image.LANCZOS,box=(X/k,Y/k,X1/k,Y1/k)));return o
N=510   # 17,0 s : le jingle TikTok de l'original commence juste après
p=sp.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','1080x2242','-r','30','-i','-','-i',V,'-map','0:v','-map','1:a','-af',f'afade=t=out:st=16.95:d=0.04','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-crf','15','-preset','medium','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv','-c:a','aac','-b:a','192k','-t',f'{N/30:.4f}','-movflags','+faststart',O],stdin=sp.PIPE)
c=-1
for n in range(N):
    i=min(int(n*16/30+1e-6),NF-1)
    if i!=c:b=image(i).tobytes();c=i
    p.stdin.write(b)
p.stdin.close();sys.exit(p.wait())
