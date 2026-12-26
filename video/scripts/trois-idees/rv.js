const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const c=await b.newContext({locale:'fr-FR',viewport:{width:460,height:760},deviceScaleFactor:1.963,hasTouch:true,isMobile:true});
await c.route('**/*',r=>/^(http:\/\/127|data:|blob:)/.test(r.request().url())?r.continue():r.abort());const p=await c.newPage();await p.goto('http://127.0.0.1:5199/?step=taille-ideale',{waitUntil:'domcontentloaded'});await p.waitForTimeout(3500);
await p.addStyleTag({content:'*{scroll-snap-type:none!important;scroll-behavior:auto!important}.regle-solo-mascotte{transition:none!important}'});
const I=await p.evaluate(()=>{const e=document.querySelector('.regle-defil');return [e.scrollTop,e.scrollHeight,e.clientHeight,e.scrollWidth]});console.log(I);
const y0=I[0];for(const d of[100]){await p.evaluate(y=>document.querySelector('.regle-defil').scrollTop=y,y0+d);await p.waitForTimeout(400);console.log(d,await p.evaluate(()=>document.querySelector('.regle-solo-valeur').textContent))}
const v=parseFloat(await p.evaluate(()=>document.querySelector('.regle-solo-valeur').textContent)),k=100/(v-175);const y=c=>y0+(c-175)*k;
for(let i=0;i<=30;i++){await p.evaluate(y=>document.querySelector('.regle-defil').scrollTop=y,y(170+i/2));await p.waitForTimeout(130);await p.screenshot({path:`v_rv${String(i).padStart(2,'0')}.png`})}
console.log(await p.evaluate(()=>document.querySelector('.regle-solo-valeur').textContent));await b.close()})()
