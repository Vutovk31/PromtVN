# Project adapter: MATS

**Canon pointer / source:** Vutovk31/MATS; MATS-UNIVERSAL-PROJECT-RULES.md
**Status:** SOURCE-RECOVERED / proposed portable adaptation. Live state UNKNOWN until checked.

## Rules and boundaries

MATS owns portfolio/task runtime, DAG, worker/lease, budgets, routing, policy, verification, checkpoint and next bounded task. Do NOT create a duplicate executor inside PromtVN. Restore actual Git/runtime/leases before work; FIRST_REMAINING_RED; each task has owner, allowed operations, evidence, budget/attempt bound and Outcome MET/PARTIAL/NOT_MET/UNVERIFIED. Historical packaged-beta paused and Phase4 reports cover different milestones; live state requires direct check. Pilot: read-only Task Card of a dormant synthetic project, verify that no second lease/worker starts and that an unknown check is not marked GREEN.

## Mandatory check before work

Identify current repo/branch/SHA, active owner gates, actual runtime and latest evidence; if any unavailable, mark UNKNOWN. This adapter NEVER authorizes a mutation or overrides current canonical contract.
