import sys;sys.path.insert(0,'/tmp/claude-0/s/333718746013/scratchpad')
from script import P
import soundfile as sf,numpy as np,glob,sherpa_onnx,json,unicodedata,re,difflib
from scipy.signal import resample_poly
d=glob.glob('m/*parakeet*')[0]
r=sherpa_onnx.OfflineRecognizer.from_transducer(encoder=d+'/encoder.int8.onnx',decoder=d+'/decoder.int8.onnx',joiner=d+'/joiner.int8.onnx',tokens=d+'/tokens.txt',model_type='nemo_transducer',num_threads=4)
n=lambda s:re.sub('[^a-z0-9]','',unicodedata.normalize('NFD',s.lower().replace('œ','oe')).encode('ascii','ignore').decode())
SP={'1':'un','3':'trois','8h':'huitheures','5cm':'cinqcentimetres','casium':'calcium',"s'armé":'sarmer','séance':'seances',"c'est-ce":'cestce'}
out=[];T=0;W=[];S=[]
for i,(t,dsp,sh) in enumerate(P):
  a,sr=sf.read(f'an/ph{i:02}.wav',dtype='float32');e=np.convolve(np.abs(a),np.ones(400)/400,'same');k=np.where(e>0.012)[0];a=a[max(0,k[0]-300):k[-1]+900]
  # raccourcit les pauses internes > 0.14 s
  e=np.convolve(np.abs(a),np.ones(400)/400,'same')<0.008;keep=np.ones(len(a),bool);run=0;lim=int(.12*sr)
  for j,q in enumerate(e):
    run=run+1 if q else 0
    if run>lim: keep[j]=False
  a=a[keep];f=int(.004*sr);a[:f]*=np.linspace(0,1,f);a[-f:]*=np.linspace(1,0,f)
  s=r.create_stream();s.accept_waveform(16000,np.concatenate([resample_poly(a,160,sr//100),np.zeros(4800,'f')]));r.decode_stream(s)
  hyp='';ht=[]
  for tk,ts in zip(s.result.tokens,s.result.timestamps):
    for c in n(tk): hyp+=c;ht.append(ts)
  ws=dsp.split();ref='';st=[]
  for w in ws: st.append(len(ref));ref+=SP.get(w,n(w))
  mp={};
  for m in difflib.SequenceMatcher(None,ref,hyp,autojunk=False).get_matching_blocks():
    for q in range(m.size): mp[m.a+q]=ht[m.b+q]
  L=len(a)/sr;xs=[0]+[x for x in sorted(mp) if x>0]+[len(ref)];ys=[0]+[mp[x] for x in sorted(mp) if x>0]+[L]
  tt=np.maximum.accumulate([float(np.interp(x,xs,ys)) for x in st]);tt=list(tt)
  for q in range(1,len(tt)): tt[q]=max(tt[q],tt[q-1]+.08)
  print(i,f'{L:.2f}',s.result.text,'|',' '.join(f'{x:.2f}' for x in tt), round(len(mp)/len(ref),2))
  for q,w in enumerate(ws):
    W.append((T+tt[q],w))
    if q in sh:S.append((T+tt[q],sh[q]))
  g=.09;out+=[a,np.zeros(int(g*sr),'f')];T+=len(a)/sr+int(g*sr)/sr
o=np.concatenate(out);sf.write('an/voix.wav',o,sr);json.dump({'words':W,'shots':S,'dur':T},open('an/tl.json','w'));print(T)
b=[x for x,_ in S]+[T];print('plans',len(S),[round(y-x,1) for x,y in zip(b,b[1:])])
