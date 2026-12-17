(()=>{
const root=document.documentElement,style=document.createElement('style'),tip=document.createElement('aside')
style.textContent=`
html[data-far] #nodes .node>*{visibility:hidden!important}
html[data-far] #nodes .node:after{content:attr(data-id);position:absolute;inset:0;display:grid;place-content:center;font:700 var(--far-size)/1 system-ui;color:var(--fg,#fff);white-space:nowrap;overflow:hidden;pointer-events:none}
html[data-far] #nodes .node{opacity:1!important;outline:var(--far-line) solid #899ad3;background:var(--far-fill)!important}
html[data-far] #nodes .node:is(:hover,.selected){outline:calc(2 * var(--far-line)) solid #ffb671!important}
html[data-far] #edgeLayer path[data-from]{vector-effect:non-scaling-stroke;stroke-width:1.5px!important;opacity:.85!important;stroke-opacity:1!important}
html[data-far] #edgeLayer path[data-from]:not(.live-traversed){stroke:#869cdb!important}
html[data-far] #edgeLayer path[data-from].nearby{stroke:#ffb671!important;stroke-width:2.7px!important}
html[data-far] #nodes .node[data-long]:after{font-size:calc(var(--far-size)*.67)}
#farTip{position:fixed;pointer-events:none;z-index:99999;width:min(340px,85vw);padding:12px 16px;background:#10192b;color:#fff;border:1px solid #91acff;border-radius:10px;box-shadow:0 6px 22px #0006;font:600 16px/1.4 system-ui;overflow-wrap:anywhere}
`
tip.id='farTip';tip.hidden=true;document.head.append(style);document.body.append(tip)
let last
function reset(){tip.hidden=true;last=null;document.querySelectorAll('#edgeLayer .nearby').forEach(p=>p.classList.remove('nearby'))}
const old=updateCam
updateCam=function(...args){let r=old(...args);reset();root.toggleAttribute('data-far',cam.z<.68);root.style.setProperty('--far-size',Math.min(54,15/cam.z)+'px');root.style.setProperty('--far-line',1/cam.z+'px');root.style.setProperty('--far-fill',parseInt(getComputedStyle(root).getPropertyValue('--fg').trim().slice(1,3),16)<128?'#eef2ff':'#253351');return r}
document.querySelectorAll("#nodes .node[data-id]").forEach(n=>n.toggleAttribute("data-long",n.dataset.id.length>5))
new MutationObserver(()=>document.querySelectorAll('#nodes .node[data-id]').forEach(n=>n.toggleAttribute('data-long',n.dataset.id.length>5))).observe(document.getElementById('nodes'),{childList:true})
document.addEventListener('pointermove',e=>{
 const n=e.target.closest('#nodes .node[data-id]')
 if(!n||cam.z>=.68||e.buttons){if(last)reset();return}
 if(last!==n){reset();last=n;const id=n.dataset.id;tip.textContent=id+'  ·  '+(n.querySelector('.name')?.textContent||all.get(id)?.name||'')+'  —  двойной щелчок для приближения';tip.hidden=false;document.querySelectorAll('#edgeLayer path[data-from]').forEach(p=>{if([p.dataset.from,p.dataset.to].includes(id))p.classList.add('nearby')})}
 tip.style.left=Math.max(4,Math.min(innerWidth-tip.offsetWidth-6,e.clientX+18))+'px';tip.style.top=(e.clientY+tip.offsetHeight+25>innerHeight?Math.max(0,e.clientY-tip.offsetHeight-12):e.clientY+18)+'px'
},true)
document.addEventListener('dblclick',e=>{let n=e.target.closest('#nodes .node[data-id]');if(n&&cam.z<.68){e.stopImmediatePropagation();cam.z=1;focusNode(n.dataset.id);updateCam()}},true)
document.addEventListener('pointerleave',reset);updateCam()
})()
