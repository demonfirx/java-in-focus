// One set of clouds in the descent and the pullback. Reconstruct the first
// visible surface in metres so the wave wraps facades and clears the skyline.
export const weather = /* glsl */ `
uniform sampler2D rangeImage;
uniform vec3 eye;
uniform mat3 orientation;
uniform vec4 lens;
uniform float scan,sweep,wire,heat;
float depthAt(vec2 uv){
 float z=texture2D(rangeImage,uv).x;
 return lens.z/(1.-z*(1.-lens.z/lens.w));
}
float vapour(vec2 p){
 float v=0.,a=.47;
 for(int i=0;i<6;i++){
   v+=a*cloud(p);
   p=mat2(1.64,1.26,-1.26,1.64)*p+vec2(.76,13.);
   a*=.53;
 }
 return v;
}
vec3 storm(vec2 uv){
 float t=sec<10.?sec:62.3-sec;
 vec2 p=(uv-.5)*vec2(res.x/res.y,1.);
 vec2 z=p*(4.9-1.16*t)+vec2(.25,-.21)*t;
 vec2 curl=vec2(cloud(z*.93-t*.27),cloud(z*.71+42.));
 float v=vapour(z+curl*.58)+.21*vapour(z*1.85-curl-.26*t);
 float billow=smoothstep(.3,1.02,v);
 vec3 sky=mix(vec3(.135,.119,.172),vec3(.391,.37,.451),billow);
 sky+=vec3(.102,.048,.031)*cloud(z*.54+2.);
 float clear=smoothstep(2.41,2.89,t);
 sky=mix(sky,vec3(.217,.143,.115)*(.64+v*.54),clear);
 float bright=1.-smoothstep(.0,.57,sec);
 bright+=.92*(1.-smoothstep(.038,.31,abs(sec-2.40)));
 return sky+vec3(.74,.81,1.)*(.35+billow*.21)*bright;
}
// Resolve occlusion boundaries on the near side. Reject the gradients on
// receding flat surfaces, which would otherwise light the entire horizon.
float contour(vec2 uv,float depth){
 vec2 dx=vec2(1.,0.)/res,dy=vec2(0.,1.)/res;
 float diff=max(max(depthAt(uv+dx),depthAt(uv-dx)),max(depthAt(uv+dy),depthAt(uv-dy)))-depth;
 return smoothstep(.74,3.5,diff*min(1.,500./depth));
}
vec3 survey(vec3 sceneColor,vec2 uv){
 vec3 base=sceneColor;
 vec3 ray=orientation*vec3((uv*2.-1.)*lens.xy,-1.);
 float z=depthAt(uv);
 vec3 surface=eye+ray*z;
 float edge=contour(uv,z);
 vec2 ground=eye.xz+ray.xz*eye.y/max(.001,-ray.y);
 if(scan>0.){
   // A short rim, a longer phosphor afterglow, then the ordinary city.
   float d=scan-length(surface.xz);
   float groundD=scan-length(ground);
   float waveGain=1.-smoothstep(3.06,3.62,sec);
   // Keep the projected outer penumbra continuous between tiny roofs.
   // Only towers well above the block line interrupt the halo.
   float rooftop=smoothstep(19.,86.,surface.y);
   float fadeWidth=clamp(scan*.064,9.,39.);
   float bloom=exp(-abs(groundD)/fadeWidth);
   float wake=exp(-max(0.,d)*.0025)*waveGain*(1.-smoothstep(297.,561.,d));
   vec3 copper=vec3(1.,.673,.392);
   float reached=mix(smoothstep(-.64*fadeWidth,.46*fadeWidth,groundD),
                     smoothstep(-31.,6.,d),rooftop);
   float wall=smoothstep(1.,17.,surface.y);
   float grid=1.-smoothstep(.035,.078,min(abs(fract(surface.x/35.+.5)-.5),abs(fract(surface.z/35.+.5)-.5)));
   vec3 lit=mix(base,dot(base,vec3(.24,.63,.13))*vec3(1.22,.842,.558),.86*waveGain*(1.-smoothstep(271.,526.,d)))+(.81*edge+.011+.254*grid*(1.-wall))*copper*wake;
   lit=mix(lit,lit*vec3(.81,.72,.75),waveGain*(1.-smoothstep(0.,100.,d)));
   lit+=vec3(.12,.055,.025)*exp(-abs(d)*.04)*waveGain;
   vec3 air=vec3(.201,.131,.112)*(.68+.39*cloud(uv*4.+sec*.34));
   // Do not cut the roofs into a vertical disc at the perimeter.
   vec3 result=mix(air,lit,mix(1.,reached,waveGain));
   float rim=bloom*waveGain*(1.-.89*rooftop*reached);
   base=mix(result,vec3(.62,.251,.149),rim*.51);
   base+=vec3(.235,.054,.022)*exp(-abs(groundD)/(2.6*fadeWidth))*waveGain*(1.-rooftop*reached);
 }
 else if(sweep>0.){
   vec2 q=surface.xz-vec2(43.,67.);
   float r=length(q),d=sweep-r;
   float gate=smoothstep(15.26,15.54,sec)*(1.-smoothstep(16.74,17.51,sec));
   float ring=abs(fract(r/49.+.5)-.5)*51.;
   float rayLine=abs(sin(atan(q.y,q.x)*6.))*r/6.;
   float hair=1.-smoothstep(.14,1.02,min(ring,rayLine));
   float reach=smoothstep(-1.,2.,d);
   vec3 aqua=vec3(.33,.87,.99);
   float floorMask=1.-smoothstep(.4,4.,surface.y);
   float trail=reach*(hair*.68+.05+.049*pow(.5+.5*cos(atan(q.y,q.x)*3.-sec*9.),28.));
   float front=exp(-abs(d)*.045)+.19*exp(-abs(d)*.009);
   base+=gate*aqua*(trail*floorMask+front*(.25+.32*floorMask)+.175*edge*reach);
   base+=gate*(.41*edge+.27)*front;
 }
 if(wire>0.)base+=wire*vec3(.31,.62,.89)*edge*(1.-smoothstep(274.,563.,z));
 if(heat>0.)base+=heat*vec3(.211,.057,.205)*edge;
 return base;
}
`;
