import sys;sys.path.insert(0,'/tmp/claude-0/s/333718746013/scratchpad')
from script import P
import wave,numpy as np,soundfile as sf
from piper import PiperVoice,SynthesisConfig
v=PiperVoice.load('m/vits-piper-fr_FR-tom-medium/fr_FR-tom-medium.onnx')
for i,(t,_,_) in enumerate(P):
  with wave.open(f'an/ph{i:02}.wav','wb') as w: v.synthesize_wav(t,w,syn_config=SynthesisConfig(length_scale=0.8,noise_scale=0.6,noise_w_scale=0.7))
