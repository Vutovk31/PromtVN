import {strict as assert} from 'node:assert';
import {applyGraphChange} from './collaboration-core.mjs';
const graph={workspaceId:'w1',documentId:'d1',version:4,nodes:[{id:'S0',x:1,y:2}],edges:[]};
const req={workspaceId:'w1',documentId:'d1',expectedVersion:4,actorId:'alice',role:'editor',operation:{type:'move_node',nodeId:'S0',x:3,y:5}};
const auth={actorId:'alice',workspaceId:'w1',role:'editor'};
const change=(g,r,a=auth)=>applyGraphChange(g,r,a);
assert.equal(change(graph,req,null).code,'FORBIDDEN');
assert.equal(change(graph,req,{...auth,role:'viewer'}).code,'FORBIDDEN');
assert.equal(change(graph,req,{...auth,actorId:'mallory'}).code,'FORBIDDEN');
assert.equal(change(graph,{...req,role:'owner'},null).code,'FORBIDDEN');
const ok=change(graph,req);assert.equal(ok.ok,true);assert.equal(ok.graph.version,5);assert.equal(ok.graph.nodes[0].x,3);assert.equal(graph.nodes[0].x,1);
assert.equal(change(ok.graph,req).code,'VERSION_CONFLICT');
assert.equal(change(graph,{...req,workspaceId:'w2'}).code,'SCOPE_MISMATCH');
assert.equal(change(graph,{...req,role:'viewer'}).ok,true); // client role is ignored; trusted auth governs
assert.equal(change(graph,{...req,operation:{type:'move_node',nodeId:'S0',x:Infinity,y:5}}).code,'INVALID_OPERATION');
assert.equal(change(graph,{...req,operation:{type:'delete_gate',nodeId:'G1'}}).code,'INVALID_OPERATION');
assert.equal(change(graph,{...req,actorId:'../evil'}).code,'INVALID_ACTOR');
assert.equal(change(graph,{...req,operation:{type:'move_node',nodeId:'missing',x:1,y:2}}).code,'NODE_NOT_FOUND');
console.log('PASS 12/12 collaboration-core unit assertions');
