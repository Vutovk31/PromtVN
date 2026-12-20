// Read-only display of untrusted ACI CLI reports. No execution or evidence authentication.
const sections=Object.freeze([
 ['IAE','alignment'],['EVE','requirement_results'],['MPE','prompt_projection'],
 ['PIE','initiative_projection'],['VCE','initiative_projection'],['SAE','strategy_projection'],
 ['ARE','are_projection'],['CFE','counterfactual_projection'],['RPE','counterfactual_projection'],
 ['IMR','method_projection'],['KLE','learning_projection']
]);
// Presentation-only descriptions of owner ACI architecture; no new graph authority.
const descriptions={
 IAE:['Alignment','Сохранение намерения','11–20','Сопоставить исходный запрос, требования и границы автономности.'],
 SAE:['Alignment','Стратегическое соответствие','21–30','Анализировать зависимости, обязательные результаты и независимые задачи.'],
 MPE:['Cognitive Enhancement','Метапромптинг','31–40','Версионировать предложения, сохранять P0/P1; сравнение требует evidence.'],
 PIE:['Cognitive Enhancement','Экспертная инициативность','41–50','Предлагать улучшения, сохраняя цель и вариант ничего не менять.'],
 VCE:['Governance','Ценность и сложность','51–60','Сравнивать заявленную пользу, стоимость и риски без автоматического принятия.'],
 CFE:['Cognitive Enhancement','Альтернативы','61–70','Моделировать гипотезы на копии roadmap, не изменяя оригинал.'],
 RPE:['Governance','Риски','71–80','Выявлять незакрытые риски, проверять условия остановки и отката.'],
 EVE:['Governance','Доказательства','81–90','Разделять целостность evidence, заявленный результат и независимую приёмку.'],
 ARE:['Adaptive Learning','Реинжиниринг','91–100','Анализировать повторные отказы и рекомендовать минимальное вмешательство.'],
 KLE:['Adaptive Learning','Инженерный опыт','101–110','Сохранять происхождение уроков; изменение правил требует проверки.'],
 IMR:['Routing','Маршрутизация','111–120','Рекомендовать необходимые методы поверх CORE Router, не выдавая полномочий.']
};
export const ACI_SOURCE_REVISION='f3d4cd77226a5166637b19f2e9e52dcff92ab71b';
export function projectACIArchitecture(report=null){
 const statuses=new Map(report?.ok===true?report.methods.map(x=>[x.method,x.status]):[]);
 const nodes=sections.map(([method])=>{
  const [group,title,requirements,rule]=descriptions[method];
  const status=statuses.get(method)==='REPORTED_PROJECTION'?'REPORTED_PROJECTION':'NOT_SUBMITTED';
  return {method,group,title,requirements,rule,status,authority:'NOT_GRANTED',
          acceptance:'NOT_VERIFIED',source:'SKILLS/prompt-vn-engineer/references/aci.md'};
 });
 return {sourceRevision:ACI_SOURCE_REVISION,nodes,stages:[
 ['P0','Первоначальный запрос'],['P1','Intent Contract'],['P2','Предлагаемый промпт'],
 ['P3','Предлагаемое исполнение'],['P4','Критерии проверки'],['P5','Заявленная обратная связь']
 ],groups:['Alignment','Cognitive Enhancement','Governance','Adaptive Learning','Routing']};
}
export const MAX_REPORT_BYTES=8*1024*1024;
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const id=x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.-]{0,79}$/.test(x);
export function projectACIReport(text){
 const fail=code=>({ok:false,code,authority:'NOT_GRANTED',acceptance:'NOT_VERIFIED'});
 if(typeof text!=='string'||text.length>MAX_REPORT_BYTES)return fail('INVALID_SIZE');
 let r;try{r=JSON.parse(text)}catch{return fail('INVALID_JSON')}
 if(!object(r)||r.schema!=='promptvn.aci.preflight.v1'||!Array.isArray(r.errors)||
    r.errors.length!==0||r.alignment!=='MATCHED'||r.authority!=='NOT_GRANTED'||
    r.acceptance!=='NOT_VERIFIED'||!['VALID','NOT_RUN'].includes(r.evidence_integrity)||
    !Array.isArray(r.requirement_results)||r.requirement_results.length>1000||
    r.requirement_results.length===0)return fail('INVALID_OR_FAILED_REPORT');
 const ids=new Set(), requirements=[];
 for(const row of r.requirement_results){
  if(!object(row)||!id(row.requirement_id)||ids.has(row.requirement_id)||
     typeof row.mandatory!=='boolean'||typeof row.in_scope!=='boolean'||
     !['PASS','FAIL','NOT_RUN','BLOCKED','UNKNOWN'].includes(row.observed_status)||
     !['UNKNOWN','REPORTED_PASS','REPORTED_FAIL','REPORTED_UNKNOWN'].includes(row.review_status)||
     row.acceptance!=='NOT_VERIFIED')return fail('INVALID_REQUIREMENT_ROW');
  ids.add(row.requirement_id);
  requirements.push({id:row.requirement_id,mandatory:row.mandatory,inScope:row.in_scope,
                     observed:row.observed_status,review:row.review_status});
 }
 for(const [,key] of sections.slice(2)){
  if(Object.hasOwn(r,key)&&(!object(r[key])||r[key].authority!=='NOT_GRANTED'||r[key].acceptance!=='NOT_VERIFIED'))
   return fail('INVALID_PROJECTION');
 }
 // A section's presence is only a reported projection, not a successful method run.
 return {ok:true,trust:'IMPORTED_UNVERIFIED',authority:'NOT_GRANTED',acceptance:'NOT_VERIFIED',
         evidence:r.evidence_integrity,requirements,
         methods:sections.map(([method,key])=>({method,status:Object.hasOwn(r,key)?'REPORTED_PROJECTION':'NOT_SUBMITTED'}))};
}
