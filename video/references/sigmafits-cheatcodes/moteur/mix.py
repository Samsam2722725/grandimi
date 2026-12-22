import json,numpy as np,soundfile as sf,subprocess
from scipy.signal import resample_poly
from math import gcd
X='/home/user/grandimi/video/public/sfx/'
def ld(p):
  a,s=sf.read(p,dtype='float32');a=a.mean(1) if a.ndim>1 else a;g=gcd(48000,s);return resample_poly(a,48000//g,s//g)
v=ld('an/voix.wav');v/=np.abs(v).max();o=np.zeros(len(v),'f');tl=json.load(open('an/tl.json'))
m=ld(X+'music.wav');o+=.08*np.resize(m/np.abs(m).max(),len(o))
w=ld(X+'whoosh.wav');w/=np.abs(w).max()
last=-9
for t,s in tl['shots'][1:]:   # discrets : 1 sur les changements de plan espacés
  if t-last<2.6: continue
  last=t;a=max(0,int((t-.12)*48000));b=min(len(o),a+len(w));o[a:b]+=.15*w[:b-a]
sf.write('an/mix.wav',np.clip((v*.8+o)*.8,-1,1),48000)
subprocess.run('ffmpeg -v error -y -i an/mix.wav -af "highpass=f=70,acompressor=threshold=-18dB:ratio=3:attack=5:release=80,loudnorm=I=-14:TP=-1.5:LRA=7" -ar 48000 an/final.wav',shell=True)
