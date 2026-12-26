// Geometry for the elevated line at Gambir. Track centrelines come from OSM.
// The station finish, carriages and service are an illustration.
import * as T from 'three';
import {ways} from './gambir.json';
const vec=(x,y,z)=>new T.Vector3(x,y,z);
const low=0x182039, charcoal=0x202433,steel=0x8c93a4,stone=0x596071;
const mint=0x197467,ivory=0xeae1c9,light=0xfff6c9,amber=0xff922e;
const route=ids=>new T.CatmullRomCurve3(ids.flatMap((id,k)=>{
 const w=ways[Math.abs(id)].slice();if(id<0)w.reverse();
 return w.slice(k?1:0).map(([x,y])=>vec(x,y,16))
}));
const line=route([-1311298029,-1311268016,-256809696]);
const tracks=[line,route([-1311298028,1311268015,481734020]),route([-1264141964,-791799196]),route([791799197,1264141963])];
const length=line.getLength();
function frame(path,s){
 const u=T.MathUtils.clamp(s/path.getLength(),0,1);
 const p=path.getPointAt(u),v=path.getTangentAt(u);
 return [p,Math.atan2(-v.x,v.y)];
}
function local(p,a,x,y,z){return vec(p.x+Math.cos(a)*x-Math.sin(a)*y,p.y+Math.sin(a)*x+Math.cos(a)*y,p.z+z)}
function boxes(){
 const matrices=[],colors=[],tmp=new T.Object3D();
 const box=(x,y,z,w,l,h,c,a=0,tilt=0)=>{
   tmp.position.set(x,y,z);tmp.rotation.set(0,tilt,a,'ZYX');tmp.scale.set(w,l,h);tmp.updateMatrix();
   matrices.push(tmp.matrix.clone());colors.push(new T.Color(c));
 };
 const make=()=>{
   const g=new T.BoxGeometry(),a=g.getAttribute('normal'),rgb=[];
   for(let i=0;i<a.count;i++){
     let f=.58+.20*a.getZ(i)-.14*a.getX(i)-.08*a.getY(i);
     rgb.push(f,f,f*1.12);
   }
   g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
   const m=new T.InstancedMesh(g,new T.MeshBasicMaterial({vertexColors:true}),matrices.length);
   matrices.forEach((v,i)=>{m.setMatrixAt(i,v);m.setColorAt(i,colors[i])});
   return m;
 };
 return {box,make};
}
function label(text){
 const b=document.createElement('canvas');b.width=512;b.height=100;
 const c=b.getContext('2d');c.fillStyle='#073939';c.fillRect(0,0,512,100);
 c.fillStyle='#f5eed5';c.fillRect(0,92,512,4);c.font='bold 59px Arial';c.textAlign='center';c.fillText(text,256,72);
 const texture=new T.CanvasTexture(b);texture.colorSpace=T.SRGBColorSpace;
 return new T.Mesh(new T.PlaneGeometry(2.1,.41),new T.MeshBasicMaterial({map:texture}));
}
function station(group){
 const {box,make}=boxes();
 let hub=0,nearest=1e9;
 for(const [j,path] of tracks.entries()){
   const len=path.getLength();
   for(let d=0;d<len;d+=4){
     const [p,a]=frame(path,d), put=(x,z,w,l,h,c,dy=0,tilt=0)=>{
       const q=local(p,a,x,dy,z);box(q.x,q.y,q.z,w,l,h,c,a,tilt)
     };
     if(j===0 && Math.abs(p.y+145)<nearest){nearest=Math.abs(p.y+145);hub=d}
     put(0,-.82,j===0?5.4:4.2,4.2,1.16,stone);
     put(0,-.23,3.3,4.2,.13,charcoal);
     for(let k=0;k<4;k++)put(0,-.13,2.4,.2,.11,0x393241,k-1.5);
     for(const x of [-.5335,.5335])put(x,0,.1,4.1,.15,steel);
     const outside=p.y>92||p.y< -343;
     if(d%24===0&&j<2){
       put(0,-8.6,1.94,2.6,15.3,stone);
       put(0,-2.0,4.3,2.2,1.3,stone);
     }
     if(outside){
       const side=j===0?-1:1;
       put(2.05*side,.48,.12,4.2,1.4,stone);
       if(d%24===0){
         put(1.94*side,3.1,.16,.18,6.3,steel);
         put(.77*side,6.16,2.55,.12,.12,steel);
         put(1.86*side,5.96,.34,.52,.14,light);
       }
       put(0,5.9,.033,4.2,.034,steel);
     }
   }
 }
 for(const id of [1560124811,1560124812]){
   const ring=ways[id].map(([x,y])=>new T.Vector2(x,y));
   const platform=new T.Mesh(new T.ExtrudeGeometry(new T.Shape(ring),{depth:1.29,bevelEnabled:false}),new T.MeshBasicMaterial({color:0x747985}));
   platform.position.z=15.75;group.add(platform)
 }
 // Street level, concourse and platform edges.
 for(let dy=-74;dy<=82;dy+=4){
   const [p,a]=frame(line,hub+dy);
   const put=(x,z,w,l,h,c)=>{
     const q=local(p,a,x,0,z);box(q.x,q.y,q.z,w,l,h,c,a)
   };
   put(2,-8.4,29,4.2,14.8,low);
   put(2,-1.4,34,4.2,1.1,mint);
   for(const sign of [-1,1]){
     put(2+sign*14.6,-5.3,.16,3.75,3.37,dy%3?0xffd792:charcoal);
     put(2+sign*15,-9.2,1.3,.74,14.8,stone);
     put(2+sign*16,-8.4,4.4,4.2,.53,mint);
   }
 }
 for(let dy=-80;dy<=120;dy+=4){
   const [p,a]=frame(line,hub+dy);
   const put=(x,z,w,l,h,c,tilt=0,off=0)=>{
    const q=local(p,a,x,off,z);box(q.x,q.y,q.z,w,l,h,c,a,tilt)
   };
   put(-1.96,1.057,.17,4.1,.03,amber);
   put(6.16,1.057,.17,4.1,.03,amber);
   for(const x of [-6.2,10.3]){
     for(const sign of [-1,1]){
       put(x+sign*3.92,7.69,8.4,4.22,.25,mint,sign*.18);
       put(x+sign*1.46,8.8,3.15,4.24,.2,0x40a78f,sign*.35);
       put(x+sign*2,6.1,.14,3.1,.08,light);
     }
     put(x,6.5,14.6,.15,.23,steel);
     if(dy%12===0){
       put(x,3.8,.4,.42,5.8,mint);put(x,1.46,.58,.6,.94,charcoal);
       put(x+1,1.54,.64,3,.15,0x52788b);
       put(x+.7,1.96,.13,3,.82,0x345563);
       if(dy%24===0){
         const sign=label('GAMBIR');
         sign.rotation.set(Math.PI/2,0,a,'ZXY');
         sign.position.copy(local(p,a,x+1.4,-.25,4.45));
         group.add(sign);put(x+1.4,5.46,.06,.06,1.9,steel);
       }
     }
   }
 }
 // Anonymous waiting passengers at a range of heights.
 const heads=new T.InstancedMesh(new T.SphereGeometry(.13,10,8),new T.MeshBasicMaterial({color:0xa27357}),48);
 for(let i=0;i<48;i++){
   const [p,a]=frame(line,hub-68+(i%24)*6.3+Math.sin(i*8));
   const x=(i>=24?8:-4.3)+Math.cos(i*5)*.65;
   const person=(dx,z,w,l,h,c)=>{
     const q=local(p,a,x+dx,0,1.04+z);
     box(q.x,q.y,q.z,w,l,h,c,a)
   };
   const top=1.46+.106*Math.sin(i*4);
   const coat=[0x256b74,0xe69c59,0xb8aaa0,0x37394b,0x925250][i%5];
   person(0,(.78+top)*.5,.42,.245,top-.78,coat);
   for(const side of [-1,1]){
     person(side*.24,top-.32,.095,.14,.58,coat);
     person(side*.108,.425,.154,.18,.83,charcoal);
     person(side*.108,.04,.16,.31,.08,low);
   }
   if(i%3===0){
     person(.49,.32,.36,.22,.62,0x77553e);person(.49,.8,.045,.04,.43,steel)
   }
   const head=local(p,a,x,0,top+1.18);
   heads.setMatrixAt(i,new T.Matrix4().makeScale(.95,1,1.24).setPosition(head));
   person(0,top+.25,.245,.235,.10,low)
 }
 group.add(heads,make());return hub;
}
function coaches(group){
 const {box,make}=boxes();
 box(0,0,.71,2.92,19.64,.64,low);
 box(0,0,1.07,2.88,19.7,.08,stone);
 box(0,0,3.54,3.0,19.82,.19,0xb7bdc1);
 box(0,0,3.42,2.9,19.61,.12,0xb0b2b1);
 box(0,0,1.116,.8,19.6,.018,0x5d6b81);
 for(const sign of [1,-1]){
   const x=sign*1.445;
   box(x,0,1.54,.11,19.68,.94,ivory);
   box(x,0,3.21,.11,19.68,.44,ivory);
   box(x+sign*.06,0,1.59,.015,19.63,.23,0xee5524);
   box(x+sign*.06,0,1.32,.014,19.63,.1,0x20629b);
   box(sign*.45,0,3.32,.12,19.43,.05,light);
   box(sign*1.02,0,2.99,.76,17,.11,steel);
   box(sign*.68,0,3.04,.07,17,.16,ivory);
   box(sign*.69,0,3.135,.04,16.8,.04,amber);
   for(let i=-8;i<=8;i+=1.6)box(x,i,2.47,.107,.25,1.12,ivory);
   for(let j=-6;j<=6;j++){
     box(sign*1.38,j*1.23,2,.035,1.15,.06,steel);
     box(sign*.64,j*1.23,2.98,.06,.18,.045,light);
     const y=j*1.23;
     for(const w of [.68,1.15]){
       box(sign*w,y,1.55,.43,.57,.18,0x245874);
       box(sign*w,y-.32,1.95,.43,.145,.85,0x1b3f68,-sign*.01);
       box(sign*w,y-.32,2.33,.34,.155,.22,0xada993);
       box(sign*w,y-.404,2.04,.34,.029,.186,0x969eaa);
       box(sign*w,y-.428,2.08,.28,.017,.093,0xe6dfcb);
       box(sign*w,y-.422,1.832,.328,.05,.107,0x33495b);
       if((j*3+sign+(w>1?1:0))%4===0){
         box(sign*w,y-.083,2.32,.199,.211,.268,0x372b28);
         box(sign*w,y-.095,2.449,.212,.212,.072,low);
         box(sign*w,y-.096,1.962,.355,.248,.508,0x517987);
       }
       box(sign*w,y,1.32,.23,.32,.43,charcoal);
       box(sign*(w-.21),y,1.75,.046,.58,.05,0x6e839e);
     }
   }
   for(const end of [-1,1]){
     box(x,end*9,2.15,.13,1.7,2.46,0xe35826);
     box(x+sign*.075,end*9,2.49,.02,.64,.83,low);
     box(sign*.96,end*9.77,2.24,1.01,.12,2.31,ivory);
     box(sign*1.12,end*9.85,1.64,.26,.055,.16,0xfc5538);
     box(sign*.9,end*7.14,.38,.48,2.5,.55,charcoal);
   }
   box(0,sign*9.78,3.0,1.02,.14,.91,stone);
   box(0,sign*9.69,2.67,.81,.06,.2,0x17545f);
   box(0,sign*9.78,1.82,.94,.09,1.43,0x333749);
   box(0,sign*9.73,1.96,.45,.07,.7,low);
   box(0,sign*5.66,3.78,1.98,2.62,.5,stone);
 }
 const first=make(), cars=[];
 for(let i=0;i<6;i++){let m=i?first.clone():first;cars.push(m);group.add(m)}
 return cars;
}
export function gambir(){
 const group=new T.Group(),hub=station(group),cars=coaches(group);
 const set=(time,view)=>{
   const pathLength=length-245;
   const s=(hub-216+time*13)%pathLength+116;
   const head=view==='platform'?hub+44:s;
   for(let i=0;i<cars.length;i++){
     const [o,rot]=frame(line,head-20.35*i);
     cars[i].position.copy(o);cars[i].rotation.z=rot;
   }
   if(!view)return;
   const [p,a]=frame(line,view==='platform'?hub:head-40.7);
   const eye=view==='inside'?[0,-7.8+2.7*Math.sin(.33*time),2.6]:view==='platform'?[-3.1,-9+2.8*Math.sin(.35*time),2.7]:[-14-7*Math.sin(.44*time),-41,21+7*Math.sin(.54*time)];
   const aim=view==='inside'?[0,6.8,2.28]:view==='platform'?[-2,9,2.56]:[0,9,1.7];
   return [...local(p,a,...eye).toArray(),...local(p,a,...aim).toArray(),view==='inside'?73:55];
 };
 return {group,set};
}
