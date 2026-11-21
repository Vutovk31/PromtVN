import policy from './execution-capabilities.json' with {type:'json'};

// PV-06-001: capability-scoped boundary; shared JSON policy for Node and Chromium.
// Import attributes prevent browser Node built-in dependencies; no connector is attached.
const operations=new Map(policy.operations.map(op=>[op.id,op]));

export function discoverCapabilities(){
  return {schema:'promptvn.adapter.v1',mode:policy.mode,executorAvailable:policy.runtime.executorAvailable,
    operations:policy.operations.map(({id,kind,availability,requiresOwnerApproval})=>({id,kind,availability,requiresOwnerApproval}))};
}

export function authorizeOperation(request){
  if(!request||typeof request!=='object'||Array.isArray(request))return {ok:false,status:'BLOCKED',code:'INVALID_REQUEST'};
  const op=operations.get(request.operation);
  if(!op)return {ok:false,status:'BLOCKED',code:'UNKNOWN_CAPABILITY'};
  // PV-06-003: dangerous actions require a scoped, explicit approval even when unavailable.
  // This is only request validation, NOT proof of authenticated owner identity.
  if(op.requiresOwnerApproval){
    const a=request.approval;
    if(!a||typeof a!=='object'||Array.isArray(a)||a.approved!==true||a.operation!==op.id||typeof a.reason!=='string'||!a.reason.trim())
      return {ok:false,status:'BLOCKED',code:'OWNER_APPROVAL_REQUIRED'};
  }
  if(op.availability!=='AVAILABLE')return {ok:false,status:'BLOCKED',code:op.availability==='DENIED'?'OPERATION_DENIED':'CAPABILITY_NOT_CONNECTED'};
  if(op.kind==='external'&&!policy.runtime.executorAvailable)return {ok:false,status:'BLOCKED',code:'EXECUTOR_UNAVAILABLE'};
  if(op.kind==='external'&&!policy.runtime.authenticatedBackend)return {ok:false,status:'BLOCKED',code:'AUTHENTICATION_REQUIRED'};
  return {ok:true,status:op.kind==='simulation'?'SIMULATION_ONLY':'LOCAL_STATE_ONLY',operation:op.id,receipt:'NONE',executed:false};
}

export function executeOperation(request){
  const decision=authorizeOperation(request);
  if(!decision.ok)return decision;
  // Local plan/graph operations are declarations, not real actions.
  return {...decision,executed:false};
}

// PV-06-004: side-effect-free preview. Approval is deliberately NOT inferred or granted.
export function previewOperation(request){
  const op=request&&typeof request==='object'&&!Array.isArray(request)?operations.get(request.operation):undefined;
  const decision=authorizeOperation(request);
  return {schema:'promptvn.operation-preview.v1',operation:op?.id??null,
    kind:op?.kind??null,availability:op?.availability??'UNKNOWN',
    requiresOwnerApproval:op?.requiresOwnerApproval??false,
    decision:decision.ok?'ELIGIBLE_LOCAL_ONLY':'BLOCKED',code:decision.ok?'PREVIEW_ONLY':decision.code,
    mode:policy.mode,executed:false,receipt:'NONE',sideEffects:[]};
}
