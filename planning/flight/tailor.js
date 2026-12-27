import hand from './desk-hand.js';
import * as T from 'three';
import head from './portrait.js';
import {set,V} from './studio.js';
import cues from './cues.json';
const tau=Math.PI*2,dark=0x18151a;
const hats=[0x253142,0x362c36,0x192f37,0x7e5443];
export function keyDrop(t){
 let down=0;
 for(const hit of cues.keys)down=Math.max(down,1-T.MathUtils.smoothstep(Math.abs(t-hit),.008,.093));
 return down
}
// A continuous cut from shoulder to cuff or hip to hem. Each cross section is
// perpendicular to the local limb axis, with a stable seam around the elbow.
export function cloth(s,points,radii,color,mat=0,fac=1){
 const curve=new T.CatmullRomCurve3(points.map(q=>V(...q)));
 const detail=12,arr=[],idx=[];
 let across=V(1,0,0);
 radii.forEach((r,i)=>{
   let q=i/(radii.length-1),p=curve.getPoint(q),dir=curve.getTangent(q);
   across.addScaledVector(dir,-across.dot(dir)).normalize();
   const other=dir.clone().cross(across);
   for(let j=0;j<detail;j++){
     const a=j*tau/detail,rr=r*(1+.037*Math.cos(3*a+i*1.8));
     arr.push(...p.clone().addScaledVector(across,rr*Math.cos(a)).addScaledVector(other,fac*rr*Math.sin(a)).toArray());
     let l=i*detail+j,h=i*detail+(j+1)%detail;
     if(i)idx.push(l-detail,h-detail,l,h-detail,h,l)
   }
 });
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(arr,3));geo.setIndex(idx);geo.computeVertexNormals();
 s.solid(geo,0,0,0,1,1,1,color,mat)
}
export function face(owner,x,y,z,skin,variant,code,seat){
 const h=set('portrait'),{oval,beam}=h;
 const haveScarf=!code&&variant===4;
 const hair=code?0x171317:[0x191417,0x211919,0x100e12,0x281e1b,0x131219][variant%5];
 const skull=1+.018*(variant-2);
 h.solid(head,0,0,0,1,1,1,skin,3);
 // The eye sockets on the CC0 mesh already include lids and a tear line.
 for(const k of [-1,1]){
  oval(.0308*k,0,.0757,.028,.026,.029,0xc2b3a5,25);
  oval(.0301*k,-.0019,.0895,.011,.011,.003,0x35231d,25);
  oval(.0301*k,-.0019,.0908,.0058,.006,.002,0x100d10,25);
  oval(.0301*k-.002,.001,.0918,.0018,.0018,.0007,0xe5d8ba,13);
  for(let j=0;j<11;j++){
    const a=j/11,b=(j+1)/11;
    const arc=u=>[k*(.012+.044*u),.017+.006*Math.sin(3*u)-u*.003,.1006-.019*Math.pow(u,1.58)];
    beam(arc(a),arc(b),.0034-.002*a,hair,25);
  }
  if(code)oval(.0308*k,-.0008,.0907,.029,.011,.004,0x935c4a,29);
  if(variant===1){
   h.solid(new T.TorusGeometry(.022,.0014,5,24),k*.031,0,.106,1,.78,1,0x43372c,2,-k*.13);
   beam([k*.053,0,.102],[k*.075,.001,.009],.0018,dark);
  }
 }
 if(variant===1)beam([-.01,0,.11],[.01,0,.11],.0015,dark);
 // Hairline follows the brow and temples. Small clumps follow the same part.
 const strand=(u,v,raise)=>{
   const front=Math.cos(u),side=Math.sin(u),temple=Math.exp(-((Math.abs(front-.41))**2)*47);
   const a=v*(1.72-.62*front+.21*temple+.15*Math.sin(3*u)+.042*Math.cos(9*u));
   return [( .084+raise)*Math.sin(a)*side,.001+(.136+raise)*Math.cos(a),-.001+(.115+raise)*Math.sin(a)*front]
 };
 const arr=[],ix=[];
 for(let i=0;i<=14;i++)for(let j=0;j<48;j++){
   arr.push(...strand(j*tau/48,i/14,.0025));
   const a=i*48+j,b=i*48+(j+1)%48;
   if(i)ix.push(a-48,a,b,b,b-48,a-48)
 }
 const hairGeo=new T.BufferGeometry();hairGeo.setAttribute('position',new T.Float32BufferAttribute(arr,3));hairGeo.setIndex(ix);hairGeo.computeVertexNormals();
 h.solid(hairGeo,0,0,0,1,1,1,hair,26);
 for(let j=0;j<46;j++){
   const a=tau*j/46;
   const pts=Array.from({length:6},(_,q)=>V(...strand(a-.31*(1-q/5),.1+.9*q/5,.004+.002*Math.sin(j*9))));
   const g=new T.TubeGeometry(new T.CatmullRomCurve3(pts),8,.0027,4,false);
   h.solid(g,0,0,0,1,1,1,j%3?hair:0x201c1d,26)
 }
 if(code||variant===0){
   for(let j=0;j<32;j++){
    const u=j/31-.5;
    const pts=[V(.054,.085,.024),V(u*.068+.021,.117,.052),V(.136*u,.083,.091-.143*u*u),V(.147*u-.01,.038+.023*Math.sin(u*4+2)+.005*Math.sin(23*u),.108-.181*u*u)];
    const g=new T.TubeGeometry(new T.CatmullRomCurve3(pts),10,.0054,5,false);
    h.solid(g,0,0,0,1,1,1,j%4?hair:0x27201c,26)
   }
 }
 if(haveScarf){
  oval(0,-.047,-.052,.212,.37,.212,0x463443);
  oval(0,-.159,-.006,.305,.158,.239,0x463443)
 }else if(variant===2&&!code){
  oval(0,-.008,-.116,.109,.11,.104,hair);
  oval(0,-.107,-.106,.102,.235,.094,hair)
 }else if(variant===3&&!code){
  oval(0,.078,.003,.191,.151,.223,hats[variant]);
  oval(0,.056,.102,.185,.013,.135,hats[variant])
 }
 if(code){
   const path=[];
   for(let j=0;j<=18;j++)path.push(V(.101*Math.cos(j*Math.PI/18),.158*Math.sin(j*Math.PI/18),.008));
   h.solid(new T.TubeGeometry(new T.CatmullRomCurve3(path),24,.009,8,false),0,0,0,1,1,1.76,0x191c25,2);
   for(const k of [-1,1]){
     oval(.094*k,-.012,.012,.052,.109,.104,0x0f141e);
     h.cyl(.12*k,-.012,.012,.039,.009,0x343945,2,0,Math.PI/2)
   }
 }
 const g=h.finish().world;g.position.set(x,y,z);g.scale.x=skull;
 g.rotation.x=code?.25:seat?.17:.018;
 g.rotation.y=code?.07:(variant-2)*.081;
 owner.world.add(g);
 if(code||seat)g.userData.pose=t=>{
   g.rotation.x=code?.16+.22*T.MathUtils.smoothstep(t,52.22,52.75)-.088*T.MathUtils.smoothstep(t,55.46,55.81):.11+.08*Math.sin(t+variant*13);
   g.rotation.y=code?.095+.05*Math.sin(t*2):.19*Math.sin(t*.76+variant*1.71)
 }
}
// Coordinates in local metres. The moving contact patch and key share a clock.
export function typing(s,k,skin){
 s.solid(hand,0,0,0,k,1,1,skin,k===-1?21:3);
 for(let j=0;j<4;j++){
   const x=k*(.056+j*.019),z=[.56,.569,.559,.546][j],y=[.787,.783,.785,.79][j];
   s.oval(x,y+.005,z+.006,.011,.011,.0026,0xd49f84,k===-1?21:3,0,.52)
 }
}
// A palm under the bottom of a vertical loop, fingers curled over the rim.
export function grip(s,center,skin,angle){
 const [x,y,z]=center;
 const p=(u,v,w)=>[x+u*Math.cos(angle)+w*Math.sin(angle),y+v,z-u*Math.sin(angle)+w*Math.cos(angle)];
 s.oval(...p(0,-.041,-.012),.074,.092,.043,skin,3,angle);
 for(let j=0;j<4;j++){
   const u=(j-1.5)*.018;
   const v=.083-Math.sqrt(.083**2-u*u);
   const pts=[p(u,v-.037,-.014),p(u,v+.006,-.021),p(u,v+.02,-.009),p(u,v+.019,.011),p(u,v,.021)];
   for(let m=1;m<pts.length;m++){
    s.beam(pts[m-1],pts[m],.0082,skin,3);
    s.oval(...pts[m],.0168,.0168,.0168,skin,3);
   }
 }
 s.beam(p(-.026,-.048,-.013),p(-.038,-.009,.017),.012,skin,3);
 s.beam(p(-.038,-.009,.017),p(-.016,-.002,.021),.01,skin,3)
}
