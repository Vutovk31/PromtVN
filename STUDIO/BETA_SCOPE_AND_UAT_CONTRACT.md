# Prompt VN — beta scope, release freeze, UAT contract

**Task:** PV-00-003 · **State:** SPECIFIED, implementation and UAT **NOT_VERIFIED** · **Date:** 2026-11-21

## Product boundary / truth in advertising

Prompt VN v0.3 portable methodology plus Workflow Studio v0.5 is a **local configuration and simulation UI**. It is **not** a deployed SaaS, an authorized executor, or an authenticated multi-tenant backend. The user-facing beta label MUST disclose the actual capability: `LOCAL BETA / SIMULATION_ONLY` until a real execution adapter and security acceptance are demonstrated. No claim of production-ready installation or end-to-end execution is allowed based on a visual graph alone.

## In-scope for the next beta release

1. Open Workflow Studio from a clean checkout; document exact prerequisites and launch command.
2. Create a project/task brief, restore the canonical guidance and choose a SHORT/STANDARD/DEEP route.
3. Show stage/module/gate flow; reject invalid dependency reorders; edit and undo/redo a valid draft.
4. Persist a local draft; reload and verify round-trip integrity and isolated storage semantics.
5. Produce Task Cards, route diff, GAP register, and explicit provenance/status of every normative binding; missing bindings are `UNKNOWN`.
6. Export an auditable configuration/plan with a conspicuous `SIMULATION_ONLY` marker and no fabricated execution receipt.
7. Verify the above with exact-SHA Node/Python tests and real Chromium browser acceptance; collect owner UAT and a clean-machine install/smoke record.

## Excluded until separate acceptance

- Real agent execution, GitHub writes on behalf of users, tool/Skill installation, auto-execution, paid services, deployment, or production access.
- Authenticated multi-user workspaces, server RBAC, atomic CAS and live collaboration until server-side tests pass. LocalStorage is not a secure multi-user datastore.
- New DD ingest, GitHub open-source library panel, new design effects, unrelated architecture and external project integrations.
- Any automatic merge to `main`. Owner must authorize each merge.

## Mandatory end-to-end user journey (UAT-01: LOCAL BETA)

**Given:** fresh checkout at an exact commit; Chromium; clean browser profile; no existing localStorage; an example project brief with no credentials/private data.

1. User opens Studio and sees `LOCAL BETA / SIMULATION_ONLY` and limitations before planning.
2. User enters intent: 'Create a small project task plan for a read-only repository audit'.
3. UI selects a route and displays its stages, required G1–G5 gates, and the actual canonical reference/status for each binding (or `UNKNOWN`).
4. User edits a node note and graph order; invalid gate-order inversion is rejected without data loss; valid edit can Undo/Redo.
5. User saves, closes/reopens the browser and restores the same graph, notes, order and decisions; corrupted import is rejected without overwriting the last good draft.
6. User exports a plan/task list; output includes exact source/status and `SIMULATION_ONLY`, and does not falsely claim to have performed the repository audit.
7. Test operator runs all commands from the existing `.github/workflows/studio-unit.yml` on the exact source SHA and records results; owner performs UAT and explicitly signs acceptance or records defects.

**PASS:** each observed step works without bypass, no false execution claim, test receipts include SHA/environment and owner acceptance. **FAIL:** functional failure, false CANON/EXECUTED label, lost state, gate bypass, unsafe import or leakage. **BLOCKED:** missing required environment or owner UAT. **NOT_RUN:** no actual execution evidence. This contract does not assert the existing UI already meets every step.

## Cloud / executable service upgrade gate (UAT-02, NOT ACCEPTED)

Before selling as a service that actually executes tasks: real capability-scoped adapter; explicit user approval before external mutations; signed/auditable execution receipt; server auth and workspace ownership; cross-workspace negative tests; atomic CAS and replay/idempotency; error/rollback; clean-install integration into a second project; owner UAT. Every missing item is a blocker for the **cloud/executor claim**, not necessarily for a clearly labeled local simulation beta.

## Freeze enforcement and change control

Every cycle reads `STUDIO/ENGINEERING_CHECKPOINT_01.md` and this contract; selects next P0; changes only the smallest testable slice; reports exact SHA, tests, FAIL/BLOCKED, rollback, NEXT_ACTION. A scope addition must identify the beta blocker it repairs. No new runtime, scheduler, parallel SSOT, DD integrations or OSS catalog until beta gate closes. Documentation-only commits do not inherit earlier exact-SHA CI.

## Acceptance and traceability

- Canon: `CORE/MASTER_PROTOCOL.md`, `CORE/ROUTER.md`, `CORE/AUTHORITY_AND_SSOT.md`; `README.md` describes existing capabilities.
- Static plan: `PROMPT_VN_MAESTRO_BETA_DECOMPOSITION_AND_AUDIT_2026-11-21.md` (owner-provided; not yet committed to repo).
- Pinned RC source: `STUDIO/RELEASE_CANDIDATE_BASELINE_2026-11-21.md`.
- Evidence and next cycle: `STUDIO/ENGINEERING_CHECKPOINT_01.md` (single engineering checkpoint).
- **NEXT_ACTION PV-00-004:** inventory all actual CI commands and map UAT-01 steps to test files; mark uncovered steps as GAP and implement the first missing P0 regression without claiming it passed.
