import sherpa_onnx,soundfile as sf,glob,numpy as np
d=glob.glob('m/*parakeet*')[0]
r=sherpa_onnx.OfflineRecognizer.from_transducer(encoder=d+'/encoder.int8.onnx',decoder=d+'/decoder.int8.onnx',joiner=d+'/joiner.int8.onnx',tokens=d+'/tokens.txt',model_type='nemo_transducer',num_threads=3)
a,sr=sf.read('an/e16.wav',dtype='float32')
def T(x,y):
  s=r.create_stream();s.accept_waveform(sr,np.concatenate([np.zeros(3200,'f'),a[int(x*sr):int(y*sr)],np.zeros(4800,'f')]));r.decode_stream(s)
  return s.result.text,[(k,round(x-.2+t,2)) for k,t in zip(s.result.tokens,s.result.timestamps)]
if __name__=='__main__':
  for x,y in[(8.3,19.4),(12,19.4),(10.2,14),(19.4,27.4),(19.4,23.6),(23.5,29.7),(27.4,34.4),(29.6,36.5),(33,38.6),(34.3,44),(36.5,44),(38.7,47.5),(44,50),(50,58),(53.3,63.2),(56,63.2)]:
    print(x,y,T(x,y)[0])
  print(T(29.6,36.5)[1]);print(T(27.4,34.4)[1])
