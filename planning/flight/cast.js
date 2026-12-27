// Jointed figures in metres. Local +Z faces the camera, hips at 0.91 m.
import * as T from 'three';
import {pick,rand} from './studio.js';
const fabric=new T.SphereGeometry(.5,20,12,0,Math.PI*2,0,Math.PI/2);
const profile=points=>new T.LatheGeometry(points.map(([y,x])=>new T.Vector2(x,y)),16);
const jacket=profile([[0,.01],[.008,.171],[.052,.182],[.068,.175],[.09,.19],[.14,.175],[.26,.172],[.4,.206],[.49,.211],[.54,.158],[.58,.065],[.58,.001]]);
import {face,cloth,grip,typing} from './tailor.js';
import {set} from './studio.js';
export function person(s,x,z,angle,options={}){
 const seat=options.sit||options.code,code=!!options.code, raised=options.raised,umbrella=options.umbrella;
 const parent=s;
 s=set('performer');
 const scale=options.size||(.92+.12*rand());
 const base=seat?(code?.526:.574):.926, lean=code?.11:seat?.038:0;
 const {oval:ball,box,beam:line,solid:shape}=s;
 const skin=code?0xc8936e:pick([0xc58e6c,0xa56943,0xd69d78,0xf4c69f,0xbc7d57]);
 const top=options.shirt||pick([0x304455,0x8f5c42,0x202433,0xacb9c7,0xbc5445,0x978473,0x30292d,0xede0cb,0xe0c194]);
 const pants=code?0x0c1a2b:pick([0x234063,0x262833,0x24232b,0x14151a,0x494040]);
 const m=code?22:0,dark=0x12101a;
 shape(jacket,0,base-.04,0,1,1,.66,top,m,0,lean*1.95);
 const style=code?0:raised?0:Math.floor(Math.abs(x*29+z*3+top*.0001))%5;
 if(!code){
    // Vary commuter silhouettes and layer jackets over shirts.
    line([0,base+.066,.12],[0,base+.45,.147],.005,0x232332);
    if(style===1||style===4){
      for(let k of [-1,1])line([k*.16,base+.473,.068],[k*.139,base+.167,.105],.022,0x141722);
      ball(0,base+.26,-.147,.318,.41,.171,style===4?0x934124:0x172535);
      box(0,base+.177,-.234,.233,.132,.034,0x252536);
    }
    if(style===2){
      ball(0,base+.21,0,.403,.61,.286,0x202732);
      line([-.175,base+.48,.016],[.195,base+.034,.094],.025,0x81492f);
    }
 }

 ball(0,base+.448,lean,.402,.133,.239,top,m);
 line([0,base+.46,lean],[0,base+.61,lean+.028],.051,skin,3);
 face(s,0,base+.632,lean+.046,skin,style,code,seat);
 if(code){
    shape(jacket,0,base+.427,lean-.04,.69,.153,.513,0x202d45,22,.22);
    for(let k of [-1,1])line([k*.053,base+.46,lean+.07],[k*.055,.82,.238],.003,0xb8c5c8,12);
 }else{
    for(let k of [-1,1])line([k*.032,base+.494,.092],[k*.061,base+.34,.128],.004,top);
 }
 const stride=seat||options.walk?0:rand()*.206;
 ball(0,base+.005,0,.352,.179,.239,pants);
 for(let a of [-1,1]){
   const hip=[a*.09,base+.04,0],knee=[a*.105,seat ? .493:.51,seat ? .42:.035+a*stride*.51],foot=[a*.113,.082,seat ? .397+a*.046:a*stride];
   cloth(s,[hip,knee,foot],[.084,.098,.091,.082,.075,.078,.072,.064,.065,.072,.058],pants,0,1.04);
   ball(foot[0],.068,foot[2]+.054,.121,.129,.266,dark,2);
   ball(foot[0],.025,foot[2]+.061,.122,.05,.284,0x575760);
   const sh=[a*.176,base+.426,lean*.86];
   const high=a===1&&(raised||umbrella);
   let hand=code?[a*.091,.802,.445]:seat?[a*.136,base+.045,.354]:high?[.195,1.347,.168]:[a*.236,base-.096,.069-a*stride];
   let elbow=[a*(high?.262:.217),code?.762:high?base+.234:base+.178,high?.175:seat?.148:.014-a*stride*.8];
   if(high&&raised){
     const [tx,ty,tz,rot]=options.ring;
     const c=Math.cos(angle),q=Math.sin(angle);
     const mid=[((tx-x)*c-(tz-z)*q)/scale,ty/scale,((tx-x)*q+(tz-z)*c)/scale];
     hand=[mid[0],mid[1]-.072,mid[2]-.015];
     elbow=[.254,1.535,.309];
     grip(s,mid,skin,rot-angle)
   }else if(code)typing(s,a,skin);
   else{
     const [u,v,w]=hand;ball(u,v,w,.069,.105,.069,skin,3);
     for(let j=0;j<4;j++)line([u+.001*j,v-.028,w-.025+j*.016],[u-.009*a,v-.079+.004*j,w-.014+j*.016],.009,skin,3);
     line([u,v,w+.023],[u-.03*a,v-.041,w+.044],.013,skin,3)
   }
   cloth(s,[[sh[0]*.66,sh[1]+.021,sh[2]],sh,elbow,hand],
     [.084,.089,.083,.083,.073,.072,.059,.068,.063,.068,.056,.052,.054,.043,.045,.039],top,m);
 }
 if(umbrella){
   line([.2,1.15,.162],[.2,2.087,.162],.012,dark,2);
   shape(fabric,.176,1.852,.153,1.23,.39,1.22,umbrella,0);
   for(let i=0;i<8;i++){
     const b=i*Math.PI/4;line([.176,2.053,.15],[.176+.603*Math.sin(b),1.852,.15+.603*Math.cos(b)],.006,0x3a3535)
   }
 }

 const actor=s.finish().world;actor.scale.setScalar(scale);
 actor.position.set(x,0,z);actor.rotation.y=angle;
 if(!seat&&!options.walk&&!raised){
   const direction=style%2?1:-1;
   actor.userData.pose=t=>{
     const phase=(z+x)*5;
     actor.rotation.y=angle+.041*Math.sin(t*.84+phase);
     actor.children[0].rotation.y=.14*direction+.12*Math.sin(t*.76+phase);
     actor.children[0].rotation.x=.04+.054*Math.cos(t*.71+phase)
   }
 }
 if(raised)actor.userData.pose=t=>{
   // Deflect the torso around the loop rather than translating the grip.
   const q=.014*Math.sin((t-32.4)*3.4)*T.MathUtils.smoothstep(t,32.4,32.8);
   const [gx,gy,gz]=options.ring;
   const pivot=new T.Vector3(gx-x,gy,gz-z).applyAxisAngle(new T.Vector3(0,1,0),-angle);
   actor.rotation.z=q;
   actor.children[0].rotation.y=.42*Math.sign(x)+.1*Math.sin(t*2);
   actor.position.copy(new T.Vector3(gx,gy,gz)).sub(pivot.applyQuaternion(actor.quaternion));
 };
 if(!code&&!seat&&parent.world.name!=='Gambir'){
   const projection=new T.Mesh(new T.PlaneGeometry(.95,1.75),new T.ShaderMaterial({
     transparent:true,depthWrite:false,
     vertexShader:'varying vec2 coord; void main(){coord=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
     fragmentShader:'varying vec2 coord; void main(){float soft=exp(-dot(coord,coord)*22.);float core=exp(-dot(coord+vec2(0.,.117),coord+vec2(0.,.117))*87.);gl_FragColor=vec4(.008,.009,.016,.44*soft+.35*core);}'
   }));
   projection.rotation.x=-Math.PI/2;
   projection.position.set(0,.012,-.205);
   if(options.walk)projection.userData.pose=t=>{projection.position.z=.93*(t-12.1)-.205};
   actor.add(projection)
 }
 parent.world.add(actor)
}
