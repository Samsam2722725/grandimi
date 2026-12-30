# Choc mains sur la tête, nouveau schéma, transition blanche et tableau de bord de h37.html (V26). Source 830x576, réduite.
import cv2,numpy as np,sys,subprocess
VIT=1.1;TD=8.42;s=.7;ox=-4;BAS=1495;Z0=1040;LZ=640;W,H=830,576;el=lambda n:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(n,n));X=np.arange(W);Y=np.arange(H)[:,None]
D0=86;SEQ=(list(range(86,171))+list(range(169,86,-1)))*3;N=296;FIN=N/30;T0=6.5
def gars(n):
    g=cv2.imread(f'../../n5/f/{n:04d}.png').astype(np.float32);b,v,r=g[...,0],g[...,1],g[...,2]
    m=(v-np.maximum(b,r)<62).astype(np.uint8);m[-3:]=m[-4]
    k,l,st,_=cv2.connectedComponentsWithStats(m);big=st[1:,4].max()
    for q in range(1,k):
        if st[q,4]<900:m[l==q]=0
    k,l,st,_=cv2.connectedComponentsWithStats(1-m)
    for q in range(1,k):
        if st[q,4]<70:m[l==q]=1
    def tours(q):return [z for z in np.split(q,np.where(np.diff(q)>1)[0]+1) if len(z)>8] if len(q) else []
    for z in tours(np.where(m[:,W-5])[0]):              # bords coupés par la caméra : arrondis
        L=len(z);d=min(26,.4*L)
        for y in z:m[y,int(W-d*(1-max(0,1-((y-z.mean())/(L/2))**2)**.5)):]=0
    for z in tours(np.where(m[4])[0]):
        L=len(z);d=min(22,.35*L) if L>100 else 5
        for x in z:m[:int(d*(1-max(0,1-((x-z.mean())/(L/2))**2)**.5)),x]=0
    if n>=55:                                          # coude : retire les pointes laissées par l'arrondi
        u=cv2.copyMakeBorder(m[:,W-120:],0,0,0,60,cv2.BORDER_CONSTANT,value=0);u=cv2.morphologyEx(u,cv2.MORPH_OPEN,el(61));m[:,W-46:]=u[:,74:120]
    m=(cv2.GaussianBlur(m.astype(np.float32),(0,0),1.2)>.5).astype(np.uint8);m[-6:]=m[-7]
    vt=cv2.dilate(((v-np.maximum(b,r)>25)&(cv2.erode(m,el(5))>0)).astype(np.uint8),el(9))   # vert enfermé dans un bracelet : repeint avec le tissu voisin
    if vt.any():g=cv2.inpaint(g.clip(0,255).astype(np.uint8),vt,5,cv2.INPAINT_TELEA).astype(np.float32);b,v,r=g[...,0],g[...,1],g[...,2]
    g[...,1]=np.minimum(v,np.maximum(b,r)+3)
    q=cv2.erode(m,el(7)).astype(np.float32);w=cv2.GaussianBlur(q,(0,0),2.5)[...,None];e=cv2.GaussianBlur(g*q[...,None],(0,0),2.5)/(w+1e-3);kk=np.clip(w*50,0,1)*(1-cv2.GaussianBlur(q,(0,0),1)[...,None]);g=g*(1-kk)+e*kk
    al=cv2.erode(m,el(3),borderType=cv2.BORDER_REPLICATE).astype(np.float32)*np.clip((W-1-X)/6,0,1)[None]*np.clip(Y/5,0,1);al=cv2.GaussianBlur(al,(0,0),.9)
    M=np.float32([[s,0,ox],[0,s,BAS-(H-2)*s-Z0]]);S=(LZ,BAS-Z0);C=cv2.warpAffine(cv2.GaussianBlur(g,(0,0),.45),M,S,flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE);A=cv2.warpAffine(al,M,S,flags=cv2.INTER_LINEAR).clip(0,1)
    c=np.clip((C+.25*(C-cv2.GaussianBlur(C,(0,0),1.6)))/255,0,1)**.93;return c*255,(A*A*(3-2*A))[...,None]
def une(n):
    o=cv2.imread(f'../f_h37/{n:04d}.jpg').astype(np.float32);c,A=gars(SEQ[round((n-1)*VIT)]);o[Z0:BAS,:LZ]=o[Z0:BAS,:LZ]*(1-A)+c*A
    return o.clip(0,255).round().astype(np.uint8)
if __name__=='__main__':
    from multiprocessing import get_context
    cv2.setNumThreads(1);print(N,FIN)
    if len(sys.argv)>1:
        if sys.argv[1]=='n':sys.exit()
        with get_context('fork').Pool(4) as p:T=p.map(une,[int(x) for x in sys.argv[1].split(',')])
        T=[cv2.resize(x[400:1570],None,fx=.55,fy=.55,interpolation=cv2.INTER_AREA) for x in T];cv2.imwrite('../../n10/c.png',np.vstack([np.hstack(T[j:j+4]) for j in range(0,len(T),4)]));sys.exit()
    fc=(f"[1:a]atrim=0.97:7.35,asetpts=PTS-STARTPTS,aresample=48000,rubberband=tempo={VIT},asetpts=N/SR/TB,asplit=2[x][y];[x][y]acrossfade=d=0.4,volume=2dB,apad,atrim=0:{FIN:.4f}[v];"
        f"[2:a]aresample=48000,volume=.2,adelay={int(T0*1000)}:all=1[w];[3:a]aresample=48000,volume=.28,adelay={int((T0+.62)*1000)}:all=1[p];[4:a]aresample=48000,volume=.28,adelay=8400:all=1[k];[v][w][p][k]amix=inputs=4:duration=first:normalize=0,alimiter=limit=.88:level=false,afade=t=out:st={FIN-.05:.3f}:d=0.05[o]")
    p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s','1080x1920','-r','30','-i','-','-i','../../n5/ref.mp4','-i','sfx/whoosh.wav','-i','sfx/pop.wav','-i','sfx/pop.wav','-filter_complex',fc,'-map','0:v','-map','[o]','-vf','scale=out_color_matrix=bt709','-c:v','libx264','-crf','14','-preset','medium','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','192k','-t',f'{FIN:.4f}','-movflags','+faststart','../../V26-choc.mp4'],stdin=subprocess.PIPE)
    with get_context('fork').Pool(4) as pool:
        for im in pool.imap(une,range(1,N+1),chunksize=4):p.stdin.write(im.tobytes())
    p.stdin.close();sys.exit(p.wait())
