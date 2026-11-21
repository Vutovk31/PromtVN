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
 const stages=[
  {id:'S0',title:'Зафиксировать цель и критерии результата',dependsOn:[]},
  {id:'S1',title:'Восстановить исходные материалы и ограничения',dependsOn:['S0']},
  {id:'S2',title:'Сформировать план и проверить зависимости',dependsOn:['S1']},
  ...(route.level!=='SHORT'?[{id:'S3',title:'Подготовить реализацию и тестовые сценарии',dependsOn:['S2']}]:[]),
  ...(route.level==='DEEP'?[{id:'G1',title:'Проверить полномочия и согласование владельца',dependsOn:['S3']},{id:'G2',title:'Проверить источники и доказательства',dependsOn:['G1']},{id:'G3',title:'Проверить безопасность и последствия',dependsOn:['G2']},{id:'G4',title:'Проверить качество и тесты',dependsOn:['G3']},{id:'G5',title:'Подтвердить разрешение на выполнение',dependsOn:['G4']}]:[]),
  {id:'S10',title:'Провести приёмку и записать доказательства',dependsOn:[route.level==='DEEP'?'G5':route.level==='SHORT'?'S2':'S3']},
  {id:'S11',title:'Сохранить результат и следующий шаг',dependsOn:['S10']}
 ];
 return {ok:true,schema:'promptvn.project-plan.v1',description:input.description.trim(),route,scope:flags,domains:[...new Set(tags)],skills,stages,mode:'SIMULATION_ONLY',warning:'План — проектная рекомендация. Этапы и G1–G5 не выполнены и не утверждены.'};
}
