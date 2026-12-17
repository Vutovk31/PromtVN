let terminal=null
function openTerminal(h){
 if(!by.has(h.id))return
 if(h.id!==node)jump(h.id)
 if(!terminal)terminal={origin:mode,walk,view}
 terminal.kind=h.display
 setView('map')
 document.body.dataset.terminal='on'
 fillScreen({id:node,display:h.display})
 $('displayClose').textContent='Вернуться в кабинет'
}
function leaveTerminal(){
 let old=terminal;terminal=null;document.body.dataset.terminal='off'
 $('displayClose').textContent='Закрыть'
 if(old){setView(old.origin==='clock'?'clock':'room');if(old.walk)setWalk(true);canvas.focus()}
}
for(let k of ['rule','source','links'])$('term-'+k).onclick=()=>{terminal.kind=k;fillScreen({id:node,display:k})}
window.addEventListener('message',e=>{if(terminal&&e.source===$('map').contentWindow&&e.data==='close-atlas-monitor')leaveTerminal()})
$('mapBtn').onclick=()=>{terminal=null;document.body.dataset.terminal='off';$('displayClose').textContent='Закрыть';setView('map')}
