#!/usr/bin/env python3
"""Read-only static contract validation of PromtVN portable knowledge pack (stdlib)."""
from pathlib import Path
import json, hashlib, csv, zipfile, re, sys
ROOT=Path(__file__).resolve().parents[1]
errors=[]
def check(ok,desc):
    if not ok: errors.append(desc)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
required=['README.md','AGENTS.md','START_HERE.md','MASTER_CONSOLIDATED.md','CORE/MASTER_PROTOCOL.md','CORE/QUESTION_ENGINE.md','CORE/AUTHORITY_AND_SSOT.md','CORE/MEMORY_AND_CONTINUITY.md','CORE/QUALITY_AND_EVIDENCE.md','CORE/KNOWLEDGE_INGESTION.md','FRAMEWORKS/PROJECT_OS_01_13.md','FRAMEWORKS/DESIGN_CD.md','KNOWLEDGE_SOURCES/SOURCE_MANIFEST.json','EXTERNAL/mattpocock/UPSTREAM_MANIFEST.json']
for f in required:check((ROOT/f).is_file(),'missing '+f)
manifest=json.loads((ROOT/'KNOWLEDGE_SOURCES/SOURCE_MANIFEST.json').read_text(encoding='utf-8'))
for source in manifest['source_copies']:
    if source.get('status')=='COPIED_UNMODIFIED':
        p=ROOT/source['pack_path'];check(p.exists() and sha(p)==source['original_sha256'],'source checksum mismatch: '+source['source'])
        if p.suffix.lower()=='.zip':
            with zipfile.ZipFile(p) as z:check(z.testzip() is None,'source zip CRC: '+source['source'])
upstream=json.loads((ROOT/'EXTERNAL/mattpocock/UPSTREAM_MANIFEST.json').read_text(encoding='utf-8'))
check(upstream['published_skill_count']==27 and upstream['total_skillmd_count']==39,'upstream counts')
check(len(upstream['paths'])==39 and len(set(upstream['paths']))==39,'upstream paths uniqueness')
check(upstream['repo_cloned'] is False,'full clone claim incorrect')
found=list((ROOT/'SKILLS').glob('*/SKILL.md'))
check(len(found)>=15,'too few skills')
for p in found:
    s=p.read_text(encoding='utf-8')
    check(s.startswith('---\n') and '\ndescription:' in s and '\n## Procedure\n' in s,'invalid skill: '+str(p))
q=(ROOT/'QUESTION_BANK/DEEP_DISCOVERY.md').read_text(encoding='utf-8')
check(len(re.findall(r'^- \*\*Q\d{3}\*\*',q,re.M))==100,'question bank count')
with (ROOT/'KNOWLEDGE_SOURCES/FINDINGS.csv').open(encoding='utf-8-sig',newline='') as f:findings=list(csv.DictReader(f))
check(len(findings)>=25,'too few findings')
check(all(x['Evidence tier'] in ('VERIFIED','SOURCE-RECOVERED','PROPOSED','UNVERIFIED','REJECTED') for x in findings),'invalid evidence tier')
checks=json.loads((ROOT/'KNOWLEDGE_SOURCES/FILE_SHA256.json').read_text(encoding='utf-8'))['sha256_by_pack_path']
for path,h in checks.items():
    p=ROOT/path
    check(p.exists() and sha(p)==h,'file manifest mismatch: '+path)
if errors:
    print('FAIL',len(errors));print('\n'.join(errors));sys.exit(1)
print(f'PASS STATIC: {len(found)} Skills, 100 questions, {len(findings)} findings, {len(manifest["source_copies"])} source originals, ZIP CRC and SHA-256 checks.')
print('NOT TESTED: agent outcome, installations, live CI, product code, production, owner acceptance.')
