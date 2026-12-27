// Flip one pass at a time on the same frozen pose and save comparison frames.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('node:fs');
const base=process.env.ATLAS_URL||'http://127.0.0.1:5783/';
(async()=>{
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{
 const p=await b.newPage({viewport:{width:1024,height:576},reducedMotion:'reduce'});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))});
 await p.goto(base+'#monas',{waitUntil:'domcontentloaded'});
 await p.waitForSelector('#world[data-ready=monas]');await p.click('#labOpen');
 assert.equal(await p.locator('[data-site]').count(),2);
 assert.equal(await p.locator('[data-effect]').count(),12);
 await p.addStyleTag({content:'body>:not(#world){visibility:hidden!important}'});
 const mask=Array(12).fill(1);
 fs.mkdirSync('build/light',{recursive:true});
 for(let i=0;i<12;i++){
   await p.evaluate(n=>document.querySelectorAll('#fxRows button[title]')[n].click(),i);
   // Wait through a complete off/on cycle to drain any pending poses.
   for(const on of [0,1]){
     mask[i]=on;
     await p.evaluate(n=>document.querySelectorAll('[data-effect]')[n].click(),i);
     await p.waitForFunction(t=>document.querySelector('#world').dataset.fx===t,mask.join(''));
     await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
     await p.screenshot({path:'build/light/'+(i+1)+'-'+on+'.png'});
   }
   console.log(i+1,await p.locator('#tag').textContent())
 }
 assert.deepEqual(errors,[]);
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
