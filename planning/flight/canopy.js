import * as T from 'three';
import {geometry} from './packet.js';
// One branching trunk and overlapping irregular crowns per mapped tree.
// Positions are metres in the site's east, north, up system.
export function grove(a,pos,shader){
 let seed=1977;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const n=pos.length/3,branches=[],canopies=[[],[],[]];
 function add(list,xyz,sx,sy,sz,heading){
   const u=Math.cos(heading),v=Math.sin(heading);
   list.push(sx*u,sx*v,0,-sy*v,sy*u,0,0,0,sz,...xyz)
 }
 for(let j=0;j<n;j++){
   const [x,y,z]=pos.subarray(3*j,3*j+3), h=6.7+rand()*9.7;
   const crown=h*(.24+rand()*.22),tall=rand()<.21,wide=tall?.54:1;
   const variant=Math.floor(rand()*3);
   // Local Z is the cylinder axis. Lean the scaffold branches into the crown.
   for(let b=0;b<3;b++){
     const angle=j*3.31+b*2.094,co=Math.cos(angle),si=Math.sin(angle),w=h*.047;
     branches.push(-si*w,co*w,0,-co*w,-si*w,w*.36,co*h*.218,si*h*.218,h*.349,x,y,z+.264*h);
   }
   add(branches,[x,y,z],h/12,h/12,h*.69,0);
   const tx=x+.53*rand()-.265,ty=y+.5*rand()-.25;
   for(let l=0;l<6;l++){
     const angle=l*2.4+j*.43,d=l===0?0:(.5+.28*rand())*crown*wide;
     const radius=(l===0?.81:.46+.3*rand())*crown;
     add(canopies[variant],[tx+Math.cos(angle)*d,ty+Math.sin(angle)*d,z+h*(l===0?.8:.53+rand()*.22)],
          radius*wide,radius*wide*(.76+.3*rand()),radius*(tall?1.18:.68+.38*rand()),angle)
   }
 }
 const paint=(g,transforms,rgb,k)=>{
   const colors=new Uint8Array(g.attributes.position.count*4);
   for(let i=0;i<colors.length;i+=4)colors.set([...rgb,k],i);
   geometry(a,g,colors,new Float32Array(transforms),transforms.length/12,null,shader)
 };
 const trunk=new T.CylinderGeometry(.13,.31,1,6,1,true);
 trunk.rotateX(Math.PI/2);trunk.translate(0,0,.5);paint(trunk,branches,[81,61,43],0);
 sprays(a,canopies.flat(),shader,rand);
 const palette=[[51,107,77],[96,125,57],[49,95,83]];
 for(let j=0;j<3;j++){
   const g=new T.IcosahedronGeometry(1,0);
   const c=g.attributes.position;
   for(let i=0;i<c.count;i++){
     const x=c.getX(i),y=c.getY(i),z=c.getZ(i),r=.335+.102*Math.sin(9*x-5*y+3*z+j);
     c.setXYZ(i,x*r,y*r,z*r)
   }
   paint(g,canopies[j],palette[j],8)
 }
}

// Thin compound branches. Encode the amount of light transmitted by each
// leaf separately from opacity, so silhouettes and inner leaves shade differently.
function plumage(rand){
 const tile=new OffscreenCanvas(512,512),p=tile.getContext('2d');
 p.lineCap='round';
 const leaf=(x,y,theta,r)=>{
   const l=80+Math.floor(155*rand());
   p.fillStyle='rgb('+l+','+(60+Math.floor(175*rand()))+',55)';
   p.beginPath();p.ellipse(x,y,r,r*(.33+.32*rand()),theta,0,Math.PI*2);p.fill();
 };
 function shoot(x,y,a,r,d){
   const end=x+Math.cos(a)*r,top=y+Math.sin(a)*r;
   p.strokeStyle='rgb(51,25,185)';p.lineWidth=d*d*.17+.6;
   p.beginPath();p.moveTo(x,y);p.lineTo(end,top);p.stroke();
   if(d>0){
     shoot(end,top,a+.42*(rand()-.5),r*(.67+.18*rand()),d-1);
     for(const sign of [-1,1]){
       const amount=.42+.48*rand();
       shoot(x+(end-x)*amount,y+(top-y)*amount,a+sign*(.3+rand()*.92),r*(.56+.32*rand()),d-1)
     }
   }else for(let j=0;j<10;j++){
     const u=rand()*Math.PI*2,rad=rand()*19;
     leaf(end+Math.cos(u)*rad,top+Math.sin(u)*rad,a+rand()*2-1,2.2+rand()*6.8)
   }
 }
 for(let i=0;i<15;i++)shoot(256,258,i*2.4,48+rand()*18,4);
 const tex=new T.CanvasTexture(tile);tex.anisotropy=2;
 return tex
}
function sprays(a,clusters,shader,rand){
 const geo=new T.BufferGeometry(),vertices=[],coords=[],indices=[];
 // Curved crown planes sit on three axes so a tree keeps its depth in orbit.
 for(let face=0;face<3;face++){
   const off=vertices.length/3;
   for(let v=0;v<=2;v++)for(let u=0;u<=2;u++){
     const x=(u-1)*1.46,y=(v-1)*1.47,h=.158-.124*(x*x+y*y);
     vertices.push(...(face===0?[x,y,h]:face===1?[x,h,y]:[h,x,y]));
     coords.push(u/2,v/2);
     if(v&&u){const n=off+v*3+u;indices.push(n-4,n-3,n,n,n-1,n-4)}
   }
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(coords,2));geo.setIndex(indices);
 const material=new T.ShaderMaterial({
   side:T.DoubleSide,uniforms:{...shader.uniforms,fronds:{value:plumage(rand)}},
   vertexShader:`
    varying vec3 P,axis;varying vec2 uv1Leaf;varying float tint;
    void main(){
      P=(instanceMatrix*vec4(position,1.)).xyz;
      axis=mat3(instanceMatrix)*position;
      uv1Leaf=uv;tint=fract(19.282*instanceMatrix[3].x);
      gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
    }`,
   fragmentShader:`
    varying vec3 P,axis;varying vec2 uv1Leaf;varying float tint;
    uniform sampler2D fronds;uniform float fxOn[12],phase,extent,city,heat,mirrorPass;
    uniform vec2 center;
    void main(){
      if(phase<1.99&&length(P.xy-center)>phase*extent)discard;
      vec4 leaf=texture2D(fronds,uv1Leaf);
      if(leaf.a<.38)discard;
      vec3 toEye=cameraPosition-P;
      vec3 V=normalize(toEye);
      vec3 n=normalize(axis+vec3(leaf.r-.43,leaf.g-.45,.4)*2.);
      vec3 sun=normalize(vec3(-.44,-.6,.52));
      float d=dot(n,sun),side=abs(dot(n,V));
      vec3 dye=mix(vec3(.116,.213,.113),vec3(.282,.321,.123),tint);
      vec3 daylight=mix(vec3(.65,.55,.41),vec3(.32,.39,.48),city);
      float interior=.38+.62*smoothstep(-1.4,2.5,axis.z);
      vec3 c=dye*(.5+leaf.r)*daylight*(.53+.8*max(0.,d))*interior;
      c+=vec3(.078,.108,.075)*pow(1.-side,3.)*fxOn[8];
      // Thin-sheet transmission with wider diffusion in green.
      float back=pow(max(0.,dot(-V,sun)),2.);
      vec3 radius=vec3(.45,.94,.25);
      vec3 scatter=clamp((radius+d)/(1.+radius),0.,1.)-max(0.,d);
      vec3 glow=(scatter*dye+vec3(.24,.26,.067)*back*(1.-.7*side))*leaf.g;
      c+=fxOn[5]*(glow+vec3(.083,.074,.009)*(.26+leaf.r)*pow(max(0.,1.-side),1.6));
      c+=vec3(.34,.16,.035)*exp(-abs(P.z-4.)*.58)*max(0.,sin(P.y*.26))*.35;
      c=mix(c,vec3(.182,.169,.233),fxOn[9]*(1.-exp(-length(toEye)*.00075)));
      if(leaf.b>.5)c=vec3(.095,.065,.043);
      c=mix(c,vec3(.27,.087,.175),heat*.74);
      gl_FragColor=vec4(c,1.);
    }`
 });
 const m=new T.InstancedMesh(geo,material,clusters.length/12);
 for(let i=0;i<m.count;i++)for(let j=0;j<4;j++)for(let k=0;k<3;k++)
    m.instanceMatrix.array[i*16+j*4+k]=clusters[i*12+j*3+k];
 m.userData.noCast=true;m.frustumCulled=false;a.add(m)
}
