const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:646},deviceScaleFactor:3,isMobile:true,hasTouch:true,locale:'fr-FR',timezoneId:'Europe/Paris'});
const p=await c.newPage();await p.route('**/*',r=>r.request().url().includes('localhost:5199')&&!r.request().url().includes('/api/')?r.continue():r.abort());
p.on('console',m=>m.type()=='log'&&console.log(m.text().slice(0,80)));p.on('pageerror',e=>console.log('ERR',e.message.slice(0,200)));
await p.goto('http://localhost:5199/?preview=plan',{waitUntil:'domcontentloaded'});await p.waitForTimeout(3500);await p.screenshot({path:'an/p0.png'});
const n=await p.$$eval('.app-nav-item',e=>e.map(x=>x.innerText));console.log(n);
for(let i=0;i<n.length;i++){await p.locator('.app-nav-item').nth(i).click({timeout:3000}).catch(e=>console.log(i,e.message.slice(0,150)));await p.evaluate(()=>{const e=[...document.querySelectorAll('*')].filter(x=>x.textContent.trim().startsWith('Plus grand que')).pop();if(e){const q=e.closest('div,p,button,section')||e;console.log(q.className);q.style.setProperty('font-size','14px','important');q.querySelectorAll('*').forEach(x=>x.style.setProperty('font-size','14px','important'))}});await p.waitForTimeout(1300);await p.screenshot({path:`an/p${i+1}.png`})}
await b.close()})()
