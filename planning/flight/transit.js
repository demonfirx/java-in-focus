import * as T from 'three';
import {U,set,pick,rand} from './studio.js';
import {person} from './cast.js';
const white=0xdbe2e4,steel=0x78878f,navy=0x092456,blue=0x3b93c1,glow=0xf6fdff,black=0x10141a,yellow=0xffbb41;
export function station(){
 const s=set('istora',true),{box,cyl,sign}=s;
 for(let i=-2;i<13;i++){
   const z=-i*6;
   box(0,4.1,z,16,.26,6.01,0x2a2d32,0);
   box(0,3.85,z,15,.25,.08,black);
   box(0,1.96,z,1.32,3.94,1.23,0x7a7b7b,2);
   box(0,1.57,z,1.34,.258,1.25,navy,5);
   box(0,.18,z,1.34,.36,1.25,0x353739,2);
   for(const k of [-1,1]){
     const put=(x,y,offset,w,h,d,c,m=0)=>box(k*x,y,z+offset,w,h,d,c,m);
     for(const x of [.4,-.4])put(x,1.96,.621,.011,3.94,.012,0x43474c);
     put(2.15,3.88,0,.35,.2,6.02,steel,2);
     put(2.15,3.76,0,.259,.048,5.89,glow,1);
     put(4.38,3.87,0,.077,.04,5.99,glow,1);
     put(5.387,2.948,0,.23,.72,6.02,0x858d92,2);
     put(5.25,2.77,0,.055,.24,6.02,navy,5);
     put(5.25,2.61,0,.04,.035,6.02,blue,1);
     put(5.31,.18,0,.13,.35,6.02,0x373c41,2);
     put(4.78,.021,0,.288,.04,6.01,yellow);
     for(let n=-3;n<3;n++)put(4.78,.05,n,.287,.02,.027,0x976221);
     put(8.22,1.34,0,.2,2.7,6.01,0x3e505e);
     put(6.82,2.54,0,2.94,.086,6.01,glow,1);
     put(6.82,.012,0,3.11,.022,6.01,0x60616c);
     put(7.82,.37,0,.53,.52,5.62,blue,5);
     for(let w=-2.25;w<3;w+=1.5){
       put(5.32,1.46,w-.75,.14,2.27,.092,steel,2);
       put(5.32,.32,w,.17,.08,1.52,black);
       if(k<0||Math.abs(w)>1)put(5.36,1.45,w,.029,2.15,1.39,0x557486,k<0?16:0);
       put(8.105,1.45,w,.045,1.32,1.29,black);
     }
     if(i%3===2&&i!==5){
       sign('Istora   →  '+(i+10),k*2.469,3.049,z-2,2.37,.419,'#eaf1f9','#13295d');
       for(const a of [-1,1])put(2.469+a*.71,3.519,-2,.03,.75,.03,steel);
     }
     if(i>=0&&i<9){
       person(s,k*(3.4+.7*rand()),z+rand()*3,k*1.52+rand(),{size:.93+.12*rand()});
       if(k>0)person(s,7.6,z,-1.57,{sit:true});
       if(i%2===0)person(s,k*(2.7+rand()),z-1.84,k*1.24,{size:.985});
       for(let q=0;q<4;q++)put(.657,.63+q*.68,0,.009,.009,1.2,0x363846);

     }
   }
 }
 return s.finish()
}
export function carriage(){
 const s=set('carriage',true),{box,cyl,sign}=s;
 const ring=new T.TorusGeometry(.083,.013,6,15);
 for(let i=-1;i<11;i++){
   const z=-i*4.8,door=i%2===0;
   box(0,2.358,z,3.18,.181,4.81,0xc4c3c0,5);
   box(0,2.235,z,.58,.084,4.8,0xaaa9a7,2);
   for(const k of [-1,1]){
     const put=(x,y,o,w,h,d,c,m=0)=>box(x*k,y,z+o,w,h,d,c,m);
     for(let n=0;n<5;n++)put(.27+n*.029,2.17,0,.011,.05,4.78,0x535760);
     put(.65,2.212,0,.235,.085,4.7,glow,1);
     put(.98,2.146,0,.338,.235,4.8,white,5);
     put(1.366,1.15,0,.207,2.31,4.83,0xe1dfda,5);
     put(1.227,1.879,0,.088,.184,4.79,steel,2);
     put(1.208,1.975,0,.043,.07,4.78,0xb9232a,5);
     put(1.205,1.666,0,.047,.073,4.79,steel,2);
     put(1.17,1.073,0,.163,1.14,4.49,0x222d39,7);
     put(1.079,1.063,0,.042,1.06,4.423,0x506476,16);
     put(1.03,.459,0,.41,.124,4.59,blue,5);
     put(1.177,.686,0,.164,.523,4.6,0x337da7,5);
     put(1.07,.206,0,.48,.387,4.64,steel,2);
     put(.749,.02,0,.043,.032,4.77,0x313237);
     for(const z1 of [-1.47,1.47]){
       put(1.114,1.782,z1,.013,.102,2.089,0x8b939b,2);
       for(let j=0;j<9;j++)put(1.102,1.803,z1-.653+j*.175,.012,.048,.072,j===2?0xff6353:0xeeeeec,5)
     }
     put(.287,2.215,1.85,.71,.053,.021,0x585b61,2);
     if(door){
       put(1.054,1.01,0,.086,2.,1.579,0xdbe2e8,2);
       for(const a of [-1,1])put(.994,1.271,a*.38,.048,.871,.611,0x455c79,16);
       put(.976,1.0,0,.042,2,.028,black);
       put(.829,.023,0,.244,.027,1.68,yellow,5);
     }
     for(const a of [-1,1]){
       cyl(k*.78,1.144,z+a*1.75,.021,2.203,steel,2);
       cyl(k*1.055,1.868,z+a*1.75,.017,.56,steel,2,0,Math.PI/2);
     }
     cyl(k*.765,2.036,z,.021,4.839,steel,2,Math.PI/2);
     for(let n=-2.1;n<2.33;n+=.547){
       put(.765,1.961,n,.017,.156,.038,0x343e48);
       s.solid(ring,k*.765,1.829,z+n,1,1,1,0xe0ded8,5,-k*.6)
     }
     if(i>=0&&i<9){
       person(s,k*.838,z+1.26,-k*1.57,{sit:true});
       person(s,k*.838,z-1.34,-k*1.57,{sit:true});
       if(i%2===(k>0?1:0))person(s,k*.637,z-.27,-k*1.35,{raised:true,size:.975,shirt:i===2?0xb12228:undefined})
     }
   }
   if(i===9){
     for(const a of [-1,1])box(a*.983,1.11,z+2.38,.944,2.22,.096,steel,2);
     box(0,2.117,z+2.38,2.82,.23,.12,black);
     sign('Bundaran HI    ↑',0,2.08,z+2.451,1,.17,'#202128','#ffa742')
   }
 }
 return s.finish()
}
export function tube(mode){
 const s=set('tube'+mode),{box,cyl}=s;
 const ring=new T.TorusGeometry(3.07,mode===2?.022:.045,5,48);
 const back=mode===2?0x19151b:mode?0x63361f:0x373d46;
 // Repeated precast segments, service conduits and the unfinished alignment.
 for(let i=0;i<55;i++){
   const z=12-4*i;
   if(mode!==2)s.solid(new T.CylinderGeometry(3.14,3.14,4.05,42,1,true),0,0,z,1,1,1,back,15,0,Math.PI/2);
   s.solid(ring,0,0,z,1,1,1,mode?0xaf8265:0x333a41,mode===2?1:2);
   for(let j=0;j<12;j++){
     const a=j*Math.PI/6;
     if(mode===2||!mode||j%3===0)
       cyl(3*Math.cos(a),3*Math.sin(a),z,mode===2?.011:.018,4.08,mode?0xf4a561:0x32333b,mode?1:0,Math.PI/2);
   }
   if(mode!==2){
     box(0,-2.505,z,3.73,.17,4.039,mode?0x8d552d:0x48505c,5);
     if(mode===0)for(const k of [-1,1])box(k*.535,-2.39,z,.068,.076,4.039,0xc9d4dc,5);
     box(1.44,2.66,z,.123,.08,3.71,mode?0xffb875:0xeef6ff,1)
   }
 }
 return s.finish()
}
