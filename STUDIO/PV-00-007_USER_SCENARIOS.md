# PV-00-007 — current user scenarios and acceptance evidence

Date: 2026-11-21. Scope: **LOCAL BETA / SIMULATION_ONLY**. Scenarios are grounded in `STUDIO/BETA_SCOPE_AND_UAT_CONTRACT.md`, `README.md`, `.github/workflows/studio-unit.yml` and the actual Chromium acceptance script. These are **test scenarios**, not claims of full owner UAT.

## S-01 — first launch and honest product boundary
- Given clean browser profile and Studio HTML from a known SHA, when the user opens Studio, then visible header displays `LOCAL BETA / SIMULATION_ONLY` and no claim of live execution.
- Automated evidence: `STUDIO/studio-browser-acceptance.mjs` checks visible `#beta-disclosure` and `role=status`; `STUDIO/studio-ui-contract.test.mjs` checks the HTML contract.
- Negative: hidden or missing label = FAIL. Owner UAT = NOT_RUN.

## S-02 — planning from a user task with incomplete scope
- Given a task description, ten scope dimensions default UNKNOWN; requesting a plan must block with UNKNOWN_SCOPE and leave the graph unmodified.
- After explicit scope selection, the deterministic route is shown and graph populated. Test example `newProduct=yes` yields DEEP, labeled SIMULATION_ONLY.
- Automated evidence: `STUDIO/studio-browser-acceptance.mjs`, `STUDIO/project-plan.test.mjs`, `STUDIO/deterministic-router.test.mjs`.
- Gap: exact read-only repository audit brief in UAT contract has not been exercised by a human. Owner UAT = NOT_RUN.

## S-03 — reversible graph edits, mandatory gates
- User edits node order or connects S0→G1, then Undo/Redo restores prior states; synthetic S0→G1→G2→G3→G4→G5→S11 route is required.
- Negative: S0→S11 shortcut must produce GATE_BYPASS on preflight; G2-before-G1 must produce ORDER_CONFLICT; neither may overwrite persisted safe graph.
- Automated evidence: `STUDIO/graph-editor.test.mjs`, `STUDIO/studio-acceptance.test.mjs`, `STUDIO/studio-browser-acceptance.mjs`.

## S-04 — save, reopen, corruption safety
- User saves graph, reloads browser, sees identical edges and still sees simulation disclaimer. Invalid stored JSON is rejected without mutating live graph. Invalid cycle is rejected.
- Automated evidence: `STUDIO/studio-browser-acceptance.mjs` (includes additional disclaimer-after-reload regression in PV-00-007), `STUDIO/studio-acceptance.test.mjs`.
- Browser closure and restart on a real user machine: NOT_RUN.

## S-05 — plan/export evidence, not fictional execution
- Exported plan/trace must identify `SIMULATION_ONLY` and provenance; it cannot state that repository audit was performed or code was changed without real execution receipt.
- Existing trace export code includes `mode:'SIMULATION_ONLY'` in Studio HTML; this is **source inspection**, not a complete downloaded-export UAT.
- Gap: automated download payload inspection, full Task Card provenance and owner inspection remain NOT_VERIFIED.

## S-06 — installation, ownership, cross-browser
- Local beta clean-checkout launch and install instructions; Chrome exact-SHA CI; owner acceptance on target machine.
- GitHub Actions confirms CI only for exact SHA; clean install, owner signoff, iPhone Safari and two-user server isolation are NOT_RUN or OUT_OF_SCOPE for LOCAL BETA.

## Execution and release gate
- Last verified pre-change CI: `28908afe5abdbb54e064669073d432689fe36d91`, GitHub Actions #44917065339 **SUCCESS** (exact SHA).
- New scenario regression candidate: `741cc0beb6436c75c5eda11127699b93dc6644f8`. Must inspect exact-SHA GitHub Actions before marking this test PASS.
- `PV-00-007` documentation PASS, new browser regression COMMITTED_CANDIDATE until CI; owner UAT NOT_RUN.
- Next P0: `PV-00-008` consolidate release blockers from checkpoint + GitHub Issues; prioritize the missing real plan export evidence and explicit packaging before claims of beta acceptance.
- Rollback: revert regression `741cc0b` and this scenario document; no `main` or production changes.
