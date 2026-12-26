// Check first interaction on a phone viewport, including a denied audio start.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const base=process.env.ATLAS_URL;
assert.ok(base?.endsWith('/'),'Set ATLAS_URL to the site root');
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  try{
    const p=await browser.newPage({viewport:{width:375,height:812},isMobile:true,hasTouch:true});
    const errors=[];
    p.on('pageerror',error=>errors.push(error.message));
    await p.addInitScript(()=>{
      let denied=false;
      window.Audio=class extends Audio{
        constructor(...args){super(...args);window.testAudio=this}
        play(){
          if(!denied){denied=true;return Promise.reject(new DOMException('Blocked','NotAllowedError'))}
          return super.play()
        }
      };
    });
    await p.goto(base+'?at=0&test=sound03',{waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>!document.querySelector('#withAudio').disabled);
    await p.waitForFunction(()=>testAudio.readyState>=2&&testAudio.seekable.length&&testAudio.seekable.end(0)>60);
    if(process.env.SOUND_CAPTURE)await p.screenshot({path:process.env.SOUND_CAPTURE+'-phone.jpg'});
    for(const [width,height] of [[320,568],[844,390],[375,812]]){
      await p.setViewportSize({width,height});
      const b=await p.locator('#withAudio').boundingBox();
      assert.ok(b.x>=0&&b.x+b.width<=width&&b.y>0&&b.y+b.height<=height);
    }
    await p.tap('#withAudio');
    await p.locator('#openAudio:visible').waitFor();
    assert.equal(await p.locator('#storyHUD').getAttribute('data-frame'),'0');
    await p.tap('#withAudio');
    await p.waitForFunction(()=>testAudio.currentTime>.8&&!testAudio.paused&&document.querySelector('#soundGate').hidden);
    await p.tap('#radio');
    await p.waitForFunction(()=>testAudio.paused);
    const f=await p.locator('#storyHUD').getAttribute('data-frame');
    await p.waitForFunction(f=>Number(document.querySelector('#storyHUD').dataset.frame)>Number(f)+10,f);
    await p.tap('#skip');
    await p.locator('[data-site=monas][aria-current=true]').waitFor({state:'attached'});
    await p.tap('#storyLink');
    await p.locator('#withoutAudio').tap();
    await p.waitForFunction(()=>testAudio.paused&&Number(document.querySelector('#storyHUD').dataset.frame)>11);
    await p.tap('#radio');
    await p.waitForFunction(()=>!testAudio.paused&&testAudio.currentTime>.6);
    assert.deepEqual(errors,[]);
    console.log('PASS touch layout, blocked sound, retry, mute, replay and sound recovery');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
