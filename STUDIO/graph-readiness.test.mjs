import {strict as assert} from 'node:assert';
import {assessGraphReadiness} from './graph-readiness.mjs';
const ids=['S0','G1','G2','G3','G4','G5','S11'];
const nodes=ids.map((id,i)=>({id,x:i,y:0}));
const edges=ids.slice(1).map((target,i)=>({id:'E'+i,source:ids[i],target}));
const graph={schema:'promptvn.graph-draft.v1',nodes,edges};
const evidence=Object.fromEntries(ids.filter(x=>x.startsWith('G')).map(x=>[x,{approved:true,authority:'reviewer',evidence_url:'https://example.org/'+x}]));
let count=0;const check=(f)=>{f();count++};
check(()=>assert.deepEqual(assessGraphReadiness(graph,evidence),{ready:true,code:'PREFLIGHT_ONLY',missing:[]}));
check(()=>assert.equal(assessGraphReadiness(graph,{}).code,'MISSING_APPROVAL_EVIDENCE'));
check(()=>assert.equal(assessGraphReadiness(graph,{...evidence,G3:{...evidence.G3,approved:false}}).ready,false));
check(()=>assert.equal(assessGraphReadiness(graph,{...evidence,G1:{...evidence.G1,evidence_url:'javascript:alert(1)'}}).ready,false));
check(()=>assert.equal(assessGraphReadiness(graph,{...evidence,G2:{...evidence.G2,authority:''}}).ready,false));
check(()=>assert.equal(assessGraphReadiness({...graph,edges:[...edges,{id:'B',source:'S0',target:'S11'}]},evidence).code,'GATE_BYPASS'));
check(()=>assert.equal(assessGraphReadiness({...graph,edges:edges.filter(e=>e.target!=='S11')},evidence).code,'NO_COMPLETE_ROUTE'));
check(()=>assert.equal(assessGraphReadiness({...graph,edges:[...edges,{id:'C',source:'G5',target:'S0'}]},evidence).code,'GRAPH_CYCLE'));
check(()=>assert.equal(assessGraphReadiness({...graph,nodes:nodes.filter(n=>n.id!=='G5')},evidence).code,'MISSING_GATE'));
check(()=>assert.equal(assessGraphReadiness({...graph,edges:edges.filter(e=>e.source!=='G2'||e.target!=='G3').concat({id:'R',source:'G2',target:'G4'})},evidence).code,'GATE_ORDER'));
// Regression: the complete authorized route is discovered before a longer bypass route.
// Preflight must inspect all reachable terminal states, not stop at the first valid S11.
const detour=['X1','X2','X3','X4','X5','X6','X7'];
const extraNodes=detour.map((id,i)=>({id,x:20+i,y:0}));
const detourEdges=[...detour.map((id,i)=>({id:'D'+i,source:i===0?'S0':detour[i-1],target:id})),{id:'D7',source:'X7',target:'S11'}];
check(()=>assert.equal(assessGraphReadiness({...graph,nodes:[...nodes,...extraNodes],edges:[...edges,...detourEdges]},evidence).code,'GATE_BYPASS'));
// Evidence URLs are untrusted input; a mere https:// prefix is insufficient.
for(const url of ['https://','https://user:pass@host.test/','https://example.org/#fragment','https://example.org:invalid/path']){
 check(()=>assert.equal(assessGraphReadiness(graph,{...evidence,G1:{...evidence.G1,evidence_url:url}}).code,'MISSING_APPROVAL_EVIDENCE'));
}
console.log('PASS '+count+' graph preflight assertions');
