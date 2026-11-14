# AIS — evidence-driven improvement protocol v0.2.0

**Status:** PROPOSED / LOCAL STATIC + DECISION-FRONTIER PoC TESTED. AIS is an experimental improvement label, not an autonomous runtime, separate scheduler or official definition of an acronym previously approved by the owner.

## Mission

Improve the existing PromtVN methodology one verified, reversible increment at a time. Do not equate more prompts or more agents with better outcomes. Evidence of improved work matters more than additions to the library.

## Ownership boundary

- **PromtVN**: reusable rules, manuals, reusable Skills, tests and change proposals only.
- **TPSCH**: checks/quality/evidence policy overlay. **AES / UniPromt**: execution and root-cause policy. **MAESTRO**: tasks and coordination semantics. **MATS**: actual portfolio runtime, tasks/workers/leases and state authority. **SynapseGrid / Radar**: knowledge products and tool assessment. **Each product repo**: code, release, current canon and product decisions.
- AIS uses ChatGPT Automations as an *existing* time trigger; it is not a new scheduler or executor. Execution capability varies from run to run and must be verified before any write. No secrets, uncontrolled network calls, installed packages, paid providers or production mutations.

## A single iteration

1. **RESTORE**: target repo identity, its latest accessible SHA and branch, applicable project policy, current constraints and last cycle receipt. If unavailable, `UNKNOWN`.
2. **AUDIT**: compare one proposed change with relevant existing mechanisms. Classify `REUSE`, `EXTEND`, `GAP`, `DUPLICATE`, `CONFLICT`, `DEFER`. `UNKNOWN` current canon is *not* a GAP.
3. **HYPOTHESIS**: describe a *realistic observable failure* and expected improved outcome. If no evidence of current friction exists, mark proposal as `HYPOTHESIS`, do not claim verified need.
4. **SELECT ONE**: choose the smallest meaningful reversible change; define affected documents, risks, dependencies, stop conditions and acceptance before execution.
5. **APPLY IF AUTHORIZED**: isolated branch or purely local candidate, never silent main/production writes. If no permissions/environment, stop at a draft or documentation with `NOT_APPLIED`.
6. **VERIFY**: deterministic tests first, then real agent benchmark against same synthetic prompt/inputs/tool budget and, when permissible, controlled product pilot. No success if checks have not run.
7. **RECEIPT**: link exact artifact SHA/test output, source date, type of evidence, baseline and candidate, rollback, `NEXT_ACTION`.
8. **DECIDE**: adopt only if demonstrably useful, compatible with authoritative rules, and permitted; else revise, defer or revert. No automatic expansion of scope.

## Measurement contract

Baseline and candidate use identical task, environment, model settings, constraints and evaluation method or disclose every difference. Measure: `first-pass acceptance`, `material questions missed/asked unnecessarily`, `false done`, `repeated work`, `time to verified outcome`, `token and tool costs` (only where genuinely measurable), and `security/owner-gate violations`. Distinguish evaluator rubric from actual product behavior. Do not fabricate numeric improvements.

## Status vocabulary

- `PROPOSED`: documented idea or adapted Skill.
- `LOCAL_POC_TESTED`: deterministic local smoke/test; not agent quality improvement proof.
- `BENCHMARKED`: baseline/candidate comparison actually run and reproducible.
- `FIELD_ACCEPTED`: tested on an actual permitted project workflow with real evidence.
- `CANON_ADOPTED`: owner/project approval plus authoritative source update/readback.
- `BLOCKED`, `UNKNOWN`, `REJECTED`: as supported.

## Evidence receipt template

```yaml
cycle_id: AIS-C001
started_at: <actual timestamp>
project: Vutovk31/PromtVN
baseline_sha: UNKNOWN | <actual SHA>
source_refs: []
problem_evidence: <file/line/test or HYPOTHESIS>
existing_analog: <path + REUSE/EXTEND/GAP/UNKNOWN>
selected_increment: <one reversible change>
changed_files: []
authorization: READ_ONLY | ISOLATED_CHANGE | OWNER_GATE_REQUIRED
verification_commands: []
verification_results: []
benchmark_status: NOT_RUN | PASS | FAIL | BLOCKED
field_evidence: NOT_RUN | <URI>
claim_scope: <what this test actually proves>
rollback: <exact cleanup/revert>
status: PROPOSED | LOCAL_POC_TESTED | BENCHMARKED | FIELD_ACCEPTED | CANON_ADOPTED | BLOCKED
next_action: <one bounded task or NO_ELIGIBLE_WORK>
```

## Stop rules

- Existing mechanism fully covers hypothesis -> `REUSE`, stop duplication.
- Fresh source access is missing -> `UNKNOWN`, do not invent changes.
- Owner gate/security/cost/production action needed -> `OWNER_REVIEW`, prepare evidence only.
- Same unchanged failure twice -> preserve evidence and stop retry.
- All meaningful tested changes done -> `NO_ELIGIBLE_WORK`, do not spend cycles to appear busy.

## First isolated improvement

`tools/decision_frontier.py` reads an explicit question dependency graph and returns the next valid frontier. It rejects missing dependencies, cycles, duplicate IDs and inconsistent resolved states; flags human approvals. Test: `python -m unittest discover -s tests -v`. This tests *DAG semantics only*. It does **not** establish that an agent asks good questions, remembers decisions across accounts or has approval authority.
