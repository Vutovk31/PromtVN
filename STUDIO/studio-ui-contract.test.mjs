import {readFileSync} from 'node:fs';
import {strict as assert} from 'node:assert';
import vm from 'node:vm';

const html=readFileSync(new URL('./PromptVN_Workflow_Studio_v05.html',import.meta.url),'utf8');
const scripts=[...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi)].map(x=>({attrs:x[1],source:x[2]}));
assert.ok(scripts.length>0,'Studio must contain executable inline scripts');
for(const [i,script] of scripts.entries()){
 if(script.source.trim() && !/type=["']module["']/.test(script.attrs))assert.doesNotThrow(()=>new vm.Script(script.source,{filename:'studio-inline-'+i+'.js'}));
}
assert.match(html,/id="beta-disclosure"[^>]*role="status"[^>]*aria-label="LOCAL BETA \/ SIMULATION_ONLY"[^>]*>LOCAL BETA \/ SIMULATION_ONLY<\/span>/,'Visible local beta limitation must be explicit');
assert.match(html,/import \{compareRoutes\} from '\.\/route-diff\.mjs'/,'Route Diff must be imported');
assert.match(html,/id="route-baseline"/,'Route Diff baseline control');
assert.match(html,/id="route-compare"/,'Route Diff comparison control');
assert.match(html,/import \{createEditor\} from '\.\/graph-editor\.mjs'/,'Graph editor must be imported into the UI');
assert.match(html,/id="graph-example-route"/,'Synthetic route control must exist');
assert.match(html,/const route=\['S0','G1','G2','G3','G4','G5','S11'\]/,'Synthetic example must contain all mandatory gates in order');
assert.match(html,/editor\.importJSON\(JSON\.stringify\(next\)\)/,'Synthetic route must use validated reversible editor import');
assert.match(html,/id="graph-pick-nodes" aria-pressed="false"/,'Explicit pick mode control exists');
assert.match(html,/pickButton\.addEventListener\('click'/,'Pick mode is user initiated');
assert.match(html,/closest\('\.node\[data-id\]'\)/,'Only graph node clicks count as endpoints');
assert.match(html,/if\(!pickStep\)return/,'Ordinary canvas clicks do not select endpoints');
assert.match(html,/byId\('graph-from'\)\.value=id/,'First node selects source');
assert.match(html,/byId\('graph-to'\)\.value=id/,'Second node selects target');
assert.match(html,/setPickMode\(false\);show\('Выбрано/,'Pick mode exits without connecting automatically');
assert.match(html,/function drawDraft\(\)/,'Graph draft must render its own SVG overlay');
assert.match(html,/canvas\.scrollWidth,height=canvas\.scrollHeight/,'Draft overlay must use full canvas dimensions');
assert.match(html,/from\.offsetLeft\+from\.offsetWidth/,'Draft edge must follow actual source node geometry');
assert.match(html,/to\.offsetLeft/,'Draft edge must follow actual target node geometry');
assert.match(html,/function show\(message\)\{syncOrderOptions\(\);drawDraft\(\)/,'Graph edits must refresh order controls and redraw draft edges');
assert.match(html,/byId\('graph-order-up'\)\.addEventListener\('click',\(\)=>shiftOrder\(-1\)\)/,'Move-up control must be wired');
assert.match(html,/byId\('graph-order-down'\)\.addEventListener\('click',\(\)=>shiftOrder\(1\)\)/,'Move-down control must be wired');
for(const id of ['timeline-import','timeline-clear','timeline-status','timeline-items','skill-info-toggle','skill-info-panel']){
 assert.match(html,new RegExp('id="'+id+'"'),'Required UI element '+id);
}
assert.match(html,/заявлено:.*не проверено/,'Untrusted imported status must be labeled');
assert.match(html,/НЕ ВЕРИФИЦИРОВАНЫ/,'Untrusted import summary must be labeled');
assert.match(html,/replaceChildren\(fragment\)/,'Use DOM nodes for imported data');
assert.match(html,/const saved=localStorage\.getItem\(key\);[\s\S]*?editor\.importJSON\(saved\)/,'Page reload must validate and restore saved graph draft');
assert.match(html,/Сохранённый черновик отклонён/,'Invalid saved draft must be rejected visibly');
assert.match(html,/id="graph-block-id"/,'Per-block export selector exists');
assert.match(html,/id="graph-export-block"/,'Per-block export action exists');
assert.match(html,/schema:'promptvn.graph-block.v1'/,'Fragment has separate non-importable schema');
assert.match(html,/graph.edges.filter\(e=>e.source===id\|\|e.target===id\)/,'Only incident edges are exported');
assert.match(html,/const id=blockSelect.value,graph=editor.snapshot\(\)/,'Export must not mutate graph');
assert.ok(html.includes("import {buildProjectPlan} from './project-plan.mjs'"),"Canonical plan module must be imported");
assert.ok(html.includes("id='task-scope'"),"Scope form must exist");
assert.ok(html.includes("id='task-domains'"),"Domains form must exist");
assert.ok(html.includes("promptvn:plan-request"),"Task form must request plan");
assert.ok(html.includes("buildProjectPlan(event.detail)"),"Plan must use shared module");
assert.ok(html.includes("select.dataset.scope=key"),"Tri-state select must exist");
assert.ok(html.includes("['unknown','Не определено']"),"Unknown must be default");
assert.ok(html.includes("x.value==='unknown'?null:x.value==='yes'"),"Unknown must not become false");
assert.ok(html.includes("promptvn:plan-ready"),"Plan event must reach graph");
assert.ok(html.includes("editor.importJSON(JSON.stringify({...graph,edges}))"),"Graph import must preserve Undo");
assert.ok(html.includes("id:'PLAN_'+index++"),"Generated edges must be uniquely identified");
assert.ok(!html.includes("const route=level==='low'?'SHORT'"),'Duplicate router must remain removed');
assert.doesNotMatch(html,/eval\s*\(/,'No eval in Studio HTML');
console.log('PASS: Studio inline JavaScript parses and progress UI structural contract holds');
