import assert from 'node:assert/strict';
import {discoverCapabilities,authorizeOperation,executeOperation} from './execution-adapter.mjs';
const caps=discoverCapabilities();
assert.equal(caps.mode,'SIMULATION_ONLY');
assert.equal(caps.executorAvailable,false);
assert.equal(caps.operations.find(o=>o.id==='github.repository.read').availability,'NOT_CONNECTED');
assert.deepEqual(authorizeOperation(null),{ok:false,status:'BLOCKED',code:'INVALID_REQUEST'});
assert.equal(authorizeOperation({operation:'unregistered'}).code,'UNKNOWN_CAPABILITY');
for(const id of ['github.repository.read','github.branch.write']){
  const result=executeOperation({operation:id,ownerApproved:true});
  assert.equal(result.ok,false);assert.equal(result.code,'CAPABILITY_NOT_CONNECTED');
}
for(const id of ['github.merge.main','production.deploy']){
  const result=executeOperation({operation:id,ownerApproved:true});
  assert.equal(result.ok,false);assert.equal(result.code,'OPERATION_DENIED');
}
for(const id of ['local.graph.edit','local.plan.simulate']){
  const result=executeOperation({operation:id});
  assert.equal(result.ok,true);assert.equal(result.executed,false);assert.equal(result.receipt,'NONE');
}
assert.equal(executeOperation({operation:'local.plan.simulate'}).status,'SIMULATION_ONLY');
console.log('PASS PV-06-001 adapter discovery, unknown fail-closed, no external execution and no fabricated receipt');
