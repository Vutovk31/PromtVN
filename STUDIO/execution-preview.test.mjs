import assert from 'node:assert/strict';
import {previewOperation} from './execution-preview.mjs';

for(const id of ['local.graph.edit','local.plan.simulate']){
 const p=previewOperation({operation:id});
 assert.equal(p.schema,'promptvn.execution-preview.v1');
 assert.equal(p.allowedByPolicy,true);
 assert.equal(p.status,'PREVIEW_ONLY');
 assert.equal(p.executed,false);
 assert.equal(p.realExecutionAttempted,false);
 assert.equal(p.receipt,'NONE');
}
for(const id of ['github.repository.read','github.branch.write','github.merge.main','production.deploy']){
 const p=previewOperation({operation:id,approval:{approved:true,operation:id,reason:'test'}});
 assert.equal(p.allowedByPolicy,false,id);
 assert.equal(p.status,'BLOCKED',id);
 assert.ok(['CAPABILITY_NOT_CONNECTED','OPERATION_DENIED'].includes(p.blocker),id);
 assert.equal(p.plannedEffect,'EXTERNAL_OPERATION');
 assert.equal(p.receipt,'NONE');
}
const denied=previewOperation({operation:'github.branch.write',ownerApproved:true});
assert.equal(denied.blocker,'OWNER_APPROVAL_REQUIRED');
const unknown=previewOperation({operation:'unknown.operation',token:'DO_NOT_ECHO'});
assert.equal(unknown.blocker,'UNKNOWN_CAPABILITY');
assert.equal(unknown.operation,null);
assert.equal(JSON.stringify(unknown).includes('DO_NOT_ECHO'),false);
assert.equal(previewOperation(null).blocker,'INVALID_REQUEST');
assert.deepEqual(previewOperation({operation:'local.graph.edit'}),previewOperation({operation:'local.graph.edit'}));
console.log('PASS PV-06-004 deterministic policy preview, blocked external operations, no execution or receipt');
