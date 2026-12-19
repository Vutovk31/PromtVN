import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {buildProjectPlan} from './project-plan.mjs';
import {previewOperation} from './execution-preview.mjs';

// PV-04-001: reproducible First Win, deliberately no external execution.
export function firstWin(input) {
  const plan=buildProjectPlan(input);
  if(!plan.ok)return {ok:false,code:plan.code,missing:plan.missing??[],mode:'SIMULATION_ONLY'};
  return {ok:true,schema:'promptvn.first-win.v1',mode:'SIMULATION_ONLY',status:'PLAN_ONLY_NOT_EXECUTED',firstWin:'A validated, ordered project plan with provenance-safe execution disclosure',preview:previewOperation({operation:'local.plan.simulate'}),plan};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  try {
    const raw=readFileSync(0,'utf8');
    if(Buffer.byteLength(raw,'utf8')>65536)throw new Error('INPUT_TOO_LARGE');
    const result=firstWin(JSON.parse(raw));
    process.stdout.write(JSON.stringify(result,null,2)+'\n');
    if(!result.ok)process.exitCode=2;
  }catch(e){
    process.stderr.write(JSON.stringify({ok:false,code:e.message==='INPUT_TOO_LARGE'?'INPUT_TOO_LARGE':'INVALID_JSON'})+'\n');
    process.exitCode=2;
  }
}
