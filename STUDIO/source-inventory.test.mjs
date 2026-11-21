import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const root=new URL('../',import.meta.url);
const inventory=JSON.parse(readFileSync(new URL('./source-inventory.json',import.meta.url),'utf8'));
const html=readFileSync(new URL('./PromptVN_Workflow_Studio_v05.html',import.meta.url),'utf8');
const ids=[...Array.from({length:12},(_,i)=>'S'+i),...Array.from({length:13},(_,i)=>'M'+(i+1)),...Array.from({length:5},(_,i)=>'G'+(i+1))];
assert.deepEqual(inventory.nodes.map(n=>n.id),ids,'All 30 node IDs must be covered exactly once');
for(const [path,expected] of Object.entries(inventory.sources)){
 assert.match(path,/^(CORE|FRAMEWORKS)\/[A-Za-z0-9_./-]+\.md$/);
 const bytes=readFileSync(new URL(path,root));
 const actual=createHash('sha1').update(Buffer.from('blob '+bytes.length+String.fromCharCode(0))).update(bytes).digest('hex');
 assert.equal(actual,expected,'Git blob SHA mismatch: '+path);
}
for(const n of inventory.nodes){
 if(n.source===null){assert.equal(n.status,'UNKNOWN');assert.match(html,new RegExp("addNode\\('"+n.id+"'[^;]*source:'UNKNOWN "));}
 else {assert.ok(Object.hasOwn(inventory.sources,n.source));assert.equal(n.status,'PATH_AND_BLOB_VERIFIED_SEMANTIC_UNKNOWN');}
}
assert.equal(Object.keys(inventory.sources).length,3);
console.log('PASS PV-02-003: 30 node IDs, 3 verified Git blob hashes, 4 explicit UNKNOWN; semantic binding not asserted');
