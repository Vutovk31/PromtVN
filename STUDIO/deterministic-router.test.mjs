import {strict as assert} from 'node:assert';
import {classifyRoute} from './deterministic-router.mjs';
const blank={newProduct:false,architectureChange:false,dataChange:false,securityImpact:false,costRisk:false,multiAgent:false,feature:false,multiFile:false,integration:false,irreversible:false};
assert.equal(classifyRoute(blank).level,'SHORT');
assert.equal(classifyRoute({...blank,feature:true}).level,'STANDARD');
assert.equal(classifyRoute({...blank,integration:true}).level,'STANDARD');
assert.equal(classifyRoute({...blank,newProduct:true}).level,'DEEP');
assert.equal(classifyRoute({...blank,securityImpact:true}).level,'DEEP');
assert.equal(classifyRoute({...blank,irreversible:true}).requiresOwnerApproval,true);
assert.equal(classifyRoute({...blank,feature:true,securityImpact:true}).level,'DEEP');
assert.equal(classifyRoute({feature:true}).code,'UNKNOWN_SCOPE');
assert.equal(classifyRoute(null).code,'INVALID_TASK');
assert.equal(classifyRoute(blank).mode,'SIMULATION_ONLY');
console.log('PASS 10/10 deterministic-router assertions');

// PV-03-001: safe, reversible single-file edit is SHORT end-to-end in the local plan.
const {buildProjectPlan}=await import('./project-plan.mjs');
const safeTask={description:'Исправить опечатку в локальном README без изменения поведения',scope:{...blank},domains:[]};
const shortRoute=classifyRoute(safeTask.scope);
assert.deepEqual(shortRoute,{ok:true,level:'SHORT',reasons:['local_reversible_change'],mode:'SIMULATION_ONLY',requiresOwnerApproval:false});
const shortPlan=buildProjectPlan(safeTask);
assert.equal(shortPlan.ok,true);
assert.equal(shortPlan.route.level,'SHORT');
assert.equal(shortPlan.mode,'SIMULATION_ONLY');
assert.equal(shortPlan.route.requiresOwnerApproval,false);
assert.deepEqual(shortPlan.stages.map(s=>s.id),['S0','S1','S2','S5','S8','S10','S11']);
assert.ok(shortPlan.stages.every((s,i)=>i===0?s.dependsOn.length===0:s.dependsOn.length===1&&s.dependsOn[0]===shortPlan.stages[i-1].id),'SHORT stages must form a dependency chain');
assert.ok(shortPlan.stages.every(s=>!/^G[1-5]$/.test(s.id)),'SHORT must not fabricate executed gates');
assert.match(shortPlan.warning,/не выполнены/,'No false execution claim');
assert.deepEqual(shortPlan.skills,[],'Simple edit must not auto-install skills');
console.log('PASS PV-03-001 safe SHORT router-to-plan regression');

// PV-03-002: ordinary reversible feature is STANDARD across routing and planning.
const featureTask={description:'Добавить фильтр списка заказов в локальном интерфейсе',scope:{...blank,feature:true,multiFile:true},domains:['engineering']};
const standardRoute=classifyRoute(featureTask.scope);
assert.deepEqual(standardRoute,{ok:true,level:'STANDARD',reasons:['feature','multi_file'],mode:'SIMULATION_ONLY',requiresOwnerApproval:false});
const standardPlan=buildProjectPlan(featureTask);
assert.equal(standardPlan.ok,true);
assert.deepEqual(standardPlan.route,standardRoute);
assert.deepEqual(standardPlan.stages.map(s=>s.id),['S0','S1','S2','S3','S4','S5','S6','S7','S8','S10','S11']);
assert.ok(standardPlan.stages.every((s,i)=>i===0?s.dependsOn.length===0:s.dependsOn.length===1&&s.dependsOn[0]===standardPlan.stages[i-1].id),'STANDARD dependencies must remain linear');
assert.ok(standardPlan.stages.every(s=>!/^G[1-5]$/.test(s.id)),'STANDARD must not fabricate owner gates');
assert.equal(standardPlan.mode,'SIMULATION_ONLY');
assert.match(standardPlan.warning,/не выполнены/);
assert.deepEqual(standardPlan.skills.map(s=>s.id),['prompt-vn-engineer']);
assert.ok(standardPlan.skills.every(s=>s.status==='SUGGESTED_NOT_EXECUTED'),'Skill recommendation is not execution');
assert.equal(standardPlan.route.requiresOwnerApproval,false);
console.log('PASS PV-03-002 STANDARD router-to-plan regression');
