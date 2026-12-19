/** Pure local GAP register. No server authorization or verified evidence. */
const STATES=new Set(['UNKNOWN','GAP','BLOCKER','RESOLVED']);
const ID=/^[A-Za-z0-9_-]{1,64}$/;
const copy=x=>JSON.parse(JSON.stringify(x));
const txt=x=>typeof x==='string'&&x.trim().length>0&&x.length<=1000;
const url=x=>{try{const u=new URL(x);return u.protocol==='https:'&&!!u.hostname&&!u.username&&!u.password}catch{return false}};
export function validateGapRegister(r){
 if(!r||r.schema!=='promptvn.gap-register.v1'||!Array.isArray(r.items)||r.items.length>500)return 'INVALID_REGISTER';
 const ids=new Set();
 for(const item of r.items){
  if(!item||typeof item!=='object'||!ID.test(item.id??'')||ids.has(item.id)||!STATES.has(item.status)||!txt(item.summary))return 'INVALID_ITEM';
  ids.add(item.id);
  if(!Array.isArray(item.history)||!item.history.length||item.history.length>100)return 'INVALID_HISTORY';
  let last='';
  for(const e of item.history){
   if(!e||!STATES.has(e.status)||!txt(e.owner)||!txt(e.reason)||!url(e.provenance)||typeof e.at!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(e.at)||Number.isNaN(Date.parse(e.at))||(last&&e.at<last))return 'INVALID_HISTORY';
   last=e.at;
  }
  if(item.history.at(-1).status!==item.status)return 'STATUS_HISTORY_MISMATCH';
 }
 return null;
}
export function createGapRegister(initial={schema:'promptvn.gap-register.v1',items:[]}){
 const invalid=validateGapRegister(initial);if(invalid)throw Error(invalid);
 let current=copy(initial);const snapshot=()=>copy(current);
 const commit=next=>{const err=validateGapRegister(next);if(err)return {ok:false,code:err};current=next;return {ok:true,register:snapshot()}};
 return Object.freeze({snapshot,apply(op){
  if(!op||typeof op!=='object'||Array.isArray(op))return {ok:false,code:'INVALID_OPERATION'};
  const next=snapshot();
  if(op.type==='create'){
   if(!ID.test(op.id??'')||next.items.some(x=>x.id===op.id))return {ok:false,code:'DUPLICATE_OR_INVALID_ID'};
   next.items.push({id:op.id,summary:op.summary,status:'UNKNOWN',history:[{status:'UNKNOWN',owner:op.owner,reason:op.reason,provenance:op.provenance,at:op.at}]});
  }else if(op.type==='transition'){
   const item=next.items.find(x=>x.id===op.id);if(!item)return {ok:false,code:'ITEM_NOT_FOUND'};
   if(!STATES.has(op.status)||op.status===item.status)return {ok:false,code:'INVALID_TRANSITION'};
   if(item.status==='UNKNOWN'&&op.status==='RESOLVED')return {ok:false,code:'UNKNOWN_CANNOT_AUTO_RESOLVE'};
   item.status=op.status;item.history.push({status:op.status,owner:op.owner,reason:op.reason,provenance:op.provenance,at:op.at});
  }else return {ok:false,code:'INVALID_OPERATION'};
  return commit(next);
 },exportJSON:()=>JSON.stringify(current,null,2),importJSON(text){
  if(typeof text!=='string'||text.length>200000)return {ok:false,code:'INVALID_IMPORT'};
  let next;try{next=JSON.parse(text)}catch{return {ok:false,code:'INVALID_JSON'}}
  return commit(next);
 }});
}
