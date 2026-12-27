import cv2,numpy as np
x=cv2.imread('fond_bande.png').astype(int);print(x.shape);g=x.mean(2);m=((x.max(2)-x.min(2)<14)&(g>85)&(g<165)).astype(np.uint8)
m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((3,3),np.uint8));k,l,s,_=cv2.connectedComponentsWithStats(m)
for q in range(1,k):
    if s[q,4]>8000:print(q,s[q])
q=max(range(1,k),key=lambda q:s[q,4]);X,Y,W,H,_=s[q];a=(l==q).astype(np.uint8)[Y:Y+H,X:X+W];a=cv2.morphologyEx(cv2.copyMakeBorder(a,6,6,6,6,0),cv2.MORPH_CLOSE,np.ones((5,5),np.uint8))
b=cv2.resize(a.astype(np.float32),None,fx=2,fy=2,interpolation=cv2.INTER_CUBIC);b=cv2.GaussianBlur(b,(0,0),2.4)
c,_=cv2.findContours((b>.5).astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE);c=max(c,key=cv2.contourArea)[:,0].astype(float)
f=lambda v:np.convolve(np.r_[v[-8:],v,v[:8]],np.ones(9)/9,'same')[8:-8]
c=np.c_[f(c[:,0]),f(c[:,1])][::3];c-=[(c[:,0].min()+c[:,0].max())/2,c[:,1].max()];h=-c[:,1].min();c=c/h*100
print('largeur',np.ptp(c[:,0]));open('sil.js','w').write('window.SIL="M'+'L'.join(f'{p[0]:.2f} {p[1]:.2f}' for p in c)+'Z"')
v=np.zeros((520,300),np.uint8);cv2.fillPoly(v,[np.int32(c*5+[150,510])],255);cv2.imwrite('../../n5/o.png',v)
