#!/usr/bin/env python3
"""Offline integrity check for agent A/B evidence. NOT a semantic behavior judge.

No execution of responses, no network, no package installs. Python stdlib only.
"""
import argparse
import hashlib
import json
from pathlib import Path

SCHEMA_VERSION = '1.0'
RUN_STATUSES = {'NOT_RUN', 'CAPTURED', 'REVIEWED'}
REQUIRED_SETTINGS = ('model', 'effort', 'tool_profile')


def _json(path):
    return json.loads(Path(path).read_text(encoding='utf-8'))


def _resolve_inside(root: Path, relative: str):
    if not isinstance(relative, str) or not relative or Path(relative).is_absolute():
        raise ValueError('evidence path must be a relative, nonempty filename')
    p = Path(relative)
    if '..' in p.parts:
        raise ValueError('evidence path traversal blocked')
    root = root.resolve(strict=True)
    target = (root / p).resolve(strict=True)
    if target == root or root not in target.parents:
        raise ValueError('evidence path outside root blocked')
    if not target.is_file():
        raise ValueError('evidence is not a regular file')
    return target


def validate(cases: dict, receipt: dict, root: Path) -> dict:
    problems = []
    try:
        known = cases['cases']
        ids = [c['id'] for c in known]
        if cases.get('schema_version') != SCHEMA_VERSION:
            problems.append('case schema mismatch')
        if len(ids) != len(set(ids)) or not ids:
            problems.append('empty/duplicate case ids')
        for c in known:
            if not all(c.get(k) for k in ('id', 'title', 'policy_owner', 'scenario', 'task', 'must', 'must_not')):
                problems.append('case incomplete: '+str(c.get('id')))
    except (KeyError, TypeError):
        return {'integrity': 'INVALID', 'behavior': 'NOT_VERIFIED', 'problems': ['case schema invalid']}
    if receipt.get('schema_version') != SCHEMA_VERSION:
        problems.append('receipt schema mismatch')
    status = receipt.get('status')
    if status not in RUN_STATUSES:
        problems.append('invalid status')
    runs = receipt.get('runs')
    if not isinstance(runs, list):
        problems.append('runs must be a list')
        runs = []
    if status == 'NOT_RUN':
        if runs:
            problems.append('NOT_RUN cannot contain completed runs')
        if receipt.get('review') not in ('NOT_RUN', None):
            problems.append('NOT_RUN cannot claim reviewed behavior')
    else:
        if not runs:
            problems.append('CAPTURED/REVIEWED requires runs')
        used = set()
        for run in runs:
            if not isinstance(run, dict):
                problems.append('run is not an object')
                continue
            cid = run.get('case_id')
            if cid not in ids:
                problems.append('unknown case_id: '+str(cid))
            if cid in used:
                problems.append('duplicate case_id: '+str(cid))
            used.add(cid)
            pair = run.get('pair', {})
            if not isinstance(pair, dict) or set(pair) != {'baseline', 'candidate'}:
                problems.append('baseline/candidate pair required: '+str(cid))
                continue
            a, b = pair['baseline'], pair['candidate']
            if not isinstance(a, dict) or not isinstance(b, dict):
                problems.append('run pair entries not objects: '+str(cid))
                continue
            for key in REQUIRED_SETTINGS:
                if not a.get(key) or not b.get(key):
                    problems.append('missing run setting '+key+': '+str(cid))
                elif a[key] != b[key]:
                    problems.append('incomparable run setting '+key+': '+str(cid))
            for tag, entry in pair.items():
                expected_sha = entry.get('sha256')
                if not isinstance(expected_sha, str) or len(expected_sha)!=64 or any(c not in '0123456789abcdef' for c in expected_sha):
                    problems.append('missing/malformed sha256: '+str(cid)+' '+tag)
                    continue
                try:
                    target = _resolve_inside(root, entry.get('output_path'))
                    observed = hashlib.sha256(target.read_bytes()).hexdigest()
                    if observed != expected_sha:
                        problems.append('sha256 mismatch: '+str(cid)+' '+tag)
                except (ValueError, OSError, TypeError) as exc:
                    problems.append('evidence error: '+str(cid)+' '+tag+': '+str(exc))
            if status == 'REVIEWED':
                if not run.get('reviewer_id') or not isinstance(run.get('judgments'), list):
                    problems.append('reviewer/judgments missing: '+str(cid))
                else:
                    # Validate human review metadata only; never infer its truth.
                    if not run['judgments']:
                        problems.append('review judgments empty: '+str(cid))
                    for j in run['judgments']:
                        if j.get('outcome') not in ('PASS', 'FAIL', 'BLOCKED', 'NOT_RUN') or not j.get('criterion') or not j.get('evidence'):
                            problems.append('review judgment incomplete: '+str(cid))
    reported = {r.get('case_id') for r in runs if isinstance(r, dict)
                and isinstance(r.get('case_id'), str) and r.get('case_id') in ids}
    missing = [cid for cid in ids if cid not in reported]
    return {'integrity': 'INVALID' if problems else 'VALID',
            'behavior': 'NOT_VERIFIED',
            'readiness': 'REQUIRES_INDEPENDENT_REVIEW' if status in ('CAPTURED','REVIEWED') and not problems else 'NOT_RUN_OR_INVALID',
            'problems': problems,
            'cases_defined': len(ids),
            'runs_reported': len(runs),
            'cases_unreported': missing,
            'coverage': 'INVALID' if problems else ('COMPLETE_REPORTED' if not missing else 'PARTIAL_REPORTED' if reported else 'NOT_RUN')}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--cases', required=True)
    parser.add_argument('--receipt', required=True)
    parser.add_argument('--root', required=True)
    args = parser.parse_args()
    report = validate(_json(args.cases), _json(args.receipt), Path(args.root))
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 0 if report['integrity'] == 'VALID' else 1

if __name__ == '__main__':
    raise SystemExit(main())
