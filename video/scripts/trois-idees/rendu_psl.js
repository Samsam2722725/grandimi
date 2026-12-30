// node img.js PAGE [temps,séparés]  — sans temps : les 319 images. PAGE = h | e2z | g2z | f2z
const {chromium}=require('playwright'),fs=require('fs'),http=require('http'),path=require('path');
const [,,v,mode]=process.argv,D=process.env.D||path.join(__dirname,'w'),dec=v[0]=='h'?0:2.8,NB=process.env.NB?+process.env.NB:(v=='h10'||v=='h11')?295:(v=='h2'||v=='h3'||v=='h4'||v=='h5'||v=='h6'||v=='h7'||v=='h8'||v=='h9'||v=='h12')?326:319;
const T={html:'text/html',css:'text/css',png:'image/png',jpg:'image/jpeg',ttf:'font/ttf'};
const srv=http.createServer((q,r)=>{const f=path.join(D,path.basename(q.url));if(!fs.existsSync(f)){r.statusCode=404;return r.end()}r.setHeader('content-type',T[f.split('.').pop()]||'text/javascript');r.end(fs.readFileSync(f))}).listen(0,async()=>{
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const L=mode?mode.split(',').map(x=>Math.round(x*30)+1):[...Array(NB)].map((_,i)=>i+1),out=path.join(D,'..','f_'+v);fs.mkdirSync(out,{recursive:true});const P=mode?1:2;
await Promise.all([...Array(P)].map(async(_,k)=>{const p=await b.newPage({viewport:{width:1080,height:1920},deviceScaleFactor:4/3});p.on('pageerror',e=>console.log(v,e.message));await p.goto(`http://127.0.0.1:${srv.address().port}/${v}.html`);await p.evaluate(()=>Promise.all([document.fonts.ready,document.fonts.load('74px TT')]));
for(let i=k;i<L.length;i+=P){await p.evaluate(t=>seek(t),(L[i]-1)/30+dec);await p.screenshot({path:`${out}/${String(L[i]).padStart(4,'0')}.jpg`,type:'jpeg',quality:97})}}));await b.close();srv.close()});
