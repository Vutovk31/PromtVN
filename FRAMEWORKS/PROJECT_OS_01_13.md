# PROJECT OS: mapping 01–13 (proposed crosswalk)

| Модуль | Назначение | PromtVN pointers | Право исполнения |
|---|---|---|---|
| 01 Intake & Validation | привести intent к определённой проблеме | discovery-interview, PROJECT_BRIEF | owner |
| 02 Research & Alternatives | первоисточники, варианты, ограничения | research-with-citations | чтение, Radar reuse |
| 03 Product Strategy | value, segment, non-goals, economics | PROJECT_PASSPORT, PRD | TOTAL / owner |
| 04 Requirements | PRD, user stories, NFR, acceptance | project-definition | PRD owner |
| 05 Architecture | module seams, API/data ownership, migration, ADR | architecture-review, ADR | owner gate для существенных изменений |
| 06 Roadmap & Decomposition | проверяемые vertical slices, blocking DAG | to-task-cards | existing issue tracker/MATS |
| 07 AES Integration | task contract, authority, handoff | implement-verified | AES/MATS execution |
| 08 Audit & Verification | tests, safety, two-axis review | verify-evidence | reviewer, independent when available |
| 09 Release Readiness | target smoke, CI, packaging, rollback | release-check | owner/release gate |
| 10 Evolution | retro, Skill eval и устранение дрейфа | project-retro, skill-evaluation | controlled changes |
| 11 Canon Recovery | checkpoints и контекст | context-handoff | read state; no replay |
| 12 Change & Drift Control | RCA, ADR, changesets | diagnose-rca | AES policy |
| 13 Execution Observatory | evidence, cost/latency/quality | verify-evidence | MATS runtime owns observations |

Это архитектурная карта, отражающая доступный `PROJECT_OS_MASTER_v1.0.md` и исторический `TPSCH_ENGINEERING_DIALOGUE_LOG.md`. Наличие строк не доказывает существование законченного кода для каждого модуля.

## Historical contract reconciliation

The table above is a **crosswalk**, not the complete 13-module canonical contracts. For routing precedence, terminal envelope, and verified Module 07/08 payload fields, see `PROJECT_OS_HANDOFF_ROUTING_CANDIDATE.md`. Original module-specific payloads and verdicts remain authoritative; do not replace them with a generic payload. All other modules' field-by-field mappings remain `UNVERIFIED` until their original sources are checked. Do not create another runtime or change owner authority.
