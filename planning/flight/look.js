import {lighting} from './optics.js';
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
uniform float clock,land,phase,city,fxOn[12];uniform sampler2D ridge;
varying vec3 dir;
`+noise+`
void main(){
 vec3 d=normalize(dir);float h=abs(d.z);
 vec2 p=d.xy/(h+.13)*.75+clock*.002;
 float n=noise(p)*.5+noise(p*3.)*.24+noise(p*8.)*.16+noise(p*23.)*.08+noise(p*52.)*.04;
 n=mix(.48,n,fxOn[0]);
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
vec3 sun=normalize(vec3(-.44,-.6,.29));
 float spread=max(0.,dot(sun,d));
 float lightLeak=pow(spread,11.)+pow(spread,75.)*.6;
 c+=vec3(.51,.285,.116)*lightLeak*(.37+.63*land);
 c=mix(c,c*vec3(.55,.82,1.15)+vec3(.021,.037,.072),city*.72);
 c+=vec3(.64,.4,.21)*pow(spread,4500.)*(1.-city);
 c=mix(vec3(.126,.116,.174),c,smoothstep(-.02,.19,d.z));
 c+=vec3(.292,.125,.047)*city*exp(-abs(d.z-.071)*10.)*(.34+.78*n)*smoothstep(-.03,.057,d.z);
 if(land>.5){
   vec4 h=(texture2D(ridge,vec2(atan(d.x,d.y)*.15915494,.5))*255.-65.)/1490.;
   vec4 heights=h-max(0.,cameraPosition.z)/vec4(2150.,7100.,15500.,31000.);
   vec3 mist=vec3(.579,.472,.39);
   c=mix(mist,c,smoothstep(.015,.26,d.z));
   for(int i=3;i>=0;i--){
     float profile=heights[i]+(n-.5)*.004;
     float edge=smoothstep(-.001,.001,profile-d.z);
     vec3 slope=mix(vec3(.123,.166,.174),mist,.144+.177*float(i));
     slope=mix(slope,mist,.22*smoothstep(.0,.055,profile-d.z));
     c=mix(c,slope,edge);
   }
 }
 gl_FragColor=vec4(c,1.);
}`;
export const vertex=`
attribute vec4 pigment;
varying vec3 v;
varying vec4 ink; varying vec3 leafN;
void main(){
 vec4 p=vec4(position,1.);leafN=position;
 #ifdef USE_INSTANCING
 p=instanceMatrix*p;
 if(pigment.a==8.){
   leafN=normalize(mat3(instanceMatrix)*position);
   p.xy+=.11*vec2(sin(p.x*3.+p.y),cos(p.y*2.2-p.x));
 }
 #endif
 v=p.xyz;
 ink=pigment;
 gl_Position=projectionMatrix*viewMatrix*p;
}`;
export const surface=`
varying vec3 v;
varying vec4 ink; varying vec3 leafN;
uniform float clock,phase,extent,land,city,heat,base,lift;
uniform vec2 center,screenSize;
uniform sampler2D reflected;
uniform float mirrorPass;
`+noise+lighting+`
float band(float q,float width){
 float f=abs(fract(q+.5)-.5);float w=max(fwidth(q),.0001);
 return (1.-smoothstep(width,width+w,f))*(1.-smoothstep(.13,.54,w));
}
void main(){
 if(mirrorPass>.5 && v.z<.22)discard;
 vec3 view=cameraPosition-v;
 vec3 n=normalize(cross(dFdx(v),dFdy(v)));
 if(dot(n,view)<0.)n=-n;
 float r=length(v.xy-center)/extent;
 float edge=phase-r;
 if(phase<1.99 && edge<0.)discard;
 float dist=length(view)/extent;
 vec3 N=normalize(view);
 float k=floor(ink.a+.5);
 vec3 moon=normalize(vec3(-.44,-.6,.58));
 vec3 face=n;
 vec3 tangent=abs(n.x)>.72?vec3(0,1,0):vec3(1,0,0);
 vec2 uv=vec2(dot(tangent,v),abs(n.z)>.69?v.y:v.z);
 vec4 asset=texture2D(rockMap,uv*(k==2.?.69:.188));
 vec4 fine=texture2D(rockMap,uv*2.3);
 float rough=mix(.45,clamp(asset.b*.83+fine.b*.21,.065,.965),fxOn[2]);
 if(k==8.)n=normalize(mix(n,leafN,.93)+vec3(asset.rg-.5,fine.r-.5)*.87);
 if(k!=8.)n=perturb(n,tangent,.69*asset.rg+.31*fine.rg,k==2.?1.21:k==1.?.52:k==10.?.086:1.24);
 float shade=shadeAt(v,dot(face,moon));
 float sphere=dot(n,moon);
 float spec=pow(max(0.,dot(n,normalize(N+moon))),mix(92.,5.,rough))*(1.-rough);

 float lit=max(0.,dot(n,moon));
 float rim=pow(clamp(1.-dot(n,N),0.,1.),3.)*fxOn[8];
 vec3 rgb=ink.rgb/255.;
 float scale=1.;
 float grain=noise(v.xy*2.7/scale+v.z*.54)+.35*noise(v.xy*14./scale);
 grain=mix(.64,grain,fxOn[0]);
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
   float row=hash(floor(g*vec2(.096,.32)));
   c+=vec3(.075,.123,.19)*grain*facing+.087*vec3(.47,.69,.98)*rim;
   c*=1.-.31*band(g.y,.021);
   float occupancy=smoothstep(.66,.875,seed+.12*hash(floor(g*vec2(.15,1.))));
   vec3 lamp=mix(vec3(.67,.8,1.),vec3(1.,.77,.5),smoothstep(.3,.72,hash(floor(g/6.))));
   float blend=smoothstep(.4,1.4,length(fwidth(g)));
   c+=lamp*facing*(.825+row*.31)*vec3(1.16,.877,.69)*mix((.8*occupancy+.07)*pane,.05+.12*seed,blend);
   wire=facing*(band(g.y,.035)+band(g.x/5.,.018)*.25);
   c+=wire*.04+vec3(.077,.049,.035)*max(n.z,0.);
 }else if(k==4.){
   vec2 p=v.xy;
   vec2 wave=texture2D(rockMap,p*.049+clock*vec2(.016,-.023)).rg+
             texture2D(rockMap,p.yx*.146+clock*.015).gr-1.;
   wave+=vec2(.11*sin(p.y*1.91+p.x+clock),.16*cos(p.x*2.38-p.y+clock));
   vec3 waterN=normalize(vec3(wave*.33*fxOn[1],1.));
   float grazing=pow(1.-max(0.,dot(N,waterN)),4.)*fxOn[8];
   c=vec3(.021,.154,.19)*(.91+.38*grain);
   c+=vec3(.19,.59,.57)*caustics(p*.54,clock)*(.37+.58*max(0.,N.z));
   if(mirrorPass<.5){
     vec2 q=gl_FragCoord.xy/screenSize+wave*vec2(.008,.029);
     vec3 lights=textureLod(reflected,q,rough*1.38).rgb;
     c=mix(c,lights*vec3(.9,1.,1.14),fxOn[6]*(.25+.49*grazing));
   }
   c+=vec3(.32,.53,.63)*grazing*.29;
   c+=vec3(.83,.85,.93)*pow(max(0.,dot(waterN,normalize(N+moon))),98.);
 }else if(k==5.){
   float l=max(0.,dot(n,normalize(vec3(-.72,.4,.45))));
   float tone=.75+.35*grain;
   c=(vec3(.047,.097,.102)+rgb*.56)*(vec3(.36,.49,.63)+l*vec3(.9,.66,.4))*tone;
   c*=mix(.63,1.17,land);
   wire=band(v.z/(lift*.039),.018);
 }else if(k==8.){
   // A broken silhouette and mottled inner crowns rather than flat polygons.
   vec2 p=v.xy+vec2(v.z*.57,-v.z*.33);
   vec4 leaves=texture2D(rockMap,p*.47);
   float fleck=texture2D(rockMap,p*2.4).b;
   float mask=leaves.b*.65+fleck*.35;
   if(mask<.23*fxOn[0]&&abs(dot(leafN,N))<.67)discard;
   float canopy=smoothstep(.3,4.8,v.z)*(.57+.43*leafN.z);
   c=rgb*(vec3(.106,.154,.225)+vec3(.74,.595,.42)*lit*shade)*(.58+mask*.96)*(.42+.73*canopy);
   // Diffuse transmission through thin leaves, strongest along backlit edges.
   float back=pow(clamp(dot(-N,moon)*.5+.5,0.,1.),3.);
   vec3 diffuse=clamp((sphere+vec3(.52,.91,.33))/vec3(1.52,1.91,1.33),0.,1.);
   c+=fxOn[5]*(rgb*(diffuse-lit)*vec3(.58,.93,.37)+vec3(.311,.385,.081)*back*(.15+.86*rim)*mask)*(.47+.7*canopy);
   c+=vec3(.14,.21,.135)*rim*(.35+.6*lit);
   c=mix(c*.78,c*vec3(.66,.53,.81)+vec3(.009,.022,.04),city);
   c*=.69+.55*fine.b;
 }else if(k==15.){
   c=vec3(1.,.48,.078)+lit*vec3(.35,.34,.16)+rim*gold;
 }else if(k==14.){
   c=vec3(.09,.105,.139)*(.9+.3*grain);
   c+=.14*rim*vec3(.77,.62,.51);
 }else if((k==1.||k==2.||k==7.||k==6.)|| city<.5){
   vec3 tint=mix(vec3(.43,.50,.72),vec3(1.,.76,.44),.62+.34*sin(v.x*.23+v.y*.28));
   float glow=.51+.5*lit+.09*rim;
   c=(rgb+.08)*tint*glow*(.81+.3*grain);
   if(k==1. && v.z>3.){
      // Joint courses and the falloff of floodlights on each marble face.
      float vein=noise(vec2(uv.x*1.8,v.z*.33)+asset.a)*fxOn[0];
      float stone=1.-.19*band(v.z/.82,.009)-.11*band(uv.x/1.49,.008);
      float wash=.53+.34*smoothstep(17.,70.,v.z)+.29*exp(-abs(v.z-24.)*.124);
      c=mix(vec3(.43,.565,.741),vec3(.974,.805,.637),.23+.7*lit)*wash*stone*(.894+.11*vein);
      c+=vec3(.12,.18,.27)*rim+.08*spec;
      c=c*.83+vec3(.149,.106,.054);
   }
   if(k==2.){
     c=mix(c,vec3(dot(c,vec3(.24,.64,.12))),.49);
     c*=.915*(.59+.76*asset.a)*vec3(.93,.94,1.);
     c+=vec3(.168,.124,.084)*max(.0,sphere)*(.74+.35*fine.r);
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
 if(k!=8.&&k!=10.&&k!=15.&&k!=4.){
   c*=mix(.64,1.,shade);
   c+=spec*shade*vec3(.69,.62,.46);
   c+=rim*vec3(.074,.102,.161);
 }
 if(city>.5 && v.z<1. && k!=4.){
   float strip=min(abs(abs(v.x)-26.),abs(abs(v.y)-26.));
   float track=mod(max(abs(v.x),abs(v.y))-75.+12.,24.)-12.;
   float shine=exp(-length(vec2(strip,track))*.21);
   vec3 lampDir=normalize(vec3(v.x<0.?-strip:strip,track,5.35));
   float gloss=pow(max(dot(n,normalize(lampDir+N)),0.),mix(136.,6.,rough));
   c+=gold*shine*(.57+.57*grain+.58*gloss+.42*dot(n,lampDir));
   c+=vec3(.32,.244,.122)*gloss*exp(-abs(strip)*.22)*(1.-rough);
   if(k!=3.&&mirrorPass<.5){
     float wet=smoothstep(.22,.7,asset.a)*(.89-.67*rough);
     vec2 q=gl_FragCoord.xy/screenSize+(asset.rg-.5)*vec2(.009,.041);
     c+=textureLod(reflected,q,1.6+rough*2.3).rgb*fxOn[6]*wet*(.08+.52*rim);
     float joint=band(v.x/.86,.014)+band(v.y/.57,.014);
     c*=1.-.16*joint;
   }
   if(k==3.)c*=vec3(.73,1.35,1.07)*(.6+.67*asset.a);

 }
 c+=.008*(hash(gl_FragCoord.xy)-.5);
 float fog=fxOn[9]*(1.-exp(-dist*.71));
 c=mix(c,mix(vec3(.194,.155,.19),vec3(.27,.284,.31),land),fog);
 if(city>.5 && k==3.) c=mix(c,c*vec3(.86,.73,.91),.65);
 if(city>.5 && k==10.)c*=vec3(.85,.8,.79);
 float distant=smoothstep(mix(980.,210.,land),mix(3230.,1040.,land),length(view));
 c=mix(c,mix(vec3(.126,.116,.174),vec3(.21,.214,.199),land),distant);
 if(land>.5 && (k==5. || k==3.)){
   c*=vec3(.69,.568,.64);
   float hills=smoothstep(135.,420.,length(v.xy));
   c=mix(c,vec3(.128,.164,.135)*(.71+grain*.37),hills*(1.-distant));
 }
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
