# Prompt VN v1.0 — Engineering checkpoint 01
Date: 2026-11-19
Branch: `engineering/v1-canonical-binding`
Base commit: `63f79978c0423d5af10b49e99a20a5360294d0e3`
Issue: #1

## RESTORE
Read `STUDIO/PromptVN_Workflow_Studio_v05.html` from the engineering branch and canonical files `AGENTS.md`, `CORE/MASTER_PROTOCOL.md`, `CORE/ROUTER.md`, `CORE/AUTHORITY_AND_SSOT.md`, `CORE/QUESTION_ENGINE.md`.

## AUDIT — actual node inventory
The UI dynamically creates **30 nodes**:
- 12 stages: `S0`–`S11`, corresponding to INTAKE, RESTORE, CLASSIFY, QUESTION, RESEARCH, DEFINE, DECOMPOSE, EXECUTE, VERIFY, EVIDENCE, DELIVER, LEARN.
- 13 modules: `M1`–`M13`, indexed by the actual MODULES array.
- 5 gates: `G1` OWNER GATE, `G2` CANON RECOVERY, `G3` DRIFT CONTROL, `G4` OBSERVATORY, `G5` AUDIT HOLD.

Existing node metadata names possible source paths but does **not** pin an immutable revision or verify an exact rule section. All 30 canonical bindings remain **UNKNOWN / NOT VERIFIED** until checked individually.

## HYPOTHESIS
A versioned node-to-source manifest with immutable commit SHA and validated section identifiers can provide traceable links without duplicating normative content. UI local overrides remain separate.

## ONE CHANGE
Created this read-only inventory checkpoint on the isolated engineering branch. No modifications to `CORE`, HTML runtime, or `main`.

## VERIFY
- Actual node construction logic inspected: PASS.
- Count derived from 12 STAGES + 13 MODULES + 5 literal gates: PASS (static source inspection).
- Browser E2E: NOT_RUN.
- Canonical per-node source verification: NOT_RUN.

## Acceptance backlog
1. P0 Canonical Binding Engine (#1)
2. P0 Adaptive SHORT/STANDARD/DEEP router with mandatory gates
3. P0 GAP Register (UNKNOWN ≠ GAP) and Route Diff/What-if
4. P1 End-to-end synthetic AutoPassport Mini pilot with real evidence and independent acceptance
5. P1 Cross-browser regression, security, provenance, and owner acceptance for v1.0

## NEXT_ACTION
Implement and test a single immutable canonical binding for `S0` (INTAKE), preserving all existing UI state and behavior.
