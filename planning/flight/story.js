// Jakarta night sequence. Shots are keyed to the 30 fps reference.
import * as T from 'three';
import {U,atmosphere,destroy} from './studio.js';
import {city,districts} from './district.js';
import {little,square} from './street.js';
import {station,carriage,tube} from './transit.js';
import {createDisplay} from './instruments.js';
const D=62.3, clamp=x=>Math.min(1,Math.max(0,x)),ease=x=>clamp(x)**2*(3-2*clamp(x));
const lerp=(a,b,x)=>a+(b-a)*x;
const times=[0,6.29,9.2,14.18,21.54,28.51,31.42,34.86,37.63,39.99,41.65];
const keys=['hi','rail','little','melawai','scbd','station','coach','tube','build','plan','kota'];
const fns={little,station,coach:carriage,tube:()=>tube(0),build:()=>tube(1),plan:()=>tube(2),kota:square};
function current(t){return t>=57.84?0:times.findLastIndex(x=>x<=t)}
function shot(t){
 const k=current(t),dt=t-times[k];
 const u=(a,b)=>clamp((t-a)/(b-a)),s=(a,b)=>ease(u(a,b));
 let cam;
 // eye, look target, vertical lens, roll (degrees)
 const key=(...points)=>{
   const b=points.findIndex(p=>t<=p[0]);
   if(b<=0)return points[b<0?points.length-1:0].slice(1);
   const a=points[b-1],c=points[b],w=u(a[0],c[0]);
   return a.slice(1).map((v,i)=>lerp(v,c[i+1],w))
 };
 U.scan.value=0;U.wire.value=0;U.heat.value=0;U.blackout.value=0;
 U.rain.value=+(k<5||k===10&&t<54);U.water.value=+(k===2||k===10);
 U.dark.value=+(k!==6);U.air.value=+(k<5||k===10);
 U.intro.value=1-s(2.23,2.91)+s(59.32,61.34);
 U.flash.value=0;
 U.rush.value=0;U.mosaic.value=0;
 for(const cut of [4.89,5.46,6.28,8.46,9.2,10.82,11.45,13.72,14.18,20.05,21.54,26.7,28.51,31.42,34.86,37.63,39.99,41.65,46.66,51.81,57.84]){
   const d=Math.abs(t-cut);
   U.rush.value=Math.max(U.rush.value,(cut===46.66?.36:.91)*Math.exp(-d*d*8.7));
   if([5.46,10.82,13.72,20.05,31.42,39.99,46.66].includes(cut))U.mosaic.value=Math.max(U.mosaic.value,1-smooth(d/.23))
 }
 if(k===0){
   if(t>57){
     cam=key([57.84,7,90,129,0,33,-255,61,0],[58.88,0,418,283,0,0,-78,59,0],[60.2,0,1088,285,0,0,-9,58,0],[62.3,0,1920,327,0,0,0,54,0]);
     U.rush.value=Math.max(U.rush.value,.21*(1-s(58.02,59.6)));
   }else{
     U.scan.value=t<4.61?Math.max(.1,((t-2.21)*863)):0;
     cam=key([0,-17,1840,525,0,0,-52,59,0],[2.6,0,921,410,0,10,-36,57,0],[3.25,0,556,350,0,0,-40,55,0],[4.15,4,138,230,0,47,-209,56,-1],[4.54,1,82,116,0,30,-298,57,0],[5.51,6,47,-337,0,32,-766,68,-4],[6.29,-4,83,-832,0,17,-1322,72,7]);
     U.rush.value=Math.max(U.rush.value,.14*s(3.05,4.76));
   }
 }else if(k===1){
   cam=key([6.29,-21,98,526,5,7,312,67,11],[7.37,1,46,171,-2,15,-80,68,-4],[8.32,8,26,-152,-8,16,-386,69,13],[9.2,-24,34,-407,84,1,-520,71,-14]);
   U.rush.value=Math.max(U.rush.value,.39)
 }else if(k===2){
   cam=key([9.2,1,3.4,13,-1,2.3,-14,71,-6],[10.61,0,2.37,-39,0,2.04,-60,65,4],[10.94,-2.6,1.94,-56,-7,2.2,-59,62,-3],[11.45,.26,2.18,17,0,2,-9,62,0],[12.14,0,1.57,6.58,0,1.03,-8,58,0],[13.43,.066,1.59,6.35,.035,1.04,-8,57,0],[14.18,.07,18.45,4.68,0,1.3,-6,72,-9]);
   if(t<11.9)U.rush.value=Math.max(.476,U.rush.value)
 }else if(k===3){
   cam=key([14.18,69,170,110,0,0,26,71,15],[15.67,33,345,243,39,0,71,61,0],[18.3,74,308,249,57,0,66,56,-3],[19.96,89,247,223,61,0,61,55,-3],[21.54,83,594,-433,3,28,-719,66,13]);
   U.heat.value=s(17.38,17.92)*(1-s(19.91,20.27))
 }else if(k===4){
   cam=key([21.54,-55,214,371,1,115,2,64,10],[22.85,-1,196,318,4,124,-43,60,1],[23.85,5,188,168,21,132,-30,60,-4],[24.98,-2,162,111,16,146,-82,58,-3],[25.64,-9,118,68,36,102,-153,64,6],[26.6,-21,188,60,0,0,-163,70,14],[27.64,2,86,-39,0,0,-45,62,-72],[28.51,1,2,-72,0,-1,-78,68,2]);
   U.wire.value=s(23.36,23.81)*(1-s(25.93,26.62))
 }else if(k===5){
   cam=key([28.51,-1.94,1.73,6,-1.5,1.81,-12,64,0],[29.93,-1.1,1.675,-7.3,-.17,1.55,-26,66,0],[30.58,-1.44,1.622,-11.6,.84,1.64,-22,64,0],[31.42,5.04,1.53,-17.77,7.46,1.57,-18.24,71,2]);
 }else if(k===6){
   const z=6-dt*8.51;
   cam=[.041*Math.sin(dt*7),1.53+.031*Math.sin(dt*9),z,0,1.55,z-9,74,1.13*Math.sin(dt*4)];
   U.rush.value=Math.max(U.rush.value,.26)
 }else if(k<10){
   const a=dt*53;
   cam=[.026*Math.sin(t*11),-.61,-a,0,-.64,-a-10,k===9?72:70,k===9?dt*11:1.28*Math.sin(t*5)];
   U.rush.value=Math.max(U.rush.value,.37)
 }else {
   U.blackout.value=s(46.56,46.78);
   cam=key([41.65,7,5,50,0,7,-29,72,6],[42.65,1,3.6,31,0,7.56,-29,54,0],[43.7,-1,2.9,26,0,7.6,-29,51,0],[44.68,6,8,28,0,7,-29,54,0],[45.89,18,18,31,0,7,-28,56,1],[46.61,31,42,49,0,0,-21,57,0],[47.35,21,122,65,0,0,-5,60,-2],[48.87,1,87,47,0,0,-9,51,0],[50.32,0,58,51,0,1,-24,57,0],[51.46,2.6,9.6,20,0,1,-2,48,0],[52.3,2.34,1.79,5,0,.86,.18,43,0],[53.56,2.53,1.628,2.883,-.05,.773,.314,39,0],[54.9,1.636,1.39,2.057,-.066,.79,.303,38,0],[55.63,1.043,1.46,1.43,.032,.871,.192,41,0],[56.53,.54,1.313,.84,.067,.847,.061,43,0],[57.24,-.114,.974,.236,-.15,.882,-.143,42,0],[57.84,-.108,.92,.031,-.11,.901,-.139,34,0]);
 }
 return {cam,k};
}
function smooth(v){return ease(v)}
const filmShader=`
uniform sampler2D img;uniform float sec,rush,rain,flash,intro,mosaic;
uniform vec2 res;
varying vec2 tex;
float h(vec2 v){return fract(sin(dot(v,vec2(35.279,25.123)))*36251.72);}
float cloud(vec2 v){vec2 a=floor(v),f=smoothstep(0.,1.,fract(v));return mix(mix(h(a),h(a+vec2(1,0)),f.x),mix(h(a+vec2(0,1)),h(a+1.),f.x),f.y);}
void main(){
 vec2 d=tex-.5;
 float r=length(d);
 float jump=h(vec2(floor(tex.y*18.),floor(sec*22.)));
 float shift=mosaic*step(.48,jump);
 vec2 coord=tex+vec2((jump-.5)*.16*shift,0.);
 vec3 c=texture2D(img,coord).rgb;
 if(rush>.01){
   for(int i=1;i<12;i++){
    c+=texture2D(img,coord-d*float(i)*rush*.021).rgb;
   }
   c/=12.;
 }
 if(shift>0.){
   c.r=texture2D(img,coord+vec2(.022*shift,0.)).r;
   c.b=texture2D(img,coord-vec2(.019*shift,0.)).b;
 }
 vec3 m=textureLod(img,tex,3.).rgb*.62+textureLod(img,tex,5.).rgb*.38;
 c+=max(vec3(0.),m-.185)*.41;
 vec3 haze=textureLod(img,tex,6.).rgb;
 c+=.23*max(vec3(0.),haze-.15);
 c=mix(c,textureLod(img,tex,1.).rgb,.136);
 c=mix(vec3(dot(c,vec3(.27,.55,.18))),c,.884);
 c+=max(vec3(0.),textureLod(img,tex,2.).rgb-.39)*.39;
 if(rain>.01){
   vec2 p=tex*vec2(1280.,720.);
   p.x+=p.y*.081;
   p.y+=sec*(796.+h(vec2(floor(p.x*.5),1.))*392.);
   vec2 cell=floor(p/vec2(2.,86.));
   float a=1.-smoothstep(.0,.62,abs(mod(p.x,2.)-1.));
   c+=.126*a*step(.914,h(cell))*max(0.,1.-abs(mod(p.y,86.)-43.)*.057);
 }
 if(intro>0.){
    vec2 p=tex*vec2(2.7,2.1)+sec*.06;
    float density=cloud(p)*.54+cloud(p*3.)*.27+cloud(p*8.)*.16+cloud(p*16.)*.075;
    vec3 fog=vec3(.114,.105,.154)+density*vec3(.435,.36,.367);
    c=mix(c,fog,intro);
 }
 if(sec>12.04&&sec<13.68){
   float ripple=fract((sec-12.05)*.9);
   float grid=(1.-smoothstep(.11,.43,length(fract(tex*vec2(200.,112.))-.5)));
   c+=vec3(.2,.35,.5)*grid*exp(-abs(ripple-length(d*vec2(1.54,1.)))*28.);
 }
 c=pow(max(vec3(0.),c),vec3(.973));
 c*=1.056-.75*r*r;
 c+=.033*(h(gl_FragCoord.xy+vec2(sec,0.))-.5);
 gl_FragColor=vec4(c,1.);
}`;
export function createFilm(renderer,enter,exit){
 const frameOut=new T.WebGLRenderTarget(1,1,{minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true});
 frameOut.texture.generateMipmaps=true;
 const mirror=new T.WebGLRenderTarget(1,1);U.mirrorImage.value=mirror.texture;
 const scene=new T.Scene(),effects=new T.Scene(),flat=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const sky=atmosphere(),camera=new T.PerspectiveCamera(54,1,.035,7400);
 const quilt=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:{...U,img:{value:frameOut.texture}},
 vertexShader:'varying vec2 tex;void main(){tex=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:filmShader}));
 effects.add(quilt);
 let started=0,live=false,still=false,hold=-1,data,previous,token=0,prepared=false;
 const cache=new Map();
 const clips=[];
 function capture(slot){
   if(!clips[slot]){
     const canvas=document.createElement('canvas');canvas.width=576;canvas.height=324;
     canvas.getContext('2d').drawImage(renderer.domElement,0,0,576,324);clips[slot]=canvas
   }
 }
 function timeline(t){
   const i=t<55.85?Math.min(15,Math.floor((t-52)*4)):t<56.58?16:Math.min(15,Math.floor((t-56.58)*14));
   return clips[Math.max(0,i)]||clips[8]
 }
 const ui=createDisplay(seek,leave);
 function clear(){
   for(const value of cache.values())destroy(value);
   cache.clear();clips.length=0;scene.clear();previous=null;
   frameOut.dispose();mirror.dispose();data=null;prepared=false
 }
 function leave(){
   if(!live)return;
   live=false;token++;ui.close();clear();exit();
 }
 function build(i){
   if(cache.has(i))return cache.get(i);
   const key=keys[i],s=fns[key]?fns[key](data):city(data,key);
   cache.set(i,s);
   return s
 }
 function seek(t){
   if(!live||!data)return;
   still=false;hold=-1;
   started=performance.now()/1000-t;ui.sync(t);draw(t);
 }
 function size(){
   const w=innerWidth,h=innerHeight;
   const scale=Math.min(devicePixelRatio,1.5,Math.sqrt(1750000/(w*h)));
   const x=Math.round(w*scale),y=Math.round(h*scale);
   frameOut.setSize(x,y);mirror.setSize(Math.floor(x*.56),Math.floor(y*.56));U.res.value.set(x,y);
   camera.aspect=x/y;ui.size();hold=-1
 }
 function draw(t){
   if(!live||!data||!prepared||hold===t)return;
   hold=t;
   let {cam,k}=shot(t);
   const set=build(k);
   if(set.title)set.title.visible=t<5.22||t>57.84;
   if(previous!==set){
     previous=set;scene.clear();scene.add(sky,set.world);if(set.floor)scene.add(set.floor);
     for(const [i,s] of cache)if(i!==k&&i!==0&&i!==k+1&&!(i===2&&k===0&&t<6.29)){
       destroy(s);cache.delete(i)
     }
   }
   U.sec.value=U.clock.value=t;
   camera.position.set(...cam.slice(0,3));camera.lookAt(...cam.slice(3,6));camera.rotateZ(cam[7]*Math.PI/180);
   camera.near=k===10&&t>54?.005:k===2||k===5||k===6?.032:.17;
   camera.fov=Math.min(108,cam[6]*(camera.aspect<1?1.38:1));camera.updateProjectionMatrix();
   if(t>=52&&t<57.84)set.display?.(timeline(t),t);
   if(set.floor){
     set.floor.visible=false;set.world.scale.y=-1;U.reflecting.value=1;
     renderer.setRenderTarget(mirror);renderer.render(scene,camera);
     set.world.scale.y=1;U.reflecting.value=0;set.floor.visible=true
   }
   renderer.setRenderTarget(frameOut);renderer.render(scene,camera);
   renderer.setRenderTarget(null);renderer.render(effects,flat);
   if(t>=2.55&&t<4.55)capture(Math.floor((t-2.55)*8));
   if(t>=12.32&&t<13.34)capture(16);
   ui.draw(t,k,camera,data.count);
   const next=k+1;
   if(!still&&next<times.length&&times[next]-t<2.42&&times[next]>t&&!cache.has(next))build(next)
 }
 async function start(pos=0,frozen=false){
   if(live)return;
   live=true;still=frozen;const ticket=++token;
   enter();size();ui.open();
   try{
     const raw=await districts();
     if(!live||ticket!==token)return;
     data=raw;build(0);
     // Assemble the two heaviest follow-up sets before starting the clock.
     if(!still&&pos<5){
       build(1);
       // Prime the reflective floor shader and upload street meshes once
       // before the timed pass, with a small offscreen framebuffer.
       const street=build(2);
       const warm=new T.WebGLRenderTarget(96,54);
       scene.add(street.world,street.floor);
       camera.position.set(0,1.6,6.6);camera.lookAt(0,1.54,-8);
       renderer.setRenderTarget(warm);renderer.render(scene,camera);
       renderer.setRenderTarget(null);scene.clear();warm.dispose()
     }
     prepared=true;
     draw(3.64);capture(8);draw(pos);
     started=performance.now()/1000-pos;ui.sync(pos)
   }catch(error){console.error(error);leave()}
 }
 function tick(){
   if(!live||!prepared)return;
   if(still){draw(hold<0?clamp(Number(new URLSearchParams(location.search).get('frame'))/30,0,62.27):hold);return}
   const t=performance.now()/1000-started;
   if(t>=D){leave();return}
   draw(t)
 }
 window.addEventListener('resize',()=>{if(live)size()});
 document.addEventListener('visibilitychange',()=>{
   if(!live||!prepared||still)return;
   if(document.hidden)ui.suspend();
   else {started=performance.now()/1000-hold;ui.sync(hold)}
 });
 return {get active(){return live},start,tick,leave}
}
