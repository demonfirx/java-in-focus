/* Check rendered marker pixels, rather than simply testing the camera transform.
   Compile an in-memory inspection hook, never exported to the production bundle. */
const {chromium}=require('playwright-core'),{build}=require('esbuild');
const assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const src=await build({entryPoints:['planning/flight/view.js'],bundle:true,write:false,plugins:[{name:'probe',setup(build){
   build.onLoad({filter:/story\.js$/},a=>({contents:fs.readFileSync(a.path,'utf8').replace('prepared=true;', 'window.checkExposure=i=>{hold=-1;draw(i/30);const car=scene.getObjectByName("MRT 6"),pt=car.localToWorld(new T.Vector3(0,2.46,10.2875)).project(camera),eye=car.worldToLocal(camera.position.clone());return {x:(pt.x+1)/2,y:(1-pt.y)/2,behind:eye.z-10.0375,lateral:eye.x,h:eye.y}};prepared=true;')}))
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
    for(let i=189;i<=273;i++){
     const pose=window.checkExposure(i);
     ctx.drawImage(src,Math.round(src.width*pose.x)-15,Math.round(src.height*pose.y)-15,30,30,0,0,30,30);
     const pixels=ctx.getImageData(0,0,30,30).data;
     let gold=0;
     for(let j=0;j<pixels.length;j+=4)
      if(pixels[j]>160 && pixels[j+1]>130 && pixels[j+2]<105 && pixels[j+1]-pixels[j+2]>60)gold++;
     result.push({...pose,gold});
    }
    return result
   });
   const frame=n=>a[n-189];
   const lock=a.slice(219-189,243-189);
   console.log(width,'rear distance at F189 / F219 / F240 / F261',...[189,219,240,261].map(n=>frame(n).behind.toFixed(2)),'missing clue',lock.flatMap((v,i)=>v.gold<2?[i+219]:[]));
   assert.ok(lock.every(s=>s.gold>=2),'lost marker before passing the tail');
   assert.ok(frame(189).behind>85&&frame(219).behind>15&&frame(240).behind<5);
   assert.ok(frame(219).h<5&&frame(240).h<3);
   assert.ok(a.slice(1,73).every((p,i)=>p.behind<a[i].behind),'must close the gap without retreating');
   assert.ok(frame(261).behind<-18&&frame(261).lateral>2&&frame(261).lateral<6,'must pass at window level');
   assert.ok(frame(273).lateral>8,'must peel away to street');
   await page.setViewportSize({width:height,height:width});
   await page.waitForFunction(()=>document.querySelector('#storyHUD').dataset.frame==='219');
  }
  assert.deepEqual(errors,[]);console.log('PASS 85 frames per aspect, both orientations');
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
