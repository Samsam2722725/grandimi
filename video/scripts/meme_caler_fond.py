# Cale l'image propre fournie par l'utilisateur sur le fond de la vidéo d'origine -> fond_origine.png (1080x1920)
import cv2,numpy as np
I=cv2.imread('/root/.claude/uploads/9c4ca74a-6083-57ba-b8a9-8e9697924f0a/3f70b89e-image.jpg');print(I.shape,'coins',I[600,:4].tolist(),I[600,-4:].tolist(),I[-3:,300].tolist())
F=np.load('../n/orig.npy',mmap_mode='r');A=np.median(F[2:205:4],0).astype(np.uint8);A=cv2.resize(A,(1080,1920),interpolation=cv2.INTER_CUBIC)
m=np.zeros(A.shape[:2],np.uint8);m[430:1490]=255;m[460:800,150:950]=0;m[1080:,:600]=0
s=cv2.SIFT_create(4000);k1,e1=s.detectAndCompute(I,None);k2,e2=s.detectAndCompute(A,m)
q=[p[0] for p in cv2.BFMatcher().knnMatch(e1,e2,2) if p[0].distance<.75*p[1].distance]
p=np.float32([k1[x.queryIdx].pt for x in q]);r=np.float32([k2[x.trainIdx].pt for x in q]);M,i=cv2.estimateAffine2D(p,r,ransacReprojThreshold=2);i=i.ravel()>0
e=np.linalg.norm(p[i]@M[:,:2].T+M[:,2]-r[i],axis=1);print(M.round(4).tolist(),i.sum(),len(q),'écart médian px',np.median(e).round(2),'max',e.max().round(2))
G=cv2.warpAffine(I,M,(1080,1920),flags=cv2.INTER_AREA if 0 else cv2.INTER_CUBIC,borderMode=cv2.BORDER_CONSTANT,borderValue=(255,0,255))
print('hors image',(np.abs(G[424:1495].astype(int)-[255,0,255]).sum(2)<60).any(0).nonzero()[0][[0,-1]] if (np.abs(G[424:1495].astype(int)-[255,0,255]).sum(2)<60).any() else 'aucun')
np.save('../n/M.npy',M);cv2.imwrite('../n/cal.png',G)
cv2.imwrite('../n/cc.png',np.hstack([G[410:1510],A[410:1510],cv2.absdiff(G,A)[410:1510]]))
J=I[:,2:-4];N=M.copy();N[:,2]+=M[:,:2]@[2,0]   # liseré gris de la capture : 2 colonnes à gauche, 4 à droite
G=cv2.warpAffine(J,N,(1080,1920),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE);G[424:1495,:4]=A[424:1495,:4];G[:424]=0;G[1495:]=0;cv2.imwrite('fond_origine.png',G)
