// Deterministic, dependency-free single-file build. Original Studio remains authoritative.
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve,dirname,basename} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const root=dirname(fileURLToPath(import.meta.url));
const names=new Set(['engineering-timeline.mjs','project-plan.mjs','graph-editor.mjs','route-diff.mjs',
 'graph-readiness.mjs','deterministic-router.mjs','gap-register.mjs','execution-adapter.mjs',
 'execution-preview.mjs','aci-report-view.mjs','execution-capabilities.json']);
export const OUTPUT_NAME='PromptVN_ACI_1.0_Workflow_Studio.html';
export function buildStandalone(sourceRoot,revision){
 if(!/^[a-f0-9]{40}$/.test(revision))throw Error('INVALID_SOURCE_REVISION');
 const read=n=>readFileSync(resolve(sourceRoot,n),'utf8');
 const memo=new Map(),visiting=new Set();
 const data=(mime,content)=>'data:'+mime+';base64,'+Buffer.from(content,'utf8').toString('base64');
 // Only the existing, single-line static import grammar is supported. Fail on unsupported syntax.
 function rewrite(source){
  const out=source.replace(/^([ \t]*import[ \t]+(?:\{[^{}\r\n]+\}|[A-Za-z_$][\w$]*)[ \t]+from[ \t]+)(['"])\.\/([^'"\r\n]+)\2([ \t]*(?:with[ \t]*\{[ \t]*type:[ \t]*['"]json['"][ \t]*\})?[ \t]*;[ \t]*)$/gm,
   (_,prefix,q,name,suffix)=>prefix+JSON.stringify(moduleURL(name))+suffix);
  if(/(?:^|\n)\s*import\s+(?![^\n]*from\s+["']data:)|\bimport\s*\(|\bimport\.meta\b|(?:^|\n)\s*export\s+[^\n]*\bfrom\s+['"]/m.test(out))
   throw Error('UNSUPPORTED_MODULE_IMPORT');
  return out;
 }
 function moduleURL(name){
  if(!names.has(name))throw Error('UNSUPPORTED_DEPENDENCY: '+name);
  if(visiting.has(name))throw Error('DEPENDENCY_CYCLE: '+name);
  if(memo.has(name))return memo.get(name);
  visiting.add(name);
  let source=read(name);
  const json=name.endsWith('.json');
  if(json){
   const p=JSON.parse(source);
   if(p.mode!=='SIMULATION_ONLY'||p.runtime?.executorAvailable!==false||
      p.runtime?.authenticatedBackend!==false||p.runtime?.writeEnabled!==false||
      p.runtime?.realReceiptsAvailable!==false)throw Error('UNSAFE_CAPABILITY_POLICY');
  }else source=rewrite(source);
  const url=data(json?'application/json':'text/javascript',source);
  visiting.delete(name);memo.set(name,url);return url;
 }
 let html=read('PromptVN_Workflow_Studio_v05.html');
 if(/<(?:script|link|iframe|img|audio|video|source)\b[^>]*(?:src|href)\s*=/i.test(html)||
    /@import\s|url\s*\(\s*['"]?https?:/i.test(html))throw Error('UNSUPPORTED_EXTERNAL_ASSET');
 let count=0;
 html=html.replace(/<script type="module">([\s\S]*?)<\/script>/g,(_,source)=>{
  count++;return '<script type="module">\n'+rewrite(source).replace(/<\/script/gi,'<\\/script')+'\n</script>';
 });
 if(count!==5||memo.size!==names.size)throw Error('UNEXPECTED_MODULE_CLOSURE');
 if(!html.includes('</body>'))throw Error('MISSING_BODY');
 html=html.replace('</body>','<p id="standalone-source" style="padding:12px;overflow-wrap:anywhere">Автономная сборка · исходная ревизия '+revision+' · LOCAL BETA / SIMULATION_ONLY</p>\n</body>');
 return {html,moduleCount:memo.size,scriptCount:count,sha256:createHash('sha256').update(html).digest('hex')};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const output=resolve(process.argv[2]||OUTPUT_NAME);
 if(basename(output)!==OUTPUT_NAME)throw Error('USE_CANONICAL_OUTPUT_NAME');
 const revision=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
 const result=buildStandalone(root,revision);
 writeFileSync(output,result.html,{flag:'wx'});
 console.log('SOURCE_SHA='+revision+'\nMODULES='+result.moduleCount+'\nSHA256='+result.sha256+'\nOUTPUT='+output);
}
