import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const policy=JSON.parse(readFileSync(new URL('./execution-capabilities.json',import.meta.url),'utf8'));
assert.equal(policy.schemaVersion,1);
assert.equal(policy.mode,'SIMULATION_ONLY');
assert.deepEqual(policy.runtime,{executorAvailable:false,authenticatedBackend:false,writeEnabled:false,realReceiptsAvailable:false});
const ops=new Map(policy.operations.map(o=>[o.id,o]));
assert.equal(ops.size,policy.operations.length,'Duplicate capability identifiers');
const allowed=new Set(['AVAILABLE','NOT_CONNECTED','DENIED']);
for(const o of policy.operations){assert.ok(allowed.has(o.availability),o.id);if(o.kind==='external')assert.notEqual(o.availability,'AVAILABLE','No external executor configured: '+o.id);}
for(const id of ['github.repository.read','github.branch.write','github.merge.main','production.deploy'])assert.ok(ops.has(id),'Missing explicit external operation: '+id);
for(const id of ['github.merge.main','production.deploy'])assert.equal(ops.get(id).availability,'DENIED');
assert.equal(ops.get('github.branch.write').requiresOwnerApproval,true);
assert.equal(ops.get('local.plan.simulate').receipt,'SIMULATION_ONLY');
assert.equal(ops.get('github.branch.write').receipt,'NONE');
console.log('PASS execution capability fail-closed policy');
