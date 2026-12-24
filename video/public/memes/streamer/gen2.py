import re
src={k:open(k+'.html').read() for k in 'def'}
g=open('gen.py').read();exec(g[g.index("ST='''"):g.index("FOND=")])
BAR='''<div class=a style="left:0;top:0;width:1080px;height:96px;background:#1c1c1ef5;border-bottom:1.5px solid #ffffff1c"><svg class=a style="left:66px;top:29px" width=110 height=40 fill=none stroke-width=5 stroke-linecap=round stroke-linejoin=round><path d="M20 4L5 20L20 36" stroke=#4b9dff /><path d="M70 4L85 20L70 36" stroke=#5a5a60 /></svg>
<div class=a style="left:178px;top:12px;width:726px;height:72px;border-radius:22px;background:#3a3a3e;overflow:hidden"><div style="height:72px;display:flex;align-items:center;justify-content:center;gap:14px;font-size:42px;font-weight:500"><svg width=27 height=34 viewBox="0 0 27 34"><rect y=14 width=27 height=20 rx=5 fill=#c7c7cc /><path d="M6 15V9a7.5 7.5 0 0115 0v6" stroke=#c7c7cc stroke-width=4 fill=none /></svg>grandimi.com</div><div class=a id=ch style="left:0;bottom:0;height:7px;background:#0a84ff;border-radius:9px"></div></div>
<svg class=a style="left:940px;top:24px" width=48 height=48 fill=none stroke=#4b9dff stroke-width=5 stroke-linecap=round stroke-linejoin=round><path d="M39 17A17 17 0 1 0 41 26"/><path d="M41 6V18H29"/></svg></div>'''
# le vrai écran « Ma taille », découpé en blocs (positions en px CSS de l'app)
Z=2.1;pc=[('c0',20,72,188,100),('c1',222,72,188,100),('mx',20,186,390,91),('c2',20,291,390,246)]
dash=lambda k:'<div id=dash class=a style="left:88.5px;top:-26px;width:903px;height:1300px;transform:scale(.9524);transform-origin:50% 0">'+''.join(f'<div class=a id={n} style="left:{x*Z}px;top:{y*Z}px;width:{w*Z}px;height:{h*Z}px;border-radius:{24*Z}px;'+('background:#1b1b1b;border:3px solid #ff6a2b;display:grid;place-items:center;font-size:66px;font-weight:800;letter-spacing:-.03em"><span>Optimise <b style="color:#ff6a2b;font-weight:800">+4 cm</b></span>' if n=='mx' else f'background:url(r_{k}.png) -{x*Z}px -{y*Z}px/903px auto;overflow:hidden">')+('<div class=a id=ca style="top:206px;bottom:86px;right:0;background:#1b1b1b"></div>' if n=='c2' else '')+'</div>' for n,x,y,w,h in pc)+'<div class=a id=onde style="left:466px;top:151px;width:395px;height:210px;border-radius:50px;border:6px solid #ffd0ad"></div></div>'
DJS='''function tableau(t,Q){const on=t>=Q-.02;$('dash').style.opacity=on?1:0;if(!on)return;const D=(id,a,dy)=>{const q=p(t,a,.55);$(id).style.opacity=cl(q*4);$(id).style.transform=`translateY(${(1-res(q))*dy}px)`};D('c0',Q+.06,70);D('mx',Q+.16,80);D('c2',Q+.28,90);
 const r=p(t,Q,.6);$('c1').style.transform=`scale(${1+.2*(1-res(r))})`;$('c1').style.filter=`brightness(${1+1*(1-out(p(t,Q,.4)))})`;$('c1').style.boxShadow=`0 0 ${50+30*Math.sin(t*4)}px rgba(255,100,40,.45)`;$('onde').style.opacity=1-p(t,Q,.6);$('onde').style.transform=`scale(${1+.3*out(p(t,Q,.6))},${1+.7*out(p(t,Q,.6))})`;
 $('ca').style.left=819*io(p(t,Q+.6,1.5))+'px';
 const b=Math.max(7.8,Q+2.2),z=p(t,b,.5);if(t>=b){$('mx').style.transform=`scale(${1+.05*(1-res(z))})`;$('mx').style.boxShadow=`0 0 ${46+26*Math.sin(t*5)}px rgba(255,106,42,.55)`;$('mx').style.filter=`brightness(${1+.7*(1-out(z))})`}else{$('mx').style.boxShadow='';$('mx').style.filter=''}}
'''
SC='<style>#calc,#corps,#toise,#pr{visibility:hidden}</style><div class="a sc" id=sc style="top:440px;height:1300px;-webkit-mask-image:linear-gradient(#000 88%,transparent)"><div class=a id=lu style="inset:0"></div><div class="a gr"></div><canvas class=a id=pt width=1080 height=1300></canvas>'
FN2=FN.replace('1080,1215','1080,1300').replace('%1215','%1300')
fin='</script>'
def corps_js(s): return s[s.rindex('<script>')+8:s.rindex('</script>')]
# --- 1 : cartilage
s=src['e'];h=s[s.index('<div class="a ch" id=k0'):s.index('<div class=a id=pr')]
for a,b in [('left:44px;top:140px;width:372px','left:66px;top:118px;width:322px'),('left:44px;top:322px;width:372px','left:66px;top:296px;width:322px'),('left:44px;top:480px;width:372px','left:66px;top:450px;width:322px')]: assert a in h;h=h.replace(a,b)
h=h.replace('class=l>Cartilage de croissance','class=l>Cartilage')
j=corps_js(s);j=j[j.index('window.seek'):].replace("window.seek=t=>{barre(t);","window.seek=t=>{barre(t);const Q=6.35;$('cal').style.opacity=1-p(t,Q-.12,.14);tableau(t,Q);if(t>Q+.1){poussiere(t,'255,150,90');$('lu').style.background='radial-gradient(800px 700px at 60% 20%,rgba(110,42,12,.7),transparent)';return}")
open('e2.html','w').write(ST+SC+'<div id=cal class=a style="inset:0"><canvas class=a id=os2 width=700 height=1090 style="left:376px;top:92px;width:620px;height:965px;-webkit-mask-image:linear-gradient(#000 82%,transparent)"></canvas>'+h+'<div class=a id=pr style="left:70px;top:640px;width:396px"><div class=n id=pc style="font-size:104px;line-height:1"></div><div id=et style="font-size:27px;font-weight:600;color:#ffb388"></div></div></div>'+dash('e')+BAR+'</div><script src=os2.b.js></script><script>'+FN2+DJS+j+fin)
# --- 2 : scan du corps
s=src['d'];i=s.index('<canvas class=a id=corps');k=s.index('<div id=calc');q=s.index('<div class=a style="left:660px;top:1000px');h=s[k:q]
h=re.sub(r'top:(\d+)px"',lambda m:f'top:{int(m[1])-22}px"',h)
sty=re.search(r'<style>.*?</style>',s,re.S)[0].replace('left:44px;width:372px','left:66px;width:330px')
j=corps_js(s);tg=j[j.index("let tg="):j.index("window.seek")]
a=j.index(" // calcul : balayage");b=j.index(" // dashboard")
js=tg+"window.seek=t=>{barre(t);poussiere(t,'255,150,90');$('lu').style.background='radial-gradient(800px 700px at 60% 25%,rgba(110,42,12,.7),transparent)';const A=1.3;\n"+j[a:b]+"tableau(t,F)}"
for v in 'dg':
    x=js
    if v=='g': x=x.replace("'17 ans',t=>`${Math.round(10+7*t)}","'',t=>`${Math.round(10+5*t)}").replace("120+52*t","120+48*t").replace("hh=172*","hh=168*").replace("(hh/172)","(hh/168)")
    open(v+'2.html','w').write(ST.replace('</style>','')[:0]+'<!doctype html><meta charset=utf8><link rel=stylesheet href=commun.css>'+sty+SC+'<div class=a style="left:0;top:84px;width:1080px;height:1215px;transform:scale(.85);transform-origin:0 0">'+s[i:k]+'</div>'+h+'<div class=a style="left:70px;top:600px;width:396px"><div class=n id=pc style="font-size:104px;line-height:1"></div><div id=et style="font-size:27px;font-weight:600;color:#ffb388"></div></div></div>'+dash(v)+BAR+'</div><script src=corps.b.js></script><script>'+FN2+DJS+x+fin)
# --- 3 : commentaire et jauge
s=src['f'];i=s.index('<canvas class=a id=ja');k=s.index('<div class="a ch" id=k4');h=s[i:k]
j=corps_js(s);j=j[j.index("const g=$('ja')"):].replace("window.seek=t=>{barre(t);","window.seek=t=>{barre(t);const Q=5.9;$('cal').style.opacity=1-p(t,Q-.12,.14);tableau(t,Q);")
m=j.index(" const k=(id,a)=>");j=j[:m]+'}'
j=j.replace("(5.2*io(p(t,AV+.5,.9))+5.3*o)*(1-fi)","9.5*io(p(t,AV+.3,.7))*(1-fi)")
j=j.replace("FIN,.7)),jeune","FIN+99,.7)),jeune").replace("t<FIN+.35,o=","t<99,o=").replace("t>=FIN+.35?p(t,FIN+.35,.5):","")
com='''<div class=a id=com style="left:66px;top:236px;width:846px;background:#fff;color:#161823;border-radius:26px;padding:18px 26px 22px;transform-origin:15% 100%"><div style="display:flex;gap:16px;align-items:center"><div style="width:52px;height:52px;border-radius:50%;background:linear-gradient(140deg,#8ec5ff,#4b6bff);display:grid;place-items:center;font-weight:800;font-size:27px;color:#fff">A</div><div style="font-size:27px;color:#77787f;font-weight:600">Réponse au commentaire de un_abonne</div></div><div style="font-size:38px;line-height:1.2;font-weight:750;margin-top:12px;letter-spacing:-.02em;white-space:nowrap">J’ai 22 ans, c’est trop tard pour grandir ?</div><div class=a style="left:60px;bottom:-18px;border:18px solid transparent;border-top-color:#fff;border-bottom:0;border-right-width:12px"></div></div>'''
open('f2.html','w').write(ST+com+SC+'<div id=cal class=a style="left:42px;top:110px;width:1080px;height:1180px;transform:scale(.83);transform-origin:0 0">'+h+'</div>'+dash('f')+BAR+'</div><script>'+FN2+DJS+j+fin)
