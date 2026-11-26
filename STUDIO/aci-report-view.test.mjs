import assert from 'node:assert/strict';
import {projectACIReport,MAX_REPORT_BYTES} from './aci-report-view.mjs';
const report={schema:'promptvn.aci.preflight.v1',alignment:'MATCHED',errors:[],authority:'NOT_GRANTED',
 acceptance:'NOT_VERIFIED',evidence_integrity:'NOT_RUN',requirement_results:[{requirement_id:'REQ-001',
 mandatory:true,in_scope:true,observed_status:'NOT_RUN',review_status:'UNKNOWN',acceptance:'NOT_VERIFIED'}]};
const run=r=>projectACIReport(JSON.stringify(r));
const baseline=run(report);assert.equal(baseline.ok,true);assert.equal(baseline.methods.length,11);
assert.equal(baseline.methods.filter(x=>x.status==='REPORTED_PROJECTION').length,2);
assert.equal(baseline.trust,'IMPORTED_UNVERIFIED');
assert.equal(run({...report,authority:'GRANTED'}).ok,false);
assert.equal(run({...report,errors:['FAIL']}).ok,false);
assert.equal(run({...report,requirement_results:[...report.requirement_results,...report.requirement_results]}).ok,false);
assert.equal(run({...report,requirement_results:[{...report.requirement_results[0],requirement_id:'<img>'}]}).ok,false);
assert.equal(run({...report,method_projection:{authority:'GRANTED',acceptance:'NOT_VERIFIED'}}).ok,false);
const p=run({...report,method_projection:{authority:'NOT_GRANTED',acceptance:'NOT_VERIFIED',secret:'untrusted text'}});
assert.equal(p.methods.find(x=>x.method==='IMR').status,'REPORTED_PROJECTION');
assert.ok(!JSON.stringify(p).includes('untrusted text'));
assert.equal(projectACIReport('{').code,'INVALID_JSON');
assert.equal(projectACIReport(' '.repeat(MAX_REPORT_BYTES+1)).code,'INVALID_SIZE');
console.log('PASS ACI report view: bounded untrusted import, 11 method rows, negative authority/schema and no payload echo');
