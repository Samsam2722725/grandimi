const {chromium}=require('playwright'),fs=require('fs'),http=require('http'),path=require('path');
const [,,v,mode,calc]=process.argv,N={a:319,b:363,c:319,d:402,e:402,f:402,d2:402,e2:402,f2:402,g2:402}[v],D='/tmp/claude-0/s/324052137277/scratchpad/w';
const srv=http.createServer((q,r)=>{const f=path.join(D,path.basename(q.url));if(!fs.existsSync(f)){r.statusCode=404;return r.end()}let b=fs.readFileSync(f);
if(f.endsWith('c.html'))b=b.toString().replace('PRED','177,5').replace('POT','178,5').replace('MARGE','7').replace('AGE,','15,').replace('TAILLE,','168,').replace('PERE,','180,').replace('MERE,','167,');
r.setHeader('content-type',f.endsWith('html')?'text/html':f.endsWith('css')?'text/css':f.endsWith('png')?'image/png':'text/javascript');r.end(b)}).listen(0,async()=>{
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}),L=mode=='fin'?[...Array(318)].map((_,i)=>i+85):calc?[...Array(69)].map((_,i)=>i+1):mode?mode.split(',').map(x=>Math.round(x*30)+1):[...Array(N)].map((_,i)=>i+1);
const out=`/tmp/claude-0/s/324052137277/scratchpad/f_${v}${calc?'_calc':''}`;fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out);
const P=mode&&mode!='fin'&&!calc?1:3;await Promise.all([...Array(P)].map(async(_,k)=>{const p=await b.newPage({viewport:{width:1080,height:1920}});p.on('pageerror',e=>console.log(e.message));p.on('console',m=>m.type()=='error'&&console.log(m.text()));
await p.goto(`http://127.0.0.1:${srv.address().port}/${v}.html`);await p.evaluate(()=>document.fonts.ready);for(let i=k;i<L.length;i+=P){await p.evaluate(t=>seek(t),(L[i]-1)/30*(calc?2.8/2.3:1));await p.screenshot({path:`${out}/${String(L[i]).padStart(4,'0')}.jpg`,type:'jpeg',quality:96})}}));await b.close();srv.close()});
