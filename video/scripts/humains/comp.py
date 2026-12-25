from PIL import Image,ImageFilter
import numpy as np
F=np.asarray(Image.open('pl/00.00.jpg').convert('RGB')).astype('float32')
def pose_sur(f,W=1080):
    g=np.asarray(Image.open(f).convert('RGBA')).astype('float32');a=g[...,3:]/255;pm=np.concatenate([g[...,:3]*a,g[...,3:]],2)
    ch=[np.asarray(Image.fromarray(pm[...,i]).resize((W,W*16//9),Image.BICUBIC)) for i in range(4)]
    a=np.clip(ch[3],0,255)[...,None]/255;return np.clip(np.stack(ch[:3],2)+F*(1-a),0,255)
