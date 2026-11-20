/** Prompt VN collaboration primitive (not a server). Pure, fail-closed, no I/O. */
export function applyGraphChange(current, request, authorization) {
  if (!current || !Number.isSafeInteger(current.version) || current.version < 0 || !Array.isArray(current.nodes) || !Array.isArray(current.edges)) throw new Error('INVALID_GRAPH');
  if (!request || !Number.isSafeInteger(request.expectedVersion) || request.expectedVersion !== current.version) return {ok:false, code:'VERSION_CONFLICT', currentVersion:current.version};
  if (typeof request.actorId !== 'string' || !/^[a-zA-Z0-9_-]{1,64}$/.test(request.actorId)) return {ok:false, code:'INVALID_ACTOR'};
  if (request.workspaceId !== current.workspaceId || request.documentId !== current.documentId) return {ok:false, code:'SCOPE_MISMATCH'};
  // Authorization must be supplied by a trusted server-side caller, never by request.role.
  if (!authorization || authorization.actorId !== request.actorId || authorization.workspaceId !== current.workspaceId || authorization.documentId !== current.documentId || (authorization.role !== 'owner' && authorization.role !== 'editor')) return {ok:false, code:'FORBIDDEN'};
  // Increment must remain exactly representable for optimistic concurrency.
  if (current.version === Number.MAX_SAFE_INTEGER) return {ok:false,code:'VERSION_EXHAUSTED',currentVersion:current.version};
  const op=request.operation;
  if (!op || op.type !== 'move_node' || typeof op.nodeId !== 'string' || !Number.isFinite(op.x) || !Number.isFinite(op.y) || op.x < 0 || op.y < 0 || op.x > 100000 || op.y > 100000) return {ok:false,code:'INVALID_OPERATION'};
  // Ambiguous identifiers must not select an arbitrary node in a shared document.
  if (current.nodes.some(n=>!n || typeof n.id!=='string' || !/^[a-zA-Z0-9_-]{1,64}$/.test(n.id)) || new Set(current.nodes.map(n=>n.id)).size !== current.nodes.length) return {ok:false,code:'INVALID_GRAPH_IDS'};
  // Validate edge references before applying changes; never preserve dangling or ambiguous links.
  const nodeIds=new Set(current.nodes.map(n=>n.id));
  if (current.edges.some(e=>!e || typeof e.id!=='string' || !/^[a-zA-Z0-9_-]{1,64}$/.test(e.id) || typeof e.source!=='string' || typeof e.target!=='string' || !nodeIds.has(e.source) || !nodeIds.has(e.target)) || new Set(current.edges.map(e=>e.id)).size!==current.edges.length) return {ok:false,code:'INVALID_GRAPH_EDGES'};
  // Existing graph must be a DAG. Self-loops and indirect cycles are invalid even for a move.
  const adjacency=new Map(current.nodes.map(n=>[n.id,[]]));
  for (const edge of current.edges) adjacency.get(edge.source).push(edge.target);
  const visiting=new Set(),visited=new Set();
  function hasCycle(id) {
    if (visiting.has(id)) return true;
    if (visited.has(id)) return false;
    visiting.add(id);
    for (const target of adjacency.get(id)) if (hasCycle(target)) return true;
    visiting.delete(id); visited.add(id); return false;
  }
  if (current.nodes.some(n=>hasCycle(n.id))) return {ok:false,code:'GRAPH_CYCLE'};
  const idx=current.nodes.findIndex(n=>n.id===op.nodeId);
  if (idx<0) return {ok:false,code:'NODE_NOT_FOUND'};
  const nodes=current.nodes.map((n,i)=>i===idx?{...n,x:op.x,y:op.y}:n);
  return {ok:true,graph:{...current,version:current.version+1,nodes},event:{type:'node_moved',workspaceId:current.workspaceId,documentId:current.documentId,actorId:request.actorId,fromVersion:current.version,toVersion:current.version+1,nodeId:op.nodeId}};
}
