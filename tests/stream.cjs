// ATLAS_URL must point to an HTTP server with byte ranges. No WebGL required.
// SPEED sets a bandwidth limit in Mbit/s for testing automatic quality changes.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const url=process.env.ATLAS_URL||'http://127.0.0.1:5783/';
(async()=>{
  const b=await chromium.launch({channel:'chrome',args:['--autoplay-policy=no-user-gesture-required']});
  try{
    const tall=process.env.TALL==='1';
    const p=await b.newPage({viewport:tall?{width:390,height:844}:{width:1600,height:900},isMobile:tall,hasTouch:tall});
    const speed=Number(process.env.SPEED||0),duration=Number(process.env.DURATION||12);
    p.setDefaultTimeout(45000);
    if(speed){
      const c=await p.context().newCDPSession(p);
      await c.send('Network.enable');
      await c.send('Network.emulateNetworkConditions',{offline:false,latency:45,downloadThroughput:speed*125000,uploadThroughput:2000000})
    }
    const errors=[],files=new Set();
    p.on('pageerror',e=>errors.push(e.message));
    p.on('response',r=>{
      if(r.url().endsWith('.mp4'))files.add(r.url().split('/').pop());
      if(r.status()>=400)errors.push([r.status(),r.url()])
    });
    await p.addInitScript(()=>{
      if(window!==top)return;
      // Reproduce the low estimate that pinned the old player to a 576p file.
      Object.defineProperty(navigator,'connection',{value:{effectiveType:'4g',downlink:1.5,saveData:false}});
      window.sample={frames:0,stalls:0,resolutions:[]};
      document.addEventListener('DOMContentLoaded',()=>{
        const v=document.querySelector('#night'),s=window.sample;
        v.addEventListener('waiting',()=>{if(s.frames>1&&!v.seeking&&!v.ended)s.stalls++});
        const frame=(now,t)=>{
          if(!s.frames){
            s.firstMs=Math.round(now);
            s.afterHTML=Math.round(now-performance.getEntriesByType('navigation')[0].responseEnd)
          }
          const dim=t.width+'x'+t.height;
          if(s.resolutions.at(-1)!==dim)s.resolutions.push(dim);
          s.frames++;
          v.requestVideoFrameCallback(frame)
        };
        v.requestVideoFrameCallback(frame)
      })
    });
    await p.goto(url+'?v=focus-07',{waitUntil:'domcontentloaded'});
    await p.waitForFunction(t=>document.querySelector('#night').currentTime>t,duration,{timeout:duration*1500+35000});
    const result=await p.evaluate(()=>{
      const v=document.querySelector('#night'),q=v.getVideoPlaybackQuality();
      return {...sample,total:q.totalVideoFrames,dropped:q.droppedVideoFrames,fps:v.dataset.fps,adaptive:v.currentSrc.startsWith('blob:')}
    });
    console.log(speed||'Unlimited',JSON.stringify(result),[...files].join(', '));
    assert.equal(result.fps,'60');assert(result.adaptive);
    assert(result.resolutions.every(r=>Math.min(...r.split('x').map(Number))>=720));
    if(!speed)assert.equal(result.resolutions.at(-1),tall?'1080x1920':'1920x1080');
    assert(result.total>=duration*58);
    assert.equal(result.stalls,0);
    assert(result.dropped<Math.max(4,.01*result.total));
    if(!speed&&duration<50){
      for(const [value,target] of [['720',720],['1080',1080]]){
        if(tall&&await p.locator('#filmMenu').evaluate(el=>el.classList.contains('quiet'))){
          await p.touchscreen.tap(125,320);
        }
        await p.click('#cutMenu');
        await p.selectOption('#quality',value);
        await p.click('#cutMenu');
        await p.waitForFunction(w=>{
          const v=document.querySelector('#night');
          return Math.min(v.videoWidth,v.videoHeight)===w&&!v.paused&&!v.seeking
        },target,{timeout:12000})
      }
      console.log('PASS quality change in place')
    }
    assert.deepEqual(errors,[])
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
