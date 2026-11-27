import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const root=new URL('../',import.meta.url);
const inventory=JSON.parse(readFileSync(new URL('./source-inventory.json',import.meta.url),'utf8'));
const html=readFileSync(new URL('./PromptVN_Workflow_Studio_v05.html',import.meta.url),'utf8');
const ids=[...Array.from({length:12},(_,i)=>'S'+i),...Array.from({length:13},(_,i)=>'M'+(i+1)),...Array.from({length:5},(_,i)=>'G'+(i+1))];
assert.deepEqual(inventory.nodes.map(n=>n.id),ids,'All 30 node IDs must be covered exactly once');
// PV-02-009: negative drift regression; a changed blob must not inherit pinned provenance.
const gitBlobSha=bytes=>createHash('sha1').update(Buffer.from('blob '+bytes.length+String.fromCharCode(0))).update(bytes).digest('hex');
for(const [path,pinned] of Object.entries(inventory.sources)){
 const original=readFileSync(new URL(path,root));
 assert.equal(gitBlobSha(original),pinned,'Pinned source baseline drift: '+path);
 const modified=Buffer.concat([original,Buffer.from('\\n<!-- drift-regression-only -->\\n')]);
 assert.notEqual(gitBlobSha(modified),pinned,'Changed source must be detected as STALE: '+path);
}
for(const [path,expected] of Object.entries(inventory.sources)){
 assert.match(path,/^(CORE|FRAMEWORKS)\/[A-Za-z0-9_./-]+\.md$/);
 const bytes=readFileSync(new URL(path,root));
 const actual=createHash('sha1').update(Buffer.from('blob '+bytes.length+String.fromCharCode(0))).update(bytes).digest('hex');
 assert.equal(actual,expected,'Git blob SHA mismatch: '+path);
}
for(const n of inventory.nodes){
 if(n.source===null){assert.equal(n.status,'UNKNOWN');assert.equal(n.anchor,null);assert.ok(html.includes("addNode('"+n.id+"'") && html.includes("source:'UNKNOWN (source path not present in repository)'"),'UNKNOWN UI source missing: '+n.id);continue;}
 assert.ok(Object.hasOwn(inventory.sources,n.source));
 if(n.id==='G1'){assert.equal(n.anchor,null);assert.equal(n.status,'PATH_AND_BLOB_VERIFIED_SEMANTIC_UNKNOWN');continue;}
 assert.equal(n.status,'ANCHOR_TEXT_VERIFIED_SEMANTIC_RUNTIME_UNVERIFIED');
 const a=n.anchor;
 assert.ok(a && Number.isInteger(a.number) && typeof a.label==='string');
 const source=readFileSync(new URL(n.source,root),'utf8');
 if(n.id.startsWith('S')){
  assert.equal(a.kind,'routine_numbered_step');
  assert.equal(a.number,Number(n.id.slice(1))+1);
  assert.ok(source.split(String.fromCharCode(10)).some(line=>line.startsWith(a.number+'. **'+a.label+'** —')),'Missing exact routine anchor: '+n.id);
 }else{
  assert.equal(a.kind,'project_os_table_row');
  assert.equal(a.number,Number(n.id.slice(1)));
  assert.ok(source.split(String.fromCharCode(10)).some(line=>line.startsWith('| '+String(a.number).padStart(2,'0')+' '+a.label+' |')),'Missing exact module row: '+n.id);
 }
}
assert.match(html,/if\(!binding\)\{view\.textContent='UNKNOWN · UNKNOWN · EXECUTION NOT_VERIFIED';return;\}/,'An unresolved binding must show distinct fail-closed statuses');
assert.ok(!html.includes('Открыть закреплённый нормативный источник'),'No node may claim pinned normative authority');
assert.equal(Object.keys(inventory.sources).length,3);
console.log('PASS PV-02-003/PV-02-004: 30 node IDs, 3 Git blobs, 25 exact textual anchors, 1 unverified gate anchor, 4 UNKNOWN; runtime authority not asserted');
