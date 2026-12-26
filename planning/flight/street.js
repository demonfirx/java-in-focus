import * as T from 'three';
import {set,pick,rand} from './studio.js';
import {person} from './cast.js';
const bulb=0xffc488,dark=0x141825;
function car(s,x,z,a,c){
 const {box,oval,cyl}=s;
 box(x,.61,z,1.91,.83,4.36,c,2,a);
 box(x,1.09,z,1.67,.641,2.71,0x192233,7,a);
 box(x,1.455,z,1.7,.1,2.39,c,2,a);
 for(const k of [-1,1])for(const j of [-1,1]){
   box(x+k*.65,.69,z+2.202*j,.42,.158,.1,j===1?0xffebcb:0xe02729,1);
   cyl(x+k*.875,.36,z+j*1.356,.342,.253,0x13121a,0,0,1.57);
   cyl(x+k*.965,.36,z+j*1.356,.19,.122,0x778188,2,0,1.57);
 }
}
export function little(){
 const s=set('little',true),{box,oval,cyl,sign,beam}=s;
 for(let n=0;n<20;n++){
   const k=n%2===0?1:-1;
   box(k*(17+rand()*16),7,-n*6,13,17+rand()*16,9,0x212534,8);
 }
 const names=['TOKYO','KARAOKE','SUSHI','YAKITORI','RAMEN','SAKURA','BAKSO','MELAWAI','KOPI','IZAKAYA','NASI GORENG','UDON'];
 const colors=['#ee5448','#53dccd','#fcb54d','#fb7bb1','#f6e3cf','#4d9ac7'];
 for(let i=-3;i<17;i++){
   const z=-i*7.2;
   for(const side of [-1,1]){
     const h=9+rand()*17;
     const col=pick(colors);
     box(side*13.5,h*.5,z,6,h,7.14,pick([0x26202a,0x574542,0x3c404d,0x353642]),8);
     box(side*10.4,1.717,z,.161,3.22,6.94,0xf2d3a2,14);
     for(let j=-3;j<4;j++){
       box(side*10.21,1.618,z+j,.123,3.205,.129,dark,2);
       box(side*10.212,2.7,z+j,.13,.135,.988,dark);
       box(side*10.05,.417,z+j,.18,.79,.98,0x4b2f2a);
       if(j%2===0)oval(side*10.12,2.4,z+j,.41,.56,.45,0xff6330,1);
     }
     box(side*10.17,3.405,z,.91,.145,7,0x333244,2);
     box(side*10.255,4.11,z,.4,1.217,6.91,dark);
     sign(names[(i+side+15)%12],side*10.024,4.11,z,6.83,.99,'#201a25',col,-side*Math.PI/2);
     sign(names[(i+side+17)%12],side*8.772,4.675,z,2.816,.67,'#121522',pick(colors));
     if(i%3===1||i%4===0){
       const t=side*9;
       box(t,3.04,z+.2,2.32,.22,6.62,0x75252d,0,0,0,-side*.145);
       for(let j=0;j<9;j++)box(t,3.158,z-2.9+j*.731,2.33,.032,.282,0xe3c292,0,0,0,-side*.145);
       box(side*8.745,.567,z,1.364,.914,5.64,0x7e4e2a,6);
       for(let j=0;j<8;j++){
          const q=z+j*.58-2.1;
          cyl(side*8.16,1.129,q,.062,.241,0xd5a943);
          cyl(side*8,.456,q,.142,.048,0xe33b23);
          cyl(side*8,.225,q,.041,.434,0x61676e,2)
       }
     }
     if(i%2){
       box(side*9.574,5.789,z-.29,.223,3.37,.132,0x2d2d31);
       sign(names[(i+18)%12],side*8.632,6.489,z-.21,2.27,.757,'#131724','#ff8573')
     }

     box(side*8.75,4.675,z-.14,2.892,.75,.235,0x161721);
     for(let j=0;j<5;j++)box(side*9.953,5.211+j*.16,z,.069,.035,6.8,parseInt(col.slice(1),16),1);
     if(i%2===0){
       const c=parseInt(pick(colors).slice(1),16);
       box(side*8.51,7.69,z,.95,4.246,.3,c,1);
       for(let j=0;j<4;j++)sign('東京食堂'[j],side*8.51,9.12-j*.94,z+.17,.875,.89,'#211924',col);
       cyl(side*7.061,2.84,z,.065,5.67,dark);
       box(side*7,5.339,z,.484,.17,.783,0xecece0,1);
     }
     if(i>1&&i%3!==0)car(s,side*6.68,z-.54,0,pick([0x352429,0x293467,0x3b3e43]));
     if(i>0)for(let j=0;j<2;j++)person(s,side*(2.1+rand()*3.74),z-2.141-rand()*3,rand()*6.28,{umbrella:rand()<.35?pick([0xa12f2f,0xd29b46,0x1e252d]):0});
   }
   let last;
   for(let j=-7;j<=7;j++){
     const x=j*1.39,y=4.22+x*x*.024;
     if(last)beam(last,[x,y,z],.021,dark);last=[x,y,z];
     cyl(x,y-.21,z,.017,.4,dark);
     oval(x,y-.54,z,.373,.5,.373,j%2===0?0xff642c:0xfc9044,17);
     cyl(x,y-.25,z,.146,.081,dark);cyl(x,y-.832,z,.114,.077,dark);
   }
 }
 for(let i=-5;i<=5;i++)box(i*14,9,-122,13,20+rand()*10,8,0x242839,8);
 for(const v of [-1,1]){
    person(s,v*4.21,.481,-v*1.26,{shirt:0x393644});
    person(s,v*3.298,.032,v*2.76,{shirt:v===1?0x8d6328:0xe2bb85});
    person(s,v*2.677,-1.332,v*.4,{shirt:0x252731});
    person(s,v*4.833,-.94,v*1.917,{shirt:0x50322c,umbrella:0x1e3d45});
    for(let l=0;l<4;l++)box(6.017*v,.31,-1.44-l*1.83,.414,.632,1.68,0x484d56);
 }
 person(s,-1.6,1.64,0,{shirt:0xdf1726});person(s,1.2,-.56,-.31,{shirt:0xf5eee1,umbrella:0xd89e3e});
 person(s,-.405,-2,.56,{shirt:0x996b41});
 return s.finish()
}
function desk(s){
 const {box,oval,cyl,beam}=s;
 const oak=0x734527,metal=0x22212a;
 for(let i=-3;i<=3;i++)box(0,.708,i*.091,.998,.036,.087,i%2?0x915f3c:0x915234,6);
 for(const k of [-1,1]){
   beam([k*.411,.024,-.286],[k*.411,.68,.265],.024,metal,2);
   beam([k*.439,.024,.286],[k*.439,.68,-.265],.024,metal,2);
   beam([k*.4,.64,.28],[k*.4,.64,-.28],.028,metal,2);
 }
 beam([-.425,.334,0],[.425,.334,0],.017,metal);
 box(-.25,.421,.593,.467,.062,.421,oak,6);
 for(const k of [-1,1])for(const j of [-1,1])box(-.25+k*.17,.209,.593+j*.16,.046,.413,.046,0x523423,6);
 box(-.668,.207,.59,.324,.392,.216,0x56493c,4,0,-.15);
 box(-.668,.147,.734,.267,.173,.062,0x463d32,6);
 for(let k of [-1,1])box(-.668+k*.059,.423,.59,.018,.065,.028,0x231913);
 box(-.668,.45,.59,.141,.027,.023,0x281e18);
 person(s,-.236,.547,2.992,{code:true,shirt:0x17263f,size:.985});
 cyl(.166,.797,.145,.047,.129,0x18111a,2);
 cyl(.166,.864,.145,.042,.007,0x2e1d14);
 s.solid(new T.TorusGeometry(.032,.009,6,14),.22,.795,.145,1,1,1,0x18111a,2);
 for(let k of [-1,1])box(-.25,.158,.59+k*.166,.381,.031,.033,oak,6);
 for(let i=-3;i<=3;i++){
   box(0,.728,i*.091+.044,.996,.003,.003,0x28120f);
   for(const k of [-1,1])cyl(.449*k,.729,i*.091,.004,.003,0x514d4c,2)
 }
 cyl(.166,.868,.145,.046,.002,0x070a0f);
 cyl(.354,.75,-.163,.108,.034,0x414253,18);
 beam([.354,.764,-.163],[.369,1.221,-.198],.012,0x464353,18);
 beam([.369,1.221,-.198],[.266,1.29,-.144],.014,0x585568,18);
 const shade=new T.CylinderGeometry(.039,.104,.135,20);
 s.solid(shade,.223,1.24,-.14,1,1,1,0x393952,18,0,0,-.79);
 oval(.165,1.175,-.14,.174,.036,.173,0xfff4d8,13,0,0,-.79);
 const x=-.149;
 box(x,.743,.014,.418,.022,.28,0x8c939d,12);
 box(x,.755,-.016,.389,.006,.154,0x0c0d13,12);
 for(let j=0;j<6;j++)for(let i=0;i<15;i++){
   box(x+(i-7)*.0246,.7615,-.082+j*.0242,.022,.005,.021,0x232632,12);
   box(x+(i-7)*.0246,.765,-.082+j*.0242,.004,.001,.003,0x747883,13);
 }
 box(x,.756,.106,.136,.002,.076,0x8c9099,12);
 box(x,.881,-.145,.427,.273,.012,0x11141b,12,0,-.157);
 const cv=document.createElement('canvas');cv.width=1024;cv.height=640;
 const map=new T.CanvasTexture(cv);map.minFilter=T.LinearFilter;map.generateMipmaps=false;
 const screen=new T.Mesh(new T.PlaneGeometry(.407,.251),new T.MeshBasicMaterial({map}));
 screen.position.set(x,.882,-.137);screen.rotation.x=-.157;
 s.world.add(screen);
 const ctx=cv.getContext('2d');
 return (image,t)=>{
   ctx.fillStyle='#0c111c';ctx.fillRect(0,0,1024,640);
   ctx.font='bold 18px monospace';
   ['// Jakarta · 3D','import * as THREE','from "three";','','const city = await','  loadMap("jakarta");','','for (const b of city){','  drawMesh(b.shape,','    b.height);','}','','camera.fly({','  target: "Blok M",','  curve: path,','  lights: true','});','','scan("Fatahillah");','render(scene);'].forEach((line,i)=>{ctx.fillStyle=['#f0bc88','#edeaf1','#ce8bf0','#61afd6'][i%4];ctx.fillText(line,16,29+29*i)});
   if(image)ctx.drawImage(image,254,0,770,492);
   for(let i=0;i<4;i++)for(let j=0;j<11;j++){
      ctx.fillStyle=['#73dbe3','#4b5dac','#66b37e','#936197'][i];ctx.fillRect(270+67*j,500+34*i,55-(j%3)*7,22);
   }
   ctx.fillStyle='#0003';ctx.fillRect(0,0,1024,640);ctx.fillStyle='#f86347';ctx.fillRect(263+((t-50)*98)%755,498,3,135);
   map.needsUpdate=true;
 }
}
export function square(data){
 const s=set('kota',true),{box,cyl,beam,oval,solid}=s;
 for(const [height,points] of data.kota.buildings){
   const coords=points.map(([x,z])=>[-x,-z-9]);
   if(coords.some(([x,z])=>Math.abs(x)<55&&z<92&&z>-51))continue;
   s.poly(coords,Math.min(27,height||7+rand()*12),pick([0x47424c,0x3f4051,0x333346]))
 }
 for(const a of [-1,1])for(let i=0;i<7;i++){
   box(a*58,5.2,i*19-39,13,10.36,16,0x464854,8)
 }
 for(let i=-12;i<=12;i++)box(i*17,6,-62,16,11+rand()*9,15,0x3e3d44,8)
 const cream=0xffce96,trim=0xe6d4bd,roof=0x55261f;
 box(0,6,-36,94,12,13,cream,11);
 for(const y of [.51,5.82,6.3,11.53,11.91]){
   box(0,y,-29.18,94.49,.31,.77,trim,11)
 }
 for(const side of [-1,1]){
   box(0,14.14,-36+side*3.73,96,.42,9,roof,4,0,side*.544);
   for(let i=0;i<16;i++){
     const x=side*(8.21+i*2.43);
     if(x>46||x< -46)continue;
     for(const y of [3.23,8.95]){
       box(x,y,-29.34,1.825,3.42,.315,0x13191a);
       for(const sign of [-1,1])box(x+sign*.736,y,-29.137,.428,3.37,.114,0x173127);
       box(x,y,-29.108,.062,3.41,.078,0xbaa071,11);
       for(let j=-2;j<3;j++)box(x,y+j*.582,-29.084,1.03,.047,.061,0xbaad8e,11)
     }
     if(i%5===1){
       box(x,13.81,-29.73,2.24,2.38,1.87,trim,11);
       box(x,13.89,-28.766,1.128,1.73,.142,0x231c19);
       for(let k of [-1,1])box(x+k*.68,15.114,-29.73,1.85,.155,2.12,roof,0,0,0,-k*.44)
     }
   }
 }
 box(0,5.97,-29.02,14.481,11.95,3.9,cream,11);
 for(let i=-2;i<=2;i++)for(let j=0;j<2;j++){
   box(i*2.635,3.04+5.978*j,-27.04,1.836,3.638,.121,0x111f1e);
   for(const k of [-1,1])box(i*2.635+k*.84,3.04+5.978*j,-26.942,.37,3.51,.09,0x14221a);
 }
 for(const k of [-1,1])for(let j=0;j<3;j++)box(k*(2.079+1.8*j),5.98,-26.788,.38,11.97,.55,trim,11);
 for(let i=0;i<4;i++)box(0,i*.186,-26.11,7.368-i*.49,.366,3.59-i*.45,trim,11);
 box(0,2.93,-26.847,2.68,4.524,.25,0x0c2618);
 for(let i=0;i<42;i++)box(0,11.97+i*.077,-29,15.43-i*.359,.09,4.8,cream,11);
 for(const k of [-1,1])box(3.985*k,13.625,-29.11,8.79,.268,5.51,trim,11,0,0,-k*.388);
 for(let i=0;i<6;i++)box(0,11.749+i*.117,-26.479,15.89-i*.182,.114,.465,trim,11);
 for(const k of [-1,1])for(let i=0;i<6;i++){
   const x=k*(11.6+i*5.95);
   box(x,1.457,-28.39,.27,.19,.25,0x362c2a);
   box(x,1.592,-28.39,.224,.056,.226,bulb,1)
 }
 cyl(0,17.85,-35.3,2.1,3.73,cream,11);
 for(let i=0;i<12;i++){
   const a=i*Math.PI/6;box(Math.sin(a)*2.08,17.94,-35.3+Math.cos(a)*2.08,.73,2.49,.26,0xb38148,1,a)
 }
 solid(new T.ConeGeometry(2.8,3.25,14),0,21.17,-35.3,1,1,1,roof,4);
 cyl(0,23.88,-35.3,.06,3.37,0xcfac76,2);
 for(let j=0;j<45;j++){
   const x=rand()*73-36,z=rand()*42-19;
   if(Math.hypot(x,z)<7||Math.abs(x)<3||Math.abs(x)<13&&z<0)continue;
   person(s,x,z,rand()*6.28,{umbrella:rand()<.5?pick([0x7d362c,0x36734f,0x2e3047,0xbebfb4]):0})
 }
 for(let k of [-1,1])for(let i=-3;i<4;i++){
   const x=k*36,z=i*11;
   cyl(x,3.66,z,.096,7.258,0x383f4c,2);
   box(x,7.33,z,2.264,.101,.16,0x171617);
   for(const sign of [-1,1])oval(x+sign*.993,7.175,z,.48,.37,.48,bulb,1)
 }
 const display=desk(s);return {...s.finish(),display}
}
