// Coordinates in local metres. Z is up. Shader colours are graded in display space.
export const noise = `
float hash(vec2 p){
 vec3 p3=fract(vec3(p.xyx)*.1031);
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
`;
export const sky = `
uniform float clock,land,phase;
varying vec3 dir;
`+noise+`
void main(){
 vec3 d=normalize(dir);float h=abs(d.z);
 vec2 p=d.xy/(h+.13)*.75+clock*.002;
 float n=noise(p)*.5+noise(p*3.)*.24+noise(p*8.)*.16+noise(p*23.)*.08+noise(p*52.)*.04;
 float light=pow(max(0.,dot(d,normalize(vec3(-.43,.91,.07)))),8.);
 vec3 horizon=mix(vec3(.35,.21,.19),vec3(.79,.47,.29),land);
 vec3 zenith=mix(vec3(.042,.051,.104),vec3(.085,.168,.29),land);
 vec3 c=mix(zenith,horizon,exp(-h*6.7));
 c+=mix(vec3(.3,.06,0.),vec3(.75,.5,.23),land)*light*exp(-h*6.);
 c=mix(c,vec3(.125,.115,.165)*(.7+land*.8),smoothstep(.34,.67,n)*.81);
 c+=.034*(n-.5)+.15*step(.9993,hash(floor(d.xy*1500.)))*smoothstep(.15,.4,h);
 float skyMix=smoothstep(-.04,.018,d.z);
 vec3 horizonHaze=mix(vec3(.194,.155,.19),vec3(.36,.39,.49),land);
 vec3 mist=mix(vec3(.049,.041,.075),horizonHaze,exp(-h*5.));
 c=mix(mist,c,skyMix*smoothstep(.0,.105,d.z));
 c=mix(c,horizonHaze,land*smoothstep(-.34,-.1,d.z)*(1.-smoothstep(-.1,.0,d.z)));
 c=mix(c*.22,c,smoothstep(.006,.66,phase));
 gl_FragColor=vec4(c,1.);
}`;
export const vertex=`
attribute vec4 pigment;
varying vec3 v;
varying vec4 ink;
void main(){
 vec4 p=vec4(position,1.);
 #ifdef USE_INSTANCING
 p=instanceMatrix*p;
 #endif
 v=p.xyz;
 ink=pigment;
 gl_Position=projectionMatrix*viewMatrix*p;
}`;
export const surface=`
varying vec3 v;
varying vec4 ink;
uniform float clock,phase,extent,land,city,heat,base,lift;
uniform vec2 center;
`+noise+`
float band(float q,float width){
 float f=abs(fract(q+.5)-.5);float w=max(fwidth(q),.0001);
 return (1.-smoothstep(width,width+w,f))*(1.-smoothstep(.13,.54,w));
}
void main(){
 vec3 view=cameraPosition-v;
 vec3 n=normalize(cross(dFdx(v),dFdy(v)));
 if(dot(n,view)<0.)n=-n;
 float r=length(v.xy-center)/extent;
 float edge=phase-r;
 if(phase<1.99 && edge<0.)discard;
 float dist=length(view)/extent;
 vec3 N=normalize(view);
 vec3 moon=normalize(vec3(-.44,-.6,.69));
 float lit=max(0.,dot(n,moon));
 float rim=pow(1.-max(0.,dot(n,N)),3.);
 float k=floor(ink.a+.5);
 vec3 rgb=ink.rgb/255.;
 float scale=mix(1.,extent/300.,land);
 float grain=noise(v.xy*2.7/scale+v.z*.54)+.35*noise(v.xy*14./scale);
 float level=clamp((v.z-base)/lift,0.,1.);
 vec3 c=rgb*(vec3(.2,.235,.32)+lit*vec3(.27,.235,.22));
 vec3 gold=vec3(1.,.54,.24);
 vec3 lilac=vec3(.56,.64,.92);
 float wire=0.;
 if(k==10.){
   float x=(abs(n.x)>.7?v.y:v.x);
   vec2 g=vec2(x*.45,v.z*.28);
   float seed=hash(floor(g));
   float pane=smoothstep(.08,.24,fract(g.x))*(1.-smoothstep(.78,.94,fract(g.x)))*smoothstep(.12,.24,fract(g.y))*(1.-smoothstep(.65,.81,fract(g.y)));
   float facing=1.-smoothstep(.2,.82,abs(n.z));
   c=mix(vec3(.037,.04,.067),vec3(.12,.151,.219),lit)*(.6+.4*noise(v.xy*.3));
   c+=vec3(.14,.13,.15)*rim;
   float occupancy=smoothstep(.65,.83,seed+.12*hash(floor(g*vec2(.15,1.))));
   vec3 lamp=mix(vec3(.67,.8,1.),vec3(1.,.77,.5),smoothstep(.3,.72,hash(floor(g/6.))));
   float blend=smoothstep(.4,1.4,length(fwidth(g)));
   c+=lamp*facing*mix((.8*occupancy+.07)*pane,.05+.12*seed,blend);
   wire=facing*(band(g.y,.035)+band(g.x/5.,.018)*.25);
   c+=wire*.04+vec3(.077,.049,.035)*max(n.z,0.);
 }else if(k==4.){
   vec2 p=v.xy/scale;
   float rip=noise(p*vec2(1.6,7.)+clock*.42)*.62+noise(p*.7-clock*.15)*.38;
   vec3 R=reflect(-N,normalize(vec3((rip-.5)*.17,(rip-.4)*.24,1.)));
   float glint=pow(max(0.,dot(R,normalize(vec3(-.43,.9,.18)))),44.);
   c=mix(vec3(.02,.1,.16),vec3(.09,.54,.56),land*.58+(.5-rip)*.09);
   c=mix(c,vec3(.49,.49,.6),rim*.9);
   c+=vec3(1.,.65,.34)*glint*(.15+rip)*.67;
   c+=.065*(rip-.3);
 }else if(k==5.){
   float l=max(0.,dot(n,normalize(vec3(-.72,.4,.45))));
   float tone=.75+.35*grain;
   c=(vec3(.047,.097,.102)+rgb*.56)*(vec3(.36,.49,.63)+l*vec3(.9,.66,.4))*tone;
   c*=mix(.63,1.17,land);
   wire=band(v.z/(lift*.039),.018);
 }else if(k==8.){
   c=vec3(.023,.05,.069)+lit*vec3(.072,.095,.073)+rim*.035;
 }else if(k==15.){
   c=vec3(1.,.48,.078)+lit*vec3(.35,.34,.16)+rim*gold;
 }else if(k==14.){
   c=vec3(.09,.105,.139)*(.9+.3*grain);
   c+=.14*rim*vec3(.77,.62,.51);
 }else if((k==1.||k==2.||k==7.||k==6.)|| (city<.5&&land<.5)){
   vec3 tint=mix(vec3(.43,.50,.72),vec3(1.,.76,.44),.62+.34*sin(v.x*.23+v.y*.28));
   float glow=.51+.5*lit+.09*rim;
   c=(rgb+.08)*tint*glow*(.81+.3*grain);
   if(k==1. && v.z>3.)c+=vec3(.22,.23,.26)*lit+.14*rim;
   if(k==2.){
     c*=1.25;
     float blocks=band((v.x+v.y)*.9+floor(v.z/.38)*.5,.025)+band(v.z/.38,.022);
     c*=1.-.23*blocks;
     c*=.82+.18*sin(v.z*2.4);
   }
   if(k==6.)c+=vec3(.07,.041,.01);
   if(k==7.)c+=.07*sin(v.x*15.+v.y*14.)*gold;
   wire=band(v.z/(lift*.045),.03);
 }else{
   c*=.78+.33*grain;
 }
 if(city>.5 && v.z<1. && k!=4.){
   float strip=min(abs(abs(v.x)-26.),abs(abs(v.y)-26.));
   float track=mod(max(abs(v.x),abs(v.y))-75.+12.,24.)-12.;
   float shine=exp(-length(vec2(strip,track))*.21);
   c+=gold*shine*.56*(.67+.5*grain);
 }
 c+=.008*(hash(gl_FragCoord.xy)-.5);
 float fog=1.-exp(-dist*mix(.83,.54,land));
 c=mix(c,mix(vec3(.194,.155,.19),vec3(.36,.39,.49),land),fog);
 if(heat>.001){
   vec3 thermal=mix(vec3(.078,.027,.15),vec3(.83,.19,.56),sqrt(level));
   thermal=mix(thermal,vec3(1.,.92,.58),smoothstep(.56,.98,level));
   c=mix(c,thermal*(.72+.33*lit)+.25*wire,heat*.86);
 }
 if(phase<1.99){
   float glow=exp(-abs(edge)*29.);
   float grid=max(band(v.x/(extent*.033),.015),band(v.y/(extent*.033),.015));
   vec3 draft=(c*.65+gold*(.158+wire*1.18+grid*.125));
   c=mix(draft,c,smoothstep(.0,.46,edge));
   c+=gold*glow*.69;
 }
 gl_FragColor=vec4(c,1.);
}`;
