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
 $('osmView').src='https://www.openstreetmap.org/export/embed.html?bbox='+box.join('%2C')+'&layer=mapnik'+(mark?'&marker='+b+'%2C'+a:'')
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
 for(let id of ['area','loadArea','osmView','externalMap'])$(id).hidden=!city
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
 const res=await fetch('https://overpass-api.de/api/interpreter?data='+encodeURIComponent(query),{signal:controller.signal})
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
 const raw=JSON.stringify({elements});readMap(raw)
 try{localStorage.setItem('atlasVladimir1',raw)}catch{}
 previousPause=false;switchGeo(false)
 }catch{if(requestGeo===controller)$('geoMsg').textContent='Улицы не загружены. Прежняя поездка сохранена. Попробуйте позже или откройте файл OSM.'}
 finally{clearTimeout(timer);if(requestGeo===controller)requestGeo=null;$('area').disabled=$('diagram').disabled=$('street').disabled=false;$('loadArea').disabled=!+$('area').value}
}
addEventListener('message',e=>{if(e.source===parent&&e.data==='vladimir')showGeo()})
