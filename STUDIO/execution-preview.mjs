import {discoverCapabilities,authorizeOperation} from './execution-adapter.mjs';

// PV-06-004: policy-only preview. Never invokes executeOperation or a connector.
export function previewOperation(request){
  const decision=authorizeOperation(request);
  const operation=typeof request?.operation==='string'?request.operation:null;
  const capability=discoverCapabilities().operations.find(op=>op.id===operation);
  return {
    schema:'promptvn.execution-preview.v1',
    operation:capability?.id??null,
    kind:capability?.kind??'unknown',
    mode:discoverCapabilities().mode,
    allowedByPolicy:decision.ok,
    status:decision.ok?'PREVIEW_ONLY':'BLOCKED',
    blocker:decision.ok?null:decision.code,
    plannedEffect:capability?.kind==='external'?'EXTERNAL_OPERATION':capability?.kind==='local'?'LOCAL_GRAPH_CHANGE':capability?.kind==='simulation'?'SIMULATED_PLAN':'UNKNOWN',
    requiresOwnerApproval:capability?.requiresOwnerApproval??false,
    executed:false,
    realExecutionAttempted:false,
    receipt:'NONE'
  };
}
