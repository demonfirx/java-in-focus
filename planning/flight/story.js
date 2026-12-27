// Jakarta night sequence. Shots are keyed to the 30 fps reference.
import {weather} from './sweep.js';
import * as T from 'three';
import {U,atmosphere,destroy} from './studio.js';
import {city,districts} from './district.js';
import {little,square} from './street.js';
import {station,carriage,tube} from './transit.js';
import {accents} from './accents.js';
import {createDisplay} from './instruments.js';
const D=62.3, clamp=x=>Math.min(1,Math.max(0,x)),ease=x=>clamp(x)**2*(3-2*clamp(x));
const lerp=(a,b,x)=>a+(b-a)*x;
let bridge;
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
   if(points.some(p=>p.length!==points[0].length))throw Error('Inconsistent shot keys at '+points[0][0]);
   const b=points.findIndex(p=>t<=p[0]);
   if(b<=0)return points[b<0?points.length-1:0].slice(1);
   const a=points[b-1],c=points[b],w=u(a[0],c[0]);
   // Monotone cubic interpolation avoids jolts or overshooting the aperture of a door.
   const prev=points[b-2],next=points[b+1],dt=c[0]-a[0];
   const slope=(x,y)=>x*y<=0?0:2*x*y/(x+y);
   return a.slice(1).map((v,j)=>{
     const i=j+1,rate=(c[i]-v)/dt;
     const m0=prev?slope((v-prev[i])/(a[0]-prev[0]),rate):rate;
     const m1=next?slope(rate,(next[i]-c[i])/(next[0]-c[0])):rate;
     return lerp(v,c[i],ease(w))+dt*w*(1-w)*((1-w)*m0-w*m1)
   })
 };
 U.sweep.value=0;U.scan.value=0;U.wire.value=0;U.heat.value=0;U.blackout.value=0;
 U.rain.value=+(k<5||k===10&&t<54);U.water.value=+(k===2||k===10);
 U.dark.value=+(k!==6);U.air.value=+(k<5||k===10);
 U.intro.value=1-s(2.28,2.82)+s(59.44,61.67);
 accents(t);
 U.rush.value=0;U.mosaic.value=0;
 for(const cut of [5.12,5.46,6.28,8.46,9.2,10.82,11.45,14.10,14.18,20.05,21.54,26.7,28.51,31.42,34.86,37.63,39.99,41.65,46.66,51.81,57.84]){
   const d=Math.abs(t-cut);
   U.rush.value=Math.max(U.rush.value,(cut===46.66?.36:.91)*Math.exp(-d*d*16.5));
   if([5.46,10.82,14.10,20.05,31.42,39.99,46.66].includes(cut))U.mosaic.value=Math.max(U.mosaic.value,1-smooth(d/.154))
 }
 if(k===0){
   if(t>57){
     cam=key([57.84,...bridge],[58.32,0,238,248,0,0,-81,57,0],[58.92,0,461,349,0,0,-27,57,0],
       [59.7,0,768,552,0,0,65,58,0],[60.7,0,1176,679,0,0,80,59,0],[62.3,0,1820,987,0,0,117,60,0]);
     U.rush.value=.025+.171*s(58.4,59.1);
   }else{
     // Radius in local metres from the Selamat Datang plinth.
     U.scan.value=t<3.64?key([0,0],[2.315,0],[2.45,95],[2.6,181],[2.8,353],
       [3,624],[3.12,793],[3.4,1065],[3.64,1810])[0]:0;
     cam=key([0,0,2650,1810,0,0,208,61,0],[2.42,0,1015,682,0,0,107,60,0],
       [2.8,0,778,560,0,0,68,59,0],[3.1,0,624,461,0,0,41,58,0],
       [3.55,0,429,302,0,0,-21,56,0],[4,0,222,231,0,0,-96,57,0],
       [4.28,0,123,152,0,4,-201,57,0],[4.58,0,81,59,0,25,-309,57,0],
       [5,-5,43,-136,-3,28,-501,62,-1],[5.51,0,27,-404,0,23,-816,68,-2],[6.29,-4,68,-894,0,19,-1322,72,5]);
     U.rush.value=Math.max(U.rush.value,.23*s(3.81,4.94));
   }
 }else if(k===1){
   cam=key([6.29,-21,98,526,5,7,312,67,11],[7.37,1,41,161,0,15,-80,66,-4],[7.968,5,20,-55,2,16,-149,58,4],[8.32,8,24,-152,-5,16,-386,65,8],[9.2,-24,34,-407,84,1,-520,71,-14]);
   U.rush.value=Math.max(U.rush.value,.2)
 }else if(k===2){
   cam=key([9.2,1,3.4,13,-1,2.3,-14,71,-6],[10.61,0,2.37,-39,0,2.04,-60,65,4],[10.94,-2.6,1.94,-56,-7,2.2,-59,62,-3],[11.45,.26,2.18,17,0,2,-9,62,0],[12.14,0,1.57,6.58,0,1.03,-8,58,0],[13.44,.07,1.52,6.19,.046,-.93,-8,54,0],[13.79,.08,1.51,6.13,.057,-1.11,-8,54,0],[14.04,.09,6.48,5.25,.04,-3.8,-4,65,-4],[14.18,.07,18.45,4.68,0,1.3,-6,72,-9]);
   if(t<11.9)U.rush.value=Math.max(.29,U.rush.value)
   // Finish both sonar returns before pulling out of the puddle.
   if(t>12.1)U.rush.value*=s(13.75,14.13)
 }else if(k===3){
   cam=key([14.18,69,170,110,0,0,26,71,15],[15.67,33,345,243,39,0,71,61,0],[18.3,74,308,249,57,0,66,56,-3],[19.96,89,247,223,61,0,61,55,-3],[21.54,83,594,-433,3,28,-719,66,13]);
   U.sweep.value=t>15.26&&t<17.51?(t-15.26)*313:0;
   U.heat.value=s(17.24,17.72)*(1-s(19.91,20.27))
 }else if(k===4){
   cam=key([21.54,-55,214,371,1,115,2,64,10],[22.85,-1,196,318,4,124,-43,60,1],[23.85,5,157,168,12,133,-30,60,-1],[24.98,-2,133,111,7,138,-82,58,0],[25.64,-9,118,68,36,102,-153,64,6],[26.6,-21,188,60,0,0,-163,70,14],[27.64,26,91,41,0,0,-21,62,-31],[28.51,1,6,-68,0,1,-91,68,2]);
   U.wire.value=s(23.36,23.81)*(1-s(25.93,26.62))
 }else if(k===5){
   cam=key([28.51,-1.94,1.73,6,-1.5,1.81,-12,64,0],[29.93,-1.1,1.675,-7.3,-.17,1.55,-26,66,0],[30.5,-1.63,1.622,-12,-1.11,1.64,-22,62,0],[30.82,-.031,1.58,-14.924,5.27,1.57,-18.28,64,0],[31.11,2.43,1.59,-16.91,5.61,1.5,-18.11,66,0],[31.42,5.97,1.53,-17.89,7.46,1.57,-18.04,71,1]);
 }else if(k===6){
   const z=6-dt*8.51;
   cam=[.041*Math.sin(dt*7),1.53+.031*Math.sin(dt*9),z,0,1.55,z-9,74,1.13*Math.sin(dt*4)];
   U.rush.value=Math.max(U.rush.value,.16)
 }else if(k<10){
   const a=dt*53;
   cam=[.026*Math.sin(t*11),-.61,-a,0,-.64,-a-10,k===9?72:70,k===9?dt*11:1.28*Math.sin(t*5)];
   U.rush.value=Math.max(U.rush.value,.21)
 }else {
   U.blackout.value=s(46.46,46.97);
   cam=key([41.65,7,5,50,0,7,-29,72,6],[42.65,1,3.6,31,0,7.56,-29,54,0],[43.7,-3,2.2,29,0,8.44,-29,52,1.7],[44.68,6,8,28,0,7,-29,54,0],[45.89,18,18,31,0,7,-28,56,1],[46.61,31,42,49,0,0,-21,57,0],[47.35,12,110,84,0,0,-28,60,-1],[48.87,1,87,47,0,0,-9,51,0],[50.32,0,58,51,0,1,-24,57,0],[51.46,2.6,9.6,20,0,1,-2,48,0],[52.3,2.34,1.79,5,0,.86,.18,43,0],[53.56,2.53,1.628,2.883,-.05,.773,.314,39,0],[54.9,1.885,1.35,2.131,-.066,.79,.303,40,0],[55.63,1.043,1.46,1.43,.032,.871,.192,41,0],[56.53,.398,1.247,.739,-.123,.87,-.112,40,0],[57.04,-.035,1.019,.412,-.15,.88,-.137,36,0],[57.52,-.147,.944,.243,-.149,.882,-.137,35,0],[57.84,-.149,.939,.221,-.149,.882,-.137,35,0]);
 }
 return {cam,k};
}
function smooth(v){return ease(v)}
const filmShader=`
uniform sampler2D img;uniform float sec,rush,rain,flash,intro,mosaic,contact;
uniform vec2 res;
uniform vec4 lensRect;
varying vec2 tex;
float h(vec2 v){return fract(sin(dot(v,vec2(35.279,25.123)))*36251.72);}
float cloud(vec2 v){vec2 a=floor(v),f=smoothstep(0.,1.,fract(v));return mix(mix(h(a),h(a+vec2(1,0)),f.x),mix(h(a+vec2(0,1)),h(a+1.),f.x),f.y);}
${weather}
void main(){
 vec2 d=tex-.5;
 float r=length(d);
 float jump=h(vec2(floor(tex.y*18.),floor(sec*22.)));
 float shift=mosaic*step(.48,jump);
 vec2 coord=tex+vec2((jump-.5)*.063*shift,0.);
 // A few beads near the lens rim catch neon as the camera moves.
 float glass=0.;
 if(rain>.01 && r>.32 && sec>4.7 && sec<46.7){
   vec2 pane=tex*vec2(res.x/res.y,1.)*7.;
   vec2 tile=floor(pane);
   float seed=h(tile+4.);
   vec2 droplet=fract(pane)-vec2(.2+.6*seed,.29+.43*h(tile));
   droplet.y+=.054*sin(sec*1.93+seed*21.);
   droplet.y*=.72;
   float radius=.035+seed*.073;
   float edge=length(droplet)/radius;
   float rim=smoothstep(.34,.54,r)*step(.52,seed);
   float lens=rim*(1.-smoothstep(.55,1.,edge));
   coord-=droplet*vec2(res.y/res.x,1.)*.17*lens;
   glass=rim*exp(-abs(edge-.86)*16.)*max(0.,droplet.y/radius);
 }
 vec3 c=texture2D(img,coord).rgb;
 if(rush>.01){
   for(int i=1;i<12;i++){
    c+=texture2D(img,coord-d*float(i)*rush*.0135).rgb;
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
 c=mix(c,textureLod(img,tex,1.).rgb,.071);
 c=mix(vec3(dot(c,vec3(.27,.55,.18))),c,.884);
 c+=max(vec3(0.),textureLod(img,tex,2.).rgb-.39)*.39;
 if(scan>0.||sweep>0.||wire>0.||heat>0.)c=survey(c,coord);
 if(intro>0.)c=mix(c,storm(tex),intro);
 if(rain>.01){
   // During a dive, passing drops streak radially away from the lens.
   vec2 p=(tex-.5)*vec2(res.x/res.y,1.);
   float radial=1.-smoothstep(2.83,4.46,sec);
   vec2 v=mix(vec2(p.x+.085*p.y,p.y),vec2(atan(p.y,p.x)*.58,-length(p)),radial);
   v*=vec2(424.,5.7);
   v.y+=sec*(7.+h(vec2(floor(v.x),1.))*4.);
   float streak=step(.887,h(floor(v)))*(1.-smoothstep(.0,.38,abs(fract(v.y)-.5)));
   streak*=1.-smoothstep(.04,.38,abs(fract(v.x)-.5));
   c+=.087*streak*mix(1.,smoothstep(.05,.42,r),radial)*(1.-intro*.89);
 }
 c+=vec3(.12,.155,.19)*glass;
 if(flash>0.){
   float cloudLight=cloud(tex*4.3+vec2(.6,.1))*.68+.32;
   c+=vec3(.51,.71,1.)*flash*cloudLight*(.42+tex.y);
 }
 if(contact>0.)c*=1.-contact*(.13+.52*r);
 // The audio control refracts the current frame, beneath the DOM text.
 if(lensRect.w>0.){
   vec2 p=(tex-lensRect.xy)*res;
   vec2 halfSize=lensRect.zw*res;
   float radius=halfSize.y;
   vec2 q=p-vec2(clamp(p.x,radius-halfSize.x,halfSize.x-radius),0.);
   float inset=radius-length(q);
   if(inset>0.){
     vec2 normal=q/max(1.,length(q));
     float bevel=exp(-inset*5.6/radius);
     vec2 bend=normal*radius/res;
     vec2 uv=tex-bend*(.07+bevel*.44);
     vec3 frost=textureLod(img,uv,2.3).rgb;
     vec3 edge=texture2D(img,uv).rgb;
     edge.r=texture2D(img,uv-bend*bevel*.105).r;
     edge.b=texture2D(img,uv+bend*bevel*.105).b;
     vec3 ambient=textureLod(img,tex+bend*.82,2.).rgb;
     float rim=1.-smoothstep(0.,2.1,inset);
     vec3 pane=mix(frost,edge,bevel)*.57+vec3(.036,.046,.065);
     pane+=rim*(ambient*.62+.16*abs(normal.y))+.047*bevel;
     c=mix(c,pane,smoothstep(0.,1.,inset));
   }
 }
 c=pow(max(vec3(0.),c),vec3(.973));
 c*=1.056-.75*r*r;
 c+=.022*(h(gl_FragCoord.xy+vec2(sec,0.))-.5);
 gl_FragColor=vec4(c,1.);
}`;
export function createFilm(renderer,enter,exit){
 const frameOut=new T.WebGLRenderTarget(1,1,{minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true});
 frameOut.texture.generateMipmaps=true;
 frameOut.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType);
 const lens=new T.Vector4(),orientation=new T.Matrix3();
 const mirror=new T.WebGLRenderTarget(1,1);U.mirrorImage.value=mirror.texture;
 const scene=new T.Scene(),effects=new T.Scene(),flat=new T.OrthographicCamera(-1,1,1,-1,0,1);
 scene.background=new T.Color(0x040307);
 const sky=atmosphere(),camera=new T.PerspectiveCamera(54,1,.035,7400);
 const lensRect=new T.Vector4();
 const quilt=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:{...U,lens:{value:lens},eye:{value:camera.position},orientation:{value:orientation},rangeImage:{value:frameOut.depthTexture},lensRect:{value:lensRect},img:{value:frameOut.texture}},
 vertexShader:'varying vec2 tex;void main(){tex=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:filmShader}));
 effects.add(quilt);
 let live=false,still=false,hold=-1,data,previous,token=0,prepared=false;
 const cache=new Map();
 let monitor;
 // Render a second, wide gate. A portrait camera sees only the centre of
 // the laptop panel. Its field of view must match the first frame outside it.
 function capture(){
   const aspect=.407/.251,w=1280,h=Math.round(w/aspect);
   const oldAspect=camera.aspect,oldFov=camera.fov;
   const fov=57*(oldAspect<1?1.34:1);
   camera.aspect=aspect;
   camera.fov=360/Math.PI*Math.atan(Math.tan(fov*Math.PI/360)*Math.max(1,oldAspect/aspect));
   camera.updateProjectionMatrix();
   const out=new T.WebGLRenderTarget(w,h);
   frameOut.setSize(w,h);renderer.setRenderTarget(frameOut);renderer.render(scene,camera);
   renderer.setRenderTarget(out);renderer.render(effects,flat);
   const bytes=new Uint8Array(w*h*4);renderer.readRenderTargetPixels(out,0,0,w,h,bytes);
   renderer.setRenderTarget(null);out.dispose();
   const plane=document.createElement('canvas');plane.width=w;plane.height=h;
   const ctx=plane.getContext('2d'),image=ctx.createImageData(w,h);
   for(let i=0;i<h;i++)image.data.set(bytes.subarray(i*w*4,(i+1)*w*4),(h-i-1)*w*4);
   ctx.putImageData(image,0,0);monitor=plane;
   frameOut.setSize(U.res.value.x,U.res.value.y);
   camera.aspect=oldAspect;camera.fov=oldFov;camera.updateProjectionMatrix()
 }
 const ui=createDisplay(seek,leave);
 function clear(){
   for(const value of cache.values())destroy(value);
   cache.clear();monitor=null;scene.clear();previous=null;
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
   ui.track.seek(t);draw(t);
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
   // Keep the first return visible on a portrait screen, too.
   if(U.scan.value>0)U.scan.value*=1-.44*clamp((1.42-camera.aspect)*1.2)*(1-ease((t-2.76)/.45));
   const set=build(k);
   set.animate?.(t);
   sky.visible=k<5||k===10;
   if(previous!==set){
     previous=set;scene.clear();scene.add(sky,set.world);if(set.floor)scene.add(set.floor);
     for(const [i,s] of cache)if(i!==k&&i!==0&&i!==k+1&&!(i<=3&&i>k&&t<14.18)){
       destroy(s);cache.delete(i)
     }
   }
   U.sec.value=U.clock.value=t;
   camera.position.set(...cam.slice(0,3));camera.lookAt(...cam.slice(3,6));
   if(k===4&&camera.aspect<1){
     // Narrow screens need extra rightward travel around the tower corner.
     const portrait=clamp((1-camera.aspect)*2.4);
     const aim=(.13*ease((t-21.6)/1.5)+.23*ease((t-23.95)/1.58))*(1-ease((t-25.72)/1.44));
     camera.rotateY(-portrait*aim);
   }
   camera.rotateZ(cam[7]*Math.PI/180);
   camera.near=k===10&&t>54?.005:k===2||k===5||k===6?.032:.17;
   camera.fov=Math.min(108,cam[6]*(camera.aspect<1?(t>54&&t<57.84?1.31:1.34):1));camera.updateProjectionMatrix();
   if(t>57.05&&t<57.84){
     // End with the screen at the exact fit distance, including portrait mode.
     U.rush.value*=1-ease((t-57.05)/.34);
     const fit=Math.min(.124,.201/camera.aspect)/Math.tan(camera.fov*Math.PI/360);
     const d=ease((t-57.05)/.75);
     camera.position.lerp(new T.Vector3(-.149,.882+Math.sin(.157)*fit,-.137+Math.cos(.157)*fit),d);
     camera.lookAt(-.149,.882,-.137);
   }
   if(t>=51.8&&t<57.84)set.display?.(monitor,t);
   if(set.floor){
     set.floor.visible=false;set.world.scale.y=-1;U.reflecting.value=1;
     renderer.setRenderTarget(mirror);renderer.render(scene,camera);
     set.world.scale.y=1;U.reflecting.value=0;set.floor.visible=true
   }
   renderer.setRenderTarget(frameOut);renderer.render(scene,camera);
   orientation.setFromMatrix4(camera.matrixWorld);
   const tanHalf=Math.tan(camera.fov*Math.PI/360);
   lens.set(tanHalf*camera.aspect,tanHalf,camera.near,camera.far);
   lensRect.fromArray(ui.track.rect);
   renderer.setRenderTarget(null);renderer.render(effects,flat);

   const readout=k===0?data.hiCount(t<3.64?U.scan.value:1810+(t-3.64)*915):
                 k===3?data.sweepCount(t<15.26?0:t>17.5?705:U.sweep.value):0;
   ui.draw(t,k,camera,data.count,readout);
   const next=k+1;
   if(!still&&next<times.length&&times[next]-t<2.42&&times[next]>t&&!cache.has(next))build(next)
 }
 async function start(pos=0,frozen=false){
   if(live)return;
   live=true;still=frozen;const ticket=++token;
   enter();size();ui.open();
   try{
     const [raw]=await Promise.all([districts(),document.fonts.load('900 32px Montserrat').catch(()=>[])]);
     if(!live||ticket!==token)return;
     data=raw;build(0);
     // Assemble the first district changes before starting the clock.
     if(!still&&pos<5){
       build(1);
       // Prime the reflective floor shader and upload street meshes once
       // before the timed pass, with a small offscreen framebuffer.
       const street=build(2);
       const warm=new T.WebGLRenderTarget(96,54);
       camera.position.set(0,1.6,6.6);camera.lookAt(0,1.54,-8);
       renderer.setRenderTarget(warm);
       for(const stage of [build(1),street,build(3)]){
         scene.clear();
         scene.add(stage.world);
         if(stage.floor)scene.add(stage.floor);
         renderer.render(scene,camera);
       }
       renderer.setRenderTarget(null);scene.clear();warm.dispose()
     }
     prepared=true;
     bridge=shot(3.96).cam;draw(3.96);capture();
     ui.track.ready(pos,still);
     hold=-1;draw(pos)
   }catch(error){console.error(error);leave()}
 }
 function tick(){
   if(!live||!prepared)return;
   if(still){draw(hold<0?clamp(Number(new URLSearchParams(location.search).get('frame'))/30,0,62.27):hold);return}
   const t=ui.track.clock();
   if(t>=D){leave();return}
   draw(t)
 }
 window.addEventListener('resize',()=>{if(live)size()});
 document.addEventListener('visibilitychange',()=>{
   if(!live||!prepared||still)return;
   if(document.hidden)ui.track.suspend();
   else ui.track.resume();
 });
 return {get active(){return live},start,tick,leave}
}
