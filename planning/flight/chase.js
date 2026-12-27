// OSM way 898547116, © OpenStreetMap contributors (ODbL). Metres west / north.
// Vertical offsets, structures and furnishings are illustrative.
import * as T from 'three';
import {set,rand,pick,V} from './studio.js';
import coords from './corridor.json';
const track=new T.CatmullRomCurve3(coords.map(([x,z])=>V(x,0,z)));
track.arcLengthDivisions=1600;
const L=track.getLength(),p=s=>track.getPointAt(T.MathUtils.clamp(s/L,0,1)),
 forward=s=>p(s+1).sub(p(s-1)).normalize(),right=s=>forward(s).cross(V(0,1,0)),
 station=t=>342+17*(t-6.29),deck=14;
// Camera blocking in metres relative to the moving last car. Positive travel
// means we have passed the tail. Keep the lens in the empty track at window level.
export function pursuit(t,tall,key){
 const [travel,x,h,lead,lateral,lookHeight,lens,bank]=key(
 // time, travel, offset, height, aim ahead of camera, aim offset, aim height, vFOV, roll
 [6.29,-99,14.5,38,108,1,4,61,11],
 [6.76,-52,8,18,57,1,3,54,5],
 [7.15,-27,3.2,5.6,30,.5,2.65,47,-5],
 [7.51,-13,.84,1.95,13.4,.05,2.39,42,-2],
 [7.88,-5.25,.49,2.10,5.48,.08,2.27,46,1],
 [8.04,-3.9,1.76,2.39,4.65,.22,2.39,56,7],
 [8.21,-.92,3.22,2.50,5.06,1.44,2.37,67,11],
 [8.41,6.65,3.53,2.30,5.37,1.84,2.28,69,5],
 [8.65,19.1,3.45,1.88,7.21,2.12,2.36,69,-3],
 [8.88,34.9,5.91,3.27,16,4.29,2.79,68,-11],
 [9.2,59.7,14.2,4.41,19,34,-6.6,72,-15]);
 const d=station(t)+travel;
 const eye=p(d).addScaledVector(right(d),x);
 eye.y=deck+h;
 const aim=p(d+lead).addScaledVector(right(d+lead),lateral);
 aim.y=deck+lookHeight;
 return [...eye.toArray(),...aim.toArray(),lens+(tall?27:0),bank]
}
const white=0xe7ebeb,navy=0x0d3e88,cyan=0x338ed3,steel=0x6c7887,dark=0x0e1420;
function carriage(i){
 const s=set('MRT '+(6-i)),{box,cyl,beam,oval}=s;
 const end=i===0||i===5,len=end?20.075:19.5,b=len/2;
 const cap=(x,y,z,w,h,d,c,k=5)=>box(x,y,b+z,w,h,d,c,k);
 box(0,2.09,0,2.875,3.04,len-.17,white,5);
 box(0,3.59,0,2.66,.155,len-.18,steel,2);
 box(0,.53,0,2.3,.34,len-.36,0x1e2833);
 for(const x of [-1,1]){
  const side=(y,z,h,w,c,k=5,a=0)=>box(x*(1.44+a),y,z,.04,h,w,c,k);
  side(2.28,0,1.27,len-.32,dark,7);
  side(1.25,0,.54,len-.26,navy);
  side(1.59,0,.07,len-.36,cyan);
  side(3.26,0,.066,len-.22,navy);
  for(let j=-3;j<=3;j++){
   const z=j*2.38;
   if(j%2===0){
    for(const u of [-.82,.82]){
     side(2.29,z+u,.99,1.44,0xc4a77d,1,.03);
     side(2.26,z+u,.94,.028,steel,2,.064);
     side(1.91,z+u,.24,1.43,0x263346,5,.067);
     // Stanchions, hanging grips and passengers silhouetted against the cabin.
     side(2.73,z+u,.04,1.41,steel,2,.069);
     for(const o of [-.44,.34]){
      side(2.65,z+u+o,.16,.018,dark,5,.075);
      side(2.56,z+u+o,.027,.092,dark,5,.075)
     }
     const n=i*27+j*3+(u<0?11:0),q=z+u+.31*Math.sin(n);
     if(n%4){
      const y=2.24+.14*Math.cos(n*4);
      oval(1.53*x,y,q,.034,.14,.106,0x1a2536);
      oval(1.53*x,y-.211,q,.047,.276,.322,0x1d283a);
      side(y-.14,q,.12,.105,0x1b2637,5,.097);
     }
    }
   }else{
    side(1.99,z,2.55,1.58,dark,7,.06);
    for(const n of [-.386,.386]){
     side(1.98,z+n,2.5,.75,0xaebcc7,2,.087);
     side(2.26,z+n,.97,.55,0x283844,7,.12);
     side(1.25,z+n,.54,.75,navy,5,.12);
     side(1.59,z+n,.07,.75,cyan,5,.122);
     side(1.76,z+n,.039,.56,0xe88539,5,.128);
     side(2.29,z+n,.78,.465,0x655849,7,.13);
     side(2.65,z+n,.032,.455,0xffe5c8,1,.14);
    }
   }
  }
  s.sign('BLOK M',x*1.485,3.048,4.76,1.58,.238,'#111720','#ffbf52',x*Math.PI/2);
  s.sign('0'+(6-i),x*1.485,2.68,8.89,.32,.24,'#16345a','#ffffff',x*Math.PI/2);
  for(let a of [-1,1]){
   side(2.32,a*8.93,.5,.53,0x1d3347,7,.039);
   side(2.15,a*9.57,2.79,.055,steel,2,.057);
   box(x*.96,.38,a*6.82,.36,.51,2.8,dark);
   for(let z of [5.93,7.71])cyl(x*.535,.4,a*z,.38,.23,0x1b2332,2,0,Math.PI/2);
  }
  for(let j=-3;j<=3;j++)box(x*1.04,3.72,j*2.5,.067,.06,2.42,steel,2);
 }
 for(const z of [-4.5,4.5]){
  box(0,3.77,z,1.7,.29,3.6,0x99a5b4,2);
  for(let j=-6;j<=6;j++)box(0,3.92,z+j*.23,1.42,.041,.136,0x313d48);
 }
 if(i){
  for(let j=0;j<5;j++)cap(0,2,-.08+j*.089,2.68,2.72,.081,j%2?0x262d38:0x12181d);
 }else{
  cap(0,2,-.057,2.86,3.02,.20,white);
  cap(0,2.43,.011,2.73,1.93,.175,0x101929,7);
  cap(0,2.397,.105,2.51,1.18,.038,0x25354a,24);
  cap(0,1.23,.064,2.78,.54,.159,navy);
  cap(0,1.52,.135,2.71,.065,.026,cyan);
  cap(0,.746,.063,2.58,.35,.16,0x23303f);
  cap(0,.53,.18,.62,.228,.23,0x101827);
  cap(0,1.98,.142,.49,.033,.019,steel);
  for(let k of [-1,1]){
   cap(k*1.03,1.71,.135,.544,.28,.093,dark);
   for(const q of [-1,1])oval(k*1.03+q*.094,1.71,b+.187,.142,.108,.043,0xff1931,1);
   beam([k*.73,1.86,b+.17],[k*.19,2.46,b+.17],.014,dark);
   beam([k*.45,2.04,b+.19],[k*.034,2.68,b+.19],.012,steel);
   cap(k*1.386,2.53,.092,.054,1.44,.068,white);
  }
  s.sign('BLOK M',0,3.16,b+.124,1.42,.237,'#070c13','#ffb94b');
  s.sign('06',-.99,3.14,b+.125,.235,.146,'#0e1420','#fcdd82');
  oval(0,2.46,b+.25,.132,.132,.132,0xffca00,1)
 }
 return {g:s.finish().world,len};
}
export function southbound(data){
 const s=set('Melawai viaduct'),{box,beam}=s;
 box(0,-.24,-437,2900,.45,2900,0x161925,9);
 for(const [h,f] of data.melawai.buildings){
  const pts=f.map(([x,z])=>[-x-74.83,-z-710.97]);
  const [a,b]=pts[0];
  if(b>0||Math.abs(a)>760||pts.some(([x,z])=>Math.abs(x-p(-z).x)<22))continue;
  s.poly(pts,h||5+Math.floor(rand()*4)*3.2)
 }
 for(let j=0;j<160;j++){
   const a=rand()*6.28,r=305+rand()*310,h=18+rand()**2*130;
   const x=Math.sin(a)*r,z=-620+Math.cos(a)*r,w=19+rand()*26;
   if(Math.abs(x-p(-z).x)>45)box(x,h/2,z,w,h,27,0x222c42,8)
 }
 for(let m=160;m<912;m+=4){
  const base=p(m),axis=right(m),yaw=Math.atan2(-axis.z,axis.x);
  function b(x,y,w,h,d,c,k=5,z=0){
    const loc=base.clone().addScaledVector(axis,x).addScaledVector(forward(m),z);
    box(loc.x,y,loc.z,w,h,d,c,k,yaw)
  }
  b(2.3,13.23,9.46,1.33,4.14,0x526078);
  b(2.3,13.94,9.18,.14,4.16,0x353744);
  for(let x of [-2.4,7]){
   b(x,14.32,.21,1.35,4.1,steel);
   b(x,15,.25,.06,4.08,0xa1a1af);
   if(m%16===0)b(x,14.93,.28,.083,.36,0xff922d,1)
  }
  for(let x of [0,4.6]){
    for(let k of [-.5335,.5335])b(x+k,14.125,.093,.127,4.09,0xb6b8bf,2);
    for(let j=-3;j<=3;j++)b(x,14.041,1.99,.085,.167,0x6b6a69,5,j*.57);
    b(x,19.29,.024,.019,4.055,0x101620);
  }
  // Lit edges along the avenue. Leave the mouth of the cross street clear.
  if(m===468){
    // A continuous sightline under the bank into Melawai.
    b(73,.065,117,.09,15,0x293143,9);
    for(let j=0;j<15;j++){
      const x=20+7.5*j;
      b(x,.125,3.95,.038,.085,0xe9ce91);
      for(let side of [-1,1]){
        const h=8+Math.sin(j*7+side)*3;
        b(x,h/2,7.49,h,10,0x363440,8,12.3*side);
        b(x,3.95,7.5,.26,.83,0x252031,5,7*side);
        b(x,4.58,5.96,.57,.24,j%3===0?0xff4d27:0xffbc63,1,7*side);
        for(let z of [-2.45,0,2.45])b(x+z,2.06,2,2.19,.23,0xac693d,1,7.25*side);
        b(x,3.51,5.81,.13,.36,0xff6d23,1,6.59*side)
      }
    }
  }
  if(m%8===0 && m<540){
    for(const side of [-1,1]){
      if(side===1&&m>452&&m<484)continue;
      const edge=side>0?22:-18;
      const height=7+2.7*((m/8)%3);
      b(edge,height*.5,7,height,7.94,0x332a29,8);
      b(edge-side*3.73,3.65,.66,.26,7.96,0x2a273b);
      b(edge-side*3.58,3.31,.14,.34,6.3,m%16?0xee6e3b:0xffc780,1);
      for(let k of [-2.5,0,2.5])b(edge-side*3.55,1.58,.12,1.84,2.17,k?0x6a5341:0x332e39,7,k)
    }
  }
  if(m%24===0){
    b(2.3,6.5,2.48,13,2.54,steel);b(-2.4,17.15,.17,6.34,.19,steel,2);
    b(1.19,19.72,7.24,.088,.088,steel,2);
    for(let x of [0,4.6])b(x,19.5,.078,.435,.078,dark)
  }
  for(let j of [-1,1]){
    b(2.3+j*8.1,.023,11,.045,4.14,0x202132);
    for(let u of [5.8,9.1,12.45])b(2.3+j*u,.05,.13,.014,2.62,0xfcd5a3);
    if(m%24===0){
      b(2.3+j*13,4,.089,8,.09,steel);b(2.3+j*12.2,8,1.69,.088,.12,dark);
      b(2.3+j*11.58,7.91,.62,.117,.24,0xffc48b,1)
    }
    if(rand()<.54){
     const x=2.3+j*(rand()>.5?7.4:10.6);
     b(x,.73,1.8,.78,3.78,pick([white,navy,steel,dark]));
     b(x,1.28,1.61,.53,2.06,0x1c2533,7);
     for(let w of [-.635,.635])b(x+w,.77,.27,.16,.089,j<0?0xff2922:0xffe4c4,1,-1.9)
    }
  }
 }
 const cars=Array.from({length:6},(_,i)=>carriage(i));
 for(const c of cars)s.world.add(c.g);
 return {...s.finish(),animate(t){
   let rear=station(t);
   for(let {g,len} of cars){
    const a=p(rear),b=p(rear+len);
    g.position.copy(a).lerp(b,.5);g.position.y=deck;
    g.quaternion.setFromUnitVectors(V(0,0,-1),b.sub(a).normalize());
    rear+=len+.28
   }
 }}
}
