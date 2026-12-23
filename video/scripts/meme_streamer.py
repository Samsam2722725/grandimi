import sys;from meme_streamer_base import *
v=sys.argv[1]
def sombre(im,y1,mini=.38):
    a=np.asarray(im).astype(np.float32);y=np.arange(H);g=np.ones(H)
    z=(y>=B0+84);g[z]=mini+(1-mini)*np.clip((y[z]-y1)/50,0,1);return Image.fromarray((a*g[:,None,None]).astype(np.uint8))
def sortie(nom,n,audio):
    return subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r','30','-i','-','-i',audio,'-map','0:v','-map','1:a','-c:v','libx264','-crf','16','-preset','fast','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-vf','scale=out_color_matrix=bt709','-c:a','aac','-b:a','192k','-t',f'{n/30:.4f}','-movflags','+faststart',nom],stdin=subprocess.PIPE)
if v=='A':
    f=sombre(decor(Image.open('full_q.png'),5574-380,'grandimi.com'),840);t1,t2=texte(HOOK,541),texte(FIN,550)
    p=sortie('A.mp4',319,'viral.mp4')
    for n in range(1,320): p.stdin.write(image(f,n+39,t1 if n<249 else t2).tobytes())
elif v=='B':
    t=texte(['Quand ton pote','découvre enfin sa','taille adulte estimée'],541)
    s=Image.open('b/calc_sans.png').convert('RGB');fx=Image.open('b/calc_fixe.png').convert('RGB')
    r=1080/430;x,y,w=179.4767*r,454.68*r,71.0466*r
    # carré du rond, sans rotation : la mise en page exacte est lue dans la différence
    df=np.abs(np.asarray(fx).astype(int)-np.asarray(s)).sum(2)>20;df[:1140]=0;df[1310:]=0;df[:,:450]=0;df[:,630:]=0;ys,xs=np.where(df);cx,cy=(xs.min()+xs.max())/2,(ys.min()+ys.max())/2;R=int((xs.max()-xs.min())/2)+4
    print('rond',cx,cy,R);cx,cy=int(round(cx)),int(round(cy));pat=fx.crop((cx-R,cy-R,cx+R,cy+R))
    res=sombre(decor(Image.open('b/res.png'),140,'grandimi.com'),770);p=sortie('B.mp4',363,'vert.mp4')
    for n in range(1,364):
        if n<=44:
            q=s.copy();q.paste(pat.rotate(-(n-1)/30/.9*360,Image.BICUBIC,fillcolor=(10,10,10)),(cx-R,cy-R));f=sombre(decor(q,600,'grandimi.com'),770)
        else: f=res
        p.stdin.write(image(f,n,t).tobytes())
elif v=='D':
    T1=np.median([cv2.imread(f'fr_v/{i:04d}.png') for i in range(20,240,20)],0).astype(np.uint8);T2=np.median([cv2.imread(f'fr_v/{i:04d}.png') for i in range(252,318,6)],0).astype(np.uint8)
    y0,y1=262,455;a,b=T1[y0:y1],T2[y0:y1]
    fil=np.zeros(a.shape[:2],np.uint8);LG=[((163,239),(163,520)),((17,312),(268,442))]
    for p1,p2 in LG: cv2.line(fil,(p1[0],p1[1]-y0),(p2[0],p2[1]-y0),1,5)
    gros=cv2.dilate
    def m(im,rows,x0,x1):
        z=np.zeros(im.shape[:2],np.uint8);z[rows[0]-y0:rows[1]-y0,x0:x1]=1
        noir=(im.max(2)<120).astype(np.uint8)&z
        ep=cv2.dilate(cv2.morphologyEx(noir,cv2.MORPH_OPEN,np.ones((3,3))),np.ones((3,3)))
        noir=noir&(ep|(1-fil))
        f=np.pad((1-noir).astype(np.uint8),1,constant_values=1);cv2.floodFill(f,None,(0,0),2)
        k=(f[1:-1,1:-1]!=2).astype(np.uint8);return cv2.dilate(k,np.ones((5,5)))
    ma=m(a,(265,450),85,492);mb=m(b,(268,412),115,462)
    bg=np.where(mb[...,None]>0,a,b);both=((ma&mb)*255).astype(np.uint8)
    # les filets noirs sont effacés avant le remplissage puis retracés
    bg=cv2.inpaint(bg,both,4,cv2.INPAINT_NS)
    # bord bas du lobe beige : contour lisse à la place du remplissage en escalier
    pt=np.array([(163,398),(178,394),(195,387),(212,376),(228,364),(246,346)],float);X=np.arange(165,246);Y=np.interp(X,pt[:,0],pt[:,1])-y0
    for x,yb in zip(X,Y):
        for y in range(int(350-y0),int(412-y0)):
            if both[y,x] or mb[y,x]:
                c=np.clip(y-yb+.5,0,1);bg[y,x]=(np.array([200,208,217])*(1-c)+np.array([252,253,254])*c)
    bg[90:150,165:250]=np.where(mb[90:150,165:250,None]>0,cv2.GaussianBlur(bg,(3,3),0)[90:150,165:250],bg[90:150,165:250])
    tr=bg.copy()
    for p1,p2 in LG: cv2.line(tr,(p1[0],p1[1]-y0),(p2[0],p2[1]-y0),(45,45,45),1,cv2.LINE_AA)
    ef=cv2.dilate(mb,np.ones((3,3)))[...,None];bg=np.where(ef>0,tr,bg)
    cv2.imwrite('fondD.png',np.vstack([bg,b,ma[...,None].repeat(3,2)*255,mb[...,None].repeat(3,2)*255]))
    al=cv2.GaussianBlur(cv2.dilate(mb,np.ones((5,5))).astype(np.float32),(5,5),0)[...,None]
    t=np.asarray(texte(['Ta taille adulte estimée ?','grandimi.com'],637)).astype(np.float32);ta=t[...,3:]/255;p=sortie('D.mp4',319,'viral.mp4')
    for n in range(1,320):
        im=cv2.imread(f'fr_v/{n:04d}.png')
        if n>=249: im[y0:y1]=(im[y0:y1]*(1-al)+bg*al).round()
        o=cv2.resize(im,(W,H),interpolation=cv2.INTER_LANCZOS4)
        if n>=249:o=(o*(1-ta)+t[...,2::-1]*ta).round().astype(np.uint8)
        p.stdin.write(o.tobytes())
p.stdin.close();sys.exit(p.wait())
