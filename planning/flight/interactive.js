import {openAtlas} from './atlas.js';
import {engine} from './engine.js';
if(typeof document!=='undefined')openAtlas();
else{
 let gpu;
 self.onmessage=({data})=>{
   try{
     if(data.type==='init')gpu=engine(data.canvas,msg=>self.postMessage(msg),data.limit);
     else gpu.dispatch(data)
   }catch(e){
     self.postMessage({type:'unavailable',message:String(e)})
   }
 }
}
