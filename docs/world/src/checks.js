const data=JSON.parse(fs.readFileSync('data.json')),log=[]
function ck(name,actual,expected){log.push({name,actual,expected,time:new Date().toISOString()});assert.deepStrictEqual(actual,expected,name)}
ck('canonical graph + mapping',JSON.stringify([G,F])===JSON.stringify([data.graph,data.floors]),true)
ck('counts',[G.nodes.length,G.edges.length,G.sources.length,F.length],[695,417,30,66])
ck('embedded WG02',JSON.parse(html.split('id="wg02" type="application/json">')[1].split('</script>')[0])===fs.readFileSync('WG02_PREVIEW.html','utf8'),true)
ck('start',node,'S0')
quiet=false
function shot(name){
 let start=performance.now();paint()
 let ids=boxes.map(b=>b.hit)
 if(gpu){
 fs.writeFileSync(name+'.bin',Buffer.from(global.vertices.buffer))
 fs.writeFileSync(name+'.json',JSON.stringify({room:view==='room',eye:eyeWorld,matrix:Array.from(lastVP),ids}))
 }else{
 fs.writeFileSync(name+'.rgba',softImage.data)
 let seen=new Set(softIds);ck(name+' depth IDs',seen.size>1,true)
 console.log(name,boxes.length,'first paint + dump ms',performance.now()-start)
 }
}
function clickId(k,t){
 if(gpu)return
 let i=softIds.findIndex(n=>{let h=boxes[n-1]?.hit;return h?.kind===k&&(h.display||h.id||h.floor)===t})
 ck('visible '+t,i>=0,true);pick(i%1200+.5,Math.floor(i/1200)+.5)
}
shot('Tower');clickId('floor',1);$('cut').onclick();shot('Section')
setView('floor');shot('S0');clickId('room','S0');if(gpu)jump('S0')
ck('selected',node,'S0')
setWalk(true);shot('Corridor');premiumMove(2.35,0);ck('door',walkPos[2]<-2,true)
premiumMove(0,6);ck('wall',Math.abs(walkPos[0]+8.4)<2.7,true)
setView('room');shot('Studio')
if(!gpu)for(let k of ['rule','source','links']){
 clickId('display',k);ck(k,$('displayTitle').textContent.endsWith(node),true)
 if(k==='rule')ck('graph rule',$('displayBody').textContent,by.get(node).rule)
 ck('map '+k,mode,'map');closeDisplay();quiet=false;paint()
}
setWalk(true);shot('Desk')
setWalk(false);light=true;sceneDirty=true;shot('Light')
if(!gpu){
for(let f of F){select(f.number);setView('floor');rebuild();ck('rooms '+floor,[...new Set(boxes.filter(b=>b.hit?.kind==='room').map(b=>b.hit.id))].sort(),[...f.ids].sort())}
for(let k of ['demo','live','evolution','replay']){changeTime(k);ck(k,timeMode,k)}
ck('city projection',[D.cityProjects[0].nodes.length,D.cityProjects[0].edges.length],[7,8])
ck('claim label',$('event').textContent.includes('NOT_VERIFIED'),true)
setStep(0,true);ck('replay',node,trace.steps[0].nodeId)
changeTime('demo');setStep(1);ck('simulation node',node,'S1')
jump('S0.3');$('read-rule').onclick();ck('missing rule',$('displayBody').textContent,'Правило не восстановлено.')
jump('S0');setView('room');setWalk(true);paint()
for(let j=0;j<15;j++)move(.5,0)
ck('chair collision',walkPos[2]>.8&&!walkCollision(walkPos),true)
ck('unique room IDs',new Set(F.flatMap(f=>f.ids)).size,695)
ck('source integrity',require('crypto').createHash('sha256').update(fs.readFileSync('data.json')).digest('hex'),'bf668c4cfd1b62f3147838cb174582d0ec1787d5b21ab5495ff16afa91007706')
fs.writeFileSync('assertions.json',JSON.stringify(log,null,2));console.log(log.length)
}
if(!gpu){
const report=[]
$('wg02').textContent=html.split('id="wg02" type="application/json">')[1].split('</script>')[0]
jump('S0.3');cut=explode=linksOn=false
for(const [key,title] of Object.entries({building:'Atlas Tower',floor:'Atlas Floor',room:'Atlas Office',city:'Atlas City',map:'Atlas 2D',space:'Atlas 3D',clock:'Atlas 4D'})){
 const id=pages[key][0]
 $(id).onclick()
 assert.equal(document.body.dataset.mode,key)
 assert.equal($('brand').textContent,title)
 assert.equal(node,'S0.3')
 assert.equal(Object.values(pages).filter(([b])=>$(b).attrs['aria-current']==='page').length,1)
 assert.equal($(id).attrs['aria-current'],'page')
 assert.equal($('map').style.display,key==='map'?'block':'none')
 if(key==='space')assert(cut&&explode&&linksOn)
 if(key==='clock')assert(!cut&&!explode&&!linksOn)
 if(key!=='map')paint()
 report.push({mode,title,node,view})
}
$('clockScene').value='room';$('clockScene').onchange();assert.equal(view,'room');assert.equal(mode,'clock')
$('leftToggle').onclick();assert.equal(drawer,'left');$('floor').onclick();assert.equal(drawer,'')
$('rightToggle').onclick();assert.equal(drawer,'right');$('read-rule').onclick();assert.equal(drawer,'');assert.equal(mode,'map');closeDisplay();assert.equal(mode,'room')
fs.writeFileSync('navigation.json',JSON.stringify(report,null,2));console.log('7 transitions OK')
}
if(!gpu){
 $('driveSrc').textContent=html.split('id="driveSrc">')[1].split('</script>')[0]
 $('road').contentWindow={postMessage:noop}
 const snapshot=JSON.stringify(G)
 jump('S0.3');$('toDrive').onclick();assert.equal(mode,'drive')
 els.onmessage({source:{},data:'atlas-arrive'});assert.equal(mode,'drive')
 els.onmessage({source:$('road').contentWindow,data:'atlas-arrive'})
 assert.equal(mode,'floor');assert.equal(node,'S0.3');assert(walk)
 $('room').onclick();$('read-rule').onclick();$('startFlow').onclick()
 assert.equal(mode,'flow');assert(validRoute(draft));$('addHere').onclick()
 assert(draft.nodes.some(n=>n.id==='S0.3'))
 $('linkMode').onclick();graphSelect('S2')
 assert(draft.edges.some(e=>e.join(' ')==='S0.3 S2'))
 assert(!connectRoute('S0.3','S2'))
 assert(!connectRoute('S2','S2'))
 assert(!validRoute({...draft,edges:[['S2','made-up']]}))
 assert(!validRoute({...draft,nodes:[...draft.nodes,draft.nodes[0]]}))
 assert(validRoute(JSON.parse(JSON.stringify(draft))))
 $('follow').onclick();assert.equal(mode,'room');assert(walk);assert.equal(node,'S2')
 assert.equal(JSON.stringify(G),snapshot)
 console.log('Drive arrival, selection, editor, branches, import validation, cabin and graph OK')
}
if(!gpu){
 jump('S0.3');$('read-rule').onclick();$('goNext').kids[0].onclick()
 assert.equal(node,'S2');assert.equal($('displayBody').textContent,by.get('S2').rule)
 console.log('terminal route navigation OK')
}
if(!gpu){
 closeDisplay();setView('room');setView('clock');setWalk(true)
 const keep=[node,step,timeMode]
 $('read-source').onclick()
 assert.equal(mode,'map');assert.equal(terminal.kind,'source')
 assert($('map').srcdoc.includes('atlasTowerBridge'))
 $('term-links').onclick();assert.equal(terminal.kind,'links')
 closeDisplay();assert.equal(mode,'clock');assert.equal(view,'room');assert(walk)
 assert.deepStrictEqual([node,step,timeMode],keep)
 console.log('4D → source → links → 4D state OK')
}
