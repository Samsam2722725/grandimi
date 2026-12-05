# Placement des SFX (pop sur mots clés, whoosh aux changements de séquence) + mix stéréo + AAC 192k
import json, re, subprocess, numpy as np
S='/tmp/claude-0/s/926962757214/scratchpad/au/'
mots=json.load(open(S+'mots.json')); norm=lambda x:re.sub(r"[^a-zàâçéèêëîïôûùüÿœ'0-9%]","",x.lower()); W=[norm(m['m']) for m in mots]
def trouve(seq,depuis=0):
    for k in range(depuis,len(W)):
        if all(k+j<len(W) and W[k+j]==s for j,s in enumerate(seq)): return k
ancres=[["j'ai"],["aujourd'hui"],["donc","je","vous","montre"],["donc","le","site"],["donc","t'arrives"],["donc","moi"],["après","hop"],["des","simples"],["taille","des","parents"],["hop","ensuite"],["ça","va","déterminer"],["et","les","étirements"],["genre","c'est"],["ensuite","hop"],["et","c'est","grâce"],["donc","voilà"]]
k=0;N=[]
for a in ancres: k=trouve(a,k); N.append(mots[k]['t']); k+=1
fin=json.load(open(S+'rapport.json'))['duree']
O=[0,4,6,8,9,12,16,21,24,29,31,35,38,43,47,49,50.8]; N2=N+[fin-0.3]
warp=lambda t: float(np.interp(t,O,N2))
# changements de séquence de l'original (tête -> téléphone, puis chaque écran)
whoosh=[round(warp(t)-0.15,3) for t in [7.6,15.0,17.5,23.8,29.3,33.8,37.8,43.8]]
cles=[(["5","cm"],0),(["grandimi"],0),(["d'1m85"],0),(["80%"],0),(["z"],0),(["5","cm"],100)]
pops=[]
for seq,d in cles:
    k=trouve(seq,d if d<100 else len(W)-25)
    if k is not None: pops.append(round(mots[k]['t'],3))
inp=['-i',S+'voix_traitee.wav'];fl=['[0:a]aformat=channel_layouts=stereo[v]'];lab=['[v]'];n=1
for t in whoosh:
    inp+=['-i',S+'whoosh.wav'];fl.append(f'[{n}:a]volume=0.12,adelay={int(t*1000)}:all=1,aformat=channel_layouts=stereo[s{n}]');lab.append(f'[s{n}]');n+=1
for t in pops:
    inp+=['-i',S+'pop.wav'];fl.append(f'[{n}:a]volume=0.18,adelay={int(t*1000)}:all=1,aformat=channel_layouts=stereo[s{n}]');lab.append(f'[s{n}]');n+=1
fl.append(''.join(lab)+f'amix=inputs={n}:normalize=0:duration=first,alimiter=limit=0.89:level=false[a]')
subprocess.run(['ffmpeg','-y','-loglevel','error',*inp,'-filter_complex',';'.join(fl),'-map','[a]','-c:a','aac','-b:a','192k','-ar','48000',S+'voix_finale.m4a'],check=True)
json.dump({'whoosh':whoosh,'pops':pops,'segments':N},open(S+'sfx.json','w'))
print('whoosh',whoosh);print('pops',pops)
