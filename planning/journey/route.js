import * as T from 'three';
import {unpackPacket} from '../flight/unpack.js';
import {decode} from '../flight/packet.js';
import {grade} from '../flight/optics.js';
const DEG=Math.PI/180;
const V=(...a)=>new T.Vector3(...a),clip=t=>Math.max(0,Math.min(1,t));
const ease=t=>t*t*(3-2*t);
const ramp=(a,b,t)=>ease(clip((t-a)/(b-a)));
const lerp=(a,b,t)=>a+(b-a)*t;
const merc=y=>Math.asinh(Math.tan(DEG*y)),xScale=806.40/7.30;
const point=(lon,lat,z=0)=>V((lon-108.53)*xScale,(merc(lat)-.5*(merc(-9.28)+merc(-4.92)))*xScale/DEG,z);
const box=[806.4,(merc(-4.92)-merc(-9.28))*xScale/DEG];
const A=[106.82715,-6.17539],B=[110.20382,-7.60794];
const xyz=([x,y])=>V(Math.cos(y*DEG)*Math.cos(x*DEG),Math.cos(y*DEG)*Math.sin(x*DEG),Math.sin(y*DEG));
const a=xyz(A),b=xyz(B),angle=a.angleTo(b),km=angle*6371.0088;
function geographic(t){
 const p=a.clone().multiplyScalar(Math.sin((1-t)*angle)).addScaledVector(b,Math.sin(t*angle)).normalize();
 return [Math.atan2(p.y,p.x)/DEG,Math.asin(p.z)/DEG];
}
function along(t){return point(...geographic(t),lerp(.62,3.15,t)+Math.sin(t*Math.PI)*34)}
const landVertex=`
 uniform sampler2D terrain;
 varying vec2 st;varying vec3 wp;
 void main(){
  st=vec2(uv.x,1.-uv.y);
  float z=texture2D(terrain,st).r;
  wp=vec3(position.xy,z*z*19.);
  gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
 }`;
const landShade=`
 varying vec2 st;varying vec3 wp;uniform sampler2D terrain;
 uniform float time,day;uniform vec2 size;uniform vec3 pin;
 float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
 float band(float x,float w){return (1.-smoothstep(w,w+fwidth(x),abs(fract(x+.5)-.5)))*(1.-smoothstep(.21,.61,fwidth(x)));}
 void main(){
   vec4 tex=texture2D(terrain,st);
   vec2 px=vec2(1./2658.,1./1600.);
   vec4 h=vec4(texture2D(terrain,st-px*vec2(1,0)).r,texture2D(terrain,st+px*vec2(1,0)).r,
                texture2D(terrain,st-px*vec2(0,1)).r,texture2D(terrain,st+px*vec2(0,1)).r);
   h=h*h*22.;
   vec3 N=normalize(vec3(h.x-h.y,h.w-h.z,.61));
   vec3 V=normalize(cameraPosition-wp);
   vec3 L=normalize(vec3(-.64,-.27,.51));
   float key=max(0.,dot(N,L));
   float rim=pow(clamp(1.-dot(N,V),0.,1.),3.);
   float height=tex.r*tex.r;
   float contour=band(height*25.,.013);
   float occ=.32+.93*tex.b;
   float land=smoothstep(.52,.96,tex.a);
   float shore=exp(-abs(tex.a-.505)*18.);
   vec3 base=mix(vec3(.024,.063,.091),vec3(.055,.207,.187),key);
   base=mix(base,vec3(.249,.239,.196),smoothstep(.03,.41,height));
   base+=vec3(.67,.50,.32)*pow(key,4.)*(.24+height);
   base+=(vec3(.079,.113,.132)*contour+vec3(.196,.23,.286)*rim);
   base*=occ;
   float grid=band(wp.x/25.,.0007)+band(wp.y/25.,.0007);
   float cap=band(wp.x/5.,.002)*band(wp.y/5.,.002);
   vec2 dots=wp.xy*7.;
   vec2 footprint=fwidth(dots);
   float small=mix(hash(floor(dots)),.723, smoothstep(.5,1.8,max(footprint.x,footprint.y)));
   float lamps=smoothstep(.46,.96,tex.g)*(.043+.96*pow(small,6.))*(1.-.90*day);
   base+=mix(vec3(.93,.32,.047),vec3(1.,.91,.483),small)*lamps*.83;
   base=mix(base,base*vec3(1.04,1.23,.92)+vec3(.083,.054,.032)*(.28+key),day);
   vec3 sea=vec3(.012,.029,.055)+vec3(.01,.066,.103)*tex.a;
   sea+=vec3(.018,.047,.043)*band(tex.a*8.,.02);
   vec3 c=mix(sea,base,land);
   c+=vec3(.12,.57,.56)*shore;
   c+=vec3(.04,.104,.121)*(grid*.48+.87*cap);
   float d=length(pin.xy-wp.xy);
   c+=vec3(.77,.284,.023)*exp(-d*.068)*(.07+.19*key);
   float a=length(wp-cameraPosition);
   vec3 haze=mix(vec3(.039,.056,.104),vec3(.27,.182,.141),day);
   c=mix(c,haze,1.-exp(-a*.0008));
   vec2 edge=min(st,1.-st);
   c*=smoothstep(.0,.093,min(edge.x,edge.y));
   gl_FragColor=vec4(c,1.);
 }`;
const markerVertex=`
 attribute vec4 pigment; varying vec3 wp;varying vec4 colorId;
 void main(){
   wp=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
   colorId=pigment;
   gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
 }`;
const markerShade=`
 varying vec3 wp;varying vec4 colorId;
 void main(){
   vec3 n=normalize(cross(dFdx(wp),dFdy(wp)));
   float d=max(0.,dot(n,normalize(vec3(-.59,-.4,.78))));
   float f=pow(1.-abs(dot(n,normalize(cameraPosition-wp))),3.);
   vec3 c=mix(vec3(.115,.127,.19),vec3(.72,.605,.422),d)*(.86+.31*colorId.r/255.);
   c+=f*vec3(.16,.14,.105);
   if(colorId.a>14.5)c=vec3(1.58,1.06,.144);
   gl_FragColor=vec4(c,1.);
 }`;
async function model(slug){
 const payload=await (await fetch('/flight/models/'+slug+'.js')).text();
 const data=await unpackPacket(payload.split('"')[3],i=>slug==='monas'?(i>=1&&i<=3):i<=8);
 const material=new T.ShaderMaterial({vertexShader:markerVertex,fragmentShader:markerShade,side:T.DoubleSide});
 const {a}=await decode(data,material);
 return a
}
export async function init(canvas,width,height){
 const portrait=height>width,R=width/height,scene=new T.Scene(),cam=new T.PerspectiveCamera(42,R,.01,3300);cam.up.set(0,0,1);
 const gl=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
 gl.setSize(width,height,false);gl.setClearColor(0x060914);
 const [monas,boro,field]=await Promise.all([model('monas'),model('borobudur'),fetch('/java.dat').then(r=>r.arrayBuffer()),document.fonts.load('900 32px Montserrat')]);
 const tex=new T.DataTexture(new Uint8Array(field),2658,1600);
 tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipMapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;
 const un={time:{value:0},day:{value:0},terrain:{value:tex},pin:{value:along(0)}};
 const land=new T.Mesh(new T.PlaneGeometry(...box,1040,630),new T.ShaderMaterial({vertexShader:landVertex,fragmentShader:landShade,uniforms:un}));
 scene.add(land,monas,boro);
 monas.position.copy(along(0));monas.position.z+=.8;boro.position.copy(along(1));
 const curve=new T.CatmullRomCurve3(Array.from({length:161},(_,i)=>along(i/160)));
 const radii=[.33,1.35,2.8];
 const trail=radii.map((r,i)=>{
   const tube=new T.TubeGeometry(curve,600,r,6,false);
   const m=new T.Mesh(tube,new T.MeshBasicMaterial({color:0xffd036,transparent:true,depthWrite:false,opacity:[1,.19,.063][i],blending:T.AdditiveBlending}));
   scene.add(m);return m
 });
 const target=new T.WebGLRenderTarget(width,height,{minFilter:T.LinearMipMapLinearFilter,generateMipmaps:true,samples:2});
 const post=new T.Scene(),flat=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const lens={img:{value:target.texture},speed:{value:0},day:un.day};
 post.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
   uniforms:lens,vertexShader:'varying vec2 tex;void main(){tex=uv;gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:grade+`
   varying vec2 tex;uniform sampler2D img;uniform float speed,day;
   void main(){
     vec2 p=tex-.5;
     vec3 c=texture2D(img,tex).rgb;
     for(int i=1;i<6;i++)c+=texture2D(img,tex+p*speed*float(i)*.0045*length(p)).rgb;
     c/=6.;
     vec3 haze=textureLod(img,tex,4.).rgb;
     c+=.27*max(vec3(0.),haze-.28);
     c+=.22*max(vec3(0.),textureLod(img,tex,2.).rgb-.55);
     c=mix(c,filmCurve(c),.65);
     c+=vec3(.035,.019,.009)*day;
     gl_FragColor=vec4(c*(1.08-.93*dot(p,p)),1.);
   }` })));
 const ctx=canvas.getContext('2d',{alpha:false}),scale=width/(portrait?810:1440),W=width/scale,H=height/scale;
 ctx.setTransform(scale,0,0,scale,0,0);
 const yellow='#ffd137',white='#fffdf6';
 function txt(str,x,y,sz,c=white,align='left',weight=750,tracking=0){
   ctx.fillStyle=c;ctx.textAlign=align;ctx.font=weight+' '+sz+'px Montserrat, Arial';
   ctx.letterSpacing=tracking+'px';ctx.fillText(str,x,y);ctx.letterSpacing='0px'
 }
 function pos(v){
    const ndc=v.clone().project(cam);return [(ndc.x+1)*W/2,(1-ndc.y)*H/2]
 }
 function ring(x,y,r,color,line=1,fill=false){
   ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.strokeStyle=ctx.fillStyle=color;ctx.lineWidth=line;
   if(fill)ctx.fill();else ctx.stroke()
 }
 function label(obj,name,visible,offset,align){
   if(visible<.005)return;
   const [x,y]=pos(obj.position);
   ctx.save();ctx.globalAlpha=visible;
   ctx.shadowColor='#000';ctx.shadowBlur=11*scale;
   ring(x,y,9,yellow,1.5);ring(x,y,16,'#ffcd3b80');
   ctx.beginPath();ctx.moveTo(x,y+15);ctx.lineTo(x,y+offset-12);ctx.lineWidth=1;ctx.strokeStyle=yellow;ctx.stroke();
   txt(name,Math.max(114,Math.min(W-114,x)),y+offset+12,portrait?25:21,white,align,850,1.4);
   ctx.restore()
 }
 function draw(frame){
   const t=frame/60,s=(x,y)=>ramp(x,y,t),D=s(1.2,5.55),arr=s(9.78,14.17);
   const progress=s(3.34,10.77),pin=curve.getPointAt(progress);
   const heading=(portrait?42:0)*DEG;
   const look=along(.49*D+.51*arr);
   look.z=lerp(11,1,D)+arr*4.8;
   const bearing=lerp(-.27,heading,D)+arr*(.39-heading);
   // Independent 36 mm sensor fit, field of view and camera radius.
   const mm=34-10*D+14*arr;
   cam.fov=2*Math.atan((portrait?36:20.25)/(2*mm))/DEG;
   const range=lerp(lerp(75,portrait?570:468,D),portrait?142:147,arr);
   const elevation=lerp(.51,1.14,D)-.69*arr;
   cam.position.set(look.x+Math.sin(bearing)*range*Math.cos(elevation),look.y-Math.cos(bearing)*range*Math.cos(elevation),look.z+range*Math.sin(elevation));
   cam.lookAt(look);cam.updateProjectionMatrix();cam.updateMatrixWorld();
   monas.scale.setScalar(.156-.061*D);boro.scale.setScalar(.073+.32*arr);
   un.time.value=t;un.day.value=s(7.1,13.86);un.pin.value.copy(pin);
   lens.speed.value=Math.sin(D*Math.PI)+Math.sin(arr*Math.PI);
   const reveal=progress;
   for(const l of trail)l.geometry.setDrawRange(0,Math.floor(600*reveal)*36);
   gl.setRenderTarget(target);gl.render(scene,cam);gl.setRenderTarget(null);gl.render(post,flat);
   ctx.drawImage(gl.domElement,0,0,W,H);
   const both=s(4.61,5.39)*(1-s(9.64,10.45));
   // The travelling light is projected from the 3D flight, not a screen tween.
   label(monas,'JAKARTA',both,portrait?62:44,'center');
   label(boro,'BOROBUDUR',both,44,'center');
   ctx.save();ctx.globalAlpha=s(2.74,3.45)*(1-s(10.77,11.25));
   const [x,y]=pos(pin);
   let halo=ctx.createRadialGradient(x,y,0,x,y,46);
   halo.addColorStop(0,'#ffed7ee8');halo.addColorStop(.21,'#ffc4008e');halo.addColorStop(1,'#ffb60000');
   ctx.fillStyle=halo;ctx.fillRect(x-46,y-46,92,92);
   ring(x,y,4.3,'white',1,true);ring(x,y,12+14*((t*1.8)%1),yellow,1.2);
   ctx.restore();
   ctx.save();ctx.shadowColor='#060718';ctx.shadowBlur=9*scale;
   const shade=ctx.createLinearGradient(0,H*.63,0,H);
   shade.addColorStop(0,'rgba(0,5,17,0)');shade.addColorStop(1,'rgba(0,5,17,.67)');
   ctx.fillStyle=shade;ctx.fillRect(0,H*.63,W,H*.37);
   const pad=portrait?40:57;
   const labelY=portrait?H*.736:H-162;
   ctx.globalAlpha=s(.13,.63)*(1-s(2.53,3.65));
   txt('01    /    MERDEKA SQUARE',pad,labelY,15,yellow,'left',770,2);
   txt('JAKARTA',pad,labelY+76,83,white,'left',930,-4);
   ctx.globalAlpha=s(3.6,4.96)*(1-s(10.93,11.48));
   txt('JAVA    /    INDONESIA',pad,portrait?173:130,17,yellow,'left',770,2);
   // The camera turns on narrow screens. Project geographic north with it.
   const nx=W-pad-22,ny=portrait?171:112;
   ctx.save();ctx.translate(nx,ny);
   const north=pos(look.clone().add(V(0,10,0)));
   ctx.rotate(Math.atan2(north[1]-H/2,north[0]-W/2)+Math.PI/2);
   ctx.beginPath();ctx.moveTo(0,-15);ctx.lineTo(-6,9);ctx.lineTo(0,5);ctx.lineTo(6,9);ctx.closePath();ctx.fillStyle=yellow;ctx.fill();
   ring(0,0,23,'#fffded70',1);txt('N',0,-31,13,white,'center');
   ctx.restore();
   const distance=Math.round(km*progress);
   txt(String(distance).padStart(3,'0')+' KM',pad,H-96,44,white,'left',890,-1.5);
   txt('GEODESIC DISTANCE',pad,H-71,12,yellow,'left',750,1.9);
   const [lon,lat]=geographic(progress);
   txt(Math.abs(lat).toFixed(4)+'° S',W-pad,H-97,18,white,'right',620);
   txt(lon.toFixed(4)+'° E',W-pad,H-71,18,white,'right',620);
   ctx.globalAlpha=s(11,12.4)*(1-s(14.63,15));
   txt('02    /    CENTRAL JAVA',pad,labelY,15,yellow,'left',770,2);
   txt('BOROBUDUR',pad,labelY+76,portrait?74:83,white,'left',930,-3.7);
   ctx.restore();
   ctx.fillStyle='rgba(7,8,17,'+Math.max(1-s(0,.41),s(14.6,15))+')';ctx.fillRect(0,0,W,H)
 }
 return draw
}
