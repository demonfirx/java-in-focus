// Exercise the real build. ATLAS_URL must point to the site root, with a trailing slash.
const {chromium}=require('playwright-core'), assert=require('node:assert/strict');
const base=process.env.ATLAS_URL||'http://127.0.0.1:5782/';
const fs=require('node:fs');
const lines=JSON.parse(fs.readFileSync('planning/flight/lines.json','utf8'));
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
   const p=await b.newPage({viewport:{width:1280,height:720},reducedMotion:'reduce'});
   await p.context().grantPermissions(['clipboard-read','clipboard-write']);
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.on('console',m=>{if(/VALIDATE_STATUS|Shader Error/.test(m.text()))errors.push(m.text().slice(0,140))});
   const check=async name=>{
     await p.evaluate(()=>document.fonts.ready);
     const report=await p.evaluate(()=>[innerWidth,document.documentElement.scrollWidth,document.fonts.check('900 24px Montserrat'),document.querySelector('.odie')?.textContent]);
     if(process.env.JAKARTA_SHOTS)await p.screenshot({path:'build/film-ref/check-'+name+'.jpg',quality:90});
     assert.equal(report[0],report[1],name+' overflow '+report.join('/'));
     assert.ok(report[2]);assert.equal(report[3],'ODIE.');
   };
   await p.goto(base+'voice.html');
   await check('voice');
   await p.click('#copy');
   await p.waitForSelector('#copy-status:not(:empty)');
   const text=await p.evaluate(()=>navigator.clipboard.readText());
   assert.equal(text.replaceAll('\r',''),lines.map(a=>a[2]).join('\n'));
   assert.equal(await p.locator('.cue').count(),lines.length);
   await p.click('summary');await p.locator('.cue button').last().click();
   await p.waitForFunction(()=>document.querySelector('.cue:last-child button').innerText.includes('Copied'));
   assert.equal(await p.evaluate(()=>navigator.clipboard.readText()),lines.at(-1)[2]);
   console.log('PASS copy all and single lines');
   await p.setViewportSize({width:360,height:740});
   for(const page of ['voice.html','collection.html','monas/','prambanan/','toraja/','padar/','kelimutu/','toba/','borobudur/']){
     await p.goto(base+page,{waitUntil:'domcontentloaded'});await check(page.replace(/[./]/g,'-'))
   }
   console.log('PASS mobile brand and type on collection and seven landmark pages');
   await p.goto(base+'?frame=34',{waitUntil:'domcontentloaded'});
   await p.waitForFunction(()=>document.querySelector('#storyHUD').dataset.frame==='34');
   await check('mobile-open');
   for(const t of [3.74,12.77,30.99,52.42,56.8,57.76,60.37]){
      await p.evaluate(t=>{const btn=document.querySelector('[data-cut]'),v=btn.dataset.cut;btn.dataset.cut=t;btn.click();btn.dataset.cut=v;if(!document.querySelector('#chapters').hidden)document.querySelector('#cutMenu').click()},t);
      await check('mobile-'+t)
   }
   await p.click('#skip');await p.locator('[data-site=monas][aria-current=true]').waitFor({state:'attached'});
   await check('mobile-atlas');
   await p.setViewportSize({width:1440,height:900});await check('desktop-atlas');
   assert.deepEqual(errors,[]);console.log('PASS rendering, camera cues, handoff, no page errors')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
