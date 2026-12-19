/** DD intake decision engine: pure candidate triage, never an execution or main-promotion authority. */
const ID=/^[a-zA-Z0-9_.-]{1,96}$/;
const SHA=/^[a-f0-9]{64}$/i;
const STATUS=Object.freeze({INVALID:'INVALID_SOURCE',DUPLICATE:'EXACT_DUPLICATE',BLOCKED:'BLOCKED',REVIEW:'REVIEW_REQUIRED',CANDIDATE:'CANDIDATE'});
const PRIVATE=new Set(['private','corporate','secret','personal']);
const clean=x=>typeof x==='string'?x.trim():'';
/** Existing catalog entries must be trusted local records; incoming DD is untrusted. */
export function assessDDCandidate(source, catalog=[]){
 if(!source||typeof source!=='object'||Array.isArray(source)||!Array.isArray(catalog))return {status:STATUS.INVALID,reasons:['INVALID_INPUT']};
 const {id,sha256,sourcePath,claim,target,privacy,license,evidenceStatus,conflicts=[]}=source;
 if(!ID.test(id||'')||!SHA.test(sha256||'')||!clean(sourcePath)||clean(sourcePath).length>1024||!clean(claim)||clean(claim).length>2000||!clean(target)||!['public','internal','private','corporate','secret','personal'].includes(privacy)||!Array.isArray(conflicts)||conflicts.some(x=>!clean(x)))return {status:STATUS.INVALID,reasons:['INVALID_SCHEMA']};
 if(catalog.some(x=>x&&typeof x.sha256==='string'&&x.sha256.toLowerCase()===sha256.toLowerCase()))return {status:STATUS.DUPLICATE,reasons:['SHA256_ALREADY_INDEXED']};
 const reasons=[];
 if(PRIVATE.has(privacy))reasons.push('PRIVATE_SOURCE');
 if(conflicts.length)reasons.push('CANON_CONFLICT');
 if(!clean(license)||license==='unknown')reasons.push('LICENSE_UNKNOWN');
 if(evidenceStatus!=='OFFICIAL_VERIFIED'&&evidenceStatus!=='SANDBOX_TESTED'&&evidenceStatus!=='PROJECT_INTEGRATED')reasons.push('EVIDENCE_INSUFFICIENT');
 if(reasons.includes('PRIVATE_SOURCE')||reasons.includes('CANON_CONFLICT'))return {status:STATUS.BLOCKED,reasons};
 const normalizedClaim=clean(claim).toLocaleLowerCase('ru-RU').replace(/\s+/g,' ');
 if(catalog.some(x=>clean(x?.claim).toLocaleLowerCase('ru-RU').replace(/\s+/g,' ')===normalizedClaim&&clean(x?.target)===clean(target)))return {status:STATUS.REVIEW,reasons:['SEMANTIC_DUPLICATE_CANDIDATE',...reasons]};
 return reasons.length?{status:STATUS.REVIEW,reasons}:{status:STATUS.CANDIDATE,reasons:['REQUIRES_IMPLEMENTATION_TESTS_AND_OWNER_MAIN_GATE']};
}
