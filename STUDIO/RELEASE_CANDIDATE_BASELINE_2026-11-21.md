# Prompt VN — RC baseline (manual cycle PV-00-002)

Date: 2026-11-21. Status: **RC BASELINE RECORDED / RELEASE NOT ACCEPTED**.

## Immutable source baseline
- Repo: `Vutovk31/PromtVN`
- Development branch: `engineering/collab-optimistic-v1` (mutable, NOT an immutable release artifact)
- **Exact candidate source commit:** `89830bbedd5df6e6c15d3e3d5608049672732fb8`
- CI run: https://github.com/Vutovk31/PromtVN/actions/runs/44915358543 — run #226, completed SUCCESS, `studio-unit` job SUCCESS.
- Observed successful steps: Node runtime, collaboration core, engineering timeline, deterministic router, project plan, route diff, GAP register, DD provenance/privacy, graph readiness, graph editor, integrated save/reload, real Chromium browser acceptance, UI contract, Python skill validation and unit tests.
- This SHA identifies a reproducible Git source snapshot. **No release tag, build artifact, installable package, deployed service, or clean-environment smoke test was produced by this checkpoint.** The release candidate is source-only.

## Release freeze
- No new DD skill ingestion, GitHub OSS library implementation, cosmetic changes, new scheduler/agent/runtime or unrelated feature work until beta blockers are resolved.
- Allowed: scoped fixes to current beta requirements, security defects, tests, documentation needed for installation/acceptance.
- Every change after the baseline is a **new candidate SHA** requiring exact-SHA CI and refreshed evidence. Do not silently reuse #226.
- No changes to `main` without separate owner permission.

## Delivery truth table
| Claim | Status | Evidence / blocker |
|---|---|---|
| Source snapshot pinned | PASS | exact commit above |
| CI for pinned SHA | PASS | run #226 |
| Chromium synthetic Studio acceptance | PASS | run #226 step |
| Real authorized task execution | NOT_VERIFIED | README labels Studio local simulation |
| Authenticated server workspace / RBAC / CAS | NOT_VERIFIED | no real cross-workspace acceptance |
| Multi-user and Safari | NOT_VERIFIED | no field evidence |
| Clean-install and external project integration | NOT_VERIFIED | no artifact/smoke |
| Owner UAT / beta accepted | BLOCKED | unmet P0 gates |

## Next manual cycle
`PV-00-003`: define and enforce **beta scope / release freeze**, including one concrete end-to-end acceptance scenario. Then `PV-00-004` trace requirements to tests. Use existing `STUDIO/ENGINEERING_CHECKPOINT_01.md` for chronological progress; this document is a pinned baseline record, not a second task state authority.

Rollback: revert the documentation commit if needed; no code, main, production or scheduler changes.
