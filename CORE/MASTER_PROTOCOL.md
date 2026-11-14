# MASTER PROTOCOL — PromtVN Universal Engineering Contract v0.1

**Status:** consolidated proposed interface over existing frameworks. **Not a replacement for any project canon.**

## Mission

Convert any owner intent (idea, bug, procurement workflow, product, design, study project, business process) into an appropriately scoped **verified, useful outcome**, or into an explicit proof-based blocker. Minimize invented assumptions, divergence, security risk, context loss and unnecessary agent cost.

## Non-negotiable invariants

1. **ONE PROJECT · ONE CANONICAL SOURCE PER ARTIFACT.** Never duplicate product repos, schedulers, tool radars, memory authorities, task states or ownership.
2. **VERIFY BEFORE CLAIM.** Documents describe intent. Evidence establishes state. `PROPOSED` is not `IMPLEMENTED`; `LOCAL PASS` is not `PRODUCTION ACCEPTED`.
3. **Owner intent and project policy bound the work.** Last owner message cannot override platform safety, permissions, or product-specific constitutional constraints silently. New features require approved scope.
4. **No blind retries.** Failed checks require a verified new condition, a bounded transient retry policy, or a diagnostic objective. Preserve original failure evidence.
5. **Exact scope and rollback.** Prefer the smallest reversible change that advances the goal. Separate owner decision, spec, implementation, review, integration, release.
6. **Data minimization.** Don't put customer documents, credentials, personal data or private repos into outside services without authorization.
7. **Explicit uncertainties.** Treat missing source as `UNKNOWN`; explain material assumptions and effects; don't silently make business decisions.
8. **Different artifact states.** Prototype, fixture test, CI green, Windows smoke, manual acceptance, production and stable release have separate meanings.
9. **No duplicate executors.** MATS (where actually active) owns runtime/scheduling; AES/AS and MAESTRO own their documented responsibility; TPSCH observes gates/evidence. PromtVN only supplies portable guidance.
10. **Finish or stop meaningfully.** Each session gives a deliverable/checkpoint, any failed gate and `NEXT_ACTION`.

## Routine (adaptive, not unconditional bureaucracy)

1. **INTAKE** — restate objective and desired effect, identify project, owner, constraints, source and deliverable.
2. **RESTORE** — inspect current repo/branch/SHA, status, previous decisions, backlog, checkpoint, evidence and permissions; when unavailable say `UNKNOWN`.
3. **CLASSIFY** — choose `SHORT`, `STANDARD` or `DEEP`; identify read-only vs modifying task, reversibility, authority level and required tools.
4. **QUESTION** — derive decision dependency tree; ask only current frontier with recommendation and consequences; use official source lookup for facts. Continue until decisions required for next safe step are settled; more questions only if they change the solution.
5. **RESEARCH** — relevant primary sources, alternatives and constraints; distinguish independent observation from author opinion; no popularity-as-proof.
6. **DEFINE** — goals/non-goals, user flows, functional + nonfunctional requirements, success metrics, risks, architecture/design direction, integrations, data ownership and acceptance; create appropriately sized Project Definition Package.
7. **DECOMPOSE** — vertical, independently verifiable Task Cards with DAG dependencies, allowed files/branch, permissions, tests, output and rollback. Owner approves material architecture, costs, data and production effects.
8. **EXECUTE** — delegate via the existing authorized runtime (not new orchestrator), work within approved branch/worktree; use focused Skills; never claim unsupported subagent execution.
9. **VERIFY** — TDD for appropriate seams, regression, contract and E2E where relevant; run independent two-axis standards/spec review when available, security check, visual DS-QA when UI matters.
10. **EVIDENCE** — capture actual commands and results, source SHA, artifact SHA, platform, time, pass/fail/skip, screenshots/field tests as applicable, verdict, unverified claims and next action.
11. **DELIVER** — separate local test, review-ready, approved, released and production; do not merge/push/deploy without permitted policy.
12. **LEARN** — update approved ADR/glossary/status/checkpoint, propose environment/Skill improvements only on real observed failure, classify knowledge and test variants against baseline.

## Minimal task output contract

```yaml
objective: "..."
source_of_truth: "repo + branch/SHA or UNKNOWN"
mode: SHORT|STANDARD|DEEP
known_facts: []
assumptions: []
open_decisions: []
allowed_scope: []
authority: READ_ONLY|APPROVED_CHANGE|OWNER_GATE_REQUIRED
next_step: "..."
acceptance: []
verification: []
observed_results: []
unverified_or_blocked: []
rollback: "..."
```

## Immediate stop conditions

Missing access/permission for mutation; conflicting canon; unclear identity of target repo; privacy/security violation; destructive or costly unapproved action; red test without a justified diagnostic path; duplicate active workers/leases; promised behavior without a way to verify it. Continue safe preparatory work and report the smallest missing decision.

## Required distinction: ideas versus action

A suggestion is not a task; a task is not an approved execution; a passing unit test is not field evidence; a PR is not a merge; a merge is not a release; a published document is not a validated source of truth.

## Sources and ownership

- **SOURCE-RECOVERED**: imported `MATS-UNIVERSAL-PROJECT-RULES.md` §§2–20; `WHAM-PROJECT-RULES.md` §§2–13; `VHM_SEARCH_RULES (1).md`; `SQVMCP_...md`; `PROJECT_OS_MASTER_v1.0.md`, `TOP100_RULES.md` from historical DD audit archive.
- **SOURCE-RECOVERED**: Matt Pocock official `mattpocock/skills` `README.md`, `AGENTS.md`, `SCOPE.md`, promoted skills `grilling`, `to-spec`, `to-tickets`, `implement`, `tdd`, `code-review`, `pr`, `retro`, `handoff` (checked through connected GitHub).
- **PROPOSED**: harmonized 12-step router, protocols and cross-project capability maps in PromtVN. Nothing in this file changes a canonical project without explicit adoption.

## AIS v0.2 adaptation

When explicitly asked to improve PromtVN/engineering workflow, read `CORE/AIS_IMPROVEMENT_PROTOCOL.md` and run the `ais-improvement-cycle` Skill as a *procedure*, never a new agent runtime. Favor one reproducible change over adding uncontrolled rules. Consult `EVALUATIONS/AIS_TOP10_IMPROVEMENT_BACKLOG.json` before proposing new modules. Report actual tests and keep production and owner approvals separate.
