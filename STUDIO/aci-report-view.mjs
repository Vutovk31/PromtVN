// Read-only display of untrusted ACI CLI reports. No execution or evidence authentication.
const sections=Object.freeze([
 ['IAE','alignment'],['EVE','requirement_results'],['MPE','prompt_projection'],
 ['PIE','initiative_projection'],['VCE','initiative_projection'],['SAE','strategy_projection'],
 ['ARE','are_projection'],['CFE','counterfactual_projection'],['RPE','counterfactual_projection'],
 ['IMR','method_projection'],['KLE','learning_projection']
]);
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
