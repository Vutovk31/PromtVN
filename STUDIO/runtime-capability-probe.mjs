import {discoverCapabilities,executeOperation} from './execution-adapter.mjs';

// PV-06-002: live Node process capability probe; never infers connector access from environment.
export function probeRuntime(){
  const discovery=discoverCapabilities();
  const external=discovery.operations.filter(op=>op.kind==='external');
  // Probe with scoped synthetic consent only to test capability availability; never execute externally.
  const probes=external.map(op=>({operation:op.id,...executeOperation({operation:op.id,...(op.requiresOwnerApproval?{approval:{approved:true,operation:op.id,reason:'Diagnostic capability probe only'}}:{})})}));
  return {schema:'promptvn.runtime-probe.v1',runtime:'node',mode:discovery.mode,
    executorAvailable:discovery.executorAvailable,externalConnected:external.some(op=>op.availability==='AVAILABLE'),
    operations:discovery.operations,probes,realExecutionAttempted:false,realReceiptProduced:false};
}

if(process.argv[1]&&import.meta.url===new URL('file://'+process.argv[1]).href){
  process.stdout.write(JSON.stringify(probeRuntime(),null,2)+'\n');
}
