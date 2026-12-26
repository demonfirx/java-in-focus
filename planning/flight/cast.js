// Jointed figures in metres. Local +Z faces the camera, hips at 0.91 m.
import * as T from 'three';
import {pick,rand} from './studio.js';
const fabric=new T.SphereGeometry(.5,20,12,0,Math.PI*2,0,Math.PI/2);
const profile=points=>new T.LatheGeometry(points.map(([y,x])=>new T.Vector2(x,y)),16);
const jacket=profile([[0,.01],[.008,.171],[.052,.182],[.068,.175],[.09,.19],[.14,.175],[.26,.172],[.4,.206],[.49,.211],[.54,.158],[.58,.065],[.58,.001]]);
const head=profile([[-.126,.012],[-.115,.049],[-.061,.081],[-.012,.093],[.069,.091],[.114,.062],[.138,.006]]);
const hair=profile([[-.061,.004],[-.055,.094],[-.028,.105],[.019,.113],[.064,.101],[.112,.069],[.136,.005]]);
const thigh=profile([[-.5,.067],[-.43,.074],[-.32,.064],[-.25,.074],[-.01,.098],[.136,.078],[.32,.095],[.46,.095],[.5,.06]]);
export function person(s,x,z,angle,options={}){
 const seat=options.sit||options.code,code=!!options.code, raised=options.raised,umbrella=options.umbrella;
 const scale=options.size||(.92+.12*rand());
 const cs=Math.cos(angle),sn=Math.sin(angle);
 const base=seat ? .54:.926, lean=code ? .13:seat ? .065:0;
 const point=(a,b,c)=>[x+(cs*a+sn*c)*scale,b*scale,z+(cs*c-sn*a)*scale];
 function ball(a,b,c,w,h,d,r,k=0){s.oval(...point(a,b,c),w*scale,h*scale,d*scale,r,k,angle)}
 function box(a,b,c,w,h,d,r,k=0){s.box(...point(a,b,c),w*scale,h*scale,d*scale,r,k,angle)}
 function line(a,b,r,c,k=0){s.beam(point(...a),point(...b),r*scale,c,k)}
 function shape(g,a,b,c,w,h,d,col,k=0,theta=0){s.solid(g,...point(a,b,c),w*scale,h*scale,d*scale,col,k,angle,theta)}
 const skin=code?0xe7b387:pick([0xc58e6c,0xa56943,0xd69d78,0xf4c69f,0xbc7d57]);
 const top=options.shirt||pick([0x304455,0x8f5c42,0x202433,0xacb9c7,0xbc5445,0x978473,0x30292d,0xede0cb,0xe0c194]);
 const pants=code?0x0c1a2b:pick([0x234063,0x262833,0x24232b,0x14151a,0x494040]);
 const m=code?12:0,dark=0x12101a;
 shape(jacket,0,base-.04,0,1,1,.66,top,m,lean*1.95);
 ball(0,base+.514,lean,.212,.14,.181,top,m);
 line([0,base+.455,lean],[0,base+.657,lean+.023],.067,skin,3);
 const hy=base+.67,hz=lean+.035;
 shape(head,0,hy,hz,1,1,1.05,skin,3,code ? .14:0);
 shape(hair,0,hy+.061,hz-.029,.952,.795,1.017,dark,0,-.22);
 for(let q=-4;q<=4;q++){
   ball(q*.018,hy+.069+Math.sin(q)*.009,hz+.048-Math.abs(q)*.009,.056,.065,.081,dark)
 }
 for(const k of [-1,1]){
   ball(k*.083,hy+.023,hz-.009,.036,.079,.099,dark);
   ball(k*.029,hy-.017,hz+.088,.029,.012,.018,0x392725);
   ball(k*.03,hy-.016,hz+.096,.005,.006,.007,0xb3967a);
 }
 ball(0,hy-.023,hz-.074,.166,.174,.089,dark);
 if(rand()<.38&&!code)ball(0,hy-.11,hz-.086,.211,.39,.132,dark);
 for(const a of [-1,1]){
   ball(a*.086,hy-.025,hz,.032,.065,.036,skin,3);
   ball(a*.032,hy-.012,hz+.089,.026,.009,.009,dark);
   line([a*.016,hy+.006,hz+.093],[a*.052,hy+.009,hz+.08],.005,0x302524);
   if(code)ball(a*.097,hy-.015,hz,.052,.132,.112,0x090d11,2)
 }
 ball(0,hy-.035,hz+.095,.027,.047,.031,skin,3);
 ball(0,hy-.078,hz+.081,.056,.009,.012,0x723f37);
 const stride=seat?0:rand()*.206;
 if(!code){
   ball(0,base+.477,lean,.246,.068,.219,top);
   for(const k of [-1,1]){
     const hem=top===0xdf1726?0xc32033:top;
     line([k*.031,base+.485,lean+.102],[k*.052,base+.348,lean+.126],.004,hem);
   }
 }else{
   for(const side of [-1,1]){
     line([side*.099,.956,.011],[side*.192,.935,.095],.007,0xabb2b9,12);
     line([side*.182,.934,.083],[side*.244,.699,.162],.005,0xe3e4eb,12);
   }
   for(let j=0;j<5;j++)ball(0,.588+j*.048,.036,.346,.046,.208,0x22324e,12)
 }

 function fitted(a,b,w,col,k=0){
   const p=new T.Vector3(...point(...a)),q=new T.Vector3(...point(...b)),mid=p.clone().lerp(q,.5);
   const rot=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),p.clone().sub(q).normalize());
   s.solid(thigh,...mid.toArray(),w*scale,p.distanceTo(q)+.044,w*scale,col,k,0,0,0,rot)
 }
 for(const a of [-1,1]){
   const hip=[a*.09,base,0],knee=[a*.105,seat ? .495:.51,seat ? .432:.044+a*stride*.62],foot=[a*.124,.082,seat ? .36+a*.08:a*stride];
   fitted(hip,knee,1.07,pants);fitted(knee,foot,.81,pants);
   ball(...knee,.153,.162,.164,pants);
   ball(foot[0],.068,foot[2]+.054,.131,.132,.269,dark,2);
   ball(foot[0],.027,foot[2]+.061,.14,.054,.284,0x706e76);
   const sh=[a*.185,base+.406,lean*.87];
   const high=a===1&&(raised||umbrella);
   const elbow=[a*(high ? .27:.207),high?base+(umbrella ? .229:.635):base+.158,high ? .143:seat ? .175:.012-a*stride*.82];
   const hand=code?[a*.097,base+.236,.518]:seat?[a*.143,base+.081,.388]:high?[.201,umbrella?1.37:1.923,.162]:[a*.235,base-.123,.08-a*stride];
   ball(...sh,.152,.182,.158,top,m);ball(...elbow,.138,.15,.133,top,m);
   fitted(sh,elbow,.84,top,m);fitted(elbow,hand,.68,top,m);
   ball(...hand,.082,.116,.092,skin,3);
   if(!high)line([hand[0],hand[1]-.008,hand[2]],[hand[0]-.033*a,hand[1]-.022,hand[2]+.033],.015,skin,3);
   if(code){
     for(let i=0;i<4;i++)line([hand[0]+(i-2)*.016,hand[1],hand[2]],[hand[0]+(i-2)*.017,hand[1]-.017,hand[2]+.087],.008,skin,13);
     const seam=([x,y,z])=>[x+a*.054,y+.014,z];
     line(seam(sh),seam(elbow),.004,0xdee8ef,12);line(seam(elbow),seam(hand),.004,0xdee8ef,12)
   }
 }
 if(umbrella){
   line([.2,1.15,.162],[.2,2.087,.162],.012,dark,2);
   shape(fabric,.176,1.852,.153,1.23,.39,1.22,umbrella,0);
   for(let i=0;i<8;i++){
     const b=i*Math.PI/4;line([.176,2.053,.15],[.176+.603*Math.sin(b),1.852,.15+.603*Math.cos(b)],.006,0x3a3535)
   }
 }
}
