// The map works standalone and inside the 3D atlas.
const $ = s => document.querySelector(s);
const small = matchMedia('(max-width:800px)');
const reduced = matchMedia('(prefers-reduced-motion:reduce)');
const main = $('main'), query = $('#q'), list = $('#list'), detail = $('#detail');
const photo = (p, file='hero-s') => '../docs/img/'+p.id+'/'+file+'.webp';
const norm = t => t.toLowerCase().replace(/['’]/g,'').trim();
let drawModel, map, pins=[], current, results=places, category='all', prevCamera, loaded=false;
const motion = () => reduced.matches ? 0 : 560;
function sheet(open) {
  main.classList.toggle('open',open);
  $('#sheet').setAttribute('aria-expanded',open);
  $('#sheet').textContent = current ? current.name + (open?' · Hide details':' · Show details') :
     (open?'Show more map':'Explore '+results.length+' '+(results.length===1?'wonder':'wonders'));
  map?.resize();
}
$('#sheet').onclick=()=>sheet(!main.classList.contains('open'));
function focusArea(bounds, maxZoom=18, duration=motion()) {
  if (!map) return;
  const phone=small.matches, narrow=map.getContainer().clientHeight<355;
  const padding = {left:phone?51:440,right:phone?58:106,top:phone?(narrow?78:130):100,bottom:phone?(narrow?35:66):75};
  if (padding.top+padding.bottom>=map.getContainer().clientHeight-20) padding.top=64,padding.bottom=18;
  map.stop().fitBounds(bounds,{padding,maxZoom,duration,linear:true,pitch:0,bearing:0,retainPadding:false});
}
function frameResults(){
  if(!results.length || !map) return;
  if(results.length===1) return focusArea(results[0].bounds);
  const bb=new maplibregl.LngLatBounds();
  results.forEach(p=>bb.extend(p.point));
  focusArea(bb,9);
}
function shapes(){
  drawModel?.(current?.id);
  const src=map?.getSource('outlines');
  src?.setData({type:'FeatureCollection',features:current?.shapes||[]});
}
function markers(){
  pins.forEach(m=>m.remove()); pins=[];
  if(!map) return;
  // Group only points whose projected buttons would collide at the current zoom.
  const groups=[];
  for (const place of current?[current]:results){
    const pt=map.project(place.point);
    const group=groups.find(g=>g.some(p=>{
      const other=map.project(p.point);
      return Math.abs(pt.x-other.x)<(small.matches?90:113) && Math.abs(pt.y-other.y)<90;
    }));
    if(group)group.push(place);else groups.push([place]);
  }
  for(const group of groups){
    const p=group[0], multi=group.length>1;
    const b=document.createElement('button');
    b.className='pin'+(current?' current':'');
    const label=multi?group.length+' places':p.name;
    b.setAttribute('aria-label', multi?'Zoom to '+group.map(o=>o.name).join(', '):'Show '+p.name);
    b.innerHTML='<b>'+(multi?'<i>'+group.length+'</i>':'<img alt="" src="'+photo(p)+'">')+'</b><span>'+label+'</span>';
    const bb=new maplibregl.LngLatBounds();group.forEach(o=>bb.extend(o.point));
    b.onclick=e=>{e.stopPropagation();if(multi){sheet(false);focusArea(bb,15)}else if(p===current){sheet(true);focusArea(p.bounds)}else selectPlace(p)};
    pins.push(new maplibregl.Marker({element:b,anchor:'bottom'}).setLngLat(bb.getCenter()).addTo(map));
  }
}
function filter(){
  const needle=norm(query.value);
  results=places.filter(p=>(category==='all'||category===p.category) &&
    norm([p.name,p.area,p.aliases,p.category].join(' ')).includes(needle));
  document.querySelectorAll('[data-type]').forEach(b=>b.setAttribute('aria-pressed',category===b.dataset.type));
  $('#count').textContent=results.length+' '+(results.length===1?'place':'places');
  const rows=$('#rows'); rows.replaceChildren();
  for (const p of results){
    const b=document.createElement('button');b.className='row';b.dataset.id=p.id;
    b.innerHTML='<img alt="" src="'+photo(p)+'"><span>'+p.name+'<em>'+p.area+'</em></span>';
    b.onclick=()=>selectPlace(p);
    rows.append(b);
  }
  if(!results.length){
    rows.innerHTML='<p>No places found. Try “Monas” or “Flores”.</p><button class="reset">Clear filters</button>';
    rows.querySelector('.reset').onclick=reset;
  }
  markers();
}
function drawAngle(){
  if (!current) return;
  const i=Number($('#angle').value);
  $('#preview').src=photo(current,'orbit_'+String(i).padStart(2,'0'));
  $('output').textContent=i*7.5+'°';
  $('#angle').setAttribute('aria-valuetext',i*7.5+' degrees');
}
$('#angle').oninput=drawAngle;
$('#rotate').onclick=()=>{
  const spin=$('#spin');spin.hidden=!spin.hidden;
  if(!spin.hidden){drawAngle();$('#angle').focus({preventScroll:true})}
  else $('#preview').src=photo(current);
  $('#rotate').textContent=spin.hidden?'Explore 360°':'Overview';
};
let heading=0;
function selectPlace(p,write=true){
  heading=0;
  if (!current && map) prevCamera={center:map.getCenter(),zoom:map.getZoom(),bearing:map.getBearing(),pitch:map.getPitch()};
  current=p;
  if (write && location.hash!=='#'+p.id) location.hash=p.id;
  list.hidden=true;detail.hidden=false;
  $('#content').scrollTop=0;
  $('#preview').src=photo(p);$('#preview').alt=p.name+' reconstruction';
  $('#rotate').textContent='Explore 360°';$('#spin').hidden=true;$('#angle').value=0;
  const links=p.shapes.map(s=>'<a target="_blank" rel="noopener" href="https://www.openstreetmap.org/way/'+s.properties.way+'">'+s.properties.way+'</a>');
  $('#info').innerHTML='<h2>'+p.name+'</h2><span class="meta">'+p.area+'</span><p>'+p.note+'</p>'+
    '<div class="stat"><b>'+p.metric+'</b>'+p.label+'</div>'+
    '<a class="guide" href="index.html#'+p.id+'">Enter 3D survey ↗</a>'+
    '<a class="guide more" href="../docs/'+p.id+'/index.html" target="_blank" rel="noopener">Full model &amp; measurements ↗</a>'+
    '<p class="source">'+(links.length?'OSM outlines · '+links.join(' · '):'Regional view · Approximate map focus')+'</p>';
  const visit=$('#info .guide');
  const angle=document.createElement('button');
  angle.id='showModel';angle.textContent=p.id==='toraja'?'Tilt village map':'View 3D on map';
  angle.onclick=()=>{focus3D(p,heading);drawModel?.(p.id)};
  visit.after(angle);
  if(parent!==window){
    visit.onclick=e=>{
      e.preventDefault();parent.postMessage({action:'visit',slug:p.id,bearing:map?.getBearing(),pitch:map?.getPitch()},'*');
    };
    $('#info').insertAdjacentElement('afterbegin',visit);visit.after(angle);
  }
  sheet(true);shapes();markers();focusArea(p.bounds);
  $('#back').focus({preventScroll:true});
}
function closeDetail(restore=true){
  const last=current;
  current=null;detail.hidden=true;list.hidden=false;
  if(location.hash)history.replaceState(null,'',location.href.split('#')[0]);
  shapes();filter();sheet(false);
  if(map && restore && prevCamera)map.stop().jumpTo(prevCamera);
  else if(restore)frameResults();
  prevCamera=undefined;
  if(last)(small.matches?$('#sheet'):$('[data-id="'+last.id+'"]'))?.focus({preventScroll:true});
}
function reset(){
  query.value=''; category='all'; closeDetail(false); frameResults();
}
$('#all').onclick=reset;
$('#back').onclick=()=>closeDetail();
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){if(current)closeDetail();else reset()}
});
query.oninput=()=>{
  if (current){closeDetail(false);query.focus({preventScroll:true})}
  filter();sheet(true);
};
$('form').onsubmit=e=>{
  e.preventDefault();query.blur();if(results.length===1)selectPlace(results[0]);else{sheet(true);frameResults()}
};
document.querySelectorAll('[data-type]').forEach(b=>b.onclick=()=>{
  category=b.dataset.type;filter();sheet(true);frameResults();
});
window.onhashchange=()=>{
  const p=places.find(o=>o.id===location.hash.slice(1));
  if(p && p!==current){selectPlace(p,false);prevCamera=null}
  if(!p && current)closeDetail();
};
window.addEventListener('message',e=>{
  if(e.source!==parent || parent===window || e.data?.action!=='align')return;
  const p=places.find(v=>v.id===e.data.slug);
  if(p && p!==current)selectPlace(p);
  else map?.resize();
  if(Number.isFinite(e.data.bearing))heading=e.data.bearing;
});
function unavailable(){
  $('#note').hidden=false;
  $('#note').textContent='Map unavailable. Browse the models below.';
  $('#controls').hidden=true;
  document.body.classList.add('noMap');
}
function focus3D(p,bearing=0,pitch=55){
 if(!map)return;
 const z={monas:16.85,borobudur:17,prambanan:16.55,toraja:16.1,padar:12.15,kelimutu:14.25,toba:9.1};
 sheet(false);
 const phone=small.matches;
 const center=({toba:[98.82,2.62],kelimutu:[121.813,-8.766],padar:[119.566,-8.665]})[p.id]||p.point;
 map.stop().easeTo({center,zoom:z[p.id]-(phone ? .83 : 0),pitch,bearing,offset:[phone?-10:173,phone?42:47],duration:motion()});
}
function start(){
  filter();sheet(false);
  if(!window.maplibregl || !window.WebGL2RenderingContext){unavailable();window.onhashchange();return}
  try{
    map=new maplibregl.Map({
      container:'map',style:'https://tiles.openfreemap.org/styles/liberty',
      center:[110.4,-3],zoom:4,attributionControl:false,maxPitch:60,maxZoom:19
    });
  }catch(e){unavailable();window.onhashchange();return}
  map.addControl(new maplibregl.ScaleControl({unit:'metric',maxWidth:88}),'bottom-left');
  map.on('load',()=>{
    loaded=true;document.body.classList.remove('noMap');$('#note').hidden=true;$('#controls').hidden=false;
    if(map.getLayer('water'))map.setPaintProperty('water','fill-color','#addce4');
    for(const layer of ['label_city','label_city_capital'])if(map.getLayer(layer))map.setLayerZoomRange(layer,0,13);
    map.addSource('outlines',{type:'geojson',data:{type:'FeatureCollection',features:[]}});
    map.addLayer({id:'selected',type:'fill',source:'outlines',paint:{'fill-color':'#fc762c','fill-opacity':.17}});
    map.addLayer({id:'outline',type:'line',source:'outlines',paint:{'line-color':'#b4410a','line-width':2.5}});
    if(window.attachSurvey)drawModel=window.attachSurvey(map,state=>{
       document.body.classList.toggle('onModel',state==='on');
       const label=$('#showModel');
       if(label)label.textContent=state==='loading'?'Loading 3D…':state==='on'?'Recenter 3D':state==='error'?'Retry 3D':current?.id==='toraja'?'Tilt village map':'View 3D on map';
    });
    shapes();markers();
  });
  setTimeout(()=>{if(!loaded)unavailable()},18000);
  map.on('moveend',markers);
  map.on('error',()=>{if(!loaded)$('#note').textContent='Waiting for map data…'});
  map.on('pitchend',()=>{
    $('#tilt').setAttribute('aria-pressed',map.getPitch()>1);
    $('#tilt').textContent=map.getPitch()>1?'2D':'3D'
  });
  map.on('click',e=>{if(small.matches && !e.originalEvent.target.closest('.pin'))sheet(false)});
  $('#plus').onclick=()=>map.zoomIn({duration:motion()/2});
  $('#minus').onclick=()=>map.zoomOut({duration:motion()/2});
  $('#tilt').onclick=()=>current&&map.getPitch()<1?focus3D(current,map.getBearing()||heading):map.easeTo({pitch:map.getPitch()>1?0:52,duration:motion()});
  $('#north').onclick=()=>map.easeTo({bearing:0,duration:motion()});
  const frame=()=>{map.resize();current?focusArea(current.bounds,18,0):frameResults()};
  small.addEventListener('change',frame);
  frame();window.onhashchange();
}
start();
