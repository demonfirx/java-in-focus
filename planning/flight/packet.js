import {unpackPacket} from './unpack.js';
import * as T from "three";
export function geometry(a,g,colors,matrices,count,indices,material){
 g.setAttribute('pigment',new T.BufferAttribute(colors,4));
 if(indices)g.setIndex(new T.BufferAttribute(indices,1));
 const m=new T.InstancedMesh(g,material,count);
 const dst=m.instanceMatrix.array;
 for(let i=0;i<count;i++){
   for(let j=0;j<4;j++){
     const q=i*12+j*3,r=i*16+j*4;
     dst[r]=matrices[q];dst[r+1]=matrices[q+1];dst[r+2]=matrices[q+2]
   }
 }
 m.frustumCulled=false;a.add(m);
}
export async function decode(encoded,material,accept=()=>true){
 const {parts,meta,offset,data}=typeof encoded==='string'?await unpackPacket(encoded,accept):encoded;
 const a=new T.Group();
 for(const {points,colors,matrices,num,indices} of parts){
   const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(points,3));
   geometry(a,g,colors,matrices,num,indices,material)
 }
 return {a,meta,offset,data};
}
