import json,numpy as np,soundfile as sf,subprocess
from scipy.signal import resample_poly
from math import gcd
X='/home/user/grandimi/video/public/sfx/'
def ld(p):
  a,s=sf.read(p,dtype='float32');a=a.mean(1) if a.ndim>1 else a;g=gcd(48000,s);return resample_poly(a,48000//g,s//g)
v=ld('an/voix.wav');v/=np.abs(v).max();o=np.zeros(len(v),'f');tl=json.load(open('an/tl.json'))
m=ld(X+'music.wav');o+=.06*np.resize(m/np.abs(m).max(),len(o))
sf.write('an/mix.wav',np.clip((v*.8+o)*.8,-1,1),48000)
subprocess.run('ffmpeg -v error -y -i an/mix.wav -af "highpass=f=70,acompressor=threshold=-18dB:ratio=3:attack=5:release=80,acompressor=threshold=-14dB:ratio=4:attack=3:release=60:makeup=2,loudnorm=I=-10:TP=-1:LRA=5,volume=7.5dB,alimiter=limit=0.84:level=false" -ar 48000 an/final2.wav',shell=True)
