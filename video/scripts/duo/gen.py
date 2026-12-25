s=open('w/scene.js').read();i=s.index('window.seek=(t,T_)');s=s[:i]
def r(a,b):
    global s;assert a in s,a[:50];s=s.replace(a,b,1)
r("P.g.scale.set(1,1,1)","P.g.scale.setScalar(o.s||1)")
r("w=920,h=1888,tx=cv(w,h,(x)=>{","w=920,h=1888,tx=cv(w*2,h*2,(x)=>{x.scale(2,2);")
r("x.getImageData(34,1690,1,1)","x.getImageData(68,3380,1,1)")
r("x.font='600 54px Inter';x.textAlign='center';x.fillText('grandimi.com',w/2+18,199);const q=w/2-222;","x.font='700 66px Inter';x.textAlign='center';x.fillText('grandimi.com',w/2+22,203);const q=w/2-262;")
r("S.add(decor())","S.add(window.SALON?salon():decor())")
s+=open('duo/duo.js').read();open('w/duo_scene.js','w').write(s)
