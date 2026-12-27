const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('node:fs');
const base=process.env.ATLAS_URL||'http://127.0.0.1:5783/';
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--autoplay-policy=document-user-activation-required']});
 fs.mkdirSync('build/journey',{recursive:true});
 try{
   for(const tall of [false,true]){
     const size=tall?{width:390,height:844}:{width:1440,height:810};
     const p=await b.newPage({viewport:size,isMobile:tall,hasTouch:tall});
     const errors=[];
     p.on('pageerror',e=>errors.push(e.message));
     p.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])});
     p.setDefaultTimeout(35000);
     const waitChapter=(name,t=.28)=>p.waitForFunction(([name,t])=>{
       const v=document.querySelector('#night');
       return v.dataset.chapter===name&&v.readyState>=2&&!v.paused&&!v.seeking&&v.currentTime>t
     },[name,t]);
     const menu=async()=>{
       if(tall)await p.touchscreen.tap(170,390);else await p.mouse.move(234,220);
       await p.click('#cutMenu');
     };
     await p.goto(base+'?journey=1',{waitUntil:'domcontentloaded'});
     await waitChapter('journey');
     const layout=tall?'tall':'wide';
     const v=p.locator('#night');
     const specs=await v.evaluate(el=>[el.videoWidth,el.videoHeight,el.duration,el.dataset.layout]);
     assert.deepEqual(specs,tall?[1080,1920,15,layout]:[1920,1080,15,layout]);
     await v.evaluate(el=>el.currentTime=6.98);
     await waitChapter('journey',7);
     await p.screenshot({path:'build/journey/'+layout+'-site.jpg',quality:94});
     await menu();
     assert(await p.locator('#quality').isHidden());
     await p.locator('button[data-cut]').first().click();
     await waitChapter('jakarta');
     await p.locator('#volume').press('Home');
     await menu();
     await p.click('#journeyCut');
     await waitChapter('journey');
     assert(await v.evaluate(el=>el.muted));
     await v.evaluate(el=>el.currentTime=14.26);
     await p.waitForSelector('#world[data-ready="borobudur"]');
     await p.waitForFunction(()=>location.hash==='#borobudur');
     assert(!new URL(p.url()).searchParams.has('journey'));
     assert(await v.isHidden());
     assert.deepEqual(errors,[]);
     console.log(layout,'PASS autoplay, cut both ways, mute, full flight to Borobudur');
     await p.close()
   }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
