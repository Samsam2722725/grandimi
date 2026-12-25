from comp import *;import subprocess,math,glob,os
W,H=1080,1920;FPS=24;N=int(8.4*FPS)
T=[np.asarray(Image.open(f'txt{i}.png').convert('RGBA')).astype('float32') for i in range(3)]
nz=lambda t,f,s:math.sin(t*f+s)*.6+math.sin(t*f*1.73+2.1*s)*.4
FI=Image.open('fin/07.05.jpg').convert('RGB');rng=np.random.default_rng(3);G=[rng.normal(0,2.2,(H,W,1)).astype('float32') for _ in range(6)]
ff=subprocess.Popen(f'ffmpeg -v error -y -f rawvideo -pix_fmt rgb24 -s {W}x{H} -r {FPS} -i - -vf scale=out_color_matrix=bt709:out_range=tv,format=yuv420p -c:v libx264 -crf 17 -preset medium -colorspace bt709 -color_primaries bt709 -color_trc bt709 muet.mp4',shell=True,stdin=subprocess.PIPE)
for i in range(N):
    t=i/FPS
    if i<146:im=Image.fromarray(pose_sur(f'g/{i+1:04d}.png').astype('uint8'))
    elif i<169:im=Image.open(f'zf/{i+1:04d}.jpg').convert('RGB').resize((W,H),Image.LANCZOS)
    else:im=FI
    k=1-min(1,max(0,(t-6.05)/.6));z=1+.012*k+(.03*(t-7.04) if i>=169 else 0);dx,dy=k*5*nz(t,1.1,1),k*5*nz(t,.9,3);cx,cy=W/2+dx,(H/2+dy)*1 if i<169 else H*.45
    bw,bh=W/z,H/z;x0=cx-bw*(cx/W if i>=169 else .5);y0=cy-bh*(cy/H if i>=169 else .5)
    im=im.transform((W,H),Image.AFFINE,(1/z,0,x0,0,1/z,y0),Image.BICUBIC);a=np.asarray(im).astype('float32')
    n=0 if t<3.25 else 1 if t<4.15 else 2 if t<5.7 else None
    a=a+G[i%6]*(1 if i<169 else .4)
    if n is not None:o=T[n];m=o[...,3:]/255;a=a*(1-m)+o[...,:3]*m
    ff.stdin.write(np.clip(a,0,255).astype('uint8').tobytes())
ff.stdin.close();ff.wait()
