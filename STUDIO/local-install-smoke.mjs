// Clean-checkout local Studio packaging smoke: no install, no external network.
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=dirname(fileURLToPath(import.meta.url));
const html=readFileSync(resolve(root,'PromptVN_Workflow_Studio_v05.html'),'utf8');
const references=[...html.matchAll(/(?:from\s*['\"]|import\s*\(\s*['\"])(\.\/[^'\"]+)/g)].map(m=>m[1]);
assert.ok(references.length>=5,'Studio must have real local module imports');
for(const reference of references){
 assert.ok(!reference.includes('?')&&!reference.includes('#'),'Local imports must be deterministic');
 const target=resolve(root,reference);
 assert.ok(target.startsWith(root+'/'),'Import must stay inside STUDIO');
 assert.ok(existsSync(target),'Missing local module: '+reference);
}
assert.match(html,/id="beta-disclosure"[^>]*LOCAL BETA \/ SIMULATION_ONLY/);
assert.doesNotMatch(html,/<script[^>]+src=['\"]https?:\/\//i,'No external executable scripts');
const policy=JSON.parse(readFileSync(resolve(root,'execution-capabilities.json'),'utf8'));
assert.equal(policy.mode,'SIMULATION_ONLY');
assert.equal(policy.runtime.executorAvailable,false);
assert.equal(policy.runtime.authenticatedBackend,false);
assert.equal(policy.runtime.writeEnabled,false);
console.log('PASS clean-checkout local Studio: '+references.length+' resolved imports; simulation-only policy; no remote script dependency');
