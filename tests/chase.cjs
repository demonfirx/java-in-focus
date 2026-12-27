/* Check rendered marker pixels, rather than simply testing the camera transform.
   Compile an in-memory inspection hook, never exported to the production bundle. */
const {chromium}=require('playwright-core'),{build}=require('esbuild');
const assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const src=await build({entryPoints:['planning/flight/view.js'],bundle:true,write:false,plugins:[{name:'probe',setup(build){
   build.onLoad({filter:/story\.js$/},a=>({contents:fs.readFileSync(a.path,'utf8').replace('prepared=true;', 'window.checkExposure=i=>{hold=-1;draw(i/30)};prepared=true;')}))
  }}]});
  const errors=[];
  const page=await b.newPage();
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,150))});
  await page.route('**/flight/survey.js*',r=>r.fulfill({contentType:'application/javascript',body:src.outputFiles[0].text}));
  for(const [width,height] of [[1088,612],[390,844]]){
   await page.setViewportSize({width,height});
   await page.goto((process.env.ATLAS_URL||'http://127.0.0.1:5782/')+'?frame=219');
   await page.waitForFunction(()=>window.checkExposure&&document.querySelector('#storyHUD').dataset.frame==='219');
   const a=await page.evaluate(()=>{
    const result=[],c=document.createElement('canvas'),src=document.querySelector('#world');
    const ctx=c.getContext('2d',{willReadFrequently:true});c.width=30;c.height=30;
    for(let i=219;i<=262;i++){
     window.checkExposure(i);
     ctx.drawImage(src,Math.round(src.width*.39)-15,Math.round(src.height*.535)-15,30,30,0,0,30,30);
     const pixels=ctx.getImageData(0,0,30,30).data;
     let gold=0;
     for(let j=0;j<pixels.length;j+=4)
      if(pixels[j]>160 && pixels[j+1]>130 && pixels[j+2]<105 && pixels[j+1]-pixels[j+2]>60)gold++;
     result.push(gold);
    }
    return result
   });
   console.log(width,'pixels',Math.min(...a),Math.max(...a),'missing',a.flatMap((v,i)=>v<3?[i+219]:[]));
   assert.ok(a.every(n=>n>=3));
   await page.setViewportSize({width:height,height:width});
   await page.waitForFunction(()=>document.querySelector('#storyHUD').dataset.frame==='219');
  }
  assert.deepEqual(errors,[]);console.log('PASS 44 frames per aspect, both orientations');
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
