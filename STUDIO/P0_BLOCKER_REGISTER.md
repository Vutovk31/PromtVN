# Prompt VN — P0 blocker register

**Task:** PV-00-008 · **Date:** 2026-11-21 · **Status:** verified inventory, not beta acceptance.

## Evidence baseline
- Branch `engineering/collab-optimistic-v1`, observed HEAD `d975b9e4cc0ce00f77b45764decb44cf8a79b27a` before this register.
- GitHub Actions exact-SHA run https://github.com/Vutovk31/PromtVN/actions/runs/44917155523: completed **SUCCESS**, studio-unit job SUCCESS, all steps successful.
- `STUDIO/ENGINEERING_CHECKPOINT_01.md` (historical evidence; not all prior assertions apply to current SHA).
- `STUDIO/BETA_SCOPE_AND_UAT_CONTRACT.md`, `STUDIO/PV-00-004_TEST_INVENTORY.md`, `STUDIO/PV-00-007_USER_SCENARIOS.md`.
- Open GitHub Issue https://github.com/Vutovk31/PromtVN/issues/1 — canonical binding engine. Search of repository Issues returned this one issue at inspection time; do not assume that means all defects have Issues.

## Deduplicated blockers (one owner, evidence, gate)

| ID | Priority / status | Evidence | Impact / precise closure gate |
|---|---|---|---|
| B-01 Canonical node bindings | P0 / OPEN | Issue #1; checkpoint | Inventory actual node IDs; map each to immutable source SHA, anchor and CANON/LOCAL_OVERRIDE/PROPOSAL/UNKNOWN. Browser acceptance and 0 false CANON claims. |
| B-02 Honest task export / execution receipts | P0 cloud / LOCAL BETA PARTIAL | README states local-only simulation; UAT-01 step 6 | Inspect real downloaded export and verify SIMULATION_ONLY, source/provenance and no fictitious EXECUTED receipt. Real executor separately needs authorization and evidence. |
| B-03 Authenticated workspace / RBAC / atomic CAS | P0 cloud / NOT_IMPLEMENTED_OR_NOT_VERIFIED | checkpoint and UAT-02 | Only after an approved backend boundary: authenticated save/read, negative cross-workspace isolation, concurrent update CAS and audit evidence. Out of scope for explicitly labeled local-only beta. |
| B-04 Owner UAT and clean checkout | P0 local release / NOT_RUN | UAT-01 step 7, scenarios S-06 | Owner follows all seven steps on a clean installation, records environment/SHA/defects and explicitly accepts. |
| B-05 Distribution/installation contract | P0 local release / NOT_VERIFIED | MAESTRO PV-00-010; README quick start | Decide supported launch mode, prerequisites, smoke command and verifiable install artifact or documented local checkout. |
| B-06 Real authorized task execution | P0 cloud / BLOCKED | README portable core NOT PRODUCTION-RUNTIME; UAT-02 | Capability-scoped executor, explicit approval for writes, idempotency and signed/auditable receipt; not part of current local simulation beta. |
| B-07 Test environment coverage | P1 / PARTIAL | Chromium CI and UAT-01 | Browser CI is green at exact source SHA; owner machine, Safari and cross-browser tests remain NOT_RUN. No claim of multi-user browser coverage. |

## Already verified / do not reopen without regression
- CI browser cleanup race: corrected in `f4b7cfc8e2a7bf5dad8d1b1a821b5cdb5b310481`; subsequent exact-SHA CI passed.
- Visible `LOCAL BETA / SIMULATION_ONLY` header: existing UI contract and Chromium assertions in CI.
- Gate-bypass negative browser test: existing synthetic S0→S11 preflight rejection, exact-SHA CI success above.

## Decision and next action
1. PV-00-008 **PASS as a consolidated evidence-based blocker inventory**; blockers themselves remain open.
2. **Next MAESTRO P0: PV-00-009**, inventory currently permitted tools and actual execution access; explicitly separate GitHub source-write capability from end-user authorized task executor. Do not grant tools implicitly.
3. Then PV-00-010 supported installation path. First functional release-critical work after inventory: B-01 read-only node/source mapping with explicit UNKNOWN and B-02 real exported-plan browser verification.
4. Release freeze remains in force. No `main` merge, new scheduler, production deployment or unauthorized runtime.

Rollback: revert this documentation commit only. Do not close Issue #1 until its acceptance tests pass.
