# video de Samuel (restes de fond vert effaces) + fin style PSL ; image i>=T0 -> page h30
import cv2,numpy as np,subprocess,sys
from multiprocessing import Pool
S='/tmp/claude-0/s/324052137277/scratchpad/';REF=S+'n9/ref.mov';T0=534;NF=165;cv2.setNumThreads(1)
PL=cv2.imread(S+'n9/last.png')
def vert(f,s):
    f=f.astype(np.int16);return (f[...,1]-np.maximum(f[...,0],f[...,2])>s)
Y0,Y1,X1=1310,2029,830
PLA=PL[Y0:Y1,:X1]
def net(f):
    z=f[Y0:Y1,:X1];fort=vert(z,105);
    if not fort.any():return f
    n,l=cv2.connectedComponents(vert(z,38).astype(np.uint8));ok=np.unique(l[fort]);m=np.isin(l,ok[ok>0]).astype(np.uint8)
    m=cv2.dilate(m,np.ones((5,5),np.uint8)).astype(np.float32);m=cv2.GaussianBlur(m,(0,0),1)[...,None]
    f=f.copy();f[Y0:Y1,:X1]=(z*(1-m)+PLA*m).round().astype(np.uint8);return f
if __name__=='__main__':
    c=cv2.VideoCapture(REF);A=[int(x) for x in sys.argv[1].split(',')] if len(sys.argv)>1 else None
    if A:
        R=[]
        for i in range(max(A)+1):
            ok,f=c.read()
            if i in A:R.append(np.vstack([cv2.resize(x[1300:2030,:860],None,fx=.55,fy=.55,interpolation=3) for x in (f,net(f))]))
        cv2.imwrite(S+'n9/v.png',np.hstack(R));sys.exit()
    L=(T0+NF)/30;t0=T0/30
    # la fin garde le bruit de grillons de SA video (0,3-5,9 s)
    flt=(f"[1:a]atrim=0:{t0+.25},asetpts=N/SR/TB,afade=t=out:st={t0-.05}:d=0.3[a];[2:a]atrim=0.3:5.9,asetpts=N/SR/TB,afade=t=in:d=0.3,afade=t=out:st=5.2:d=0.3,adelay={int(t0*1000)}:all=1[b];"
         f"[a][b]amix=2:normalize=0:duration=longest,volume=7dB,alimiter=limit=.9:level=0,apad,atrim=0:{L}[o]")
    p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s','1440x2560','-r','30','-i','-','-i',REF,'-i',REF,'-filter_complex',flt,'-map','0:v','-map','[o]','-vf','scale=out_color_matrix=bt709:out_range=tv','-c:v','libx264','-preset','veryfast','-crf','17','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','192k','-ar','44100','-movflags','+faststart','-t',str(L),S+'V18-psl.mp4'],stdin=subprocess.PIPE)
    for i in range(T0):
        ok,f=c.read();p.stdin.write(net(f).tobytes())
    for i in range(1,NF+1):p.stdin.write(cv2.imread(S+f'k7/f_h30/{i:04d}.jpg').tobytes())
    p.stdin.close();p.wait()
