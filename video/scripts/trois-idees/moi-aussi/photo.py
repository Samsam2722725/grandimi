# photo fictive (Canva, 150×199) agrandie : mélange lissé / Real-ESRGAN, grain de téléphone. Autre photo : python photo.py fichier.jpg
import cv2,numpy as np,sys
W,H=1080,1448
if len(sys.argv)>1:
    i=cv2.imread(sys.argv[1]);h,w=i.shape[:2];k=max(W/w,H/h);i=cv2.resize(i,None,fx=k,fy=k,interpolation=cv2.INTER_AREA if k<1 else cv2.INTER_CUBIC);y,x=(i.shape[0]-H)//2,(i.shape[1]-W)//2;b=i[y:y+H,x:x+W]
else:
    a=cv2.resize(cv2.imread('g0.png'),(W,H),interpolation=cv2.INTER_CUBIC).astype(float);s=cv2.GaussianBlur(cv2.resize(cv2.imread('g1.png'),(W,H),interpolation=cv2.INTER_CUBIC),(0,0),2.4).astype(float)
    b=.5*a+.5*s;r=np.random.default_rng(1);n=cv2.GaussianBlur(r.normal(0,1,(H,W,3)),(0,0),1.6);b=b+n/n.std()*3
    k=1.2;b=cv2.resize(b,None,fx=k,fy=k,interpolation=cv2.INTER_CUBIC);y,x=int(.111*H*k),int(.1*W)+20;b=b[y:y+H,x:x+W]
cv2.imwrite('w/photo.jpg',b.clip(0,255).astype(np.uint8),[1,95])
