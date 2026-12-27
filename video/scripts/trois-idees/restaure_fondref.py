import cv2,numpy as np,onnxruntime as o
S=o.InferenceSession('sr.onnx',providers=['CPUExecutionProvider']);x=np.median([cv2.imread(f'../n4/r/{i:04d}.png')[560:786,270:400] for i in range(66,150,4)],0).astype(np.float32)
y=S.run(None,{'x':x[...,::-1].transpose(2,0,1)[None]/255})[0][0].transpose(1,2,0)[...,::-1];O=np.full((452,800,3),255,np.uint8);O[:,540:]=cv2.resize((y.clip(0,1)*255).astype(np.uint8),(260,452),interpolation=cv2.INTER_AREA);cv2.imwrite('r/fond.png',O)
