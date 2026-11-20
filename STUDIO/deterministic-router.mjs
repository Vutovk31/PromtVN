/** Deterministic, read-only route selection. Canonical criteria: CORE/ROUTER.md. */
const levels=Object.freeze(['SHORT','STANDARD','DEEP']);
export function classifyRoute(task) {
  if (!task || typeof task!=='object' || Array.isArray(task)) return {ok:false,code:'INVALID_TASK'};
  const flags=['newProduct','architectureChange','dataChange','securityImpact','costRisk','multiAgent','feature','multiFile','integration','irreversible'];
  if (flags.some(k=>typeof task[k]!=='boolean')) return {ok:false,code:'UNKNOWN_SCOPE',missing:flags.filter(k=>typeof task[k]!=='boolean')};
  const reasons=[];
  if(task.newProduct) reasons.push('new_product');
  if(task.architectureChange) reasons.push('architecture_change');
  if(task.dataChange) reasons.push('data_change');
  if(task.securityImpact) reasons.push('security_impact');
  if(task.costRisk) reasons.push('cost_risk');
  if(task.multiAgent) reasons.push('multi_agent');
  if(task.irreversible) reasons.push('irreversible');
  if(reasons.length) return {ok:true,level:levels[2],reasons,mode:'SIMULATION_ONLY',requiresOwnerApproval:true};
  if(task.feature) reasons.push('feature');
  if(task.multiFile) reasons.push('multi_file');
  if(task.integration) reasons.push('integration');
  return {ok:true,level:reasons.length?levels[1]:levels[0],reasons:reasons.length?reasons:['local_reversible_change'],mode:'SIMULATION_ONLY',requiresOwnerApproval:false};
}
