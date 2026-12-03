import json,re,sys,difflib,unicodedata
D=sys.argv[1];recs=[json.load(open(m)) for m in sys.argv[2:]]
cfg=json.load(open(D+"/script.json"))
BR=re.compile(r"\{([^|}]*)\|([^}]*)\}")
def n(w):return re.sub(r"[^a-z0-9]","",unicodedata.normalize("NFD",w.lower()).encode("ascii","ignore").decode())
# mots prononcés du script, chacun rattaché à son mot affiché
sp=[];disp_all=[]
for pi,p in enumerate(cfg["phrases"]):
  for tok in re.findall(r"[^\s{]*\{[^}]*\}\S*|\S+",p["text"]):
    m=BR.search(tok)
    shown=(BR.sub(r"\1",tok)).replace("*","")
    said=(BR.sub(r"\2",tok)).replace("*","")
    k=len(disp_all);disp_all.append({"p":pi,"w":shown,"key":False,"raw":tok})
    for s in said.split():sp.append((n(s),k))
t=[None]*len(sp)
for rec in recs:
  rw=[n(r["w"]) for r in rec]
  sm=difflib.SequenceMatcher(None,[a for a,_ in sp],rw,autojunk=False)
  for a,b,size in sm.get_matching_blocks():
    for i in range(size):
      if t[a+i] is None:t[a+i]=rec[b+i]["t"]
rec=recs[0]
# interpolation des trous
known=[i for i,x in enumerate(t) if x is not None]
for i in range(len(t)):
  if t[i] is None:
    lo=max([k for k in known if k<i],default=None);hi=min([k for k in known if k>i],default=None)
    if lo is None:t[i]=t[hi]-0.3*(hi-i)
    elif hi is None:t[i]=t[lo]+0.3*(i-lo)
    else:t[i]=t[lo]+(t[hi]-t[lo])*(i-lo)/(hi-lo)
print("mots alignés",len(known),"/",len(t))
first={}
for i,(_,k) in enumerate(sp):first.setdefault(k,t[i])
# mots-clés
inkey=False
for d in disp_all:
  if d["p"]!=getattr(sys,"_lp",-1):inkey=False;sys._lp=d["p"]
  d["key"]=inkey or "*" in d["raw"]
  if d["raw"].count("*")%2==1:inkey=not inkey
phr=[]
for pi,p in enumerate(cfg["phrases"]):
  ws=[{"w":d["w"],"key":d["key"],"t":round(first[k]-0.04,3)} for k,d in enumerate(disp_all) if d["p"]==pi]
  phr.append({"id":p["id"],"start":max(0,round(ws[0]["t"]-0.08,3)),"words":ws})
for i,p in enumerate(phr):p["end"]=round(phr[i+1]["start"] if i+1<len(phr) else rec[-1]["t"]+0.6,3)
import soundfile;dur=round(soundfile.info(D+'/voice/voix.wav').duration,2)
json.dump({"fps":30,"duree":dur,"phrases":phr},open(D+"/timeline.json","w"),ensure_ascii=False,indent=1)
for p in phr:print(p["id"],p["start"]," ".join(f'{w["w"]}@{w["t"]:.1f}' for w in p["words"][:8]))
