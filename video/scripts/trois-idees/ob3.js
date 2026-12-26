const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const c=await b.newContext({locale:'fr-FR',viewport:{width:430,height:760},deviceScaleFactor:2.1,hasTouch:true,isMobile:true});
await c.route('**/*',r=>/^(http:\/\/127|data:|blob:)/.test(r.request().url())?r.continue():r.abort());const p=await c.newPage();const s=async t=>p.screenshot({path:'v_'+t+'.png'});
await p.goto('http://127.0.0.1:5199/?step=sexe',{waitUntil:'domcontentloaded'});await p.waitForTimeout(3500);await s('sexe0');await p.getByText('Garçon').tap();await p.waitForTimeout(150);await s('sexe1');await p.waitForTimeout(1500);
const Y=await p.evaluate(()=>{const e=document.querySelectorAll('.wheel-scroller')[2];return e.scrollTop});
for(let i=0;i<=16;i++){await p.evaluate(y=>{const e=document.querySelectorAll('.wheel-scroller')[2];e.style.scrollSnapType='none';e.scrollTop=y},Y-104*i/16);await p.waitForTimeout(110);await s('age'+String(i).padStart(2,'0'))}
await p.evaluate(()=>{document.querySelectorAll('.wheel-scroller')[2].style.scrollSnapType=''});await p.waitForTimeout(600);await s('age99');
await p.getByRole('button',{name:/Continuer/}).last().tap();for(let i=0;i<14;i++){await s('bn'+String(i).padStart(2,'0'));await p.waitForTimeout(60)}await p.waitForTimeout(1500);await s('bn99');console.log(await p.evaluate(()=>document.body.innerText.slice(0,300)));await b.close()})()
