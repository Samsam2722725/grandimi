import cv2,numpy as np,glob
V=glob.glob('/root/.claude/uploads/f68f2c7f-b091-5365-979b-2ba0e70f9dd8/b15af2fe*')[0]
c=cv2.VideoCapture(V)
def fr(t): c.set(cv2.CAP_PROP_POS_MSEC,t*1000); return c.read()[1]
def fin(m,n):
  k,l,s,_=cv2.connectedComponentsWithStats(m);m=((l==1+np.argmax(s[1:,4]))*255).astype(np.uint8)
  m=cv2.resize(m,(1080,1920),interpolation=cv2.INTER_CUBIC);m=cv2.GaussianBlur(m,(0,0),3.2);m=np.clip((m.astype(float)-127)*4+127,0,255).astype(np.uint8);cv2.imwrite(f'an/m{n}.png',m);return m
def half(m): # symétrise le bas du corps via la moitié droite
  return m
f=fr(2.68);h=cv2.cvtColor(f,cv2.COLOR_BGR2HSV)
A=((h[...,0]>60)&(h[...,0]<95)&(h[...,2]>140)&(h[...,1]>120)).astype(np.uint8)*255
# entrejambe : triangle net
cv2.fillPoly(A,[np.array([[262,560],[314,560],[312,640],[290,604],[287,598],[284,604],[262,650]])],255);cv2.fillPoly(A,[np.array([[288,602],[322,720],[252,720]])],0) if False else None
f=fr(5.3);B=(f[...,2]>165).astype(np.uint8)*255;cv2.imwrite('an/B2.png',f)
cv2.rectangle(B,(236,480),(336,545),255,-1)
f=fr(5.74);cv2.imwrite('an/C2.png',f);C=(f.max(2)>150).astype(np.uint8)*255
cv2.rectangle(C,(232,480),(344,548),255,-1)
o=[fin(m,n) for m,n in((A,'A'),(B,'B'),(C,'C'))]
cv2.imwrite('an/m2.png',np.hstack([cv2.resize(cv2.imread('an/B2.png'),(360,640)),cv2.resize(cv2.imread('an/C2.png'),(360,640))]+[cv2.cvtColor(cv2.resize(x,(360,640)),8) for x in o]))
