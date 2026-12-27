// Cold video start, real decoder output and rapid changes of destination.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const base=process.env.ATLAS_URL||'http://127.0.0.1:5783/';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
 for(const tall of [false,true]){
  const p=await browser.newPage({viewport:tall?{width:390,height:844}:{width:1366,height:768},isMobile:tall,hasTouch:tall});
  const requests=[],errors=[];
  p.on('request',r=>requests.push(r.url()));
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{
    window.blocks=[];new PerformanceObserver(list=>list.getEntries().forEach(e=>blocks.push(Math.round(e.duration)))).observe({type:'longtask'});
    document.addEventListener('DOMContentLoaded',()=>{
      const v=document.getElementById('night');
      v?.requestVideoFrameCallback(now=>window.firstVideo=Math.round(now));
    })
  });
  await p.goto(base,{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>window.firstVideo>0&&document.querySelector('#night').currentTime>2);
  const stats=await p.evaluate(()=>{
    const v=document.querySelector('#night'),q=v.getVideoPlaybackQuality();
    return {firstMs:window.firstVideo,dropped:q.droppedVideoFrames,decoded:q.totalVideoFrames,blocks,source:v.dataset.layout,width:v.videoWidth,height:v.videoHeight,fps:v.dataset.fps}
  });
  console.log(tall?'portrait':'wide',JSON.stringify(stats));
  assert(!requests.some(r=>/survey\.js|explore\.js|models\/\w+\.js/.test(r)),'3D requested before film');
  assert(stats.decoded>90,'Expected a 60 fps stream');
  assert(Math.min(stats.width,stats.height)>=720,'Expected at least HD');
  assert.equal(stats.fps,'60');
  assert(stats.source.includes(tall?'tall':'wide'));
  if(process.env.SHOTS){
    await p.evaluate(()=>document.querySelector('#night').currentTime=7.88);
    await p.waitForFunction(()=>!document.querySelector('#night').seeking);
    await p.screenshot({path:'build/r06/movie-'+tall+'.jpg'})
  }
  await p.evaluate(()=>{window.blocks=[];window.zero=performance.now();document.querySelector('#skip').click()});
  const ready=async slug=>{
    await p.waitForFunction(s=>document.querySelector('#world').dataset.ready===s,slug);
    return p.evaluate(s=>Math.round(performance.getEntriesByName('atlas-'+s).at(-1).startTime-zero),slug);
  };
  const times={monas:await ready('monas')};
  for(const slug of ['borobudur','prambanan','borobudur','toraja','toba','padar','kelimutu']){
   await p.evaluate(s=>{window.zero=performance.now();document.querySelector('[data-site='+s+']').click()},slug);
   times[times[slug]?'return':slug]=await ready(slug)
  }
  console.log('ready ms',JSON.stringify(times),'long tasks (ms)',await p.evaluate(()=>blocks.join(',')));
  await p.evaluate(async()=>{
    for(const s of ['padar','toba','prambanan','monas','toraja','borobudur']){
      document.querySelector('[data-site='+s+']').click();await new Promise(requestAnimationFrame)
    }
  });
  await ready('borobudur');
  await p.waitForFunction(()=>!document.getElementById('preview').classList.contains('show'));
  assert.equal(await p.locator('h1').textContent(),'Borobudur');
  assert.deepEqual(errors,[]);await p.close()
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
