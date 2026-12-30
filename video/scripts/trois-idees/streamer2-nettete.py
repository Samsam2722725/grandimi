# agrandit ×2 l'image du streamer (Real-ESRGAN) ; usage : sr.py début fin
import cv2,numpy as np,onnxruntime as o,sys,os,time
op=o.SessionOptions();op.intra_op_num_threads=2;S=o.InferenceSession('sr/sr.onnx',op,providers=['CPUExecutionProvider'])
for i in sorted({min(362,round(37+n*1.1)) for n in range(296)})[int(sys.argv[1])::2]:
    O=f'n8/s/{i:04d}.jpg'
    if os.path.exists(O):continue
    d=np.load(f'det/pf/{i:04d}.npz');f=d['f'].astype(np.float32).clip(0,255);a=(d['n']>0).astype(np.uint8);q=cv2.erode(a,np.ones((5,5),np.uint8)).astype(np.float32)
    w=cv2.GaussianBlur(q,(0,0),5)[...,None];e=cv2.GaussianBlur(f*q[...,None],(0,0),5)/(w+1e-4);f=np.where(q[...,None]>0,f,np.where(w>.002,e,60))
    y,x=np.where(a);x0,x1,y0,y1=max(x.min()-10,0),min(x.max()+11,f.shape[1]),max(y.min()-10,0),min(y.max()+11,f.shape[0])
    c=f[y0:y1,x0:x1].astype(np.float32);t=time.time();r=S.run(None,{'x':c[...,::-1].transpose(2,0,1)[None]/255})[0][0].transpose(1,2,0)[...,::-1]
    r=cv2.resize((r.clip(0,1)*255).astype(np.uint8),((x1-x0)*2,(y1-y0)*2),interpolation=cv2.INTER_AREA);G=np.full((f.shape[0]*2,f.shape[1]*2,3),60,np.uint8);G[y0*2:y1*2,x0*2:x1*2]=r;cv2.imwrite(O[:-4]+'.t.jpg',G,[1,96]);os.replace(O[:-4]+'.t.jpg',O)
    if 0:print(f.shape,c.shape,round(time.time()-t,1),'s',flush=True)
