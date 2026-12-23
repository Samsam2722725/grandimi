import cv2,numpy as np,sys,subprocess
from PIL import Image,ImageDraw,ImageFont
K=1.875;W,H=1080,1920;B0,B1=422,1496
F='tts2.ttf'
def texte(lignes,y0,taille=68,pas=86.5):
    im=Image.new('RGBA',(W*2,H*2),(0,0,0,0));d=ImageDraw.Draw(im);f=ImageFont.truetype(F,taille*2)
    for i,l in enumerate(lignes): d.text((W,(y0+i*pas)*2),l,font=f,fill='white',stroke_width=13,stroke_fill='black',anchor='mm')
    for i,l in enumerate(lignes): d.text((W,(y0+i*pas)*2),l,font=f,fill='white',anchor='mm')
    return im.resize((W,H),Image.LANCZOS)
def barre(url):
    h=84;im=Image.new('RGB',(W*2,h*2),(32,32,34));d=ImageDraw.Draw(im)
    d.rounded_rectangle((60,22,W*2-60,h*2-22),62,fill=(56,56,59))
    f=ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-SemiBold.otf',76)
    w=d.textlength(url,font=f);x=W-w/2+30
    d.text((x,h),url,font=f,fill='white',anchor='lm')
    c=(170,170,175);lx=x-66;d.rounded_rectangle((lx,h-8,lx+42,h+26),7,fill=c);d.arc((lx+7,h-34,lx+35,h+8),180,360,fill=c,width=7)
    d.line((lx+9,h-20,lx+9,h-6),fill=c,width=6);d.line((lx+32,h-20,lx+32,h-6),fill=c,width=6)
    return im.resize((W,h),Image.LANCZOS)
def decor(page,haut,url):
    im=Image.new('RGB',(W,H),'black');p=page.convert('RGB')
    h=B1-B0-84;c=Image.new('RGB',(W,h),(10,10,10));c.paste(p,(0,-haut));im.paste(c,(0,B0+84));im.paste(barre(url),(0,B0));return im
S=.5625*K;M=np.float32([[S,0,-102*K],[0,S,516*K]])
def streamer(k):
    g=cv2.imread(f'fr_g/{k:04d}.png')
    # flèches d'interface incrustées dans la source, puis bord droit de la webcam adouci
    if (np.abs(g[292,700].astype(int)-g[5,5]).sum()>90):
        z=np.zeros(g.shape[:2],np.uint8);cv2.circle(z,(712,277),12,255,-1);cv2.circle(z,(712,307),12,255,-1);g=cv2.inpaint(g,z,5,cv2.INPAINT_TELEA)
    g=g.astype(np.float32)
    b,gr,r=g[...,0],g[...,1],g[...,2];ex=gr-np.maximum(b,r)
    a=np.clip(1-(ex-25)/110,0,1);g[...,1]=np.minimum(gr,np.maximum(b,r)+6)
    a=a*np.clip((732-np.arange(a.shape[1]))/26,0,1)[None]
    a=cv2.erode(a,np.ones((2,2)));a=cv2.GaussianBlur(a,(3,3),0)
    # couleur du bord : enlève le reste de vert
    A=cv2.warpAffine(a,M,(W,H),flags=cv2.INTER_CUBIC);C=cv2.warpAffine(g,M,(W,H),flags=cv2.INTER_CUBIC)
    A[B1:]=0;A[:B0]=0;return np.clip(A,0,1)[...,None],np.clip(C,0,255)
def image(fond,k,txt):
    f=np.asarray(fond)[...,::-1].astype(np.float32);A,C=streamer(k);o=f*(1-A)+C*A
    t=np.asarray(txt).astype(np.float32);ta=t[...,3:]/255;return (o*(1-ta)+t[...,2::-1]*ta).round().astype(np.uint8)
HOOK=['Quand tu sais enfin','comment grandir, mais','que t’as déjà plus','de 21 ans']
FIN=['Lis la description','si tu veux atteindre','ta taille maximal']
HB=['Quand ton pote','découvre enfin','sa taille adulte','estimée']
