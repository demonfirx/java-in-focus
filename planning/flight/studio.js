import {optics,lighting} from './optics.js';
// The film set uses Y up, forward toward negative Z, in metres.
import * as T from 'three';
import {noise} from './look.js';
const up=new T.Vector3(0,1,0);
export const V=(...xyz)=>new T.Vector3(...xyz);
let seed=41;
export function rand(){return (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296}
export const pick=list=>list[Math.floor(rand()*list.length)];
const cube=new T.BoxGeometry(),sphere=new T.SphereGeometry(.5,10,8),pole=new T.CylinderGeometry(.5,.5,1,10);
const palette=new Map();
const color=num=>{if(!palette.has(num))palette.set(num,[num>>16&255,num>>8&255,num&255]);return palette.get(num)};
export const U=optics();
for(const name of ['sec','blackout','wire','heat','rain','reflecting','water','dark','clock','phase','land','storm','rush','flash','sweep','scan','slew','air','intro','mosaic','noiseAmount'])U[name]={value:0};
U.keyDown={value:0};
U.echo={value:new T.Vector4(-1,-1,-1,-1)};U.contact={value:0};
U.phase.value=2;U.res={value:new T.Vector2()};U.mirrorImage={value:null};U.skyTint={value:0};
const stone=new T.ShaderMaterial({side:T.DoubleSide,uniforms:U,vertexShader:`
attribute vec4 tint;
varying vec4 pigment;varying vec3 n,p;
uniform float sec,scan,keyDown;
void main(){
 vec3 pt=position;
 if(tint.a==21.){
   float finger=(1.-smoothstep(.008,.011,abs(pt.x+.056)))*smoothstep(.51,.557,pt.z);
   pt.y-=.0166*keyDown*finger;
 }
 if(tint.a==29.){
   float close=1.-smoothstep(.035,.104,abs(sec-52.47));
   pt.z-=(1.-close)*.031;
 }
 if(tint.a==27.)pt.y-=.0017*keyDown;
 // First the street plan resolves, then the taller volumes emerge.
 if(scan>0.)pt.y=min(pt.y,12.)+max(0.,pt.y-12.)*smoothstep(143.,315.,scan);
 vec4 world=modelMatrix*vec4(pt,1.);
 p=world.xyz;n=mat3(modelMatrix)*normal;pigment=tint;
 gl_Position=projectionMatrix*viewMatrix*world;
}`,fragmentShader:noise+lighting+`
uniform vec4 echo;
uniform float sec,blackout,reflecting,air,wire,scan,heat,water,dark;
varying vec4 pigment;varying vec3 n,p;
float line(float a,float d){float w=fwidth(a)+.00001;return (1.-smoothstep(d,d+w,abs(fract(a+.5)-.5)))*(1.-smoothstep(.22,.8,w));}
void main(){
 vec3 P=p;P.y*=1.-2.*reflecting;
 vec3 N=normalize(n);N.y*=1.-2.*reflecting;
 vec3 V=normalize(cameraPosition-P);
 float dist=length(cameraPosition-P);
 // Leave the ground in the depth buffer while a foreground building is
 // outside the wave. Its unlit top must not erase blocks behind it.
 if(scan>0.&&P.y>1.&&length(P.xz)>scan+33.)discard;
 vec3 L=normalize(vec3(.46,.74,.34));
 float material=floor(pigment.a+.5);
 vec3 axis=abs(N.x)>.71?vec3(0,0,1):vec3(1,0,0);
 vec2 mapping=vec2(dot(P,axis),abs(N.y)>.71?P.z:P.y);
 vec4 tile=texture2D(rockMap,mapping*vec2(1.2,.91));
 float rough=mix(.12,.85,tile.b);
 float relief=material==2.||material==7.||material==8.? .068:
                material==3.||material==21.? .105:.32;
 N=perturb(N,axis,tile.rg,relief);
 float light=max(dot(L,N),0.);
 float rim=pow(clamp(1.-abs(dot(N,V)),0.,1.),3.);
 float k=floor(pigment.a+.5);
 vec3 rgb=pigment.rgb/255.;
 float grit=noise(P.xz*3.+P.y*2.)-.5;
 float high=pow(abs(dot(N,normalize(V+L))),mix(75.,14.,rough));
 vec3 c=rgb*(vec3(.27,.30,.395)+vec3(.52,.47,.395)*light+.1*grit)+.11*rim;
 float power=1.-blackout;
 if(k==1.) c=rgb*1.19;
 if(k==14.){
   vec2 grid=vec2(P.z*.83,P.y*1.13);
   float panel=hash(floor(grid));
   float streak=.57+.4*hash(floor(vec2(P.z*3.,P.y*2.7)));
   c=vec3(.97,.768,.55)*streak*(.47+.53*panel)
        *(1.-.62*line(grid.x,.036))*(1.-.34*line(grid.y,.04));
   c+=vec3(.22,.19,.14)*max(0.,1.-abs(P.y-2.45)*3.);
 }
 if(k==15.)c=rgb*(.88+.174*grit+.099*sin(P.z*1.84))+.08*high;
 if(k==2.) c=rgb*(.34+.48*light)+high*.42+rim*.165+.055*sin(N.y*13.);
 if(k==3.) c=rgb*(.48+.5*light)+vec3(.18,.12,.07)*rim;
 if(k==4.) c*=.63+.33*noise(P.xy*23.+P.z*16.);
 if(k==5.) c=rgb*(.49+.36*light+.085*grit);
 if(k==6.) c=rgb*(.62+.31*light+.33*noise(P.xz*vec2(8.,143.)+P.y*42.))+.15*high;
 if(k==7.) c=rgb*(.14+.44*abs(N.y))+.17*rim+.16*high;
 if(k==8.){
   float x=abs(N.x)>.71?P.z:P.x;
   vec2 cell=vec2(x*.44,P.y*.288);
   float f=hash(floor(cell));vec2 st=fract(cell);
   float pane=smoothstep(.02,.14,st.x)*(1.-smoothstep(.76,.97,st.x))*smoothstep(.14,.32,st.y)*(1.-smoothstep(.67,.88,st.y));
   float face=1.-smoothstep(.45,.86,abs(N.y));
   float on=smoothstep(.762,.845,f+.13*hash(floor(cell*vec2(.12,1.))));
   vec3 lamp=mix(vec3(.76,.85,1.),vec3(1.,.8,.55),smoothstep(.31,.67,hash(floor(cell*.1))))*(.53+.43*f);
   float far=smoothstep(.35,1.55,length(fwidth(cell)));
   float grid=line(cell.y,.012)+line(cell.x*.24,.011)*.38;
   c=rgb*(.55+.26*light+.2*grit)+.046*rim;
   c+=face*(.87*lamp*mix((.045+on*.81)*pane,.049+f*.071,far)*power+.043*grid);
   c+=vec3(.16,.075,.031)*exp(-P.y*.16);
   float ducts=line(cell.x*.119,.021);
   float ribbon=line(P.y/11.,.029);
   float reflection=noise(vec2(.061*x,P.y*.033))*.041+.043*pow(max(0.,1.-abs(dot(V,N))),2.);
   c+=face*vec3(.43,.52,.91)*(reflection+.053*hash(floor(cell*vec2(.09,.23))));
   c+=vec3(.075,.039,.028)*exp(-abs(P.y-8.)*.24);
   c+=wire*(1.-.92*smoothstep(97.,144.,P.y-25.*(sec-24.47)))*(1.-smoothstep(236.,490.,dist))*(grid*vec3(.34,.607,.8)+vec3(.036,.104,.141)*ducts+.43*ribbon*vec3(.49,.85,1.))*(.15+.85*face);
   if(wire>0.){
     float stack=1.-smoothstep(97.,144.,P.y-25.*(sec-24.47));
     c=mix(c,c*vec3(1.2,1.06,.89)+vec3(.077,.034,.013)*face,wire*(1.-stack));
   }
   if(heat>0.)c=mix(c,vec3(.108,.052,.166)+.18*grid*vec3(.63,.32,.69)+rim*.09,heat);
 }
 if(k==9.){
   c=rgb*(.8+grit*.25);
   float bulbs=exp(-.12*abs(abs(P.x)-16.))*smoothstep(52.,108.,abs(P.z));
   c+=vec3(.294,.181,.097)*bulbs*(.65+.34*cos(P.z*.449));
 }
 if(k==23.){
   float r=length(P.xz);
   float ripples=noise(P.xz*2.+sec*.7)*.27+.73;
   c=vec3(.026,.067,.10)*ripples;
   float caustic=pow(.5+.5*cos(P.x*2.1+sec+4.*noise(P.xz*.71+sec*.33))*cos(P.z*2.-sec*.6),4.);
   c+=vec3(.11,.27,.33)*(caustics(P.xz*.66,sec)+caustic);
   c+=vec3(.38,.61,.87)*ripples*(exp(-abs(r-23.)*.76)+.39*exp(-abs(r-12.)*.7));
   c+=vec3(.39,.23,.095)*ripples*exp(-.1*abs(P.x))*(.45+.49*sin(17.*P.z+sec*3.));
 }
 if(k==10.)c=rgb*(.9+.13*grit);
 if(k==19.){
   // Segment joints, damp concrete and bolt recesses inside the tunnel.
   vec2 uv=vec2(P.z*.7,atan(P.y,P.x)*1.91);
   float joint=max(line(uv.x,.016),line(uv.y,.012));
   float wet=noise(uv*vec2(1.7,8.))*.29+grit*.14;
   float lamp=pow(.5+.5*cos(P.z*.79),6.)*.48;
   c=rgb*(.52+.34*light+wet+.6*lamp)*(1.-.61*joint)+lamp*vec3(.32,.196,.067)*max(.02,P.y*.24);
   c+=pow(max(0.,cos(P.z*.42)),7.)*max(0.,1.-abs(P.x)*.341)*.14;
 }
 if(k==20.){
   float stripe=line(P.y*5.,.064);
   c=rgb*(.67+light*.45-.39*stripe+.14*grit)+.07*rim;
 }
 if(k==16.){
   float glint=.5+.5*cos(P.z*1.308+N.y*2.9);
   float stripe=pow(.5+.5*cos(P.y*5.04+P.z*.1),7.);
   float passing=pow(.5+.5*sin(P.z*.67-sec*8.4),10.);
   c=rgb*(.377+.12*glint)+.092*stripe+.031*grit;
   c+=vec3(.11,.16,.23)*passing+.078*rim;
   c+=vec3(.27,.194,.082)*passing*step(.37,hash(floor(P.zy*vec2(.33,4.1))));

 }
 if(k==17.)c=rgb*(.96+.072*grit-.2*line(P.y*16.,.038))+.014*rim;
 if(k==18.)c=rgb*(.32+.48*light+.15*grit);
 if((k<6.||k==12.) && P.y<3.){
    float floorShade=smoothstep(-.08,.65,P.y);
    c*=.48+.52*floorShade;
    if(air==0.){
      float led=.82+.15*cos(P.z*3.27);
      c*=led;
      c+=vec3(.081,.088,.089)*high;
    }
    if(water>.0&&blackout<.5){
      c*=.85+.18*sin(P.z*1.34);
      c+=vec3(.16,.057,.022)*rim;
      c+=vec3(.014,.09,.14)*max(-N.x,0.)*rim;
    }
 }
 if(k==8.&&wire>0.){
   float sector=1.-smoothstep(150.,290.,length(P.xz));
   c=mix(c,c*vec3(.63,.727,.75),sector*wire);
 }

 if(k==11.){
   float lightWell=.5+.5*cos(P.x*1.08);
   float patina=noise(P.xy*vec2(.6,.17));
   c=rgb*(.571+.077*grit+.056*patina+.293*lightWell*exp(-P.y*.13));
   c*=1.-.28*line(P.y*1.54,.036)*step(6.75,abs(P.x));
   c+=vec3(.09,.085,.076)*rim;
 }
 if(k==12.)c=rgb*(.75+.43*light+.38*rim);
 if(blackout>0.){
   float nearDesk=exp(-2.88*length((P-vec3(.32,1.13,-.11))*vec3(1.,1.23,1.)));
   c=mix(c, c*vec3(.19,.28,.48)+rgb*vec3(.055,.063,.09)+vec3(.014,.02,.047),blackout);
   c+=blackout*nearDesk*rgb*vec3(1.52,1.25,.97);
   if(k==12.)c=rgb*(.44+.35*light)+.084*rim+rgb*nearDesk*vec3(1.,.74,.42);
   vec3 deskLight=vec3(.203,1.185,-.14)-P;
   float nl=max(0.,dot(normalize(deskLight),N));
   float cone=smoothstep(-.1,.6,dot(normalize(deskLight),normalize(vec3(.58,.8,.0))));
   float falloff=cone/(.23+dot(deskLight,deskLight)*4.1);
   c+=(rgb*(.25+.67*nl)+vec3(.26)*rim)*falloff*vec3(1.14,.924,.788);
   if(k==6.)c*=vec3(.86,.8,.725);
   if(k==3.)c+=rgb*vec3(.34,.27,.23);
   if(k==18.)c=vec3(.24,.26,.29)*(.36+light)+.37*high+.07*rim;
   if(P.y<.2)c*=.64+P.y;

   if(k==3.)c=min(c*.49,vec3(.89,.634,.434));
   if(k==12.)c=c*.68;
   float keyLight=max(0.,dot(N,normalize(vec3(-.18,.92,-.133)-P)));
   c+=vec3(.18,.29,.43)*keyLight*exp(-3.5*length(vec3(-.18,.92,-.133)-P));
   if(k==13.)c=rgb;
 }
 if(k==13.)c=rgb*1.08;
 if(k==28.)c=vec3(1.,.71,.29)*(.8+.37*noise(P.xy*4.));
 if(k==29.)c=rgb*vec3(.55,.45,.38);
 if(k==27.)c=rgb*.65;
 if(k==30.||k==27.){
    float occlusion=length((P.xz-vec2(-.115,.032))*vec2(1.,1.7));
    c=vec3(.225,.234,.268)*(.42+.58*max(0.,N.y))*(.68+.32*smoothstep(.01,.11,occlusion))+.047*high;
 }
 if(k==25.)c=rgb*(.58+.3*light);
 if(k==26.)c=rgb*(.63+light)+.03*high+.027*rim;
 if(k==21.)c=rgb*(.482+.29*light+.23*grit)+vec3(.14,.083,.039)*rim;
 if(k==22.)c=rgb*(.36+.25*light+.08*grit)+.055*rim+rgb*vec3(.18,.25,.41)*max(N.z,0.);
 if(k==3.&&blackout<.1){
   float wrap=.7+.38*max(dot(N,vec3(.46,.617,-.56)),0.);
   c=c*wrap+vec3(.099,.046,.018)*rim;
 }
 if(scan>0.&&k==8.){
   float age=max(0.,scan-length(P.xz));
   float exposure=exp(-age*.0024)*(1.-smoothstep(290.,531.,age))*(1.-smoothstep(3.15,3.53,sec));
   float bands=1.-smoothstep(.055,.14+fwidth(P.y/3.45)*.62,abs(fract(P.y/3.45+.5)-.5));
   float flank=1.-abs(N.y);
   c+=vec3(.96,.674,.455)*exposure*(.077+flank*(.392*bands+.074*line((P.z+P.x)/4.,.013)));
 }
 // A sweep over the actual glass facade and a travelling strip in the train.
 if(sec>22.8 && sec<28.51 && k==8. && abs(P.z-21.5)<.105&&P.x>50.&&P.x<124.){
    vec3 source=vec3(65.+5.*smoothstep(23.,27.8,sec),119.-12.*smoothstep(26.71,28.31,sec),-46.);
    vec3 r=source-cameraPosition;
    vec3 target=cameraPosition+r*((21.5-cameraPosition.z)/r.z);
    float d=length(P.xy-target.xy);
    c+=vec3(1.,.69,.019)*(1.33*exp(-d*d*5.)+.34*exp(-d*.89))*smoothstep(22.8,23.71,sec);
 }
 if(echo.z>=0. && P.x>49. && P.x<125. && P.z<22.6 && (P.z>16.||(P.x<52.&&P.z>-47.))){
   float band=abs(P.y-(93.+echo.z*38.));
   float on=sin(3.14159*echo.z);
   c+=vec3(.83,.63,.2)*on*(.42*exp(-band*.43)+.38*exp(-band*3.));
 }
 if(echo.w>=0.){
   float depth=cameraPosition.z-P.z;
   float band=abs(depth-(1.+echo.w*14.));
   c+=vec3(.22,.165,.06)*exp(-band*2.5)*(1.-echo.w);
 }
 if(air>0.)c=mix(c,mix(vec3(.235,.161,.157),vec3(.081,.113,.18),blackout),1.-exp(-dist*.000346*air));
 // Thin-surface transmission, a separate oily highlight and cloth weave.
 if(k==3.||k==21.){
   vec3 key=normalize(mix(vec3(-.35,.75,.38),vec3(.45,.37,-.6),blackout));
   float back=pow(max(0.,dot(-V,key)),4.)*max(0.,dot(-N,key));
   float wrap=clamp((dot(N,key)+.35)/1.35,0.,1.);
   c*=.61+.41*wrap;
   c+=rgb*vec3(.38,.12,.055)*back+.084*high*vec3(1.,.83,.67);
   // RGB diffusion profile for skin. Longer scattering distance in red.
   float nd=dot(N,key);
   vec3 radius=vec3(.72,.38,.22);
   vec3 scatter=clamp((nd+radius)/(1.+radius),0.,1.);
   c+=fxOn[5]*rgb*(.51*(scatter-max(nd,0.))+.21*vec3(1.,.29,.13)*rim);
   c+=.018*(noise(P.xy*670.+P.z*270.)-.5);
 }
 if(k==26.)c=rgb*(.32+.66*light)+.041*high+.028*rim;
 if(k==22.)c+=.018*(noise(P.xy*540.+P.z*93.)-.5)+.028*rim;
 if(k==17.){
   float paper=sin(P.y*111.)*.5+.5;
   c=rgb*(.71+.25*light+.18*noise(P.xy*42.)-.14*paper)+vec3(.055,.016,.004);
 }
 if(k==1.&&air<.5)c*=.76;
 if(k==24.){
    float city=noise(vec2(P.x*.91-P.z*.59+sec*.44,P.y*.72));
    c=vec3(.055,.107,.17)+vec3(.16,.155,.14)*smoothstep(.44,.67,city)*.74+vec3(.09,.12,.16)*rim;
 }
 if(k!=1. && k!=13. && k!=28. && k!=8.){
   float shadow=shadeAt(P,dot(N,L));
   c*=mix(.56,1.,shadow);
   c+=(.034+.064*rim)*(1.-rough)*high;
 }
 gl_FragColor=vec4(c,1.);
}`});
const commuter=new T.ShaderMaterial({
  side:T.DoubleSide,uniforms:U,fragmentShader:stone.fragmentShader,
  vertexShader:stone.vertexShader.replace("vec3 pt=position;",`
   vec3 pt=position;
   float time=sec-12.1;
   float side=step(0.,pt.x);
   float phase=fract(.93*time+.5*side+modelMatrix[3].x*.17);
   float push=smoothstep(.55,1.,phase);
   float stride=.54-phase+push-.27;
   float knee=1.-smoothstep(.09,.935,pt.y);
   float swing=step(.17,abs(pt.x))*smoothstep(.62,.82,pt.y)*(1.-smoothstep(.92,1.36,pt.y));
   pt.z+=(knee-.58*swing)*stride+.93*time;
   pt.y+=.017*(1.-knee)*sin(12.56637*phase)+.079*knee*sin(push*3.14159);
   pt.x+=.015*cos(6.283*phase)*sign(pt.x)*smoothstep(.5,1.1,pt.y);
  `)
});
const ground=new T.ShaderMaterial({uniforms:U,vertexShader:`
varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,fragmentShader:noise+lighting+`
varying vec3 p;uniform vec4 echo;uniform sampler2D mirrorImage;uniform vec2 res; uniform float sec,water,blackout,dark;
void main(){
 vec2 uv=gl_FragCoord.xy/res,xy=p.xz;
 float r=length(cameraPosition-p);
 float puddle=noise(xy*.8)*.44+noise(xy*.18)*.42+noise(xy*5.)*.14;
 float rainClock=sec;
 float d=(noise(xy*vec2(3.,25.)+rainClock*.7)-.5)*mix(.009,.028,step(41.,sec))*water;
 d+=(puddle-.5)*.016;
 vec2 slope=vec2(noise(xy*35.),noise(xy.yx*51.))-.5;
 float wetArea=1.-smoothstep(.52,1.28,length((xy-vec2(.26,1.5))*vec2(.68,1.)));
 vec4 pores=texture2D(rockMap,xy*.72);
 slope+=pores.rg-.5;
 float rough=clamp(mix(.48,.05,wetArea)*water+.58*(pores.b-.31),.025,.96);
 vec3 normal=normalize(vec3(slope.x*rough,1.,slope.y*rough));
 float fres=pow(1.-clamp(dot(normal,normalize(cameraPosition-p)),0.,1.),5.);
 vec2 q=uv+rough*slope*.012+vec2(mix(.33,.81,step(41.,sec)),1.)*d;
 // Two small ripples from the projected coordinate of the reflected dot.
 float wake=0.;
 if(echo.x>=0.||echo.y>=0.){
   vec2 fromLight=xy-vec2(.26,1.5);
   float dist=length(fromLight);
   for(int i=0;i<2;i++){
     float age=echo[i];
     if(age<0.)continue;
     float edge=(dist-.07-age*.88);
     float w=(1.-age)*exp(-abs(edge)*14.);
     q.y+=w*sin(edge*42.)*.021;
     wake+=w;
   }
 }
 vec3 reflection=texture2D(mirrorImage,q).rgb*.4;
 for(int i=1;i<=3;i++){
   vec2 delta=vec2(0.,float(i)*(.00095+.0042*rough));
   reflection+=(texture2D(mirrorImage,q+delta).rgb+texture2D(mirrorImage,q-delta).rgb)*.1;
 }
 vec2 tile=xy*mix(1.55,.83,water);
 vec2 edge=abs(fract(tile+.5)-.5);
 float grout=1.-smoothstep(.004,.012+length(fwidth(tile)),min(edge.x,edge.y));
 float flicker=(hash(floor(tile))-.5)*.045;
 if(water>.5){
   // Rain expanding in small rings on the wet pavement.
   vec2 cell=xy*2.6;
   vec2 center=fract(cell)-.5;
   float dt=fract(hash(floor(cell))+.97*rainClock);
   float ripple=(1.-smoothstep(.006,.035+fwidth(dt),abs(length(center)-dt*.42)))*(1.-dt);
   reflection+=vec3(.17,.19,.235)*ripple*(1.-smoothstep(5.,16.,r));
 }
 vec3 color=mix(vec3(.18,.189,.211),vec3(.052,.066,.098),dark)*(.79+.35*puddle-.28*grout+flicker);
 float shine=mix(.164,.776,smoothstep(.33,.647,puddle)*water)+.10;
 if(water>.5&&blackout<.5&&sec<20.){
   vec2 footL=xy-vec2(-1.6,1.64);
   vec2 footR=xy-vec2(1.2,-.56);
   float contact=min(dot(footL,footL),dot(footR,footR));
   color*=1.-.8*exp(-contact*6.);
   float shoulder=smoothstep(4.8,6.6,abs(xy.x));
   color+=vec3(.238,.071,.032)*shoulder*(.5+.5*sin(xy.y*1.1));
   color+=vec3(.038,.026,.018)*cos(xy.x*1.73+xy.y*.17);
   color+=.12*(1.-smoothstep(.046,.065,abs(abs(xy.x)-5.89)))*(1.-smoothstep(.71,.73,fract(xy.y*.26)));
 }
 if(sec>9.19&&sec<15.67){
    shine=mix(shine,.93,wetArea)*(.69+.23*fres);
    float wet=length(xy-vec2(.26,1.5)+.015*slope);
    float found=smoothstep(11.96,12.99,sec);
    color+=vec3(1.,.7,.004)*found*(1.4*exp(-wet*wet*880.)+.23*exp(-wet*13.));
    float ao=length((xy-vec2(-1.16,1.62)-vec2(.221,.897)*(sec-12.1))*vec2(1.6,1.1));
    color*=1.-.8*exp(-ao*ao*6.);
 }
 color+=vec3(.28,.201,.097)*wake;
 color*=mix(.52,1.,shadeAt(p,.74))*(.81+pores.a*.4);
 color+=reflection*shine*(1.-.42*blackout)*(1.16-.48*rough);
 color+=vec3(.14,.09,.04)*water*wetArea*caustics(xy*2.28,sec)*smoothstep(9.,11.,sec);
 color+=blackout*vec3(.049,.059,.079)*(.68+puddle)*(1.-.64*smoothstep(22.,120.,r));
 if(blackout>.0){
   float lamp=length((xy-vec2(.12,-.26))*vec2(1.,1.33));
   color+=blackout*vec3(.329,.195,.114)*exp(-lamp*.82);
 }
 if(water<.5&&dark<.5){
   color*=.66+.34*smoothstep(.15,.72,abs(xy.x));
   color+=vec3(.08,.134,.166)*smoothstep(.28,.61,abs(xy.x));
 }
 if(water<.5){
   color+=vec3(.072,.069,.06)*(.714+.286*cos(p.z*1.05));
   color+=vec3(.06)*smoothstep(1.2,3.2,abs(p.x));
 }
 if(blackout>.5){
   float chair=length((xy-vec2(-.28,.61))*vec2(.94,1.35));
   color*=1.-.82*exp(-8.*chair*chair);
 }

 color+=vec3(.132,.103,.075)*smoothstep(12.,50.,r)*(1.-dark*.59);
 color+=vec3(.344,.258,.175)*exp(-length(xy-vec2(.4,-.11))*1.36)*blackout;
 if(blackout>.5){
   vec2 a=abs(xy)-vec2(.421,.282);
   color*=1.-.73*exp(-60.*length(a));
 }
 if(sec>11.5&&sec<15.67){
   vec2 hot=xy-vec2(.26,1.5)+.008*slope;
   hot.y*=.43;
   float radius=length(hot);
   float fadeIn=smoothstep(12.08,12.96,sec);
   color=mix(color,vec3(1.22,.79,.023),fadeIn*(1.-smoothstep(.021,.031,radius)));
 }
 color+=.011*(hash(gl_FragCoord.xy)-.5);
 gl_FragColor=vec4(color,1.);
}`});
const dome=new T.ShaderMaterial({uniforms:U,side:T.BackSide,depthWrite:false,depthTest:false,
vertexShader:'varying vec3 dir;void main(){dir=vec3(position.x,position.z,position.y);vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}',
fragmentShader:noise+lighting+`
uniform float blackout,clock;
varying vec3 dir;
void main(){
 vec3 r=normalize(dir);
 float el=abs(r.z);
 vec2 p=(r.xy/(el+.078)+vec2(.009*clock,0.))*.84;
 float n=noise(p)*.46+noise(p*2.78)*.28+noise(p*6.8)*.15+noise(p*13.5)*.075+noise(p*32.)*.035;
 vec3 horizon=vec3(.245,.145,.138)+vec3(.27,.079,.014)*exp(-el*63.)*(.55-.52*r.x);
 vec3 c=mix(horizon,vec3(.028,.032,.074),smoothstep(.0,.29,el));
 c+=vec3(.337,.213,.172)*(n-.34)*exp(-el*2.5);
 c*=1.-.37*smoothstep(.44,.68,n);
 gl_FragColor=vec4(c*(1.-blackout*.74),1.);
}`});
export function atmosphere(){
 const sky=new T.Mesh(cube,dome);sky.frustumCulled=false;sky.renderOrder=-90;return sky
}
const tmp=new T.Object3D(),pt=new T.Vector3(),nrm=new T.Matrix3();
export function set(name,wet=false){
 // A nested garment, head or walker must not reseed the whole street.
 if(name!=='performer'&&name!=='portrait'&&name!=='pedestrian')seed=1923;
 const world=new T.Group();world.name=name;
 let xyz=[],norm=[],col=[],indices=[];
 const chunks=[];
 function bake(){
   if(!indices.length)return;
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
   g.setAttribute('normal',new T.Float32BufferAttribute(norm,3));
   g.setAttribute('tint',new T.Uint8BufferAttribute(col,4));
   g.setIndex(indices);
   const m=new T.Mesh(g,stone);world.add(m);chunks.push(m);
   xyz=[];norm=[];col=[];indices=[];
 }
 function solid(shape,x,y,z,w,h,d,c,k=0,ry=0,rx=0,rz=0,q){
   tmp.position.set(x,y,z);tmp.scale.set(w,h,d);
   if(q)tmp.quaternion.copy(q);else tmp.rotation.set(rx,ry,rz,'YXZ');
   tmp.updateMatrix();nrm.getNormalMatrix(tmp.matrix);
   const a=shape.attributes.position,b=shape.attributes.normal,tint=color(c),offset=xyz.length/3;
   for(let i=0;i<a.count;i++){
     pt.fromBufferAttribute(a,i).applyMatrix4(tmp.matrix);
     xyz.push(pt.x,pt.y,pt.z);
     pt.fromBufferAttribute(b,i).applyMatrix3(nrm).normalize();norm.push(pt.x,pt.y,pt.z);
     const py=a.getY(i),pz=a.getZ(i),px=Math.abs(a.getX(i));
     if(k===3&&a.count===4305&&pz>.077){
       const lip=Math.exp(-((px/.023)**4+((py+.061)/.0063)**2));
       const lid=Math.exp(-(((px-.032)/.019)**2+(py/.010)**2));
       const cheek=Math.exp(-(((px-.043)/.026)**2+((py+.027)/.021)**2));
       col.push(tint[0]*(1-.18*lip-.25*lid),tint[1]*(1-.49*lip-.38*lid-.108*cheek),tint[2]*(1-.17*lip-.31*lid-.05*cheek),k)
     }else col.push(tint[0],tint[1],tint[2],k);
   }
   const ix=shape.index;
   for(let i=0;i<(ix?ix.count:a.count);i++)indices.push(offset+(ix?ix.getX(i):i));
   if(xyz.length>270000)bake()
 }
 const box=(...args)=>solid(cube,...args);
 const oval=(...args)=>solid(sphere,...args);
 const cyl=(x,y,z,r,h,c,k=0,rx=0,rz=0)=>solid(pole,x,y,z,r*2,h,r*2,c,k,0,rx,rz);
 function beam(a,b,r,c,k=0,thick=1){
   const d=V(...b).sub(V(...a)),p=V(...a).addScaledVector(d,.5),q=new T.Quaternion().setFromUnitVectors(up,d.clone().normalize());
   solid(pole,p.x,p.y,p.z,r*2,d.length(),r*2*thick,c,k,0,0,0,q)
 }
 function poly(points,h,c){
   const n=points.length,tint=color(c);
   if(n<3)return;
   for(let i=0;i<n;i++){
     const [x,z]=points[i],[nx,nz]=points[(i+1)%n],off=xyz.length/3;
     const len=Math.hypot(nx-x,nz-z)||1;
     xyz.push(x,0,z,nx,0,nz,nx,h,nz,x,h,z);
     for(let j=0;j<4;j++){norm.push((nz-z)/len,0,(x-nx)/len);col.push(...tint,8)}
     indices.push(off,off+1,off+2,off+2,off+3,off);
   }
   const idx=xyz.length/3;
   for(const [x,z] of points){xyz.push(x,h,z);norm.push(0,1,0);col.push(...tint,8)}
   if(n<=4){for(let i=2;i<n;i++)indices.push(idx,idx+i-1,idx+i)}
   else for(const f of T.ShapeUtils.triangulateShape(points.map(([x,z])=>new T.Vector2(x,z)),[]))indices.push(idx+f[0],idx+f[1],idx+f[2]);
   if(xyz.length>240000)bake()
 }
 const labels=new Map();
 function sign(txt,x,y,z,w,h,bg='#111',fg='#fff',yaw=0,scale=1){
   const key=txt+bg+fg;
   if(!labels.has(key)){
     const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;
     const ctx=canvas.getContext('2d');
     ctx.fillStyle=bg;ctx.fillRect(0,0,512,128);
     ctx.fillStyle=fg;ctx.font='800 74px Montserrat, Arial';ctx.textAlign='center';ctx.textBaseline='middle';
     ctx.fillText(txt,256,69,470);
     const map=new T.CanvasTexture(canvas);
     labels.set(key,new T.MeshBasicMaterial({map,side:T.DoubleSide}));
   }
   const m=new T.Mesh(new T.PlaneGeometry(w,h),labels.get(key));
   m.rotation.y=yaw;m.position.set(x,y,z);world.add(m);return m
 }
 const floor=wet?new T.Mesh(new T.PlaneGeometry(1500,1500),ground):null;
 if(floor)floor.rotation.x=-Math.PI/2;
 function walker(actor,x,z,angle){
   const group=actor.finish().world;
   group.position.set(x,0,z);group.rotation.y=angle;
   const body=group.children[0];
   for(const part of body.children){
     if(part.isMesh&&part.material.transparent)continue;
     if(part.isMesh){part.material=commuter;part.frustumCulled=false}
     else{
       const base=part.position.clone();
       part.userData.pose=t=>{
         const time=t-12.1;
         part.position.z=base.z+.93*time;
         part.position.y=base.y+.017*Math.sin(4*Math.PI*(.93*time+x*.17));
         part.rotation.x=.051+.17*Math.exp(-((time+1)**2)*1.13);
       }
     }
   }
   world.add(group)
 }
 function finish(){bake();return {world,floor}}
 return {world,box,cyl,oval,beam,sign,solid,poly,finish,bake,walker}
}
export function destroy(set){
 if(!set)return;
 set.floor?.geometry.dispose();
 const materials=new Set();
 set.world.traverse(m=>{if(m.geometry){m.geometry.dispose();if(m.material!==stone&&m.material!==commuter)materials.add(m.material)}});
 for(const m of materials){m.map?.dispose();m.dispose()}
}
