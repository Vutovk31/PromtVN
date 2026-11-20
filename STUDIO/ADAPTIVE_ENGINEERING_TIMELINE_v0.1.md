# Prompt VN — Adaptive Engineering Progress Timeline (EPT) v0.1
Status: PORTABLE PRESENTATION CONTRACT / FEATURE BRANCH CANDIDATE. Not an execution engine, scheduler or independent SSOT.
Normative authority: existing GitHub CORE and project checkpoint. This contract only projects verified progress; never modifies AES/MATS/TPSCH/TOTAL or external canons.

## Goal
After each user request, engineering action, and scheduled cycle, render an updated, accessible progress timeline so the user can see the active specialty, completed evidence, blockers, next action and schedule drift. Compatible with ChatGPT, Codex, Claude and plain Markdown clients. Rendering must not be confused with actual execution.

## Input and truth rules
1. RESTORE live HEAD, canonical manifest and existing checkpoint. Read test/CI results and deployment status when available.
2. Build a read-only progress projection. Do not create a new project state authority or claim unverified changes.
3. States: PLANNED, READY, IN_PROGRESS, BLOCKED, VERIFIED, SKIPPED. VERIFIED requires an acceptance test or explicit evidence; a commit alone is not enough. NOT_RUN tests never imply VERIFIED.
4. Distinguish time-box focus from completion. An elapsed slot does not complete a milestone. Preserve outstanding tasks across runs; update ETA with confidence and reasons.
5. Every status update includes observed_at (ISO8601 with timezone), source revision SHA or UNKNOWN, evidence links, and provenance. UNKNOWN is not GAP. Sensitive fields and secrets must not appear in outputs.
6. Do not alter gates G1–G5, approvals, canonical rules or project execution permissions. Timeline is an observer and planner, never an authority to bypass gates.

## Per-cycle adaptive process (AES-inspired; no changes to AES canon)
RESTORE -> AUDIT -> SCORE -> PLAN -> EXECUTE (only authorized operations) -> VERIFY -> RECORD existing checkpoint -> RENDER -> NEXT.
Scoring order: security/CI P0, critical-path dependency, user-visible vertical slice, reversible testable increment, then P1/P2. If blocked, choose independent eligible task and record deviation. Roles are engineering review lenses, not autonomous agents.
At the start of each run derive ONE ephemeral task prompt:
- Objective and specialty; scope and exact paths; source SHA; dependencies and blockers.
- Acceptance criteria, negative/security tests, actual runner and evidence.
- One reversible implementation increment, rollback and stop conditions.
- Estimated time and confidence; checkpoint target; expected user-visible result.
At the end derive the next prompt from verified deltas; do not mutate the stable master prompt every hour.

## Portable progress schema (example, not real project state)
```json
{
  "schema": "promptvn.progress.v0.1",
  "project": "example",
  "observed_at": "2026-11-20T12:00:00+03:00",
  "source": {"checkpoint": "STUDIO/ENGINEERING_CHECKPOINT_01.md", "revision": "UNKNOWN"},
  "cycle": 2,
  "active_specialty": "QA / DevOps",
  "overall": {"state": "IN_PROGRESS", "eta": null, "confidence": "LOW"},
  "slots": [
    {"id": "H01", "planned_at": "2026-11-20T11:00:00+03:00", "specialty": "Architect", "objective": "Restore actual tree", "state": "PLANNED", "acceptance": "Inventory recorded", "tests": "NOT_RUN", "evidence": [], "blocker": null},
    {"id": "H02", "planned_at": "2026-11-20T12:00:00+03:00", "specialty": "QA / DevOps", "objective": "Run CI", "state": "IN_PROGRESS", "acceptance": "Actual CI run URL and conclusion", "tests": "NOT_RUN", "evidence": [], "blocker": null}
  ],
  "delta": {"completed": [], "changed": [], "blocked": []},
  "next_task": {"objective": "Inspect CI outcome", "acceptance": "Recorded verified result"}
}
```
Schema is a portable data contract, not an assertion that the sample occurred. Future producers should validate required keys, state vocabulary, timestamp, provenance and evidence URL type. No credentials or personal data.

## Rendering priority
1. Rich interactive timeline only when host supports it: ordered connected stages, status icons, expandable evidence, selected cycle, filter by status, keyboard and screen-reader labels; no false progress animation.
2. Markdown fallback for all LLMs: one compact line per slot, e.g. `12:00 | QA/DevOps | BLOCKED | CI DNS failure | next: inspect runner`.
3. JSON machine handoff with identical semantics; optional downloadable artifact when the host supports files.
Always label planned/demo values and show the timestamp of the latest verified evidence. When no tool access, render BLOCKED/UNKNOWN with a reason.

## Required per-cycle user report
- Current cycle/time/specialty; last verified revision.
- What changed (paths, commit URLs); acceptance result and test matrix PASS/FAIL/NOT_RUN.
- Timeline delta (previous -> current), deviations from planned slot and blockers P0/P1.
- Exact next task, dependencies, estimated time and confidence.
- Production URL only if independently verified; otherwise NOT_DEPLOYED/UNKNOWN.

## Acceptance tests
EPT-01: a planned slot remains PLANNED after its wall-clock deadline without evidence.
EPT-02: commit without executed tests does not mark VERIFIED.
EPT-03: blocked slot survives a new cycle; next task selects independent eligible work.
EPT-04: unknown checkpoint source renders UNKNOWN, never invented progress.
EPT-05: Markdown and JSON convey identical states and timestamps.
EPT-06: screen reader can announce active slot and state; mobile layout remains usable.
EPT-07: no user override changes canonical authority or G1–G5.
EPT-08: simulated example is visibly marked DEMO and cannot become real evidence.
EPT-09: two different AI hosts can ingest JSON and produce the same ordered statuses.
EPT-10: update does not create a second SSOT, scheduler, agent or runtime.

## Integration
Prompt VN CORE retains normative rules. Existing project checkpoint retains actual state. EPT is a derived presentation layer and ephemeral next-task planner. Integrate into existing Studio UI only after tests and acceptance; do not mark EPT as implemented in runtime merely because this specification exists.
