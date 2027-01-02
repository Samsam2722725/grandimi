// Tableau de bord fourni par l'utilisateur (IMG_1975), refait en vectoriel aux mêmes coordonnées (555 x 480)
window.DASH=(P,URLT=20)=>{const T=(x,y,s,w,t,a='middle',c='#fff')=>`<text x="${x}" y="${y}" text-anchor="${a}" fill="${c}" style="font:${w} ${s}px ${P}">${t}</text>`;
return `<defs><linearGradient id=dg1 x1=0 y1=0 x2=0 y2=1><stop offset=0 stop-color=#1f1f1f /><stop offset=1 stop-color=#0d0d0d /></linearGradient><linearGradient id=dg2 x1=0 y1=0 x2=0 y2=1><stop offset=0 stop-color=#ff7a00 /><stop offset=1 stop-color=#ff6200 /></linearGradient><linearGradient id=dg3 x1=0 y1=0 x2=0 y2=1><stop offset=0 stop-color=#272728 /><stop offset=1 stop-color=#323234 /></linearGradient><linearGradient id=dg4 x1=0 y1=0 x2=0 y2=1><stop offset=0 stop-color=#ff7a00 stop-opacity=.42 /><stop offset=1 stop-color=#ff7a00 stop-opacity=0 /></linearGradient><linearGradient id=dg5 x1=0 y1=0 x2=0 y2=1><stop offset=0 stop-color=#8a3b04 /><stop offset=1 stop-color=#4a1f03 /></linearGradient><linearGradient id=dg6 x1=0 y1=0 x2=0 y2=1><stop offset=0 stop-color=#1b1b1b /><stop offset=1 stop-color=#262626 /></linearGradient><filter id=lu x=-20% y=-40% width=140% height=180%><feGaussianBlur stdDeviation=3.2 /></filter></defs>
<rect x=16 y=4 width=523 height=35.5 rx=13 fill=url(#dg3) /><rect id=barre x=16 y=4 width=523 height=35.5 rx=13 fill=none stroke=#ff7a00 stroke-width=2.6 pathLength=1 stroke-dasharray="1 1" stroke-dashoffset=1 opacity=0 />
${T(35.6,28.2,13,500,'A','start')}${T(46,28.2,21,500,'A','start')}
<g id=cadenas><rect x=204.5 y=18.5 width=12 height=9.8 rx=2 fill=#fff /><path d="M206.8 19V16.6A3.7 3.7 0 0 1 214.2 16.6V19" stroke=#fff stroke-width=1.6 fill=none /></g>
<g id=url>${T(226.6,27,URLT,500,'grandimi.com','start')}</g>
<path d="M515.6 15.6A7.3 7.3 0 1 0 519.6 22" stroke=#fff stroke-width=1.7 fill=none stroke-linecap=round /><path d="M512.3 11.6L516 15.4L512 19" stroke=#fff stroke-width=1.7 fill=none stroke-linecap=round stroke-linejoin=round />
<rect x=28.5 y=54.8 width=248 height=94.8 rx=20 fill=url(#dg1) stroke=#333 stroke-width=.8 />${T(152.5,85.3,21.3,700,'Taille actuelle')}${T(152.5,128.7,45.5,800,'171 cm')}
<rect x=285.2 y=54.6 width=242.6 height=95 rx=20 fill=url(#dg2) />${T(406.5,85.3,21.3,700,'Taille prédite')}${T(406.5,128.7,45.5,800,'172 cm')}
<rect x=27.2 y=159.3 width=501 height=42.4 rx=17 fill=url(#dg6) stroke=#353535 stroke-width=.8 />
<g id=cinq>${T(277.7,190.4,28.8,800,'Tu aurais pu faire <tspan fill="#ff7a10">+5 cm</tspan>')}</g>
<rect x=26.3 y=211.3 width=503 height=160.4 rx=17 fill=url(#dg1) stroke=#2c2c2c stroke-width=.8 /><circle cx=56 cy=231.4 r=7.4 fill=#ff7a00 />${T(76,236.8,19.8,700,'Progression de ta taille','start')}
<rect x=422 y=220.2 width=90 height=23.4 rx=6.5 fill=#2d2d2e stroke=#5a5a5a stroke-width=.9 />${T(467,238.4,19,700,'172 cm')}
<g stroke=#4a4a4a stroke-width=.8>${[259,277.5,296,314.5,333.3,352.2].map(y=>`<path d="M48 ${y}H508" />`).join('')}</g>
<clipPath id=cc><rect id=ccr x=40 y=240 width=480 height=125 /></clipPath><g clip-path=url(#cc)><path d="M50 346C92 314 142 292 200 278C262 263 330 258.4 400 258.2L508 258.2V345H50Z" fill=url(#dg4) /><path d="M50 346C92 314 142 292 200 278C262 263 330 258.4 400 258.2L508 258.2" stroke=#ff7a0a stroke-width=4 fill=none stroke-linecap=round /></g>
<g id=marq><path d="M477.6 270V337" stroke=#fff stroke-width=1.2 stroke-dasharray="7 4.5" /><circle cx=477.6 cy=258.2 r=10 fill=#ff7a0a /><circle cx=477.6 cy=258.2 r=6 fill=#ff7a0a stroke=#fff stroke-width=2 /></g>
<rect x=443 y=337.2 width=69 height=23.3 rx=6.5 fill=#232324 stroke=#5a5a5a stroke-width=.9 />${T(477.5,355,18.8,700,'21 ans')}
<rect x=9 y=392.3 width=537.4 height=75 rx=22 fill=#121212 stroke=#262626 stroke-width=.8 /><rect x=32 y=401.3 width=163.4 height=58.6 rx=16 fill=#ff7a00 opacity=.45 filter=url(#lu) /><rect x=32 y=401.3 width=163.4 height=58.6 rx=16 fill=url(#dg5) stroke=#ff8a1c stroke-width=1.3 />
<path d="M222.3 408V452M373.6 408V452" stroke=#3a3a3a stroke-width=.8 />
<g fill=#fff transform="translate(-1 0)"><rect x=103.6 y=418.8 width=5.4 height=10 rx=1.8 /><rect x=112 y=414 width=5.4 height=14.8 rx=1.8 /><rect x=120.4 y=409.4 width=5.4 height=19.4 rx=1.8 /></g>
<g stroke=#fff stroke-width=1.8 fill=none stroke-linecap=round><rect x=278.8 y=408.6 width=22.4 height=19 rx=4 /><path d="M279 414.7H301M284.6 406.3V410.4M295.4 406.3V410.4" /><circle cx=452.7 cy=411 r=5 /><path d="M442 427.6C442 416 463.4 416 463.4 427.6Z" stroke-linejoin=round /></g>
${T(113.7,446,16,700,'Programme')}${T(290,446,16,700,'Routine')}${T(452.7,446,16,700,'Compte')}`}
