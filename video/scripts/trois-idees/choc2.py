# Deuxième vidéo de la série : choc mains sur la tête, « Optimise de 3 cm ». Source 830x576, réduite, donc sans restauration.
import cv2,numpy as np,sys,subprocess
VIT=1.1;TD=3.42;s=.7;ox=-4;BAS=1495;Z0=1040;LZ=640;W,H=830,576;el=lambda n:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(n,n));X=np.arange(W);Y=np.arange(H)[:,None]
SEQ=list(range(1,169))+list(range(167,109,-1))+list(range(110,169))+list(range(167,117,-1));N=int((len(SEQ)-1)/VIT)+1;FIN=N/30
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
        L=len(z);d=min(22,.35*L)
        for x in z:m[:int(d*(1-max(0,1-((x-z.mean())/(L/2))**2)**.5)),x]=0
    if n>=55:                                          # coude : retire les pointes laissées par l'arrondi
        u=cv2.copyMakeBorder(m[:,W-120:],0,0,0,60,cv2.BORDER_CONSTANT,value=0);u=cv2.morphologyEx(u,cv2.MORPH_OPEN,el(61));m[:,W-46:]=u[:,74:120]
    m=(cv2.GaussianBlur(m.astype(np.float32),(0,0),1.2)>.5).astype(np.uint8);m[-6:]=m[-7]
    g[...,1]=np.minimum(v,np.maximum(b,r)+3)
    q=cv2.erode(m,el(7)).astype(np.float32);w=cv2.GaussianBlur(q,(0,0),2.5)[...,None];e=cv2.GaussianBlur(g*q[...,None],(0,0),2.5)/(w+1e-3);kk=np.clip(w*50,0,1)*(1-cv2.GaussianBlur(q,(0,0),1)[...,None]);g=g*(1-kk)+e*kk
    al=cv2.erode(m,el(3),borderType=cv2.BORDER_REPLICATE).astype(np.float32)*np.clip((W-1-X)/6,0,1)[None]*np.clip(Y/5,0,1);al=cv2.GaussianBlur(al,(0,0),.9)
    M=np.float32([[s,0,ox],[0,s,BAS-(H-2)*s-Z0]]);S=(LZ,BAS-Z0);C=cv2.warpAffine(cv2.GaussianBlur(g,(0,0),.45),M,S,flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE);A=cv2.warpAffine(al,M,S,flags=cv2.INTER_LINEAR).clip(0,1)
    c=np.clip((C+.25*(C-cv2.GaussianBlur(C,(0,0),1.6)))/255,0,1)**.93;return c*255,(A*A*(3-2*A))[...,None]
def une(n):
    t=(n-1)/30;o=cv2.imread(f'../f_h17/{n:04d}.jpg').astype(np.float32);F=o[1404:1560].copy();c,A=gars(SEQ[min(len(SEQ)-1,round((n-1)*VIT))])
    o[Z0:BAS,:LZ]=o[Z0:BAS,:LZ]*(1-A)+c*A;a=min(1,max(0,(t-TD-.12)/.15))
    if a>0:o[1404:1560]=o[1404:1560]*(1-a)+F*a
    return o.clip(0,255).round().astype(np.uint8)
if __name__=='__main__':
    from multiprocessing import get_context
    cv2.setNumThreads(1);print(N,FIN)
    if len(sys.argv)>1:
        if sys.argv[1]=='n':sys.exit()
        with get_context('fork').Pool(4) as p:T=p.map(une,[int(x) for x in sys.argv[1].split(',')])
        T=[cv2.resize(x[400:1570],None,fx=.55,fy=.55,interpolation=cv2.INTER_AREA) for x in T];cv2.imwrite('../n/c.png',np.vstack([np.hstack(T[j:j+4]) for j in range(0,len(T),4)]));sys.exit()
    J1=5.05;R1=FIN-J1+.12
    fc=(f"[1:a]asplit=2[x][y];[x]atrim=0:{J1*VIT:.3f},asetpts=PTS-STARTPTS,aresample=48000,rubberband=tempo={VIT},asetpts=N/SR/TB[a];[y]atrim={7.4-R1*VIT:.3f}:7.4,asetpts=PTS-STARTPTS,aresample=48000,rubberband=tempo={VIT},asetpts=N/SR/TB[b];[a][b]acrossfade=d=0.12,volume=2dB,apad,atrim=0:{FIN:.4f}[v];"
        f"[2:a]aresample=48000,volume=.5,adelay=3000:all=1[w];[3:a]aresample=48000,volume=.9,adelay={int((TD+1.62)*1000)}:all=1[p];[4:a]aresample=48000,adelay={int((TD+1.62)*1000)}:all=1[k];[v][w][p][k]amix=inputs=4:duration=first:normalize=0,alimiter=limit=.9:level=false,afade=t=out:st={FIN-.1:.3f}:d=0.1[o]")
    p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s','1080x1920','-r','30','-i','-','-i','../../n5/ref.mp4','-i','sfx/whoosh.wav','-i','sfx/pop.wav','-f','lavfi','-i',"aevalsrc='.75*exp(-3.2*t)*sin(2*PI*(52*t+9*(1-exp(-9*t))/9*6))':s=48000:d=1.6",'-filter_complex',fc,'-map','0:v','-map','[o]','-vf','scale=out_color_matrix=bt709','-c:v','libx264','-crf','14','-preset','medium','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','192k','-t',f'{FIN:.4f}','-movflags','+faststart','../../V8-choc.mp4'],stdin=subprocess.PIPE)
    with get_context('fork').Pool(4) as pool:
        for im in pool.imap(une,range(1,N+1),chunksize=4):p.stdin.write(im.tobytes())
    p.stdin.close();sys.exit(p.wait())
