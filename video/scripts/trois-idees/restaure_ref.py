import cv2,numpy as np,onnxruntime as o,os
op=o.SessionOptions();op.intra_op_num_threads=2;S=o.InferenceSession('sr.onnx',op,providers=['CPUExecutionProvider']);os.makedirs('r',exist_ok=True)
for i in list(range(1,62)):
    x=cv2.imread(f'../n4/r/{i:04d}.png')[560:786,(0 if i<13 else 270):400].astype(np.float32);y=S.run(None,{'x':x[...,::-1].transpose(2,0,1)[None]/255})[0][0].transpose(1,2,0)[...,::-1]
    y=cv2.resize((y.clip(0,1)*255).astype(np.uint8),(x.shape[1]*2,452),interpolation=cv2.INTER_AREA);O=np.full((452,800,3),255,np.uint8);O[:,800-y.shape[1]:]=y;cv2.imwrite(f'r/{i:04d}.png',O)
