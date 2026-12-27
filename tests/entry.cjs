// A blocked attempt must never stop the film or introduce a start menu.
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
      let touched=false;
      window.addEventListener('pointerdown',()=>{touched=true},{once:true});
      const play=HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play=function(){
        if(!this.muted&&!touched)return Promise.reject(new DOMException('Blocked','NotAllowedError'));
        return play.call(this)
      };
      Object.defineProperty(window,'testAudio',{get:()=>document.querySelector('#night')});
    });
    await p.goto(base+'?at=0&mix=focus-07&v=focus-07',{waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>testAudio.currentTime>.34&&testAudio.readyState>=2);
    assert.equal(await p.locator('#soundGate').count(),0);
    assert.equal(await p.evaluate(()=>testAudio.muted&&!testAudio.paused),true);
    if(process.env.SOUND_CAPTURE)await p.screenshot({path:process.env.SOUND_CAPTURE+'-phone.jpg'});
    for(const [width,height] of [[320,568],[844,390],[375,812]]){
      await p.setViewportSize({width,height});
      const b=await p.locator('#filmVolume').boundingBox();
      assert.ok(b.x>0&&b.x+b.width<=width&&b.y>0&&b.y+b.height<=height);
    }
    const frame=await p.evaluate(()=>testAudio.currentTime*30);
    await p.touchscreen.tap(145,340);
    await p.waitForFunction(f=>!testAudio.paused&&!testAudio.muted&&testAudio.currentTime>=f/30,frame);
    await p.tap('#radio');
    await p.waitForFunction(()=>testAudio.muted&&!testAudio.paused);
    const f=await p.evaluate(()=>testAudio.currentTime*30);
    await p.waitForFunction(f=>testAudio.currentTime*30>Number(f)+10,f);
    await p.touchscreen.tap(170,330);
    assert.equal(await p.evaluate(()=>testAudio.muted&&!testAudio.paused),true,'respect manual mute');
    await p.tap('#volume');
    await p.waitForFunction(()=>!testAudio.paused&&!testAudio.muted&&testAudio.volume>.43&&testAudio.volume<.57);
    await p.tap('#skip');
    await p.locator('[data-site=monas][aria-current=true]').waitFor({state:'attached'});
    assert.equal(await p.locator('#filmVolume').isVisible(),false);
    await p.tap('#storyLink');
    await p.waitForFunction(()=>!testAudio.paused&&!testAudio.muted&&testAudio.currentTime>.6&&testAudio.volume<.57);
    assert.deepEqual(errors,[]);
    console.log('PASS mobile autoplay fallback, manual mute, touch volume and replay');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
