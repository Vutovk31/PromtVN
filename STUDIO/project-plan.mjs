import {classifyRoute} from './deterministic-router.mjs';
export const SCOPE_FLAGS=Object.freeze([
 ['newProduct','Новый продукт'],['architectureChange','Изменение архитектуры'],['dataChange','Изменение данных'],['securityImpact','Влияние на безопасность'],['costRisk','Финансовый риск'],['multiAgent','Несколько исполнителей'],['feature','Новая функция'],['multiFile','Несколько файлов'],['integration','Интеграция'],['irreversible','Необратимое действие']
]);
const catalog=Object.freeze([
 {id:'prompt-vn-engineer',path:'SKILLS/prompt-vn-engineer/SKILL.md',flags:['feature','multiFile','architectureChange','newProduct','integration'],title:'Инженерная разработка'},
 {id:'rea-marketing',path:'SKILLS/rea-marketing/SKILL.md',tags:['marketing'],title:'Маркетинг'},
 {id:'design-system-review',path:'SKILLS/design-system-review/SKILL.md',tags:['design'],title:'Дизайн'},
 {id:'verify-evidence',path:'SKILLS/verify-evidence/SKILL.md',flags:['securityImpact','dataChange','irreversible'],title:'Проверка доказательств'}
]);
export function buildProjectPlan(input){
 if(!input||typeof input!=='object'||typeof input.description!=='string'||!input.description.trim()||input.description.length>2000)return {ok:false,code:'INVALID_DESCRIPTION'};
 const flags=Object.fromEntries(SCOPE_FLAGS.map(([k])=>[k,input.scope?.[k]]));
 const route=classifyRoute(flags);
 if(!route.ok)return route;
 const tags=Array.isArray(input.domains)?input.domains:[];
 if(tags.some(t=>!['marketing','design','engineering'].includes(t)))return {ok:false,code:'INVALID_DOMAIN'};
 const skills=catalog.filter(s=>s.flags?.some(k=>flags[k])||s.tags?.some(t=>tags.includes(t))||(s.id==='prompt-vn-engineer'&&tags.includes('engineering'))).map(s=>({id:s.id,title:s.title,path:s.path,status:'SUGGESTED_NOT_EXECUTED'}));
 const steps=[
  ['S0','Зафиксировать цель и критерии результата'],
  ['S1','Восстановить источники и ограничения'],
  ['S2','Определить маршрут и зависимости'],
  ['S3','Разработать архитектуру решения'],
  ['S4','Определить контракт результата'],
  ['S5','Подготовить реализацию'],
  ['S6','Реализовать функциональность'],
  ['S7','Проверить интеграцию'],
  ['S8','Провести функциональные тесты'],
  ['S9','Проверить UX и ограничения'],
  ['S10','Провести приёмку и собрать доказательства'],
  ['S11','Сохранить результат и следующий шаг']
 ];
 const selected=route.level==='SHORT'?['S0','S1','S2','S5','S8','S10','S11']:route.level==='STANDARD'?['S0','S1','S2','S3','S4','S5','S6','S7','S8','S10','S11']:steps.map(([id])=>id);
 const stages=[];let predecessor=null;
 for(const [id,title] of steps){if(!selected.includes(id))continue;
  if(id==='S10'&&route.level==='DEEP'){for(let gate=1;gate<=5;gate++){const gateId='G'+gate;stages.push({id:gateId,title:'Обязательная контрольная точка G'+gate,dependsOn:predecessor?[predecessor]:[]});predecessor=gateId}}
  stages.push({id,title,dependsOn:predecessor?[predecessor]:[]});predecessor=id;
 }
 return {ok:true,schema:'promptvn.project-plan.v1',description:input.description.trim(),route,scope:flags,domains:[...new Set(tags)],skills,stages,mode:'SIMULATION_ONLY',warning:'План — проектная рекомендация. Этапы и G1–G5 не выполнены и не утверждены.'};
}
