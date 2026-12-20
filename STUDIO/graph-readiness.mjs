/** Fail-closed preflight only. Does NOT execute a workflow or grant authorization. */
import {validateDraft} from './graph-editor.mjs';
const REQUIRED=['G1','G2','G3','G4','G5'];
const VALID_ID=/^[A-Za-z0-9_-]{1,64}$/;
function isValidEvidenceUrl(value){
 if(typeof value!=='string'||value.length>2048)return false;
 try {const url=new URL(value);return url.protocol==='https:'&&Boolean(url.hostname)&&!url.username&&!url.password&&!url.hash;}catch{return false}
}
export function assessGraphReadiness(graph, evidence={}){
 const invalid=validateDraft(graph);
 if(invalid)return {ready:false,code:invalid,missing:[]};
 if(!evidence||typeof evidence!=='object'||Array.isArray(evidence))return {ready:false,code:'INVALID_EVIDENCE',missing:REQUIRED};
 const ids=new Set(graph.nodes.map(n=>n.id));
 if(!ids.has('S0')||!ids.has('S11'))return {ready:false,code:'MISSING_ENDPOINT',missing:[]};
 const adj=new Map(graph.nodes.map(n=>[n.id,[]]));
 for(const e of graph.edges)adj.get(e.source).push(e.target);
 // State includes how many mandatory gates have been visited in order.
 const q=[['S0',0]],seen=new Set(['S0|0']);
 let bypass=false;
 for(let i=0;i<q.length;i++){
  const [id,index]=q[i];
  if(id==='S11'){if(index!==REQUIRED.length)bypass=true;continue}
  for(const next of adj.get(id)){
   let j=index;
   if(REQUIRED.includes(next)){
    if(next!==REQUIRED[index])return {ready:false,code:'GATE_ORDER',missing:REQUIRED.slice(index)};
    j++;
   }
   const key=next+'|'+j;
   if(!seen.has(key)){seen.add(key);q.push([next,j])}
  }
 }
 if(bypass)return {ready:false,code:'GATE_BYPASS',missing:REQUIRED};
 if(!seen.has('S11|5'))return {ready:false,code:'NO_COMPLETE_ROUTE',missing:REQUIRED};
 const missing=[];
 for(const gate of REQUIRED){
  const item=evidence[gate];
  if(!item||item.approved!==true||typeof item.authority!=='string'||!VALID_ID.test(item.authority)||typeof item.evidence_url!=='string'||!isValidEvidenceUrl(item.evidence_url))missing.push(gate);
 }
 return missing.length?{ready:false,code:'MISSING_APPROVAL_EVIDENCE',missing}:{ready:true,code:'PREFLIGHT_ONLY',missing:[]};
}
