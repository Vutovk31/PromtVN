import {strict as assert} from 'node:assert';
import {projectTimeline} from './engineering-timeline.mjs';
const base={project:'Demo',observed_at:'2026-11-20T12:00:00+03:00',source:{checkpoint:'STUDIO/ENGINEERING_CHECKPOINT_01.md',revision:'UNKNOWN'},slots:[{id:'H01',planned_at:'2026-11-20T11:00:00+03:00',specialty:'QA',objective:'Run tests',state:'PLANNED',tests:'NOT_RUN',evidence:[],blocker:null}]};
const copy=x=>JSON.parse(JSON.stringify(x));
const p=projectTimeline(base);
assert.equal(p.json.slots[0].state,'PLANNED');
assert.match(p.markdown,/PLANNED/);
assert.equal(p.json.source.revision,'UNKNOWN');
assert.throws(()=>projectTimeline({...base,slots:[{...base.slots[0],state:'VERIFIED'}]}),/UNVERIFIED_COMPLETION/);
assert.throws(()=>projectTimeline({...base,slots:[base.slots[0],base.slots[0]]}),/INVALID_TIMELINE_SLOT/);
assert.throws(()=>projectTimeline({...base,slots:[{...base.slots[0],state:'GAP'}]}),/INVALID_TIMELINE_SLOT/);
assert.throws(()=>projectTimeline({...base,slots:[{...base.slots[0],evidence:['javascript:alert(1)']}]}),/INVALID_TIMELINE_SLOT/);
const verified=copy(base);verified.slots[0].state='VERIFIED';verified.slots[0].tests='PASS';verified.slots[0].evidence=['https://example.org/test-run'];assert.equal(projectTimeline(verified).json.slots[0].state,'VERIFIED');
assert.equal(base.slots[0].state,'PLANNED');
assert.throws(()=>projectTimeline({...base,observed_at:'yesterday'}),/INVALID_TIMELINE_INPUT/);
console.log('PASS 10/10 timeline assertions');

const recovery={blocker_id:'B1',severity:'P0',category:'ACCESS',status:'WAITING_USER',recovery_attempts:0,resume_condition:'Owner grants authorized access',owner_action:'Confirm permission',next_independent_task:'Local QA'};
const blocked={...base,slots:[{...base.slots[0],state:'BLOCKED',recovery}]};
const before=JSON.stringify(blocked),projected=projectTimeline(blocked);
assert.deepEqual(projected.json.slots[0].recovery,recovery);
assert.match(projected.markdown,/ALBR.*заявленные/);
assert.match(projected.markdown,/Local QA/);
assert.equal(JSON.stringify(blocked),before);
assert.ok(Object.isFrozen(projected.json.slots[0].recovery));
assert.equal(projectTimeline(base).json.slots[0].recovery,undefined);
for(const change of [{category:'INVALID'},{severity:'P9'},{status:'UNKNOWN'},{recovery_attempts:3},{resume_condition:''},{owner_action:42},{blocker_id:'bad id'}]){
 assert.throws(()=>projectTimeline({...blocked,slots:[{...blocked.slots[0],recovery:{...recovery,...change}}]}),/INVALID_RECOVERY/);
}
assert.throws(()=>projectTimeline({...blocked,slots:[{...blocked.slots[0],state:'VERIFIED',tests:'PASS',evidence:['https://example.org/test']}]}),/UNRESOLVED_RECOVERY_REQUIRES_BLOCKED/);
const resolved={...blocked,slots:[{...blocked.slots[0],state:'READY',recovery:{...recovery,status:'RESOLVED'}}]};
assert.equal(projectTimeline(resolved).json.slots[0].state,'READY');
console.log('PASS ALBR timeline: read-only projection, legacy compatibility, negative validation and unresolved-blocker guard');
