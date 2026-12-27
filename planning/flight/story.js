import {shadowRig,grade} from './optics.js';
import {keyDrop} from './tailor.js';
import {southbound,pursuit} from './chase.js';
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
const times=[0,6.29,9.2,15.66666,21.54,28.51,31.42,34.86,37.63,39.99,41.65];
const keys=['hi','rail','little','melawai','scbd','station','coach','tube','build','plan','kota'];
const fns={rail:southbound,little,station,coach:carriage,tube:()=>tube(0),build:()=>tube(1),plan:()=>tube(2),kota:square};
function current(t){return t>=57.84?0:times.findLastIndex(x=>x<=t)}
function shot(t,tall=false){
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
 U.rain.value=+(k<5||k===10&&t<51.46);U.water.value=+(k===2||k===10);
 U.dark.value=+(k!==6);U.air.value=+(k<5||k===10);
 U.intro.value=1-s(2.28,2.82)+s(59.44,61.67);
 accents(t);
 U.rush.value=0;U.mosaic.value=0;
 // Keep lens effects off readable faces, signs and clues.
 for(const cut of [6.29,9.2,15.66666,21.54,28.51,31.42,34.86,37.63,39.99,41.65,51.46,57.84]){
   const d=Math.abs(t-cut);
   U.rush.value=Math.max(U.rush.value,.10*Math.exp(-d*d*74));
 }
 // Bias motion streaks toward the frame edge, ease off to read the rear display.
 if(t>4.6&&t<10.3)U.rush.value=Math.max(U.rush.value,key(
   [4.6,0],[5.5,.32],[6.4,.56],[7.05,.27],[7.51,.06],[8.05,.06],
   [8.28,.29],[8.77,.43],[9.2,.62],[9.7,.31],[10.3,0])[0]);
 if(k===0){
   if(t>57){
     cam=key([57.84,...bridge],[59.8,0,71,101,0,0,-3,43,0],[61.8,0,96,119,0,0,-4,45,0],[62.3,0,96,119,0,0,-4,45,0]);
   }else{
     // Radius in local metres from the Selamat Datang plinth.
     U.scan.value=t<3.64?key([0,0],[2.315,0],[2.45,95],[2.6,181],[2.8,353],
       [3,624],[3.12,793],[3.4,1065],[3.64,1810])[0]:0;
     cam=key([0,0,2650,1810,0,0,208,61,0],[2.42,0,1015,682,0,0,107,60,0],
       [2.8,0,778,560,0,0,68,59,0],[3.1,0,624,461,0,0,41,58,0],
       [3.55,0,160,178,0,2,-4,51,0],[3.96,0,96,119,0,0,-4,45,0],
       [4.55,0,67,52,0,18,-119,56,0],[5,-5,43,-136,-3,28,-501,62,-3],
       [5.51,0,27,-404,0,23,-816,68,-6],[6.29,-4,68,-894,0,19,-1322,72,11]);
   }
 }else if(k===1){
   cam=pursuit(t,tall,key);
 }else if(k===2){
   if(t<11.465){
     cam=key([9.2,1,6.67,51,0,1.16,2,68,-15],[9.55,0,2.16,27,0,1.31,-5,64,-5],
     [9.96,-.47,1.49,11.5,-1,1.52,-2,51,2],[10.45,-.37,1.50,7.28,-1.05,1.26,.4,39,0],[11.12,-.28,1.38,7,-.68,.87,1,37,0],[11.47,-.25,1.16,6.96,-.38,.48,1.25,36,0]);
   }else{
     cam=key([11.46,-.48,.32,4.17,-.47,.175,1.35,32,0],[12.29,-.32,.285,4.05,.01,.08,1.5,29,0],[13.13,-.15,.254,3.97,.24,.047,1.5,27,0],[15.67,-.11,.25,3.97,.25,.045,1.5,27,0]);
   }
 }else if(k===3){
   cam=key([15.666,22,193,100,36,0,60,50,0],[17.51,47,305,157,42,0,62,43,0],[20.65,69,326,143,61,0,31,43,0],[21.54,72,333,129,65,0,11,44,0]);
   U.sweep.value=t>15.66&&t<17.88?(t-15.66)*317:0;
   U.heat.value=.55*s(17.24,17.72)*(1-s(19.91,20.27))
 }else if(k===4){
   cam=key([21.54,-8,48,219,65,52,-2,47,0],[23.48,9,85,159,61,112,21,38,0],[24.9,26,103,113,58,112,21,27,0],[26.55,30,104,105,58,112,21,26,0],[27.54,36,104,105,57,111,21,27,0],[28.51,40,103,111,54,83,21,32,0]);
   U.wire.value=.33*s(23.36,23.81)*(1-s(27.45,28.31))
 }else if(k===5){
   cam=key([28.51,2.01,1.58,-6.73,2.55,2.33,-14,47,0],[29.88,2.13,1.57,-8.4,2.58,2.33,-14.2,44,0],[30.42,2.35,1.53,-10,3.11,1.86,-16.11,45,0],[31.1,2.95,1.56,-12.94,5.21,1.66,-17.99,46,0],[31.42,3.39,1.58,-14.44,5.21,1.62,-18,45,0]);
 }else if(k===6){
   const a=s(31.42,34.62);
   cam=[.096-.096*a,1.51+.009*Math.sin(a*13),3.78-a*1.45,-.43+.5*a,1.6+.11*a,-.81-a*3.8,42,0];
 }else if(k<10){
   const a=dt*(k===7?18:12);
   cam=[.026*Math.sin(t*11),-.61,-a,0,-.64,-a-10,k===9?54:52,0];
   U.rush.value=Math.max(U.rush.value,.034)
 }else {
   U.blackout.value=[46.55,46.69,46.83].reduce((a,j)=>a+s(j,j+.083)/3,0);
   if(t<51.46){
     cam=key([41.65,2.8,1.72,38,0,7,-28,43,0],[44.95,.36,1.64,35,0,7,-28,41,0],[48.8,.36,1.64,35,0,7,-28,41,0],[49.62,.31,2.33,29,0,4.09,-28.31,29,0],[51.46,.22,3.41,-12,.22,4.09,-26.18,18,0]);
   }else if(t<53.8){
     cam=key([51.46,1.04,1.32,-.43,.198,1.156,-.13,31,0],[52.45,.945,1.24,-.369,-.039,1.067,.24,34,0],[53.8,.79,1.19,-.26,-.178,1.078,.36,31,0]);
   }else if(t>=55.03&&t<55.434){
     cam=[-.146,.967,.321,-.101,.777,.013,29,0];
   }else{
     cam=key([53.8,.386,1.283,.817,-.149,.892,-.102,34,0],[55.44,.151,1.108,.49,-.145,.871,-.112,31,0],[56.16,-.04,1.026,.357,-.149,.884,-.137,30,0],[57.04,-.135,.98,.307,-.149,.882,-.137,29,0],[57.84,-.149,.939,.221,-.149,.882,-.137,29,0]);
   }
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
${grade}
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
 // Horizon occlusion over a metric neighbourhood. Reject depth discontinuities.
 float focusZ=depthAt(tex);
 if(focusZ>.05&&focusZ<15.&&intro<.01){
   float ao=0.;
   for(int i=0;i<6;i++){
     float angle=float(i)*1.04719755+.33;
     vec2 offset=vec2(cos(angle),sin(angle))*clamp(34./focusZ,2.5,13.)*(res.y/1080.)/res;
     float gap=focusZ-depthAt(tex+offset);
     ao+=smoothstep(.003,.065,gap)*(1.-smoothstep(.093,.35,gap));
   }
   c*=1.-.067*ao;
 }
 // Height-dependent atmospheric extinction sampled along exterior sightlines.
 if(rain>.5&&intro<.2){
   vec3 ray=orientation*vec3((tex*2.-1.)*lens.xy,-1.);
   float limit=min(focusZ,280.);
   float density=0.;
   for(int j=0;j<4;j++){
     vec3 pos=eye+ray*(float(j)+.5)*limit*.25;
     density+=exp(-max(pos.y,0.)*.023)*(.27+.34*cloud(pos.xz*.026+sec*.018));
   }
   c=mix(c,vec3(.18,.198,.249),1.-exp(-density*limit*.00113));
 }
 if(rush>.01){
   for(int i=1;i<12;i++){
    c+=texture2D(img,coord-d*float(i)*rush*.0135*smoothstep(.085,.57,length(d))).rgb;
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
 c+=.115*(c-textureLod(img,tex,1.).rgb);
 c=mix(vec3(dot(c,vec3(.27,.55,.18))),c,.976);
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
 // ACES fitted curve, with the authored display-space palette linearized first.
 vec3 lin=pow(max(c,vec3(0.)),vec3(2.2))*.94;
 vec3 filmic=clamp(lin*(2.51*lin+.03)/(lin*(2.43*lin+.59)+.14),0.,1.);
 c=mix(max(c,vec3(0.)),filmCurve(c),.78);
 c=pow(c,vec3(.939));
 c*=1.056-.75*r*r;
 c+=.007*(h(gl_FragCoord.xy+vec2(sec,0.))-.5);
 gl_FragColor=vec4(c,1.);
}`;
export function createFilm(renderer,enter,exit){
 const shadows=shadowRig(U,2048);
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
   // Offline mastering uses the actual drawing buffer, including the supersampled pass.
   const scale=window.masterDPR||Math.min(devicePixelRatio,1.5,Math.sqrt(2073600/(w*h)));
   const x=Math.round(w*scale),y=Math.round(h*scale);
   frameOut.setSize(x,y);mirror.setSize(Math.floor(x*(window.masterDPR?.85:.56)),Math.floor(y*(window.masterDPR?.85:.56)));U.res.value.set(x,y);
   camera.aspect=x/y;ui.size();hold=-1
 }
 function draw(t){
   if(!live||!data||!prepared||hold===t)return;
   hold=t;
   let {cam,k}=shot(t,camera.aspect<1);
   // Keep the first return visible on a portrait screen, too.
   if(U.scan.value>0)U.scan.value*=1-.44*clamp((1.42-camera.aspect)*1.2)*(1-ease((t-2.76)/.45));
   const set=build(k);
   set.animate?.(t);
   if(k===10&&set.room)set.room.visible=t>=51.46;
   U.keyDown.value=keyDrop(t);
   if(k===2||k===5||k===6||k===10)set.world.traverse(m=>m.userData.pose?.(t));
   sky.visible=k<5||k===10;
   if(previous!==set){
     previous=set;scene.clear();scene.add(sky,set.world);if(set.floor)scene.add(set.floor);
     for(const [i,s] of cache)if(i!==k&&i!==0&&i!==k+1&&!(i<=3&&i>k&&t<15.66666)){
       destroy(s);cache.delete(i)
     }
   }
   U.sec.value=U.clock.value=t;
   camera.position.set(...cam.slice(0,3));camera.lookAt(...cam.slice(3,6));
   camera.rotateZ(cam[7]*Math.PI/180);
   camera.near=k===10&&t>54?.005:k===2||k===5||k===6?.032:.17;
   if(k===5&&camera.aspect<1){
     const a=1-ease((t-29.88)/.68);
     camera.lookAt(lerp(cam[3],2.469,a),lerp(cam[4],2.39,a),lerp(cam[5],-14,a));
   }
   camera.fov=k===5&&camera.aspect<1?lerp(72,cam[6]*1.34,ease((t-30)/.6)):k===1?cam[6]:Math.min(108,cam[6]*(camera.aspect<1?(t>54&&t<57.84?1.31:1.34):1));camera.updateProjectionMatrix();
   if(t>57.05&&t<57.84){
     // End with the screen at the exact fit distance, including portrait mode.
     U.rush.value*=1-ease((t-57.05)/.34);
     const fit=Math.min(.124,.201/camera.aspect)/Math.tan(camera.fov*Math.PI/360);
     const d=ease((t-57.05)/.75);
     camera.position.lerp(new T.Vector3(-.149,.882+Math.sin(.157)*fit,-.137+Math.cos(.157)*fit),d);
     camera.lookAt(-.149,.882,-.137);
   }
   if(t>=51.46&&t<57.84)set.display?.(monitor,t);
   U.sunParams.value.x=0;
   if([2,5,6,10].includes(k)){
     const [center,span]=k===2?[[0,1,0],22]:k===5?[[3,1,-11],18]:k===6?[[0,1,1],8]:
       t<51.46?[[0,1,8],81]:[[0,.94,0],3.8];
     if(set.floor)set.floor.visible=false;
     shadows(renderer,scene,center,span,[.46,.74,.34]);
     if(set.floor)set.floor.visible=true
   }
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
                 k===3?data.sweepCount(t<15.66?0:t>17.88?705:U.sweep.value):0;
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
   if(still){draw(hold<0?T.MathUtils.clamp(Number(new URLSearchParams(location.search).get('frame'))/30,0,62.27):hold);return}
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
