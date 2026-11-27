// Zero-dependency Chromium browser smoke test for the actual Studio HTML.
// Uses Chrome DevTools Protocol; no external package, server or paid service.
import {createServer} from 'node:http';
import {readFileSync, mkdtempSync, existsSync, readFileSync as read, rmSync, mkdirSync, readdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, resolve, extname} from 'node:path';
import {spawn,execFileSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {buildStandalone,OUTPUT_NAME} from './build-aci-standalone.mjs';
import {setTimeout as delay} from 'node:timers/promises';
import assert from 'node:assert/strict';
const root=resolve('STUDIO'), profile=mkdtempSync(join(tmpdir(),'promptvn-browser-'));
const types={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8'};
// Controlled test-only gate reproduces slow module loading without timing guesses.
let graphModuleGate=null;
const server=createServer(async (req,res)=>{
 const url=new URL(req.url,'http://localhost');
 const file=resolve(root,'.'+decodeURIComponent(url.pathname));
 if(!file.startsWith(root+'/')){res.writeHead(403).end();return}
 if(graphModuleGate && url.pathname==='/graph-editor.mjs') await graphModuleGate.promise;
 try{res.setHeader('Content-Type',types[extname(file)]||'text/plain');res.end(readFileSync(file))}
 catch{res.writeHead(404).end()}
});
let browser,ws;const pending=new Map();let sequence=0;
const close=async()=>{
 try{ws?.close()}catch{}
 // Chrome may still be writing its profile after SIGKILL. Wait for process exit
 // before deleting the directory; Node retries transient ENOTEMPTY races.
 if(browser && browser.exitCode===null && browser.signalCode===null){
  const exited=new Promise(resolve=>browser.once('exit',resolve));
  try{browser.kill('SIGKILL')}catch{}
  await Promise.race([exited,delay(5000)]);
 }
 await new Promise(resolve=>server.close(resolve));
 rmSync(profile,{recursive:true,force:true,maxRetries:10,retryDelay:100});
};
try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const executable=process.env.CHROME_BIN||'/usr/bin/google-chrome';
 let chromeDiagnostics='';
 browser=spawn(executable,['--headless=new','--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:['ignore','ignore','pipe'],env:{...process.env,DBUS_SESSION_BUS_ADDRESS:''}});
 browser.stderr.on('data',chunk=>{chromeDiagnostics=(chromeDiagnostics+chunk.toString()).slice(-3000)});
 browser.on('error',error=>{chromeDiagnostics=(chromeDiagnostics+' '+error.message).slice(-3000)});
 let port;
 for(let i=0;i<300;i++){if(browser.exitCode!==null)throw Error('Chrome exited');const file=join(profile,'DevToolsActivePort');if(existsSync(file)){port=Number(read(file,'utf8').split('\n')[0]);break}await delay(100)}
 if(!port)throw Error('Chrome DevTools port unavailable: '+executable+' exit='+browser.exitCode+' stderr='+chromeDiagnostics);
 const pages=await (await fetch('http://127.0.0.1:'+port+'/json')).json();
 ws=new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl);
 await new Promise((r,j)=>{ws.addEventListener('open',r,{once:true});ws.addEventListener('error',j,{once:true})});
 ws.addEventListener('message',e=>{const data=JSON.parse(e.data);if(!data.id)return;const p=pending.get(data.id);if(!p)return;pending.delete(data.id);data.error?p.reject(Error(data.error.message)):p.resolve(data.result)});
 const call=(method,params={})=>new Promise((resolve,reject)=>{const id=++sequence;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}))});
 const evaluate=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};
 await call('Page.enable');await call('Runtime.enable');
 const url='http://127.0.0.1:'+server.address().port+'/PromptVN_Workflow_Studio_v05.html';
 await call('Page.navigate',{url});
 for(let i=0;i<60;i++){if(await evaluate("document.readyState==='complete' && document.getElementById('graph-status')?.textContent.includes('Локальный')"))break;await delay(100)}
 assert.ok(await evaluate("document.getElementById('graph-status')?.textContent.includes('Локальный')"),'Studio module did not initialize');
 const betaDisclosure=await evaluate("(()=>{const e=document.getElementById('beta-disclosure');return {text:e?.textContent?.trim(),visible:!!e && !!e.getClientRects().length,role:e?.getAttribute('role')}})()");
 assert.deepEqual(betaDisclosure,{text:'LOCAL BETA / SIMULATION_ONLY',visible:true,role:'status'},'Local beta simulation limitation must be visible to users');
 // Generate actual CLI output from a synthetic intent; browser only displays untrusted report.
 let actualACIReport;
 const aciRoot=mkdtempSync(join(tmpdir(),'promptvn-aci-ui-'));
 try{
  const text='Create local card', sha=createHash('sha256').update(text).digest('hex');
  const baseline={schema:'promptvn.aci.intent.v1',project_id:'EXAMPLE',original_prompt:{text,sha256:sha},goal:'Local card',
   requirements:[{id:'REQ-001',text:'Card',source:'owner fixture',mandatory:true,acceptance:'Reopen card'}],
   autonomy:{level:'A1',approved:false,prohibited:['change_goal','increase_budget','weaken_security','irreversible_action']}};
  const candidate={...baseline,task:{id:'TASK-001',requirement_ids:['REQ-001'],status:'NOT_RUN'},evidence:[],
   method_context:{route_level:'SHORT',risk_level:'LOW',gate_status:'PASS',signals:['PROMPT_PROBLEM'],external_method_ids:[]}};
  writeFileSync(join(aciRoot,'base.json'),JSON.stringify(baseline));
  writeFileSync(join(aciRoot,'candidate.json'),JSON.stringify(candidate));
  const raw=execFileSync('python3',['SKILLS/prompt-vn-engineer/scripts/aci_alignment.py',join(aciRoot,'base.json'),
   join(aciRoot,'candidate.json'),'--evidence-root',aciRoot,'--source-revision','a'.repeat(40)],{encoding:'utf8'});
  actualACIReport=raw;
  const importACI=async raw=>evaluate(`(async()=>{
   const input=document.getElementById('aci-report-import'),transfer=new DataTransfer();
   transfer.items.add(new File([${JSON.stringify(raw)}],'aci.json',{type:'application/json'}));
   input.files=transfer.files;input.dispatchEvent(new Event('change',{bubbles:true}));
   for(let i=0;i<80;i++){
    const status=document.getElementById('aci-report-status').textContent;
    if(status.includes('IMPORTED_UNVERIFIED')||status.includes('Отклонено'))return {status,
      methods:[...document.querySelectorAll('#aci-methods>div')].map(x=>x.textContent),
      requirements:document.getElementById('aci-requirements').textContent};
    await new Promise(r=>setTimeout(r,50));
   }throw Error('ACI import did not settle');
  })()`);
  const storageBefore=await evaluate("JSON.stringify({...localStorage})");
  assert.equal(await evaluate("document.querySelectorAll('#aci-architecture button[data-aci-method]').length"),11);
  assert.equal(await evaluate("document.querySelectorAll('#aci-prompt-stages>span').length"),6);
  const actual=await importACI(raw);
  assert.match(actual.status,/IMPORTED_UNVERIFIED/);
  assert.equal(actual.methods.length,11);
  assert.ok(actual.methods.includes('IMR · REPORTED_PROJECTION'));
  assert.match(actual.requirements,/REQ-001.*NOT_RUN/);
  const detail=await evaluate(`(()=>{const b=document.querySelector('#aci-architecture button[data-aci-method="IMR"]');b.click();const d=document.getElementById('aci-node-detail');return {pressed:b.getAttribute('aria-pressed'),text:d.textContent,href:d.querySelector('a').href,count:document.querySelectorAll('#canvas .node[data-id]').length}})()`);
  assert.equal(detail.pressed,'true');assert.match(detail.text,/IMR.*111–120.*REPORTED_PROJECTION.*NOT_GRANTED/s);
  assert.match(detail.href,/blob\/[a-f0-9]{40}\/SKILLS\/prompt-vn-engineer\/references\/aci\.md$/);
  assert.equal(detail.count,30);
  const invalid=await importACI(JSON.stringify({...JSON.parse(raw),authority:'GRANTED'}));
  assert.match(invalid.status,/Отклонено/);assert.equal(invalid.methods.length,0);
  await importACI(raw);
  await evaluate("document.getElementById('aci-report-clear').click()");
  assert.equal(await evaluate("document.querySelectorAll('#aci-methods>div').length"),0);
  assert.equal(await evaluate("document.querySelectorAll('#aci-architecture button[data-aci-method]').length"),11);
  assert.match(await evaluate("document.getElementById('aci-node-detail').textContent"),/NOT_SUBMITTED/);
  assert.equal(await evaluate("JSON.stringify({...localStorage})"),storageBefore);
  console.log('PASS ACI Studio browser: actual Python CLI output, untrusted projection, invalid authority rejection and no storage mutation');
 }finally{rmSync(aciRoot,{recursive:true,force:true})}
 const snapshot=()=>evaluate("JSON.parse(localStorage.getItem('promptvn.graph-draft.v1')||'null')");
 // Actual UI ordering: move the last node up, then Undo/Redo and restore.
 const beforeOrder=await evaluate("Array.from(document.querySelectorAll('#graph-order-node option')).map(x=>x.value)");
 assert.ok(beforeOrder.length>=2,'graph ordering controls must be populated');
 await evaluate("document.getElementById('graph-order-node').value=Array.from(document.querySelectorAll('#graph-order-node option')).at(-1).value;document.getElementById('graph-order-up').click()");
 const movedOrder=await evaluate("Array.from(document.querySelectorAll('#graph-order-node option')).map(x=>x.value)");
 assert.equal(movedOrder.at(-2),beforeOrder.at(-1),'move up must reorder actual draft');
 await evaluate("document.getElementById('graph-undo').click()");
 assert.deepEqual(await evaluate("Array.from(document.querySelectorAll('#graph-order-node option')).map(x=>x.value)"),beforeOrder,'Undo restores original order');
 await evaluate("document.getElementById('graph-redo').click()");
 assert.deepEqual(await evaluate("Array.from(document.querySelectorAll('#graph-order-node option')).map(x=>x.value)"),movedOrder,'Redo restores changed order');
 await evaluate("document.getElementById('graph-undo').click()");

 // End-to-end task -> tri-state scope -> deterministic route -> editable DAG -> undo/redo -> persisted reload.
  const draftPaths=()=>evaluate("document.querySelectorAll('#canvas svg[aria-label=\\'Связи локального черновика\\'] path').length");
 assert.equal(await evaluate("document.querySelectorAll('#task-scope select[data-scope]').length"),10,'ten explicit scope controls');
 await evaluate("document.getElementById('taskContext').value='Build a synthetic local project plan';document.querySelector('#task-domains input[data-domain=engineering]').checked=true;document.getElementById('explainContext').click()");
 assert.match(await evaluate("document.getElementById('contextExplanation').textContent"),/UNKNOWN_SCOPE|Не определены/,'unknown scope must block planning');
 assert.equal(await draftPaths(),0,'unknown scope must not mutate graph');
 await evaluate("document.querySelectorAll('#task-scope select[data-scope]').forEach(s=>s.value='no');document.querySelector('#task-scope select[data-scope=newProduct]').value='yes';document.getElementById('explainContext').click()");
 assert.match(await evaluate("document.getElementById('contextExplanation').textContent"),/Маршрут: DEEP/,'new product must select DEEP');
 assert.match(await evaluate("document.getElementById('contextExplanation').textContent"),/SIMULATION_ONLY/,'route must not imply execution');
 const planEdges=await draftPaths();
 assert.ok(planEdges>0,'generated plan must draw SVG edges');
 await evaluate("document.getElementById('graph-undo').click()");
 assert.equal(await draftPaths(),0,'undo plan must restore empty graph');
 await evaluate("document.getElementById('graph-redo').click()");
 assert.equal(await draftPaths(),planEdges,'redo must restore plan');
 await evaluate("document.getElementById('graph-save').click()");
 await call('Page.reload',{ignoreCache:true});
 for(let i=0;i<60;i++){if((await evaluate("document.getElementById('graph-status')?.textContent||''")).includes('восстановлен'))break;await delay(100)}
 assert.equal(await draftPaths(),planEdges,'generated plan must survive reload');
 assert.equal(await evaluate("document.getElementById('beta-disclosure')?.textContent?.trim()"),'LOCAL BETA / SIMULATION_ONLY','simulation disclosure must remain visible after restoring a user plan');
 await evaluate("localStorage.removeItem('promptvn.graph-draft.v1')");
 await call('Page.reload',{ignoreCache:true});
 for(let i=0;i<60;i++){if((await evaluate("document.getElementById('graph-status')?.textContent||''")).includes('Локальный'))break;await delay(100)}
 // User-facing node-pick acceptance: two canvas nodes select endpoints, Connect draws an SVG edge.

 assert.equal(await draftPaths(),0,'draft overlay starts empty');
 await evaluate("document.getElementById('graph-pick-nodes').click();document.querySelector('#canvas .node[data-id=\\'S0\\']').click();document.querySelector('#canvas .node[data-id=\\'G1\\']').click()");
 assert.equal(await evaluate("document.getElementById('graph-from').value+'>'+document.getElementById('graph-to').value"),'S0>G1','canvas picks must select endpoints');
 assert.equal(await evaluate("document.getElementById('graph-pick-nodes').getAttribute('aria-pressed')"),'false','pick mode must reset');
 await evaluate("document.getElementById('graph-connect').click()");
 assert.equal(await draftPaths(),1,'connected edge must render as SVG path');
 await evaluate("document.getElementById('graph-undo').click()");
 assert.equal(await draftPaths(),0,'undo must remove rendered edge');
 await evaluate("document.getElementById('graph-redo').click()");
 assert.equal(await draftPaths(),1,'redo must restore rendered edge');
 await evaluate("document.getElementById('graph-undo').click()");
 assert.equal(await draftPaths(),0,'reset before synthetic route acceptance');
 await evaluate("document.getElementById('graph-example-route').click()");
 await evaluate("document.getElementById('graph-save').click()");
 let saved=await snapshot();assert.equal(saved.edges.length,6,'example must have six gate edges');
 // PV-04-007: clearing only in-memory edges must be undoable and leave saved graph untouched.
 await evaluate("document.getElementById('graph-clear-current').click()");
 assert.equal(await draftPaths(),0,'clear current removes rendered edges');
 assert.equal((await snapshot()).edges.length,6,'clear current must not delete saved graph');
 await evaluate("document.getElementById('graph-undo').click()");
 assert.equal(await draftPaths(),6,'undo restores cleared edges');
 await evaluate("document.getElementById('graph-redo').click()");
 assert.equal(await draftPaths(),0,'redo clears edges again');
 await evaluate("document.getElementById('graph-reload').click()");
 assert.equal(await draftPaths(),6,'reload restores saved graph after in-memory clear');
 assert.deepEqual((await snapshot()).edges,saved.edges,'in-memory clear must not mutate persisted graph');
 // PV-04-006: deleting the saved graph must preserve the current editor, then reload empty.
 const liveBeforeClear=await draftPaths();
 await evaluate("document.getElementById('graph-clear-saved').click()");
 assert.equal(await snapshot(),null,'clear saved graph must remove only the graph draft storage key');
 assert.equal(await draftPaths(),liveBeforeClear,'clear saved graph must preserve current rendered SVG edges');
 assert.match(await evaluate("document.getElementById('graph-status').textContent"),/удалён/,'clear action must report the outcome');
 await call('Page.reload',{ignoreCache:true});
 for(let i=0;i<60;i++){if((await evaluate("document.getElementById('graph-status')?.textContent||''")).includes('Локальный'))break;await delay(100)}
 assert.equal(await draftPaths(),0,'cleared saved graph must not return after reload');
 assert.equal(await snapshot(),null,'reload after deletion must not recreate persisted graph');
 await evaluate("document.getElementById('graph-example-route').click()");
 assert.equal(await draftPaths(),liveBeforeClear,'user can rebuild the same graph after deleting saved copy');
 await evaluate("document.getElementById('graph-save').click()");
 saved=await snapshot();assert.equal(saved.edges.length,6,'re-saved example must restore gate graph fixture');
 // User-facing evidence workflow: empty G1-G5 template is explicitly unapproved and cannot authorize a route.
 const savedBeforeTemplate=await snapshot();
 await evaluate("document.getElementById('graph-evidence-template').click()");
 const template=await evaluate("JSON.parse(document.getElementById('graph-evidence').value)");
 assert.deepEqual(Object.keys(template),['G1','G2','G3','G4','G5'],'template lists all mandatory gates');
 for(const gate of Object.values(template))assert.deepEqual(gate,{approved:false,authority:'',evidence_url:''},'template must never preapprove gates');
 await evaluate("document.getElementById('graph-preflight').click()");
 assert.match(await evaluate("document.getElementById('graph-status').textContent"),/MISSING_APPROVAL_EVIDENCE/,'blank evidence template must fail closed');
 assert.deepEqual(await snapshot(),savedBeforeTemplate,'template and preflight must not mutate saved graph');
 // Real browser security negative: a shortcut S0 -> S11 must fail the mandatory-gate preflight.
 await evaluate("document.getElementById('graph-from').value='S0';document.getElementById('graph-to').value='S11';document.getElementById('graph-connect').click()");
 assert.equal(await draftPaths(),7,'shortcut should be visible in local draft, never silently executed');
 await evaluate("document.getElementById('graph-preflight').click()");
 assert.match(await evaluate("document.getElementById('graph-status').textContent"),/GATE_BYPASS/,'preflight must reject shortcut bypassing G1–G5');
 await evaluate("document.getElementById('graph-undo').click()");
 assert.equal(await draftPaths(),6,'undo must remove the bypass edge');
 assert.deepEqual((await snapshot()).edges,saved.edges,'failed preflight must not alter the persisted safe route');

 // Real UI negative path: attempt to move a gate ahead of its immediate predecessor.
 // The graph editor must reject ORDER_CONFLICT without altering the draft or undo history.
 const routeOrder=await evaluate("Array.from(document.querySelectorAll('#graph-order-node option')).map(x=>x.value)");
 const g1Index=routeOrder.indexOf('G2'),s0Index=routeOrder.indexOf('G1');
 assert.equal(g1Index,s0Index+1,'synthetic example must have adjacent G1 -> G2 to exercise a one-click conflict');
 await evaluate("document.getElementById('graph-order-node').value='G2';document.getElementById('graph-order-up').click()");
 assert.match(await evaluate("document.getElementById('graph-status').textContent"),/ORDER_CONFLICT/,'UI must explain rejected gate reorder');
 assert.deepEqual(await evaluate("Array.from(document.querySelectorAll('#graph-order-node option')).map(x=>x.value)"),routeOrder,'rejected reorder must preserve graph order');
 assert.equal(await draftPaths(),6,'rejected reorder must preserve rendered SVG edges');
 assert.deepEqual((await snapshot()).edges,saved.edges,'rejected reorder must not overwrite persisted draft');
 await evaluate("document.getElementById('graph-undo').click()");
 assert.match(await evaluate("document.getElementById('graph-status').textContent"),/Выполнено/);
 await evaluate("document.getElementById('graph-redo').click()");
 await evaluate("document.getElementById('graph-save').click()");
 await call('Page.reload',{ignoreCache:true});
 for(let i=0;i<60;i++){if((await evaluate("document.getElementById('graph-status')?.textContent||''")).includes('восстановлен'))break;await delay(100)}
 assert.match(await evaluate("document.getElementById('graph-status').textContent"),/восстановлен/);
 assert.equal((await snapshot()).edges.length,6);
 // Corrupt local persistence must fail closed and preserve the live graph.
 const goodDraft=JSON.stringify(await snapshot());
 await evaluate("localStorage.setItem('promptvn.graph-draft.v1','{invalid-json');document.getElementById('graph-reload').click()");
 assert.match(await evaluate("document.getElementById('graph-status').textContent"),/недоступна|отклонён|ошибк/i,'malformed JSON must be rejected');
 assert.equal(await draftPaths(),6,'failed import must preserve rendered edges');
 await evaluate("localStorage.setItem('promptvn.graph-draft.v1',"+JSON.stringify(goodDraft)+")");
 await evaluate("document.getElementById('graph-reload').click()");
 assert.match(await evaluate("document.getElementById('graph-status').textContent"),/восстановлен/);
 // Invalid back-edge must fail closed, preserving graph and saved draft.
 await evaluate("document.getElementById('graph-from').value='S11';document.getElementById('graph-to').value='S0';document.getElementById('graph-connect').click()");
 assert.match(await evaluate("document.getElementById('graph-status').textContent"),/Отклонено/);
 assert.equal((await snapshot()).edges.length,6);
 // CB-P0.2 addendum. Compare the rendered, actual browser nodes with the checked-in manifest.
 const expectedManifest=JSON.parse(readFileSync(join(root,'canonical-bindings.v0.1.json'),'utf8'));
 const candidateSource=readFileSync(join(root,'PromptVN_Workflow_Studio_v05.html'),'utf8');
 const prefix='const lookupCanonicalBinding=makeBindingLookup(';
 const literal=candidateSource.split('\n').find(line=>line.startsWith(prefix));
 assert.ok(literal?.endsWith(');'),'Embedded canonical snapshot must be present');
 const actualManifest=JSON.parse(literal.slice(prefix.length,-2));
 assert.deepEqual(actualManifest,{schema:expectedManifest.schema,nodes:expectedManifest.nodes});
 const rendered=await evaluate(`(()=>Array.from(document.querySelectorAll('#canvas .node[data-id]'),node=>{
  node.click();
  const canonical=document.querySelector('#detail .canonical-view');
  const link=canonical.querySelector('a');
  const personal=document.querySelector('#personalPanel .canonical-view');
  return {id:node.dataset.id,header:canonical.querySelector('strong')?.textContent??null,
   status:canonical.querySelector('p')?.textContent??canonical.textContent,
   rule:canonical.querySelectorAll('p')[1]?.textContent??null,
   href:link?.href??null,target:link?.target??null,rel:link?.rel??null,
   editors:canonical.querySelectorAll('input,textarea,select,[contenteditable],button,form').length,
   sameAsPersonal:canonical.textContent===personal.textContent};
 }))()`);
 assert.equal(rendered.length,30);
 assert.equal(new Set(rendered.map(node=>node.id)).size,30);
 const sourceById=new Map(expectedManifest.nodes.map(node=>[node.nodeId,node]));
 for(const view of rendered){
  const item=sourceById.get(view.id);
  assert.ok(item,view.id);
  assert.equal(view.sameAsPersonal,true,view.id);
  assert.equal(view.editors,0,view.id+' canonical panel must be read-only');
  if(item.authorityType==='UNKNOWN'){
    assert.equal(view.status,'UNKNOWN · UNKNOWN · EXECUTION NOT_VERIFIED',view.id);
    assert.equal(view.href,null,view.id);
    assert.equal(view.rule,null,view.id);
    continue;
  }
  assert.match(view.header,/только чтение/,view.id);
  assert.equal(view.status,item.authorityType+' · '+item.sourceStatus+' · EXECUTION '+item.executionStatus,view.id);
  assert.equal(view.rule,item.ruleText,view.id);
  assert.equal(view.href,'https://github.com/'+item.canonicalRepo+'/blob/'+item.revision+'/'+item.path,view.id);
  assert.equal(view.target,'_blank',view.id);
  assert.match(view.rel,/noopener/,view.id);
  const sourceBlob=execFileSync('git',['rev-parse',item.revision+':'+item.path],{encoding:'utf8'}).trim();
  assert.equal(sourceBlob,item.sourceBlobSha,view.id);
  const rawSource=execFileSync('git',['show',item.revision+':'+item.path],{encoding:'utf8'});
  assert.equal(rawSource.split('\n')[item.anchorLine-1],item.ruleText,view.id);
 }
 console.log('PASS CB-P0.2 rendered canonical panel: all 30 IDs, 25 exact immutable texts/links, 12 guidance, 13 proposed crosswalk and 5 UNKNOWN without links');
 // PV-02-007: personal notes must remain separate from immutable canonical source.
 const canonicalBefore=await evaluate("(()=>{document.querySelector('#canvas .node[data-id=S0]').click();return document.querySelector('#personalPanel .canonical-view')?.textContent||''})()");
 assert.ok(canonicalBefore.includes('INTAKE'),'S0 canonical rule must be displayed');
 const notePayload='PERSONAL_DRAFT_ONLY_<img src=x onerror=alert(1)>';
 await evaluate("(()=>{const a=document.getElementById('personalNote');a.value="+JSON.stringify("PERSONAL_DRAFT_ONLY_<img src=x onerror=alert(1)>")+";a.dispatchEvent(new Event('input',{bubbles:true}));})()");
 const isolation=await evaluate("(()=>({canonical:document.querySelector('#personalPanel .canonical-view')?.textContent||'',saved:JSON.parse(localStorage.getItem('promptvn.personal-canvas.v1')||'{}').notes?.S0,preview:document.querySelector('#canvas .node[data-id=S0] .personal-preview')?.textContent,unsafe:document.querySelector('#canvas .node[data-id=S0] .personal-preview img')!==null}))()");
 assert.equal(isolation.canonical,canonicalBefore,'Editing personal note must not mutate canonical text');
 assert.equal(isolation.saved,notePayload,'Personal note must persist under local-only key');
 assert.equal(isolation.preview,notePayload,'Personal preview must render text only');
 assert.equal(isolation.unsafe,false,'Personal note must not be interpreted as HTML');
 await call('Page.reload',{ignoreCache:true});
  // Reload is asynchronous: wait for Studio module and personal-note input before reading.
  let personalReady=false;
  for(let i=0;i<60;i++){
    personalReady=await evaluate("(()=>{const node=document.querySelector('#canvas .node[data-id=S0]');if(!node)return false;node.click();return !!document.getElementById('personalNote') && !!document.querySelector('#personalPanel .canonical-view')})()");
    if(personalReady)break;
    await delay(100);
  }
  assert.ok(personalReady,'Personal note panel must initialize after reload');
 const restored=await evaluate("(()=>{document.querySelector('#canvas .node[data-id=S0]').click();return {canonical:document.querySelector('#personalPanel .canonical-view')?.textContent||'',note:document.getElementById('personalNote').value}})()");
 assert.equal(restored.canonical,canonicalBefore,'Reload must not change canonical source');
 assert.equal(restored.note,notePayload,'Reload must restore personal note separately');
 // PV-02-010: hostile JSON import and note must render as inert text, with canonical source untouched.
 const xss=await evaluate(`(async()=>{const payload='<img src=x onerror="window.__pvXss=1">';const before=document.querySelector('#personalPanel .canonical-view').textContent;const originalConfirm=window.confirm;window.confirm=()=>true;try{const data={schema:'promptvn.workflow.demo.v1',mode:'SIMULATION_ONLY',personal_overlay:{authority:'LOCAL_DRAFT_NOT_CANON',positions:{},colors:{},notes:{S0:payload}}};const input=document.querySelector('input[type=file][accept=".json,application/json"]');const dt=new DataTransfer();dt.items.add(new File([JSON.stringify(data)],'hostile.json',{type:'application/json'}));input.files=dt.files;input.dispatchEvent(new Event('change',{bubbles:true}));await new Promise(resolve=>setTimeout(resolve,150));document.querySelector('#canvas .node[data-id=S0]').click();const preview=document.querySelector('#canvas .node[data-id=S0] .personal-preview');const result={status:document.getElementById('importStatus').textContent,preview:preview?.textContent,htmlNodes:preview?.querySelectorAll('img,svg,script').length,executed:window.__pvXss===1,canonical:document.querySelector('#personalPanel .canonical-view').textContent,before};delete window.__pvXss;return result}finally{window.confirm=originalConfirm}})()`);
 assert.match(xss.status,/импортированы/i,'Valid hostile-text overlay should import as data');
 assert.equal(xss.preview,'<img src=x onerror="window.__pvXss=1">','Imported note must remain literal text');
 assert.equal(xss.htmlNodes,0,'Imported note must not create executable HTML');
 assert.equal(xss.executed,false,'Imported note must not execute event handlers');
 assert.equal(xss.canonical,xss.before,'Imported note must not mutate canonical text');
 // PV-02-008: a loaded Studio must retain source provenance when disconnected.
 await call('Network.enable');
 await call('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
 try{
  const offlineSource=await evaluate("(()=>{document.querySelector('#canvas .node[data-id=S0]').click();const box=document.querySelector('#personalPanel .canonical-view');const link=box.querySelector('a');return {text:box.textContent,href:link?.href,rule:box.textContent.includes('INTAKE'),status:document.getElementById('beta-disclosure')?.textContent}})()");
  assert.equal(offlineSource.rule,true,'Already loaded canonical rule must remain readable offline');
  assert.ok(offlineSource.href.startsWith('https://github.com/Vutovk31/PromtVN/blob/'),'Offline source must retain immutable repository reference');
  assert.match(offlineSource.status,/SIMULATION_ONLY/,'Offline UI must not imply remote execution');
  const remoteAttempt=await evaluate("fetch('https://github.com/Vutovk31/PromtVN/blob/63f79978c0423d5af10b49e99a20a5360294d0e3/CORE/MASTER_PROTOCOL.md',{mode:'no-cors'}).then(()=> 'CONNECTED',()=> 'OFFLINE')");
  assert.equal(remoteAttempt,'OFFLINE','Offline network emulation must actually block external source fetch');
  const unknownOffline=await evaluate("(()=>{document.querySelector('#canvas .node[data-id=G2]').click();return document.querySelector('#personalPanel .canonical-view').textContent})()");
  assert.match(unknownOffline,/UNKNOWN/,'Unverified source must remain UNKNOWN offline');
 }finally{await call('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:0,uploadThroughput:0})}
 // PV-06-004: real Chromium UI preview must share First Win's fail-closed contract.
 const previewReady=await evaluate("(()=>{const s=document.getElementById('operation-preview-select');return !!s && s.options.length>=6})()");
 assert.equal(previewReady,true,'Preview capability selector must initialize in Chromium');
 const previewLocal=await evaluate("(()=>{const s=document.getElementById('operation-preview-select');s.value='local.plan.simulate';document.getElementById('operation-preview-run').click();return JSON.parse(document.getElementById('operation-preview-result').textContent)})()");
 assert.equal(previewLocal.schema,'promptvn.execution-preview.v1');
 assert.equal(previewLocal.status,'PREVIEW_ONLY');
 assert.equal(previewLocal.executed,false);
 assert.equal(previewLocal.realExecutionAttempted,false);
 assert.equal(previewLocal.receipt,'NONE');
 const previewExternal=await evaluate("(()=>{const s=document.getElementById('operation-preview-select');s.value='github.branch.write';document.getElementById('operation-preview-run').click();return JSON.parse(document.getElementById('operation-preview-result').textContent)})()");
 assert.equal(previewExternal.status,'BLOCKED');
 assert.equal(previewExternal.blocker,'OWNER_APPROVAL_REQUIRED');
 assert.equal(previewExternal.executed,false);
 assert.equal(previewExternal.receipt,'NONE');
 assert.equal(await evaluate("document.getElementById('beta-disclosure').textContent.trim()"),'LOCAL BETA / SIMULATION_ONLY');
 // P0 task context: a local draft survives reload, stays isolated from canonical rules, and can be cleared.
 const draftSaved=await evaluate("(()=>{const task=document.getElementById('taskContext');task.value='Synthetic private project goal';const scope=document.querySelector('#task-scope select[data-scope=newProduct]');scope.value='yes';document.querySelector('#task-domains input[data-domain=engineering]').checked=true;document.getElementById('saveTaskDraft').click();return document.getElementById('taskDraftStatus').textContent})()");
 assert.match(draftSaved,/Сохранено/,'Local task draft must save explicitly');
 await call('Page.reload',{ignoreCache:true});await new Promise(resolve=>setTimeout(resolve,800));
 const draftRestored=await evaluate("(()=>({description:document.getElementById('taskContext').value,scope:document.querySelector('#task-scope select[data-scope=newProduct]').value,domain:document.querySelector('#task-domains input[data-domain=engineering]').checked,status:document.getElementById('taskDraftStatus').textContent}))()");
 assert.equal(draftRestored.description,'Synthetic private project goal');
 assert.equal(draftRestored.scope,'yes');assert.equal(draftRestored.domain,true);
 assert.match(draftRestored.status,/восстановлен/);
 const draftCleared=await evaluate("(()=>{document.getElementById('clearTaskDraft').click();return {text:document.getElementById('taskContext').value,stored:localStorage.getItem('promptvn.studio.task-context.v1'),scope:document.querySelector('#task-scope select[data-scope=newProduct]').value}})()");
 assert.deepEqual(draftCleared,{text:'',stored:null,scope:'unknown'},'Clearing draft must remove private context');

 // Capture the real browser download, not merely the button status.
 const downloadDir=join(profile,'downloads');mkdirSync(downloadDir);
 await call('Page.setDownloadBehavior',{behavior:'allow',downloadPath:downloadDir});
 // Export is a local JSON download and must not mutate the stored draft or canonical authority.
 const exportResult=await evaluate("(()=>{const before=localStorage.getItem('promptvn.studio.task-context.v1');document.getElementById('taskContext').value='Synthetic export only';document.getElementById('exportTaskDraft').click();return {status:document.getElementById('taskDraftStatus').textContent,after:localStorage.getItem('promptvn.studio.task-context.v1'),before,simulation:document.body.textContent.includes('SIMULATION_ONLY')}})()");
 assert.match(exportResult.status,/экспортирован локально/,'Export button must be wired in real Chromium');
 assert.equal(exportResult.after,exportResult.before,'Export must not persist or modify draft');
 assert.equal(exportResult.simulation,true,'Export must not remove simulation disclosure');
 let downloaded=null;
 for(let i=0;i<50;i++){
  const names=readdirSync(downloadDir).filter(name=>name.endsWith('.json'));
  if(names.length){downloaded=join(downloadDir,names[0]);break}
  await delay(100);
 }
 assert.ok(downloaded,'Browser must produce a downloaded JSON file');
 const exported=JSON.parse(read(downloaded,'utf8'));
 assert.equal(exported.schema,'promptvn.task-context.v1','Downloaded JSON must use the portable task context schema');
 assert.equal(exported.description,'Synthetic export only','Downloaded bytes must contain current unsaved task context');
 assert.ok(exported.scope && typeof exported.scope==='object','Downloaded JSON must include scope');
 assert.ok(Array.isArray(exported.domains),'Downloaded JSON must include domains');

 // Import round-trip from actual downloaded JSON: current form changes, saved draft does not.
 const importResult=await evaluate(`(async()=>{const input=document.getElementById('importTaskDraftFile');const exported=${JSON.stringify(exported)};document.getElementById('taskContext').value='Changed after export';const dt=new DataTransfer();dt.items.add(new File([JSON.stringify(exported)],'downloaded-context.json',{type:'application/json'}));input.files=dt.files;input.dispatchEvent(new Event('change',{bubbles:true}));await new Promise(r=>setTimeout(r,120));return {value:document.getElementById('taskContext').value,status:document.getElementById('taskDraftStatus').textContent,stored:localStorage.getItem('promptvn.studio.task-context.v1'),scope:Object.fromEntries([...document.querySelectorAll('#task-scope select[data-scope]')].map(el=>[el.dataset.scope,el.value])),domains:[...document.querySelectorAll('#task-domains input[data-domain]:checked')].map(el=>el.dataset.domain)}})()`);
 assert.equal(importResult.value,exported.description,'Import must restore the actual downloaded task context');
 assert.deepEqual(importResult.scope,exported.scope,'Import must restore downloaded scope values');
 assert.deepEqual(importResult.domains.sort(),[...exported.domains].sort(),'Import must restore downloaded domains');
 assert.match(importResult.status,/импортирован/,'Import must report local-only status');
 assert.equal(importResult.stored,null,'Import must not silently persist task context');
 const invalidImport=await evaluate(`(async()=>{const input=document.getElementById('importTaskDraftFile');const dt=new DataTransfer();dt.items.add(new File(['{broken'],'bad.json',{type:'application/json'}));input.files=dt.files;input.dispatchEvent(new Event('change',{bubbles:true}));await new Promise(r=>setTimeout(r,80));return {value:document.getElementById('taskContext').value,status:document.getElementById('taskDraftStatus').textContent}})()`);
 assert.equal(invalidImport.value,exported.description,'Invalid import must preserve existing form');
 assert.match(invalidImport.status,/отклонён/,'Invalid import must fail closed');

 // Import security regression: valid schema with untrusted domain, invalid scope, and oversized payload.
 // Every rejection must preserve the complete form, not merely its description.
 const importRejectCases=[
  {name:'unknown-domain',payload:{schema:'promptvn.task-context.v1',description:'poison',scope:null,domains:['untrusted']}},
  {name:'invalid-scope',payload:{schema:'promptvn.task-context.v1',description:'poison',scope:null,domains:[]}},
  {name:'oversized',payload:null}
 ];
 for(const testCase of importRejectCases){
  const result=await evaluate(`(async()=>{const test=${JSON.stringify(testCase)};const input=document.getElementById('importTaskDraftFile');const scopeEls=[...document.querySelectorAll('#task-scope select[data-scope]')];const scope=Object.fromEntries(scopeEls.map(el=>[el.dataset.scope,'unknown']));if(test.name==='invalid-scope')scope[scopeEls[0].dataset.scope]='owner-approved';const data=test.payload?{...test.payload,scope}:null;const contents=test.name==='oversized'?'x'.repeat(17000):JSON.stringify(data);const before={text:document.getElementById('taskContext').value,scope:scopeEls.map(el=>el.value),domains:[...document.querySelectorAll('#task-domains input[data-domain]')].map(el=>el.checked),stored:localStorage.getItem('promptvn.studio.task-context.v1')};const dt=new DataTransfer();dt.items.add(new File([contents],test.name+'.json',{type:'application/json'}));input.files=dt.files;input.dispatchEvent(new Event('change',{bubbles:true}));await new Promise(resolve=>setTimeout(resolve,100));const after={text:document.getElementById('taskContext').value,scope:scopeEls.map(el=>el.value),domains:[...document.querySelectorAll('#task-domains input[data-domain]')].map(el=>el.checked),stored:localStorage.getItem('promptvn.studio.task-context.v1')};return {before,after,status:document.getElementById('taskDraftStatus').textContent}})()`);
  assert.deepEqual(result.after,result.before,testCase.name+' rejected import must preserve complete form and storage');
  assert.match(result.status,/отклонён/,testCase.name+' must show rejection');
 }


 // Negative browser acceptance: malformed JSON and a structurally invalid draft must fail closed.
 for(const badDraft of ['{invalid-json',JSON.stringify({schema:'promptvn.task-context.v1',description:'untrusted',scope:{},domains:['unknown-domain']})]){
  await evaluate("localStorage.setItem('promptvn.studio.task-context.v1',"+JSON.stringify(badDraft)+")");
  const oldOrigin=await evaluate('performance.timeOrigin');
  let release;
  graphModuleGate={promise:new Promise(resolve=>{release=resolve})};
  try{
   await call('Page.reload',{ignoreCache:true});
   let invalidReady=false;
   for(let i=0;i<100;i++){
    invalidReady=await evaluate("(()=>{const s=document.getElementById('taskDraftStatus');return performance.timeOrigin!=="+oldOrigin+" && !!s && /повреждён|недоступен/.test(s.textContent)})()");
    if(invalidReady)break;
    await delay(100);
   }
   assert.ok(invalidReady,'New document must reject malformed draft while graph module is held');
   const loading=await evaluate("(()=>({disabled:document.getElementById('route-assess').disabled,flags:document.querySelectorAll('#route-flags select').length,output:document.getElementById('route-assessment').textContent}))()");
   assert.deepEqual(loading,{disabled:true,flags:0,output:''},'Route assessment must remain unavailable before module initialization');
   await evaluate("document.getElementById('route-assess').click()");
   assert.equal(await evaluate("document.getElementById('route-assessment').textContent"),'','Disabled route control cannot assess prematurely');
  }finally{graphModuleGate=null;release()}
  let routeReady=false;
  for(let i=0;i<100;i++){
   routeReady=await evaluate("performance.timeOrigin!=="+oldOrigin+" && document.readyState==='complete' && document.getElementById('route-assess')?.disabled===false && document.querySelectorAll('#route-flags select[data-route-flag]').length===10");
   if(routeReady)break;
   await delay(100);
  }
  assert.ok(routeReady,'Route module must finish initialization in the new document before assessment');
  const safe=await evaluate("(()=>({text:document.getElementById('taskContext').value,scope:document.querySelector('#task-scope select[data-scope=newProduct]').value,domain:document.querySelector('#task-domains input[data-domain=engineering]').checked,disclosure:document.getElementById('beta-disclosure').textContent.trim()}))()");
  assert.equal(safe.text,'','Invalid draft must not populate task description');
  assert.equal(safe.scope,'unknown','Invalid draft must not grant scope');
  assert.equal(safe.domain,false,'Invalid draft must not select domains');
  assert.equal(safe.disclosure,'LOCAL BETA / SIMULATION_ONLY','Invalid draft must not imply execution');
 }
 console.log('PASS PV-04-009 browser: route stays disabled during controlled delayed module load and becomes ready after reload');
 await evaluate("localStorage.removeItem('promptvn.studio.task-context.v1')");


 // PV-04-009: browser-level route → G1–G5 decision must fail closed, with no execution.
 const routeCases=[
  {name:'unknown',flags:{},level:null,code:'UNKNOWN_SCOPE'},
  {name:'short',flags:Object.fromEntries(['newProduct','architectureChange','dataChange','securityImpact','costRisk','multiAgent','feature','multiFile','integration','irreversible'].map(k=>[k,'false'])),level:'SHORT'},
  {name:'standard',flags:{feature:'true'},level:'STANDARD'},
  {name:'deep',flags:{securityImpact:'true'},level:'DEEP'}
 ];
 for(const scenario of routeCases){
  const result=await evaluate(`(()=>{const test=${JSON.stringify(scenario)};for(const el of document.querySelectorAll('#route-flags select[data-route-flag]'))el.value=test.flags[el.dataset.routeFlag]??(test.name==='unknown'?'':'false');document.getElementById('graph-evidence').value='';document.getElementById('route-assess').click();return JSON.parse(document.getElementById('route-assessment').textContent)})()`);
  assert.equal(result.route.level??null,scenario.level,scenario.name+' route level');
  if(scenario.code)assert.equal(result.route.code,scenario.code);
  assert.equal(result.execution,'NOT_EXECUTED',scenario.name+' never executes');
  assert.equal(result.evidenceVerified,false,scenario.name+' cannot verify user claims');
  assert.equal(result.decision,'BLOCKED',scenario.name+' cannot bypass missing G1–G5');
  assert.equal(result.gate.ready,false,scenario.name+' gate must fail closed');
 }
 const malformedRoute=await evaluate("(()=>{document.getElementById('graph-evidence').value='{bad';document.getElementById('route-assess').click();return document.getElementById('route-assessment').textContent})()");
 assert.match(malformedRoute,/BLOCKED: INVALID_EVIDENCE_JSON/,'Malformed evidence blocks route decision');
 const forgedApproval=await evaluate("(()=>{const approved=Object.fromEntries(['G1','G2','G3','G4','G5'].map(id=>[id,{approved:true,authority:'self',evidence_url:'https://example.org/unverified'}]));document.getElementById('graph-evidence').value=JSON.stringify(approved);document.getElementById('route-assess').click();return JSON.parse(document.getElementById('route-assessment').textContent)})()");
 assert.equal(forgedApproval.execution,'NOT_EXECUTED','Client supplied approval never triggers execution');
 assert.equal(forgedApproval.evidenceVerified,false,'Client supplied URLs are not independently verified');
 assert.notEqual(forgedApproval.decision,'EXECUTED','No client evidence can claim actual execution');
 // ALBR timeline: local imported evidence, never execution authority or storage mutation.
 const albr=await evaluate(`(async()=>{
  const id=x=>document.getElementById(x);
  const storage=()=>JSON.stringify(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)]));
  const before=storage(),input=id('timeline-import'),status=id('timeline-status'),list=id('timeline-items');
  const recovery={blocker_id:'B1',severity:'P0',category:'ACCESS',status:'WAITING_USER',recovery_attempts:0,resume_condition:'Confirm access',owner_action:'<img src=x onerror=alert(1)>',next_independent_task:'Local QA'};
  const slot={id:'H1',planned_at:'2026-11-26T12:00:00Z',specialty:'QA',objective:'Review blocker',state:'BLOCKED',tests:'NOT_RUN',evidence:[],recovery};
  const payload={schema:'promptvn.progress.v0.1',observed_at:'2026-11-26T12:00:00Z',source:{checkpoint:'STUDIO/ENGINEERING_CHECKPOINT_01.md',revision:'UNKNOWN'},slots:[slot]};
  const load=async data=>{
   const transfer=new DataTransfer();transfer.items.add(new File([JSON.stringify(data)],'timeline.json',{type:'application/json'}));input.files=transfer.files;
   status.textContent='PENDING_TEST';input.dispatchEvent(new Event('change',{bubbles:true}));
   for(let i=0;i<60&&status.textContent==='PENDING_TEST';i++)await new Promise(r=>setTimeout(r,20));
  };
  await load(payload);const good={text:list.textContent,status:status.textContent,images:list.querySelectorAll('img').length};
  await load({...payload,slots:[{...slot,state:'VERIFIED',tests:'PASS',evidence:['https://example.org/test']}]});
  const bad={text:list.textContent,status:status.textContent};
  id('timeline-clear').click();
  return {good,bad,unchanged:before===storage(),cleared:list.children.length};
 })()`);
 assert.match(albr.good.text,/ALBR · P0 \/ ACCESS \/ WAITING_USER/);
 assert.match(albr.good.text,/Confirm access/);
 assert.match(albr.good.text,/Local QA/);
 assert.match(albr.good.text,/<img src=x/);
 assert.equal(albr.good.images,0,'Recovery content must be text, not HTML');
 assert.match(albr.good.status,/НЕ ВЕРИФИЦИРОВАНЫ/);
 assert.match(albr.bad.status,/UNRESOLVED_RECOVERY_REQUIRES_BLOCKED/);
 assert.equal(albr.bad.text,'');
 assert.equal(albr.unchanged,true,'Timeline import must not mutate any storage');
 assert.equal(albr.cleared,0);
 console.log('PASS ALBR browser: read-only recovery import, literal text, conflicting state rejected');
 // GAP Register: single UI, persistent state, import and export must agree.
 const gap=await evaluate("(()=>{const id=x=>document.getElementById(x);const duplicates=[...document.querySelectorAll('#gap-export')].length;id('gap-summary').value='Test uncertainty';id('gap-owner').value='qa';id('gap-reason').value='test';id('gap-source').value='https://example.org/evidence';id('gap-add').click();const created=id('gap-items').textContent;const resolved=[...id('gap-items').querySelectorAll('button')].find(b=>b.textContent.includes('RESOLVED'));resolved.click();const denied=id('gap-status').textContent;const classified=[...id('gap-items').querySelectorAll('button')].find(b=>b.textContent.includes('GAP'));classified.click();id('gap-save').click();const saved=localStorage.getItem('promptvn.gap-register.v1');id('gap-load').click();return {duplicates,created,denied,saved,loaded:id('gap-items').textContent,status:id('gap-status').textContent}})()");
 assert.equal(gap.duplicates,1,'GAP export must have one unique DOM target');
 assert.match(gap.created,/UNKNOWN/,'new GAP entry must start UNKNOWN');
 assert.match(gap.denied,/UNKNOWN_CANNOT_AUTO_RESOLVE/,'UNKNOWN cannot directly resolve');
 assert.equal(JSON.parse(gap.saved).items[0].status,'GAP','saved register must retain explicit classification');
 assert.match(gap.loaded,/GAP/,'reload must restore the classified register');

 // PV-04-012: verify actual downloaded GAP JSON is the same classified, persisted register.
 const priorDownloads=new Set(readdirSync(downloadDir));
 await evaluate("document.getElementById('gap-export').click()");
 let gapDownload=null;
 for(let i=0;i<60;i++){
  const names=readdirSync(downloadDir).filter(name=>name.endsWith('.json')&&!priorDownloads.has(name));
  if(names.length){gapDownload=join(downloadDir,names[0]);break}
  await delay(100);
 }
 assert.ok(gapDownload,'GAP export must produce a real browser JSON download');
 const gapExport=JSON.parse(read(gapDownload,'utf8'));
 assert.deepEqual(gapExport,JSON.parse(gap.saved),'GAP download must match locally saved register, including transition history');
 assert.equal(gapExport.items[0].status,'GAP','Export must not reclassify GAP');
 assert.ok(gapExport.items[0].history.length>=2,'Export must preserve UNKNOWN and explicit classification history');
 // PV-04-013: imported what-if candidate must be compared without mutating the active draft.
 const whatIf=await evaluate(`(()=>{const get=id=>document.getElementById(id);get('graph-save').click();const before=localStorage.getItem('promptvn.graph-draft.v1');get('route-baseline').click();get('route-candidate-json').value=before;get('route-compare-candidate').click();const valid=get('route-result').textContent;get('route-candidate-json').value='{broken';get('route-compare-candidate').click();const invalid=get('route-result').textContent;return {before,after:localStorage.getItem('promptvn.graph-draft.v1'),valid,invalid,hasControl:!!get('route-compare-candidate')}})()`);
 assert.equal(whatIf.hasControl,true,'Route Diff candidate control must be integrated');
 assert.equal(whatIf.after,whatIf.before,'What-if comparison must not change saved graph');
 assert.match(whatIf.valid,/NOT_EXECUTED/,'Valid candidate must disclose no execution');
 assert.match(whatIf.invalid,/некорректен/,'Malformed candidate must fail closed');
 // PV-04-014: saved GAP state must automatically survive a real browser reload.
 await call('Page.reload',{ignoreCache:true});
 let gapRestored=null;
 for(let i=0;i<60;i++){
  gapRestored=await evaluate("(()=>{const el=document.getElementById('gap-status');return el&&/восстановлен|отклонён/.test(el.textContent)?{status:el.textContent,items:document.getElementById('gap-items').textContent}:null})()");
  if(gapRestored)break;
  await delay(100);
 }
 assert.ok(gapRestored,'GAP restoration must finish after actual browser reload');
 assert.match(gapRestored.status,/восстановлен/,'Valid saved GAP register must restore automatically');
 assert.match(gapRestored.items,/GAP/,'Reload must preserve explicit GAP classification');
 assert.match(gapRestored.items,/история: 2/,'Reload must preserve transition history');
 // PV-04-015: a new successful edit must persist without pressing Save.
 const autoSaved=await evaluate("(()=>{const id=x=>document.getElementById(x);id('gap-summary').value='Second autosaved uncertainty';id('gap-owner').value='qa';id('gap-reason').value='autosave regression';id('gap-source').value='https://example.org/second';id('gap-add').click();const saved=JSON.parse(localStorage.getItem('promptvn.gap-register.v1'));return {count:saved.items.length,second:saved.items.some(x=>x.summary==='Second autosaved uncertainty'&&x.status==='UNKNOWN')}})()");
 assert.equal(autoSaved.count,2,'Successful GAP create must autosave without manual Save');
 assert.equal(autoSaved.second,true,'Autosave must preserve UNKNOWN status');
 await call('Page.reload',{ignoreCache:true});
 let autoRestored=null;
 for(let i=0;i<60;i++){
  autoRestored=await evaluate("(()=>{const status=document.getElementById('gap-status');return status&&/восстановлен/.test(status.textContent)?document.getElementById('gap-items').textContent:null})()");
  if(autoRestored)break;
  await delay(100);
 }
 assert.match(autoRestored||'',/Second autosaved uncertainty/,'Autosaved GAP edit must survive real browser reload');
 // PV-04-017: importing a valid graph must persist across reload without a separate Save click.
 // The same file must remain selectable after import; malformed input must not overwrite storage.
 const graphImport=await evaluate(`(async()=>{
  const input=document.getElementById('graph-import');
  const saved=localStorage.getItem('promptvn.graph-draft.v1');
  const send=async text=>{
   const transfer=new DataTransfer();
   transfer.items.add(new File([text],'graph.json',{type:'application/json'}));
   input.files=transfer.files;
   input.dispatchEvent(new Event('change',{bubbles:true}));
   for(let i=0;i<30&&input.value;i++)await new Promise(r=>setTimeout(r,20));
   await new Promise(r=>setTimeout(r,100));
   return {status:document.getElementById('graph-status').textContent,storage:localStorage.getItem('promptvn.graph-draft.v1'),cleared:input.value===''};
  };
  const first=await send(saved);
  const second=await send(saved);
  const malformed=await send('{bad json');
  return {saved,first,second,malformed};
 })()`);
 assert.match(graphImport.first.status,/импортирован и сохранён/,'valid graph import must persist');
 assert.equal(graphImport.first.storage,graphImport.saved,'valid import must preserve canonical graph JSON');
 assert.equal(graphImport.first.cleared,true,'graph file input must reset');
 assert.match(graphImport.second.status,/импортирован и сохранён/,'same graph file must import again');
 assert.match(graphImport.malformed.status,/отклонён/,'malformed graph import must be rejected');
 assert.equal(graphImport.malformed.storage,graphImport.saved,'malformed graph must not replace persisted draft');
 await call('Page.reload',{ignoreCache:true});
 // Page.reload returns before the Studio module finishes initialization. Wait for
 // the actual restored UI state, not the transient "Модуль загружается…" placeholder.
 let importedAfterReload=null;
 for(let i=0;i<60;i++){
  importedAfterReload=await evaluate("(()=>({saved:localStorage.getItem('promptvn.graph-draft.v1'),status:document.getElementById('graph-status')?.textContent||''}))()");
  if(/восстановлен/.test(importedAfterReload.status))break;
  await delay(100);
 }
 assert.equal(importedAfterReload.saved,graphImport.saved,'imported graph must survive real reload');
 assert.match(importedAfterReload.status,/восстановлен/,'imported graph must restore after reload');
 console.log('PASS PV-04-017 browser: validated graph import persists, repeat import, malformed rejected, reload');
 // Mobile Chromium touch acceptance: emulate a narrow touch viewport, tap the actual canvas picker,
 // and ensure the control responds without changing the persisted graph.
 await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:3,mobile:true});
 await call('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
 const targetSizes=await evaluate("(()=>['graph-connect','graph-pick-nodes','graph-order-up','graph-order-down','graph-undo','graph-redo','graph-from','graph-to','graph-order-node'].map(id=>{const e=document.getElementById(id),r=e.getBoundingClientRect();return {id,height:r.height,width:r.width}}))()");
 for(const target of targetSizes){assert.ok(target.height>=44,`mobile touch target ${target.id} must be at least 44 CSS px high; got ${target.height}`);assert.ok(target.width>0,`mobile touch target ${target.id} must remain visible`)}
 const mobileBefore=await snapshot();
 const tap=await evaluate("(()=>{const e=document.getElementById('graph-pick-nodes');e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,visible:r.width>0&&r.height>0,pressed:e.getAttribute('aria-pressed')}})()");
 assert.equal(tap.visible,true,'mobile canvas picker must have a rendered touch target');
 await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:tap.x,y:tap.y}]});
 await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 assert.notEqual(await evaluate("document.getElementById('graph-pick-nodes').getAttribute('aria-pressed')"),tap.pressed,'mobile touch must toggle node picker');
 assert.deepEqual(await snapshot(),mobileBefore,'mobile touch mode must not mutate saved graph');
 // Mobile graph editing acceptance: use actual touch on Connect and verify undo/redo and durable save.
 // Start from a known local fixture without changing the normative graph or external state.
 await evaluate("document.getElementById('graph-pick-nodes').click();document.getElementById('graph-clear-current').click();document.getElementById('graph-from').value='S0';document.getElementById('graph-to').value='G1'");
 const mobileEdgesBefore=await draftPaths();
 const connectTouch=await evaluate("(()=>{const e=document.getElementById('graph-connect');e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()");
 assert.ok(connectTouch.x>=0&&connectTouch.x<390&&connectTouch.y>=0&&connectTouch.y<844,'mobile Connect must be reachable in viewport');
 await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[connectTouch]});
 await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 assert.equal(await draftPaths(),mobileEdgesBefore+1,'mobile touch Connect must render an SVG edge');
 await evaluate("document.getElementById('graph-undo').click()");
 assert.equal(await draftPaths(),mobileEdgesBefore,'mobile undo must remove edge');
 await evaluate("document.getElementById('graph-redo').click()");
 assert.equal(await draftPaths(),mobileEdgesBefore+1,'mobile redo must restore edge');
 await evaluate("document.getElementById('graph-save').click()");
 const mobileSaved=await snapshot();
 assert.equal(mobileSaved.edges.length,mobileEdgesBefore+1,'mobile edited edge must persist');
 await call('Page.reload',{ignoreCache:true});
 let mobileRestored=false;
 for(let i=0;i<60;i++){mobileRestored=await evaluate("document.getElementById('graph-status')?.textContent.includes('восстановлен')");if(mobileRestored)break;await delay(100)}
 assert.ok(mobileRestored,'mobile edited graph must restore after reload');
 assert.equal(await draftPaths(),mobileEdgesBefore+1,'mobile saved SVG edge must render after reload');
 assert.deepEqual(await snapshot(),mobileSaved,'mobile reload must preserve exact saved graph');
 console.log('PASS PV-04-019 mobile: CDP touch Connect -> SVG -> undo/redo -> save -> reload');
 // PV-04-020 negative acceptance: simulate an external tab replacing the stored draft
 // while this Studio instance still holds its original baseline. This tests the
 // real UI guards, but does not claim simultaneous two-tab atomicity.
 const staleGuard=await evaluate(`(async()=>{
  const key='promptvn.graph-draft.v1',id=x=>document.getElementById(x);
  const original=localStorage.getItem(key);
  const remote=JSON.stringify({...JSON.parse(original),externalTabMarker:'remote-update'});
  localStorage.setItem(key,remote);
  id('graph-save').click();
  const save={status:id('graph-status').textContent,stored:localStorage.getItem(key)};
  id('graph-clear-saved').click();
  const removal={status:id('graph-status').textContent,stored:localStorage.getItem(key)};
  const transfer=new DataTransfer();
  transfer.items.add(new File([original],'stale-graph.json',{type:'application/json'}));
  const input=id('graph-import');input.files=transfer.files;
  input.dispatchEvent(new Event('change',{bubbles:true}));
  for(let i=0;i<40&&input.value;i++)await new Promise(r=>setTimeout(r,20));
  await new Promise(r=>setTimeout(r,100));
  const imported={status:id('graph-status').textContent,stored:localStorage.getItem(key)};
  id('graph-reload').click();
  const refreshed={status:id('graph-status').textContent,stored:localStorage.getItem(key)};
  id('graph-save').click();
  const afterRefresh={status:id('graph-status').textContent,stored:localStorage.getItem(key)};
  return {remote,save,removal,imported,refreshed,afterRefresh};
 })()`);
 for(const kind of ['save','removal','imported']){
  assert.match(staleGuard[kind].status,/КОНФЛИКТ/,`stale ${kind} must show conflict`);
  assert.equal(staleGuard[kind].stored,staleGuard.remote,`stale ${kind} must not overwrite external version`);
 }
 assert.match(staleGuard.refreshed.status,/восстановлен/,'reload must adopt latest external draft');
 assert.match(staleGuard.afterRefresh.status,/Сохранено/,'save after refresh must succeed');
 console.log('PASS PV-04-020 browser: external-write stale save/delete/import rejected; reload resolves conflict');

 // PV-04-020: two actual same-origin tabs, sharing the browser profile.
 const target=await call('Target.createTarget',{url});
 const attached=await call('Target.attachToTarget',{targetId:target.targetId,flatten:true});
 const secondCall=(method,params={})=>new Promise((resolve,reject)=>{
  const id=++sequence;pending.set(id,{resolve,reject});
  ws.send(JSON.stringify({id,method,params,sessionId:attached.sessionId}));
 });
 const secondEval=async expression=>{
  const r=await secondCall('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
  if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));
  return r.result.value;
 };
 try{
  let ready=false;
  for(let i=0;i<100;i++){ready=await secondEval("document.getElementById('graph-status')?.textContent.includes('восстановлен')");if(ready)break;await delay(100)}
  assert.ok(ready,'second tab must restore shared draft');
  const before=await snapshot();
  await secondEval("document.getElementById('graph-clear-current').click();document.getElementById('graph-save').click()");
  const latest=await snapshot();
  assert.ok(before.edges.length>0,'fixture must have an edge');
  assert.equal(latest.edges.length,0,'second tab must persist changed graph');
  assert.notDeepEqual(latest,before);
  for(const id of ['graph-save','graph-clear-saved']){
   await evaluate("document.getElementById("+JSON.stringify(id)+").click()");
   assert.match(await evaluate("document.getElementById('graph-status').textContent"),/КОНФЛИКТ/);
   assert.deepEqual(await snapshot(),latest,'stale first tab must preserve second tab data');
  }
  const staleImport=await evaluate(`(async()=>{
   const input=document.getElementById('graph-import');
   const transfer=new DataTransfer();
   transfer.items.add(new File([${JSON.stringify(JSON.stringify(before))}],'stale-tab.json',{type:'application/json'}));
   input.files=transfer.files;
   input.dispatchEvent(new Event('change',{bubbles:true}));
   for(let i=0;i<60&&input.value;i++)await new Promise(r=>setTimeout(r,50));
   return {status:document.getElementById('graph-status').textContent,cleared:input.value===''};
  })()`);
  assert.equal(staleImport.cleared,true,'stale import must finish');
  assert.match(staleImport.status,/КОНФЛИКТ/,'actual stale tab import must be rejected');
  assert.deepEqual(await snapshot(),latest,'stale import must preserve second tab data');
  await evaluate("document.getElementById('graph-reload').click()");
  assert.equal(await draftPaths(),0,'first tab must adopt second tab graph');
  await evaluate("document.getElementById('graph-save').click()");
  assert.match(await evaluate("document.getElementById('graph-status').textContent"),/Сохранено/);
  console.log('PASS PV-04-020 actual two-tab sequential conflict and recovery');
 }finally{await call('Target.closeTarget',{targetId:target.targetId})}
 await call('Emulation.clearDeviceMetricsOverride');
 await call('Emulation.setTouchEmulationEnabled',{enabled:false});
 console.log('PASS mobile Chromium: 390px touch viewport, real CDP tap, no graph mutation');
 console.log('PASS PV-04-015 browser: successful GAP edit autosaves and survives reload');
 console.log('PASS PV-04-014 browser: validated GAP register auto-restore after reload');
 console.log('PASS PV-04-013 browser: side-effect-free candidate JSON comparison and malformed input');

 console.log('PASS PV-04-012 browser: actual GAP JSON download matches persisted history');

 console.log('PASS GAP Register browser: single UI, UNKNOWN, blocked auto-resolve, explicit GAP and save/reload');
 console.log('PASS PV-04-009 browser: unknown/SHORT/STANDARD/DEEP, missing gates, malformed JSON, unverified approval');
 console.log('PASS browser: task scope → plan → graph → undo/redo → save/reload; on-canvas node picking, SVG edges, undo/redo, synthetic gate route, save, undo/redo, reload, cycle rejection');
 {
 const manifest=JSON.parse(read(join(root,'canonical-bindings.v0.1.json'),'utf8'));
 const item=manifest.nodes.find(n=>n.nodeId==='M1');
 const eventPoint=await evaluate(`(()=>{
  const node=document.querySelector('#canvas .node[data-id=M1]');
  node.scrollIntoView({block:'center',inline:'center',behavior:'instant'});
  const rect=node.getBoundingClientRect();
  const x=rect.left+rect.width/2,y=rect.top+rect.height/2;
  return {x,y,visible:document.elementFromPoint(x,y)?.closest('.node')===node};
 })()`);
 assert.equal(eventPoint.visible,true,'M1 hit target is visible');
 const mouse={x:eventPoint.x,y:eventPoint.y,button:'right',clickCount:1};
 await call('Input.dispatchMouseEvent',{type:'mousePressed',...mouse});
 await call('Input.dispatchMouseEvent',{type:'mouseReleased',...mouse});
 const opened=await evaluate(`(()=>{
   const panel=document.getElementById('nodeContextEditor');
   return {visible:!panel.hidden,rule:panel.querySelector('.canonical-view p:nth-of-type(2)')?.textContent};
 })()`);
 assert.deepEqual(opened,{visible:true,rule:item.ruleText});
 const draft='Synthetic CB-P0.2 local note.';
 const color=await evaluate(`(()=>{
  const panel=document.getElementById('nodeContextEditor');
  panel.querySelector('#personalNote').value=${JSON.stringify(draft)};
  const swatch=panel.querySelectorAll('.swatches button')[1];
  swatch.click();
  return swatch.getAttribute('aria-label');
 })()`);
 assert.ok(color);
 const downloadDir=join(profile,'candidate-exports');
 mkdirSync(downloadDir);
 await call('Page.setDownloadBehavior',{behavior:'allow',downloadPath:downloadDir});
 const readDownload=async name=>{
  const path=join(downloadDir,name);
  for(let attempt=0;attempt<100&&!existsSync(path);attempt++)await delay(50);
  assert.ok(existsSync(path),'Download missing: '+name);
  return read(path,'utf8');
 };
 await evaluate("document.querySelector('#nodeContextEditor .actions button:nth-of-type(3)').click()");
 const moduleJSON=await readDownload('promptvn-block-M1.json');
 const module=JSON.parse(moduleJSON);
 assert.equal(module.schema,'promptvn.single-block.v1');
 assert.equal(module.mode,'LOCAL_DRAFT_NOT_CANON');
 assert.deepEqual(module.personal,{note:draft,color});
 assert.deepEqual(module.canonicalReference,{path:item.path,commit:item.revision,status:item.sourceStatus,execution:'NOT_VERIFIED'});
 await evaluate("document.querySelector('#nodeContextEditor .popup-head button').click();document.querySelector('#canvas .node[data-id=G2]').click();document.querySelector('#personalPanel .actions button:nth-of-type(3)').click()");
 const gateJSON=await readDownload('promptvn-block-G2.json');
 const gate=JSON.parse(gateJSON);
 assert.equal(gate.schema,'promptvn.single-block.v1');
 assert.deepEqual(gate.canonicalReference,{status:'UNKNOWN',execution:'NOT_VERIFIED'});
 await evaluate("document.getElementById('exportAll').click()");
 const markdown=await readDownload('promptvn-all-processes.md');
 assert.equal([...markdown.matchAll(/^## (S\d+|M\d+|G\d+) · /gm)].length,30);
 assert.match(markdown,/Источник контракта: UNKNOWN/);
 assert.doesNotMatch(markdown,/github\.com\/[^\n]*UNKNOWN \(source path/);
 assert.ok(markdown.includes('https://github.com/'+item.canonicalRepo+'/blob/'+item.revision+'/'+item.path));
 assert.ok(markdown.includes(draft));
 assert.match(markdown,/локальный черновик, НЕ КАНОН/i);
 await call('Page.reload',{ignoreCache:true});
 for(let attempt=0;attempt<60;attempt++){
  if(await evaluate("document.readyState==='complete'&&!!document.getElementById('personalNote')"))break;
  await delay(100);
 }
 const restoredPreferences=await evaluate(`(()=>{
  document.querySelector('#canvas .node[data-id=M1]').click();
  const panel=document.getElementById('personalPanel');
  return {note:panel.querySelector('#personalNote').value,
   color:panel.querySelector('.swatches button[aria-pressed=true]').getAttribute('aria-label'),
   rule:panel.querySelector('.canonical-view p:nth-of-type(2)').textContent};
 })()`);
 assert.deepEqual(restoredPreferences,{note:draft,color,rule:item.ruleText});
 console.log('PASS CB-P0.2 context editor, note/color reload and actual JSON/Markdown downloads');
 }
 // Separate isolated single-file candidate: no HTTP assets or source directory available.
 const standalone=mkdtempSync(join(tmpdir(),'promptvn-offline-'));
 try{
  const revision=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
  const built=buildStandalone(root,revision),file=join(standalone,OUTPUT_NAME);
  writeFileSync(file,built.html);
  assert.deepEqual(readdirSync(standalone),[OUTPUT_NAME]);
  await call('Network.enable');
  await call('Network.setBlockedURLs',{urls:['http://*','https://*']});
  await call('Page.navigate',{url:pathToFileURL(file).href});
  let offlineReady=false;
  for(let i=0;i<100;i++){
   offlineReady=await evaluate("location.protocol==='file:' && document.readyState==='complete' && document.getElementById('graph-status')?.textContent.includes('Локальный') && document.querySelectorAll('#aci-architecture button').length===11");
   if(offlineReady)break;await delay(100);
  }
  assert.ok(offlineReady,'isolated file:// modules must initialize without HTTP');
  const offline=await evaluate("(()=>{const id=x=>document.getElementById(x);document.querySelector('#aci-architecture button[data-aci-method=IMR]').click();return {source:id('standalone-source').textContent,detail:id('aci-node-detail').textContent,nodes:document.querySelectorAll('#canvas .node[data-id]').length,stages:id('aci-prompt-stages').children.length,options:id('operation-preview-select').options.length}})()");
  assert.ok(offline.source.includes(revision));assert.match(offline.detail,/IMR.*NOT_GRANTED/s);
  assert.equal(offline.nodes,30);assert.equal(offline.stages,6);assert.ok(offline.options>0);
  await evaluate("document.getElementById('operation-preview-select').value='github.merge.main';document.getElementById('operation-preview-run').click()");
  assert.match(await evaluate("document.getElementById('operation-preview-result').textContent"),/BLOCKED/);
  const invalid=await evaluate("(async()=>{const t=new DataTransfer();t.items.add(new File(['{broken'],'bad.json',{type:'application/json'}));const e=document.getElementById('aci-report-import');e.files=t.files;e.dispatchEvent(new Event('change',{bubbles:true}));for(let i=0;i<80;i++){const s=document.getElementById('aci-report-status').textContent;if(s.includes('Отклонено'))return s;await new Promise(r=>setTimeout(r,50))}return ''})()");
  assert.match(invalid,/INVALID_JSON/);
  await evaluate("document.getElementById('graph-example-route').click()");
  const count=await draftPaths();assert.ok(count>0);
  await evaluate("document.getElementById('graph-save').click()");
  assert.match(await evaluate("document.getElementById('graph-status').textContent"),/Сохранено/);
  await call('Page.reload',{ignoreCache:true});
  let restored=false;for(let i=0;i<80;i++){restored=await evaluate("document.getElementById('graph-status')?.textContent.includes('восстановлен')");if(restored)break;await delay(100)}
  assert.ok(restored,'file:// graph reload');assert.equal(await draftPaths(),count);
  await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
  await evaluate("document.querySelector('#aci-architecture button[data-aci-method=KLE]').click()");
  assert.match(await evaluate("document.getElementById('aci-node-detail').textContent"),/KLE.*NOT_SUBMITTED/s);
  console.log('PASS standalone file:// Chromium: isolated file, HTTP blocked, graph save/reload, ACI details, malformed report, fail-closed preview, mobile viewport; SHA256='+built.sha256+' SOURCE_SHA='+revision);
  // Test the actual delivered bytes, not only a new build labeled with the current SHA.
  const delivered=read(join(root,OUTPUT_NAME));
  const deliveryHash=createHash('sha256').update(delivered).digest('hex');
  assert.equal(deliveryHash,'70401bdce7a0d17d6a079ee3ecc281b2d5f1a0e18e7d9ab07ab54ce0bb8c4f98','published delivery identity');
  assert.ok(delivered.toString('utf8').includes('5d1d91fb0159268d8a87c125e26fe2ddb8e3845b'));
  const deliveryDir=join(standalone,'delivery');mkdirSync(deliveryDir);
  const deliveryFile=join(deliveryDir,OUTPUT_NAME);writeFileSync(deliveryFile,delivered);
  assert.deepEqual(readdirSync(deliveryDir),[OUTPUT_NAME]);
  await call('Page.navigate',{url:pathToFileURL(deliveryFile).href});
  // file:// storage may be shared by documents in the same browser profile.
  // Both clean initialization and successful validated restore are valid ready states.
  // The earlier test only matched uppercase "Локальный", missing the restored status.
  const deliveryURL=pathToFileURL(deliveryFile).href;
  const cleanStatus='Локальный редактор готов; сохранённого черновика нет';
  const restoredStatus='Сохранённый локальный черновик восстановлен после перезагрузки';
  let deliveryReady=false,deliveryState,deliveryGraphMode;
  for(let i=0;i<100;i++){
   deliveryState=await evaluate("(()=>({href:location.href,ready:document.readyState,graph:document.getElementById('graph-status')?.textContent??null,edgeCount:document.getElementById('graph-edge-list')?.children.length??-1,methods:document.querySelectorAll('#aci-architecture button[data-aci-method]').length,nodes:document.querySelectorAll('#canvas .node[data-id]').length,order:document.getElementById('graph-order-node')?.options.length??0,stages:document.getElementById('aci-prompt-stages')?.children.length??0,source:document.getElementById('standalone-source')?.textContent??null}))()");
   // Match the exact status formatter, including its edge count, not an arbitrary prefix.
   const suffix=' · Связей: '+deliveryState.edgeCount+' · оранжевые линии — локальный черновик';
   deliveryGraphMode=deliveryState.graph===cleanStatus+suffix&&deliveryState.edgeCount===0?'CLEAN':
    deliveryState.graph===restoredStatus+suffix&&deliveryState.edgeCount>=0?'RESTORED':null;
   deliveryReady=deliveryState.href===deliveryURL&&deliveryState.ready==='complete'&&
    deliveryGraphMode!==null&&deliveryState.methods===11&&
    deliveryState.nodes===30&&deliveryState.order===30&&deliveryState.stages===6&&
    deliveryState.source?.includes('5d1d91fb0159268d8a87c125e26fe2ddb8e3845b');
   if(deliveryReady)break;await delay(100)
  }
  assert.ok(deliveryReady,'actual delivered file initialized: '+JSON.stringify(deliveryState));
  assert.equal(await draftPaths(),deliveryState.edgeCount,'rendered graph edges must match the ready status and list');
  if(deliveryGraphMode==='RESTORED')assert.equal(deliveryState.edgeCount,count,'restored graph must preserve the prior saved edge count');
  console.log('Delivered graph ready state: '+deliveryGraphMode+'; edges='+deliveryState.edgeCount);
  const offlineImport=async raw=>evaluate("(async(raw)=>{const t=new DataTransfer();t.items.add(new File([raw],'aci.json',{type:'application/json'}));const e=document.getElementById('aci-report-import');e.files=t.files;e.dispatchEvent(new Event('change',{bubbles:true}));for(let i=0;i<80;i++){const status=document.getElementById('aci-report-status').textContent;if(status.includes('IMPORTED_UNVERIFIED')||status.includes('Отклонено'))return {status,requirements:document.getElementById('aci-requirements').textContent,methods:document.querySelectorAll('#aci-methods>div').length};await new Promise(r=>setTimeout(r,50))}throw Error('offline import timeout')})("+JSON.stringify(raw)+")");
  const deliveryStorage=await evaluate("JSON.stringify({...localStorage})");
  const validDelivery=await offlineImport(actualACIReport);
  assert.match(validDelivery.status,/IMPORTED_UNVERIFIED.*NOT_GRANTED/);
  assert.match(validDelivery.requirements,/REQ-001.*NOT_RUN/);
  assert.equal(validDelivery.methods,11);
  await evaluate("document.querySelector('#aci-architecture button[data-aci-method=IMR]').click()");
  assert.match(await evaluate("document.getElementById('aci-node-detail').textContent"),/IMR.*REPORTED_PROJECTION.*NOT_GRANTED/s);
  const invalidDelivery=await offlineImport(JSON.stringify({...JSON.parse(actualACIReport),authority:'GRANTED'}));
  assert.match(invalidDelivery.status,/Отклонено/);assert.equal(invalidDelivery.methods,0);
  assert.match(await evaluate("document.getElementById('aci-node-detail').textContent"),/NOT_SUBMITTED/);
  await offlineImport(actualACIReport);
  await evaluate("document.getElementById('aci-report-clear').click()");
  assert.equal(await evaluate("JSON.stringify({...localStorage})"),deliveryStorage);
  assert.equal(await evaluate("document.querySelectorAll('#aci-methods>div').length"),0);
  console.log('PASS delivered standalone actual Python CLI import, authority rejection, clear/no storage mutation, HTTP blocked; SHA256='+deliveryHash);
  // Only the hard-coded synthetic ACI fixture from this harness is emitted; never user inputs.
  // Expose exact CLI bytes for UAT-01 handoff without an Actions artifact quota retry.
  console.log('ACI_UAT_SYNTHETIC_REPORT_SHA256='+createHash('sha256').update(actualACIReport,'utf8').digest('hex'));
  console.log('ACI_UAT_SYNTHETIC_REPORT_BASE64='+Buffer.from(actualACIReport,'utf8').toString('base64'));
 }finally{await call('Network.setBlockedURLs',{urls:[]});rmSync(standalone,{recursive:true,force:true})}
}finally{await close()}
