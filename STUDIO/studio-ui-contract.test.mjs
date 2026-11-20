import {readFileSync} from 'node:fs';
import {strict as assert} from 'node:assert';
import vm from 'node:vm';

const html=readFileSync(new URL('./PromptVN_Workflow_Studio_v05.html',import.meta.url),'utf8');
const scripts=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)].map(x=>x[1]);
assert.ok(scripts.length>0,'Studio must contain executable inline scripts');
for(const [i,script] of scripts.entries()){
 if(script.trim())assert.doesNotThrow(()=>new vm.Script(script,{filename:'studio-inline-'+i+'.js'}));
}
for(const id of ['timeline-import','timeline-clear','timeline-status','timeline-items','skill-info-toggle','skill-info-panel']){
 assert.match(html,new RegExp('id="'+id+'"'),'Required UI element '+id);
}
assert.match(html,/заявлено:.*не проверено/,'Untrusted imported status must be labeled');
assert.match(html,/НЕ ВЕРИФИЦИРОВАНЫ/,'Untrusted import summary must be labeled');
assert.match(html,/replaceChildren\(fragment\)/,'Use DOM nodes for imported data');
assert.doesNotMatch(html,/eval\s*\(/,'No eval in Studio HTML');
console.log('PASS: Studio inline JavaScript parses and progress UI structural contract holds');
