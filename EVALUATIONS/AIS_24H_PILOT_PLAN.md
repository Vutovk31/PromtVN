# PromtVN AIS — 24h pilot plan

**Status:** SCHEDULED (automation confirmed by service), first local PoC executed in current interactive session; later hourly results NOT YET OBSERVED.

- Automation ID: `Automation_dbce209ed08481918afa68f52ce001a5`
- Time zone: Europe/Moscow
- First scheduled trigger: 2026-11-14 00:05
- RRULE: `FREQ=HOURLY;COUNT=24` (24 scheduled events through 2026-11-14 23:05)
- Manual run-now: accepted with inline execution in current conversation; it does not prove a future hourly environment has the same access.
- Existing TPSCH hourly task is separate and unchanged.

## Per-cycle gate

1. Inspect canonical PromtVN GitHub (if accessible), compare actual baseline and prior evidence.
2. Select one of the ten improvement backlog entries not done already.
3. Target a measured failure, or label hypothesis only; never imply a tested gain from static prose.
4. Make at most one bounded reversible draft/branch candidate, with source, QA and rollback.
5. No `main`/production writes; no merges/releases; stop if permissions or current runner state unknown.
6. Record actual changes made and absent. If nothing eligible, emit `NO_ELIGIBLE_WORK` instead of fictitious progress.

## End-of-pilot decision

Demand reproducible results and comparability; list successful and failed hypotheses, actual file/branch SHAs, unresolved conflicts, security findings and suggested adoption/rollback. Owner decision is required before canon promotion.
