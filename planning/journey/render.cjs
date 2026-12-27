// ATLAS_URL serves docs with HTTP range support. No dependencies are fetched during the shoot.
const fs=require('node:fs'),{chromium}=require('playwright-core');
(async()=>{
 const js=await require('esbuild').build({entryPoints:['planning/journey/route.js'],format:'iife',globalName:'Journey',bundle:true,write:false,minify:true});
 const base=process.env.ATLAS_URL||'http://127.0.0.1:5783/';
 const b=await chromium.launch({channel:'chrome'});
 const stage='build/journey/';
 const proof=process.argv.includes('--proof');
 try{
 for(const tall of [false,true]){
   const p=await b.newPage({viewport:{width:1024,height:576}});
   p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,400))});
   await p.route(base+'flight-check',r=>r.fulfill({contentType:'text/html',body:'<style>@font-face{font-family:Montserrat;src:url(/montserrat.woff2);font-weight:100 950}</style>'}));
   await p.route('**/java.dat',r=>r.fulfill({path:stage+'java.dat'}));
   await p.goto(base+'flight-check');await p.addScriptTag({content:js.outputFiles[0].text});
   const slug=tall?'tall':'wide',name=stage+slug;
   const out=proof?null:fs.createWriteStream(name+'.hevc');
   await p.exposeFunction('sendChunk',(data,n)=>{if(proof)fs.writeFileSync(name+'-'+n+'.jpg',Buffer.from(data,'base64'));else out.write(Buffer.from(data,'base64'))});
   await p.evaluate(async({proof,tall})=>{
     const w=tall?(proof?540:1440):(proof?960:3840),h=tall?(proof?960:2560):(proof?540:2160);
     const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
     const render=await Journey.init(canvas,w,h);
     if(proof){
       for(const i of [58,185,319,420,587,695,827]){
         render(i);await sendChunk(canvas.toDataURL('image/jpeg',.94).split(',')[1],i)
       }
       return
     }
     let jobs=[],error,count=0;
     const enc=new VideoEncoder({error:e=>{error=e},output:p=>{
       count++;
       const a=new Uint8Array(p.byteLength);p.copyTo(a);let s='';
       for(let i=0;i<a.length;i+=16384)s+=String.fromCharCode(...a.subarray(i,i+16384));
       jobs.push(sendChunk(btoa(s),count))
     }});
     // Raw elementary stream. Packaging assigns the 60 Hz presentation clock.
     enc.configure({codec:'hvc1.1.6.L183.B0',framerate:30,width:w,height:h,bitrate:41500000,hardwareAcceleration:'prefer-hardware',hevc:{format:'annexb'}});
     for(let i=0;i<900;i++){
       render(i);
       const f=new VideoFrame(canvas,{timestamp:Math.round(i*1000000/30)});
       enc.encode(f,{keyFrame:i%60===0});f.close();if(error)throw error;
       if(enc.encodeQueueSize>7||i%8===7){
         if(enc.encodeQueueSize>7)await enc.flush();
         await Promise.all(jobs);jobs=[];await new Promise(r=>setTimeout(r,0))
       }
     }
     await enc.flush();await Promise.all(jobs);enc.close();if(count!==900)throw Error(count+' frames')
   },{proof,tall});
   if(out)await new Promise(resolve=>out.end(resolve));
   await p.close();console.log(slug,'done')
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
