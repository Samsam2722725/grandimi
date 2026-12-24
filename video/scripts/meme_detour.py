# Détourage propre du streamer : enlève fauteuil et lampe rose, bouche les trous, arrondit les coupes de la webcam, lisse les contours.
import cv2,numpy as np,json,os
K3=np.ones((3,3),np.uint8);el=lambda n:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(n,n))
ici=os.path.dirname(os.path.abspath(__file__))
EP={int(k):np.array(v,float) for k,v in json.load(open(ici+'/epaule.json')).items()} if os.path.exists(ici+'/epaule.json') else {}
def lire(i): return cv2.imread(f'{ici}/fr_g/{i+1:04d}.png')
def epaule(i):
    ks=sorted(EP)
    if not ks or i<ks[0]: return None
    a=max(k for k in ks if k<=i);b=min([k for k in ks if k>=i] or [ks[-1]])
    return EP[a] if a==b else EP[a]+(EP[b]-EP[a])*(i-a)/(b-a)
def grande(m):
    n,l,s,_=cv2.connectedComponentsWithStats(m);return (l==1+np.argmax(s[1:,4])).astype(np.uint8)
def detoure(i):
    g=lire(i)
    if np.abs(g[292,700].astype(int)-g[5,5]).sum()>90:                                   # petites flèches d'interface
        z=np.zeros(g.shape[:2],np.uint8);cv2.circle(z,(712,277),12,255,-1);cv2.circle(z,(712,307),12,255,-1);g=cv2.inpaint(g,z,5,cv2.INPAINT_TELEA)
    f=g.astype(np.float32);b,v,r=f[...,0],f[...,1],f[...,2];ex=v-np.maximum(b,r);m=(ex<70).astype(np.uint8);m[:, 731:]=0
    m=grande(m);H,W=m.shape;X,Y=np.meshgrid(np.arange(W),np.arange(H))
    # repère de la tête : milieu du visage
    haut=np.where(m[:, 300:480].any(1))[0][0]
    vis=((r>90)&(r-b>25)&(v>.5*r)&(v<.85*r)&(m>0)&(X<520)&(Y<haut+190)&(Y>haut+40)).astype(np.uint8);cx=int(np.median(X[grande(vis)>0]))
    mx=np.maximum(b,r);mn=np.minimum(np.minimum(b,v),r);zone=(X>cx+38)&(Y<haut+245)&(X<cx+200)
    # la main : peau claire à droite du casque
    pe=((r>88)&(v>.4*r)&(r-b>12)&(X>cx+88)&(m>0)).astype(np.uint8);pe=cv2.morphologyEx(pe,cv2.MORPH_OPEN,K3);k,l,st,_=cv2.connectedComponentsWithStats(pe);main=np.zeros_like(m)
    for q in range(1,k):
        if st[q,4]>1500: main[l==q]=1
    if main.any(): main=cv2.morphologyEx(main,cv2.MORPH_CLOSE,el(9))
    large=cv2.dilate(main,el(11))
    peau=(r>70)&(v>.47*r)
    ch=(zone&(m>0)&(main==0)&(((v<.45*mx)&(mx>38)&(v<62)&~peau)|((b>v+18)&(r>v+30)))).astype(np.uint8)
    # le casque : pixels noirs neutres reliés entre eux ; son enveloppe comble le creux entre arceau et oreillette
    tete=(X>cx+30)&(X<cx+112)&(Y<haut+172)&(Y>haut+4)
    no=(tete&(X>cx+42)&(m>0)&(mx<78)&(mx-mn<20)&(ch==0)&(large==0)).astype(np.uint8);no=cv2.morphologyEx(no,cv2.MORPH_OPEN,el(5))
    casque=np.zeros_like(m);pts=cv2.findNonZero(no)
    if pts is not None: cv2.fillConvexPoly(casque,cv2.convexHull(pts),1)
    casque&=(1-main)
    n=m&(1-(ch&(1-casque)));n|=casque
    # au-dessus de l'épaule : le sombre qui n'est pas le câble s'en va
    ep=(X>cx+84)&(X<cx+185)&(Y>haut+140)&(Y<haut+240)&(casque==0)&(large==0)
    cl=(n&((mx>=95)|peau|(~ep)).astype(np.uint8));cl=cv2.morphologyEx(cl,cv2.MORPH_CLOSE,el(11));ot=(n&(1-cl)&ep.astype(np.uint8));k,l,st,_=cv2.connectedComponentsWithStats(ot);deh=cv2.dilate(1-n,K3)
    for q in range(1,k):
        if (deh[l==q]>0).any(): n[l==q]=0
    o=cv2.morphologyEx(n,cv2.MORPH_OPEN,el(9));n=np.where(zone&(large==0)&(casque==0),o,n).astype(np.uint8)
    # à droite du casque, au-dessus de l'épaule : seule la main a le droit d'être là
    bd=np.where(casque.any(1),W-1-np.argmax(casque[:,::-1],1),cx+100)[:,None];lib=(X>np.maximum(cx+58,bd))&(Y<haut+158)&(casque==0);k,l,st,_=cv2.connectedComponentsWithStats((n&lib).astype(np.uint8))
    for q in range(1,k):
        if not (main[l==q]>0).any(): n[l==q]=0
    e=epaule(i)
    if e is not None and (146<=i<=153 or 180<=i<=201 or i>=228):
        e=colle(f,e)
        if i<262: q=np.linspace(0,1,len(e));e=e+(np.clip((q-.72)/.28,0,1)*9+np.clip((.1-q)/.1,0,1)*4)[:,None]*np.array([.8,-.6])
        p=np.vstack([e,[[e[-1,0]+70,e[-1,1]+6],[e[-1,0]+70,e[0,1]-60],[e[0,0]-4,e[0,1]-60]]]);z=np.zeros_like(n);cv2.fillPoly(z,[np.round(p).astype(np.int32)],1);n&=(1-(z&(1-casque)&(1-large)))
    if e is not None and i>=262:   # ombre noire entre le maillot et le dossier
        z=np.zeros_like(n);cv2.polylines(z,[np.round(e[14:]).astype(np.int32)],False,1,17);n&=1-(z&(cv2.GaussianBlur(mx.astype(np.float32),(0,0),.8)<112)&(casque==0)).astype(np.uint8)
    if main.any():   # main rapide : contour repris de la source, encoches comblées
        z=cv2.dilate(main,el(41));fl=cv2.morphologyEx(m,cv2.MORPH_OPEN,el(13));cl2=cv2.morphologyEx(n,cv2.MORPH_CLOSE,el(25))
        n=np.where(z>0,n|(cl2&m),n).astype(np.uint8)
        if i in (72,73,204,205): fl=cv2.morphologyEx((m&(1-cv2.dilate(((v<.5*r)&(v<60)&(b<70)&(Y<haut+75)).astype(np.uint8),K3))),cv2.MORPH_OPEN,el(15));z=(X>cx+30)&(Y<haut+200);n=np.where(z,n|fl,n).astype(np.uint8)
        if i in (162,163,171,210,211): n=np.where(X>550,cv2.morphologyEx(m,cv2.MORPH_OPEN,el(7)),n).astype(np.uint8)
        if i in (72,73): n=np.where((X>cx+30)&(Y<haut+200),cv2.morphologyEx(m,cv2.MORPH_OPEN,el(9)),n).astype(np.uint8)
        if i in (204,205): n[:210,500:534]=0
        lis=(cv2.GaussianBlur(cv2.copyMakeBorder(cv2.morphologyEx(n,cv2.MORPH_OPEN,el(9)),20,20,20,20,cv2.BORDER_REPLICATE).astype(np.float32),(0,0),2.6)[20:-20,20:-20]>.5).astype(np.uint8);z=cv2.dilate(main,el(15))&(X>cx+70)&(X<722)&(Y>112);n=np.where(z>0,lis,n).astype(np.uint8)
    n=grande(n);inv=1-n;k,l,s,_=cv2.connectedComponentsWithStats(inv)
    for j in range(1,k):
        if s[j,4]<450: n[l==j]=1
    # couleurs : vert et rose retirés, manques du casque en anthracite
    vert=((n>0)&(ex>18)).astype(np.uint8);f=cv2.inpaint(np.clip(f,0,255).astype(np.uint8),cv2.dilate(vert&(1-casque),K3),4,cv2.INPAINT_TELEA).astype(np.float32)
    f[...,1]=np.minimum(f[...,1],np.maximum(f[...,0],f[...,2])+3)
    b,v,r=f[...,0],f[...,1],f[...,2]
    M=np.maximum(b,r);manque=(casque>0)&(X>cx+52)&((vert>0)|(m==0)|((M>38)&(v<.42*M))|((b>v+18)&(r>v+30)))
    s=np.clip(cv2.GaussianBlur(manque.astype(np.float32),(0,0),1.5)*1.6,0,1)[...,None];gr=np.minimum(f.mean(2,keepdims=True)*.18+22,46);f=f*(1-s)+gr*np.array([1.06,1,.97],np.float32)*s
    b,v,r=f[...,0],f[...,1],f[...,2];mag=((b>v+12)&(r>v+12)).astype(np.float32);gau=((X<cx-45)&(Y<haut+165)).astype(np.float32)
    mag=np.clip(cv2.GaussianBlur(mag,(0,0),1.5)*1.5,0,1)[...,None];peauf=np.dstack([np.minimum(b,v*1.0+3),v,np.minimum(r,v*1.7+12)]);gris=np.repeat(np.minimum(f.mean(2,keepdims=True)*.35+18,60),3,2);cible=np.where(gau[...,None]>0,gris,peauf)
    f=f*(1-mag)+cible*mag
    if main.any():   # reflets roses de la lampe sur la main : teinte de peau rétablie, même luminosité
        b,v,r=f[...,0],f[...,1],f[...,2];p=((r>85)&(r>1.42*v)&(b>.92*v)&(cv2.dilate(main,el(21))>0)&(X>cx+66)).astype(np.float32);p=np.clip(cv2.GaussianBlur(p,(0,0),2)*1.5,0,1)[...,None]
        lu=.114*b+.587*v+.299*r;f=f*(1-p)+np.dstack([lu*.68,lu*.92,lu*1.28])*p
    return f.astype(np.float32),n,main
def colle(f,e):
    # accroche la ligne d'épaule au vrai bord du maillot (maillot clair et bleuté, fauteuil plus sombre et chaud)
    q=cv2.GaussianBlur(f[...,0]*1.5-f[...,2]*.3+f[...,1]*.3,(0,0),1.0).astype(np.float32);t=np.gradient(e,axis=0);nn=np.c_[-t[:,1],t[:,0]];nn/=np.linalg.norm(nn,axis=1,keepdims=True)+1e-6   # vers l'intérieur
    if nn[:,1].mean()<0: nn=-nn
    of=np.arange(-6,7);sc=[]
    for d in of:
        a=0
        for w in (1.5,3,4.5):
            pi=(e+nn*(d+w)).astype(np.float32);po=(e+nn*(d-w)).astype(np.float32);a=a+cv2.remap(q,pi[:,0],pi[:,1],1)[:,0]-cv2.remap(q,po[:,0],po[:,1],1)[:,0]
        sc.append(a-abs(d)*5)
    sc=cv2.GaussianBlur(np.array(sc,np.float32),(9,1),2.5);dm=of[sc.argmax(0)].astype(np.float32);dm=cv2.GaussianBlur(cv2.medianBlur(dm[:,None],5),(1,11),3)[:,0]
    return e+nn*(dm+1.0)[:,None]
def arrondi(f,n):
    # la webcam coupe le bras net à droite (x=730) et en haut (y=104) : coins arrondis et léger galbe
    out=n.copy();f[:, 721:749]=cv2.GaussianBlur(f[:, 693:721][:, ::-1],(0,0),1.5)
    def cap(q,lim,d,ins,pose):
        for run in np.split(q,np.where(np.diff(q)>1)[0]+1) if len(q) else []:
            L=len(run)
            if L<8: continue
            a,z=run[0],run[-1];ouvert=z>=500 and pose=='d';h=L if ouvert else L/2;c=z if ouvert else (a+z)/2;D=min(d,.2*L);I=min(ins,.3*L)
            for y in run:
                t=min(1,abs(y+.5-c)/h);u=lim+D*(1-t**2)**.5
                if pose=='d': out[y,int(round(u)):]=0;out[y,lim-1:int(round(u))]=1
                else: w=int(round(2*lim-u));out[:w,y]=0;out[w:lim+1,y]=1
    cap(np.where(n[:507,727])[0],729,16,0,'d');f[96:110]=f[110:124][::-1];hq=np.where(n[107,480:731])[0]+480;cap(hq,106,9,0,'h')
    pr=cv2.copyMakeBorder(out,30,60,0,0,cv2.BORDER_REPLICATE);pr[507+30:]=pr[506+30];ou=cv2.morphologyEx(pr,cv2.MORPH_OPEN,el(27))[30:-60];out[:,695:]=np.where((np.arange(out.shape[0])<503)[:,None],ou[:,695:],out[:,695:])
    if len(hq)>24: ou=cv2.morphologyEx(out,cv2.MORPH_OPEN,el(15));out[:122,500:]=ou[:122,500:]
    return f,grande(out)
def propre(i): f,n,_=detoure(i);return arrondi(f,n)
if __name__=='__main__':
    import sys
    from multiprocessing import Pool
    L=[int(x) for x in sys.argv[2].split(',')];x0,y0,x1,y1=[int(v) for v in sys.argv[3].split(',')];k=float(sys.argv[4]);c=int(sys.argv[5])
    def t(i):
        f,n=propre(i);a=cv2.GaussianBlur(cv2.erode(n,K3).astype(np.float32),(0,0),.8)[...,None];o=(f*a+np.array([225,225,215.])*(1-a))[y0:y1,x0:x1].clip(0,255).astype(np.uint8);o=cv2.resize(o,None,fx=k,fy=k,interpolation=cv2.INTER_CUBIC);cv2.putText(o,str(i),(8,30),0,1,(0,0,255),2);return o
    with Pool(4) as p: T=p.map(t,L)
    while len(T)%c:T.append(T[0]*0)
    cv2.imwrite(sys.argv[1],np.vstack([np.hstack(T[j:j+c]) for j in range(0,len(T),c)]))
