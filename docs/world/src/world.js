let draft={schema:'atlas.route.1',nodes:['S0','S1','S2'].map((id,i)=>({id,x:44+235*i,y:110})),edges:[['S0','S1'],['S1','S2']]},linkFrom=null
function validRoute(d){
 if(d?.schema!=='atlas.route.1'||!Array.isArray(d.nodes)||!Array.isArray(d.edges)||d.nodes.length>695||d.edges.length>4096)return false
 let ids=new Set()
 for(let n of d.nodes){
 if(!n||!by.has(n.id)||ids.has(n.id)||![n.x,n.y].every(Number.isFinite)||n.x<10||n.x>4410||n.y<10||n.y>2290)return false
 ids.add(n.id)}
 return d.edges.every(e=>Array.isArray(e)&&e.length===2&&e[0]!==e[1]&&e.every(a=>ids.has(a)))&&new Set(d.edges.map(e=>JSON.stringify(e))).size===d.edges.length
}
try{let saved=JSON.parse(localStorage.getItem('atlas.route.1'));if(validRoute(saved))draft=saved}catch{}
function persist(){
 try{localStorage.setItem('atlas.route.1',JSON.stringify(draft));$('notice').textContent='Черновик сохранён локально'}
 catch{$('notice').textContent='Для сохранения используйте экспорт'}
}
function connectRoute(a,b){
 if(a===b||draft.edges.some(e=>e[0]===a&&e[1]===b)||draft.edges.length>=4096||![a,b].every(id=>draft.nodes.some(n=>n.id===id)))return false
 draft.edges.push([a,b]);return true
}
function graphSelect(id,locate=true){
 if(!by.has(id))return
 let n=draft.nodes.find(k=>k.id===id),plane=$('plane')
 if(!n){
 let i=draft.nodes.length
 const slot=i=>({x:42+i%18*240,y:90+Math.floor(i/18)*150})
 let pt=slot(i)
 for(let j=0;j<270&&(pt.y>2290||draft.nodes.some(k=>Math.abs(k.x-pt.x)<182&&Math.abs(k.y-pt.y)<105));j++)pt=slot(j)
 if(pt.y>2290)pt={x:55,y:55}
 n={id,...pt};draft.nodes.push(n);persist()
 }
 if(linkFrom){const ok=connectRoute(linkFrom,id);linkFrom=null;if(ok)persist();else $('notice').textContent='Связь не добавлена'}
 jump(id);drawDraft()
 if(locate){plane.scrollLeft=Math.max(0,n.x-plane.clientWidth/2+85);plane.scrollTop=Math.max(0,n.y-plane.clientHeight/2+48)}
}
function wires(){
 let n=new Map(draft.nodes.map(a=>[a.id,a]))
 $('wires').innerHTML=draft.edges.map(([a,b])=>{
 let p=n.get(a),q=n.get(b),x=p.x+172,y=p.y+47,u=q.x,v=q.y+47
 let path=u>=x?'M'+x+' '+y+' C'+(x+54)+' '+y+' '+(u-54)+' '+v+' '+u+' '+v:
 'M'+x+' '+y+' h22 V'+(Math.max(y,v)+72)+' H'+(u-22)+' V'+v+' H'+u
 return '<path stroke="#799df7" stroke-width="2.5" fill="none" d="'+path+'"/><path fill="#799df7" d="M'+(u-5)+' '+v+' l-10 -6 v12 Z"/>'
 }).join('')
}
function drawDraft(){
 wires()
 $('cards').replaceChildren(...draft.nodes.map(n=>{
 let b=btn(n.id+'\n'+by.get(n.id).name.slice(0,29),()=>{},node===n.id?'active':'')
 function pos(){b.style.left=n.x+'px';b.style.top=n.y+'px'}
 pos();let drag
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,n.x,n.y,false]}
 b.onpointermove=e=>{if(!drag)return
 let dx=e.clientX-drag[0],dy=e.clientY-drag[1]
 if(!drag[4]&&Math.hypot(dx,dy)<5)return
 drag[4]=true;n.x=Math.max(10,Math.min(4410,drag[2]+dx));n.y=Math.max(10,Math.min(2290,drag[3]+dy));pos();wires()}
 b.onpointerup=()=>{if(drag?.[4])persist();else graphSelect(n.id,false);drag=null}
 b.onpointercancel=()=>{drag=null;persist()}
 b.onclick=e=>{if(e.detail===0)graphSelect(n.id,false)}
 return b}))
 let m=by.get(node)
 $('selectedHeading').textContent=node+' · '+m.name
 $('explain').textContent=(m.rule||'Правило не восстановлено.')+'\n'+(m.source||'')
 const present=draft.nodes.some(n=>n.id===node)
 $('removeHere').disabled=$('linkMode').disabled=!present
 $('linkMode').textContent=linkFrom?'Отмена · '+linkFrom:'Соединить с…'
 $('linkMode').classList.toggle('active',!!linkFrom)
 $('targets').replaceChildren(...draft.edges.filter(e=>e[0]===node).flatMap(e=>[btn('→ '+e[1],()=>graphSelect(e[1])),btn('× Убрать связь',()=>{draft.edges=draft.edges.filter(x=>x!==e);persist();drawDraft()})]))
 $('canonLinks').replaceChildren(...G.edges.filter(e=>e.from===node||e.to===node).map(e=>{let id=e.from===node?e.to:e.from;return btn((e.from===node?'→ ':'← ')+id,()=>graphSelect(id))}))
}
$('lookup').oninput=()=>{let q=$('lookup').value.toLowerCase().trim()
 $('found').replaceChildren(...G.nodes.filter(n=>(n.id+' '+n.name).toLowerCase().includes(q)).slice(0,45).map(n=>btn('+ '+n.id+' · '+n.name,()=>graphSelect(n.id))))}
$('linkMode').onclick=()=>{linkFrom=linkFrom?null:node;drawDraft();$('notice').textContent=linkFrom?'Выберите следующий узел':''}
$('removeHere').onclick=()=>{draft.nodes=draft.nodes.filter(n=>n.id!==node);draft.edges=draft.edges.filter(e=>!e.includes(node));linkFrom=null;persist();drawDraft()}
$('addHere').onclick=()=>graphSelect(node)
$('follow').onclick=()=>{setView('room');setWalk(true)}
$('baseMap').onclick=()=>setView('map')
$('saveRoute').onclick=()=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(draft,null,2)],{type:'application/json'}));a.download='Atlas_Route.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)}
$('loadRoute').onclick=()=>$('routeFile').click()
$('routeFile').onchange=async e=>{try{
 const file=e.target.files[0];if(!file||file.size>2000000)throw Error()
 const d=JSON.parse(await file.text());if(!validRoute(d))throw Error()
 if(!confirm('Заменить текущий черновик загруженной схемой?'))return
 draft=d;linkFrom=null;persist();drawDraft()
 }catch{$('notice').textContent='Файл отклонён'}finally{e.target.value=''}}
let roadLoaded=false
function worldSwitch(){
 const r=$('road'),drive=mode==='drive',flow=mode==='flow'
 r.hidden=!drive;$('studioFlow').hidden=!flow
 if(roadLoaded)r.contentWindow?.postMessage(drive?'return':'leave','*')
 if(drive){
 if(!roadLoaded){roadLoaded=true;r.onload=()=>{if(mode==='drive')r.focus();else r.contentWindow.postMessage('leave','*')};r.srcdoc=JSON.parse($('driveSrc').textContent)}
 else r.focus()
 }
 if(flow){linkFrom=null;$('lookup').value='';$('lookup').oninput();drawDraft()}
}
$('flowBtn').onclick=$('startFlow').onclick=()=>setView('flow')
$('toDrive').onclick=()=>setView('drive')
window.addEventListener('message',e=>{
 if(roadLoaded&&mode==='drive'&&e.source===$('road').contentWindow&&e.data==='atlas-arrive'){
 setView('floor');setWalk(true);canvas.focus()
 }
})
function routeChoices(){
 const next=draft.edges.filter(e=>e[0]===node)
 $('goNext').replaceChildren(...next.map(([,id])=>btn('→ '+id+' · '+by.get(id).name.slice(0,30),()=>{
 jump(id);setView('room');setWalk(true);showDisplay({id,display:'rule'})
 })))
 $('goNext').hidden=!next.length
}

// Shareable entry points, resolved only after Atlas initialization.
function launchScene(){
 const dest={vladimir:'drive',drive:'drive',tower:'building',office:'room',floor:'floor',map:'map',flow:'flow',time:'clock'}[location.hash.slice(1)]
 if(typeof dest==='string')setView(dest)
 if(location.hash==='#vladimir'){const frame=$("road"),openGeo=()=>frame.contentWindow.postMessage('vladimir','*');frame.addEventListener?.('load',openGeo,{once:true});openGeo()}
}
window.addEventListener('hashchange',launchScene)
