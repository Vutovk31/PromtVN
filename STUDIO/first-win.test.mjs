import {strict as assert} from 'node:assert';
import {spawnSync} from 'node:child_process';
import {copyFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {firstWin} from './first-win.mjs';
import {SCOPE_FLAGS} from './project-plan.mjs';
const scope=Object.fromEntries(SCOPE_FLAGS.map(([k])=>[k,false]));
const input={description:'Audit repository documentation without writes',scope,domains:['engineering']};
const result=firstWin(input);
assert.equal(result.ok,true);
assert.equal(result.mode,'SIMULATION_ONLY');
assert.equal(result.status,'PLAN_ONLY_NOT_EXECUTED');
assert.equal(result.plan.route.level,'SHORT');
assert.equal(result.preview.operation,'local.plan.simulate');
assert.equal(result.preview.status,'PREVIEW_ONLY');
assert.equal(result.preview.mode,'SIMULATION_ONLY');
assert.equal(result.preview.executed,false);
assert.equal(result.preview.realExecutionAttempted,false);
assert.equal(result.preview.receipt,'NONE');
assert.equal(result.plan.stages.at(-1).id,'S11');
assert.ok(result.plan.skills.every(s=>s.status==='SUGGESTED_NOT_EXECUTED'));
const cli=spawnSync(process.execPath,['STUDIO/first-win.mjs'],{input:JSON.stringify(input),encoding:'utf8'});
assert.equal(cli.status,0,cli.stderr);
assert.deepEqual(JSON.parse(cli.stdout),result);
const unknown=firstWin({...input,scope:{feature:true}});
assert.equal(unknown.ok,false);
assert.equal(unknown.code,'UNKNOWN_SCOPE');
assert.equal(Object.hasOwn(unknown,'preview'),false,'Invalid plan must not expose a ready preview');
const bad=spawnSync(process.execPath,['STUDIO/first-win.mjs'],{input:'{broken',encoding:'utf8'});
assert.equal(bad.status,2);
assert.equal(JSON.parse(bad.stderr).code,'INVALID_JSON');
// Exercise the actual CLI and all its local dependencies outside the checkout.
const isolated=mkdtempSync(join(tmpdir(),'Prompt VN #1 % '));
try{
 for(const file of ['first-win.mjs','project-plan.mjs','deterministic-router.mjs','execution-preview.mjs','execution-adapter.mjs','execution-capabilities.json'])
  copyFileSync(new URL('./'+file,import.meta.url),join(isolated,file));
 for(const entry of [join(isolated,'first-win.mjs'),'./first-win.mjs']){
  const run=spawnSync(process.execPath,[entry],{cwd:isolated,input:JSON.stringify(input),encoding:'utf8'});
  assert.equal(run.status,0,run.stderr);
  assert.ok(run.stdout.trim(),'CLI must emit a result from a path containing # and %');
  assert.deepEqual(JSON.parse(run.stdout),result);
 }
 const invalid=spawnSync(process.execPath,[join(isolated,'first-win.mjs')],{cwd:isolated,input:'{broken',encoding:'utf8'});
 assert.equal(invalid.status,2);
 assert.equal(JSON.parse(invalid.stderr).code,'INVALID_JSON');
 const imported=spawnSync(process.execPath,['--input-type=module','-e',"import './first-win.mjs'"],{cwd:isolated,input:JSON.stringify(input),encoding:'utf8'});
 assert.equal(imported.status,0,imported.stderr);
 assert.equal(imported.stdout,'','Import must not execute the CLI');
 console.log('PASS PV-04-001 isolated First Win CLI: special paths, relative/absolute invocation, invalid JSON and import side-effect guard');
}finally{rmSync(isolated,{recursive:true,force:true})}
console.log('PASS PV-04-001 deterministic First Win CLI, safe status, unknown scope and invalid JSON');
