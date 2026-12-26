import * as T from 'three';
import {U,set,pick,rand} from './studio.js';
import encoded from './blocks.js';
export async function districts(){
 const b=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
 return JSON.parse(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).text())
}
const blue=[0x18253d,0x252d40,0x192136,0x181f32,0x273044,0x202c3b];
const amber=0xffab61;
function sparkles(world){
 const pos=[],col=[],dirs=[];
 function point(x,y,z,type=0,size=1,dx=0,dz=0){
   pos.push(x,y,z);col.push(type,size);dirs.push(dx,dz)
 }
 function bake(){
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('colour',new T.Float32BufferAttribute(col,2));
   g.setAttribute('travel',new T.Float32BufferAttribute(dirs,2));
   const mat=new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`
    attribute vec2 colour,travel;varying float k,a;uniform float sec,scan,blackout,heat;
    void main(){
      vec3 p=position;k=colour.x;
      if(length(travel)>.1){float t=fract(sec*14./length(travel)+float(gl_VertexID)*.8673);p.xz+=travel*(k==2.?1.-t:t);}
      vec4 v=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*v;gl_PointSize=clamp(2600.*colour.y/max(2.,-v.z),2.3,80.);
      a=colour.y*(1.-blackout)*(scan<=0.?1.:smoothstep(0.,33.,scan-length(p.xz)));
      if(k==4.)a*=.45+.54*sin(sec*3.+p.x);
      if(heat>0.)a*=.1;
    }`,fragmentShader:`
     varying float k,a;void main(){
       vec2 pt=gl_PointCoord-.5;float d=length(pt)*2.;
       vec3 light=k==4.||k==2.?vec3(1.,.082,.018):k==1.?vec3(.84,.93,1.):vec3(1.,.54,.22);
       gl_FragColor=vec4(light,a*(.44*exp(-3.9*d)+1.46*exp(-55.*d*d)));
     }`});
   const points=new T.Points(g,mat);points.frustumCulled=false;world.add(points);
 }
 return {point,bake}
}
function streets(stage,lights,roads,mode){
 const xyz=[],widths=[];
 for(const [w,pts] of roads){
   for(let i=1;i<pts.length;i++){
     const [x,z]=pts[i-1],[x1,z1]=pts[i],dx=x1-x,dz=z1-z,d=Math.hypot(dx,dz);
     if(d<.9)continue;
     const u=dz/d,v=-dx/d;
     for(const [a,b] of [[0,-1],[1,-1],[0,1],[1,-1],[1,1],[0,1]]){
       xyz.push(x+dx*a+u*w*b*1.28,.19,z+dz*a+v*w*b*1.28);
       widths.push(b,w);
     }
     for(let t=0;t<d;t+=w>=10?12:19){
       const h=rand()<.5?-1:1;
       lights.point(x+t*dx/d+u*w*.38*h,1.43,z+t*dz/d+v*w*.38*h,0,w>=10?.74:.45);
       if(w>8&&d>9)lights.point(x+u*h*2,.8,z+v*h*2,h>0?1:2,.93,dx,dz)
     }
   }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('edges',new T.Float32BufferAttribute(widths,2));
 stage.world.add(new T.Mesh(g,new T.ShaderMaterial({uniforms:U,side:T.DoubleSide,blending:T.AdditiveBlending,transparent:true,depthWrite:false,
 vertexShader:`attribute vec2 edges;varying vec2 st,p;void main(){st=edges;p=position.xz;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 st,p;uniform float heat,blackout,scan;
 void main(){
   if(scan>0.&&length(p)>scan)discard;
   float a=abs(st.x);
   float noise=fract(sin(dot(floor(p*2.),vec2(13.183,83.124)))*312.3);
   float dens=(.32+.7*min(st.y/14.,1.))*(.6+.4*noise);
   vec3 color=vec3(.45,.33,.24)*(.46+noise*.64)*exp(-a*3.)*dens;
   vec3 hot=mix(vec3(.95,.12,.79),vec3(1.,.95,.58),dens*dens);
   gl_FragColor=vec4(mix(color,hot*pow(1.-a,1.15)*min(.95,dens*1.54),heat),1.-blackout);
 }`})))
}
function road(s,l,x,z,len,elevated=false){
 const {box,cyl}=s;
 box(x,-.04,z,57,.35,len,0x141523,9);
 for(let i=-len/2;i<len/2;i+=14){
   for(const side of [-1,1]){
     const dx=x+side*17;
     cyl(dx,5,z+i,.11,10,0x525361);
     box(dx-side*1.2,10,z+i,2.5,.09,.13,0x58565e);
     l.point(dx-side*2.3,9.88,z+i,0,.82);
     for(let j=1;j<4;j++){
       const px=x+side*(4.1+j*3.6);
       box(px,.18,z+i,.13,.04,6,0x8d7c65,9);
       const carz=z+i+rand()*8;
       if(!elevated&&Math.abs(carz)<50&&x===0)continue;
       const cx=px-1.63*side,coat=pick(blue);
       box(cx,.59,carz,1.85,.755,4.42,coat,2);
       box(cx,1.071,carz,1.639,.599,2.887,0x272631,7);
       box(cx,1.414,carz,1.62,.116,2.22,coat,2);
       for(const v of [-1,1]){
          box(cx+v*.624,.724,carz+side*2.223,.41,.126,.06,0xffedce,1);
          box(cx+v*.624,.719,carz-side*2.223,.43,.126,.06,0xff2f26,1)
       }
       for(const a of [-1,1])l.point(px-1.63*side+a*.62,.81,carz+2.31,side===1?1:2,1.13);
     }
   }
   if(elevated){
     box(x,6,z+i,2,12,2.1,0x464959);
     box(x,11,z+i,8.2,2,2.1,0x424454);
     box(x,13,z+i,10.36,1.2,14.07,0x6b6a71,2);
     for(let j=-7;j<7;j+=.78)box(x,13.62,z+i+j,8,.14,.21,0x424451);
     for(const a of [-1,1]){
       box(x+a*5,14.4,z+i,.33,1.49,14.04,0x52596b);
       for(const sign of [-1,1])box(x+a*2.18+.5335*sign,13.76,z+i,.105,.15,14.04,0x939ba1,2);
       box(x+a*4.85,15.2,z+i,.15,.08,14,0x727686,1);
     }
   }
 }
}
function tower(s,l,x,z,w,d,h,urban){
 const {box,cyl}=s;
 box(x,h/2,z,w,h,d,pick(blue),8);
 box(x,h+2,z,w*.9,4,d*.87,0x232637,8);
 for(let i=0;i<5;i++)box(x+(rand()-.5)*w*.65,h+5,z+(rand()-.5)*d*.5,w*.17,2+rand()*6,d*.17,0x454452);
 for(const a of [-1,1])for(const b of [-1,1]){
   box(x+w*.5*a,h/2,z+d*.5*b,.39,h,.38,0x8a97b1,2);
   l.point(x+w*.5*a,h+1,z+d*.5*b,4,2);
 }
 if(urban){
   for(let i=1;i<h/3.62;i++){
      box(x,i*3.62,z,w+.25,.112,d+.25,0x778797,2);
   }
   for(const a of [-1,1]){
      for(let j=-4;j<=4;j++){
        box(x+j*w*.103,h*.5,z+a*d*.503,.279,h,.26,0x35465d,2);
        box(x+a*w*.502,h*.5,z+j*d*.103,.267,h,.28,0x34435c,2);
      }
      for(let f=-1;f<=1;f++)box(x+a*w*.502,h*.825,z+f*d*.425,.2,h*.35,.22,0x648491,1);
   }
   box(x,h-4.5,z,w+.35,.318,d+.32,0xffcc83,1)
 }
 if(urban)for(let j=0;j<2;j++){
   const y=h-j*1.02;
   box(x,y,z,w+.24,.135,d+.25,0x666985,1)
 }
 cyl(x,h+10,z,.38,18,0x46424e);l.point(x,h+19,z,4,1.55)
}
// Six linked cars. The camera and the carriage lights converge near Blok M.
function elevatedTrain(s) {
 const train=set('northbound');
 const {box,cyl}=train;
 for(let car=0;car<6;car++){
   const z=-car*20.2, blue=0x2559a3;
   const put=(x,y,u,w,h,d,c,k=5)=>box(x+2.18,y,z+u,w,h,d,c,k);
   put(0,15.83,0,2.93,3.09,19.73,0xe7ebe9);
   put(0,17.44,0,2.77,.16,19.44,0xb9c5cc,2);
   put(0,14.69,0,2.96,.46,19.72,blue);
   for(const side of [-1,1]){
     put(1.48*side,16.18,0,.075,1.17,19.68,0x202633,7);
     for(let j=-6;j<=6;j++){
       const d=j*1.47;
       put(1.521*side,16.19,d,.039,.95,1.17,0xffedc5,1);
       put(1.551*side,15.96,d,.03,.39,.29,0x17273a);
     }
     for(let j of [-7.4,-2.5,2.5,7.4]){
       put(1.54*side,15.76,j,.071,2.49,1.58,0xadb7c3);
       for(const dz of [-.36,.36])put(1.59*side,16.17,j+dz,.04,1.01,.568,0x293e56,7);
       put(1.59*side,15.79,j,.036,2.44,.024,0x222b30);
     }
     for(let a of [-7.2,7.2])put(1.01*side,14.07,a,.673,.45,2.3,0x262530);
     put(1.15*side,17.54,0,.105,.12,19.48,0x97a1ae,2);
   }
   for(let n of [-4.5,4.5]){
     put(0,17.67,n,1.59,.32,4.08,0x7d858c);
     for(let q=-6;q<=6;q++)put(0,17.85,n+q*.26,1.36,.04,.14,0x434954);
   }
   if(car!==0)put(0,15.97,10.1,2.73,2.74,.47,0x191e23);
 }
 box(2.18,16.12,9.87,2.71,1.75,.221,0x111928,7);
 box(2.18,15.03,9.88,2.879,.76,.228,0x234fa7,5);
 for(let k of [-1,1])box(2.18+k*.941,15.128,10.03,.48,.19,.094,0xffefcd,1);
 const {world}=train.finish();s.world.add(world);
 return t=>{world.position.z=-155+(t-6.29)*17}
}

// The two waving figures share one plinth. Their scale is measured to the upraised hand.
function welcome(s,l){
 const {oval,cyl,beam,box}=s;
 cyl(0,.98,0,31,.35,0x233a46,7);
 for(let i=0;i<96;i++){
   const a=i*Math.PI/48;
   const r=23.2;
   const h=1.7+1.1*Math.max(0,Math.cos(a*6));
   beam([Math.cos(a)*r,1.12,Math.sin(a)*r],[Math.cos(a)*(r-1),h+1,Math.sin(a)*(r-1)],.089,0xb4d4eb,1);
   l.point(Math.cos(a)*r,1.24,Math.sin(a)*r,1,.51);
 }
 for(let i=0;i<4;i++)box(0,1.31+i*.53,0,12-i*1.44,.53,9-i,0x847260,2);
 for(let x of [-1.8,1.8])box(x,11.46,0,1.65,18,2.1,0xc29d72,1);
 box(0,20.65,0,6.82,1.2,3.61,0xfab876,1);
 for(const k of [-1,1]){
   const bronze=0xb57d4c,x=k*.84;
   oval(x,24.74,0,1.32,2.24,.882,bronze,2);
   oval(x,26.21,.13,.82,1.01,.87,bronze,2);
   beam([x,25.65,.08],[x,26.12,.12],.242,bronze);
   for(const j of [-1,1]){
     beam([x+.26*j,24.42,0],[x+.47*j,22.61,.38*j],.233,bronze,2);
     beam([x+.47*j,22.61,.38*j],[x+.55*j,21.28,.56*j],.18,bronze,2);
   }
   beam([x,25.36,.05],[k*1.981,26.45,.35],.213,bronze,2);
   beam([k*1.981,26.45,.35],[k*2.5,28.03,.5],.159,bronze,2);
   oval(k*2.5,28.04,.5,.416,.48,.26,bronze,2);
   beam([x,25.39,0],[k*.34,24.56,.926],.163,bronze,2);
 }
 for(let j=0;j<7;j++)oval(-.324+j*.087,25.35+.24*Math.sin(j),1.03,.262,.28,.34,0xad7952,2)
}

export function city(data,id){
 let animate;
 const s=set(id),l=sparkles(s.world),{box,cyl}=s;
 let {roads,buildings}=data[id==='rail'?'hi':id];
 const hi=id==='hi'||id==='rail',biz=id==='scbd';
 box(0,-2,0,10500,3,10500,0x13101c,9);
 if(id==='hi'){
   // Low-detail perimeter buildings share a single draw call.
   const gg=new T.BoxGeometry(),ct=data.outer.length;
   const mm=new T.InstancedMesh(gg,new T.ShaderMaterial({uniforms:U,vertexShader:`
     varying vec3 v;void main(){v=(instanceMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);}
   `,fragmentShader:`varying vec3 v;uniform float scan;
   void main(){float e=scan-length(v.xz);if(scan>0.&&e<0.)discard;
   vec3 c=vec3(.127,.101,.118)+.028*sin(v.x*.56+v.z*.34);
   if(scan>0.)c+=vec3(.63,.32,.112)*exp(-e*.009);
   gl_FragColor=vec4(c,1.);}`}),ct);
   const mat=new T.Matrix4();
   data.outer.forEach(([x,z,w,d,h],i)=>{
     h=h||5+rand()*9;
     mm.setMatrixAt(i,mat.makeScale(w,h,d).setPosition(x,h/2,z));
     if(i%3===0)l.point(x,h+1,z,0,.78);
   });
   s.world.add(mm)
 }
 for(const [h,pts] of buildings){
   const [x,z]=pts[0];
   if(hi&&(Math.abs(x)<64||Math.hypot(x,z)<94))continue;
   if(biz&&Math.hypot(x,z)<244)continue;
   if(id==='kota'&&Math.abs(x)<66&&Math.abs(z)<103)continue;
   const H=h>0?Math.min(h,id==='rail'?24:285):4+Math.floor(rand()*3)*3.2;
   s.poly(pts,H,pick(blue))
 }
 streets(s,l,roads,id);
 // Skyline infill and aerial edge lights beyond the detailed blocks.
 for(let i=0;i<13000;i++){
   const a=rand()*6.283,r=560+rand()*3700;
   l.point(Math.sin(a)*r,16+rand()*6,Math.cos(a)*r,rand()<.26?1:0,rand()+.56)
 }
 for(let i=0;i<175;i++){
   const a=rand()*6.28,r=800+rand()*2000;
   const x=Math.cos(a)*r,z=Math.sin(a)*r;
   if(hi&&Math.abs(x)<125)continue;
   box(x,0,z,30+rand()*57,42+rand()*(id==='rail'?79:253),45+rand()*43,pick(blue),8)
 }
 if(hi){
   for(const side of [-1,1])for(let j=-4;j<10;j++){
     const z=-j*115+side*31;
     if(id==='rail'){
       const px=side*(62+rand()*12);
       for(let q=-3;q<=3;q++)box(px,0,z+q*15,21,9+rand()*28,13,pick(blue),8);
       if(rand()>.33)continue;
     }
     if(id==='hi'&&side<0&&j>=-2&&j<=2)continue;
     const h=id==='rail'?15+rand()*18:j===1&&side===1?189:53+rand()*94;
     tower(s,l,side*(139+rand()*56),z,40+rand()*42,38+rand()*37,h,false)
   }
   road(s,l,0,-260,1800,id==='rail');
   if(id==='rail')animate=elevatedTrain(s);
   if(id==='hi'){
     cyl(0,.4,0,49,1,0x15151e,9);cyl(0,.96,0,22,.25,0x233340,7);
     for(let i=0;i<120;i++){
       const a=i*Math.PI/60;
       for(const r of [19,36,43])l.point(r*Math.sin(a),1.65,r*Math.cos(a),r===19?1:0,.95);
     }
     welcome(s,l);
     for(let j=-15;j<11;j++)for(const side of [-1,1]){
       const zz=j*26+154;
       if(Math.abs(zz)>92)box(side*(45+rand()*18),0,zz,24,15+rand()*26,24,pick(blue),8);
     }
     for(let i=0;i<9;i++){
       const x=-178-i*106,z=-97+i*23;
       box(x,6.6,z,85,13,56,pick(blue),8);
     }
   }
 }
 if(biz){
   const specs=[[-101,7,66,84,191],[87,-13,74,69,224],[-14,-158,54,57,158],[64,145,61,58,132],[-139,160,48,60,174],[164,140,41,46,186],[180,-166,67,61,142],[-158,-126,44,34,211]];
   for(const [x,z,w,d,h] of specs)tower(s,l,x,z,w,d,h,true);
   road(s,l,0,-140,1020,false)
 }
 if(id==='melawai'){
   for(let i=0;i<13500;i++){
     const x=(rand()-.5)*783;
     const z=68+(rand()-.5)*8;
     l.point(x,1.18,z,rand()<.54?1:0,rand()*.29+.17);
   }
   for(let j=-8;j<=8;j++)for(const n of [-1,1]){
     const z=j*67;for(let i=-42;i<42;i++)l.point(i*11,2,z+rand()*3,0,.45);
   }
 }
 l.bake();return {...s.finish(),animate}
}
