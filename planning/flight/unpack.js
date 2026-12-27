// Decode in the rendering worker, or locally in the stand-alone map.
export async function unpackPacket(encoded,accept=()=>true){
 let bytes;
 if(Uint8Array.fromBase64)bytes=Uint8Array.fromBase64(encoded);
 else{
   const binary=atob(encoded);
   bytes=new Uint8Array(binary.length);
   for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i)
 }
 const blob=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
 const data=await new Response(blob).arrayBuffer(),n=new DataView(data).getUint32(0,true),offset=4+Math.ceil(n/4)*4;
 const meta=JSON.parse(new TextDecoder().decode(new Uint8Array(data,4,n)));
 const parts=[];
 for(const [i,nv,nf,num,lo,sc,pos,col,idx,ins] of meta.parts){
   if(!accept(i))continue;
   const xyz=new Uint16Array(data,offset+pos,3*nv),points=new Float32Array(xyz.length);
   for(let j=0;j<points.length;j+=3){
     points[j]=lo[0]+xyz[j]*sc[0];
     points[j+1]=lo[1]+xyz[j+1]*sc[1];
     points[j+2]=lo[2]+xyz[j+2]*sc[2]
   }
   parts.push({points,colors:new Uint8Array(data,offset+col,4*nv),
     matrices:new Float32Array(data,offset+ins,num*12),num,indices:new Uint32Array(data,offset+idx,nf*3)})
 }
 return {parts,meta,offset,data}
}
