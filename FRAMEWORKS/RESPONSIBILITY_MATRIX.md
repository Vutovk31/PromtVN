# Кто чем владеет — не смешивать роли

| Система | Сохраняемая роль | PromtVN использует | Не делать |
|---|---|---|---|
| **TAS/TOTAL** | стратегический обзор и целостность продукта, оценка эффекта/ограничений | Product Charter, complete-outcome review | новый стратегический runtime |
| **AES/AS / UniPromt** | исполнимые контракты, authority, Verified RCA, state handoff, эволюция протоколов | cite and reuse actual policy | форк AES, обход L4–L5 |
| **MAESTRO** | intake/decomposition/routing/coordination methodology | routing and Task Card language | отдельный планировщик поверх MATS |
| **MATS** | портфель, runtime workers, DAG, router, budget, leases, verification, durable state | thin adapters after actual capability checks | второй scheduler, memory DB, duplicates |
| **TPSCH** | control/evidence/governance и архитектурная готовность, измеримый результат | readiness/evidence standards | новый оркестратор и отдельный SSOT |
| **SKYNET / PROJECT OS** | стандарты подготовки, управления и качества, 01–13 | requirements/acceptance | копия Project OS для каждого продукта |
| **SynapseGrid / Global Tool Radar** | исследование инструментов, знания/провенанс, Radar | read pointers, reuse research | второй Radar или private knowledge store |
| **DESIGN/CD/DSX/CDS/ADS/DS-QA** | дизайн-токены, UX, визуал, motion, quality | design brief & visual QA | красивый макет вместо работающего UI |
| **Agent Network** | отдельная локальная Node/Vite/Codex CLI миссионная оболочка (описание 11.11) | understand roles/contracts | считать встроенной в MATS/MEDS без live proof |
| **PromtVN** | переносимая библиотека правил/адаптаций/Skills, загрузка по указателям | один вход для разных ИИ | хранить там runtime state/credentials/CI truth |

## Конфликт обнаруженных источников

- WHAM README (ранний Quick Replies) против `WHAM-PROJECT-RULES.md` (Workspace 22 направлений): **исторически разный scope/сборки**. Текущий код и матрица приёмки обязательны для факта, а не простой выбор самого свежего текста.
- VHM инструкции 08.11 vs 11.11: старый Web First и строгие аналоги остаются, но добавлены обычный/глубокий/тендерный режимы и профиль цены. Сохранять назначение выдачи Hunter vs Matcher vs тендер.
- MATS 06.11 `BETA_PARTIAL_PAUSED...` и отдельные GitHub отчёты о фазах VERIFIED_GREEN: **разные milestones и времена**, нет автоматического вывода о текущем active runtime.
- Matt Pocock: 27 опубликованных Skills и 39 файлов SKILL.md в дереве; 12 misc/in-progress — НЕ промотированные рабочие навыки.
