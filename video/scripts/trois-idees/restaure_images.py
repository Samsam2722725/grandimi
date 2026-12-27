import cv2,numpy as np,onnxruntime as o,os,sys
op=o.SessionOptions();op.intra_op_num_threads=4;S=o.InferenceSession('sr.onnx',op,providers=['CPUExecutionProvider'])
os.makedirs('a',exist_ok=True);os.makedirs('b',exist_ok=True)
J=[('b',i) for i in range(2,262)]+[('a',i) for i in range(1,190)]
C={'a':666,'b':946}
for d,i in J:
    f=f'{d}/{i:04d}.jpg'
    if os.path.exists(f):continue
    x=cv2.imread(f'../n2/{d}/{i:04d}.png').astype(int);m=(x[...,1]-np.maximum(x[...,0],x[...,2])<70);m[C[d]:]=0;ys,xs=np.where(m);y0=max(ys.min()-8,0);y1=C[d];x0=max(xs.min()-8,0);x1=min(xs.max()+9,576)
    if d=='b':x=np.where(x>255,255,x)
    c=x[y0:y1,x0:x1].astype(np.float32);y=S.run(None,{'x':c[...,::-1].transpose(2,0,1)[None]/255})[0][0].transpose(1,2,0)[...,::-1]
    y=cv2.resize((y.clip(0,1)*255).astype(np.uint8),((x1-x0)*2,(y1-y0)*2),interpolation=cv2.INTER_AREA)
    O=np.zeros((2048,1152,3),np.uint8);O[:]=(0,250,0);O[y0*2:y1*2,x0*2:x1*2]=y;cv2.imwrite('t.png',O);cv2.imwrite('t.jpg',O,[cv2.IMWRITE_JPEG_QUALITY,97,cv2.IMWRITE_JPEG_SAMPLING_FACTOR,0x111111]);os.replace('t.jpg',f)
