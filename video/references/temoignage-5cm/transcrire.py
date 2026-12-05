import sys, json, numpy as np, soundfile as sf, sherpa_onnx
S='/tmp/claude-0/s/926962757214/scratchpad/'
M=S+'sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8/'
rec=sherpa_onnx.OfflineRecognizer.from_transducer(encoder=M+'encoder.int8.onnx',decoder=M+'decoder.int8.onnx',joiner=M+'joiner.int8.onnx',tokens=M+'tokens.txt',model_type='nemo_transducer')
a,sr=sf.read(sys.argv[1]);
if a.ndim>1:a=a.mean(1)
if sr!=16000:
    import math;n=int(len(a)*16000/sr);a=np.interp(np.linspace(0,len(a)-1,n),np.arange(len(a)),a);sr=16000
# coupe aux silences proches de 9 s
env=np.array([np.abs(a[i:i+160]).max() for i in range(0,len(a)-160,160)])
cuts=[0];pos=0
while pos+9*sr<len(a):
    lo,hi=int((pos+7*sr)/160),int((pos+10*sr)/160);i=lo+int(np.argmin(env[lo:hi]));pos=i*160;cuts.append(pos)
cuts.append(len(a));mots=[]
for c0,c1 in zip(cuts,cuts[1:]):
    s=rec.create_stream();s.accept_waveform(sr,a[c0:c1].astype(np.float32));rec.decode_stream(s);r=s.result
    cur=None
    for tok,t in zip(r.tokens,r.timestamps):
        if tok.startswith(' ') or cur is None:
            if cur:mots.append(cur)
            cur={'m':tok.strip(),'t':round(c0/sr+t,3)}
        else: cur['m']+=tok
    if cur:mots.append(cur)
json.dump(mots,open(sys.argv[2],'w'),ensure_ascii=False)
print(' '.join(m['m'] for m in mots))
