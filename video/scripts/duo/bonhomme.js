// Personnage « radiographie » de Grandimi : corps lisse calculé, squelette animé, baskets. Tout est fait ici, aucun modèle externe.
import * as T from 'three';
export const V=(x,y,z)=>new T.Vector3(x,y,z);const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,x)=>a+(b-a)*x;
// ---------- maillage lisse d'un volume (surface nets) ----------
export function maille(f,lo,hi,h){const n=[0,1,2].map(i=>Math.ceil((hi[i]-lo[i])/h)+1),[nx,ny,nz]=n,G=new Float32Array(nx*ny*nz).fill(1),B=8,id=(i,j,k)=>i+nx*(j+ny*k);
 for(let k=0;k<nz;k+=B)for(let j=0;j<ny;j+=B)for(let i=0;i<nx;i+=B){const c=f(lo[0]+(i+B/2)*h,lo[1]+(j+B/2)*h,lo[2]+(k+B/2)*h);const far=Math.abs(c)>B*h*1.15;
  for(let c3=k;c3<Math.min(nz,k+B);c3++)for(let b=j;b<Math.min(ny,j+B);b++)for(let a=i;a<Math.min(nx,i+B);a++)G[id(a,b,c3)]=far?c:f(lo[0]+a*h,lo[1]+b*h,lo[2]+c3*h)}
 const P=[],I=[],M=new Int32Array(nx*ny*nz).fill(-1);
 for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){let m=0;const g=[];for(let q=0;q<8;q++){const v=G[id(i+(q&1),j+(q>>1&1),k+(q>>2))];g.push(v);if(v<0)m|=1<<q}if(!m||m==255)continue;let s=[0,0,0],c=0;
  for(let a=0;a<8;a++)for(const d of[1,2,4]){if(a&d)continue;const b=a|d;if((g[a]<0)==(g[b]<0))continue;const t=g[a]/(g[a]-g[b]);s[0]+=(a&1)+(d==1?t:0);s[1]+=(a>>1&1)+(d==2?t:0);s[2]+=(a>>2)+(d==4?t:0);c++}
  M[id(i,j,k)]=P.length/3;P.push(lo[0]+(i+s[0]/c)*h,lo[1]+(j+s[1]/c)*h,lo[2]+(k+s[2]/c)*h)}
 const qd=(a,b,c,d,inv)=>{if(a<0||b<0||c<0||d<0)return;inv?I.push(a,c,b,a,d,c):I.push(a,b,c,a,c,d)};
 for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const s=G[id(i,j,k)]<0;
  if(s!=(G[id(i+1,j,k)]<0))qd(M[id(i,j-1,k-1)],M[id(i,j,k-1)],M[id(i,j,k)],M[id(i,j-1,k)],!s);
  if(s!=(G[id(i,j+1,k)]<0))qd(M[id(i-1,j,k-1)],M[id(i-1,j,k)],M[id(i,j,k)],M[id(i,j,k-1)],!s);
  if(s!=(G[id(i,j,k+1)]<0))qd(M[id(i-1,j-1,k)],M[id(i,j-1,k)],M[id(i,j,k)],M[id(i-1,j,k)],!s)}
 const N=new Float32Array(P.length),e=h*.7;for(let i=0;i<P.length;i+=3){const[x,y,z]=[P[i],P[i+1],P[i+2]];const a=f(x+e,y,z)-f(x-e,y,z),b=f(x,y+e,z)-f(x,y-e,z),c=f(x,y,z+e)-f(x,y,z-e),l=Math.hypot(a,b,c)||1;N[i]=a/l;N[i+1]=b/l;N[i+2]=c/l}
 const o=new T.BufferGeometry();o.setAttribute('position',new T.Float32BufferAttribute(P,3));o.setAttribute('normal',new T.BufferAttribute(N,3));o.setIndex(I);return o}
const cone=(p,x,y,z)=>{if(p[2].length)return ell(x,y,z,p[0],p[2]);const[a,b,r1,r2]=p,bx=b[0]-a[0],by=b[1]-a[1],bz=b[2]-a[2],px=x-a[0],py=y-a[1],pz=z-a[2],h=cl((px*bx+py*by+pz*bz)/(bx*bx+by*by+bz*bz+1e-9));return Math.hypot(px-bx*h,py-by*h,pz-bz*h)-(r1+(r2-r1)*h)};
const ell=(x,y,z,c,r)=>{const a=(x-c[0])/r[0],b=(y-c[1])/r[1],d=(z-c[2])/r[2],k=Math.hypot(a,b,d),k2=Math.hypot(a/r[0],b/r[1],d/r[2]);return k2?k*(k-1)/k2:-Math.min(...r)};
const smin=(a,b,k)=>{const u=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-u*u*k*.25};
// ---------- articulations (pose de repos) ----------
const J={root:[null,0,.70,0],spine:['root',0,.80,0],chest:['spine',0,.93,0],neck:['chest',0,1.08,0],head:['neck',0,1.13,0]};
const D={};const dir=V(.63,-.777,0).normalize();
for(const[c,s]of[['L',1],['R',-1]]){const d=[dir.x*s,dir.y];const p=(o,u,z=0)=>[o[0]+d[0]*u,o[1]+d[1]*u,o[2]+z];
 const sh=[.112*s,1.03,0],el=p(sh,.205),wr=p(el,.19);J['sh'+c]=['chest',...sh];J['el'+c]=['sh'+c,...el];J['wr'+c]=['el'+c,...wr];
 [.027,.009,-.009,-.026].forEach((z,i)=>{const a=p(wr,.058-(i==3?.006:0),z),l=[.034,.038,.035,.028][i],b=p(a,l),t=p(b,l*.8);J[`f${i}a${c}`]=['wr'+c,...a];J[`f${i}b${c}`]=[`f${i}a${c}`,...b];D[`f${i}${c}`]=[a,b,t]});
 const ta=p(wr,.014,.022),tb=p(ta,.022,.024),tt=p(tb,.022,.014);J['ta'+c]=['wr'+c,...ta];J['tb'+c]=['ta'+c,...tb];D['t'+c]=[ta,tb,tt];
 J['hi'+c]=['root',.066*s,.655,0];J['kn'+c]=['hi'+c,.076*s,.375,.004];J['an'+c]=['kn'+c,.08*s,.095,-.008];}
const pos=n=>J[n].slice(1);
// ---------- corps ----------
const PR=[];const pr=(a,b,r1,r2,k,j)=>PR.push([a,b,r1,r2,k,j]);
pr([-.05,.985,-.004],[.05,.985,-.004],.082,.082,.04,'chest');pr([0,.95,0],[0,.86,0],.1,.09,.05,'chest');pr([0,.86,0],[0,.76,0],.091,.097,.06,'spine');pr([-.028,.715,-.004],[.028,.715,-.004],.094,.094,.07,'root');
pr([0,1.05,0],[0,1.15,.004],.043,.04,.04,'neck');pr([0,1.305,-.006],[0,1.305,-.006],[.182,.184,.176],0,.05,'head');pr([0,1.205,.028],[0,1.205,.028],[.105,.075,.1],0,.17,'head');
for(const c of'LR'){const s=c=='L'?1:-1;pr([.05*s,1.02,-.004],pos('sh'+c),.055,.046,.045,'chest');pr(pos('sh'+c),pos('el'+c),.044,.034,.03,'sh'+c);pr(pos('el'+c),pos('wr'+c),.035,.023,.02,'el'+c);
 for(let i=0;i<4;i++){const[a,b,t]=D[`f${i}${c}`];pr(pos('wr'+c),a,.0165,.0135,.012,'wr'+c);pr(a,b,.0115,.0108,.006,`f${i}a${c}`);pr(b,t,.0108,.0092,.006,`f${i}b${c}`)}
 const[a,b,t]=D['t'+c];pr(pos('wr'+c),a,.017,.015,.012,'wr'+c);pr(a,b,.0145,.0125,.01,'ta'+c);pr(b,t,.0125,.0105,.006,'tb'+c);
 pr(pos('hi'+c),pos('kn'+c),.071,.05,.06,'hi'+c);pr(pos('kn'+c),pos('an'+c),.05,.032,.03,'kn'+c);const n=pos('an'+c);pr([n[0],.05,-.03],[n[0],.032,.095],.031,.027,.03,'an'+c);pr([n[0],.034,.09],[n[0],.03,.122],.031,.022,.02,'an'+c)}
const corpsF=(x,y,z)=>{let d=9;for(const p of PR){const q=cone(p,x,y,z);if(q<d+p[4])d=d>8?q:smin(d,q,p[4])}return d};
let GEO;const NJ=Object.keys(J);
function geo(){if(GEO)return GEO;const g=maille(corpsF,[-.52,-.01,-.21],[.52,1.52,.21],.0058),p=g.attributes.position,n=p.count,si=new Uint16Array(n*4),sw=new Float32Array(n*4),op=new Float32Array(n);
 for(let i=0;i<n;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),W={};for(const q of PR){const c=cone(q,x,y,z);if(c>.09)continue;const s=q[5].startsWith('f')||q[5].startsWith('t')?.004:.015;const w=Math.exp(-Math.max(0,c)/s);W[q[5]]=Math.max(W[q[5]]||0,w)}
  const L=Object.entries(W).sort((a,b)=>b[1]-a[1]).slice(0,4),S=L.reduce((a,b)=>a+b[1],0);L.forEach(([k,w],q)=>{si[i*4+q]=NJ.indexOf(k);sw[i*4+q]=w/S});op[i]=cl((y-1.09)/.07)*(Math.abs(x)<.25?1:0)}
 g.setAttribute('skinIndex',new T.BufferAttribute(si,4));g.setAttribute('skinWeight',new T.BufferAttribute(sw,4));g.setAttribute('op',new T.BufferAttribute(op,1));return GEO=g}
const surf=(x,y)=>{let a=.05,b=.24;for(let i=0;i<22;i++){const m=(a+b)/2;corpsF(x,y,m)<0?a=m:b=m}return a};
const matCorps=(a,b)=>new T.ShaderMaterial({transparent:true,uniforms:{ca:{value:new T.Color(a)},cb:{value:new T.Color(b)},lum:{value:1}},
 vertexShader:`attribute float op;varying float vo;varying vec3 vn,vp;
#include <common>
#include <skinning_pars_vertex>
void main(){vo=op;
#include <beginnormal_vertex>
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <begin_vertex>
#include <skinning_vertex>
vn=normalize(normalMatrix*objectNormal);vec4 mv=modelViewMatrix*vec4(transformed,1.);vp=mv.xyz;gl_Position=projectionMatrix*mv;}`,
 fragmentShader:`uniform vec3 ca,cb;uniform float lum;varying float vo;varying vec3 vn,vp;void main(){vec3 n=normalize(vn),v=normalize(-vp);float f=1.-clamp(abs(dot(n,v)),0.,1.);float k=.5+.5*dot(n,normalize(vec3(-.4,.75,.5)));
 vec3 c=mix(ca,cb,pow(f,1.55));c*=.62+.55*k;c+=vec3(.75,.85,1.)*pow(f,4.)*.75;vec3 h=normalize(normalize(vec3(-.5,.9,.7))+v);c+=vec3(.8,.88,1.)*pow(max(dot(n,h),0.),42.)*.3;float a=mix(.55,.95,pow(f,1.1));a=mix(a,.93,vo);gl_FragColor=vec4(c*lum,a);
 #include <colorspace_fragment>
 }`});
// ---------- os ----------
const GR=['pieds','tibias','femurs','bassin','dos','cotes','bras'];
function osLong(a,b,r,e=1.7){a=V(...a);b=V(...b);const l=a.distanceTo(b),pts=[];for(let i=0;i<=22;i++){const t=i/22,u=Math.min(t,1-t);const w=u<.02?.0:u<.06?.75:1;const fl=1+(e-1)*Math.exp(-Math.pow((u-.05)/.085,2));pts.push(new T.Vector2(Math.max(.0004,r*fl*(u<.03?Math.sqrt(u/.03):1)),t*l))}
 const g=new T.LatheGeometry(pts,14);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize()));g.translate(a.x,a.y,a.z);return g}
const boule=(c,r)=>{const g=new T.SphereGeometry(1,18,14);g.scale(...r);g.translate(...c);return g};
const tube=(pts,r)=>new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>V(...p))),22,r,7);
function squelette(){const L=[];const add=(g,gr,j,c)=>L.push([g,gr,j,c]);
 // colonne : 19 vertèbres et leurs disques
 const cz=y=>-.028+.016*Math.sin((y-.7)*9);for(let i=0;i<19;i++){const y=.715+i*.0215,r=mix(.0265,.0155,i/18),j=y<.78?'root':y<.91?'spine':y<1.07?'chest':'neck';
  const c=new T.CylinderGeometry(r*.95,r,.0135,18);c.scale(1,1,.8);c.translate(0,y,cz(y));add(c,'dos',j);const d=new T.CylinderGeometry(r*.86,r*.86,.008,16);d.scale(1,1,.78);d.translate(0,y+.0108,cz(y));add(d,'dos',j,1);
  for(const s of[-1,1])add(osLong([r*.5*s,y,cz(y)-.012],[r*1.75*s,y+.002,cz(y)-.022],.0036,1.3),'dos',j);add(osLong([0,y,cz(y)-.014],[0,y-.01,cz(y)-.04],.0042,1.3),'dos',j)}
 for(let i=0;i<9;i++){const y=1.045-i*.0205,w=.052+.034*Math.sin((i+1.2)/10.5*Math.PI),dz=.052+.018*Math.sin((i+1)/10*Math.PI),dr=.012+i*.0042;for(const s of[-1,1])add(tube([[.012*s,y,cz(y)-.008],[w*.62*s,y+.004,-.052],[w*s,y-dr*.5,-.004],[w*.78*s,y-dr,dz*.75],[i<7?.013*s:w*.45*s,y-dr*(i<7?.9:1.25),dz]],.0042),'cotes','chest')}
 add(boule([0,.975,.066],[.012,.052,.006]),'cotes','chest');
 for(const s of[-1,1]){add(tube([[.01*s,1.03,.062],[.05*s,1.05,.045],[.105*s,1.047,-.002]],.0062),'cotes','chest');
  // bassin
  const a=boule([0,0,0],[.047,.04,.013]);a.rotateY(.75*s);a.rotateZ(-.25*s);a.translate(.05*s,.728,-.008);add(a,'bassin','root');add(tube([[.055*s,.7,.012],[.042*s,.672,.03],[.008*s,.665,.036]],.0085),'bassin','root');add(tube([[.055*s,.695,-.01],[.05*s,.655,-.008],[.034*s,.645,.01],[.02*s,.662,.03]],.0075),'bassin','root')}
 {const g=new T.ConeGeometry(.03,.07,16);g.scale(1,1,.5);g.rotateX(Math.PI);g.translate(0,.69,-.028);add(g,'bassin','root')}
 for(const c of'LR'){const s=c=='L'?1:-1,q=(n,dx=0,dy=0,dz=0)=>{const p=pos(n);return[p[0]+dx*s,p[1]+dy,p[2]+dz]};
  add(osLong(q('sh'+c,0,.002),q('el'+c,-.004,.008),.0085,1.75),'bras','sh'+c);add(boule(q('sh'+c,-.006,.004),[.017,.017,.017]),'bras','sh'+c);
  add(osLong(q('el'+c,.002,-.006,.006),q('wr'+c,0,.004,.008),.0056,1.6),'bras','el'+c);add(osLong(q('el'+c,-.002,-.002,-.007),q('wr'+c,0,.004,-.007),.0052,1.6),'bras','el'+c);
  for(let i=0;i<4;i++){const[a,b,t]=D[`f${i}${c}`],w=pos('wr'+c);add(osLong([w[0]+(a[0]-w[0])*.3,w[1]+(a[1]-w[1])*.3,a[2]*.55],a,.0036,1.5),'bras','wr'+c);add(osLong(a,b,.0036,1.5),'bras',`f${i}a${c}`);add(osLong(b,t,.0031,1.4),'bras',`f${i}b${c}`);add(boule([w[0]+dir.x*s*.008,w[1]+dir.y*.008,a[2]*.45],[.0065,.0065,.0062]),'bras','wr'+c)}
  {const[a,b,t]=D['t'+c];add(osLong(a,b,.004,1.5),'bras','ta'+c);add(osLong(b,t,.0035,1.4),'bras','tb'+c)}
  add(osLong(q('hi'+c,.01,-.005),q('kn'+c,0,.012),.0118,1.9),'femurs','hi'+c);add(boule(q('hi'+c,-.012,.012),[.018,.018,.018]),'femurs','hi'+c);add(boule(q('kn'+c,.002,.004,.036),[.0125,.015,.006]),'femurs','kn'+c);
  add(osLong(q('kn'+c,-.004,-.01,.002),q('an'+c,-.003,.006,.002),.0102,2),'tibias','kn'+c);add(osLong(q('kn'+c,.021,-.02,-.006),q('an'+c,.017,.0,-.002),.0048,1.7),'tibias','kn'+c);
  // pied
  const x0=pos('an'+c)[0],f=(x,y,z)=>[x0+x*s,y,z];add(boule(f(0,.041,-.031),[.0115,.0125,.022]),'pieds','an'+c);add(boule(f(0,.066,-.006),[.0105,.009,.015]),'pieds','an'+c);[[-.012,.05,.022],[.003,.05,.024],[.016,.043,.02]].forEach(p=>add(boule(f(...p),[.0068,.0075,.0095]),'pieds','an'+c));
  for(let i=0;i<5;i++){const xa=-.015+i*.0075,xb=-.0185+i*.0098,za=.034-i*.002,zb=[.078,.083,.08,.074,.066][i],r=i?.0036:.0056;add(osLong(f(xa,.045-i*.003,za),f(xb,.027,zb),r,1.55),'pieds','an'+c);const l=i?.0145:.02;add(osLong(f(xb,.027,zb+.0015),f(xb*1.03,.025,zb+l),r*.92,1.5),'pieds','an'+c);add(osLong(f(xb*1.03,.025,zb+l+.0015),f(xb*1.02,.023,zb+l*1.8),r*.85,1.4),'pieds','an'+c)}}
 return L}
// ---------- basket ----------
let CH;function chaussure(){if(CH)return CH;const up=(x,y,z)=>{let d=ell(x,y,z,[0,.05,-.024],[.041,.05,.046]);d=smin(d,cone([[0,.06,-.004],[0,.036,.095],.043,.034],x,y,z),.03);d=smin(d,ell(x,y,z,[0,.033,.104],[.047,.034,.046]),.025);d=smin(d,cone([[0,.075,-.016],[0,.104,-.019],.041,.043],x,y,z),.02);
   d=Math.max(d,-(cone([[0,.092,-.017],[0,.16,-.02],.031,.037],x,y,z)));return Math.max(d,.017-y,y-.112+.1*Math.max(0,z+.0)*.6)};
  const sem=(x,y,z)=>{const c=cone([[0,0,-.026],[0,0,.1],.043,.051],x,0,z)-.0015*Math.sin(z*0);const q=Math.max(c,-1),yy=Math.abs(y-.0135)-.0105-(z>.1?(z-.1)*.03:0);return Math.hypot(Math.max(q+.006,0),Math.max(yy+.0,0))+Math.min(Math.max(q+.006,yy),0)-.006};
  const g=maille(up,[-.062,.008,-.082],[.062,.125,.164],.00195),h=maille(sem,[-.066,-.008,-.086],[.066,.036,.166],.0021);
  const col=(g,f)=>{const p=g.attributes.position,c=new Float32Array(p.count*3),k=new T.Color();for(let i=0;i<p.count;i++){f(k,p.getX(i),p.getY(i),p.getZ(i));k.toArray(c,i*3)}g.setAttribute('color',new T.BufferAttribute(c,3))};
  const st=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};const or=new T.Color('#ff6a1a'),bl=new T.Color('#f4f5f8'),gr=new T.Color('#b9bfcd'),no=new T.Color('#30364a');
  col(g,(k,x,y,z)=>{k.copy(bl);const bande=y-(.03+.62*Math.max(0,.055-z)*.75);if(z>-.03&&z<.06)k.lerp(or,(1-st(.0045,.0065,Math.abs(bande)))*st(.028,.032,Math.abs(x)));k.lerp(or,st(-.048,-.051,z)*st(.03,.033,y));k.lerp(gr,(1-st(.0008,.0018,Math.abs(Math.hypot(x*1.0,(z-.105)*1.05)-.03)))*st(.035,.045,y)*.8);k.lerp(no,st(.0325,.031,Math.hypot(x,z+.018))*st(.085,.09,y));k.lerp(gr,st(.098,.101,y))});
  col(h,(k,x,y,z)=>{k.copy(bl);k.lerp(or,1-st(.0016,.0026,Math.abs(y-.0125)));k.lerp(gr,st(.004,.001,y))});
  const lac=[];for(let i=0;i<5;i++){const z=.018+i*.0125,y=.0985-i*.0093,w=.0165+i*.0006;lac.push(tube([[-w,y-.008,z],[-w*.6,y+.0015,z+.001],[0,y+.004,z+.002],[w*.6,y+.0015,z+.001],[w,y-.008,z]],.0028))}
  for(const s of[-1,1])lac.push(tube([[0,.099,.026],[.016*s,.106,.022],[.03*s,.096,.03],[.016*s,.095,.036],[0,.098,.028]],.0024),tube([[0,.098,.028],[.013*s,.094,.04],[.024*s,.08,.046]],.0022));
  return CH={g,h,lac}}
export class Bonhomme{constructor(o={}){const S=this;this.g=new T.Group();this.j={};const inv=[];for(const n of NJ){const b=new T.Bone(),p=J[n][0];b.name=n;const a=pos(n),q=p?pos(p):[0,0,0];b.position.set(a[0]-q[0],a[1]-q[1],a[2]-q[2]);b.userData.p=b.position.clone();this.j[n]=b;p?this.j[p].add(b):this.g.add(b);inv.push(new T.Matrix4().makeTranslation(-a[0],-a[1],-a[2]))}
  this.mat=matCorps(o.a||'#3440b4',o.b||'#a4bfff');const pm=this.mat.clone();pm.colorWrite=false;pm.transparent=true;const sk=new T.Skeleton(NJ.map(n=>this.j[n]),inv);
  for(const[m,r]of[[pm,9],[this.mat,10]]){const k=new T.SkinnedMesh(geo(),m);k.bind(sk,new T.Matrix4());k.frustumCulled=false;k.renderOrder=r;this.g.add(k)}this.mat.depthFunc=T.LessEqualDepth;
  this.os={};this.grp=Object.fromEntries(GR.map(n=>[n,[]]));for(const n of GR)this.os[n]=[new T.MeshStandardMaterial({color:'#aebcff',roughness:.45,transparent:true,emissive:'#5a72ff'}),new T.MeshStandardMaterial({color:'#6f86e8',roughness:.5,transparent:true,emissive:'#3950d0'})];
  for(const[g,gr,j,c]of squelette()){const p=pos(j);g.translate(-p[0],-p[1],-p[2]);const m=new T.Mesh(g,this.os[gr][c?1:0]);m.renderOrder=5;m.frustumCulled=false;this.j[j].add(m);this.grp[gr].push(m)}
  const w=new T.MeshBasicMaterial({color:'#ffffff',toneMapped:false,transparent:true});this.yeux=[1,-1].map(s=>{const m=new T.Mesh(new T.SphereGeometry(1,28,20),w);m.position.set(.066*s,.162,surf(.066,1.292)-.006);m.rotation.set(-.02,.4*s,0);m.scale.set(.033,.042,.02);m.renderOrder=12;this.j.head.add(m);return m});
  this.bouche=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({color:'#161c58',transparent:true}));this.bouche.renderOrder=12;this.j.head.add(this.bouche);
  this.sh={};const c=chaussure();for(const k of'LR'){const s=new T.Group();const mu=new T.MeshPhysicalMaterial({vertexColors:true,roughness:.5,clearcoat:.25,clearcoatRoughness:.4,transparent:true}),ml=new T.MeshStandardMaterial({color:o.lacets||'#ffffff',roughness:.7,transparent:true});if(o.teinte)mu.color.set(o.teinte);
   const A=[new T.Mesh(c.g,mu),new T.Mesh(c.h,mu),...c.lac.map(g=>new T.Mesh(g,ml))];A.forEach(m=>{m.renderOrder=11;m.castShadow=true;s.add(m)});const p=pos('an'+k);s.position.set(0,-p[1],-p[2]);s.scale.x=k=='L'?1:-1;this.j['an'+k].add(s);this.sh[k]={g:s,mu,ml}}
  this.ech=o.pieds||1;this.lum()}
 // t : { groupe : 0..1 } os éteints -> os allumés
 lum(t={},base=.3){const A=new T.Color('#7f93f5'),B=new T.Color('#ff6a14'),E=new T.Color('#4a60e0'),F=new T.Color('#ff8410');for(const n of GR){const v=cl(t[n]??(n=='dos'?.35:0));this.os[n].forEach((m,i)=>{m.color.copy(A).lerp(B,v);m.emissive.copy(E).lerp(F,v);m.emissiveIntensity=mix(.25,i?.5:.28,v);m.opacity=mix(base,1,Math.min(1,v*1.6));m.depthWrite=v>.05&&v<=.42;m.depthTest=v<=.42;if(m.toneMapped!==(v<=.42)){m.toneMapped=v<=.42;m.needsUpdate=true}if(v>.42)m.opacity=mix(.45,.96,(v-.42)/.58)});for(const m of this.grp[n])m.renderOrder=v>.42?10.6:5}}
 radio(v){for(const k in this.sh){const{mu,ml}=this.sh[k];mu.opacity=1-.74*v;ml.opacity=1-.7*v;mu.depthWrite=ml.depthWrite=v<.02}}
 repos(){for(const n of NJ){const b=this.j[n];b.quaternion.identity();b.position.copy(b.userData.p);b.scale.set(1,1,1)}}
 rot(n,x=0,y=0,z=0){this.j[n].quaternion.setFromEuler(new T.Euler(x,y,z,'YXZ'))}
 monde(n,q){const b=this.j[n],p=new T.Quaternion();b.parent.updateWorldMatrix(true,false);b.parent.getWorldQuaternion(p);b.quaternion.copy(p.invert().multiply(q));b.updateMatrixWorld(true)}
 ik(a,b,c,cible,pole,u0,rf){const P=this.j[a],W=V(0,0,0);P.updateWorldMatrix(true,false);P.getWorldPosition(W);const ec=this.g.scale.x,l1=ec*V(...pos(a)).distanceTo(V(...pos(b))),l2=ec*V(...pos(b)).distanceTo(V(...pos(c)));const d=cible.clone().sub(W);let L=cl(d.length(),.05,(l1+l2)*.9995);d.normalize();const x=(l1*l1-l2*l2+L*L)/(2*L),h=Math.sqrt(Math.max(0,l1*l1-x*x));const n=pole.clone().addScaledVector(d,-pole.dot(d)).normalize();const E=W.clone().addScaledVector(d,x).addScaledVector(n,h),C=W.clone().addScaledVector(d,L);
  const ax=d.clone().cross(n).normalize();const bas=(f,r0,x0)=>{const R=(u,v)=>{const w=u.clone().cross(v).normalize(),v2=w.clone().cross(u).normalize();return new T.Matrix4().makeBasis(u,v2,w)};return new T.Quaternion().setFromRotationMatrix(R(f,x0).multiply(R(r0,rf).transpose()))};
  this.monde(a,bas(E.clone().sub(W).normalize(),u0,ax));this.monde(b,bas(C.clone().sub(E).normalize(),V(...pos(c)).sub(V(...pos(b))).normalize(),ax));return C}
 // bras : c='L'|'R', cible du poignet, coude vers pole, doigts vers f, pouce vers u
 bras(c,cible,pole,f,u){const s=c=='L'?1:-1,d=V(dir.x*s,dir.y,0);this.ik('sh'+c,'el'+c,'wr'+c,cible,pole,d,V(0,0,1).multiplyScalar(s));if(f){const R=(a,b)=>{const w=a.clone().cross(b).normalize(),v=w.clone().cross(a).normalize();return new T.Matrix4().makeBasis(a,v,w)};this.monde('wr'+c,new T.Quaternion().setFromRotationMatrix(R(f.clone().normalize(),u.clone().normalize()).multiply(R(d,V(0,0,1)).transpose())))}}
 jambe(c,cible){this.ik('hi'+c,'kn'+c,'an'+c,cible,V(0,0,1),V(0,-1,0),V(-1,0,0));}
 pied(c,q){this.monde('an'+c,q||new T.Quaternion())}
 // doigts : [index, majeur, annulaire, auriculaire, pouce] de 0 (tendu) à 1 (fermé)
 main(c,v){const s=c=='L'?1:-1;for(let i=0;i<4;i++)for(const k of'ab')this.j[`f${i}${k}${c}`].quaternion.setFromAxisAngle(V(0,0,1),-s*v[i]*(k=='a'?1.45:1.75));this.j['ta'+c].quaternion.setFromAxisAngle(V(-dir.x*s*.4,-dir.y*.4,.6).normalize(),-s*v[4]*.9);this.j['tb'+c].quaternion.setFromAxisAngle(V(0,0,1),-s*v[4]*.9)}
 visage(o={}){const c=o.ferme||0;this.yeux.forEach((m,i)=>{const s=i?-1:1;m.scale.set(.033*(1+(o.grand||0)*.12),Math.max(.002,.042*(1+(o.grand||0)*.18)*(1-c)),.02);m.position.x=.066*s+(o.x||0)*.012;m.position.y=.162+(o.y||0)*.012;m.rotation.z=(o.triste||0)*.25*s});
  const e=o.sourire??.4,l=o.large??.024,O=o.ouvert||0,P=[];for(let i=0;i<=10;i++){const a=i/5-1,x=a*l,y=.083+e*.011*a*a,z=surf(x,1.13+y)+.0015;P.push(V(x,y,z))}this.bouche.geometry.dispose();
  if(O>.05){const g=new T.SphereGeometry(1,20,14);g.scale(l*.62,.016*O,.006);g.translate(0,.078,surf(0,1.208)+.0005);this.bouche.geometry=g}else this.bouche.geometry=new T.TubeGeometry(new T.CatmullRomCurve3(P),16,.0032,8)}
}
