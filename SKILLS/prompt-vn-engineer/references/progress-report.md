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

After each substantive answer in active mode, end with a contextual MASTER CONTROL panel (including audit, planning, implementation, verification, blocked and completed states). Exclude simple unrelated Q&A outside the mode. An explicit request to omit the panel takes precedence. The panel is a view of the existing checkpoint/roadmap, never a second task store or executor.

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
