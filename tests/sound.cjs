const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const base=process.env.ATLAS_URL;
assert.ok(base?.endsWith('/'),'Set ATLAS_URL to the site root including the trailing slash');
const version=require('node:fs').readFileSync('planning/index.html','utf8').match(/survey[.]js[?]mix=([a-z0-9-]+)/)[1];
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const p=await b.newPage({viewport:{width:1280,height:720}});
  p.setDefaultTimeout(30000);
  const errors=[], requests=[];
  p.on('request',req=>{if(req.url().includes('radio.mp3'))requests.push(req.url())});
  p.on('console',m=>{if(/VALIDATE_STATUS|Shader Error/.test(m.text()))errors.push(m.text().slice(0,120))});p.on('pageerror',err=>errors.push(err.message));
  await p.addInitScript(()=>{
    window.Audio=class extends Audio{constructor(...args){super(...args);window.testAudio=this}};
  });
  await p.goto(base+'?at=0&mix='+version,{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>document.querySelector('#storyHUD').dataset.frame==='0'&&!document.querySelector('#withAudio').disabled&&window.testAudio?.readyState>=2&&testAudio.seekable.length&&testAudio.seekable.end(0)>61);
  const src=await p.evaluate(()=>[testAudio.src,testAudio.duration,testAudio.paused]);
  console.log('Sound ready',src[0].startsWith('blob:')?'cached':'stream',src[1]);
  assert.ok(requests.some(url=>url.includes('radio.mp3?mix='+version)));assert.ok(Math.abs(src[1]-62.30)<.065);assert.equal(src[2],true);
  assert.ok(await p.locator('#withAudio').isVisible());
  const capture=async seconds=>{
    const sample=await p.evaluate(async secs=>{
      if(testAudio.muted||testAudio.volume===0)throw Error('Muted media');
      const stream=testAudio.captureStream();
      const recorder=new MediaRecorder(stream,{mimeType:'audio/webm;codecs=opus'});
      const data=[];
      recorder.ondataavailable=e=>data.push(e.data);
      const done=new Promise(resolve=>recorder.onstop=resolve);
      recorder.start();
      await new Promise(resolve=>setTimeout(resolve,secs*1000));
      recorder.stop();
      await done;
      stream.getTracks().forEach(track=>track.stop());
      const bytes=await new Blob(data).arrayBuffer();
      const buffer=await new OfflineAudioContext(2,1,48000).decodeAudioData(bytes.slice(0));
      const pcm=buffer.getChannelData(0);
      const rms=Math.sqrt(pcm.reduce((acc,x)=>acc+x*x,0)/pcm.length);
      const recording=await new Promise(resolve=>{
        const r=new FileReader();
        r.onload=()=>resolve(r.result.split(',')[1]);
        r.readAsDataURL(new Blob([bytes]))
      });
      return {rms,duration:buffer.duration,recording}
    },seconds);
    console.log('Captured output',sample.duration.toFixed(2),'s', (20*Math.log10(sample.rms)).toFixed(1),'dBFS');
    assert.ok(sample.rms>.009 && sample.duration>seconds*.8);
    if(process.env.SOUND_CAPTURE)require('node:fs').writeFileSync(process.env.SOUND_CAPTURE+'-'+seconds+'.webm', Buffer.from(sample.recording,'base64'));
  };
  if(process.env.SOUND_CAPTURE)await p.screenshot({path:process.env.SOUND_CAPTURE+'-open.jpg'});
  await p.click('#withAudio');
  await p.waitForFunction(()=>!testAudio.paused && testAudio.currentTime>0);
  await capture(5);
  const sync=async t=>{
   await p.waitForFunction(t=>testAudio.readyState>=2 && !testAudio.paused && !testAudio.seeking && !testAudio.error && testAudio.currentTime>t && Math.abs(testAudio.currentTime-Number(document.querySelector('#storyHUD').dataset.frame)/30)<.2,t);
   const [voice,scene]=await p.evaluate(()=>[testAudio.currentTime,Number(document.querySelector('#storyHUD').dataset.frame)/30]);
   console.log('audio/scene',voice.toFixed(2),scene.toFixed(2));
  };
  await sync(1.3);
  for(const [i,start] of [[2,9.2],[4,21.54],[5,28.51],[6,31.42],[8,41.65],[9,51.7]]){
   await p.click('#cutMenu');await p.locator('[data-cut]').nth(i).click();
   await sync(start+.65);if(i===6)await capture(3);
  }
  await p.click('#radio');await p.waitForFunction(()=>testAudio.paused);
  await p.click('#radio');await sync(54);
  await capture(6);await sync(60.8);
  await p.waitForFunction(()=>!document.body.classList.contains('screening')&&testAudio.paused);
  assert.deepEqual(errors,[]);console.log('PASS voice playback, seeks, mute, closing whisper and handoff')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
