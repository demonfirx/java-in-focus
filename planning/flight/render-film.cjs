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
 const dims=tall?{width:1080,height:1920}:{width:1920,height:1080};
 const out=fs.createWriteStream('build/Jakarta-Night-Search-R06'+(tall?'-tall':'')+(web?'':'-master')+'.h264');
 try{
 const ratio=tall?4:4/3;
 const p=await b.newPage({viewport:tall?{width:360,height:640}:dims,deviceScaleFactor:ratio});
 await p.addInitScript(({web,ratio})=>{window.webMaster=web;window.masterDPR=ratio},{web,ratio});
 p.on('console',m=>{if(m.type()==='error'||m.type()==='log')console.log(m.text().slice(0,165))});
 p.on('pageerror',err=>console.log(err.message.slice(0,160)));
 await p.route('**/flight/survey.js*',route=>route.fulfill({contentType:'application/javascript',body:bundle.outputFiles[0].text}));
 await p.exposeFunction('writestream',s=>out.write(Buffer.from(s,'base64')));
 await p.goto((process.env.ATLAS_URL||'http://127.0.0.1:5782/')+'?frame=0',{waitUntil:'domcontentloaded'});
 await p.waitForFunction(()=>document.querySelector('#storyHUD').dataset.frame==='0'&&window.captureFilmFrame);
 await p.evaluate(async({width,height})=>{
   await document.fonts.ready;
   const world=document.querySelector('#world'),hud=document.querySelector('#storyHUD');
   const canvas=new OffscreenCanvas(width,height),ctx=canvas.getContext('2d',{alpha:false});
   console.log('world',world.width,world.height,'hud',hud.width,hud.height);
   if(world.width!==hud.width||world.height!==hud.height||world.width*3!==width*4||world.height*3!==height*4)
     throw Error('Mismatched capture buffers');
   ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
   const fps=60,count=Math.round(62.3*fps);
   let error,packets=[],q=0;
   const enc=new VideoEncoder({error:e=>{error=e},output:c=>{
      const a=new Uint8Array(c.byteLength);c.copyTo(a);
      let s='';for(let k=0;k<a.length;k+=16384)s+=String.fromCharCode(...a.subarray(k,k+16384));
      packets.push(writestream(btoa(s)));q++;
   }});
   enc.configure({codec:'avc1.64002a',width,height,framerate:fps,bitrate:38000000,avc:{format:'annexb'}});
   const start=Date.now();
   for(let i=0;i<count;i++){
     window.captureFilmFrame(i/fps);
     ctx.drawImage(world,0,0,width,height);
     ctx.drawImage(hud,0,0,width,height);
     if(!window.webMaster){ctx.save();
     ctx.font='500 14px Montserrat,Arial,sans-serif';ctx.textAlign='right';
     ctx.shadowColor='#000';ctx.shadowBlur=4;ctx.fillStyle='#ffffffca';
     ctx.fillText('Map data © OpenStreetMap contributors  ·  openstreetmap.org/copyright',width-26,height-18);
     ctx.restore()}
     const frame=new VideoFrame(canvas,{timestamp:Math.round(i*1000000/fps)});
     enc.encode(frame,{keyFrame:i%180===0});frame.close();
     if(error)throw error;
     if(i%180===0)console.log(i,((Date.now()-start)/1000).toFixed(1),'s');
     if(i%6===5||enc.encodeQueueSize>9){
       if(enc.encodeQueueSize>9)await enc.flush();
       await Promise.all(packets);packets=[];await new Promise(r=>setTimeout(r,0))
     }
   }
   await enc.flush();await Promise.all(packets);enc.close();
   if(q!==count)throw Error('Missing frames: '+q);
 },dims);
 await new Promise(resolve=>out.end(resolve));
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
