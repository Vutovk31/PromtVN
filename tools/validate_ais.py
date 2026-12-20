#!/usr/bin/env python3
"""Read-only AIS audit of backlog references and schema; no runtime integration."""
import csv
import json
import re
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
backlog=json.loads((ROOT/'EVALUATIONS/AIS_TOP10_IMPROVEMENT_BACKLOG.json').read_text(encoding='utf-8'))
assert backlog['metadata']['canon_published'] is False
items=backlog['items']
assert len(items)==10 and len({x['id'] for x in items})==10
for x in items:
    assert re.fullmatch(r'AIS-\d\d',x['id'])
    for key in ['title','benefit','risk','effort','dependencies','acceptance','sources','rollback','measure','scope','status','architecture']:
        assert x[key],(x['id'],key)
assert all(x['status'] in ['PROPOSED','LOCAL_POC_TESTED'] for x in items)
with (ROOT/'KNOWLEDGE_SOURCES/SKILL_CATALOG.csv').open(encoding='utf-8-sig',newline='') as f:catalog=list(csv.DictReader(f))
skills = {path.parent.name: path.relative_to(ROOT).as_posix()
          for path in (ROOT / 'SKILLS').glob('*/SKILL.md')}
assert len(catalog) == len(skills)
assert {row['Skill']: row['Path'] for row in catalog} == skills
assert (ROOT/'CORE/AIS_IMPROVEMENT_PROTOCOL.md').is_file()
print(f'PASS AIS static: 10 complete change hypotheses; {len(skills)} catalogued skills; publication=false; no external commands run.')
