import * as T from 'three';
import radio from './lines.json';
const $=s=>document.querySelector(s);
const levels=[
 [0,'JAKARTA','',-6.1898,106.8232,181,1600],
 [4.58,'JALAN SUDIRMAN','HEADING SOUTH',-6.192,106.82285,181,103],
 [6.3,'MRT LINE 1','TO BLOK M',-6.2174,106.8191,189,60],
 [9.2,'MELAWAI VI','STREET LEVEL',-6.2447,106.7973,92,3],
 [11.24,'LITTLE TOKYO','STREET LEVEL',-6.2451,106.79976,178,2],
 [12.12,'LITTLE TOKYO','TIME STOPPED',-6.24514,106.79979,183,2],
 [13.63,'LITTLE TOKYO','STREET LEVEL',-6.24522,106.7999,183,2],
 [14.17,'MELAWAI RAYA','SWEEPING',-6.24574,106.8,358,145],
 [17.59,'MELAWAI RAYA','CROWD DENSITY',-6.2476,106.8001,352,297],
 [20.02,'MELAWAI RAYA','NO MATCH',-6.24773,106.80011,352,296],
 [21.54,'SCBD','SCANNING EVERY FLOOR',-6.228,106.8109,86,224],
 [26.56,'JALAN SUDIRMAN','MRT ISTORA BELOW',-6.2238,106.8096,346,146],
 [28.48,'MRT ISTORA','PLATFORM LEVEL',-6.22256,106.80864,11,-14],
 [31.84,'MRT ISTORA','CHECKING THE TRAIN',-6.22256,106.80864,0,-14],
 [34.86,'MRT LINE 1','NORTH TO BUNDARAN HI',-6.22256,106.80864,0,-18],
 [37.61,'MRT PHASE 2A','UNDER CONSTRUCTION',-6.19489,106.82323,359,-27],
 [39.97,'MRT PHASE 2A','PLAN DATA ONLY',-6.156,106.81332,358,-22],
 [41.65,'KOTA TUA','FATAHILLAH SQUARE',-6.13419,106.8133,163,2],
 [45.42,'KOTA TUA','REQUESTING BLACKOUT',-6.13413,106.81357,155,27],
 [46.71,'KOTA TUA','POWER OFF. ONE LIGHT LEFT',-6.13387,106.81326,170,80],
 [53.25,'SUBJECT FOUND','FATAHILLAH SQUARE',-6.13456,106.813256,165,1.6],
 [57.85,'JAKARTA','',-6.13456,106.813256,165,1.6]
];
const clip=v=>Math.min(1,Math.max(0,v)),pad=(v,n=2)=>String(Math.round(v)).padStart(n,'0');
const hot='#ff6341',cold='#f3f5ff',dim='#c5c5d1';
function dms(n){const m=(Math.abs(n)%1)*60;return Math.floor(Math.abs(n))+'°'+pad(Math.floor(m))+'′'+((m%1)*60).toFixed(1)+'″'}
export function createDisplay(seek,leave){
 const hud=$('#storyHUD'),ctx=hud.getContext('2d'),box=$('#filmMenu'),panel=$('#chapters');
 const sound=$('#radio'),audio=new Audio();
 audio.preload='none';
 let time=0,audible=false,shown=false,w,h,small,S,handle;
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
   if(!audible)return;
   audio.currentTime=t;
   audio.play().catch(()=>{sound.textContent='Sound off';sound.setAttribute('aria-pressed','false');audible=false})
 }
 function open(){
   shown=true;document.body.classList.add('screening');hud.hidden=false;box.hidden=false;
   if(!audio.hasAttribute('src'))audio.src='flight/radio.mp3';
   wake()
 }
 function close(){
   shown=false;clearTimeout(handle);audio.pause();panel.hidden=true;
   $('#cutMenu').setAttribute('aria-expanded','false');hud.hidden=true;box.hidden=true;document.body.classList.remove('screening');
 }
 function toggle(){panel.hidden=!panel.hidden;$('#cutMenu').setAttribute('aria-expanded',String(!panel.hidden));wake()}
 $('#cutMenu').onclick=toggle;$('#skip').onclick=leave;
 for(const b of panel.querySelectorAll('[data-cut]'))b.onclick=()=>{toggle();seek(+b.dataset.cut);b.blur()};
 sound.onclick=()=>{
   audible=!audible;sound.textContent=audible?'Sound on':'Sound off';sound.setAttribute('aria-pressed',String(audible));
   if(audible)sync(time);else audio.pause();sound.blur();wake()
 };
 window.addEventListener('pointermove',wake,{passive:true});
 window.addEventListener('pointerdown',e=>{
   if(shown&&!panel.hidden&&!box.contains(e.target))toggle();wake()
 },{passive:true});
 window.addEventListener('keydown',e=>{
   if(!shown)return;
   if(e.key==='Escape'){if(!panel.hidden)toggle();else leave();e.preventDefault();e.stopImmediatePropagation()}
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
     seek(Math.min(62,Math.max(0,time+(e.key==='ArrowLeft'?-3:3))));e.preventDefault();e.stopImmediatePropagation()
   }
   wake()
 },true);
 function text(s,x,y,px=13,c=cold,align='left',weight=600){
   ctx.font=weight+' '+px*S+'px Consolas, monospace';ctx.fillStyle=c;ctx.textAlign=align;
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
 function label(cam,x,y,z,title,status,side=1,sz=.04){
   const p=new T.Vector3(x,y,z).project(cam);
   if(p.z>1||Math.abs(p.x)>1.11||Math.abs(p.y)>1.1)return;
   const X=(p.x+1)*w/2,Y=(1-p.y)*h/2,r=h*sz;
   corners(X-r,Y-r,2*r,2.26*r,r*.28,hot,1.3*S);
   const tx=Math.max(16,Math.min(w-111*S,X+side*(r+11*S)));
   text(title,tx,Y-r-8*S,14);text(status,tx,Y-r+12*S,15,hot)
 }
 function draw(t,k,camera,count){
   time=t;hud.dataset.frame=String(Math.floor(t*30+1e-6));
   if(audible&&audio.readyState>=2&&Math.abs(audio.currentTime-t)>.22)audio.currentTime=t;
   ctx.clearRect(0,0,w,h);
   const cx=w/2,cy=h/2,padX=small?15:51*S,padY=small?31:66*S,R=w-padX;
   ctx.shadowColor='#000';ctx.shadowBlur=4;
   if(t<2.4||t>59.38){
     ctx.globalAlpha=t<2.4?clip((t-.13)*2.6)*clip((2.4-t)*3.34):clip((t-59.38)*1.6)*clip((62.3-t)*3.1);
     const s=small?Math.min(.62,w/612):S;
     ctx.font='700 '+31*s+'px Archivo, Arial, sans-serif';ctx.fillStyle=cold;ctx.textAlign='center';
     ctx.fillText('Odie    +    three.js    +    OpenStreetMap',cx,cy+8*s);
     if(t>59.4)text('Map data © OpenStreetMap contributors',cx,cy+39*s,14,dim,'center',400);
     ctx.globalAlpha=1;return
   }
   if(t>=57.84)return;
   const i=levels.findLastIndex(x=>t>=x[0]),a=levels[i],b=levels[i+1]||a;
   const u=clip((t-a[0])/(b[0]-a[0])),at=n=>a[n]+(b[n]-a[n])*u;
   const active=t<9.2?-1:t<21.54?0:t<27?1:t<39.95?2:3;
   if(t>=2.65){
     const inset=small?7:Math.min(w,h)*.044;
     corners(inset,inset,w-2*inset,h-2*inset,25*S,t<53.22?'#eff2ffa0':hot,1.25*S);
     text(a[1],padX,padY,26,cold,'left',800);
     text(a[2]||count.toLocaleString('en-US')+' BUILDINGS, REAL MAP DATA',padX,padY+24*S,small?11:13,hot);
     const seconds=4+Math.floor(t);
     text('20:'+pad(10+Math.floor(seconds/60))+':'+pad(seconds%60),R-31*S,padY,23,cold,'right');
     text('WIB',R,padY,12,cold,'right',400);
     let alt=(k>4&&k<10)?a[5]:camera.position.y;
     const speed=i===5?0:k===5?34:k===6?31:3.6*111000*Math.hypot(a[3]-b[3],a[4]-b[4])/Math.max(.01,b[0]-a[0]);
     const values=[dms(at(3))+'S',dms(at(4))+'E',(alt<0?'DEP ':'ALT ')+Math.abs(alt).toFixed(1)+' M','SPD '+pad(speed,4)+' KM/H','FR '+pad(t*30,6)];
     values.forEach((v,j)=>text(v,R,padY+(22+15*j)*S,12,dim,'right',500));
     const compass=small?padY+62*S:39*S,bearing=(a[5]+Math.sin(2*t)*1.5+360)%360;
     for(let j=-17;j<=17;j++){
        const x=cx+(j-bearing%5/5)*12*S;
        rule(x,compass-4*S,x,compass+(j%5===0?7:1)*S,'#f3eeff6e',.78*S)
     }
     text('▲',cx,compass+19*S,13,hot,'center');text(pad(Math.round(bearing)%360,3)+'°',cx,compass+36*S,14,cold,'center');
     const top=h-(small?186:127)*S;
     text('SEARCH AREAS',padX,top,11,dim,'left',400);
     rule(padX,top+6*S,padX+208*S,top+6*S,'#ffffff35');
     ['BLOK M','SCBD','MRT ISTORA','KOTA TUA'].forEach((name,n)=>{
       const y=top+(24+17*n)*S,c=n===active?hot:dim;
       if(n===active){ctx.fillStyle=c;ctx.fillRect(padX,y-12*S,4*S,14*S)}
       text(name,padX+10*S,y,12,c);text(n<active?'CLEAR':n>active?'WAIT':t>53.24?'MATCH':'SCAN'+'.'.repeat(Math.floor(t*6)%4),padX+201*S,y,12,c,'right')
     });
     const amount=t<9.2?['BUILDINGS',pad(count*clip(Math.pow(clip((t-2.54)/3.42),1.68)),5)]:
       t<21.54?['FACES CHECKED',pad(7*clip((t-12.1)/2.1)+16969*clip((t-14.16)/2.69),5)]:
       t<27?['FLOORS CHECKED',pad(3312*clip((t-21.9)/4.25),4)]:
       t<34.87?['PASSENGERS CHECKED',pad(203*clip((t-31.9)/2.84),4)]:
       t<41.65?['TO KOTA TUA',(11.9*clip((41.65-t)/6.79)).toFixed(1)+' KM']:
       t<53.25?['LIGHTS ON',pad(1+2342*(1-clip((t-46.55)*6)),4)]:['CONFIDENCE','99.8%'];
     text(amount[0],R,top+57*S,11,dim,'right');text(amount[1],R,top+85*S,23,t>53.24?hot:cold,'right');
   }
   if(t>=12.03&&t<13.65){
     ctx.shadowBlur=0;
     for(const sign of [-1,1]){
       for(let j=0;j<4;j++){
         const a=(.05+.081*j)*w;
         const x=cx+sign*a;
         rule(x,h*.077,x,h*.63,'#bde3fa45');
         rule(x,h*.13,cx+sign*(a+42*S),h*.038,'#bde3fa38');
         rule(x,h*.325,cx+sign*(a+42*S),h*.275,'#bde3fa34');
       }
     }
     ctx.shadowBlur=4;
     label(camera,-1.6,1.58,1.64,'FACE 0877','NOT HIM');
     label(camera,1.2,1.5,-.56,'FACE 1390','NOT HIM');
     label(camera,-.405,1.54,-2,'FACE 0263','READING '+pad(100*clip((t-12)/1.42))+'%');
   }
   if(t>31.8&&t<34.6){
     for(let i=-1;i<8;i++)if(camera.position.z+i*4.8>1.6&&camera.position.z+i*4.8<9.6)label(camera,(i%2===0?1:-1)*.61,1.526,-i*4.8-.27,'FACE '+pad(3126+i,4),i%2?'NOT HIM':'READING '+pad(t*137%100)+'%',1,.027)
   }
   if(t>51.72&&t<55.92)label(camera,-.21,1.035,.53,'SUBJECT',t<53.25?'COMPARING '+pad(99*clip((t-51.6)/1.65))+'%':'MATCH 99.8%',1,Math.min(.191,.038+(t-51.72)*.056));
   if(t>14.31&&t<20.1){
      for(let j=0;j<18;j++){
         const pos=new T.Vector3(229*Math.sin(j*631),2.37,66+Math.cos(j*6)*3).project(camera);
         if(pos.z>1)continue;
         const x=(pos.x+1)*w/2,y=(1-pos.y)*h/2;
         ctx.fillStyle='#eac9b9';ctx.fillRect(x,y,1.5,1.5);
         text(pad(3100+j*377,4),x+3,y-2,9,dim)
      }
   }
   if(t>23.63&&t<25.7)label(camera,87,178,-13,'PACIFIC CENTURY PLACE','SCAN',1,.047);
   const j=radio.findLastIndex(x=>x[0]<=t);
   if(j<0)return;
   const [start,end,line]=radio[j];
   if(t>end+.39)return;
   const len=Math.floor(clip((t-start)/(end-start)*1.17)*line.length),y=h-(small?63:75)*S;
   const textSize=Math.min(21*S,(w-128*S)/Math.max(13,line.length*.62));
   const width=Math.min(w-24,Math.max((line.length>28?550:396)*S,(line.length+3)*textSize*.614+112*S)),x=cx-width/2;
   ctx.fillStyle='#070811cd';ctx.fillRect(x,y-25*S,width,47*S);
   corners(x,y-25*S,width,47*S,7*S,'#d96a44a6');
   text('RX',x+11*S,y-4*S,9,hot);text(pad(j+1),x+11*S,y+10*S,10);
   for(let r=0;r<17;r++){
     const amp=(2+11*Math.abs(Math.sin(r*891+t*17)))*S;
     rule(x+(32+2.98*r)*S,y-amp,x+(32+2.98*r)*S,y+amp,hot,1.56*S)
   }
   let pos=x+94*S;
   ctx.textAlign='left';ctx.font='bold '+textSize+'px Consolas, monospace';
   for(const word of line.slice(0,len).split(/(\s+)/)){
     ctx.fillStyle=/jakarta|nobody|heat|clear|nothing|power|match|building|scbd|light|hiding|finished|him/i.test(word)?hot:cold;
     ctx.fillText(word,pos,y+textSize*.3);pos+=ctx.measureText(word).width;
   }
   if(len<line.length||Math.sin(t*23)>0){ctx.fillStyle=hot;ctx.fillRect(pos+4*S,y-10*S,9*S,18*S)}
 }
 return {draw,size,sync,open,close,suspend:()=>audio.pause()}
}
