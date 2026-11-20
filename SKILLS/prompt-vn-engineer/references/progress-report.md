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
