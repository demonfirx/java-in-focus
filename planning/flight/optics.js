import * as T from 'three';

// A periodic height field, baked once. RG store a tangent-space normal,
// B stores pore roughness and A stores height. No network texture requests.
export function surfaceMap(){
 const n=512, pixels=new Uint8Array(n*n*4), field=new Float32Array(n*n);
 let seed=3509;
 for(let m=4;m<=512;m*=2){
   const a=Float32Array.from({length:m*m},()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)-.5);
   const f=(x,y)=>a[(x%m)+(y%m)*m],w=Math.pow(4/m,.51);
   for(let j=0;j<n;j++)for(let i=0;i<n;i++){
     let x=i*m/n,y=j*m/n,X=x|0,Y=y|0;
     x-=X;y-=Y;x*=x*(3-2*x);y*=y*(3-2*y);
     field[j*n+i]+=w*((f(X,Y)*(1-x)+f(X+1,Y)*x)*(1-y)+(f(X,Y+1)*(1-x)+f(X+1,Y+1)*x)*y)
   }
 }
 const get=(x,y)=>field[(x&511)+512*(y&511)],byte=v=>Math.max(0,Math.min(255,Math.round(v*255)));
 for(let i=0;i<n*n;i++){
   const x=i%512,y=i>>9,dx=4*(get(x-1,y)-get(x+1,y)),dy=4*(get(x,y-1)-get(x,y+1)),z=1/Math.hypot(dx,dy,1);
   pixels.set([byte(.5+.5*dx*z),byte(.5+.5*dy*z),byte(.43+.68*get(x,y)+.29*(1-z)),byte(.5+.54*get(x,y))],4*i)
 }
 const tex=new T.DataTexture(pixels,n,n);
 tex.generateMipmaps=true;tex.wrapS=tex.wrapT=T.RepeatWrapping;
 tex.minFilter=T.LinearMipMapLinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true;return tex
}
export function optics(){
 return {fxOn:{value:new Float32Array(12).fill(1)},rockMap:{value:surfaceMap()},sunMatrix:{value:new T.Matrix4()},
         sunDepth:{value:null},sunParams:{value:new T.Vector2(0,0)}}
}
export const lighting=`
uniform float fxOn[12];
uniform sampler2D rockMap, sunDepth;
uniform mat4 sunMatrix;
uniform vec2 sunParams;
float shadeAt(vec3 p,float cosine){
 if(sunParams.x==0.||fxOn[4]<.5)return 1.;
 vec3 q=(sunMatrix*vec4(p,1.)).xyz*.5+.5;
 float edge=max(abs(q.x-.5),abs(q.y-.5));
 if(edge>.499||q.z<.0||q.z>1.)return 1.;
 float pen=0.;
 float bias=(.16+1.2*(1.-abs(cosine)))*sunParams.x*sunParams.y;
 for(int i=0;i<12;i++){
   float a=float(i)*2.399963;
   vec2 tap=vec2(cos(a),sin(a))*sqrt(float(i)+.5)*sunParams.x*.97;
   float diff=q.z-texture2D(sunDepth,q.xy+tap).r;
   pen+=smoothstep(bias,bias+sunParams.x*sunParams.y*.44,diff);
 }
 return 1.-(1.-smoothstep(.456,.499,edge))*pen/12.;
}
vec3 perturb(vec3 n,vec3 tangent,vec2 sampleRG,float strength){
 vec3 b=normalize(cross(n,tangent));
 return normalize(n+(cross(b,n)*(sampleRG.x-.5)+b*(sampleRG.y-.5))*strength*fxOn[1]);
}
// The shallow focus of light on a rippled pool floor. Intersect two
// travelling wave fields, with a small split between wavelengths.
vec3 caustics(vec2 x,float t){
 vec2 p=x*2.78;
 p+=.67*sin(p.yx*1.63+t*vec2(.84,-.77))+.34*cos(p.xy*2.1-t);
 float v=sin(p.x+t)+cos(p.y-t*.82)+.38*sin(dot(p,vec2(1.8,1.7))+t*.31);
 return exp(-abs(v+vec3(-.044,0.,.048))*8.)*fxOn[7];
}`;
export const grade=`
vec3 filmCurve(vec3 c){
 vec3 v=pow(max(c,vec3(0.)),vec3(2.2))*1.24;
 vec3 fit=clamp((v*(2.51*v+.03))/(v*(2.43*v+.59)+.14),0.,1.);
 return pow(fit,vec3(1./2.2));
}`;

// Parallel rays, an orthographic depth map and filtered visibility.
// The atlas caches a static sun pass. Film shots update moving silhouettes.
export function shadowRig(u,size){
 const camera=new T.OrthographicCamera(-1,1,1,-1,.01,2);
 const target=new T.WebGLRenderTarget(size,size);
 target.depthTexture=new T.DepthTexture(size,size,T.UnsignedIntType);
 const depth=new T.MeshDepthMaterial({side:T.DoubleSide,colorWrite:false});
 return (renderer,object,center,span,dir)=>{
   const c=new T.Vector3(...center);
   camera.position.copy(c).addScaledVector(new T.Vector3(...dir).normalize(),span*1.55);
   camera.lookAt(c);camera.left=camera.bottom=-span*.5;camera.right=camera.top=span*.5;
   camera.far=span*3.15;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
   const prev=renderer.getRenderTarget(),current=object.overrideMaterial,skip=[];
   object.traverse(m=>{if(m.visible&&(m.userData.noCast||m.isPoints||m.isLine||m.material?.transparent||m.material?.depthTest===false)){
     skip.push(m);m.visible=false
   }});
   object.overrideMaterial=depth;
   renderer.setRenderTarget(target);renderer.render(object,camera);renderer.setRenderTarget(prev);
   object.overrideMaterial=current||null;
   for(const m of skip)m.visible=true;
   u.sunMatrix.value.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
   u.sunParams.value.set(1/size,span/camera.far);u.sunDepth.value=target.depthTexture;
 }
}
