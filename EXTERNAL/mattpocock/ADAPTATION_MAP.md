# Adaptation map — Matt Pocock → PromtVN → existing infrastructure

| Matt official Skill | PromtVN adaptation | Existing system / overlap | Decision |
|---|---|---|---|
| ask-matt | ask-promtvn | MAESTRO router | EXTEND without duplicate runtime |
| setup-matt-pocock-skills | project-preflight + bootstrap docs | PROJECT OS / project SSOT | REUSE, do not alter remote automatically |
| grilling, grill-me, grill-with-docs | discovery-interview + Question Engine | PROJECT OS 01/03, TOTAL | EXTEND |
| domain-modeling | domain-model | project glossary & ADR | REUSE |
| research | research-with-citations | SynapseGrid/Radar | REUSE no second Radar |
| prototype | prototype-decision | CD and product discovery | EXTEND |
| to-spec | project-definition | Project OS 04 | REUSE |
| to-tickets | to-task-cards | MAESTRO/MATS DAG | REUSE, no new issue tracker |
| wayfinder | Question Engine decision DAG | project discovery | EXTEND, avoid duplicating task DAG |
| tdd | tdd-vertical-slice | AES tests / product CI | REUSE |
| implement / implement-spec | implement-verified | MATS/AES actual worker | REUSE, **not** executor replacement |
| codebase-design | architecture-review | Project OS 05 | EXTEND |
| improve-codebase-architecture | architecture-review | read-only hotspots | EXTEND |
| code-review | two-axis-review | AES/MATS verifier | REUSE, independent only if actually available |
| pr | release-check | CI and product owner gates | REUSE |
| diagnosing-bugs | diagnose-rca | AES Verified Root Cause Gate | REUSE; don't fork RCA runtime |
| retro | project-retro | TPSCH evolution & QA | EXTEND |
| wizard | human-approval-wizard | owner gates | EXTEND without credential ingestion |
| handoff | context-handoff | durable checkpoints | REUSE |
| writing-for-agents | AGENTS.md + skill contract | PromtVN pointer economy | EXTEND |

**No empirical speed/quality gain has been demonstrated for PromtVN**. All crosswalk decisions are design proposals until real A/B controlled cases pass.
