const zones=[[40.406,56.135],[40.404,56.129],[40.338,56.122],[40.388,56.151],[40.464,56.158]]
let previousPause=false,geoOpen=false,span=1,mapX=0,mapY=0,grab=null,online=true,requestGeo
function boundsGeo(i){
 const [a,b]=zones[i],dx=i?.0105:.157,dy=i?.005:.065
 return [a-dx,b-dy,a+dx,b+dy].map(x=>+x.toFixed(6))
}
function viewGeo(){
 const i=+$('area').value,[lon,lat]=zones[i]
 const a=real?40.397652+p.x/62060:lon,b=real?56.127111-p.y/111320:lat
 const box=boundsGeo(i)
 const mark=real&&a>=box[0]&&a<=box[2]&&b>=box[1]&&b<=box[3]
 zoomCity=i?16:12;centerCity=mercator(lon,lat);tilesCity()
 $('externalMap').href='https://www.openstreetmap.org/#map='+(i?16:12)+'/'+lat+'/'+lon
 $('geoMsg').textContent=(mark?'Метка — автомобиль. ':'')+(i?'Загрузится участок около 1,3 × 1,1 км.':'Для поездки выберите участок.')
 $('loadArea').disabled=!i
}
function planGeo(fit=true){
 const svg=$('network'),ratio=(svg.clientHeight||600)/(svg.clientWidth||900)
 if(fit){
 let xs=[p.x,gate.x],ys=[p.y,gate.y]
 for(const r of roads){const q=at(r,r.l);xs.push(r.x,q.x);ys.push(r.y,q.y)}
 mapX=(min(...xs)+max(...xs))/2;mapY=(min(...ys)+max(...ys))/2
 span=max(max(...xs)-min(...xs)+80,(max(...ys)-min(...ys)+80)/ratio)
 const path=rs=>rs.map(r=>{let q=at(r,r.l);return 'M'+r.x+' '+r.y+'L'+q.x+' '+q.y}).join('')
 const k=span/85
 svg.innerHTML='<path d="'+path(roads)+'" stroke="#869dbc" stroke-width="5" stroke-linecap="round" vector-effect="non-scaling-stroke"/><path d="'+path(line.filter(r=>r.start<travel).map(r=>({...r,l:min(r.l,travel-r.start)})))+'" stroke="#ffc37e" stroke-width="4" vector-effect="non-scaling-stroke"/><circle cx="'+p.x+'" cy="'+p.y+'" r="'+k+'" stroke="white" stroke-width="2" fill="#437dff"/><rect x="'+(gate.x-k)+'" y="'+(gate.y-k)+'" width="'+2*k+'" height="'+2*k+'" fill="#ffc37e" transform="rotate(45 '+gate.x+' '+gate.y+')"/>'
 $('geoMsg').textContent=(real?'Улицы OSM':'Условная схема центра')+' · '+roads.length+' отрезков · до Atlas по прямой '+Math.round(distance())+' м'
 }
 svg.setAttribute('viewBox',[mapX-span/2,mapY-span*ratio/2,span,span*ratio].join(' '))
}
function switchGeo(city){
 online=city
 for(let id of ['area','loadArea','mapContainer','externalMap'])$(id).hidden=!city
 $('plan').hidden=$('zoomPlan').hidden=city
 $('street').className=city?'on':'';$('diagram').className=city?'':'on'
 if(city)viewGeo();else planGeo()
}
function showGeo(){
 if(!geoOpen)previousPause=paused
 geoOpen=true;paused=true;key={};syncSound();$('geo').hidden=false;switchGeo(true)
}
function closeGeo(){
 requestGeo?.abort();requestGeo=null;geoOpen=false;$('geo').hidden=true;paused=previousPause;syncSound()
}
$('cityMap').onclick=showGeo;$('backRoad').onclick=closeGeo
$('street').onclick=()=>switchGeo(true);$('diagram').onclick=()=>switchGeo(false)
$('area').onchange=viewGeo
$('fitPlan').onclick=()=>planGeo()
function scaleGeo(f){span=clamp(span*f,60,60000);planGeo(false)}
$('closer').onclick=()=>scaleGeo(.75);$('farther').onclick=()=>scaleGeo(1/.75)
const net=$('network')
net.onwheel=e=>{e.preventDefault();scaleGeo(e.deltaY>0?1.17:1/1.17)}
net.onpointerdown=e=>{net.setPointerCapture(e.pointerId);grab=[e.clientX,e.clientY,mapX,mapY]}
net.onpointermove=e=>{if(grab){mapX=grab[2]+(grab[0]-e.clientX)*span/net.clientWidth;mapY=grab[3]+(grab[1]-e.clientY)*span/net.clientWidth;planGeo(false)}}
net.onpointerup=net.onpointercancel=()=>grab=null
$('loadArea').onclick=async()=>{
 const i=+$('area').value;if(!i||requestGeo)return
 const [w,s,e,n]=boundsGeo(i),controller=new AbortController()
 requestGeo=controller
 const timer=setTimeout(()=>controller.abort(),24000)
 $('area').disabled=$('diagram').disabled=$('street').disabled=$('loadArea').disabled=true
 $('geoMsg').textContent='Загрузка улиц…'
 try{
 const query='[out:json][timeout:18];way["highway"~"^(trunk|primary|secondary|tertiary|residential|living_street|unclassified|primary_link)$"]('+[s,w,n,e].join(',')+');out geom;'
 let raw;try{const res=await fetch('https://overpass-api.de/api/interpreter?data='+encodeURIComponent(query),{signal:controller.signal})
 if(!res.ok)throw Error()
 const data=await res.json(),elements=[]
 let id=0
 for(const way of data.elements){
 let nodes=[]
 function finish(){if(nodes.length>1)elements.push({type:'way',nodes,tags:{highway:way.tags.highway}});nodes=[]}
 for(const pt of way.geometry||[]){
 if(!pt||pt.lon<w||pt.lon>e||pt.lat<s||pt.lat>n){finish();continue}
 nodes.push(++id);elements.push({type:'node',id,lat:pt.lat,lon:pt.lon})
 }
 finish()
 }
 if(requestGeo!==controller)return
 raw=JSON.stringify({elements});readMap(raw)
 }catch(err){if(controller.signal.aborted)throw err;const alt=await fetch('https://api.openstreetmap.org/api/0.6/map.json?bbox='+[w,s,e,n].join(','),{signal:controller.signal});if(!alt.ok)throw Error();raw=await alt.text();readMap(raw)}
 try{localStorage.setItem('atlasVladimir1',raw)}catch{}
 previousPause=false;switchGeo(false)
 }catch{if(requestGeo===controller)$('geoMsg').textContent='Улицы не загружены. Прежняя поездка сохранена. Попробуйте позже или откройте файл OSM.'}
 finally{clearTimeout(timer);if(requestGeo===controller)requestGeo=null;$('area').disabled=$('diagram').disabled=$('street').disabled=false;$('loadArea').disabled=!+$('area').value}
}
addEventListener('message',e=>{if(e.source===parent&&e.data==='vladimir')showGeo()})

// Raster slippy map. Only visible tiles are requested, browser caching stays enabled.
let zoomCity=12,centerCity,panCity
const tileBox=$('osmView')
function mercator(lon,lat){
 const d=256*2**zoomCity
 return [(lon+180)*d/360,(1-Math.asinh(Math.tan(lat*PI/180))/PI)*d/2]
}
function tilesCity(){
 const w=tileBox.clientWidth,h=tileBox.clientHeight
 if(!w||!h)return
 let [x,y]=centerCity
 const left=x-w/2,top=y-h/2,keep=new Set()
 for(let i=Math.floor(left/256);i<(left+w)/256;i++)for(let j=Math.floor(top/256);j<(top+h)/256;j++){
 const id='tile-'+zoomCity+'-'+i+'-'+j
 let img=$(id)
 if(!img){
 img=document.createElement('img');img.id=id;img.draggable=false;img.alt=''
 img.src='https://tile.openstreetmap.org/'+zoomCity+'/'+i+'/'+j+'.png'
 img.onerror=()=>{if(img.isConnected&&online)$('geoMsg').textContent='Часть карты недоступна. Откройте схему поездки или карту отдельно.'}
 tileBox.append(img)
 }
 img.style.cssText='position:absolute;width:256px;height:256px;left:'+Math.round(i*256-left)+'px;top:'+Math.round(j*256-top)+'px'
 keep.add(id)
 }
 for(const img of [...tileBox.children])if(!keep.has(img.id))img.remove()
 const pin=$('pinCity')
 pin.hidden=!real
 if(real){const [px,py]=mercator(40.397652+p.x/62060,56.127111-p.y/111320);pin.style.left=(px-left)+'px';pin.style.top=(py-top)+'px'}
}
function cityScale(d){
 let z=clamp(zoomCity+d,10,18)
 centerCity=centerCity.map(a=>a*2**(z-zoomCity));zoomCity=z;tilesCity()
}
$('cityPlus').onclick=()=>cityScale(1);$('cityMinus').onclick=()=>cityScale(-1)
tileBox.onpointerdown=e=>{tileBox.setPointerCapture(e.pointerId);panCity=[e.clientX,e.clientY,...centerCity]}
tileBox.onpointermove=e=>{if(panCity){centerCity=[panCity[2]+panCity[0]-e.clientX,panCity[3]+panCity[1]-e.clientY];tilesCity()}}
tileBox.onpointerup=tileBox.onpointercancel=()=>panCity=null
let wheelTimer
tileBox.onwheel=e=>{e.preventDefault();clearTimeout(wheelTimer);wheelTimer=setTimeout(()=>cityScale(e.deltaY>0?-1:1),120)}
addEventListener('resize',()=>{if(geoOpen)online?tilesCity():planGeo()})
