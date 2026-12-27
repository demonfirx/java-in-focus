// Tiny entry point. Opening the film does not require WebGL, a model or a separate audio clock.
(() => {
 const $=s=>document.querySelector(s), query=new URLSearchParams(location.search);
 const base=document.currentScript.dataset.survey;
 const video=$('#night'),panel=$('#filmVolume'),radio=$('#radio'),slider=$('#volume'),menu=$('#filmMenu'),cuts=$('#chapters');
 const reduced=matchMedia('(prefers-reduced-motion:reduce)');
 const connection=navigator.connection;
 const light=connection?.saveData||/2g|3g/.test(connection?.effectiveType)||connection?.downlink<5.5;
 const atlas=document.currentScript.src.replace('player.js','explore.js');
 const slug=()=>location.hash.slice(1).split('?')[0];
 const destinations=['monas','borobudur','prambanan','toraja','toba','padar','kelimutu'];
 let active=false,loaded=false,manual=false,level=1,timer,tip,context,gain,version=0,aspect='';
 function inject(url){
   const script=document.createElement('script');script.src=url;
   script.onerror=()=>location.replace($('#details').href);document.head.appendChild(script);
 }
 document.body.classList.remove('boot');
 // Keep deterministic, programmable 3D available for single-frame inspection and mastering.
 if(query.has('frame')&&Number.isInteger(Number(query.get('frame')))){
   inject(base);return
 }
 function openAtlas(){
   if(loaded)return;
   loaded=true;
   const place=destinations.includes(slug())?slug():'monas';
   const preview=$('#preview');
   preview.src='flight/view-'+place+'.webp';preview.classList.add('show');
   document.body.classList.add('arriving');
   inject(atlas)
 }
 function collapse(){
   cuts.hidden=true;$('#cutMenu').setAttribute('aria-expanded','false')
 }
 function wake(){
   if(!active)return;
   menu.classList.remove('quiet');clearTimeout(timer);
   timer=setTimeout(()=>{if(cuts.hidden&&!menu.contains(document.activeElement))menu.classList.add('quiet')},2300)
 }
 function leave(){
   if(!active)return;
   active=false;version++;video.pause();video.hidden=true;
   panel.hidden=menu.hidden=true;collapse();
   document.body.classList.remove('screening','native');
   const url=new URL(location.href);url.searchParams.delete('at');
   if(!url.hash||url.hash==='#jakarta')url.hash='monas';
   history.replaceState(null,'',url);
   if(light&&video.currentTime<50){
     video.removeAttribute('src');video.load()
   }
   if(!loaded)openAtlas();else window.atlasResume?.();
 }
 function reflect(){
   const on=!video.muted,amount=on?Math.round(level*100):0;
   slider.value=amount;slider.setAttribute('aria-valuetext',amount+'%');
   panel.style.setProperty('--level',amount+'%');
   panel.classList.toggle('soft',amount<50);
   panel.querySelector('output').textContent=amount+'%';
   radio.setAttribute('aria-pressed',String(on));radio.title=on?'Mute':'Enable sound';
   radio.setAttribute('aria-label',radio.title)
 }
 function play(){
   if(!active||document.hidden)return;
   const token=++version;
   video.play().catch(err=>{
     if(token!==version||!active||err.name==='AbortError')return;
     if(!video.muted&&err.name==='NotAllowedError'){
       video.muted=true;reflect();play()
     }else if(err.name!=='NotAllowedError')leave()
   })
 }
 function choose(on){
   manual=!on;video.muted=!on;
   if(!gain){
     video.volume=level;
     if(Math.abs(video.volume-level)>.005&&window.AudioContext){
       try{
         context=new AudioContext();
         gain=context.createGain();
         context.createMediaElementSource(video).connect(gain).connect(context.destination)
       }catch{gain=null}
     }
   }
   if(gain){context.resume().catch(()=>{});gain.gain.setTargetAtTime(level,context.currentTime,.012)}
   reflect();if(video.paused)play()
 }
 function seek(time){
   video.currentTime=Math.min(62.26,Math.max(0,time));if(video.paused)play()
 }
 function source(at){
   aspect=innerWidth<innerHeight?'tall':'wide';
   const path='flight/jakarta-r05-'+aspect;
   video.poster=path+'.webp';
   const next=new URL(path+(light?'-lite':'')+'.mp4',document.baseURI).href;
   if(video.src!==next)video.src=next;
   video.currentTime=at;
 }
 function start(at=0){
   if(active)return;
   active=true;
   document.body.classList.add('screening','native');
   $('#shots').hidden=true;$('#menu').setAttribute('aria-expanded','false');
   menu.hidden=panel.hidden=video.hidden=false;
   menu.classList.add('quiet');video.muted=manual;reflect();
   source(at);
   // Present frame zero before the media clock runs. On browsers that
   // withhold preload until play(), fall through without a start screen.
   if(video.readyState>=2)play();
   else{
     const ticket=version;
     const ready=()=>{if(ticket===version&&active)play()};
     video.addEventListener('loadeddata',()=>requestAnimationFrame(ready),{once:true});
     setTimeout(ready,900)
   }
 }
 const film={get active(){return active},start,leave,tick(){}};
 window.atlasMovie=film;
 $('#storyLink').onclick=()=>start();
 $('#skip').onclick=leave;
 $('#cutMenu').onclick=()=>{
   cuts.hidden=!cuts.hidden;
   $('#cutMenu').setAttribute('aria-expanded',String(!cuts.hidden));wake()
 };
 cuts.querySelectorAll('[data-cut]').forEach(b=>b.onclick=()=>{collapse();seek(+b.dataset.cut);b.blur();wake()});
 radio.onclick=()=>choose(video.muted);
 slider.oninput=()=>{
   if(+slider.value)level=+slider.value/100;
   choose(+slider.value>0);panel.classList.add('adjusting');clearTimeout(tip);
   tip=setTimeout(()=>panel.classList.remove('adjusting'),750)
 };
 video.onclick=()=>{if(!manual&&video.muted)choose(true);else if(video.paused)play()};
 video.onended=leave;
 video.onerror=()=>{if(active)leave()};
 video.addEventListener('playing',()=>{
   if(!active)return;
   if(!performance.getEntriesByName('film-playing').length)performance.mark('film-playing');
   // Low priority hints only once the film has a playback buffer.
   if(!light&&!loaded)setTimeout(()=>{
     if(!active||loaded||video.readyState<3)return;
     for(const href of [atlas,'flight/models/monas.js','flight/view-monas.webp']){
       const link=document.createElement('link');
       link.rel='prefetch';link.href=href;link.fetchPriority='low';document.head.append(link)
     }
   },2300)
 },{once:true});
 document.addEventListener('visibilitychange',()=>{
   if(active){if(document.hidden){version++;video.pause()}else play()}
 });
 window.addEventListener('pageshow',e=>{if(e.persisted&&active)play()});
 let resize;
 window.addEventListener('resize',()=>{
   clearTimeout(resize);
   resize=setTimeout(()=>{
     if(active&&(innerWidth<innerHeight?'tall':'wide')!==aspect){
       version++;source(video.currentTime);play()
     }
   },280)
 });
 window.addEventListener('pointermove',e=>{if(e.pointerType!=='touch'&&!panel.contains(e.target))wake()},{passive:true});
 window.addEventListener('pointerdown',e=>{
   if(!active||panel.contains(e.target))return;
   if(!menu.contains(e.target))collapse();wake()
 },{passive:true});
 window.addEventListener('keydown',e=>{
   if(!active)return;
   if(e.key==='Escape'){
     if(cuts.hidden)leave();else collapse();
     e.preventDefault();e.stopImmediatePropagation();return
   }
   if(panel.contains(e.target)||!cuts.hidden)return;
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
     seek(video.currentTime+(e.key==='ArrowLeft'?-3:3));e.preventDefault();e.stopImmediatePropagation()
   }
   wake()
 },true);
 window.addEventListener('hashchange',()=>{if(!loaded&&active&&slug()!=='jakarta')leave()});
 if((!location.hash&&!reduced.matches)||slug()==='jakarta'||query.has('at')){
   start(Math.min(62.26,Math.max(0,Number(query.get('at'))||0)))
 }else openAtlas()
})();
