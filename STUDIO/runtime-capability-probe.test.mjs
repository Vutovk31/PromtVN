import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {probeRuntime} from './runtime-capability-probe.mjs';
const local=probeRuntime();
const cli=JSON.parse(execFileSync(process.execPath,[new URL('./runtime-capability-probe.mjs',import.meta.url).pathname],{encoding:'utf8'}));
assert.deepEqual(cli,local,'CLI must reflect the same actual Node process policy');
assert.equal(cli.schema,'promptvn.runtime-probe.v1');
assert.equal(cli.mode,'SIMULATION_ONLY');
assert.equal(cli.executorAvailable,false);
assert.equal(cli.externalConnected,false);
assert.equal(cli.realExecutionAttempted,false);
assert.equal(cli.realReceiptProduced,false);
assert.ok(cli.probes.length>=4);
for(const p of cli.probes){assert.equal(p.ok,false,p.operation);assert.equal(p.status,'BLOCKED',p.operation);assert.ok(['CAPABILITY_NOT_CONNECTED','OPERATION_DENIED'].includes(p.code),p.operation);}
assert.equal(cli.operations.find(x=>x.id==='github.repository.read').availability,'NOT_CONNECTED');
console.log('PASS PV-06-002 live Node runtime capability discovery: external actions blocked, no fake receipts');
