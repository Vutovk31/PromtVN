/** Read-only, deterministic comparison of two validated Prompt VN graph drafts. */
import {validateDraft} from './graph-editor.mjs';
const sorted=a=>a.sort((x,y)=>x.localeCompare(y));
export function compareRoutes(baseline,candidate){
 const left=validateDraft(baseline),right=validateDraft(candidate);
 if(left||right)return {ok:false,code:'INVALID_GRAPH',baselineError:left,candidateError:right};
 const nodes=g=>new Map(g.nodes.map(n=>[n.id,n]));
 const edges=g=>new Map(g.edges.map(e=>[e.id,e]));
 const a=nodes(baseline),b=nodes(candidate),ae=edges(baseline),be=edges(candidate);
 const addedNodes=sorted([...b.keys()].filter(id=>!a.has(id)));
 const removedNodes=sorted([...a.keys()].filter(id=>!b.has(id)));
 const movedNodes=sorted([...b.keys()].filter(id=>a.has(id)&&(a.get(id).x!==b.get(id).x||a.get(id).y!==b.get(id).y)));
 const edgeKey=e=>e.source+' → '+e.target;
 const aPairs=new Set([...ae.values()].map(edgeKey)),bPairs=new Set([...be.values()].map(edgeKey));
 const addedEdges=sorted([...bPairs].filter(e=>!aPairs.has(e)));
 const removedEdges=sorted([...aPairs].filter(e=>!bPairs.has(e)));
 const mandatory=['G1','G2','G3','G4','G5'];
 const gateChanges=mandatory.filter(id=>addedEdges.some(e=>e.startsWith(id+' → ')||e.endsWith(' → '+id))||removedEdges.some(e=>e.startsWith(id+' → ')||e.endsWith(' → '+id)));
 return {ok:true,readOnly:true,addedNodes,removedNodes,movedNodes,addedEdges,removedEdges,gateChanges,cost:{baseline:{nodes:a.size,edges:aPairs.size},candidate:{nodes:b.size,edges:bPairs.size},delta:{nodes:b.size-a.size,edges:bPairs.size-aPairs.size}}};
}
