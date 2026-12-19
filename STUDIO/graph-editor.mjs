/** Local graph draft operations. No I/O, authorization, gate execution, or backend. */
const ID=/^[A-Za-z0-9_-]{1,64}$/;
const validId=x=>typeof x==='string'&&ID.test(x);
const copy=x=>JSON.parse(JSON.stringify(x));
const gates=['G1','G2','G3','G4','G5'];
export function validateDraft(g){
 if(!g||g.schema!=='promptvn.graph-draft.v1'||!Array.isArray(g.nodes)||!Array.isArray(g.edges)||g.nodes.length>500||g.edges.length>3000)return 'INVALID_GRAPH';
 const ids=new Set();
 for(const n of g.nodes){if(!n||!validId(n.id)||ids.has(n.id)||!Number.isFinite(n.x)||!Number.isFinite(n.y)||n.x<0||n.y<0||n.x>100000||n.y>100000)return 'INVALID_NODE';ids.add(n.id)}
 if(gates.some(id=>!ids.has(id)))return 'MISSING_GATE';
 const edgeIds=new Set(),pairs=new Set(),out=new Map(g.nodes.map(n=>[n.id,[]])),degree=new Map(g.nodes.map(n=>[n.id,0]));
 for(const e of g.edges){if(!e||!validId(e.id)||edgeIds.has(e.id)||!ids.has(e.source)||!ids.has(e.target)||e.source===e.target)return 'INVALID_EDGE';edgeIds.add(e.id);const pair=e.source+'|'+e.target;if(pairs.has(pair))return 'DUPLICATE_EDGE';pairs.add(pair);out.get(e.source).push(e.target);degree.set(e.target,degree.get(e.target)+1)}
 const q=g.nodes.filter(n=>degree.get(n.id)===0).map(n=>n.id);let processed=0;
 for(let i=0;i<q.length;i++){processed++;for(const t of out.get(q[i])){degree.set(t,degree.get(t)-1);if(degree.get(t)===0)q.push(t)}}
 return processed===g.nodes.length?null:'GRAPH_CYCLE';
}
export function createEditor(initial){
 const err=validateDraft(initial);if(err)throw Error(err);
 let current=copy(initial),undo=[],redo=[];
 const snapshot=()=>copy(current);
 const commit=next=>{const problem=validateDraft(next);if(problem)return {ok:false,code:problem};undo.push(current);if(undo.length>100)undo.shift();current=next;redo=[];return {ok:true,graph:snapshot()}};
 return Object.freeze({snapshot,apply(op){
  if(!op||typeof op.type!=='string')return {ok:false,code:'INVALID_OPERATION'};
  const next=snapshot();
  if(op.type==='connect'){if(!validId(op.id)||!validId(op.source)||!validId(op.target))return {ok:false,code:'INVALID_OPERATION'};next.edges.push({id:op.id,source:op.source,target:op.target})}
  else if(op.type==='disconnect'){const i=next.edges.findIndex(e=>e.id===op.id);if(i<0)return {ok:false,code:'EDGE_NOT_FOUND'};next.edges.splice(i,1)}
  else if(op.type==='move_node'){const n=next.nodes.find(n=>n.id===op.id);if(!n)return {ok:false,code:'NODE_NOT_FOUND'};n.x=op.x;n.y=op.y}
  else if(op.type==='reorder'){if(!Array.isArray(op.ids)||op.ids.length!==next.nodes.length||new Set(op.ids).size!==next.nodes.length||op.ids.some(id=>!next.nodes.some(n=>n.id===id)))return {ok:false,code:'INVALID_ORDER'};const order=new Map(op.ids.map((id,i)=>[id,i]));if(next.edges.some(e=>order.get(e.source)>=order.get(e.target)))return {ok:false,code:'ORDER_CONFLICT'};next.nodes.sort((a,b)=>order.get(a.id)-order.get(b.id))}
  else return {ok:false,code:'INVALID_OPERATION'};
  return commit(next)
 },undo(){if(!undo.length)return {ok:false,code:'NOTHING_TO_UNDO'};redo.push(current);current=undo.pop();return {ok:true,graph:snapshot()}},redo(){if(!redo.length)return {ok:false,code:'NOTHING_TO_REDO'};undo.push(current);current=redo.pop();return {ok:true,graph:snapshot()}},exportJSON(){return JSON.stringify(current,null,2)},importJSON(text){if(typeof text!=='string'||text.length>200000)return {ok:false,code:'INVALID_IMPORT'};let parsed;try{parsed=JSON.parse(text)}catch{return {ok:false,code:'INVALID_JSON'}}return commit(parsed)}})
}
