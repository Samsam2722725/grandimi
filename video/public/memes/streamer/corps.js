import * as T from 'three';
// Corps humain en nuage de points : surface d'un volume lisse fait de cônes arrondis fusionnés.
const W=1080,H=1200,R=new T.WebGLRenderer({canvas:document.getElementById('corps'),antialias:true,alpha:true,preserveDrawingBuffer:true});R.setSize(W,H,false);
const S=new T.Scene(),C=new T.PerspectiveCamera(20,W/H,.1,50);C.position.set(0,.98,6.6);C.lookAt(0,.9,0);
const B=[];const c=(a,b,r1,r2,k=.035)=>B.push([a,b,r1,r2,k]),m=(a,b,r1,r2,k)=>{for(const s of[-1,1])c([a[0]*s,a[1],a[2]],[b[0]*s,b[1],b[2]],r1,r2,k)};
c([0,1.665,.012],[0,1.70,-.012],.082,.092);c([0,1.60,.035],[0,1.64,.03],.052,.066,.03);c([0,1.46,-.01],[0,1.58,.0],.056,.052,.03);
c([-.05,1.33,.0],[.05,1.33,.0],.125,.125,.05);m([.02,1.42,-.01],[.17,1.405,-.012],.06,.058,.05);m([.075,1.30,.045],[.1,1.22,.03],.08,.075,.05);c([-.035,1.2,.0],[-.03,1.05,.005],.125,.118,.06);c([.035,1.2,.0],[.03,1.05,.005],.125,.118,.06);m([.10,1.24,-.02],[.075,1.08,-.01],.085,.08,.06);m([.045,1.0,.0],[.07,.93,-.005],.105,.102,.05);m([.07,.93,-.05],[.075,.88,-.045],.075,.075,.04);
m([.185,1.40,-.012],[.2,1.35,-.012],.06,.055,.03);m([.205,1.34,-.012],[.245,1.10,-.02],.05,.038,.02);m([.247,1.09,-.02],[.27,.86,.03],.04,.024,.02);m([.272,.84,.035],[.276,.74,.05],.028,.022,.015);m([.255,.80,.06],[.25,.755,.075],.012,.01,.01);
m([.09,.86,.0],[.1,.52,.005],.09,.055,.03);m([.1,.52,.012],[.1,.47,.01],.055,.05,.02);m([.102,.42,-.012],[.105,.12,-.02],.056,.032,.02);m([.105,.06,-.03],[.115,.03,.11],.038,.026,.02);
const f=(x,y,z)=>{let d=1e3;for(const[a,b,r1,r2,k]of B){const bx=b[0]-a[0],by=b[1]-a[1],bz=b[2]-a[2],px=x-a[0],py=y-a[1],pz=z-a[2],h=Math.min(1,Math.max(0,(px*bx+py*by+pz*bz)/(bx*bx+by*by+bz*bz))),q=Math.hypot(px-bx*h,py-by*h,pz-bz*h)-(r1+(r2-r1)*h),u=Math.max(k-Math.abs(d-q),0)/k;d=Math.min(d,q)-u*u*k*.25}return d};
let g=7654321;const al=()=>(g=(g*16807)%2147483647)/2147483647;const P=[],N=[],E=.002;
while(P.length<3*46000){let x=(al()-.5)*.72,y=al()*1.84,z=(al()-.5)*.42,d=f(x,y,z);if(Math.abs(d)>.03)continue;let n;for(let i=0;i<4;i++){n=[f(x+E,y,z)-f(x-E,y,z),f(x,y+E,z)-f(x,y-E,z),f(x,y,z+E)-f(x,y,z-E)];const l=Math.hypot(...n)||1;n=n.map(v=>v/l);x-=n[0]*d;y-=n[1]*d;z-=n[2]*d;d=f(x,y,z)}if(Math.abs(d)<.002){P.push(x,y,z);N.push(...n)}}
const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(P,3));G.setAttribute('nn',new T.Float32BufferAttribute(N,3));
const M=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{s:{value:0},e:{value:0},t:{value:0},o:{value:1}},
vertexShader:`attribute vec3 nn;uniform float s,e,t,o;varying vec4 c;void main(){vec3 n=normalize(normalMatrix*nn);vec4 v=modelViewMatrix*vec4(position+nn*e*(.4+fract(sin(dot(position.xy,vec2(91.7,37.1)))*4375.)),1.);float rim=pow(1.-abs(n.z),1.7),face=smoothstep(-.15,.35,n.z),lu=max(dot(n,normalize(vec3(-.5,.6,.7))),0.);float d=position.y-s,av=smoothstep(.012,-.03,-d)*0.+step(-d,0.)*.0+smoothstep(.02,-.02,d*-1.);float vu=smoothstep(-.01,.01,d);float li=exp(-d*d*900.);
vec3 froid=vec3(.50,.58,.75)*(.20+.75*rim),chaud=mix(vec3(1.,.30,.07),vec3(1.,.72,.42),rim)*(.22+.75*rim+.5*lu);vec3 k=mix(froid,chaud,vu)+vec3(1.,.82,.6)*li*1.5;c=vec4(k*face*o,1.);gl_Position=projectionMatrix*v;gl_PointSize=(2.5+li*2.6)*(6.6/-v.z);}`,
fragmentShader:`varying vec4 c;void main(){float r=length(gl_PointCoord-.5);if(r>.5)discard;gl_FragColor=vec4(c.rgb*(1.-r*1.3),1.);}`});
const Q=new T.Points(G,M);S.add(Q);
// anneau de balayage et socle
const an=[];for(let i=0;i<3;i++){const l=new T.LineLoop(new T.BufferGeometry().setFromPoints([...Array(120)].map((_,k)=>new T.Vector3(Math.cos(k/60*Math.PI)*(.46+i*.03),0,Math.sin(k/60*Math.PI)*(.46+i*.03)))),new T.LineBasicMaterial({color:'#ff8a48',transparent:true,opacity:[1,.45,.2][i],blending:T.AdditiveBlending}));S.add(l);an.push(l)}
const di=new T.Mesh(new T.CircleGeometry(.46,80).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:'#ff5a1f',transparent:true,opacity:.13,side:T.DoubleSide,blending:T.AdditiveBlending,depthWrite:false}));S.add(di);
const so=[];for(let i=0;i<4;i++){const l=new T.Mesh(new T.RingGeometry(.3+i*.12,.304+i*.12,90).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:'#ff6a2a',transparent:true,opacity:.5-i*.1,side:T.DoubleSide,blending:T.AdditiveBlending}));S.add(l);so.push(l)}
window.corps=(t,y,ecl,o,dx)=>{M.uniforms.s.value=y;M.uniforms.e.value=ecl;M.uniforms.o.value=o;const X=dx;Q.position.x=X;Q.rotation.y=-.55+t*.62;for(const l of[...an,di]){l.position.set(X,y,0);l.visible=o>.05&&y>.02&&y<1.83}so.forEach((l,i)=>{l.position.x=X;l.material.opacity=(.5-i*.1)*o});R.render(S,C)};
