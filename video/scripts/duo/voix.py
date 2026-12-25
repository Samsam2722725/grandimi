import soundfile as sf,numpy as np,json
from scipy.signal import resample_poly
from kokoro_onnx import Kokoro
k=Kokoro('kok/k.onnx','kok/v.bin')
L=[("Dis ça pour faire rager quelqu'un de plus grand que toi.",1.05,.26),("T'aurais fait un super bonhomme gonflable de station-service.",1.05,.45),("Ça sent quoi, les nuages ?",.98,.5),("Je te paie combien pour être ma girafe ?",1.0,.5),("Et s'il te traite de petit... montre-lui ça.",.98,0)]
out=[np.zeros(1200,'float32')];t=.05;seg=[]
for s,v,g in L:
    ph=k.tokenizer.phonemize(s,'fr-fr');print('ANGLAIS' if '(en)' in ph else 'ok',ph)
    a,sr=k.create(s,voice='ff_siwis',speed=v,lang='fr-fr');z=np.where(abs(a)>.01)[0];a=a[max(0,z[0]-120):z[-1]+900].astype('float32');a[-300:]*=np.linspace(1,0,300)
    seg.append((round(t,3),round(t+len(a)/sr,3)));out+=[a,np.zeros(int(g*sr),'float32')];t+=len(a)/sr+g
v=np.concatenate(out);sf.write('duo/voix.wav',v,sr);print(seg,sr);sf.write('duo/v16.wav',resample_poly(v,2,3).astype('float32'),16000)
n=int(len(v)/sr*30)+1;e=[float(np.sqrt((v[int(i*sr/30):int((i+1.5)*sr/30)]**2).mean()+1e-9)) for i in range(n)];m=np.percentile(e,95);json.dump([round(min(1,x/m),2) for x in e],open('w/env_b.json','w'))
