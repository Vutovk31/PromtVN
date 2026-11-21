import assert from 'node:assert/strict';
import {discoverCapabilities,authorizeOperation,executeOperation} from './execution-adapter.mjs';
const caps=discoverCapabilities();
assert.equal(caps.mode,'SIMULATION_ONLY');
assert.equal(caps.executorAvailable,false);
assert.equal(caps.operations.find(o=>o.id==='github.repository.read').availability,'NOT_CONNECTED');
assert.deepEqual(authorizeOperation(null),{ok:false,status:'BLOCKED',code:'INVALID_REQUEST'});
assert.equal(authorizeOperation({operation:'unregistered'}).code,'UNKNOWN_CAPABILITY');
for(const id of ['github.repository.read','github.branch.write']){
  const result=executeOperation({operation:id,approval:{approved:true,operation:id,reason:'Explicit test-only consent'}});
  assert.equal(result.ok,false);assert.equal(result.code,'CAPABILITY_NOT_CONNECTED');
}
for(const id of ['github.merge.main','production.deploy']){
  const result=executeOperation({operation:id,approval:{approved:true,operation:id,reason:'Explicit test-only consent'}});
  assert.equal(result.ok,false);assert.equal(result.code,'OPERATION_DENIED');
}
for(const id of ['local.graph.edit','local.plan.simulate']){
  const result=executeOperation({operation:id});
  assert.equal(result.ok,true);assert.equal(result.executed,false);assert.equal(result.receipt,'NONE');
}
assert.equal(executeOperation({operation:'local.plan.simulate'}).status,'SIMULATION_ONLY');
console.log('PASS PV-06-001 adapter discovery, unknown fail-closed, no external execution and no fabricated receipt');

// PV-06-003: a generic boolean, missing consent or mismatched scope never authorizes dangerous operations.
for(const id of ['github.branch.write','github.merge.main','production.deploy']){
  for(const request of [
    {operation:id},
    {operation:id,ownerApproved:true},
    {operation:id,approval:{approved:true,operation:'github.repository.read',reason:'Wrong scope'}},
    {operation:id,approval:{approved:false,operation:id,reason:'Rejected'}},
    {operation:id,approval:{approved:true,operation:id,reason:'  '}},
  ]){
    const result=executeOperation(request);
    assert.equal(result.code,'OWNER_APPROVAL_REQUIRED',JSON.stringify(request));
    assert.equal(result.ok,false);
  }
  const explicit=executeOperation({operation:id,approval:{approved:true,operation:id,reason:'Test authorization only'}});
  assert.equal(explicit.ok,false,'Consent must never override denied or disconnected capability');
  assert.equal(explicit.code,id==='github.branch.write'?'CAPABILITY_NOT_CONNECTED':'OPERATION_DENIED');
}
console.log('PASS PV-06-003 scoped explicit consent fail-closed regression');
