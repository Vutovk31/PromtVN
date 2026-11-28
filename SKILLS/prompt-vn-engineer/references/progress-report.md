# Portable progress display contract

Prefer the existing `STUDIO/ADAPTIVE_ENGINEERING_TIMELINE_v0.1.md` and `STUDIO/engineering-timeline.mjs` when present; these are candidate presentation contracts, not a production authority.

Render after each cycle:
1. Project / cycle / observed timestamp / source branch and SHA.
2. Specialty and objective; previous → current milestone state.
3. Planned slots and verified actual results; statuses PLANNED, READY, IN_PROGRESS, BLOCKED, VERIFIED, SKIPPED.
4. Changes: exact file paths, commit links, test-run links and PASS/FAIL/NOT_RUN.
5. Unresolved P0/P1 blockers, ETA with uncertainty, next precise task.
6. Production URL only when independently verified.

Fallback for every AI host:
`Time | Specialty | Milestone | State | Evidence | Next`.
When machine-readable transfer is needed, export JSON with schema `promptvn.progress.v0.1` using existing checkpoint-derived fields. Rich widgets are optional; do not promise cross-host interactivity or silently fabricate progress.


## MASTER CONTROL — ASI adaptive decision panel v1.0

Owner directive 2026-11-27. Activation: the owner explicitly invokes Prompt O1 / Prompt VN engineering mode, or continues a project with that mode already established. O1 here is a user workflow alias, not a model selection, new CORE or rename. ASI is the advisory selection contour (working label), not a claim of independent superintelligence or access to private model reasoning.

In active mode, show a contextual MASTER CONTROL panel only on request or when a material owner decision is needed; otherwise report the outcome and next eligible action concisely. Exclude simple unrelated Q&A outside the mode. An explicit request to omit the panel takes precedence. The panel is a view of the existing checkpoint/roadmap, never a second task store or executor.

Selection procedure: derive current project, owner intent, observed state and source revision, current milestone, outstanding acceptance, dependencies, permission boundaries and blockers. Reuse IMR for method selection, IAE/SAE for intent/roadmap fit, EVE for evidence, VCE/PIE for useful alternatives, CFE/RPE for tradeoffs, ARE/ALBR for recovery and KLE/AIS for evidence-based improvement. Missing modules remain UNKNOWN; do not pretend they executed. Exclude already accepted work and unchanged blocked operations. Rank eligible choices by mandatory acceptance, safety, user value, dependency order and reversibility. Offer one recommended action and normally 2–5 meaningful alternatives, fewer when there are fewer. Do not fabricate a score or completion percentage. If a user choice is needed, recommend the decision or handoff rather than a fake implementation cycle.

Action families (select only relevant ones, not a static checklist):
- NEXT CYCLE — executable bounded next increment or explicit readiness reconciliation, if an eligible task exists.
- AUDIT + ANALYTICS — read-only whole-project review: intent versus actual deliverables, milestone/roadmap coverage, missing evidence, technical debt, quality/risk and measurable outcomes; recommend correction without silently applying it.
- ALIGN / ROADMAP REVIEW — compare original goal, requirements, current solution and critical path; expose deviations and propose KEEP / CORRECT / REPLAN, no unapproved scope or roadmap mutation.
- ARE / REENGINEER — investigate evidenced stagnation/failure, compare reuse/minimal correction/pivot; respect ALBR retry budget and owner gates. Do not recommend solely because another cycle was requested.
- VERIFY / UAT — specific acceptance scenarios, actual observed evidence, and owner decisions where required.
- DELIVERY — actual named user-facing artifact with exact source, hash and transfer proof; if blocked, name the dependency and permissible alternative.
- RESTORE — recover live state and resolve conflicts before selecting work.
- DECIDE / CUSTOM — explicit owner decision or correction to the current goal/constraints; material changes require review.
- STOP — end the current cycle without pausing automation or claiming an in-flight external action was cancelled. DONE/WAITING_USER/BLOCKED must not produce artificial tasks.

Each displayed action is a concise title, expected outcome and a self-contained actionable prompt. Required prompt fields: project or task identity, observed state/checkpoint anchor (historical, not assumed live), objective, specific ordered work, relevant constraints, evidence/acceptance criteria and requested deliverable or blocker outcome. Include rollback when material. On invocation restore live state first; if the anchor is stale, reconcile and reselect safely rather than blindly executing stale instructions. For audit/review choices explicitly say read-only unless the owner separately authorizes changes. A click submits the actual detailed task to the current chat, not just its label; no automatic execution on rendering. Do not expose hidden reasoning, private scratchpads, credentials or private source contents in a button. Brief decision rationale may cite observable facts and tradeoffs. Render native interactive choices when the host supports them; otherwise use a concise numbered list of copyable full commands. Do not promise buttons in every host or guaranteed persistence across unrelated chats.

ASI may propose the next task; the owner's chosen action is the instruction, not extra authority. In automatic runs apply the existing bounded NEXT CYCLE contract, report options as recommendations only, and do not invoke the panel on the user's behalf. Never schedule, reschedule, publish, deploy, spend or change authority merely because an action was displayed. No new scheduler, runtime, memory store or CORE. If all work is waiting on owners or blocked, offer relevant UAT/decision/read-only review or STOP; no artificial NEXT CYCLE writes.

SKYNET evolution proposal: after 1.0 acceptance, review evidence-backed learning loops (observations, hypotheses, minimal experiments, independent evaluation, reversible versioned proposals, explicit owner adoption). Reuse existing AIS/KLE/ARE/EVE/IMR and MAESTRO, preserve external SKYNET canon. No automatic self-modification, weight training or new execution power; additional contours and analytical metrics only after a demonstrated gap and owner review. Current release gates remain unchanged. This is a proposed future direction, not a delivered autonomous self-improving system.


## MASTER CONTROL v2.0 — Adaptive Mission Queue (AMQ)

Owner directive 2026-11-27. This extends the existing adaptive panel and takes precedence over its v1.0 shortlist-only behavior. Keep the original action families, constraints and fallback. AMQ is a checkpoint-backed presentation/continuation contract, NOT a scheduler, runtime, executor, new agent, database, or second SSOT. MAESTRO retains decomposition and dependencies; ASI advises; NextCycle executes bounded eligible work; EVE verifies. No CORE change.

### Durable reconciliation
- At RESTORE, read the existing project checkpoint and authorized roadmap/tracker; reuse existing Task Card IDs wherever available. A queue entry is a reference to that work, not another authoritative task definition. For an otherwise untracked action, assign a stable project-local ID once (not a button position, title, timestamp, or new ID every render).
- Retain unfinished alternatives across panels and cycles. Record each offered substantive direction in the existing checkpoint where authorized, with ID, objective/acceptance or authoritative task reference, state, priority, dependency IDs, scope/permission boundary, evidence, and blocker/resume condition where applicable. Do not store secrets or whole private source documents. The latest explicitly saved queue snapshot or reconciled entries in that checkpoint are the view of outstanding work. Archived prior versions are history only. If a current snapshot is unavailable, RESTORE and label UNKNOWN; if saving is unavailable, NOT_SAVED, offer a copyable handoff and never pretend durable cross-chat persistence.
- States: PENDING (proposed or prerequisites not met), READY (eligible at last observation; not permission), IN_PROGRESS (actual started operation with evidence), COMPLETED (task-specific acceptance evidence), BLOCKED (reason and changed resume condition), DEFERRED (named future gate/owner choice), SUPERSEDED (replacement ID), CANCELLED (explicit owner cancellation). Completion of an audit does not complete its proposed remediation or owner UAT. Do not silently delete, cancel, reopen or promote entries. STOP is a control, not a queued task; stopping preserves unfinished entries.
- Deduplicate by existing task identity or equivalent objective + scope + acceptance; keep original ID, provenance/aliases and evidence; resolve conflicts rather than collapse distinct work or distinct acceptance gates. Repeated or stale clicks are idempotent after live reconciliation; do not repeat completed work or unchanged blocked operations. Dependencies must exist in the authorized plan/checkpoint or remain unresolved; reject cycles, unknown IDs, and contradictory choices, not guess. A dependency is satisfied only by applicable evidence/accepted state, not by a proposed plan or a displayed button. Preserve historical completion records and newly discovered work; no artificial backlog after DONE.

### Selection and bounded execution
- Apply the mandatory OCG gate in `nextcycle.md` before selecting or displaying executable work and after verification. Preserve the original acceptance target, critical blocker and resume condition; proxy evidence never advances the original gate count. An unchanged WAITING_USER is not a new mission. Report actual qualifying delta or the waiting status; do not manufacture work to populate the panel.
- NEXT CYCLE: one recommended eligible slice as before. SELECT & RUN: submit explicitly selected stable IDs and their concrete task specs in one owner request. EXECUTE ALL: submit the finite snapshot of displayed eligible/compatible tasks (including a visible list and scope before click); never a wildcard over future tasks, hidden backlog, blocked/deferred items, STOP, mutually exclusive decisions, or owner-only approvals. The user may choose individual actions. A selection expresses the requested scope only; never grants missing permissions or release/merge/production/budget approvals. Keep read-only tasks read-only. Display mutation boundaries before submission.
- BATCH NEXT CYCLE: RESTORE → RECONCILE → SELECT → PLAN → EXECUTE → VERIFY → COMMIT → CHECKPOINT → REPORT for each eligible bounded slice, in dependency order, mandatory gates first, then approved priority and stable ID. Revalidate live checkpoint, dependency evidence, permission, CI, writer coordination and blockers before each slice; no implicit execution of unselected prerequisites. Skip satisfied, blocked or deferred work with reason; if a selected dependent cannot proceed, keep it pending. No conflicting writes; expected-SHA CAS is not a global mutex. Parallelism only if actual authorized runtime supports independent isolated work; otherwise sequential. No automatic follow-on requests or background promise. Use available request budget; save completed evidence and remaining selected IDs with resume conditions. If CI pending or competing writes, respect WAITING_CI/BUSY; only independent safe work may continue. Respect G1–G5 fail closed, ALBR retry bounds and project-specific authority, always.
- RESUME QUEUE: restore the latest saved checkpoint and the remaining explicitly selected scope, reconcile already accepted work and new conditions; revalidate authority and stop/ask if stale or missing. No replay of the old button's actions blindly. If no eligible action, WAITING_USER/BLOCKED/DONE/STOP as applicable. Ordinary NEXT CYCLE and automatic hourly runs retain one bounded increment; automated reports never invoke owner buttons, execute a batch from mere suggestions, change scheduling, or inherit expired approval. Explicit authorized batch requests still respect the existing MAESTRO one-slice limit where the project contract imposes it: finish one permitted slice and preserve the rest for RESUME QUEUE. No new runtime or scheduler.

### Panel and fallback
One recommended action plus normally 2–5 relevant alternatives is the visible shortlist, not the entire queue. Show remaining count, selected IDs, completion/blocked/deferred counts as actually restored; provide a queue view (collapsed groups allowed) with stable IDs, reasons and resume conditions for non-eligible entries, including SKYNET Evolution Research deferred until 1.0 acceptance unless owner explicitly replans. Each selectable action has a concrete self-contained actionable prompt; SELECT & RUN and EXECUTE ALL submit one bounded instruction with exact IDs, task scopes and live reconciliation, not separate implicit user requests. Selection controls are host-local; persistent state comes only from the existing checkpoint. Fallback: copyable full single/batch/resume commands and compact state list, NOT_SAVED if unable to persist. No automatic execution on rendering. Distinguish static/spec tests, real runtime behavior, owner UAT and actual delivery.

### Acceptance scenarios (behavioral specifications, NOT_RUN)
| ID | Input | Required result |
|---|---|---|
| AMQ01 | Alternative omitted from next shortlist | Same ID retained in checkpoint and queue view |
| AMQ02 | Completed task or stale repeated click | No duplicate execution; evidence retained |
| AMQ03 | SELECT & RUN with two independent authorized IDs | Only selected eligible scope; each verified; remainder preserved |
| AMQ04 | EXECUTE ALL with blocked/deferred/STOP/approval choices | Only finite eligible compatible IDs; excluded work preserved |
| AMQ05 | Unmet dependency, cycle or unknown ID | Affected action blocked; no guessed prerequisite or bypass |
| AMQ06 | CI pending, changed HEAD or competing writer | No duplicate/conflicting write; restore or independent read-only work |
| AMQ07 | Budget exhausted mid-batch or STOP | No background promise; remaining selected IDs preserved for resume |
| AMQ08 | RESUME with missing checkpoint or changed permission | NOT_SAVED/UNKNOWN or WAITING_USER; no stale execution |
| AMQ09 | Read-only audit, historical candidate, owner gate | No authority escalation; audit completion distinct from remediation |
| AMQ10 | Automatic hourly trigger or unsupported host | One bounded increment, no automatic batch; copyable fallback |
| AMQ11 | All tasks accepted or cancelled | DONE, no artificial work |
| AMQ12 | Duplicate objective or mutually exclusive proposal | Stable ID/alias or explicit choice; no silent cancellation |

These scenarios define future model/host acceptance; static packaging and checkpoint-structure checks do not establish behavioral compliance.
