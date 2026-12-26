import {createFilm} from './story.js';
import {decode,geometry} from "./packet.js";
import * as T from "three";
import {gambir} from "./rail.js";
import {vertex,surface,sky} from "./look.js";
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
const vars={};
for(const key of ['clock','phase','extent','city','land','heat','base','lift'])vars[key]={value:0};
vars.center={value:new T.Vector2()};
const shader=new T.ShaderMaterial({uniforms:vars,vertexShader:vertex,fragmentShader:surface,side:T.DoubleSide});
let renderer,scene,root,cam,id,site,anim,lit=false,pending=0,orb,aim,phase=1,t=0;
let film,afterFilm=false;
let train, railView='', shot=-1, started=0, linkPose=null;
const clamp=T.MathUtils.clamp;
const ease=x=>x*x*(3-2*x);
const target=new T.WebGLRenderTarget(16,16,{depthBuffer:true,samples:0,minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true});
target.texture.generateMipmaps=true;
const fx=new T.Scene(),flat=new T.OrthographicCamera(-1,1,1,-1,0,1);
const post=new T.ShaderMaterial({uniforms:{img:{value:target.texture},rain:{value:0},sec:{value:0}},vertexShader:`
 varying vec2 at;void main(){at=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`
 varying vec2 at;uniform sampler2D img;uniform float sec,rain;
 float hash(vec2 x){return fract(52.982*fract(dot(x,vec2(.06711056,.00583715))));}
 void main(){
 vec2 s=at-.5;
 vec3 c=texture2D(img,at).rgb;
 vec3 bloom=textureLod(img,at,3.).rgb*.65+textureLod(img,at,5.).rgb*.35;
 c+=max(bloom-.24,vec3(0.))*.43;
 if(rain>.01){
   vec2 p=gl_FragCoord.xy;
   p.x+=p.y*.113;
   float speed=.62+hash(vec2(floor(p.x/3.),8.));
   p.y+=sec*680.*speed;
   vec2 cell=floor(p/vec2(3.,115.));
   float line=(1.-smoothstep(0.,1.25,abs(mod(p.x,3.)-1.5)))*max(0.,1.-abs(mod(p.y,115.)-55.)*.052);
   c+=rain*line*step(.93,hash(cell))*.135;
 }
 c=pow(c,vec3(.95))*(1.09-dot(s,s)*.63);
 c+=.024*(hash(gl_FragCoord.xy)-.5);
 gl_FragColor=vec4(c,1.);
 }`});
fx.add(new T.Mesh(new T.PlaneGeometry(2,2),post));
function resize(){
 const w=innerWidth,h=innerHeight;
 const d=Math.min(devicePixelRatio,1.75,Math.sqrt(2250000/(w*h)));
 renderer.setPixelRatio(d);renderer.setSize(w,h,false);target.setSize(Math.round(w*d),Math.round(h*d));cam.aspect=w/h;cam.updateProjectionMatrix();
}
function init(){
 renderer=new T.WebGLRenderer({canvas,alpha:false,powerPreference:'high-performance'});
 scene=new T.Scene();
 cam=new T.PerspectiveCamera(45,1,.25,6000);cam.up.set(0,0,1);
 const dome=new T.Mesh(new T.BoxGeometry(2,2,2),new T.ShaderMaterial({uniforms:vars,side:T.BackSide,depthWrite:false,depthTest:false,
 vertexShader:'varying vec3 dir;void main(){dir=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}',fragmentShader:sky}));
 dome.frustumCulled=false;dome.renderOrder=-100;scene.add(dome);
 resize();window.addEventListener('resize',resize);
}
function grove(a,pos){
 const g=new T.IcosahedronGeometry(1,0);
 const c=g.attributes.position;
 for(let i=0;i<c.count;i++){
   const h=c.getZ(i),x=c.getX(i),y=c.getY(i),k=3.9+.48*Math.sin(8*x-3*y);
   c.setXYZ(i,x*k,y*k,h*5.2+5.1);
 }
 const n=pos.length/3, colors=new Uint8Array(g.attributes.position.count*4),tr=new Float32Array(n*12);
 for(let i=0;i<colors.length;i+=4)colors.set([28,69,66,8],i);
 for(let j=0;j<n;j++){
  let s=.62+.66*Math.abs(Math.sin(j*415.7));
  tr.set([s,0,0,0,s,0,0,0,s,...pos.subarray(j*3,j*3+3)],j*12);
 }
 geometry(a,g,colors,tr,n,null,shader);
 const trunks=new T.CylinderGeometry(.23,.4,4,5,1,true);
 trunks.rotateX(Math.PI/2);trunks.translate(0,0,2);
 const bark=new Uint8Array(trunks.attributes.position.count*4);
 for(let i=0;i<bark.length;i+=4)bark.set([55,32,24,0],i);
 geometry(a,trunks,bark,tr,n,null,shader);
}
function streetLights(a,roads){
 const dot=[],kind=[],drift=[];
 const point=(x,y,z,c,dx=0,dy=0)=>{dot.push(x,y,z);kind.push(c);drift.push(dx,dy)};
 let seed=42;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(const [type,pts] of roads){
  let skip=0;
  for(let j=1;j<pts.length;j++){
   const [x,y]=pts[j-1], dx=pts[j][0]-x,dy=pts[j][1]-y,d=Math.hypot(dx,dy);
   if(d<.3)continue;
   const ux=dx/d,uy=dy/d;
   for(;skip<d;skip+=type?10:18){
    const px=x+ux*skip,py=y+uy*skip;
    if(Math.hypot(px,py)<67) continue;
    const b=type?4:1;
    point(px+uy*b,py-ux*b,1,type?0:1);
    if(type===2)point(px-uy*b,py+ux*b,1,0);
   }
   skip-=d;
   if(type===2&&d>9)for(let i=0;i<d/22;i++){
    const h=i%2===0?1:-1;
    point(x+uy*1.6*h,y-ux*1.6*h,.86,h>0?2:3,dx,dy);
   }
  }
 }
 for(const sign of [-1,1])for(const side of [-1,1])for(let u=75;u<330;u+=24){
  point(sign*26,side*u,5.35,4);point(side*u,sign*26,5.35,4);
 }
 // Distant windows outside the survey area are an atmospheric backdrop.
 for(let j=0;j<8000;j++){
   let x=Math.round(rand()*74-37)*95,y=(rand()-.5)*7100;
   if(rand()>.5)[x,y]=[y,x];
   if(Math.max(Math.abs(x),Math.abs(y))>1080)point(x,y,rand()*14+9,rand()>.65?0:1);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(dot,3));g.setAttribute('kind',new T.Float32BufferAttribute(kind,1));g.setAttribute('drift',new T.Float32BufferAttribute(drift,2));
 const mat=new T.ShaderMaterial({uniforms:vars,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
 vertexShader:`attribute float kind;attribute vec2 drift;uniform float clock,phase,extent;varying float k;varying float bright;
 void main(){k=kind;vec3 p=position;
 if(k==2.||k==3.){
 float frac=fract(clock*10./length(drift)+fract(float(gl_VertexID)*.7381));p.xy+=drift*(k==3.?1.-frac:frac);
 }
 vec4 eye=viewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*eye;
 gl_PointSize=clamp((k==4.?4200.:1650.)/max(1.,-eye.z),2.5,55.);
 bright=(k==1.?.46:1.)*smoothstep(-.04,.12,phase-length(p.xy)/extent);
 }`,
 fragmentShader:`varying float k;varying float bright;void main(){float d=length(gl_PointCoord-.5)*2.;
 vec3 c=k==2.?vec3(.8,.91,1.):k==3.?vec3(1.,.08,.02):k==1.?vec3(.95,.62,.41):vec3(1.,.56,.23);
 gl_FragColor=vec4(c,bright*(exp(-d*3.9)+.69*exp(-d*d*46.)));}`});
 const lights=new T.Points(g,mat);lights.frustumCulled=false;a.add(lights);
}
async function model(slug,encoded){
 const {a,meta,offset,data}=await decode(encoded,shader);
 if(meta.trees)grove(a,new Float32Array(data,offset+meta.trees[0],3*meta.trees[1]));
 if(meta.roads){
   streetLights(a,meta.roads);
   a.userData.rail=gambir();
   a.add(a.userData.rail.group);
 }
 a.name=slug;return a;
}
function dispose(a){
 if(!a)return;
 scene.remove(a);
 const used=new Set();
 const release=v=>{if(v && !used.has(v)){used.add(v);v.dispose?.()}};
 a.traverse(m=>{release(m.geometry);if(m.material!==shader){release(m.material?.map);release(m.material)}if(m.isInstancedMesh)release(m)});
}
function unpack(v){
 const p=V(...v.slice(0,3)),q=V(...v.slice(3,6)),d=p.sub(q);
 return [q.x,q.y,q.z,Math.atan2(d.x,-d.y),Math.asin(d.z/d.length()),d.length(),v[6]];
}
function pose(p){
 const [x,y,z,b,e,r,f]=p;
 cam.position.set(x+Math.sin(b)*Math.cos(e)*r,y-Math.cos(b)*Math.cos(e)*r,z+Math.sin(e)*r);
 cam.lookAt(x,y,z);cam.fov=Math.min(93,f*Math.max(1,Math.min(1.64,1.13/cam.aspect)));
 cam.near=Math.max(.06,r*.0015);cam.far=site[4]*9;cam.updateProjectionMatrix();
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
 if(!details[id]?.[i])return;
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
 vars.phase.value=phase>=1?2:phase*1.95;
 vars.clock.value=t;
 vars.heat.value=T.MathUtils.lerp(vars.heat.value,lit?1:0,reduced.matches?1:1-Math.exp(-dt*6));
 post.uniforms.sec.value=t;post.uniforms.rain.value=id==='monas'&&!reduced.matches&&railView!=='inside'?1:0;
 if(train){
   train.group.visible=phase>=.5&&!lit;
   const camera= train.set(railView?t-started:t,railView);
   if(camera){
     train.group.visible=true;
     orb=unpack(camera);aim=orb.slice();
   }
 }
 pose(orb);
 if(railView){cam.near=.055;cam.fov=railView==='inside'?76:(cam.aspect<1?76:58);cam.updateProjectionMatrix()}
 renderer.setRenderTarget(target);renderer.render(scene,cam);
 renderer.setRenderTarget(null);renderer.render(fx,flat);
}
function updateHUD(){
 const E=cam.position;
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
 $('#caption').textContent=scanning?'Revealing the '+(vars.land.value?'terrain':'structures')+'…':lit?'Elevation · relative to the scene':site[10];
 if(shot>=0&&!lit)$('#caption').textContent=details[id][shot][2];
 if(railView){$('#what').textContent='Rail gauge';$('#value').textContent='1,067 mm';return}
 $('#what').textContent=scanning?'Area scan':site[11];
 $('#value').textContent=scanning?Math.floor(100*phase)+'%':site[12];
}
const notice=$('#notice');
function fail(){
 notice.hidden=false;notice.textContent='3D unavailable · Open the map or field notes';
 document.body.classList.add('fallback');
}
window.scenePacket=async (slug,data)=>{
 const serial=pending;
 try{
 const obj=await model(slug,data);
 if(serial!==pending || slug!==wanted){dispose(obj);return}
 dispose(root);root=obj;scene.add(obj);site=sites[slug];id=slug;train=root.userData.rail;
 shotsForPlace();document.body.classList.remove('fallback');
 vars.extent.value=site[4];vars.base.value=site[5];vars.lift.value=site[6];
 vars.center.value.set(site[8][3],site[8][4]);vars.city.value=+(id==='monas');
 vars.land.value=+(['padar','kelimutu','toba'].includes(id));
 $('#tag').textContent=site[1];$('h1').textContent=site[0];
 $('#basis').textContent=site[13];
 $('#details').href='../docs/'+id+'/index.html';$('#atlas').href='peta.html#'+id;
 for(const b of document.querySelectorAll('[data-site]')){
   b.setAttribute('aria-current',b.dataset.site===id);
   b.lastElementChild.textContent=b.dataset.site===id?'● HERE':'GO';
 }
 notice.hidden=true;
 orb=unpack(site[8]);move(afterFilm?'aerial':'scan');
 if(afterFilm){stopFlight();selectMode('aerial');afterFilm=false}
 applyLink();frame(0);updateHUD();
 }catch(e){fail();console.error(e)}
};
let wanted='';
function load(slug){
 if(!names.includes(slug))slug='monas';
 $('#details').href='../docs/'+slug+'/index.html';$('#atlas').href='peta.html#'+slug;
 menu.setAttribute('aria-expanded','false');
 if(wanted===slug)return;
 wanted=slug;pending++;
 notice.hidden=false;notice.textContent='Preparing '+sites[slug][0]+'…';
 const script=document.createElement('script');
 script.src='flight/models/'+slug+'.js';
 script.onerror=()=>{script.remove();if(slug===wanted){wanted='';fail()}};script.onload=()=>script.remove();
 document.head.appendChild(script);
}
function input(dx,dy,zoom=1){
 if(!root)return;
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
 if(!root||document.hidden||locator.open)return;
 if(reduced.matches && anim){orb=anim.end;resetShot();stopFlight()}
 if(!reduced.matches){t+=dt;lastStatic=null}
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
 init();
 const query=new URLSearchParams(location.search);
 const stopAt=query.has('frame')&&Number.isInteger(Number(query.get('frame')));
 film=createFilm(renderer,()=>{showShots(false);menu.setAttribute('aria-expanded','false');notice.hidden=true},()=>{
   const url=new URL(location.href);
   url.searchParams.delete('frame');url.searchParams.delete('at');
   if(url.hash==='#jakarta')url.hash='#monas';
   history.replaceState(null,'',url);
   if(!root){afterFilm=true;navigate()}else {move('aerial');canvas.focus({preventScroll:true})}
 });
 $('#storyLink').onclick=()=>film.start();
 window.onhashchange=()=>{
   if(location.hash==='#jakarta'){
     if(!film.active)film.start();
     return;
   }
   navigate()
 };
 if((!location.hash&&!reduced.matches)||location.hash==='#jakarta'||stopAt||query.has('at')){
   film.start(clamp(stopAt?Number(query.get('frame'))/30:Number(query.get('at'))||0,0,62.27),stopAt);
 }else navigate();
 renderer.setAnimationLoop(tick);
}catch(e){fail();console.error(e)}
