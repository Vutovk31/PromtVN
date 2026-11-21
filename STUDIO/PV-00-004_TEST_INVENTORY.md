# PV-00-004 — actual test command inventory and UAT coverage
Date 2026-11-21. Source of truth: `.github/workflows/studio-unit.yml` inspected at blob `e949b5d6eb74e8262a555797438b34aa5098f2ec`. **Mapping ≠ test execution**.

## Commands in existing CI
```sh
node --version
node STUDIO/collaboration-core.test.mjs
node STUDIO/engineering-timeline.test.mjs
node STUDIO/deterministic-router.test.mjs
node STUDIO/project-plan.test.mjs
node STUDIO/route-diff.test.mjs
node STUDIO/gap-register.test.mjs
node STUDIO/dd-knowledge-intake.test.mjs
node STUDIO/graph-readiness.test.mjs
node STUDIO/graph-editor.test.mjs
node STUDIO/studio-acceptance.test.mjs
CHROME_BIN=/usr/bin/google-chrome node STUDIO/studio-browser-acceptance.mjs
node STUDIO/studio-ui-contract.test.mjs
python3 SKILLS/prompt-vn-engineer/scripts/validate_skill.py
python3 -m unittest discover -s SKILLS/prompt-vn-engineer/scripts -p 'test_*.py'
```
No new dependencies or schedulers required.

## UAT-01 traceability (not all steps currently tested)
| Step | Existing evidence path | Coverage status / remaining gap |
|---|---|---|
| 1. Visible LOCAL BETA / SIMULATION_ONLY notice | HTML header, `studio-ui-contract.test.mjs`, `studio-browser-acceptance.mjs` | **GAP found:** header displayed `SIMULATION ≠ LIVE RUN`, but lacked explicit `LOCAL BETA` label. Repair: visible disclosure + static and real browser assertions. |
| 2. User intent and route | `project-plan.test.mjs`, `deterministic-router.test.mjs`, `studio-browser-acceptance.mjs` | PARTIAL: synthetic plan/route checks, clean user input journey not independently proven |
| 3. Canon references / G1–G5 | `graph-readiness.test.mjs`, `studio-ui-contract.test.mjs`, open issue #1 | PARTIAL: 30 node binding provenance and all real references need independent acceptance |
| 4. Invalid reorder + Undo/Redo | `graph-editor.test.mjs`, `studio-browser-acceptance.mjs` | COVERED in synthetic Chromium scenarios, exact-SHA execution still required |
| 5. Local save/reload and corrupt import | `studio-acceptance.test.mjs`, `studio-browser-acceptance.mjs` | PARTIAL: actual reload covered; separate clean-profile corrupt import negative evidence to confirm |
| 6. Export plan with provenance / SIMULATION_ONLY | `studio-ui-contract.test.mjs`, `studio-browser-acceptance.mjs` | PARTIAL: simulation trace mode exists; actual task-plan export and complete provenance receipt need review |
| 7. Exact-SHA CI + clean install + owner UAT | workflow `studio-unit.yml`; `STUDIO/ENGINEERING_CHECKPOINT_01.md` | CI exists; owner UAT and clean-machine install **NOT_RUN** |

## Change and acceptance
- Fix only verified UAT-01 step 1 disclosure in the existing HTML and its existing tests; no new subsystem.
- Verify GitHub exact-SHA CI after code/test changes. PASS of UAT step 1 requires browser visibility assertion success, not only matching HTML source.
- NEXT: `PV-00-007` actual user journeys; prioritize uncovered functional P0 (real plan export / canonical bindings), not additional documents.
