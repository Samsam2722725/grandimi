# découpe la personne (images 1-11) et sa main droite (12-61) dans la vidéo de référence, en 2x ; origine y=560
import cv2,numpy as np
el=lambda n:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(n,n))
_f=None
def fondref():
    global _f
    if _f is None:
        _f=cv2.imread('../../sr/r/fond.png').astype(np.float32)
    return _f
def cle(i):
    x=cv2.imread(f'../../sr/r/{i:04d}.png').astype(np.float32);b,g,r=x[...,0],x[...,1],x[...,2]
    peau=((r-b>24)&(r-g>5))|((x.max(2)<70))
    d=np.abs(x-fondref()).max(2)>34
    m=peau.copy()
    if i>=12:m=d.copy();m[:,:560]=0
    else:m[:,600:]&=d[:,600:];m[:437,460:]|=np.abs(x-fondref()).max(2)[:437,460:]>22
    m[437:]=m[436];x[437:]=x[436]
    m=cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_CLOSE,el(7));m=cv2.morphologyEx(m,cv2.MORPH_OPEN,el(5))
    k,l,s,_=cv2.connectedComponentsWithStats(m)
    for q in range(1,k):
        if s[q,4]<1500:m[l==q]=0
    if i<12:
        z=np.zeros_like(m);z[150:312,225:400]=m[150:312,225:400];m|=cv2.morphologyEx(z,cv2.MORPH_CLOSE,el(27))
    k,l,s,_=cv2.connectedComponentsWithStats(1-m)
    for q in range(1,k):
        if s[q,4]<900 and x[l==q].mean()<222:m[l==q]=1
    m=(cv2.GaussianBlur(m.astype(np.float32),(0,0),2)>.5).astype(np.uint8)
    # vert du bord retiré, couleur prise à l'intérieur
    x[...,1]=np.minimum(g,np.maximum(b,r)+2);q=cv2.erode(m,el(9)).astype(np.float32);w=cv2.GaussianBlur(q,(0,0),4)[...,None];e=cv2.GaussianBlur(x*q[...,None],(0,0),4)/(w+1e-3);kk=np.clip(w*50,0,1)*(1-cv2.GaussianBlur(q,(0,0),1.4)[...,None]);x=x*(1-kk)+e*kk
    return x,cv2.erode(m,el(3),borderType=cv2.BORDER_REPLICATE).astype(np.float32)
if __name__=='__main__':
    T=[]
    for i in(1,4,6,8,10,11,13,17,25,33,40,46,52,56,60):
        x,a=cle(i);a=cv2.GaussianBlur(a,(0,0),1)[...,None];T.append((x*a+np.float32([200,60,200])*(1-a))[:,:800].astype(np.uint8))
    cv2.imwrite('../../n4/o.png',np.vstack([np.hstack(T[j:j+3]) for j in range(0,15,3)]))
