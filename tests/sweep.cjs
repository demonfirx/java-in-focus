// Check the production composited picture, not just the value of a uniform.
// ATLAS_URL should point at the root of a served docs/ build.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const url=process.env.ATLAS_URL||'http://127.0.0.1:5782/';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
   const page=await browser.newPage({viewport:{width:1280,height:720}});
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,180))});
   for(const [frame,min,max] of [[30,0,.025],[78,.085,.26],[84,.335,.47],[90,.7,.95],[484,.65,.91]]){
     await page.goto(url+'?frame='+frame,{waitUntil:'domcontentloaded'});
     await page.waitForFunction(f=>document.querySelector('#storyHUD').dataset.frame===String(f),frame);
     await page.evaluate(()=>document.fonts.ready);
     const img=await page.screenshot({type:'png'});
     const report=await page.evaluate(async({png,f})=>{
       const image=new Image();
       image.src='data:image/png;base64,'+png;
       await image.decode();
       const c=document.createElement('canvas');
       c.width=320;c.height=180;
       const ctx=c.getContext('2d');
       ctx.drawImage(image,0,0,320,180);
       const a=ctx.getImageData(0,0,320,180).data;
       const columns=[],luminance=[];
       for(let x=0;x<320;x++){
         let signal=0,luma=0;
         // Stay clear of the instruments, captions and white wordmark.
         for(let y=72;y<96;y++){
           const i=4*(x+320*y);
           const red=a[i],green=a[i+1],blue=a[i+2];
           if(red-blue>45&&red>112)signal++;
           luma+=.2126*red+.7152*green+.0722*blue;
         }
         if(signal>=3)columns.push(x);
         luminance.push(luma/24);
       }
       if(f===484){
         // The cyan rim clips to white near the street lamps. Locate both
         // crests by brightness across the band, excluding the central spokes.
         const peak=(a,b)=>luminance.indexOf(Math.max(...luminance.slice(a,b)),a);
         const left=peak(0,112),right=peak(208,320);
         if(Math.min(luminance[left],luminance[right])<160)throw Error('Missing scan rim');
         return {width:(right-left)/320,center:(right+left)/640}
       }
       const width=columns.length?(columns.at(-1)-columns[0])/320:0;
       return {width,center:width?(columns.at(-1)+columns[0])/640:.5}
     },{png:img.toString('base64'),f:frame});
     console.log('frame',frame,report);
     assert(report.width>=min&&report.width<=max,'Unexpected aperture at frame '+frame);
     if(min>0)assert(Math.abs(report.center-.5)<.06,'Off-centre scan at frame '+frame)
   }
   assert.deepEqual(errors,[]);
   console.log('PASS storm, three stages of the HI descent and Melawai sweep')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
