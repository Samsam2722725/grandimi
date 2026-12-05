import json, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
S='/tmp/claude-0/s/926962757214/scratchpad'
k=Kokoro(S+'/kokoro/kokoro.onnx',S+'/kokoro/voices-v1.0.bin')
seg=[
"J'ai testé le site qui te crée une routine posture et étirements, de A à Z. Je vous montre comment ça marche, les gars.",
"Le site, c'est grandimi point com.",
"Au début, t'as un petit questionnaire : ton sexe, ta date de naissance, ta taille, ton poids.",
"Des infos simples à rentrer, franchement, rien de compliqué. La taille de tes parents aussi.",
"Ensuite, ton objectif. Moi, j'ai mis un mètre quatre-vingt-cinq.",
"Après, ton sport, ton sommeil et tes habitudes. C'est hyper important : ça détermine tes jours de repos et tes jours d'étirements.",
"Et là, il te calcule ton potentiel, et il te crée une routine de A à Z.",
"Le lien, c'est grandimi point com.",
]
out=[];t=0.2;parts=[np.zeros(int(0.2*24000),dtype=np.float32)]
for s in seg:
    a,sr=k.create(s,voice='ff_siwis',speed=1.12,lang='fr-fr')
    # rogner silences
    i=np.where(np.abs(a)>0.01)[0];a=a[max(0,i[0]-600):i[-1]+1200]
    d=len(a)/sr;out.append({'texte':s,'debut':round(t,3),'duree':round(d,3)})
    parts+= [a, np.zeros(int(0.15*sr),dtype=np.float32)];t+=d+0.15
sf.write(S+'/voix.wav',np.concatenate(parts),24000)
json.dump(out,open(S+'/voix.json','w'),ensure_ascii=False,indent=1)
print(round(t,2));[print(o['debut'],o['duree']) for o in out]
