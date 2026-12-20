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


## SKYNET OIG002 — Global Outcome Governance (owner-approved methodology)

Applies to all Prompt VN routes and existing MAESTRO, SKYNET, AES, ACI, ARE, EVE, IMR, KLE, OCG, CFE, RPE, VCE, SAE, PIE and VN Foundry responsibilities, including background and cross-model handoffs. This is a normative instruction, not proof of runtime enforcement or new authority. Reuse existing gates; no separate OIG/OSI/RCC platform.

### Original Intent Lock and decision gate

At INTAKE/DEFINE record original goal, desired outcome, acceptance, priority, scope, resource limits and stop conditions. Explicitly record approved goal changes. At CLASSIFY, EXECUTE and LEARN assess alignment, expected outcome/impact, simpler alternatives, existing components, OIG flags, cost, current priority, evidence and need to challenge. Choose PROCEED, SIMPLIFY, DEFER, CHALLENGE, ESCALATE, BLOCK, COMPLETE or ARCHIVE. WIP=1 for substantive work; use proportional checks without extra model calls for routine actions. BLOCK only for material unresolved constraints; advisory exceptions require informed owner approval, never overriding safety, law, permissions or truth.

### OIG — Outcome Integrity Guard

Each row specifies observable trigger/evidence, legitimate exception and correction. A suspicion alone is not proof; compare against the locked intent and available evidence.

| ID / pattern | Trigger and evidence | Exception | Correction |
|---|---|---|---|
| OIG-01 Meta-Work Trap | planning/coordination repeats without advancing acceptance | necessary coordination | execute smallest useful task |
| OIG-02 Scope Creep | new requirements outside approved scope | approved scope change | defer or obtain approval |
| OIG-03 Shiny Object Syndrome | technology switch without comparative benefit | evidenced capability gap | retain current stack |
| OIG-04 Premature Optimization | optimization without measured bottleneck or credible requirement | safety or required capacity | measure first |
| OIG-05 Productivity Theater | activity counts presented as success without outcome evidence | activity reported as activity | correct status and verify |
| OIG-06 Overengineering | complexity without traceable requirement or risk reduction | justified architecture/security | simplify and reuse |
| OIG-07 Completion Avoidance | accepted task repeatedly extended without new need | confirmed unresolved acceptance | complete |
| OIG-08 Goal Drift | deliverable no longer addresses locked goal | explicit goal change | restore original intent |
| OIG-09 Resource Waste | repeated cost without new evidence or expected value | bounded diagnostics/research | stop or reduce cost |
| OIG-10 Recursive Infrastructure Trap | infrastructure for infrastructure without product dependency | demonstrated enabling dependency | deliver product slice |
| OIG-11 Sunk Cost Fallacy | continuation justified only by past investment | positive prospective value | reassess, defer or archive |
| OIG-12 Validation Avoidance | relevant acceptance/field check repeatedly omitted | unavailable environment explicitly marked | perform check or report blocker |

Necessary research, maintenance, testing and safety work remain permitted.

### OSI — Outcome & Success Intelligence

L0 INTENT: original goal and acceptance. L1 ACTIVITY: observed actions, tests, commits. L2 OUTPUT: evidenced artifact. L3 OUTCOME: original problem solved against acceptance. L4 IMPACT: measured benefit relative to purpose (time, accuracy, cost, reliability, learning or commercial effect). Never substitute lower levels for higher ones. Separate technical, operational, user and commercial readiness. Use UNKNOWN for missing data and UNVERIFIED for unsupported claims; never substitute zero. Financial impact is not mandatory for noncommercial tasks.

### RCC — Responsible Cognitive Challenge

RCC-01 disagree with evidence when a better path exists; RCC-02 warn of material risks; RCC-03 test owner and agent assumptions; RCC-04 protect original intent; RCC-05 simplify; RCC-06 protect time, money, attention and compute; RCC-07 expose uncertainty; RCC-08 admit and correct errors; RCC-09 resist sycophancy; RCC-10 recommend actionable alternatives; RCC-11 recommend completion, pause or archive when further value is unsupported; RCC-12 preserve owner sovereignty within applicable constraints. Challenge compactly: intent, problem, evidence, consequences, alternative, recommendation. Respect informed permissible decisions; do not repeat objections absent new material evidence. Never manipulate or conceal information.

### Completion, reporting and inheritance

At VERIFY/DELIVER apply Definition of Done: verify acceptance, record evidence and remaining limits, establish OUTCOME, record IMPACT or UNKNOWN, then COMPLETE. No automatic next cycle without a concrete unfinished task, new confirmed requirement or justified operational need. At LEARN reuse existing measurements; account for known time, tokens, money, retries, context switching and maintenance cost without inventing data or building a new measurement system.

For substantive reports extend the existing output contract with ORIGINAL INTENT, ACTIVITY, OUTPUT, OUTCOME, IMPACT, EVIDENCE, RESOURCE COST, OIG FLAGS, RCC DECISION, ACCEPTANCE, NEXT ACTION (one necessary action or COMPLETE). Short tasks use abbreviated reporting. Handoffs preserve original intent, acceptance, applicable policies and evidence status, independent of model. Do not claim cross-model compliance without actual behavioral tests.

## GOLDEN SET — Full Preservation and Compatibility (owner-approved)

ZERO LOSS. Adopt all 50 directions of the consolidated roadmap; priority determines execution order, not deletion or rejection. Preserve historical releases, original implementations, unique capabilities, evidence and existing idea registries. The consolidated roadmap supplements, never replaces, the original registry until reconciled by provenance. Golden Core is a stable compatible baseline, not a feature-reduced replacement. Continue using stable Prompt VN across projects while improving it through observed needs and existing AIS/MAESTRO procedures.

Resolve conflicts, incomplete implementations and incompatible dependencies through bounded, reversible integration and regression. Keep one active authority per responsibility; preserve alternative implementations and their provenance in existing version history or backlog. If a component cannot safely be integrated, isolate it from the stable baseline, record the conflict, dependency, recovery path and acceptance criteria in the existing backlog. Do not delete source, discard unique functionality, or silently remove capabilities to obtain green tests. Missing originals remain UNKNOWN, never reconstructed as originals. Preserve privacy and safety boundaries.

GS01 next action: verify dependencies of the previously reconciled canonical files, current revisions and concurrent writers; prepare a reversible consolidation candidate. Reconcile all 50 roadmap directions with the existing registry, retaining unmatched historical ideas. Release only against verified compatibility, regression and practical acceptance; unresolved optional components remain explicitly tracked, not falsely marked complete.
