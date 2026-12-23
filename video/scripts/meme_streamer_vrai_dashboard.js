const {chromium}=require('playwright'),fs=require('fs');const D='/tmp/claude-0/s/324052137277/scratchpad/w/';
// profils : âge, taille, prédite, optimisée, rang, marge
const P={e:[14,165,180.1,181.1,59,7.1],f:[15,168,177.5,178.5,45,7.2],d:[17,172,183,188,34,5.8]};
(async()=>{const b=await chromium.launch();await Promise.all(Object.entries(P).map(async([k,[a,h,p,o,r,m]])=>{
const c=await b.newContext({viewport:{width:430,height:760},deviceScaleFactor:2.1});const g=await c.newPage();
await g.route('**/src/App.jsx*',async q=>{const x=await q.fetch();let t=await x.text();const R=(re,v)=>{if(!re.test(t))console.log('absent',re);t=t.replace(re,v)};
R(/age: 14\.2/,`age: ${a}`);R(/current_height_cm: 165/,`current_height_cm: ${h}`);R(/predicted_height_cm: 178/,`predicted_height_cm: ${p}`);R(/potential_height_cm: 181\.5/,`potential_height_cm: ${o}`);R(/min: 174,\s*max: 182/,`min: ${p-m}, max: ${p+m}`);R(/percentile_age: 62/,`percentile_age: ${r}`);R(/taille_reve: 183/,`taille_reve: 185`);await q.fulfill({response:x,body:t})});
await g.goto('http://127.0.0.1:5199/?preview=plan',{waitUntil:'domcontentloaded',timeout:40000});await g.waitForSelector('.taille-accueil');await g.waitForTimeout(3500);
await g.screenshot({path:D+`r_${k}.png`});
const L=await g.evaluate(()=>{const o=[];const s=document.querySelector('.taille-accueil');const w=(e,n)=>{const r=e.getBoundingClientRect();o.push([n,r.x,r.y,r.width,r.height])};s.querySelectorAll('.taille-case').forEach((e,i)=>w(e,'c'+i));const m=[...document.querySelectorAll('*')].filter(e=>/^Atteins ta taille max/.test(e.innerText||'')).pop();let e=m;while(e&&e.getBoundingClientRect().height<70)e=e.parentElement;w(e,'max');return o});console.log(k,JSON.stringify(L.map(l=>l.map(v=>typeof v=='number'?Math.round(v):v))));fs.writeFileSync(D+`r_${k}.json`,JSON.stringify(L))}));await b.close()})()
