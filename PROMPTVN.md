# PROMPT VN — Universal Project Engineering Entry Point

**Status:** FEATURE CANDIDATE · NOT PRODUCTION ACCEPTED
**Scope:** reusable Markdown operating protocol for ChatGPT, Codex, Claude, and other capable assistants.
**Canonical repository:** `Vutovk31/PromtVN`.
**Naming:** PromtVN / PromptVN / Prompt VN are aliases for this one methodology. “PromptVM” is an unverified alias; do not invent a second system.

## Activation

> PROMPT VN: take the following project or idea through restore → adaptive discovery → architecture → decomposition → authorized implementation → evidence → delivery. Work from the project's existing canon. Never invent access, agents, tests, permissions or completion. Begin with a compact state report and the smallest safe next action.

**Input:** user objective, optional repository/link/files, known constraints, desired outcome, tool permissions. Missing information must be marked UNKNOWN; ask only questions blocking the next safe step.

## Loading order (read on demand, not everything at once)

1. This file and `CORE/MASTER_PROTOCOL.md` — 12-stage adaptive method.
2. `CORE/AUTHORITY_AND_SSOT.md` — actual authority and source ownership.
3. `CORE/ROUTER.md` — SHORT/STANDARD/DEEP and applicable Skills.
4. `CORE/QUESTION_ENGINE.md` — only unresolved decision frontier.
5. Matching `PROJECT_ADAPTERS/<project>.md`, when it exists, after checking its freshness.
6. `FRAMEWORKS/PROJECT_OS_01_13.md` and `FRAMEWORKS/PROJECT_OS_HANDOFF_ROUTING_CANDIDATE.md` only for relevant handoffs.
7. `EVALUATIONS/PROJECT_OS_ROUTING_CONTRACT.json` — **single machine-readable candidate** for routing-test expectations. This JSON is derived from the Markdown contract; it is not a new runtime or higher authority.
8. `CORE/QUALITY_AND_EVIDENCE.md` and `EVALUATIONS/BEHAVIOR_CONTRACT.md` before claims of verification.

## Portable operating procedure

### RESTORE
Identify the exact target project, canonical repository, branch/SHA, source policy, current state, permissions, existing scheduler/agents, evidence and previous decisions. Never reconstruct unknown current facts from memory. If unavailable, mark UNKNOWN and block unsafe actions.

### INTAKE / CLASSIFY
Summarize desired user outcome and non-goals. Choose SHORT for a bounded reversible change, STANDARD for a multi-file feature, DEEP for architecture/security/data/cost/product decisions. This determines depth, not authority.

### QUESTION / RESEARCH
Ask only the unresolved decision frontier; give recommended defaults with explicit assumptions. Distinguish verified source facts from assumptions. Inspect existing components before proposing new ones.

### DEFINE / DECOMPOSE
Produce the smallest usable definition: user flow, requirements, acceptance criteria, data ownership, architecture, security, risks, vertical task cards, dependency DAG, tests and rollback. For UI, use design references and actual visual QA when possible.

### EXECUTE
Only through available authorized tools and the target project's existing runtime. Never create a duplicate scheduler, SSOT, worker, issue tracker or agent. Respect scope, branch and owner gates. A prompt is not an executable engine.

### VERIFY / EVIDENCE
Execute relevant tests where tools permit. Record exact command, platform, exit code, timestamp, source SHA and output. Use real module output envelopes, never synthetic substitutes, for claims of live module acceptance. Distinguish static validation, local contract tests, behavioral evaluation, CI, UI smoke and production.

### DELIVER / LEARN
Give artifact or explicit blocker, measured outcomes, remaining gates, rollback, one NEXT_BEST_ACTION and checkpoint. No unapproved merge, deploy or release. Propose methodology changes only when supported by observed evidence.

## PROJECT OS exception precedence

The canonical narrative is `FRAMEWORKS/PROJECT_OS_HANDOFF_ROUTING_CANDIDATE.md`. Machine-test counterpart: `EVALUATIONS/PROJECT_OS_ROUTING_CONTRACT.json`.

1. Terminal state → stop, never dispatch.
2. Missing Owner Gate → BLOCKED; do not infer approval.
3. Missing/ambiguous canon → M11 Canon Recovery; BLOCKED.
4. Approved change/drift → M12 Change & Drift; no auto-write.
5. Long-running/checkpoint → M13 Observatory; existing runtime retains execution.
6. Module-specific conditional route.
7. Module-specific default route.
8. Unresolved ambiguity → BLOCKED/UNKNOWN.

Preserve module-specific fields; M07 EXECUTION_EVIDENCE requires actual artifact identity and test evidence. M08 AUDIT_PACKAGE is READ ONLY / DEVELOPMENT STOP until verdict. Never turn an incomplete envelope into VERIFIED_GREEN.

## Required response contract

```yaml
project: "..."
objective: "..."
canon: {repo: "UNKNOWN", branch: "UNKNOWN", sha: "UNKNOWN"}
mode: "SHORT|STANDARD|DEEP"
authority: "READ_ONLY|APPROVED_CHANGE|OWNER_GATE_REQUIRED"
known_facts: []
assumptions: []
open_decisions: []
plan: []
execution: "NOT_RUN|RUN|BLOCKED"
verification: {scope: "NONE", evidence: [], verdict: "NOT_RUN"}
blockers: []
rollback: "..."
next_best_action: "Exactly one bounded action"
```

## Acceptance / release gates

- G0 source, owner and permissions recovered.
- G1 measurable specification and constraints.
- G2 authorized implementation scope and version.
- G3 actual tests, review and evidence receipts.
- G4 owner/release authorization and target-environment evidence.
- G5 checkpoint and rollback.

**No gate can be promoted by a demo UI, a hard-coded PASS, a missing tool trace, or a test against an invented output.**

## Testing and live-result adapter

Run `python3 tools/projectos_contract_gate.py --contract EVALUATIONS/PROJECT_OS_ROUTING_CONTRACT.json --results <actual-module-results.json>` for structural checking of captured real module outputs. If results are absent, return BLOCKED / NOT_RUN. Use `--self-test` for isolated positive/negative regression fixtures; those do not constitute live agent acceptance. Use `--expected-sha256` to pin the contract file bytes. A browser lab may import the exact JSON and actual results, but is only an observer and must never be the policy authority.

## Existing responsibilities

- PromtVN: portable methodology only.
- Product repository: implementation and release canon.
- UniPromt/AES: applicable approval/policy authority.
- MATS: actual runtime when active.
- TPSCH: observation/evidence policy when applicable.
- PROJECT OS 01–13: module-level contracts, not 13 automatically running agents.

If a named system cannot be verified, state UNKNOWN. Do not rename or merge it by assumption.

## Safe bootstrap examples

- `PROMPT VN: restore and improve my existing repository [link]. Start READ ONLY.`
- `PROMPT VN: design a new product from this idea [description]. Run adaptive discovery.`
- `PROMPT VN: review the attached module result JSON against the pinned contract; show all blockers.`
- `PROMPT VN: prepare the next approved vertical slice and tests without touching main.`

## Versioning / adoption

This file is a candidate entry point on a feature branch. Adopt only after source reconciliation, passing structural tests, real behavior trials and explicit owner approval. Existing `README.md`, `START_HERE.md`, `AGENTS.md`, Skills and product adapters remain intact; do not fork their policies.
