// The picture follows the soundtrack. Never run the film silently unless
// the visitor explicitly chooses that option.
const $=s=>document.querySelector(s);
const trackURL='flight/radio.mp3?mix=night-03';

export function soundtrack(onStart,leave){
 const audio=new Audio(),gate=$('#soundGate'),enable=$('#withAudio'),status=$('#audioStatus');
 const radio=$('#radio'),bar=$('#filmMenu'),fallback=$('#openAudio');
 audio.preload='auto';
 fallback.href=trackURL;
 let request=0,watchdog,showing=false,enabled=false,pending=false;
 let position=0,origin=0,prepared=false,local=false;
 const now=()=>performance.now()/1000;

 function state(on){
   enabled=on;
   radio.textContent=on?'Mute':'Enable sound';
   radio.setAttribute('aria-pressed',String(on));
   bar.classList.toggle('noSound',!on);
 }
 function interrupt(){
   request++;clearTimeout(watchdog);audio.pause();
 }
 function showGate(message,problem=false){
   pending=false;
   gate.hidden=false;bar.hidden=true;
   status.textContent=message;
   fallback.hidden=!problem;
   enable.textContent=problem?'Retry sound':'Start with sound';
   enable.disabled=!prepared;
   $('#withoutAudio').disabled=!prepared;
 }
 function failed(){
   if(!showing||!enabled)return;
   interrupt();
   state(false);
   showGate('Sound could not start. Try again or open the audio separately.',true);
 }
 function launch(){
   pending=false;gate.hidden=true;bar.hidden=false;
   origin=now()-position;
   onStart(position);
 }
 function play(){
   // Called in the same event as the tap, including on mobile Safari.
   const ticket=++request;
   pending=true;
   const first=!gate.hidden;
   if(first){status.textContent='Connecting sound…';enable.disabled=true}
   else radio.textContent='Loading sound…';
   clearTimeout(watchdog);
   watchdog=setTimeout(()=>{if(request===ticket)failed()},12000);
   try{
     if(audio.error)audio.load();
     if(Math.abs(audio.currentTime-position)>.025)audio.currentTime=position;
     audio.play().then(()=>{
       if(request!==ticket)return;
       clearTimeout(watchdog);
       state(true);
       launch();
     },()=>{if(request===ticket)failed()});
   }catch{failed()}
 }
 // A plain local HTTP server may report no seekable range. Cache that file
 // in memory so jumps to later chapters also work on local previews.
 audio.addEventListener('canplay',async()=>{
   const ranges=audio.seekable;
   if(location.protocol==='file:'||local||(ranges.length&&ranges.end(ranges.length-1)>.01))return;
   try{
     const response=await fetch(trackURL);
     if(!response.ok)return;
     const blob=await response.blob();
     if(audio.seekable.length&&audio.seekable.end(audio.seekable.length-1)>.01)return;
     local=true;
     if(enabled&&!pending)position=audio.currentTime;
     interrupt();
     audio.src=URL.createObjectURL(blob);
     if(showing&&enabled&&!document.hidden)play();
   }catch{ /* The original URL still works for sequential playback. */ }
 },{once:true});
 audio.addEventListener('error',failed);
 function open(){
   interrupt();showing=true;prepared=false;position=0;
   state(false);showGate('Preparing Jakarta…');
   if(!audio.hasAttribute('src'))audio.src=trackURL;
 }
 function ready(at,frozen){
   position=at;prepared=true;
   if(frozen){gate.hidden=true;bar.hidden=false;return}
   showGate('Voice, music & city sounds  ·  Stereo');
 }
 function choose(on){
   if(!prepared)return;
   interrupt();state(on);
   if(on)play();
   else launch();
 }
 enable.onclick=()=>choose(true);
 $('#withoutAudio').onclick=()=>choose(false);
 $('#gateAtlas').onclick=leave;
 function seek(t){
   position=t;
   if(enabled)play();
   else origin=now()-position;
 }
 function clock(){
   if(!gate.hidden||pending)return position;
   position=enabled?(audio.ended?Infinity:audio.currentTime):now()-origin;
   return position;
 }
 function close(){
   showing=false;prepared=false;interrupt();gate.hidden=true;bar.hidden=true;
 }
 function suspend(){
   if(gate.hidden&&!pending)position=clock();
   interrupt();
 }
 function resume(){
   if(gate.hidden&&showing)seek(position);
   else if(pending)failed()
 }
 return {open,ready,close,seek,clock,suspend,resume,
   get waiting(){return !gate.hidden},
   toggle(t){position=t;choose(!enabled)}
 };
}
