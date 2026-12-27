// Exercise the focused scene links and the full drawing buffer, including touch layouts.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('node:fs');
const base=process.env.ATLAS_URL||'http://127.0.0.1:5783/';
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  fs.mkdirSync('build/light',{recursive:true});
  for(const mobile of [false,true]){
   const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:720},isMobile:mobile,hasTouch:mobile});
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,160))});
   await p.goto(base+'#monas?light=7',{waitUntil:'domcontentloaded'});
   await p.waitForSelector('#world[data-ready=monas]');
   await p.waitForSelector('#lab:not([hidden])');
   assert.match(await p.locator('#tag').textContent(),/North pool/);
   await p.locator('[data-effect="6"]').click();
   await p.waitForSelector('#world[data-fx="111111011111"]');
   await p.click('#restore');
   await p.waitForSelector('#world[data-fx="111111111111"]');
   await p.waitForTimeout(350);
   await p.screenshot({path:'build/light/'+(mobile?'touch':'full')+'.jpg',quality:92});
   if(!mobile&&!process.env.LITE){
     await p.selectOption('#density','8k');
     await p.waitForFunction(()=>document.querySelector('#actualSize').textContent==='7680 × 4320');
     console.log('PASS 7680 × 4320, WebGL canvas',await p.locator('#actualSize').textContent());
     await p.selectOption('#density','auto');
     await p.waitForFunction(()=>document.querySelector('#actualSize').textContent!=='7680 × 4320');
   }
   await p.click('#closeLab');await p.click('#aerial');await p.waitForTimeout(400);
   await p.screenshot({path:'build/light/'+(mobile?'small':'wide')+'.jpg',quality:92});
   if(mobile)await p.click('#menu');
   await p.click('[data-site="borobudur"]');
   await p.waitForSelector('#world[data-ready="borobudur"]');
   await p.waitForTimeout(500);
   await p.screenshot({path:'build/light/'+(mobile?'b-small':'b-wide')+'.jpg',quality:92});
   assert.deepEqual(errors,[]);
   console.log('PASS',mobile?'touch':'desktop','Light Lab and two sites');
   await p.close();
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
