const fs=require('node:fs'),esbuild=require('esbuild');
const {chromium}=require('playwright-core');
(async()=>{
 const bundle=await esbuild.build({
  entryPoints:['planning/flight/view.js'],bundle:true,write:false,minify:true,target:'es2021',
  plugins:[{name:'exportFrames',setup(build){
    build.onLoad({filter:/story\.js$/},a=>({
      contents:fs.readFileSync(a.path,'utf8').replace('return {get active(){return live},start,tick,leave}',
      'window.captureFilmFrame=t=>{hold=-1;draw(t)};return {get active(){return live},start,tick,leave}'),
      loader:'js'}))
  }}]
 });
 fs.mkdirSync('build',{recursive:true});
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 const tall=process.argv.includes('--portrait'),web=!process.argv.includes('--master');
 const ultra=process.argv.includes('--8k'),test=process.argv.includes('--test');
 const fps=ultra?30:60,ratio=ultra?4:tall?4:2;
 const dims=tall?{width:1440,height:2560}:{width:1920*ratio,height:1080*ratio};
 const title='build/Jakarta-R07-'+(test?'probe-':'')+(ultra?'8k.hevc':tall?'tall.hevc':'4k.hevc');
 const out=fs.createWriteStream(title);
 try{
 const p=await b.newPage({viewport:tall?{width:360,height:640}:{width:1920,height:1080},deviceScaleFactor:ratio});
 await p.addInitScript(({web,ratio})=>{window.webMaster=web;window.masterDPR=ratio},{web,ratio});
  p.on('console',m=>{if(m.type()==='error'||m.type()==='log')console.log(m.text().slice(0,165))});
 p.on('pageerror',err=>console.log(err.message.slice(0,160)));
 await p.route('**/flight/survey.js*',route=>route.fulfill({contentType:'application/javascript',body:bundle.outputFiles[0].text}));
 await p.exposeFunction('writestream',s=>out.write(Buffer.from(s,'base64')));
 await p.goto((process.env.ATLAS_URL||'http://127.0.0.1:5782/')+'?frame=0',{waitUntil:'domcontentloaded'});
 await p.waitForFunction(()=>document.querySelector('#storyHUD').dataset.frame==='0'&&window.captureFilmFrame);
 await p.evaluate(async({width,height,ultra,test,fps})=>{
   await document.fonts.ready;
   const world=document.querySelector('#world'),hud=document.querySelector('#storyHUD');
   const canvas=new OffscreenCanvas(width,height),ctx=canvas.getContext('2d',{alpha:false});
   console.log('world',world.width,world.height,'hud',hud.width,hud.height);
   if(world.width!==hud.width||world.height!==hud.height||world.width!==width||world.height!==height)
     throw Error('Mismatched capture buffers');
   ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
   const count=test?15:Math.round(62.3*fps);
   let error,packets=[],q=0;
   const enc=new VideoEncoder({error:e=>{error=e},output:c=>{
      const a=new Uint8Array(c.byteLength);c.copyTo(a);
      let s='';for(let k=0;k<a.length;k+=16384)s+=String.fromCharCode(...a.subarray(k,k+16384));
      packets.push(writestream(btoa(s)));q++;
   }});
   enc.configure({codec:'hvc1.1.6.L183.B0',width,height,framerate:30,bitrate:ultra?70000000:37000000,
     hardwareAcceleration:'prefer-hardware',hevc:{format:'annexb'}});
   const start=Date.now();
   for(let i=0;i<count;i++){
     window.captureFilmFrame(test?[.5,3,4,7.47,10.35,12.7,13.3,18,23,30,33,36,43,52.4,55][i]:i/fps);
     ctx.drawImage(world,0,0,width,height);
     ctx.drawImage(hud,0,0,width,height);
     if(!window.webMaster){ctx.save();
     ctx.font='500 14px Montserrat,Arial,sans-serif';ctx.textAlign='right';
     ctx.shadowColor='#000';ctx.shadowBlur=4;ctx.fillStyle='#ffffffca';
     ctx.fillText('Map data © OpenStreetMap contributors  ·  openstreetmap.org/copyright',width-26,height-18);
     ctx.restore()}
     const frame=new VideoFrame(canvas,{timestamp:Math.round(i*1000000/30)});
     enc.encode(frame,{keyFrame:i%fps===0});frame.close();
     if(error)throw error;
     if(i%180===0)console.log(i,((Date.now()-start)/1000).toFixed(1),'s');
     if(i%4===3||enc.encodeQueueSize>6){
       if(enc.encodeQueueSize>6)await enc.flush();
       await Promise.all(packets);packets=[];await new Promise(r=>setTimeout(r,0))
     }
   }
   await enc.flush();await Promise.all(packets);enc.close();
   if(q!==count)throw Error('Missing frames: '+q);
 },{...dims,ultra,test,fps});
 await new Promise(resolve=>out.end(resolve));
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
