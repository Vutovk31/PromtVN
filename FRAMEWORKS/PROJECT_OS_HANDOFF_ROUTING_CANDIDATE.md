# PROJECT OS handoff and routing — compatibility contract (candidate)

Status: PROPOSED · isolated feature branch · no authority/runtime replacement.
Source: PROJECT OS PROMPT SYSTEM CANON v1.2 (2026-09-14), Modules 01–13 v1.1 in Google Drive. Current PromtVN reference: CORE/MASTER_PROTOCOL.md, CORE/ROUTER.md, CORE/AUTHORITY_AND_SSOT.md, FRAMEWORKS/PROJECT_OS_01_13.md.

## Purpose

This document specifies an *interface* between existing modules and Skills. It does not create an executor, scheduler, authorization layer, independent project canon, or change the existing 12-step adaptive routine.

## Routing precedence (from historical PROJECT OS)

Evaluate in order, with no fall-through when a higher-priority condition applies:

1. Terminal state: return final verdict and evidence; do not dispatch.
2. Owner authorization required: stop at the existing AES/product Owner Gate.
3. Ambiguous authority, missing/corrupt canon: route to Module 11 (Canon Recovery); remain BLOCKED until resolved.
4. Approved canon change or drift: route to Module 12 (Change & Drift Control); never self-approve.
5. Long-running mission, restart, checkpoint, quota interruption: route to Module 13 (Execution Observatory) as a *supervision contract*; actual runtime remains MATS when active.
6. Module-specific conditional next route.
7. Module-specific default route.
8. Unresolved routing ambiguity: BLOCKED/UNKNOWN with evidence and one NEXT_BEST_ACTION.

The SHORT/STANDARD/DEEP classifier controls *depth of work*, not this exception precedence. Never infer permission to execute from a routing decision.

## Shared terminal envelope (interface only)

Every major module result should provide:

- `VERDICT`: a value defined by that module's **own canonical contract**, preserved verbatim; do not invent a global enum or reinterpret the result.
- `BLOCKERS`: explicit list or `NONE`.
- `OPEN_TBDS`: explicit list or `NONE`.
- `NEXT_BEST_ACTION`: exactly one bounded operational action.
- `HANDOFF_PACKAGE`:
  - `artifact_type`: module-defined type.
  - `required_next_input_for`: module-defined next consumer(s).
  - `fields`: payload exactly as required by the originating module's original contract.
  - provenance pointer(s): canonical source, version/commit or document ID, and evidence references, when available.

**Do not flatten module-specific payloads into a single universal schema.** The envelope is common; payload fields remain module-specific. Missing mandatory payload fields cause a blocked handoff, not invented values.

## Two confirmed examples

### Module 07 — AES Integration

Historical `artifact_type: EXECUTION_EVIDENCE`. Required fields: `work_package_id`, `canon_refs`, `execution_result`, `exact_changeset`, `implementation_evidence`, `test_evidence`, `regression_evidence`, `artifact_identity`, `blockers`, `open_tbds`, `canon_change_proposal`, `roadmap_state_update`, `verdict`, `next_best_action`.

Possible verdicts per original adapter: `NOT_EXECUTION_READY`, `IN_PROGRESS`, `IMPLEMENTED_NOT_VERIFIED`, `VERIFIED_GREEN`, `VERIFIED_RED`, `BLOCKED`, `OWNER_ACTION_REQUIRED`.

### Module 08 — Audit & Verification

Historical `artifact_type: AUDIT_PACKAGE`. Required fields: `level1_verdict`, `level2_verdict`, `evidence_register`, `drift_register`, `root_causes`, `disposition`, `what_not_to_change`, `remediation_spec`, `acceptance_plan`, `final_arbiter_verdict`, `canon_changeset_proposal`, `roadmap_change_proposal`, `blockers`, `open_tbds`, `next_best_action`.

Module 08 is READ ONLY / DEVELOPMENT STOP until audit verdict; the adapter must not implement remediation. Preserve the canonical independent Two-Level Audit procedure and final arbiter verdict.

## Acceptance cases (not executed here)

- Terminal result never starts a new module.
- Missing owner gate never becomes implied approval.
- Missing/corrupt canon goes to Module 11 and stays blocked.
- Canon drift goes to Module 12 without automatic write.
- Long-running checkpoint uses Module 13 without creating a new runtime.
- Module 07 payload is rejected when `artifact_identity` or test evidence is missing.
- Module 08 audit produces no code changes and preserves final arbiter verdict.
- Every result has one bounded next action and explicit unknowns.
- SHORT classification never overrides authority precedence.
- No duplicate canon, scheduler, tracker or worker is created.

## Integration constraints

Before wiring this candidate into CORE/ROUTER.md or Skills, inventory the complete repository tree and verify equivalent contracts in FRAMEWORKS, SKILLS and TEMPLATES. Compare originals of Modules 01–13 and AES/MATS policies; document exact duplicates and resolve source ownership. This file is a non-executable compatibility draft until those gates pass.
