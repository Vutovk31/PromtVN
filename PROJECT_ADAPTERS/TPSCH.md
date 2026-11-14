# Project adapter: TPSCH

**Canon pointer / source:** TPSCH_KB_ENGINEERING_AUDIT_2026-11-08.md; earlier TPSCH QA
**Status:** SOURCE-RECOVERED / proposed portable adaptation. Live state UNKNOWN until checked.

## Rules and boundaries

TPSCH is control/evidence/governance over current projects, not another orchestrator. Historical local QA reported 27/27 unit tests and four evidence stages but browser E2E NOT VERIFIED. Owner decision: do not duplicate AES Verified Root Cause Gate or MATS EvidenceVerifier. First useful increment: read-only readiness/evidence gap report against an existing task contract. Pilot: three synthetic Task Cards, one ready, one missing acceptance, one missing authority; compare result to known expectations; no production changes.

## Mandatory check before work

Identify current repo/branch/SHA, active owner gates, actual runtime and latest evidence; if any unavailable, mark UNKNOWN. This adapter NEVER authorizes a mutation or overrides current canonical contract.
