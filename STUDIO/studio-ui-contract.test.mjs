import {readFileSync} from 'node:fs';
import {strict as assert} from 'node:assert';
import vm from 'node:vm';

const html=readFileSync(new URL('./PromptVN_Workflow_Studio_v05.html',import.meta.url),'utf8');
const scripts=[...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi)].map(x=>({attrs:x[1],source:x[2]}));
assert.ok(scripts.length>0,'Studio must contain executable inline scripts');
for(const [i,script] of scripts.entries()){
 if(script.source.trim() && !/type=["']module["']/.test(script.attrs))assert.doesNotThrow(()=>new vm.Script(script.source,{filename:'studio-inline-'+i+'.js'}));
}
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
assert.match(html,/show\(message\)\{drawDraft\(\)/,'Graph edits must redraw draft edges');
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
assert.match(html,/import \{classifyRoute\} from '\.\/deterministic-router\.mjs'/,'Task guidance must import canonical router');
assert.match(html,/document\.dispatchEvent\(new CustomEvent\('promptvn:route-request'/,'Task guidance must dispatch a route request');
assert.match(html,/classifyRoute\(routeProfiles\[profile\]\)/,'UI route must be calculated by canonical router');
assert.match(html,/result\.reasons\.join\(', '\)/,'User must see deterministic route reasons');
assert.match(html,/result\.mode/,'User must see simulation-only mode');
assert.doesNotMatch(html,/const route=level==='low'\?'SHORT'/,'Duplicate local risk-to-route logic is forbidden');
assert.doesNotMatch(html,/eval\s*\(/,'No eval in Studio HTML');
console.log('PASS: Studio inline JavaScript parses and progress UI structural contract holds');
