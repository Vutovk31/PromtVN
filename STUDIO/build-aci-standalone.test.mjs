import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,rmSync,cpSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {buildStandalone} from './build-aci-standalone.mjs';
const root=resolve('STUDIO'),revision='a'.repeat(40);
const a=buildStandalone(root,revision),b=buildStandalone(root,revision);
assert.equal(a.html,b.html);assert.equal(a.sha256,b.sha256);
assert.equal(a.moduleCount,11);assert.equal(a.scriptCount,5);
assert.match(a.html,/id="standalone-source"/);assert.ok(a.html.includes(revision));
assert.match(a.html,/LOCAL BETA \/ SIMULATION_ONLY/);
assert.doesNotMatch(a.html,/from\s+['"]\.\//);
assert.throws(()=>buildStandalone(root,'unknown'),/INVALID_SOURCE_REVISION/);
const temp=mkdtempSync(join(tmpdir(),'aci-standalone-negative-'));
try{
 for(const file of ['PromptVN_Workflow_Studio_v05.html','engineering-timeline.mjs','project-plan.mjs','graph-editor.mjs',
 'route-diff.mjs','graph-readiness.mjs','deterministic-router.mjs','gap-register.mjs','execution-adapter.mjs',
 'execution-preview.mjs','aci-report-view.mjs','execution-capabilities.json'])cpSync(join(root,file),join(temp,file));
 const file=join(temp,'execution-capabilities.json'),original=readFileSync(file,'utf8'),policy=JSON.parse(original);
 policy.runtime.writeEnabled=true;writeFileSync(file,JSON.stringify(policy));
 assert.throws(()=>buildStandalone(temp,revision),/UNSAFE_CAPABILITY_POLICY/);
 writeFileSync(file,original);
 const js=join(temp,'aci-report-view.mjs'),source=readFileSync(js,'utf8');
 writeFileSync(js,"import {evil} from './unknown.mjs';\n"+source);
 assert.throws(()=>buildStandalone(temp,revision),/UNSUPPORTED_DEPENDENCY/);
 writeFileSync(js,source+"\nimport('https://example.invalid/a.js');\n");
 assert.throws(()=>buildStandalone(temp,revision),/UNSUPPORTED_MODULE_IMPORT/);
}finally{rmSync(temp,{recursive:true,force:true})}
console.log('PASS standalone deterministic module closure, source SHA, capability policy and negative imports');
