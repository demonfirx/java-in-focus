// Tiny entry point. Opening the film does not require WebGL, a model or a separate audio clock.
(() => {
 const $=s=>document.querySelector(s), query=new URLSearchParams(location.search);
 const base=document.currentScript.dataset.survey;
 const video=$('#night'),panel=$('#filmVolume'),radio=$('#radio'),slider=$('#volume'),menu=$('#filmMenu'),cuts=$('#chapters');
 const reduced=matchMedia('(prefers-reduced-motion:reduce)');
 // Only use the explicit data saver preference. Network Information API estimates
 // were pinning fast desktops to the lowest rendition for the entire film.
 const saveData=!!navigator.connection?.saveData;
 const quality=$('#quality'),mediaPath=new URL('../docs/flight/r07/',document.baseURI);
 const hlsURL=new URL('../docs/flight/hls-light-1.7.5.js',document.baseURI);
 let stream,library,session=0,position=0,fallback=false,sourceReady=false;
 // build_site embeds the small VOD playlists and decoder headers in this
 // entry point to skip three serial requests before the first media bytes.
 const bootstrap=/*VOD*/{};
 function localLoader(Hls){
   return class extends Hls.DefaultConfig.loader{
     load(ctx,config,callbacks){
       const file=ctx.url.split('/').pop();
       const text=bootstrap[file],init=ctx.frag?.sn==='initSegment';
       if(!text||(!init&&!file.endsWith('.m3u8')))return super.load(ctx,config,callbacks);
       this.context=ctx;
       const stats=this.stats;
       stats.loading.start=performance.now();
       const data=init?Uint8Array.from(atob(text),c=>c.charCodeAt(0)).buffer:text;
       if(init&&ctx.rangeEnd!==data.byteLength){
         stats.loading.start=0;return super.load(ctx,config,callbacks)
       }
       queueMicrotask(()=>{
         if(this.stats!==stats||stats.aborted)return;
         stats.loaded=stats.total=init?data.byteLength:data.length;
         stats.loading.first=stats.loading.end=performance.now();
         callbacks.onSuccess({url:ctx.url,data,code:200},stats,ctx,null)
       })
     }
   }
 }
 const options=['auto','1080','720','eco','2160','4320'];
 if(options.includes(query.get('quality')))quality.value=query.get('quality');
 function rendition(){
   return cinema?0:{auto:-1,eco:0,'720':1,'1080':2,'2160':3}[quality.value]
 }
 let cinema=false,journey=false;
 const storyLabel=video.getAttribute('aria-label');
 function supported(value){
   if(aspect!=='wide'||!window.MediaSource)return false;
   const codec=value==='4320'?'hvc1.1.6.L180.B0':'avc1.640034';
   return MediaSource.isTypeSupported('video/mp4; codecs="'+codec+'"')
 }
 const atlas=document.currentScript.src.replace('player.js','explore.js');
 const slug=()=>location.hash.slice(1).split('?')[0];
 const destinations=['monas','borobudur'];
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
   url.searchParams.delete('journey');
   if(journey)url.hash='borobudur?arrival=1';
   else if(url.hash==='#jakarta')url.hash='';
   journey=false;
   history.replaceState(null,'',url);
   resetSource();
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
   if(!active||document.hidden||!sourceReady)return;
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
   position=Math.min(journey?14.96:62.26,Math.max(0,time));
   if(video.readyState>=1)video.currentTime=position;
   else if(stream){stream.stopLoad();stream.startLoad(position)}
   if(video.paused)play()
 }
 function resetSource(){
   session++;version++;sourceReady=false;
   video.onloadeddata=video.onerror=null;
   stream?.destroy();stream=null;
   video.removeAttribute('src');video.load();
   quality.parentElement.hidden=true;
   quality.options[0].textContent='Auto';delete video.dataset.fps
 }
 function hlsLibrary(){
   if(!library)library=new Promise(resolve=>{
     const script=document.createElement('script');
     script.src=hlsURL;script.fetchPriority='high';
     script.onload=()=>resolve(window.Hls);script.onerror=()=>resolve(null);
     document.head.appendChild(script)
   });
   return library
 }
 function chapter(trip){
   resetSource();journey=trip;
   video.dataset.chapter=trip?'journey':'jakarta';
   $('#skip').textContent=trip?'Borobudur 3D ↗':'Explore 3D ↗';
   $('#journeyCut').setAttribute('aria-current',String(trip));
   video.setAttribute('aria-label',trip?'Flight from Monas in Jakarta to Borobudur across a 3D map of Java.':storyLabel)
 }
 function mapFile(layout){
   const eco=saveData||quality.value==='eco'||quality.value==='720'||
     (quality.value==='auto'&&stream?.currentLevel>=0&&stream.currentLevel<2);
   return new URL('../docs/flight/java-'+layout+(eco?'-eco':'')+'.mp4',document.baseURI).href
 }
 function route(at=0){
   if(!active)return;
   aspect=innerWidth<innerHeight?'tall':'wide';
   const src=mapFile(aspect);
   chapter(true);position=Math.min(at,14.95);
   const token=session;
   video.removeAttribute('poster');
   video.dataset.layout=aspect;video.dataset.fps='60';
   video.onerror=()=>{if(active&&token===session)leave()};
   video.onloadeddata=()=>{
     if(active&&token===session&&video.paused)play()
   };
   video.src=src;
   if(position>0)video.currentTime=position;
   sourceReady=true;play()
 }
 function source(at){
   chapter(false);
   const token=session;
   position=at;fallback=false;
   aspect=innerWidth<innerHeight?'tall':'wide';
   for(const mode of ['2160','4320']){
     const available=supported(mode);
     quality.querySelector('[value="'+mode+'"]').hidden=!available;
     if(quality.value===mode&&!available)quality.value='auto'
   }
   cinema=quality.value==='4320';
   const path=mediaPath.href+aspect;
   video.dataset.layout=aspect;
   video.poster=path+'.webp';
   const current=()=>active&&token===session;
   const direct=(nativeHls=false)=>{
     if(cinema&&current()){
       quality.value='auto';source(video.currentTime||position);return
     }
     if(!current())return;
     fallback=!nativeHls;
     const time=video.currentTime||position;
     stream?.destroy();stream=null;
     quality.parentElement.hidden=true;
     const variant=['720p60-eco','720p60','1080p60'][rendition()]||(saveData?'720p60-eco':'1080p60');
     video.src=path+(nativeHls?'.m3u8':'-'+variant+'.mp4');
     if(time>0)video.currentTime=time;
     sourceReady=true;play();
     // Some devices only load video metadata following a play request.
     setTimeout(()=>{if(current()&&video.readyState<2)play()},650)
   };
   video.onerror=()=>{if(current()){if(fallback)leave();else direct()}};
   video.onloadeddata=()=>{
     if(!current())return;
     sourceReady=true;
     if(position>0&&Math.abs(video.currentTime-position)>.20)video.currentTime=position;
     requestAnimationFrame(()=>{if(current()&&video.paused)play()})
   };
   if(location.protocol==='file:'){direct();return}
   if(video.canPlayType('application/vnd.apple.mpegurl')&&!window.MediaSource){
     direct(true);return
   }
   hlsLibrary().then(Hls=>{
     if(!current())return;
     if(!Hls?.isSupported()){direct(!!video.canPlayType('application/vnd.apple.mpegurl'));return}
     const first=rendition()>=0?rendition():saveData?0:2;
     const h=stream=new Hls({
       // A simple local dev server may ignore byte ranges. Hand that response
       // to the native player instead of requesting the whole file per second.
       xhrSetup(xhr,url){
         if(!url.endsWith('.mp4')||url.endsWith('-init.mp4'))return;
         xhr.addEventListener('readystatechange',()=>{
           if(xhr.readyState===2&&xhr.status===200&&current()&&stream===h){
             queueMicrotask(()=>{if(current()&&stream===h)direct()})
           }
         })
       },
       loader:localLoader(Hls),startLevel:first,startPosition:position,testBandwidth:false,
       lowLatencyMode:false,maxBufferLength:15,maxMaxBufferLength:22,backBufferLength:12,
       abrEwmaDefaultEstimate:18000000,abrEwmaDefaultEstimateMax:22000000,
       abrBandWidthFactor:.92,abrBandWidthUpFactor:.84,abrMaxWithRealBitrate:true,
       capLevelOnFPSDrop:true,enableWorker:true
     });
     h.on(Hls.Events.MANIFEST_PARSED,()=>{
       if(!current())return;
       quality.parentElement.hidden=false;
       // Set the cap after MEDIA_ATTACHING has cleared the previous levels.
       if(!cinema&&aspect==='wide'&&innerWidth*devicePixelRatio<2450)h.autoLevelCapping=2;
       if(rendition()>=0)h.loadLevel=rendition()
     });
     h.on(Hls.Events.LEVEL_SWITCHED,(_,e)=>{
       if(!current())return;
       const chosen=h.levels[e.level];
       video.dataset.fps=String(chosen.frameRate);
       const resolution=Math.min(chosen.width,chosen.height);
       quality.options[0].textContent=quality.value==='auto'?'Auto · '+resolution+'p · '+chosen.frameRate+' fps':'Auto'
     });
     h.on(Hls.Events.ERROR,(_,error)=>{
       if(current()&&stream===h&&error.fatal)direct()
     });
     h.attachMedia(video);h.loadSource((cinema?mediaPath.href+'cinema':path)+'.m3u8');
     sourceReady=true;play()
   })
 }
 quality.onchange=()=>{
   // Apply a manual change at the next independently decodable GOP.
   if(cinema!==(quality.value==='4320')){
     source(video.currentTime||position);return
   }
   if(stream){
     if(quality.value!=='auto')quality.options[0].textContent='Auto';
     stream.nextLevel=rendition()
   }
 };
 function start(at=0,trip=false){
   if(active)return;
   $('#lab').hidden=true;document.body.classList.remove('labOpen');$('#labOpen').setAttribute('aria-expanded','false');
   active=true;
   document.body.classList.add('screening','native');
   $('#shots').hidden=true;$('#menu').setAttribute('aria-expanded','false');
   menu.hidden=panel.hidden=video.hidden=false;video.autoplay=true;
   menu.classList.add('quiet');video.muted=manual;reflect();
   if(trip)route(at);else source(at)
 }
 const film={get active(){return active},start,leave,tick(){}};
 window.atlasMovie=film;
 $('#storyLink').onclick=()=>start();
 $('#skip').onclick=leave;
 $('#cutMenu').onclick=()=>{
   cuts.hidden=!cuts.hidden;
   $('#cutMenu').setAttribute('aria-expanded',String(!cuts.hidden));wake()
 };
 cuts.querySelectorAll('[data-cut]').forEach(b=>b.onclick=()=>{collapse();if(journey)source(+b.dataset.cut);else seek(+b.dataset.cut);b.blur();wake()});
 $('#journeyCut').onclick=()=>{
   collapse();$('#journeyCut').blur();route();wake()
 };
 radio.onclick=()=>choose(video.muted);
 slider.oninput=()=>{
   if(+slider.value)level=+slider.value/100;
   choose(+slider.value>0);panel.classList.add('adjusting');clearTimeout(tip);
   tip=setTimeout(()=>panel.classList.remove('adjusting'),750)
 };
 video.onclick=()=>{if(!manual&&video.muted)choose(true);else if(video.paused)play()};
 video.onended=()=>{
   if(!active||!video.ended)return;
   if(journey)leave();else route()
 };
 // Warm only the route that will be shown. The current film has priority.
 const warm=new Set();
 function prefetch(href){
   if(warm.has(href))return;
   warm.add(href);
   const tag=document.createElement('link');tag.rel='prefetch';tag.href=href;
   tag.fetchPriority='low';document.head.append(tag)
 }
 video.addEventListener('timeupdate',()=>{
   if(!active||saveData)return;
   if(journey){
     if(video.currentTime>4&&!loaded){
       prefetch(atlas);prefetch('flight/view-borobudur.webp');prefetch('flight/models/borobudur.js')
     }
   }else if(video.currentTime>51&&video.buffered.length&&video.buffered.end(video.buffered.length-1)>62){
     prefetch(mapFile(aspect))
   }
 });
 video.addEventListener('playing',()=>{
   if(!active)return;
   if(!performance.getEntriesByName('film-playing').length)performance.mark('film-playing');
   // Do not compete with the media segments for bandwidth.
   if(!saveData&&!loaded)setTimeout(()=>{
     const end=video.buffered.length&&video.buffered.end(video.buffered.length-1);
     if(!active||loaded||end-video.currentTime<9)return;
     for(const href of [atlas,'flight/view-monas.webp']){
       const link=document.createElement('link');
       link.rel='prefetch';link.href=href;link.fetchPriority='low';document.head.append(link)
     }
   },6500)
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
       if(journey)route(video.currentTime);else source(video.currentTime||position)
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
 if(!location.hash||slug()==='jakarta'||query.has('at')||query.has('journey')){
   start(Math.min(62.26,Math.max(0,Number(query.get('at'))||0)),query.has('journey'))
 }else openAtlas()
})();
