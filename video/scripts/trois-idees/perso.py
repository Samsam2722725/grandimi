# Quatrième vidéo : personnage 3D original (perso-3d.html) posé sur h25.html, zoom sur le lien, bulle
import cv2,numpy as np,sys,subprocess
N=430;FIN=N/30;T1=9.62;X,Y,L,H=0,895,660,600
def une(n):
    o=cv2.imread(f'../f_h25/{n:04d}.jpg').astype(np.float32);p=cv2.imread(f'../../n7/t/seq/{n:04d}.png',-1).astype(np.float32);a=p[...,3:]/255;c=cv2.resize(p[...,:3]*a,(L,H),interpolation=cv2.INTER_AREA);a=cv2.resize(a,(L,H),interpolation=cv2.INTER_AREA)[...,None]
    o[Y:Y+H,X:X+L]=o[Y:Y+H,X:X+L]*(1-a)+c;return o.clip(0,255).round().astype(np.uint8)
if __name__=='__main__':
    from multiprocessing import get_context
    cv2.setNumThreads(1)
    if len(sys.argv)>1:
        T=[cv2.resize(une(int(x))[250:1510],None,fx=.55,fy=.55,interpolation=cv2.INTER_AREA) for x in sys.argv[1].split(',')];cv2.imwrite('../../n7/c.png',np.vstack([np.hstack(T[j:j+4]) for j in range(0,len(T),4)]));sys.exit()
    v="aresample=48000,rubberband=tempo=1.1,asetpts=N/SR/TB,apad"
    fc=f"[1:a]atrim=1.45,asetpts=PTS-STARTPTS,asplit=2[x][y];[x]{v},atrim=0:{T1},afade=t=out:st={T1-.04}:d=0.04[a];[y]{v},atrim=0:{FIN-T1:.4f}[b];[a][b]concat=n=2:v=0:a=1,volume=4.5dB[v];[2:a]aresample=48000,volume=.3,adelay=6000:all=1[w];[v][w]amix=inputs=2:duration=first:normalize=0,alimiter=limit=.9:level=false,afade=t=out:st={FIN-.08:.3f}:d=0.08[o]"
    p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s','1080x1920','-r','30','-i','-','-i','../../n7/ref.mp4','-i','sfx/whoosh.wav','-filter_complex',fc,'-map','0:v','-map','[o]','-vf','scale=out_color_matrix=bt709','-c:v','libx264','-crf','14','-preset','medium','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','192k','-t',f'{FIN:.4f}','-movflags','+faststart','../../V16-perso3d.mp4'],stdin=subprocess.PIPE)
    with get_context('fork').Pool(4) as pool:
        for im in pool.imap(une,range(1,N+1),chunksize=4):p.stdin.write(im.tobytes())
    p.stdin.close();sys.exit(p.wait())
