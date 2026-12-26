// A MapLibre custom layer sharing the map's depth buffer, projection and camera.
// The local XY axes use the metric approximation in wonders/core.py.
import * as T from 'three';
import {decode} from './packet.js';
import {ways} from './gambir.json';

// Project the station dataset back into geographic coordinates. Both
// renderers use the very same way IDs and local coordinate origin.
const lonScale=111320*Math.cos(6.17539*Math.PI/180);
const at=([x,y])=>[106.82715+x/lonScale,-6.17539+y/110574];
const railways=Object.entries(ways).map(([way,pts])=>{
  const platform=way==='1560124811'||way==='1560124812';
  const coordinates=pts.map(at);
  return {type:'Feature',properties:{way},geometry:platform?
    {type:'Polygon',coordinates:[coordinates]}:{type:'LineString',coordinates}};
});
function installRail(map){
  map.addSource('gambir',{type:'geojson',data:{type:'FeatureCollection',features:[]}});
  map.addLayer({id:'platforms',type:'fill',source:'gambir',minzoom:13,filter:['==','$type','Polygon'],
    paint:{'fill-color':'#128982','fill-opacity':.7}});
  map.addLayer({id:'rail',type:'line',source:'gambir',minzoom:13,filter:['==','$type','LineString'],
    paint:{'line-color':'#074843','line-opacity':.87,'line-width':['interpolate',['linear'],['zoom'],13,1,18,3]}});
  const node=document.createElement('a');
  node.textContent='Gambir ↗';node.className='gambir';
  node.setAttribute('aria-label','Follow the train at Gambir in 3D');
  node.href='index.html#monas?view=1';
  if(parent!==window)node.onclick=e=>{
    e.preventDefault();e.stopPropagation();
    parent.postMessage({action:'visit',slug:'monas',view:1},'*');
  };
  const marker=new window.maplibregl.Marker({element:node,anchor:'bottom'}).setLngLat(at([386,-142]));
  return selected=>{
    const on=selected==='monas';
    map.getSource('gambir').setData({type:'FeatureCollection',features:on?railways:[]});
    if(on)marker.addTo(map);else marker.remove();
  };
}

const config={
 // anchor, visual radius, reference elevation, object selection, minimum zoom
 monas: [106.82715,-6.17539,95,0,i=>i>=1&&i<=3,13],
 borobudur: [110.2038164,-7.60797075,105,0,i=>i<=8,13],
 prambanan: [110.49147,-7.75204,155,0,i=>i<=8,12.7],
 padar: [119.5694,-8.6575,5300,0,i=>i<=1,9.3],
 kelimutu: [121.817,-8.767,1640,1430,i=>i<=4,10.2],
 toba: [98.82,2.62,53700,895,i=>i<=2||i===6,7]
};
// The Toraja village layout is an architectural study. Keep it off individual plots.
const code={
 vertexShader:`attribute vec4 pigment;varying vec3 v;varying vec4 ink;
 void main(){vec4 p=instanceMatrix*vec4(position,1.);v=p.xyz;ink=pigment;
 gl_Position=projectionMatrix*p;}`,
 fragmentShader:`varying vec3 v; varying vec4 ink;
 uniform float radius,zero;uniform bool terrain;
 void main(){
   float r=length(v.xy)/radius;
   float k=floor(ink.a+.5);
   if(r>1. || (terrain && v.z<zero+.05 && k!=4.))discard;
   vec3 n=normalize(cross(dFdx(v),dFdy(v)));
   float sun=abs(dot(n,normalize(vec3(-.25,-.6,.92))));
   vec3 rgb=ink.rgb/255.;
   if(k==4.)rgb=vec3(.16,.64,.72);
   if(k==15.)rgb=vec3(1.,.55,.1);
   if(k==2.||k==7.)rgb=mix(rgb,vec3(.81,.57,.34),.53);
   vec3 color=rgb*(.5+.67*sun);
   if(k==1.)color+=vec3(.02,.025,.03);
   if(terrain)color+=vec3(.07,.11,.045);
   float alpha=terrain?1.-smoothstep(.83,1.,r):1.;
   gl_FragColor=vec4(color,alpha);
 }`,
 side:T.DoubleSide,transparent:true,forceSinglePass:true
};
function drop(group){
 if(!group)return;
 group.children.forEach(o=>{o.geometry.dispose();o.dispose()});
 group.children[0]?.material.dispose();
}
export function attach(map,onState){
 const scene=new T.Scene(), camera=new T.Camera(), mercator=window.maplibregl.MercatorCoordinate;
 let web,active,selected,layerMatrix,loading='',docked=false,epoch=0;
 function clean(){
   if(active){scene.remove(active);drop(active);active=null}
 }
 function visible(){
   return selected&&config[selected]&&map.getPitch()>5&&map.getZoom()>=config[selected][5];
 }
 const layer={
   id:'seven-models',type:'custom',renderingMode:'3d',
   onAdd(m,gl){
     web=new T.WebGLRenderer({canvas:m.getCanvas(),context:gl});
     web.autoClear=false;
   },
   render(gl,args){
     if(!active||!visible())return;
     camera.projectionMatrix.fromArray(args.defaultProjectionData.mainMatrix).multiply(layerMatrix);
     camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
     web.resetState();web.render(scene,camera);
   },
   onRemove(){clean();web.dispose()}
 };
 map.addLayer(layer);
 const rail=installRail(map);
 const update=()=>{
   const show=!!visible();
   if(show!==docked){
     docked=show;
     if(map.getLayer('building-3d'))map.setLayoutProperty('building-3d','visibility',show?'none':'visible');
   }
   onState(show?(active?'on':'loading'):'off');
   if(!show||active||loading===selected)return;
   const script=document.createElement('script');
   loading=selected;
   const ticket=++epoch;
   script.src='flight/models/'+selected+'.js';
   script.onload=()=>script.remove();
   script.onerror=()=>{script.remove();if(ticket===epoch){loading='';onState('error')}};
   document.head.appendChild(script);
 };
 window.scenePacket=async (slug,encoded)=>{
   if(selected!==slug)return;
   const ticket=epoch;
   try{
     const [lon,lat,radius,datum,accept]=config[slug];
     const material=new T.ShaderMaterial({...code,uniforms:{zero:{value:datum},radius:{value:radius},terrain:{value:radius>1000}}});
     const {a}=await decode(encoded,material,accept);
     if(ticket!==epoch||selected!==slug){drop(a);return}
     const o=mercator.fromLngLat([lon,lat],0),unit=o.meterInMercatorCoordinateUnits();
     layerMatrix=new T.Matrix4().makeTranslation(o.x,o.y,o.z)
        .scale(new T.Vector3(unit,-unit*111320/110574,unit))
        .multiply(new T.Matrix4().makeTranslation(0,0,.2-datum));
     clean();active=a;scene.add(a);loading='';update();map.triggerRepaint();
   }catch(e){loading='';console.error(e);onState('error')}
 };
 map.on('pitchend',update);map.on('zoomend',update);
 return slug=>{
   if(selected!==slug){epoch++;loading='';selected=slug;rail(slug);clean()}
   update();map.triggerRepaint();
 };
}
window.attachSurvey=attach;
