# python meme_h10.py [images] — réaction 2 (vert2.mp4), même fond et même fin que h9 ; page h10
import sys,subprocess,cv2,numpy as np
liste=[int(x) for x in sys.argv[1].split(',')] if len(sys.argv)>1 else None
D0=97;N=392-D0;T0=5.5;TL=5.94;BAS=1495;Z0=900;L=600;s=.78
c=cv2.VideoCapture('vert2.mp4');F=[]
while 1:
    ok,f=c.read()
    if not ok:break
    F.append(f)
def cle(f):
    f=f.astype(np.float32);b,g,r=cv2.split(f);m=np.maximum(r,b);a=1-np.clip((np.clip((g-m)/255,0,1)-.06)/.55,0,1);a=np.clip((a-.5)/.42,0,1)
    n,l,st,_=cv2.connectedComponentsWithStats((a>.3).astype(np.uint8))      # miettes
    for k in range(1,n):
        if st[k][4]<900:a[l==k]=0
    bo=cv2.medianBlur((a>.5).astype(np.uint8)*255,13);a=np.minimum(a,cv2.dilate(bo,np.ones((3,3),np.uint8))/255.)   # pointillés du bord
    lim=np.where(r>b,.52*r+.48*b+2,m*.5+(r+b)*.25+2);g=np.minimum(g,lim)      # reflets verts
    a[1053:]=a[1052];p=cv2.merge([b,g,r]);p[1053:]=p[1052]
    x=np.arange(720);q=1-np.clip((x-600)/108,0,1);a=a*(q*q*(3-2*q))[None]     # la main qui sort du cadre s'efface en douceur
    return p,a.astype(np.float32)
def une(n):
    t=(n-1)/30;o=cv2.imread(f'../f_h10/{n:04d}.jpg').astype(np.float32);p,a=cle(F[D0+n-1])
    q=(cv2.erode(a,np.ones((5,5),np.uint8))>.9).astype(np.float32);w=cv2.GaussianBlur(q,(0,0),2.2)[...,None];et=cv2.GaussianBlur(p*q[...,None],(0,0),2.2)/(w+1e-3);k=np.clip(w*50,0,1)*(1-cv2.GaussianBlur(q,(0,0),.7)[...,None]);p=p*(1-k)+et*k   # bord sombre remplacé par la couleur du sujet
    M=np.float32([[s,0,-1],[0,s,BAS-1053*s-Z0]]);C=cv2.warpAffine(p,M,(L,BAS-Z0),flags=cv2.INTER_AREA);A=cv2.warpAffine(cv2.GaussianBlur(a,(0,0),.9),M,(L,BAS-Z0),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    x=np.arange(L);A[:,x>720*s-2]=0;A=np.where(x[None]<595*s,np.clip((A-.25)/.55,0,1),A);C=C+.35*(C-cv2.GaussianBlur(C,(0,0),1.3))
    z=o[Z0:BAS,:L]
    if t>TL:
        lu=cv2.GaussianBlur(np.pad(A,((0,60),(60,0)),mode='edge'),(0,0),16)[:-60,60:,None]*min(1,(t-TL)/.3);z=255-(255-z)*(1-lu*np.array([.30,.38,.46]))
    om=cv2.GaussianBlur(np.pad(A,((0,40),(0,0)),mode='edge'),(0,0),20)[:-40,:,None];z=z*(1-.12*om);A=A[...,None];o[Z0:BAS,:L]=z*(1-A)+C.clip(0,255)*A
    return o.clip(0,255).round().astype(np.uint8)
if __name__=='__main__':
    from multiprocessing import get_context
    cv2.setNumThreads(1)
    if liste:
        with get_context('fork').Pool(4) as p:T=p.map(une,liste)
        T=[cv2.resize(x[400:1510],None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA) for x in T];cv2.imwrite('../n/c.png',np.vstack([np.hstack(T[j:j+4]) for j in range(0,len(T),4)]));sys.exit()
    fc=f"[1:a]aresample=48000,atrim={D0/30:.4f},asetpts=PTS-STARTPTS,afade=t=in:d=0.03[v0];[2:a]aresample=48000,volume=.2,adelay={int(T0*1000)}:all=1[v1];[3:a]aresample=48000,volume=.28,adelay={int(T0*1000+360)}:all=1[v2];[4:a]aresample=48000,volume=.28,adelay=7970:all=1[v3];[v0][v1][v2][v3]amix=inputs=4:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=7,aresample=48000[a]"
    cmd=['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s','1080x1920','-r','30','-i','-','-i','vert2.mp4','-i','sfx/whoosh.wav','-i','sfx/pop.wav','-i','sfx/pop.wav','-filter_complex',fc,'-map','0:v','-map','[a]','-vf','scale=out_color_matrix=bt709','-c:v','libx264','-crf','16','-preset','fast','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','192k','-t',f'{N/30:.4f}','-movflags','+faststart','../cta_h10.mp4']
    p=subprocess.Popen(cmd,stdin=subprocess.PIPE)
    with get_context('fork').Pool(4) as pool:
        for im in pool.imap(une,range(1,N+1),chunksize=4):p.stdin.write(im.tobytes())
    p.stdin.close();sys.exit(p.wait())
