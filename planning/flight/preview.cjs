const {chromium}=require('playwright-core'), fs=require('node:fs');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const page=await b.newPage({viewport:{width:896,height:504},reducedMotion:'reduce'});
  page.on("pageerror",e=>console.log(e.message));
  await page.addInitScript(()=>{
   const orig=HTMLCanvasElement.prototype.getContext;
   HTMLCanvasElement.prototype.getContext=function(type,opts){
    return orig.call(this,type,type==='webgl2'?{...opts,preserveDrawingBuffer:true}:opts)
   }
  });
  for(const slug of ['monas','borobudur','prambanan','toraja','toba','padar','kelimutu']){
   await page.goto((process.env.ATLAS_URL||'http://127.0.0.1:5782/')+'?main=1#'+slug,{waitUntil:'domcontentloaded'});
   await page.waitForSelector('[data-site='+slug+'][aria-current=true]',{state:'attached'});
   const data=await page.evaluate(async()=>{
    for(let i=0;i<3;i++)await new Promise(requestAnimationFrame);
    return document.querySelector('#world').toDataURL('image/webp',.78).split(',')[1]
   });
   console.log(slug,data.length);
   fs.writeFileSync('docs/flight/view-'+slug+'.webp',Buffer.from(data,'base64'))
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
