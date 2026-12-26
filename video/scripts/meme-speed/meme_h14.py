# python meme_h14.py [images] — Speed (fond vert) devant l'hypophyse, glissement fluide vers le vrai tableau de bord, sans zoom. Aucun texte d'accroche.
import cv2,numpy as np,sys,subprocess,os
SRC=os.environ.get('SRC','../../speed/s');FV=os.environ.get('FV','fv.mp4');N=int(os.environ.get('N',414));s=1.27;ox=-26;BAS=1495;oy=BAS-943*s;Z0=960;LZ=740;T0=6.45;DUR=.75;TL=T0+.3
BASE=cv2.imread('../f_h13/0001.jpg').astype(np.float32);BANDE=np.vstack([BASE[424:1495],cv2.imread('dash14.png').astype(np.float32)])
K3=np.ones((3,3),np.uint8);X=np.arange(576)
def fond(n):
    # glissement vertical fluide de l'image vers le tableau de bord, avec flou de mouvement
    o=BASE.copy();acc=0
    for k in range(48):
        u=min(1,max(0,((n-1+(k/48-.5)*.6)/30-T0)/DUR));e=u**3*(10-15*u+6*u*u);y=e*1071;M=np.float32([[1,0,0],[0,1,-y]]);acc=acc+cv2.warpAffine(BANDE,M,(1080,1071),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
        if u in(0,1) and k==0 and not 0<((n-1+.3)/30-T0)/DUR<1:acc=acc*48;break
    o[424:1495]=acc/48;return o
def une(n):
    t=(n-1)/30;o=fond(n);g=cv2.imread(f'{SRC}/{n:04d}.png').astype(np.float32);b,v,r=g[...,0],g[...,1],g[...,2]
    m=(v-np.maximum(b,r)<70).astype(np.uint8);k,l,st,_=cv2.connectedComponentsWithStats(m)
    for q in range(1,k):
        if st[q,4]<250 or (st[q,0]>430 and st[q,4]<3500):m[l==q]=0
    k,l,st,_=cv2.connectedComponentsWithStats(1-m)
    for q in range(1,k):
        if st[q,4]<60:m[l==q]=1
    m[940:]=m[939];g[940:]=g[939]                                   # liseré noir du bas
    if m[:,568].any():m[:,569:]=m[:,568:569];g[:,567:]=g[:,566:567]
    # bras coupés net par la webcam : coupe arrondie à droite et en haut
    hi=np.where(m.any(1))[0][0]
    def tours(q): return [z for z in np.split(q,np.where(np.diff(q)>1)[0]+1) if len(z)>6] if len(q) else []
    for z in tours(np.where(m[:,564])[0]):
        bas=z[-1]>=930;L=len(z);h=L if bas else L/2;c0=z[-1] if bas else z.mean();d=min(46,.4*L)
        for yy in z:m[yy,int(570-d*(1-max(0,1-((yy-c0)/h)**2)**.5)):]=0
    for z in tours(np.where(m[hi+3])[0]) if hi<548 else []:
        L=len(z);d=min(16,.3*L)
        for xx in z:m[:int(hi+d*(1-max(0,1-((xx-z.mean())/(L/2))**2)**.5)),xx]=0
    m=(cv2.GaussianBlur(m.astype(np.float32),(0,0),1.5)>.5).astype(np.uint8);m[940:]=m[936]
    g[...,1]=np.minimum(v,np.maximum(b,r)+4)
    # mains floues teintées par le vert : couleur de peau rétablie
    b,v,r=g[...,0],g[...,1],g[...,2];ja=cv2.GaussianBlur(((v>.8*r)&(r-b>28)&(r>60)&((X<150)|(X>420))[None]&(n<60 or 274<n<290)).astype(np.float32),(0,0),2);ja=np.clip(ja*1.6,0,1)[...,None];lu=.114*b+.587*v+.299*r;g=g*(1-ja)+np.dstack([lu*.68,lu*.92,lu*1.28])*ja
    q=cv2.erode(m,np.ones((5,5),np.uint8)).astype(np.float32);w=cv2.GaussianBlur(q,(0,0),2.2)[...,None];et=cv2.GaussianBlur(g*q[...,None],(0,0),2.2)/(w+1e-3);kk=np.clip(w*50,0,1)*(1-cv2.GaussianBlur(q,(0,0),.7)[...,None]);g=g*(1-kk)+et*kk
    g=cv2.bilateralFilter(g.clip(0,255).astype(np.uint8),5,12,3).astype(np.float32);al=cv2.erode(m,K3,borderType=cv2.BORDER_REPLICATE).astype(np.float32)
    # bords de la webcam (haut et droite) adoucis quand un bras y est coupé
    al*=np.clip((571-X)/16,0,1)[None];y=np.arange(1024);al*=np.clip((y-543)/12,0,1)[:,None]
    M=np.float32([[s,0,ox],[0,s,oy-Z0]]);S=(LZ,BAS-Z0)
    C=cv2.warpAffine(g,M,S,flags=cv2.INTER_LANCZOS4,borderMode=cv2.BORDER_REPLICATE);A=cv2.warpAffine(cv2.GaussianBlur(al,(0,0),1.2),M,S,flags=cv2.INTER_CUBIC)
    A=np.clip((A-.3)/.45,0,1);A=A*A*(3-2*A)
    C=C+.6*(C-cv2.GaussianBlur(C,(0,0),1.6))+.15*(C-cv2.GaussianBlur(C,(0,0),14));p=np.clip(C/255,0,1)**.88;p=p+.12*(p-.5)*(1-np.abs(2*p-1))
    z=o[Z0:BAS,:LZ]
    if t>TL:
        lu=cv2.GaussianBlur(np.pad(A,((0,60),(60,0)),mode='edge'),(0,0),16)[:-60,60:,None]*min(1,(t-TL)/.3);z=255-(255-z)*(1-lu*np.array([.30,.38,.46]))
    om=cv2.GaussianBlur(np.pad(A,((0,40),(0,0)),mode='edge'),(0,0),20)[:-40,:,None];z=z*(1-.12*om);A=A[...,None];o[Z0:BAS,:LZ]=z*(1-A)+p.clip(0,1)*255*A
    return o.clip(0,255).round().astype(np.uint8)
if __name__=='__main__':
    from multiprocessing import get_context
    cv2.setNumThreads(1)
    if len(sys.argv)>1:
        L=[int(x) for x in sys.argv[1].split(',')]
        with get_context('fork').Pool(4) as p:T=p.map(une,L)
        T=[cv2.resize(x[400:1510],None,fx=.45,fy=.45,interpolation=cv2.INTER_AREA) for x in T];c=4
        while len(T)%c:T.append(T[0]*0)
        cv2.imwrite('../n/c.png',np.vstack([np.hstack(T[j:j+c]) for j in range(0,len(T),c)]));sys.exit()
    D=N/30;fc=(f'[0:a]aresample=48000,atrim=0:{D:.4f},loudnorm=I=-15:TP=-1.5:LRA=11,aresample=48000,afade=t=out:st={D-.12:.3f}:d=0.12[v0];[1:a]aresample=48000,volume=.2,adelay={int(T0*1000+100)}:all=1[v1];[v0][v1]amix=inputs=2:duration=first:normalize=0,alimiter=limit=.84:level=false[a]').replace('[0:a]','[4:a]')
    p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s','1080x1920','-r','30','-i','-','-i','sfx/whoosh.wav','-i','sfx/pop.wav','-i','sfx/whoosh.wav','-i',FV,'-filter_complex',fc,'-map','0:v','-map','[a]','-vf','scale=out_color_matrix=bt709','-c:v','libx264','-crf','16','-preset','fast','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','192k','-t',f'{D:.4f}','-movflags','+faststart','../../VIDEO-13-speed.mp4'],stdin=subprocess.PIPE)
    with get_context('fork').Pool(4) as pool:
        for im in pool.imap(une,range(1,N+1),chunksize=4):p.stdin.write(im.tobytes())
    p.stdin.close();sys.exit(p.wait())
