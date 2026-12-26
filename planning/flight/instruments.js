import * as T from 'three';
import {locator} from './accents.js';
import radio from './lines.json';
const $=s=>document.querySelector(s);
const levels=[
 [0,'JAKARTA','',-6.1898,106.8232,181,1600],
 [4.58,'JALAN SUDIRMAN','HEADING SOUTH',-6.192,106.82285,181,103],
 [6.3,'MRT LINE 1','TO BLOK M',-6.2174,106.8191,189,60],
 [9.2,'MELAWAI VI','STREET LEVEL',-6.2447,106.7973,92,3],
 [11.24,'LITTLE TOKYO','STREET LEVEL',-6.2451,106.79976,178,2],
 [12.12,'LITTLE TOKYO','REFLECTED LIGHT',-6.24514,106.79979,183,2],
 [13.63,'LITTLE TOKYO','STREET LEVEL',-6.24522,106.7999,183,2],
 [14.17,'MELAWAI RAYA','SWEEPING',-6.24574,106.8,358,145],
 [17.59,'MELAWAI RAYA','THERMAL VIEW',-6.2476,106.8001,352,297],
 [20.02,'MELAWAI RAYA','MOVING NORTH',-6.24773,106.80011,352,296],
 [21.54,'SCBD','GLASS FACADE',-6.228,106.8109,86,224],
 [26.56,'JALAN SUDIRMAN','ISTORA BELOW',-6.2238,106.8096,346,146],
 [28.48,'ISTORA','PLATFORM LEVEL',-6.22256,106.80864,11,-14],
 [31.84,'ISTORA','LAST CARRIAGE',-6.22256,106.80864,0,-14],
 [34.86,'MRT LINE 1','NORTH TO BUNDARAN HI',-6.22256,106.80864,0,-18],
 [37.61,'MRT PHASE 2A','UNDER CONSTRUCTION',-6.19489,106.82323,359,-27],
 [39.97,'MRT PHASE 2A','TUNNEL PLAN',-6.156,106.81332,358,-22],
 [41.65,'KOTA TUA','FATAHILLAH SQUARE',-6.13419,106.8133,163,2],
 [45.42,'KOTA TUA','LIGHTING GRID',-6.13413,106.81357,155,27],
 [46.71,'KOTA TUA','ISOLATING SOURCE',-6.13387,106.81326,170,80],
 [53.25,'SOURCE FOUND','FATAHILLAH SQUARE',-6.13456,106.813256,165,1.6],
 [57.85,'JAKARTA','',-6.13456,106.813256,165,1.6]
];
const clip=v=>Math.min(1,Math.max(0,v)),pad=(v,n=2)=>String(Math.round(v)).padStart(n,'0');
const hot='#fdc700',cold='#f3f5ff',dim='#c5c5d1';
function dms(n){const m=(Math.abs(n)%1)*60;return Math.floor(Math.abs(n))+'°'+pad(Math.floor(m))+'′'+((m%1)*60).toFixed(1)+'″'}
export function createDisplay(seek,leave){
 const hud=$('#storyHUD'),ctx=hud.getContext('2d'),box=$('#filmMenu'),panel=$('#chapters');
 const sound=$('#radio'),audio=new Audio();
 audio.preload='auto';
 let time=0,audible=false,shown=false,w,h,small,S,handle,playRequest=0;
 const trackURL='flight/radio.mp3?mix=jakarta-stereo-02';
 // Plain static servers may report a zero-length seek range even after
 // buffering the entire MP3. A local Blob supports accurate chapter jumps.
 audio.addEventListener('canplay',async()=>{
   const ranges=audio.seekable;
   if(location.protocol==='file:'||(ranges.length&&ranges.end(ranges.length-1)>.01))return;
   try{
     const response=await fetch(trackURL);
     if(!response.ok)return;
     const blob=await response.blob();
     const current=audio.seekable;
     if(current.length&&current.end(current.length-1)>.01)return;
     playRequest++;
     audio.src=URL.createObjectURL(blob);
     if(shown&&audible)sync(time);
   }catch(error){console.warn('Could not cache audio for seeking',error)}
 },{once:true});
 function size(){
   w=innerWidth;h=innerHeight;
   const d=Math.min(2,devicePixelRatio);
   hud.width=w*d;hud.height=h*d;ctx.setTransform(d,0,0,d,0,0);
   small=w/h<1.13;
   S=Math.max(.63,Math.min(w/1280,h/720));
 }
 function hide(){
   clearTimeout(handle);
   handle=setTimeout(()=>{if(panel.hidden&&!box.contains(document.activeElement))box.classList.add('quiet')},2600)
 }
 function wake(){if(shown){box.classList.remove('quiet');hide()}}
 function sync(t){
   if(!audible||!shown)return;
   const track=++playRequest;
   audio.currentTime=t;
   audio.play().catch(()=>{if(track!==playRequest)return;sound.textContent='Sound off';sound.setAttribute('aria-pressed','false');audible=false})
 }
 function open(){
   box.classList.remove('quiet');
   shown=true;document.body.classList.add('screening');hud.hidden=false;box.hidden=false;
   if(!audio.hasAttribute('src'))audio.src=trackURL;
   wake()
 }
 function close(){
   shown=false;playRequest++;clearTimeout(handle);audio.pause();panel.hidden=true;
   $('#cutMenu').setAttribute('aria-expanded','false');hud.hidden=true;box.hidden=true;document.body.classList.remove('screening');
 }
 function toggle(){panel.hidden=!panel.hidden;$('#cutMenu').setAttribute('aria-expanded',String(!panel.hidden));wake()}
 $('#cutMenu').onclick=toggle;$('#skip').onclick=leave;
 for(const b of panel.querySelectorAll('[data-cut]'))b.onclick=()=>{toggle();seek(+b.dataset.cut);b.blur()};
 sound.onclick=()=>{
   audible=!audible;sound.textContent=audible?'Sound on':'Sound off';sound.setAttribute('aria-pressed',String(audible));
   if(audible)sync(time);else {playRequest++;audio.pause()}sound.blur();wake()
 };
 window.addEventListener('pointermove',wake,{passive:true});
 window.addEventListener('pointerdown',e=>{
   if(shown&&!panel.hidden&&!box.contains(e.target))toggle();wake()
 },{passive:true});
 window.addEventListener('keydown',e=>{
   if(!shown)return;
   if(e.key==='Escape'){if(!panel.hidden)toggle();else leave();e.preventDefault();e.stopImmediatePropagation()}
   if(!panel.hidden&&e.key!=='Escape')return;
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
     seek(Math.min(62,Math.max(0,time+(e.key==='ArrowLeft'?-3:3))));e.preventDefault();e.stopImmediatePropagation()
   }
   wake()
 },true);
 function text(s,x,y,px=13,c=cold,align='left',weight=600){
   ctx.letterSpacing='0px';ctx.font=weight+' '+px*S+'px Montserrat, sans-serif';ctx.fillStyle=c;ctx.textAlign=align;
   ctx.fillText(s,x,y)
 }
 function rule(x,y,X,Y,c='#ffffff77',d=1){
    ctx.lineWidth=d;ctx.strokeStyle=c;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.stroke()
 }
 function corners(x,y,width,height,len,c,d=1){
   for(const a of [0,1])for(const b of [0,1]){
     const X=x+a*width,Y=y+b*height;
     rule(X,Y,X+len*(1-2*a),Y,c,d);rule(X,Y,X,Y+len*(1-2*b),c,d)
   }
 }
 function type(str,x,y,size,color=cold,align='left',weight=700,tracking=0,max=w){
   ctx.font=weight+' '+size+'px Montserrat, Arial, sans-serif';
   ctx.letterSpacing=(tracking*size)+'px'; ctx.textAlign=align;ctx.fillStyle=color;
   ctx.fillText(str,x,y,max);
 }
 function logo(x,y,px,align='left'){
   ctx.save();ctx.shadowBlur=0;
   ctx.font='900 '+px+'px Montserrat, Arial';ctx.letterSpacing=-.05*px+'px';
   const off=ctx.measureText('ODIE').width;
   const left=x-(align==='center'?ctx.measureText('ODIE.').width*.5:0);
   type('ODIE',left,y,px,'#fff','left',900,-.05);
   type('.',left+off,y,px,hot,'left',900,-.05);
   ctx.restore();
   return left+off+px*.12
 }
 function label(cam,x,y,z,title,detail,radius,progress=1){
   const p=new T.Vector3(x,y,z).project(cam);
   if(p.z>1||Math.abs(p.x)>.94||Math.abs(p.y)>.78)return;
   const X=(p.x+1)*w/2,Y=(1-p.y)*h/2;
   const r=Math.max(10,Math.min(radius*h,96*S)),side=X+r+135*S>w-12?-1:1;
   ctx.save();
   corners(X-r,Y-r,2*r,2*r,r*.28,hot,1.45);
   const a=small?11:12*S,tx=Math.max(10,Math.min(w-132*S,X+side*(r+9*S)));
   const align=side===1?'left':'right';
   const xx=side<0?Math.max(128*S,tx):tx;
   ctx.shadowBlur=8;
   type(title,xx,Y-r+5*S,a,'#fff',align,850,.012);type(detail,xx,Y-r+22*S,a,hot,align,780);
   ctx.restore();
 }
 const fade=x=>clip(x)**2*(3-2*clip(x));
 function dot(X,Y,px,opacity,t){
    ctx.save();ctx.globalAlpha*=opacity;
    const hit=locator(t);
    px*=1+.45*hit;
    if(hit>.005){
      const r=(18+17*(1-hit))*S;
      ctx.save();ctx.globalAlpha*=Math.sqrt(hit);ctx.shadowBlur=3;
      corners(X-r,Y-r,2*r,2*r,r*.32,hot,Math.max(1.2,1.67*S));
      ctx.restore()
    }
    const g=ctx.createRadialGradient(X,Y,0,X,Y,px*5);
    g.addColorStop(0,'#ffcd00b0');g.addColorStop(1,'#ffab0000');
    ctx.fillStyle=g;ctx.fillRect(X-px*5,Y-px*5,px*10,px*10);
    ctx.beginPath();ctx.arc(X,Y,px,0,Math.PI*2);ctx.fillStyle=hot;ctx.fill();
    const pulse=(t*1.04)%1;
    ctx.globalAlpha*=1-pulse;
    ctx.strokeStyle=hot;ctx.lineWidth=1.1;ctx.beginPath();ctx.arc(X,Y,px*2+18*S*pulse,0,Math.PI*2);ctx.stroke();
    ctx.restore()
 }
 function clue(cam,x,y,z,str,t){
    const p=new T.Vector3(x,y,z).project(cam);
    if(p.z<1&&Math.abs(p.x)<.92&&Math.abs(p.y)<.78)dot((1+p.x)*w*.5,(1-p.y)*h*.5,Math.max(3,4.5*S),str,t)
 }
 function caption(t){
   const j=radio.findLastIndex(x=>x[0]<=t);
   if(j<0)return;
   const [start,end,line]=radio[j];
   if(t>end+.24)return;
   const f=small?Math.max(14,Math.min(24,w*.038)):Math.max(14,21*S);
   const max=Math.min(w*.92,630*S);
   ctx.font='650 '+f+'px Montserrat, Arial';ctx.letterSpacing='0px';
   let lines=[line];
   if(ctx.measureText(line).width>max-30){
     const split=line.lastIndexOf(' ',Math.ceil(line.length*.58));
     if(split>0)lines=[line.slice(0,split),line.slice(split+1)]
   }
   const wid=Math.min(max,Math.max(...lines.map(l=>ctx.measureText(l).width))+f*1.8);
   const ht=f*(lines.length*1.25+.65);
   const y=h-(small?Math.max(38,h*.064):Math.max(30,50*S))-ht;
   ctx.save();ctx.globalAlpha=fade((t-start)*11)*fade((end+.24-t)*6);
   ctx.shadowBlur=0;
   ctx.fillStyle='#040609db';ctx.beginPath();ctx.roundRect((w-wid)/2,y,wid,ht,4);ctx.fill();
   lines.forEach((l,i)=>type(l,w/2,y+f*(1.33+1.25*i),f,cold,'center',650,0,wid-15));
   ctx.restore();
 }
 const buttons=[...panel.querySelectorAll('[data-cut]')];
 function draw(t,k,camera,count){
   time=t;hud.dataset.frame=String(Math.floor(t*30+1e-6));
   if(audible&&!audio.seeking&&audio.readyState>=2&&Math.abs(audio.currentTime-t)>.22){
     const ranges=audio.seekable;
     if(ranges.length&&ranges.end(ranges.length-1)>=t)audio.currentTime=t;
   }
   ctx.clearRect(0,0,w,h);
   const cx=w*.5,cy=h*.5,padX=small?18:45*S,padY=small?22:36*S,R=w-padX;
   ctx.shadowColor='#000a';ctx.shadowBlur=6;
   const activeShot=buttons.findLast(b=>+b.dataset.cut<=t);
   if(activeShot && !activeShot.hasAttribute('aria-current')){
     panel.querySelector('[aria-current]')?.removeAttribute('aria-current');
     activeShot.setAttribute('aria-current','true');
   }
   const end=fade((t-58.91)/.97);
   const vignette=ctx.createLinearGradient(0,0,0,h);
   for(const [y,c] of [[0,'#04040ae0'],[.24,'#07091209'],[.7,'#06071100'],[1,'#030408b0']])vignette.addColorStop(y,c);
   ctx.fillStyle=vignette;ctx.fillRect(0,0,w,h);
   if(t<2.66){
     ctx.save();ctx.globalAlpha=1-fade((t-2.03)/.63);
     const scale=Math.min(w/6.8,h/4.5);
     const X=small?padX:w*.082,Y=h*.618;
     ctx.fillStyle='#0709113b';ctx.fillRect(0,0,w,h);
     type('NIGHT SEARCH    /    01',X+3,Y-.83*scale,Math.max(12,scale*.106),hot,'left',800,.14);
     type('JAKARTA',X,Y,scale,'#fff','left',900,-.065,w-X*2);
     rule(X+4,Y+scale*.155,X+4+scale*.62,Y+scale*.155,hot,3);
     ctx.restore()
   }
   if(t<57.15){
     const lead=small?20:28*S;
     ctx.save(); ctx.globalAlpha=1-fade((t-56.65)*2.1);
     logo(padX,padY+lead*.76,lead);
     ctx.restore()
   }
   if(t>2.35&&t<57.87){
     const i=levels.findLastIndex(x=>t>=x[0]),a=levels[i],b=levels[i+1]||a;
     const u=clip((t-a[0])/(b[0]-a[0])),at=n=>a[n]+(b[n]-a[n])*u;
     const active=t<9.2?-1:t<21.54?0:t<27?1:t<39.95?2:3;
     const f=small?1:S,top=padY+(small?44:56*S);
     ctx.save();ctx.globalAlpha=fade((t-2.35)*3.2)*(1-fade((t-55.93)/1.43));
     type(a[1],padX,top,small?Math.min(19,w*.048):29*S,cold,'left',900,-.042,small?w*.57:w*.33);
     type(a[2]||'BUNDARAN HI',padX,top+19*f,small?9:11.4*S,hot,'left',760,.113,small?w*.57:w*.36);
     const sec=4+Math.floor(t);
     text('20:'+pad(10+Math.floor(sec/60))+':'+pad(sec%60)+' WIB',R,padY+19*f,small?18:18,cold,'right');
     if(!small){
       text(dms(at(3))+' S   '+dms(at(4))+' E',R,padY+45*S,13,dim,'right',500);
       const alt=k>4&&k<10?a[6]:camera.position.y;
       text((alt<0?'DEPTH  ':'ALT  ')+Math.abs(alt).toFixed(1)+' M     FR '+pad(t*30,4),R,padY+65*S,13,dim,'right',500);
       const compass=padY+4*S,bearing=(a[5]+Math.sin(2*t)*1.5+360)%360;
       for(let j=-15;j<=15;j++){
         const x=cx+(j-bearing%5/5)*10*S;
         rule(x,compass,x,compass+(j%5===0?11:5)*S,'#edefff93',1)
       }
       text(pad(Math.round(bearing)%360,3)+'°',cx,compass+32*S,14,hot,'center',700);
     }
     const y=h-(small?Math.max(h*.201,147):81*S);
     const state=t<6.3?'MAPPING':t<12?'TRACKING':t<14.18?'REFLECTION':t<21.54?'ROOFTOPS':t<27?'GLASS':t<34.86?'NORTHBOUND':t<41.65?'ROUTE PLAN':t<46.7?'CITY GRID':t<53.25?'ONE LIGHT':'ORIGIN FOUND';
     const status=t<6.3?count.toLocaleString('en-US')+' BUILDINGS':state;
     type(status,R,y+10*f,small?10:12*S,hot,'right',800,.09);
     type(active<0?'JAKARTA':(['BLOK M','SCBD','ISTORA','KOTA TUA'])[active],padX,y+10*f,small?10:12*S,cold,'left',760,.09);
     if(!small){
       const len=124*S;
       rule(padX,y+24*S,padX+len,y+24*S,'#ffffff44',2);
       rule(padX,y+24*S,padX+len*t/62.3,y+24*S,hot,2);
       text('SIGNAL   '+pad(Math.min(100,Math.round(18+t*1.32+Math.sin(t*4)*3+(t>46.7?12:0))))+'%',R,y+30*S,12,dim,'right')
     }
     if(t>3.1&&t<4.6)clue(camera,0,27,0,1,t);
     if(t>6.51&&t<8.83)clue(camera,2.18,17.5,-155+(t-6.29)*17,1,t);
     if(t>11.8&&t<14.12)clue(camera,.26,.03,1.5,fade((t-11.8)*3),t);
     if(t>14.42&&t<20.35)clue(camera,30+17*(t-15),11,61-22*(t-15),1,t);
     if(t>22.16&&t<25.74){
       // Keep tracking the reflection across the corner of the tower.
       const along=fade((t-23.84)/1.9);
       clue(camera,56-6.1*clip(along*3),112,21.8-36*clip((along-1/3)*1.5),1,t)
     }
     if(t>30.72&&t<31.34)clue(camera,5.23,1.65,-18,1,t);
     if(t>32&&t<34.8)clue(camera,.1,1.94,-25,1,t);
     if(t>38.01&&t<41.65)dot(cx,cy,4*S,.96,t);
     if(t>46.92&&t<52.1)clue(camera,.22,1.17,-.14,1,t);
     if(t>50.44&&t<53.4)label(camera,.22,1.17,-.14,'SOURCE','DESK LAMP',.047);
     ctx.restore();
   }
   if(t>58.91){
     ctx.save();ctx.globalAlpha=end;
     ctx.fillStyle='#050506';ctx.fillRect(0,0,w,h);
     const px=Math.min(w*.188,h*.16);
     const dx=logo(cx,cy+px*.24,px,'center');
     dot(dx,cy+px*.13,px*.11,fade((t-59.75)*5)*(1-fade((t-60.44)*1.65)),t);
     type('JAKARTA    /    NIGHT SEARCH',cx,cy+px*.58,Math.max(10,px*.117),'#d9dbde','center',750,.13);
     ctx.restore()
   }
   caption(t)
 }

 return {draw,size,sync,open,close,suspend:()=>{playRequest++;audio.pause()}}
}
