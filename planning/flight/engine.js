import ridges from './ridges.json';
import {grove} from './canopy.js';
import {optics,shadowRig,grade} from './optics.js';
import {decode,geometry} from "./packet.js";
import * as T from "three";
import {gambir} from "./rail.js";
import {vertex,surface,sky} from "./look.js";

// Runs unmodified in a worker, or on the main thread for WebGL frame inspection.
export function engine(canvas,emit,limit){
const V=(...p)=>new T.Vector3(...p);
let renderer,scene,root,cam,id,site,train,job;
const cached=new Map();
const vars=optics(),shadows=shadowRig(vars,2048);
const skyline=new T.DataTexture(new Uint8Array(ridges),ridges.length/4,1);
skyline.wrapS=T.RepeatWrapping;skyline.magFilter=skyline.minFilter=T.LinearFilter;skyline.needsUpdate=true;
vars.ridge={value:skyline};
vars.reflected={value:null};vars.screenSize={value:new T.Vector2()};vars.mirrorPass={value:0};
const mirror=new T.WebGLRenderTarget(1,1,{minFilter:T.LinearMipMapLinearFilter,generateMipmaps:true});
const mirrorCam=new T.PerspectiveCamera();
mirrorCam.matrixAutoUpdate=false;mirrorCam.matrixWorldAutoUpdate=false;
const flip=new T.Matrix4().makeScale(1,1,-1).setPosition(0,0,.32);
let mirrorKey='',sunSite=null;
for(const key of ['clock','phase','extent','city','land','heat','base','lift'])vars[key]={value:0};
vars.center={value:new T.Vector2()};
const shader=new T.ShaderMaterial({uniforms:vars,vertexShader:vertex,fragmentShader:surface,side:T.DoubleSide});
const target=new T.WebGLRenderTarget(16,16,{depthBuffer:true,samples:0,minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true});
target.texture.generateMipmaps=true;target.depthTexture=new T.DepthTexture(16,16,T.UnsignedIntType);
const fx=new T.Scene(),flat=new T.OrthographicCamera(-1,1,1,-1,0,1);
const post=new T.ShaderMaterial({uniforms:{fxOn:vars.fxOn,depthTex:{value:target.depthTexture},range:{value:new T.Vector2()},screenSize:vars.screenSize,
   rays:{value:new T.Matrix3()},eye:{value:new T.Vector3()},lens:{value:new T.Vector2()},city:vars.city,img:{value:target.texture},rain:{value:0},sec:{value:0}},vertexShader:`
 varying vec2 at;void main(){at=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`
 ${grade}
 varying vec2 at;uniform sampler2D img,depthTex;
 uniform float sec,rain,fxOn[12],city;
 uniform vec2 range,screenSize,lens;
 uniform mat3 rays;uniform vec3 eye;
 float depth(vec2 uv){
   float z=texture2D(depthTex,uv).x;
   return range.x/(1.-z*(1.-range.x/range.y));
 }
 float hash(vec2 x){return fract(52.982*fract(dot(x,vec2(.06711056,.00583715))));}
 void main(){
 vec2 s=at-.5;
 vec3 c=texture2D(img,at).rgb;
 float z=depth(at);
 if(fxOn[3]>.5 && z<1400.){
   float ao=0.;
   float R=clamp(screenSize.y*1.8/z,4.,38.);
   for(int j=0;j<10;j++){
     float a=2.39996*float(j);
     vec2 uv=at+vec2(cos(a),sin(a))*(.24+.076*float(j))*R/screenSize;
     float gap=(z-depth(uv))/max(z*.025,.18);
     ao+=smoothstep(.043,.41,gap)*(1.-smoothstep(1.,2.5,gap));
   }
   c*=1.-.066*ao;
 }
 if(fxOn[9]>.5){
   vec3 ray=rays*vec3((at*2.-1.)*lens,-1.);
   float limit=min(z,1600.);
   float d=0.;
   for(int i=0;i<6;i++){
     vec3 pos=eye+ray*(float(i)+.5)*limit/6.;
     d+=exp(-max(pos.z,0.)*.021)*(.72+.26*sin(.014*pos.x+.024*pos.y-.06*sec));
   }
   float extinction=1.-exp(-d*.000085*limit);
   vec3 fog=mix(vec3(.43,.363,.348),vec3(.156,.135,.185),city);
   c=mix(c,fog,extinction);
 }
 vec3 bloom=textureLod(img,at,3.).rgb*.65+textureLod(img,at,5.).rgb*.35;
 if(fxOn[10]>.5){
   c+=max(bloom-.201,vec3(0.))*.396;
   c+=max(textureLod(img,at,2.).rgb-.426,vec3(0.))*.33;
   c+=max(textureLod(img,at,6.).rgb-.21,vec3(0.))*.18;
 }
 c+=.14*(c-textureLod(img,at,1.).rgb);
 c=max(c,vec3(0.));
 c*=mix(.793,.87,city);
 c=mix(c,filmCurve(c),.63*fxOn[11]);
 c=mix(c,vec3(dot(c,vec3(.25,.66,.09))),.113);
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
 c+=.006*(hash(gl_FragCoord.xy)-.5);
 gl_FragColor=vec4(c,1.);
 }`});
fx.add(new T.Mesh(new T.PlaneGeometry(2,2),post));
function resize({w,h,d}){
 mirrorKey='';
 const cap=renderer.capabilities.maxTextureSize;
 d=Math.min(d,cap/Math.max(w,h));
 const mw=Math.min(1280,Math.round(w*d*.6));
 mirror.setSize(mw,Math.max(1,Math.round(mw*h/w)));
 vars.screenSize.value.set(Math.round(w*d),Math.round(h*d));
 renderer.setPixelRatio(d);renderer.setSize(w,h,false);target.setSize(Math.round(w*d),Math.round(h*d));cam.aspect=w/h;cam.updateProjectionMatrix();
}
function init(){
 renderer=new T.WebGLRenderer({canvas,alpha:false,powerPreference:'high-performance'});
 scene=new T.Scene();
 cam=new T.PerspectiveCamera(45,1,.25,6000);cam.up.set(0,0,1);
 const dome=new T.Mesh(new T.BoxGeometry(2,2,2),new T.ShaderMaterial({uniforms:vars,side:T.BackSide,depthWrite:false,depthTest:false,
 vertexShader:'varying vec3 dir;void main(){dir=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}',fragmentShader:sky}));
 dome.frustumCulled=false;dome.renderOrder=-100;scene.add(dome);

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
 if(meta.trees)grove(a,new Float32Array(data,offset+meta.trees[0],3*meta.trees[1]),shader);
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

async function load({slug,serial,url,encoded,params}){
 job?.abort();
 const token=job=new AbortController();
 let obj=cached.get(slug);
 try{
   if(!obj){
     if(!encoded){
       const res=await fetch(url,{signal:token.signal});
       if(!res.ok)throw Error('Model fetch '+res.status);
       const text=await res.text(),prefix='window.scenePacket("'+slug+'","';
       if(!text.startsWith(prefix))throw Error('Model header');
       encoded=text.slice(prefix.length,text.indexOf('"',prefix.length))
     }
     obj=await model(slug,encoded);
   }
   if(token.signal.aborted){if(!cached.has(slug))dispose(obj);return}
   if(root)scene.remove(root);
   cached.delete(slug);cached.set(slug,obj);
   if(cached.size>limit){
     const oldest=cached.keys().next().value;
     dispose(cached.get(oldest));cached.delete(oldest)
   }
   root=obj;scene.add(obj);id=slug;site=params;train=root.userData.rail;
 vars.extent.value=site[4];vars.base.value=site[5];vars.lift.value=site[6];
 vars.center.value.set(site[8][3],site[8][4]);vars.city.value=+(id==='monas');
 vars.land.value=+(id==='borobudur');

   emit({type:'loaded',slug,serial,cache:[...cached.keys()]})
 }catch(e){
   if(!token.signal.aborted)emit({type:'error',serial,message:String(e)})
 }
}
function draw({serial,slug,phase,t,lit,heat,rain,railView,view,enabled}){
 if(id!==slug){emit({type:'stale',serial});return}
 let orb=view;
 vars.phase.value=phase>=1?2:phase*1.95;
 vars.clock.value=t;
 vars.heat.value=heat;
 post.uniforms.sec.value=t;post.uniforms.rain.value=rain;
 if(train){
   train.group.visible=phase>=.5&&!lit;
   const camera= train.set(t,railView);
   if(camera){
     train.group.visible=true;
     orb=unpack(camera);
   }
 }
 if(enabled)vars.fxOn.value.set(enabled);
 pose(orb);
 if(railView){cam.near=.055;cam.fov=railView==='inside'?76:(cam.aspect<1?76:58);cam.updateProjectionMatrix()}
 cam.updateMatrixWorld(true);
 if(sunSite!==root&&phase>=1){
   shadows(renderer,scene,[0,0,0],id==='monas'?804:179,[-.44,-.6,.58]);
   sunSite=root;
 }
 if(id==='monas'&&vars.fxOn.value[6]>.5&&phase>=1&&!railView){
   // Reflect the camera across the park's .16 m pool plane. The same
   // camera transform can be reused as waves animate on a stationary view.
   const key=orb.map(x=>x.toFixed(4)).join()+':'+heat.toFixed(2)+':'+enabled;
   if(key!==mirrorKey){
     mirrorKey=key;
     mirrorCam.projectionMatrix.copy(cam.projectionMatrix);
     mirrorCam.matrixWorld.multiplyMatrices(flip,cam.matrixWorld);
     mirrorCam.matrixWorldInverse.copy(mirrorCam.matrixWorld).invert();
     vars.mirrorPass.value=1;vars.reflected.value=null;
     renderer.setRenderTarget(mirror);renderer.render(scene,mirrorCam);
     vars.mirrorPass.value=0;
   }
   vars.reflected.value=mirror.texture
 }else {vars.reflected.value=null;mirrorKey=''}
 const q=post.uniforms;
 q.range.value.set(cam.near,cam.far);
 const l=Math.tan(cam.fov*Math.PI/360);
 q.lens.value.set(l*cam.aspect,l);
 q.eye.value.copy(cam.position);q.rays.value.setFromMatrix4(cam.matrixWorld);
 renderer.setRenderTarget(target);renderer.render(scene,cam);
 renderer.setRenderTarget(null);renderer.render(fx,flat);

 if(renderer.getContext().isContextLost())throw Error('WebGL context lost');
 emit({type:'drawn',size:target.width+' × '+target.height,mask:enabled?.join(''),serial,slug,railView,orb:railView?orb:null})
}
init();
function dispatch(message){
 if(message.type==='resize')resize(message);
 else if(message.type==='load')load(message);
 else if(message.type==='draw')draw(message)
}
return {dispatch,renderer}
}
