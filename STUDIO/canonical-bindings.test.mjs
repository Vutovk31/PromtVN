// Verify independently pinned UI and normative sources. No execution or authority.
import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const root=new URL('../',import.meta.url);
const read=p=>readFileSync(new URL(p,root));
const json=p=>JSON.parse(read(p).toString('utf8'));
const git=(...args)=>execFileSync('git',args,{cwd:fileURLToPath(root),encoding:'buffer',maxBuffer:8*1024*1024});
const blob=b=>createHash('sha1').update(Buffer.from('blob '+b.length+'\0')).update(b).digest('hex');
const sha=/^[0-9a-f]{40}$/;
const repo='Vutovk31/PromtVN';
const inv=json('STUDIO/source-inventory.json');
const manifest=json('STUDIO/canonical-bindings.v0.1.json');
const uiPath='STUDIO/PromptVN_Workflow_Studio_v05.html';
const cp='STUDIO/ENGINEERING_CHECKPOINT_01.md';
const ids=[...Array.from({length:12},(_,i)=>'S'+i),...Array.from({length:13},(_,i)=>'M'+(i+1)),...Array.from({length:5},(_,i)=>'G'+(i+1))];
const keys=(o,expected)=>assert.deepEqual(Object.keys(o).sort(),expected.split(' ').sort());
const pinned=(rev,path,hash)=>{
 assert.match(rev,sha);assert.match(hash,sha);
 git('merge-base','--is-ancestor',rev,'HEAD');
 const bytes=git('show',rev+':'+path);
 assert.equal(blob(bytes),hash,'pinned blob mismatch '+path);
 return bytes;
};
const cache=new Map();
const retrieve=(rev,path,hash)=>{const k=JSON.stringify([rev,path,hash]);if(!cache.has(k))cache.set(k,pinned(rev,path,hash));return cache.get(k);};
const gatePrefixes=['- G1: live canonical repo','- G2 Module 11 Google Doc','- G3 Module 12 Google Doc','- G4 Module 13 Google Doc','- G5 Module 08 Google Doc'];
function validate(m,readCurrent=read){
 keys(m,'schema status sourceUi policy nodes');
 assert.equal(m.schema,'promtvn.canonical-bindings/v0.1');
 assert.equal(m.status,'ENGINEERING_CANDIDATE');
 assert.equal(m.policy,manifest.policy);
 keys(m.sourceUi,'path revision blobSha');
 assert.equal(m.sourceUi.path,uiPath);
 const ui=retrieve(m.sourceUi.revision,uiPath,m.sourceUi.blobSha);
 assert.equal(blob(readCurrent(uiPath)),blob(ui),'UI source drift');
 assert.deepEqual(m.nodes.map(n=>n.nodeId),ids);
 assert.deepEqual(inv.nodes.map(n=>n.id),ids);
 for(const [i,n] of m.nodes.entries()){
  keys(n,'nodeId canonicalRepo path revision anchorOrRuleId authorityType sourceStatus lastVerified sourceBlobSha anchorLine ruleText executionStatus localOverridePolicy recoveryEvidence');
  assert.equal(n.executionStatus,'NOT_VERIFIED');
  assert.equal(n.localOverridePolicy,'SEPARATE_LOCAL_ONLY');
  const a=inv.nodes[i];
  if(n.nodeId.startsWith('G')){
   for(const k of ['canonicalRepo','path','revision','anchorOrRuleId','lastVerified','sourceBlobSha','anchorLine','ruleText'])assert.equal(n[k],null);
   assert.equal(n.authorityType,'UNKNOWN');assert.equal(n.sourceStatus,'UNKNOWN');
   const e=n.recoveryEvidence;
   keys(e,'kind path revision blobSha line anchorPrefix');
   assert.equal(e.kind,'SOURCE_RECOVERY_AUDIT_ONLY');assert.equal(e.path,cp);
   assert.equal(e.anchorPrefix,gatePrefixes[i-25]);
   const lines=retrieve(e.revision,cp,e.blobSha).toString('utf8').split('\n');
   assert.ok(Number.isInteger(e.line)&&e.line>0);
   assert.equal(lines.filter(l=>l.startsWith(e.anchorPrefix)).length,1);
   assert.ok(lines[e.line-1]?.startsWith(e.anchorPrefix));
   continue;
  }
  const stage=n.nodeId.startsWith('S'),anchor=a.anchor;
  assert.equal(n.canonicalRepo,repo);
  assert.equal(n.path,stage?'CORE/MASTER_PROTOCOL.md':'FRAMEWORKS/PROJECT_OS_01_13.md');
  assert.equal(n.path,a.source);
  assert.equal(n.sourceBlobSha,inv.sources[n.path]);
  assert.equal(n.sourceStatus,'SOURCE-RECOVERED');
  assert.equal(n.authorityType,stage?'PORTABLE_GUIDANCE':'PROPOSED_CROSSWALK');
  assert.match(n.lastVerified,/^\d{4}-\d{2}-\d{2}$/);
  assert.equal(n.recoveryEvidence,null);
  const original=retrieve(n.revision,n.path,n.sourceBlobSha);
  assert.equal(blob(readCurrent(n.path)),n.sourceBlobSha,'source drift '+n.path);
  const prefix=stage?anchor.number+'. **'+anchor.label+'** —':'| '+String(anchor.number).padStart(2,'0')+' '+anchor.label+' |';
  const label=stage?'## Routine (adaptive, not unconditional bureaucracy) / '+anchor.number+'. **'+anchor.label+'**':'PROJECT OS: mapping 01–13 / '+String(anchor.number).padStart(2,'0')+' '+anchor.label;
  assert.equal(n.anchorOrRuleId,label);
  const lines=original.toString('utf8').split('\n');
  assert.equal(lines.filter(l=>l.startsWith(prefix)).length,1);
  assert.ok(Number.isInteger(n.anchorLine)&&n.anchorLine>0);
  assert.equal(n.ruleText,lines[n.anchorLine-1]);
  assert.ok(n.ruleText.startsWith(prefix));
  if(stage)assert.ok(lines.slice(0,n.anchorLine-1).includes('## Routine (adaptive, not unconditional bureaucracy)'));
  else assert.equal(lines[0],'# PROJECT OS: mapping 01–13 (proposed crosswalk)');
 }
}
validate(manifest);
const snapshotPrefix='const lookupCanonicalBinding=makeBindingLookup(';
function validateSnapshot(bytes){
 const lines=bytes.toString('utf8').split('\n').filter(line=>line.startsWith(snapshotPrefix));
 assert.equal(lines.length,1);
 assert.ok(lines[0].endsWith(');'));
 assert.deepEqual(JSON.parse(lines[0].slice(snapshotPrefix.length,-2)),
  {schema:manifest.schema,nodes:manifest.nodes});
}
validateSnapshot(read(uiPath));
assert.throws(()=>validateSnapshot(Buffer.from(read(uiPath).toString().replace(
 snapshotPrefix+'{"schema"',snapshotPrefix+'{"status":"VERIFIED","schema"'))));
console.log('PASS embedded snapshot equality and rejection of added authority');
const uiText=read(uiPath).toString('utf8');
const lookupStart=uiText.indexOf('function makeBindingLookup(manifest){');
const lookupEnd=uiText.indexOf(snapshotPrefix,lookupStart);
assert.ok(lookupStart>=0&&lookupEnd>lookupStart);
const makeLookup=runInNewContext(uiText.slice(lookupStart,lookupEnd)+';makeBindingLookup');
assert.equal(makeLookup(manifest)('S0').executionStatus,'NOT_VERIFIED');
for(const [label,change] of [
 ['execution promotion',m=>m.nodes[0].executionStatus='VERIFIED'],
 ['gate promotion',m=>m.nodes[25].authorityType='PORTABLE_GUIDANCE'],
 ['duplicate',m=>m.nodes[1].nodeId='S0'],
 ['missing node',m=>m.nodes.pop()],
 ['foreign repository',m=>m.nodes[0].canonicalRepo='other/project']
]){
 const candidate=structuredClone(manifest);
 change(candidate);
 const resolve=makeLookup(candidate);
 for(const id of ids)assert.equal(resolve(id),null,label+' '+id);
}
console.log('PASS browser lookup rejects five invalid snapshots without partial authority');


const bad=(label,change)=>{const m=structuredClone(manifest);change(m);assert.throws(()=>validate(m),label);console.log('PASS negative '+label);};
bad('schema',m=>m.schema='wrong');
bad('missing node',m=>m.nodes.pop());
bad('duplicate node',m=>m.nodes[1].nodeId='S0');
bad('unknown field',m=>m.nodes[0].approved=true);
bad('mutable revision',m=>m.sourceUi.revision='main');
bad('wrong revision',m=>m.sourceUi.revision='0'.repeat(40));
bad('wrong UI blob',m=>m.sourceUi.blobSha='0'.repeat(40));
bad('wrong normative revision',m=>m.nodes[0].revision='0'.repeat(40));
bad('wrong blob',m=>m.nodes[0].sourceBlobSha='0'.repeat(40));
bad('wrong source path',m=>m.nodes[0].path='../CORE/MASTER_PROTOCOL.md');
bad('wrong anchor',m=>m.nodes[0].anchorOrRuleId='wrong');
bad('wrong line',m=>m.nodes[0].anchorLine++);
bad('tampered text',m=>m.nodes[0].ruleText+=' edited');
bad('crosswalk promotion',m=>m.nodes[12].authorityType='PORTABLE_GUIDANCE');
bad('gate promotion',m=>m.nodes[25].authorityType='PORTABLE_GUIDANCE');
bad('gate binding injection',m=>m.nodes[25].path='CORE/ROUTER.md');
bad('execution promotion',m=>m.nodes[0].executionStatus='VERIFIED');
bad('local override promotion',m=>m.nodes[0].localOverridePolicy='CANON');
bad('gate provenance wrong anchor',m=>m.nodes[26].recoveryEvidence.line++);
bad('gate provenance promotion',m=>m.nodes[26].recoveryEvidence.kind='CANON');
for(const p of [uiPath,'CORE/MASTER_PROTOCOL.md','FRAMEWORKS/PROJECT_OS_01_13.md']){
 assert.throws(()=>validate(manifest,x=>x===p?Buffer.concat([read(x),Buffer.from('\nDRIFT')]):read(x)));
 console.log('PASS negative drift '+p);
}
console.log('PASS CB-P0.1: 30 IDs; 12 PORTABLE_GUIDANCE, 13 PROPOSED_CROSSWALK, 5 UNKNOWN; 25 exact texts; 23 manifest and drift negative cases; execution NOT_VERIFIED');
