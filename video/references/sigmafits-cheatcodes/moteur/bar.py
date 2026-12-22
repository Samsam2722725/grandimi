import cv2,numpy as np
b=cv2.imread('/home/user/grandimi/video/public/episodes/partie-7/images/routine.png')[1930:2072]
H=2080-142
for n,s in(('taille','p1'),('seances','p2'),('routine','p3')):
  i=cv2.imread(f'an/{s}.png')
  i=i[:H] if i.shape[0]>=H else np.vstack([i,np.repeat(i[-1:],H-i.shape[0],0)])
  cv2.imwrite(f'an/site_{n}.png',np.vstack([i,b]));print(i.shape)
