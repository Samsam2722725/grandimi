import soundfile as sf,numpy as np,sherpa_onnx,glob
from math import gcd
from scipy.signal import resample_poly
from kokoro_onnx import Kokoro
k=Kokoro('kok/k.onnx','kok/v.bin')
L=["Si t'as changé de pointure cette année, y a de fortes chances que t'aies pas fini de grandir.","Envoie ça à ton pote qui fait déjà du quarante-cinq.","Tes pieds grandisse en premier. Après, c'est tes jambes. Et ton dôs, en dernier.","Donc si tes chaussures te serrent, t'es sûrement en pleine poussée de croissance.","Ta pointure bouge plus ? T'inquiète. Mets-la en commentaire.","T'as peut-être encore des centimètres à prendre. Mais combien ?","C'est exactement ce que calcule grandimi point com."]
SP=[1.05,1.05,1.0,1.05,1.0,1.02,.95];G=[.18,.22,.2,.2,.22,.2,.0]
out=[np.zeros(1200,'float32')];t=.05;seg=[]
for s in L:
    ph=k.tokenizer.phonemize(s,'fr-fr');print('ANGLAIS' if '(en)' in ph else 'ok',ph)
for i,s in enumerate(L):
    a,sr=k.create(s,voice='ff_siwis',speed=SP[i],lang='fr-fr');z=np.where(abs(a)>.01)[0];a=a[max(0,z[0]-120):z[-1]+900].astype('float32');a[-300:]*=np.linspace(1,0,300)
    seg.append((round(t,3),round(t+len(a)/sr,3)));out+=[a,np.zeros(int(G[i]*sr),'float32')];t+=len(a)/sr+G[i]
v=np.concatenate(out);sf.write('pi/voix.wav',v,sr);print(seg,len(v)/sr)
d=glob.glob('sherpa-onnx-nemo*')[0]
r=sherpa_onnx.OfflineRecognizer.from_transducer(encoder=d+'/encoder.int8.onnx',decoder=d+'/decoder.int8.onnx',joiner=d+'/joiner.int8.onnx',tokens=d+'/tokens.txt',model_type='nemo_transducer',num_threads=4)
w=resample_poly(v,2,3).astype('float32')
for a0,b0 in seg:
    st=r.create_stream();st.accept_waveform(16000,np.concatenate([w[int(a0*16000):int(b0*16000)],np.zeros(4800,'float32')]));r.decode_stream(st)
    o=[]
    for tk,ts in zip(st.result.tokens,st.result.timestamps):
        if tk.startswith(' ') or not o:o.append([tk.strip(),round(a0+ts,2)])
        else:o[-1][0]+=tk
    print(o)
