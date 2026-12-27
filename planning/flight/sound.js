// The camera starts immediately. Follow the audio clock once playback starts.
const $=s=>document.querySelector(s);
const trackURL='flight/radio.mp3?mix=night-04';

export function soundtrack(){
 const audio=new Audio(),radio=$('#radio'),bar=$('#filmMenu');
 audio.preload='auto';
 let request=0,showing=false,prepared=false,local=false;
 let mode='off',position=0,origin=0,muted=false,lastProgress=0;
 const now=()=>performance.now()/1000;

 const panel=$('#filmVolume'),slider=$('#volume'),tip=panel.querySelector('output');
 const rect=[0,0,0,0];
 let volume=1,gain,fadeTip;
 function measure(){
   if(panel.hidden){rect.fill(0);return}
   const b=panel.getBoundingClientRect();
   rect[0]=(b.x+b.width/2)/innerWidth;
   rect[1]=1-(b.y+b.height/2)/innerHeight;
   rect[2]=b.width/(innerWidth*2);rect[3]=b.height/(innerHeight*2);
 }
 function size(scale,small){
   const x=small?18:45*scale,y=small?22:36*scale;
   const font=small?20:Math.min(36,28*scale);
   panel.style.left=(x-Math.min(14,x*.47))+'px';
   panel.style.top=(y+font*.38)+'px';
   panel.style.setProperty('--logoSize',font+'px');
   measure()
 }
 new ResizeObserver(measure).observe(panel);
 function reflect(on){
   const amount=on?Math.round(volume*100):0;
   slider.value=String(amount);
   slider.setAttribute('aria-valuetext',amount+'%');
   panel.style.setProperty('--level',amount+'%');
   panel.classList.toggle('soft',amount<50);
   tip.textContent=amount+'%';
   radio.setAttribute('aria-pressed',String(on));
   radio.title=on?'Mute':'Enable sound';
   radio.setAttribute('aria-label',radio.title);
 }
 function state(next){
   mode=next;
   reflect(next==='playing'||next==='starting')
 }
 function level(){
   if(!gain){
     audio.volume=volume;
     // Some mobile browsers expose a read-only media volume.
     if(Math.abs(audio.volume-volume)>.005&&window.AudioContext){
       try{
         const ctx=new AudioContext();
         const source=ctx.createMediaElementSource(audio);
         gain=ctx.createGain();source.connect(gain);gain.connect(ctx.destination);
       }catch{ /* Hardware volume remains available. */ }
     }
   }
   if(gain){
     const ctx=gain.context;
     if(ctx.state==='suspended')ctx.resume().catch(()=>{});
     gain.gain.setTargetAtTime(volume,ctx.currentTime,.012);
   }
 }
 function interrupt(){
   request++;audio.pause();
 }
 function resetClock(t){
   position=t;
   origin=now()-t;
   lastProgress=now();
 }
 function failed(){
   interrupt();
   state('blocked');
   resetClock(position);
 }
 function play(){
   if(!showing||!prepared||muted||document.hidden)return;
   const ticket=++request;
   state('starting');
   try{
     if(audio.error)audio.load();
     if(Math.abs(audio.currentTime-position)>.025)audio.currentTime=position;
     audio.play().then(()=>{
       if(request!==ticket)return;
       // If loading took time, catch the ongoing shot instead of rewinding it.
       if(Math.abs(audio.currentTime-position)>.10)audio.currentTime=position;
       lastProgress=now();
       state('playing');
     }).catch(()=>{if(request===ticket)failed()});
   }catch{failed()}
 }
 audio.addEventListener('error',()=>{
   if(mode==='starting'||mode==='playing')failed();
 });
 // Local preview servers sometimes send the whole MP3 without range support.
 audio.addEventListener('canplay',async()=>{
   const ranges=audio.seekable;
   if(location.protocol==='file:'||local||(ranges.length&&ranges.end(ranges.length-1)>.01))return;
   try{
     const response=await fetch(trackURL);
     if(!response.ok)return;
     const blob=await response.blob();
     if(audio.seekable.length&&audio.seekable.end(audio.seekable.length-1)>.01)return;
     local=true;
     const resumeAudio=mode==='playing'||mode==='starting';
     interrupt();
     audio.src=URL.createObjectURL(blob);
     if(resumeAudio)play();
   }catch{ /* Sequential playback can still use the original URL. */ }
 },{once:true});
 function open(){
   interrupt();showing=true;prepared=false;panel.hidden=true;measure();
   state('off');resetClock(0);
   if(!audio.hasAttribute('src'))audio.src=trackURL;
 }
 function ready(at,frozen){
   resetClock(at);prepared=true;bar.hidden=false;
   if(!frozen){panel.hidden=false;measure();play()}
 }
 function seek(t){
   if(panel.hidden){panel.hidden=false;measure()}
   resetClock(t);
   if(!muted)play();
 }
 function clock(){
   const tick=now();
   if(mode==='playing'){
     if(audio.ended)return Infinity;
     if(!audio.seeking&&audio.currentTime>position){
       position=audio.currentTime;
       lastProgress=tick;origin=tick-position;
       return position;
     }
     // A missing or stalled track must never hold the viewer on a still.
     if(tick-lastProgress>.65)failed();
   }
   if(mode!=='playing')position=tick-origin;
   return position;
 }
 function close(){
   showing=false;prepared=false;interrupt();state('off');bar.hidden=true;panel.hidden=true;measure();
 }
 function suspend(){
   interrupt();
   if(mode==='playing'||mode==='starting')state('off');
 }
 function resume(){
   if(!showing||!prepared)return;
   resetClock(position);
   if(mode!=='blocked')play();
 }
 function unlock(){
   if(showing&&prepared&&!muted&&mode==='blocked'){level();play()}
 }
 function choose(on){
   muted=!on;
   resetClock(position);
   if(muted){interrupt();state('off')}
   else{
     level();
     if(mode==='playing'||mode==='starting')reflect(true);
     else play()
   }
 }
 radio.onclick=()=>choose(mode!=='playing'&&mode!=='starting');
 slider.oninput=()=>{
   const value=Number(slider.value);
   if(value>0)volume=value/100;
   choose(value>0);
   panel.classList.add('adjusting');
   clearTimeout(fadeTip);
   fadeTip=setTimeout(()=>panel.classList.remove('adjusting'),800)
 };
 return {open,ready,close,seek,clock,suspend,resume,unlock,size,rect};
}
