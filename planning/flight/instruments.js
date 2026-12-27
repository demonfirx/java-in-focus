import {soundtrack} from './sound.js';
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
 let time=0,shown=false,w,h,small,S,handle;
 const track=soundtrack();
 function size(){
   w=innerWidth;h=innerHeight;
   const d=Math.min(2,devicePixelRatio);
   hud.width=w*d;hud.height=h*d;ctx.setTransform(d,0,0,d,0,0);
   small=w/h<1.13;
   S=Math.max(.63,Math.min(w/1280,h/720));
   track.size(S,small);
 }
 function hide(){
   clearTimeout(handle);
   handle=setTimeout(()=>{if(panel.hidden&&!box.contains(document.activeElement))box.classList.add('quiet')},2600)
 }
 function wake(){if(shown){box.classList.remove('quiet');hide()}}
 function open(){
   box.classList.add('quiet');
   shown=true;document.body.classList.add('screening');hud.hidden=false;
   track.open()
 }
 function close(){
   shown=false;clearTimeout(handle);track.close();panel.hidden=true;
   $('#cutMenu').setAttribute('aria-expanded','false');hud.hidden=true;document.body.classList.remove('screening');
 }
 function toggle(){panel.hidden=!panel.hidden;$('#cutMenu').setAttribute('aria-expanded',String(!panel.hidden));wake()}
 $('#cutMenu').onclick=toggle;$('#skip').onclick=leave;
 for(const b of panel.querySelectorAll('[data-cut]'))b.onclick=()=>{toggle();seek(+b.dataset.cut);b.blur()};
 $('#world').addEventListener('click',()=>track.unlock());
 const audioPanel=$('#filmVolume');
 function outsideSound(e){return !audioPanel.contains(e.target)}
 window.addEventListener('pointermove',e=>{if(outsideSound(e)&&e.pointerType!=='touch')wake()},{passive:true});
 window.addEventListener('pointerdown',e=>{
   if(!outsideSound(e))return;
   if(shown&&!panel.hidden&&!box.contains(e.target))toggle();wake()
 },{passive:true});
 window.addEventListener('keydown',e=>{
   if(!shown)return;
   if(e.key==='Escape'){if(!panel.hidden)toggle();else leave();e.preventDefault();e.stopImmediatePropagation()}
   if(!outsideSound(e)||!panel.hidden)return;
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
     seek(Math.min(62,Math.max(0,time+(e.key==='ArrowLeft'?-3:3))));e.preventDefault();e.stopImmediatePropagation()
   }
   wake()
 },true);
 function text(s,x,y,px=13,c=cold,align='left',weight=600){
   ctx.letterSpacing='0px';ctx.font=weight+' '+px*S+'px Consolas, monospace';ctx.fillStyle=c;ctx.textAlign=align;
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
    const hit=locator(t),r=Math.max(2.1,px*.74)*(1+.32*hit);
    const halo=ctx.createRadialGradient(X,Y,r*.3,X,Y,r*5);
    halo.addColorStop(0,'#ffdf69dc');halo.addColorStop(.26,'#ffbd004a');halo.addColorStop(1,'#ff9b0000');
    ctx.fillStyle=halo;ctx.fillRect(X-r*5,Y-r*5,r*10,r*10);
    ctx.beginPath();ctx.arc(X,Y,r,0,2*Math.PI);ctx.fillStyle='#ffda21';ctx.fill();
    if(hit>.02){
      const gap=r*(4.2-hit);
      corners(X-gap,Y-gap,gap*2,gap*2,gap*.47,'#ffcb56a8',1);
    }
    ctx.restore()
 }
 function clue(cam,x,y,z,str,t){
    const p=new T.Vector3(x,y,z).project(cam);
    if(p.z<1&&Math.abs(p.x)<.92&&Math.abs(p.y)<.78)dot((1+p.x)*w*.5,(1-p.y)*h*.5,Math.max(3,4.5*S),str,t)
 }
 // Cast and map credits use the same typography at both ends of the flight.
 function credits(t,alpha){
   const scale=Math.min(w/(small?538:776),h/494);
   ctx.save();ctx.translate(w*.5,h*.5);ctx.scale(scale,scale);
   ctx.globalAlpha=alpha;
   logo(-208,10,32);
   const plus=x=>{rule(x-5,0,x+5,0,'#fff9',1.45);rule(x,-5,x,5,'#fff9',1.45)};
   plus(-98);
   // Triangulated wire glyph and a folded map, drawn at display resolution.
   ctx.save();ctx.translate(-68,-1);ctx.rotate(-.2);
   const triangle=(x,y,a)=>{
     ctx.beginPath();ctx.moveTo(x-a*.58,y-a*.5);ctx.lineTo(x+a*.58,y-a*.5);
     ctx.lineTo(x,y+a*.5);ctx.closePath();ctx.strokeStyle=cold;ctx.lineWidth=1;ctx.stroke()
   };
   triangle(0,1,23);triangle(-6.63,-4.75,11.5);triangle(6.63,-4.75,11.5);triangle(0,6.75,11.5);
   ctx.restore();
   type('three.js',-49,7,20,cold,'left',650,-.045);
   plus(39);
   for(let j=0;j<3;j++){
     const x=58+j*8,y=9-4*(j%2),b=5*(j%2?1:-1);
     ctx.fillStyle=['#91b876','#c9ecab','#86b29c'][j];
     ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+8,y+b);ctx.lineTo(x+8,y+b-17);ctx.lineTo(x,y-17);ctx.fill()
   }
   rule(61,6,77,-10,'#edfaf6',1.7);
   type('OpenStreetMap',89,7,19,cold,'left',650,-.035);
   if(t>57)type('Map data © OpenStreetMap contributors',0,37,11,'#e7e2e6','center',510,.065);
   ctx.restore()
 }
 const ember='#ff795b';
 function caption(t){
   const j=radio.findLastIndex(x=>x[0]<=t);
   if(j<0)return;
   const [start,end,line]=radio[j];
   if(t>end+.24)return;
   const f=small?Math.max(14,Math.min(24,w*.038)):Math.max(12,18.6*S);
   const width=small?w-32:Math.min(w*.53,615*S);
   const gutter=small?12:96*S;
   ctx.save();
   ctx.globalAlpha=fade((t-start)*11)*fade((end+.24-t)*6);
   ctx.shadowBlur=0;
   ctx.font='600 '+f+'px Montserrat, Arial';ctx.letterSpacing='0px';ctx.textAlign='left';
   const space=ctx.measureText(' ').width;
   const rows=[[]],words=line.split(' ');
   let used=0;
   words.forEach((word,i)=>{
     const length=ctx.measureText(word).width;
     if(used+length>width-gutter-18&&used){rows.push([]);used=0}
     rows.at(-1).push({word,i,length});
     used+=space+length
   });
   const ht=f*(rows.length*1.22+1.12);
   const x=(w-width)*.5,y=h-(small?Math.max(59,h*.077):Math.max(53,56*S))-ht;
   ctx.fillStyle='#040609cf';ctx.beginPath();ctx.roundRect(x,y,width,ht,4);ctx.fill();
   corners(x,y,width,ht,5*S,'#f873506e');
   if(!small){
     ctx.save();
     text('RX',x+12*S,y+ht*.43,10,ember,'left',700);
     text(pad(j+1),x+12*S,y+ht*.76,10,'#c8c9d3');
     // Radio keying is driven by the same dialogue cue as the caption.
     for(let i=0;i<14;i++){
       const a=(.2+Math.abs(Math.sin(i*1.67-t*9)*Math.cos(i*.28+t*7)))*.25*ht;
       const xi=x+(37+i*3.4)*S;
       rule(xi,y+ht*.5-a,xi,y+ht*.5+a,ember,1.42*S)
     }
     ctx.restore()
   }
   const current=Math.min(words.length-1,Math.floor(clip((t-start)/(end-start))*words.length));
   for(let row=0;row<rows.length;row++){
     const base=y+ht*.5+f*(.34+1.22*(row-(rows.length-1)*.5));
     let pos=x+gutter;
     for(const {word,i,length} of rows[row]){
       ctx.fillStyle=i===current?'#ff9779':'#f6f6fb';ctx.fillText(word,pos,base);
       pos+=space+length
     }
     if(row===rows.length-1&&pos+f*.5<x+width) {
       ctx.fillStyle=ember;ctx.fillRect(pos,base-f*.78,.33*f,f*.81)
     }
   }
   ctx.restore()
 }
 const buttons=[...panel.querySelectorAll('[data-cut]')];
 function draw(t,k,camera,count,readout){
   time=t;hud.dataset.frame=String(Math.floor(t*30+1e-6));
   ctx.clearRect(0,0,w,h);
   const cx=w*.5,cy=h*.5,padX=small?18:45*S,padY=small?22:36*S,R=w-padX;
   ctx.shadowColor='#000a';ctx.shadowBlur=6;
   const activeShot=buttons.findLast(b=>+b.dataset.cut<=t);
   if(activeShot && !activeShot.hasAttribute('aria-current')){
     panel.querySelector('[aria-current]')?.removeAttribute('aria-current');
     activeShot.setAttribute('aria-current','true');
   }
   const end=fade((t-59.48)/.68);
   const vignette=ctx.createLinearGradient(0,0,0,h);
   for(const [y,c] of [[0,'#04040aa8'],[.19,'#07091209'],[.71,'#06071100'],[1,'#030408a0']])vignette.addColorStop(y,c);
   ctx.fillStyle=vignette;ctx.fillRect(0,0,w,h);
   if(t<2.25)credits(t,fade((t-.33)/.27)*(1-fade((t-1.87)/.33)));
   if(end>0)credits(t,end);
   if(t>2.35&&t<57.87){
     const i=levels.findLastIndex(x=>t>=x[0]),a=levels[i],b=levels[i+1]||a;
     const u=clip((t-a[0])/(b[0]-a[0]));
     const at=n=>k===0?(n===3?-6.195-(camera.position.z+3)/110574:106.823+(4-camera.position.x)/110674):a[n]+(b[n]-a[n])*u;
     const active=t<9.2?-1:t<21.54?0:t<27?1:t<39.95?2:3;
     const f=small?1:S;
     const top=padY+(small?57:Math.max(57,63*S));
     const alt=k>4&&k<10?a[6]:camera.position.y;
     ctx.save();ctx.globalAlpha=fade((t-2.43)*3.38)*(1-fade((t-55.93)/1.43));
     if(audioPanel.hidden)logo(padX,padY+(small?15:21*S),small?20:28*S);
     if(!small)corners(22*S,18*S,w-44*S,h-60*S,22*S,'#e9e8ed99',1.1*S);
     type(a[1],padX,top,small?Math.min(18,w*.048):24*S,cold,'left',860,-.033,small?w*.62:w*.33);
     const sub=a[2]||(small?'BUNDARAN HI':count.toLocaleString('en-US')+' BUILDINGS, REAL MAP DATA');
     text(sub,padX,top+17*f,small?14:12.8,ember,'left',600);
     const sec=4+Math.floor(t);
     text('20:'+pad(10+Math.floor(sec/60))+':'+pad(sec%60)+' WIB',R,padY+18*f,small?18:20,cold,'right',700);
     if(!small){
       text(dms(at(3))+' S',R,padY+40*S,12.7,dim,'right',500);
       text(dms(at(4))+' E',R,padY+55*S,12.7,dim,'right',500);
       text((alt<0?'DEPTH  ':'ALT  ')+Math.abs(alt).toFixed(0)+' M',R,padY+70*S,12.7,dim,'right',500);
       text('FR  '+pad(Math.floor(t*30),5),R,padY+85*S,12.7,dim,'right',500);
       const compass=padY+4*S;
       const bearing=(a[5]+Math.sin(2*t)*1.5+360)%360;
       for(let j=-15;j<=15;j++){
         const x=cx+(j-bearing%5/5)*11*S;
         rule(x,compass,x,compass+(j%5===0?11:5)*S,'#edefff68',1)
       }
       rule(cx,compass+13*S,cx,compass+19*S,ember,2.5*S);
       text(pad(Math.round(bearing)%360,3)+'°',cx,compass+35*S,13,cold,'center',600);
       const y=h-62*S;
       text('SEARCH AREAS',padX,y-83*S,11.6,dim);
       rule(padX,y-77*S,padX+192*S,y-77*S,'#e6e0e054');
       ['BLOK M','SCBD','MRT ISTORA','KOTA TUA'].forEach((area,j)=>{
         const lineY=y+(j-3)*17*S,c=j===active?ember:'#dedbdf';
         if(j===active)rule(padX,lineY-11*S,padX,lineY,ember,3*S);
         text(area,padX+7*S,lineY,12.6,c);
         text(j<active?'CLEAR':j===active?(t>=53.25?'FOUND':'SCAN'):'WAIT',padX+192*S,lineY,12.6,c,'right');
       });
       const state=t<6.29?'BUILDINGS IN RANGE':t<9.2?'MRT LINE':t<14.18?'REFLECTION':t<21.54?'BLOCKS SCANNED':t<27?'GLASS':t<34.86?'NORTHBOUND':t<41.65?'ROUTE PLAN':t<46.7?'CITY GRID':t<53.25?'LIGHTS ON':'SOURCE FOUND';
       const result=t<6.29?pad(readout,5):t<9.2?'01':t<14.18?'BLOK M':t<21.54?pad(readout,5):t<27?'SCBD':t<34.86?'ISTORA':t<41.65?'PHASE 2A':t<46.7?'KOTA TUA':t<53.25?'001':'DESK LAMP';
       text(state,R,y-24*S,11.6,dim,'right');
       text(result,R,y,22,cold,'right',700);
     }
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
     if(t>53.4&&t<55.61&&!small)label(camera,-.236,1.183,.41,'SOURCE','ODIE.',.112);
     if(t>50.44&&t<53.4)label(camera,.22,1.17,-.14,'SOURCE','DESK LAMP',.047);
     ctx.restore();
   }
   caption(t)
 }

 return {draw,size,open,close,track}
}
