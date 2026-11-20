/** End-to-end domain acceptance: editor -> gates -> save -> reload -> compare. */
import {strict as assert} from 'node:assert';
import {createEditor} from './graph-editor.mjs';
import {assessGraphReadiness} from './graph-readiness.mjs';
import {compareRoutes} from './route-diff.mjs';

const ids=['S0','G1','G2','G3','G4','G5','S11'];
const graph={schema:'promptvn.graph-draft.v1',nodes:ids.map((id,i)=>({id,x:i*100,y:20})),edges:[]};
const e=Object.fromEntries(ids.filter(id=>id.startsWith('G')).map(id=>[id,{approved:true,authority:'synthetic_reviewer',evidence_url:'https://example.test/'+id}]));
const editor=createEditor(graph);
const baseline=editor.snapshot();
let assertions=0;
const check=(name,fn)=>{fn();assertions++;console.log('PASS '+name)};
check('incomplete graph is not ready',()=>assert.equal(assessGraphReadiness(editor.snapshot(),e).ready,false));
for(let i=0;i<ids.length-1;i++){
 const result=editor.apply({type:'connect',id:'E'+i,source:ids[i],target:ids[i+1]});
 check('connect '+i,()=>assert.equal(result.ok,true));
}
check('valid ordered route preflight',()=>assert.equal(assessGraphReadiness(editor.snapshot(),e).code,'PREFLIGHT_ONLY'));
check('unverified approvals rejected',()=>assert.equal(assessGraphReadiness(editor.snapshot(),{}).code,'MISSING_APPROVAL_EVIDENCE'));
check('cyclic edit rejected',()=>assert.equal(editor.apply({type:'connect',id:'CYCLE',source:'S11',target:'S0'}).code,'GRAPH_CYCLE'));
check('bypass edit remains draft but preflight blocks it',()=>{
 assert.equal(editor.apply({type:'connect',id:'BYPASS',source:'S0',target:'S11'}).ok,true);
 assert.equal(assessGraphReadiness(editor.snapshot(),e).code,'GATE_BYPASS');
});
check('undo bypass restores preflight',()=>{assert.equal(editor.undo().ok,true);assert.equal(assessGraphReadiness(editor.snapshot(),e).code,'PREFLIGHT_ONLY')});
check('redo bypass blocks preflight',()=>{assert.equal(editor.redo().ok,true);assert.equal(assessGraphReadiness(editor.snapshot(),e).code,'GATE_BYPASS')});
check('disconnect bypass',()=>{assert.equal(editor.apply({type:'disconnect',id:'BYPASS'}).ok,true);assert.equal(assessGraphReadiness(editor.snapshot(),e).code,'PREFLIGHT_ONLY')});
const saved=editor.exportJSON();
const reloaded=createEditor(JSON.parse(saved));
check('JSON save reload is lossless',()=>assert.deepEqual(reloaded.snapshot(),editor.snapshot()));
check('invalid imported cycle rejected without mutation',()=>{
 const before=reloaded.snapshot();
 const bad={...before,edges:[...before.edges,{id:'BAD',source:'S11',target:'S0'}]};
 assert.equal(reloaded.importJSON(JSON.stringify(bad)).code,'GRAPH_CYCLE');
 assert.deepEqual(reloaded.snapshot(),before);
});
check('valid imported graph keeps readiness',()=>assert.equal(assessGraphReadiness(reloaded.snapshot(),e).code,'PREFLIGHT_ONLY'));
check('Route Diff compares baseline without side effects',()=>{const before=reloaded.snapshot();const diff=compareRoutes(baseline,before);assert.equal(diff.ok,true);assert.equal(diff.readOnly,true);assert.equal(diff.addedEdges.length,6);assert.deepEqual(reloaded.snapshot(),before)});
console.log('PASS '+assertions+' integrated editor/readiness/diff assertions');
