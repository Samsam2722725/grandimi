import cv2,numpy as np,mediapipe as mp,json,glob
fm=mp.solutions.face_mesh.FaceMesh(static_image_mode=False,max_num_faces=1,refine_landmarks=True,min_detection_confidence=.3,min_tracking_confidence=.3)
ho=mp.solutions.hands.Hands(static_image_mode=False,max_num_hands=2,min_detection_confidence=.3,min_tracking_confidence=.3)
O=[]
for f in sorted(glob.glob('r/*.png')):
    g=cv2.imread(f);b,v,r=[g[...,i].astype(int) for i in range(3)];m=(v-np.maximum(b,r)<40);h=g.copy();h[~m]=(200,200,200);x=cv2.cvtColor(h[90:520,0:760],cv2.COLOR_BGR2RGB);x=cv2.resize(x,None,fx=2,fy=2,interpolation=cv2.INTER_CUBIC)
    d={}
    R=fm.process(x)
    if R.multi_face_landmarks:
        L=np.array([[p.x*760,p.y*430+90,p.z*760] for p in R.multi_face_landmarks[0].landmark]);D=lambda a,b:float(np.linalg.norm(L[a]-L[b]))
        e=L[263]-L[33];iod=np.linalg.norm(e);up=L[10]-L[152]
        d=dict(cx=float(L[[10,152,234,454],0].mean()),cy=float(L[[10,152,234,454],1].mean()),iod=float(iod),fh=D(10,152),roll=float(np.arctan2(e[1],e[0])),yaw=float(np.arctan2(e[2],e[0])),pitch=float(np.arctan2(up[2],-up[1])),mo=D(13,14)/iod,mw=D(61,291)/iod,ml=D(0,17)/iod,eg=D(159,145)/iod,ed=D(386,374)/iod,bg=D(105,159)/iod,bd=D(334,386)/iod,bi=D(107,336)/iod)
    H=ho.process(x);d['mains']=[[[round(p.x*760,1),round(p.y*430+90,1)] for p in q.landmark] for q in (H.multi_hand_landmarks or [])]
    y,X=np.where(m[:504]);q=X<235;d['g']=[int(X[q].min()),int(np.median(y[q][X[q]<X[q].min()+12]))] if X.min()<235 else None
    q=X>560;d['d']=[int(X[q].max()),int(y[q].min()),int(np.median(X[q][y[q]<y[q].min()+14]))] if X.max()>560 else None
    O.append(d)
json.dump(O,open('cap.json','w'));print(len(O),sum('cx' in o for o in O),sum(len(o['mains'])>0 for o in O))
