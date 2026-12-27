import * as T from 'three';
import {engine} from './engine.js';
export function openAtlas(createFilm){
const $=s=>document.querySelector(s), menu=$('#menu'), canvas=$('#world'), reduced=matchMedia('(prefers-reduced-motion:reduce)');
const sites = {
 // order: compass origin, scan extent, datum, elevation range, overview, orbit, approach
 monas:['Jakarta','Monas · Merdeka Square',106.82715,-6.17539,2350,0,132,
 [-330,-1550,1810,0,0,22,48],[208,-420,178,0,0,57,40],[41,-206,3,0,0,46,52],
 'Monas rises 132 m above the square.','Height','132 m','Simulated lighting & skyline'],
 borobudur:['Borobudur','Magelang · Central Java',110.20382,-7.60794,475,0,35,
 [-36,-223,312,0,0,2,45],[-103,-132,58,0,0,15,42],[-32,-14,28,0,0,25,47],
 'Three rings of stone surround the summit.','Stupas','72','Reconstructed stonework'],
 prambanan:['Prambanan','Sleman · Klaten',110.49147,-7.75204,520,0,47,
 [-115,-240,345,-10,0,7,50],[74,-152,64,-20,4,16,42],[-74,-41,14,-31,4,19,52],
 'Shiva’s tower rises above the inner court.','Shiva tower','47 m','Reconstructed temple complex'],
 toraja:['Toraja','Tongkonan · South Sulawesi',119.91195,-3.00147,180,0,11.5,
 [-25,76,95,0,0,0,44],[-33,46,24,0,-6,3,44],[-27,5.5,2.6,2,-10,5,48],
 'Eight houses face a row of rice barns.','Houses','08','Illustrative village layout'],
 toba:['Lake Toba','Samosir · North Sumatra',98.82,2.62,108000,903,1170,
 [2000,-36500,94400,0,0,900,50],[-32000,-53600,30400,0,0,900,46],[21000,-9000,3960,2500,5500,900,50],
 'A volcanic lake stretches for 100 km.','Length','100 km','Terrain reconstruction'],
 padar:['Padar Island','Komodo National Park',119.5694,-8.6575,9000,0,255,
 [500,-5000,7900,0,-700,15,52],[1600,-5200,1960,-670,-840,20,45],[-1150,-3250,420,-1600,-1700,0,46],
 'Three bays meet along a single ridge.','Bays','03','Terrain reconstruction'],
 kelimutu:['Kelimutu','Crater lakes · Flores',121.817,-8.767,3400,1420,260,
 [-390,-1280,3900,-310,0,1490,48],[-850,-1070,2280,-260,0,1490,48],[-425,-420,1780,15,20,1490,53],
 'A narrow ridge divides two crater lakes.','Lakes','03','Estimated crater walls']
};
const details={
 monas:[['Flame',[17,-27,124,0,0,121.5,34],'A 14 m flame above the viewing deck.'],
        ['Gambir line','rail','Follow the elevated railway past Monas.'],
        ['Platform','platform','Gambir · Looking along the platform.'],
        ['Carriage','inside','Inside a simulated passenger coach.']],
 borobudur:[['Stupas',[-27.4,-9.5,24.6,12,2,23.6,50],'The uppermost ring has 16 stupas.'],['Terraces',[-60,40,118,0,0,14,40],'Square terraces lead to circular rings.']],
 prambanan:[['Shiva tower',[-66,-22,13,-32,4.5,21,50],'The central tower rises 47 metres.'],['Court',[-4,-20,2.5,-31,5,19,62],'Inside the temple court.']],
 toraja:[['Rice barns',[21,-2.5,2.8,-2,14,3.8,46],'A row of raised rice barns.'],['Roofline',[-34,-2,11,-7,-10,7,46],'The roofs curve up at both ends.']],
 toba:[['Caldera',[-30000,-62000,26000,3500,0,-2500,42],'High above the caldera.'],['Samosir',[0,-2500,105000,0,0,900,46],'Samosir sits within Lake Toba.']],
 padar:[['Coast',[4200,-5200,2300,300,-300,0,42],'Follow the inlets around Padar Island.'],['Ridge',[-1288,-2749,198,-1590,-1842,-30,60],'Over the ridge toward the bays.']],
 kelimutu:[['Ata Mbupu',[-640,200,1660,-980,365,1490,50],'Across the western crater.'],['Three lakes',[-330,30,3700,-330,30,1500,40],'The two eastern lakes share a narrow wall.']]
};
const names=Object.keys(sites),V=(...p)=>new T.Vector3(...p);
let root,id,site,anim,lit=false,pending=0,orb,aim,phase=1,t=0,heat=0;
let film,railView='',shot=-1,started=0,linkPose=null;
const clamp=T.MathUtils.clamp;
const ease=x=>x*x*(3-2*x);
function resize(){
 const w=innerWidth,h=innerHeight;
 const budget=createFilm?2250000:(matchMedia('(pointer:coarse)').matches?780000:1620000);
 const d=window.masterDPR||Math.min(devicePixelRatio,1.75,Math.sqrt(budget/(w*h)));
 send({type:'resize',w,h,d});lastStatic=null;
}
function unpack(v){
 const p=V(...v.slice(0,3)),q=V(...v.slice(3,6)),d=p.sub(q);
 return [q.x,q.y,q.z,Math.atan2(d.x,-d.y),Math.asin(d.z/d.length()),d.length(),v[6]];
}
function tween(a,b,x){
 const out=a.map((v,i)=>T.MathUtils.lerp(v,b[i],x));
 out[3]=a[3]+Math.atan2(Math.sin(b[3]-a[3]),Math.cos(b[3]-a[3]))*x;
 out[5]=Math.exp(T.MathUtils.lerp(Math.log(a[5]),Math.log(b[5]),x));
 return out;
}
function selectMode(k){
 for(const m of ['scan','aerial','near'])$('#'+m).setAttribute('aria-pressed',k===m);
}
function showShots(show){
 $('#shots').hidden=!show;$('#inspect').setAttribute('aria-expanded',show);
}
function locationTitle(){
 const a=details[id][shot];
 $('h1').textContent=railView?'Gambir':site[0];
 $('#tag').textContent=a?a[0]+' · '+(railView?'Rail simulation':site[1]):site[1];
 $('#basis').textContent=railView?'OSM tracks · Simulated train & platform':site[13];
}
function resetShot(){
 railView='';shot=-1;locationTitle();showShots(false);
}
function viewShot(i){
 if(id!==wanted||!details[id]?.[i])return;
 stopFlight();showShots(false);shot=i;
 lit=false;$('#thermal').setAttribute('aria-pressed','false');
 const data=details[id][i][1];
 railView=typeof data==='string'?data:'';
 if(!railView)orb=aim=unpack(data);
 started=t;locationTitle();updateHUD();
 canvas.focus({preventScroll:true});
}
function shotsForPlace(){
 $('#shots').replaceChildren();
 details[id].forEach(([name],i)=>{
   const b=document.createElement('button');b.textContent=name;b.onclick=()=>viewShot(i);$('#shots').append(b)
 });
 $('#inspect').textContent=id==='monas'?'Gambir +':'Views +';
}
$('#inspect').onclick=()=>{showShots($('#shots').hidden);menu.setAttribute('aria-expanded','false')};
function move(mode){
 if(!site)return;
 const fromDetail=shot>=0;
 resetShot();selectMode(mode);
 if(mode==='scan'){lit=false;$('#thermal').setAttribute('aria-pressed','false')}
 if(mode!=='scan')phase=1;
 const start=mode==='scan'?unpack(site[7]):orb.slice(), end=unpack(site[mode==='near'?9:8]);
 anim={mode,start,end,at:0,len:mode==='scan'?16:2.7};
 if(mode==='scan'){
   anim.start[3]-=.52;
   phase=0;
 }
 if(reduced.matches || (fromDetail && mode!=='scan')){orb=end;stopFlight();selectMode(mode==='scan'?'aerial':mode)}
}
function stopFlight(){
 phase=1;aim=orb.slice();anim=null;selectMode('');
}
function frame(dt){
 if(anim){
  anim.at+=dt;
  const vMode=anim.mode, v=Math.min(1,anim.at/anim.len),scan=vMode==='scan';
  phase=scan?Math.min(1,v*4.2):1;
  if(!scan)orb=tween(anim.start,anim.end,ease(v));
  else if(v<.48){
    const f=v/.48;
    orb=tween(anim.start,anim.end,ease(Math.max(0,(f-.15)/.85)));
    orb[3]+=.33*Math.sin(f*Math.PI);
  }else{
    const f=(v-.48)/.52;
    const close=unpack(site[9]);
    orb=tween(anim.end,close,ease(Math.min(1,f/.46,(1.-f)/.42)));
    orb[3]+=.12*Math.sin(2.*Math.PI*f);
  }
  if(anim.at>=anim.len){orb=anim.end;aim=orb.slice();anim=null;selectMode(scan?'aerial':vMode)}
 }else orb=tween(orb,aim,reduced.matches?1:1-Math.exp(-dt*13));
 heat=T.MathUtils.lerp(heat,lit?1:0,reduced.matches?1:1-Math.exp(-dt*6));
 const next={type:'draw',serial:pending,slug:id,phase,t,lit,heat,railView,view:orb,
   rain:id==='monas'&&!reduced.matches&&railView!=='inside'?1:0};
 // At most one pending draw. Coalesce stale poses on slow GPUs.
 if(inFlight){queued=next;return}
 inFlight=true;send(next);
}
function updateHUD(){
 const [x,y,z,b,e,r]=orb;
 const E={x:x+Math.sin(b)*Math.cos(e)*r,y:y-Math.cos(b)*Math.cos(e)*r,z:z+Math.sin(e)*r};
 const fixed=(u,n)=>Math.abs(u).toFixed(n);
 const lat=site[3]+E.y/110574,lon=site[2]+E.x/(111320*Math.cos(site[3]*Math.PI/180));
 const east=['toraja','kelimutu','padar'].includes(id);
 $('time').textContent=new Date(Date.now()+(east?8:7)*3600000).toISOString().slice(11,19)+(east?' WITA':' WIB');
 $('#coord').textContent=fixed(lat,5)+'°'+(lat<0?'S':'N')+'\n'+fixed(lon,5)+'°E';
 $('#alt').textContent='Z '+Math.round(E.z).toLocaleString('en-US')+' M · MODEL';
 const deg=((-orb[3]*180/Math.PI)%360+360)%360;
 $('#compass').textContent=String(Math.round(deg)%360).padStart(3,'0')+'°';
 $('#bearing span').style.backgroundPositionX=(-deg*2)+'px';
 const scanning=phase<1;
 $('#caption').textContent=scanning?'Revealing the '+(['padar','toba','kelimutu'].includes(id)?'terrain':'structures')+'…':lit?'Elevation · relative to the scene':site[10];
 if(shot>=0&&!lit)$('#caption').textContent=details[id][shot][2];
 if(railView){$('#what').textContent='Rail gauge';$('#value').textContent='1,067 mm';return}
 $('#what').textContent=scanning?'Area scan':site[11];
 $('#value').textContent=scanning?Math.floor(100*phase)+'%':site[12];
}
const notice=$('#notice');
const preview=$('#preview');
let cached=new Set();
const limit=(navigator.deviceMemory||8)<=4?2:3;
let send,renderer,inFlight=false,queued=null;
function fail(){
 document.body.classList.remove('arriving');
 wanted='';notice.hidden=false;notice.textContent='3D unavailable · Open the map or field notes';
 document.body.classList.add('fallback');
}

function receive(msg){
 const {type,serial,slug}=msg;
 if(type==='drawn'||type==='stale'){
   inFlight=false;
   if(queued){
     const next=queued;queued=null;
     if(next.serial===pending){inFlight=true;send(next)}
   }
 }
 if(serial!==pending)return;
 if(type==='error'){fail();console.error(msg.message);return}
 if(slug!==wanted)return;
 if(type==='drawn'){
   if(msg.orb&&railView===msg.railView)orb=aim=msg.orb;
   if(canvas.dataset.ready===slug)return;
   canvas.dataset.ready=slug;canvas.removeAttribute('aria-busy');
   performance.mark('atlas-'+slug);
   requestAnimationFrame(()=>{if(serial===pending)preview.classList.remove('show')});
   const next=names[(names.indexOf(slug)+1)%names.length];
   warm(next,false);
   if(slug==='monas'&&!/2g|3g/.test(navigator.connection?.effectiveType)){
     setTimeout(()=>{if(id===slug&&wanted===slug&&!film.active)warm(next)},650)
   }
   return
 }
 if(type!=='loaded')return;
 cached=new Set(msg.cache);
 root=true;site=sites[slug];id=slug;
 shotsForPlace();document.body.classList.remove('fallback');
 $('#tag').textContent=site[1];$('h1').textContent=site[0];
 $('#basis').textContent=site[13];
 $('#details').href='../docs/'+id+'/index.html';$('#atlas').href='peta.html#'+id;
 for(const b of document.querySelectorAll('[data-site]')){
   b.setAttribute('aria-current',b.dataset.site===id);
   b.lastElementChild.textContent=b.dataset.site===id?'● HERE':'GO';
 }
 notice.hidden=true;
 orb=unpack(site[8]);resetShot();stopFlight();selectMode('aerial');
 applyLink();frame(0);updateHUD();
 lastStatic=null;
 document.body.classList.remove('arriving');
}
let wanted='';
// Decode the next still ahead of time. Every destination also has an instant
// thumbnail in the atlas bundle, even if the connection stalls between places.
const images=new Map(),hints=new Set();
function warm(slug,modelToo=true){
 if(cached.has(slug)||navigator.connection?.saveData)return;
 if(!images.has(slug)){
   const img=new Image();img.decoding='async';img.fetchPriority='low';
   img.src='flight/view-'+slug+'.webp';images.set(slug,img)
 }
 if(!modelToo||hints.has(slug)||location.protocol==='file:')return;
 hints.add(slug);
 const tag=document.createElement('link');
 tag.rel='prefetch';tag.href='flight/models/'+slug+'.js';
 tag.fetchPriority='low';document.head.append(tag)
}
function previewSite(slug){
 const path='flight/view-'+slug+'.webp';
 const token=pending,mini=window.atlasStills?.[slug];
 const image=images.get(slug);
 if(preview.getAttribute('src')!==path||!preview.naturalWidth){
   preview.src=image?.naturalWidth?path:(mini||path);
 }
 preview.classList.add('show');
 if(preview.getAttribute('src')!==path&&!navigator.connection?.saveData){
   const next=image||new Image();images.set(slug,next);
   if(!image)next.src=path;
   next.decode().then(()=>{
     if(pending===token&&preview.classList.contains('show'))preview.src=path
   }).catch(()=>{})
 }
}
function request(slug,encoded){
 send({type:'load',slug,serial:pending,encoded,params:sites[slug],
   url:new URL('flight/models/'+slug+'.js',location.href).href})
}
window.scenePacket=(slug,encoded)=>{if(slug===wanted)request(slug,encoded)};
function scriptFallback(slug){
 const script=document.createElement('script');
 script.src='flight/models/'+slug+'.js';
 script.onerror=()=>{script.remove();if(slug===wanted){wanted='';fail()}};script.onload=()=>script.remove();
 document.head.appendChild(script);
}

function load(slug){
 if(!names.includes(slug))slug='monas';
 $('#details').href='../docs/'+slug+'/index.html';$('#atlas').href='peta.html#'+slug;
 menu.setAttribute('aria-expanded','false');
 if(wanted===slug)return;
 wanted=slug;pending++;queued=null;
 $('#coord').textContent='';$('#alt').textContent='';
 notice.hidden=true;
 showShots(false);
 if(cached.has(slug))preview.classList.remove('show');
 else previewSite(slug);
 document.body.classList.remove('arriving');
 $('h1').textContent=sites[slug][0];$('#tag').textContent=sites[slug][1];
 $('#what').textContent=sites[slug][11];$('#value').textContent=sites[slug][12];
 $('#basis').textContent=sites[slug][13];$('#caption').textContent=sites[slug][10];
 canvas.dataset.ready='';canvas.setAttribute('aria-busy','true');
 const serial=pending;
 setTimeout(()=>{
   if(serial!==pending||id===wanted)return;
   notice.hidden=false;notice.textContent='Loading 3D · '+sites[slug][0]
 },650);
 if(location.protocol==='file:'&&!cached.has(slug))scriptFallback(slug);
 else request(slug)
}
function input(dx,dy,zoom=1){
 if(!root||id!==wanted)return;
 if(railView){move('aerial');return}
 if(anim)stopFlight();
 if(shot>=0)resetShot();
 aim[3]+=dx;aim[4]=clamp(aim[4]+dy,-.38,1.52);
 aim[5]=clamp(aim[5]*zoom,site[4]*.007,site[4]*1.64);
 if(id!=='monas'&&id!=='toraja'&&id!=='prambanan'&&id!=='borobudur')aim[4]=Math.max(.14,aim[4]);
 aim[4]=Math.max(aim[4],Math.asin(clamp((site[5]+1.8-aim[2])/aim[5],-1,.999)));
 selectMode('');
}
const pointers=new Map();
const gap=()=>{const [a,b]=[...pointers.values()];return Math.hypot(a.x-b.x,a.y-b.y)};
canvas.onpointerdown=e=>{showShots(false);canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e);menu.setAttribute('aria-expanded','false')};
canvas.onpointermove=e=>{
 const last=pointers.get(e.pointerId);if(!last)return;
 const prev=pointers.size===2?gap():1;pointers.set(e.pointerId,e);
 if(pointers.size===1)input((last.x-e.x)*.006,(e.y-last.y)*.005);
 else if(pointers.size===2)input(0,0,prev/Math.max(1,gap()));
};
canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>pointers.delete(e.pointerId);
canvas.addEventListener('wheel',e=>{e.preventDefault();input(0,0,Math.exp(clamp(e.deltaY*.0012,-.3,.3)))},{passive:false});
window.addEventListener('keydown',e=>{
 if(film?.active)return;
 if(e.ctrlKey||e.altKey||e.metaKey||locator.open||$('#sharing').open)return;
 const fn={ArrowLeft:[-.15,0],ArrowRight:[.15,0],ArrowUp:[0,.1],ArrowDown:[0,-.1],'+':[0,0,.83],'=':[0,0,.83],'-':[0,0,1.2]}[e.key];
 if(fn){e.preventDefault();input(...fn)}
 if(e.key==='Escape'){menu.setAttribute('aria-expanded','false');move('aerial')}
});
menu.onclick=()=>{showShots(false);menu.setAttribute('aria-expanded',menu.getAttribute('aria-expanded')!=='true')};
for(const slug of names){
 const b=document.createElement('button');b.dataset.site=slug;
 b.innerHTML='<span>'+sites[slug][0]+'</span><small>GO</small>';
 b.onclick=()=>{menu.setAttribute('aria-expanded','false');if(id===slug&&wanted===slug){history.replaceState(null,'','#'+id);move('scan')}else if(location.hash==='#'+slug)load(slug);else location.hash=slug};
 b.onpointerenter=b.onfocus=b.ontouchstart=()=>warm(slug);
 $('#places').append(b);
}
for(const k of ['scan','aerial','near'])$('#'+k).onclick=()=>move(k);
$('#thermal').onclick=()=>{if(railView)move('aerial');else if(anim)stopFlight();showShots(false);$('#thermal').setAttribute('aria-pressed',lit=!lit)};
let prev=0,lastHud=0,lastStatic=null;
const locator=$('#locator'),pick=$('#pick');
$('#atlas').addEventListener('click',e=>{
 if(!root)return;
 e.preventDefault();showShots(false);menu.setAttribute('aria-expanded','false');
 locator.showModal();
 const align=()=>pick.contentWindow.postMessage({action:'align',slug:id,bearing:-orb[3]*180/Math.PI},'*');
 if(!pick.hasAttribute('src')){
   pick.addEventListener('load',align,{once:true});pick.src='peta.html#'+id
 }else align();
});
$('#closeMap').onclick=()=>locator.close();
window.addEventListener('message',e=>{
 if(e.source!==pick.contentWindow || e.data?.action!=='visit' || !names.includes(e.data.slug))return;
 locator.close();
 const {slug,bearing,pitch}=e.data;
 if(slug==='monas'&&e.data.view===1){
   if(location.hash==='#monas?view=1')navigate();else location.hash='monas?view=1';
   return;
 }
 if(Number.isFinite(pitch)&&pitch>5&&Number.isFinite(bearing)){
   const pose=unpack(sites[slug][8]);
   pose[3]=-bearing*Math.PI/180;
   pose[4]=(90-clamp(pitch,8,60))*Math.PI/180;
   const hash='#'+slug+'?cam='+pose.map(x=>+x.toFixed(5)).join(',');
   if(location.hash===hash)navigate();else location.hash=hash;
 }else if(slug!==id)location.hash=slug;
});
function applyLink(){
 if(!linkPose||!id)return;
 const params=linkPose;linkPose=null;
 if(params.has('view')){
   const i=Number(params.get('view'));
   if(Number.isInteger(i)&&details[id][i])viewShot(i);
 }else if(params.has('cam')){
   const p=params.get('cam').split(',').map(Number);
   if(p.length===7 && p.every(Number.isFinite) && Math.hypot(p[0],p[1])<=site[4] && Math.abs(p[2]-site[5])<=site[4] &&
      Math.abs(p[3])<1000 && Math.abs(p[4])<1.58 && p[5]>=.05 && p[5]<site[4]*3 && p[6]>=20 && p[6]<99){
     resetShot();orb=p;stopFlight();
   }
 }
 lit=!railView&&params.get('height')==='1';$('#thermal').setAttribute('aria-pressed',lit);
}
function navigate(){
 if(film?.active){film.leave();return}
 const [slug,params]=location.hash.slice(1).split('?');
 if(['seven','how','scale'].includes(slug)){location.replace('../docs/collection.html#'+slug);return}
 linkPose=new URLSearchParams(params);
 if(slug===id&&wanted===slug){if(!params)move('scan');applyLink();return}
 load(slug);
}
$('#share').onclick=async()=>{
 if(!root)return;
 if(anim)stopFlight();
 const params=new URLSearchParams();
 if(shot>=0)params.set('view',shot);
 else params.set('cam',orb.map(n=>Number(n.toFixed(5))).join(','));
 if(lit)params.set('height',1);
 const href=location.href.split('#')[0]+'#'+id+'?'+params;
 try{
   if(location.protocol==='file:')throw new Error('Local view');
   await navigator.clipboard.writeText(href);
   $('#share').textContent='Copied ✓';$('#share').classList.add('copied');setTimeout(()=>{$('#share').textContent='Share view ↗';$('#share').classList.remove('copied')},1600);
 }catch{
   $('#sharing').showModal();$('#link').value=href;$('#link').select();
 }
};
function tick(now){
 const dt=Math.min(.13,(now-prev)*.001);prev=now;
 if(film?.active){if(!document.hidden)film.tick();return}
 if(!root||document.hidden||locator.open||wanted!==id)return;
 // With a static landmark the shader clock is immaterial once the camera settles.
 if(!anim&&id!=='monas'&&!reduced.matches&&Math.abs(heat-(lit?1:0))<.001&&
     orb.every((v,i)=>Math.abs(v-aim[i])<.00001)){
   const key=[id,shot,lit,innerWidth,innerHeight,...aim].join(',');
   if(key===lastStatic){if(now-lastHud>500){updateHUD();lastHud=now}return}
   lastStatic=key
 }else if(!reduced.matches)lastStatic=null;
 if(reduced.matches && anim){orb=anim.end;resetShot();stopFlight()}
 if(!reduced.matches)t+=dt;
 if(reduced.matches){
   const key=[id,shot,lit,innerWidth,innerHeight,...aim].join(',');
   if(lastStatic===key){
     if(now-lastHud>250){updateHUD();lastHud=now}
     return;
   }
   lastStatic=key;
 }
 frame(dt);
 if(now-lastHud>110){updateHUD();lastHud=now}
}
try{
 const slug=location.hash.slice(1).split('?')[0];
 if(names.includes(slug)){
   $('#details').href='../docs/'+slug+'/index.html';$('#atlas').href='peta.html#'+slug;
   $('h1').textContent=sites[slug][0];$('#tag').textContent=sites[slug][1];
 }
 // Off-main-thread WebGL also keeps model uploads and shader compilation off the UI thread.
 if(!createFilm && location.protocol!=='file:' && canvas.transferControlToOffscreen &&
      window.Worker && !new URLSearchParams(location.search).has('main')){
   const worker=new Worker(document.currentScript.src);
   const display=canvas.transferControlToOffscreen();
   worker.onerror=()=>{worker.terminate();fallback()};
   worker.onmessage=({data})=>{if(data.type==='unavailable')fallback();else receive(data)};
   worker.postMessage({type:'init',canvas:display,limit},[display]);
   send=msg=>worker.postMessage(msg)
 }else{
   const local=engine(canvas,receive,limit);
   renderer=local.renderer;send=local.dispatch
 }
 function fallback(){
   const url=new URL(location.href);url.searchParams.set('main','1');
   if(!url.hash)url.hash='monas';
   location.replace(url)
 }
 resize();window.addEventListener('resize',resize);
 const query=new URLSearchParams(location.search);
 const stopAt=query.has('frame')&&Number.isInteger(Number(query.get('frame')));
 film=window.atlasMovie||createFilm(renderer,()=>{showShots(false);menu.setAttribute('aria-expanded','false');notice.hidden=true},()=>{
   const url=new URL(location.href);
   url.searchParams.delete('frame');url.searchParams.delete('at');
   if(url.hash==='#jakarta')url.hash='#monas';
   history.replaceState(null,'',url);
   if(!root){navigate()}else {move('aerial');canvas.focus({preventScroll:true})}
 });
 window.atlasResume=()=>{
   if(!root||slugFromLocation()!==id)navigate();else canvas.focus({preventScroll:true})
 };
 function slugFromLocation(){return location.hash.slice(1).split('?')[0]||'monas'}
 $('#storyLink').onclick=()=>film.start();
 window.onhashchange=()=>{
   if(location.hash==='#jakarta'){
     if(!film.active)film.start();
     return;
   }
   navigate()
 };
 if(window.atlasMovie){if(!film.active)navigate()}else if((!location.hash&&!reduced.matches)||location.hash==='#jakarta'||stopAt||query.has('at')){
   film.start(clamp(stopAt?Number(query.get('frame'))/30:Number(query.get('at'))||0,0,62.27),stopAt);
 }else navigate();
 if(renderer)renderer.setAnimationLoop(tick);
 else requestAnimationFrame(function loop(now){tick(now);requestAnimationFrame(loop)});
}catch(e){fail();console.error(e)}

}
