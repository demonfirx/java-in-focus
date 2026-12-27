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
export function pursuit(t,tall){
 const s=station(t),a=1-T.MathUtils.smootherstep(t,6.29,7.3);
 const d=s-14-a*14;
 const eye=p(d).addScaledVector(right(d),(tall?.78:1)*5.1+a*2.2);
 eye.y=deck+5.01+a*3;
 const aim=p(s);aim.y=deck+2.46;
 return [...eye.toArray(),...aim.toArray(),31.4+6*a+(tall?15:0),0]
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
     side(2.29,z+u,.99,1.44,0xfae1b6,1,.03);
     side(2.26,z+u,.94,.028,steel,2,.064);
     side(1.91,z+u,.24,1.43,0x263346,5,.067);
     if((j+i)%3)oval(1.508*x,2.08,z+u+.19,.025,.33,.23,0x151e2c);
    }
   }else{
    side(1.99,z,2.55,1.58,dark,7,.06);
    for(const n of [-.386,.386]){
     side(1.98,z+n,2.5,.75,0xaebcc7,2,.087);
     side(2.26,z+n,.97,.55,0x283844,7,.12);
     side(1.25,z+n,.54,.75,navy,5,.12);
    }
   }
  }
  for(let a of [-1,1]){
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
  s.sign('LEBAK BULUS',0,3.16,b+.124,1.37,.199,'#070c13','#ffb94b');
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
  if(b>0||Math.abs(a)>760||Math.abs(a-p(-b).x)<19)continue;
  s.poly(pts,h||5+Math.floor(rand()*4)*3.2)
 }
 for(let j=0;j<160;j++){
   const a=rand()*6.28,r=305+rand()*310,h=18+rand()**2*130;
   box(Math.sin(a)*r,h/2,-620+Math.cos(a)*r,19+rand()*26,h,27,0x222c42,8)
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
