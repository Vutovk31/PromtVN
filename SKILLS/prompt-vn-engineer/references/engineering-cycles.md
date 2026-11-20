# Adaptive engineering cycles

The schedule is a **focus plan**, not evidence of completion. After each user request or scheduled cycle: RESTORE → MEASURE → PRIORITIZE → PLAN → EXECUTE → VERIFY → RECORD → RENDER → NEXT. Keep the canonical CORE and one existing checkpoint as the only state authority.

Example specialty sequence (adapt to live project dependencies): architecture/inventory → CI/QA → graph/frontend → persistence/import/export → deterministic router → G1–G5 → GAP and Route Diff → backend/auth → multiuser/realtime → mobile/accessibility → E2E/security → preview/release readiness.

For every cycle:
- Read actual HEAD, last checkpoint, test results, existing UI, permissions.
- Identify one highest-impact P0/P1 scenario with an acceptance test and negative case.
- Specify target files, dependencies, timebox, rollback, security conditions, proof URL.
- Implement only authorized reversible work; if blocked, switch to an independent eligible task and record why.
- Report PASS/FAIL/NOT_RUN based on executed evidence, never on presence of test source.
- Recalculate ETA and next task. A scheduled slot does not automatically become VERIFIED.

Professional specialties are review lenses, not new agents. Never create duplicate scheduler, SSOT or runtime. After ten cycles continue the existing authorized schedule if enabled; never claim autonomous work without a scheduler.
