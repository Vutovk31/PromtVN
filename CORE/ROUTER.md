# Router — подбирать процесс по характеру задачи

## Три масштаба

| Уровень | Подходит | Минимальный артефакт | Тесты и разрешения |
|---|---|---|---|
| SHORT | разовое исправление, уточнение, обратимая локальная правка | Task Brief + evidence | узкая проверка, обязательный scope |
| STANDARD | функция, несколько файлов, новая интеграция без значимых продуктовых развилок | PRD-lite + Task Cards + QA | baseline regression, review, handoff |
| DEEP | новый продукт, architecture/data/security/cost/risk, multi-agent roadmap | Product Charter + PRD + Architecture/ADR + DAG + QA/Risk + checkpoint | full gate, owner approval, relevant E2E/field evidence |

## Режимы намерения

| Намерение | Primary Skill | Вторичные (при необходимости) |
|---|---|---|
| Новая идея/неясный продукт | discovery-interview | research-with-citations, project-definition, architecture-review |
| Улучшить существующий продукт | project-preflight | discovery-interview, to-task-cards, verify-evidence |
| Спроектировать систему | architecture-review | domain-model, design-system-review |
| Перевести разговор в требования | project-definition | to-task-cards |
| Спланировать несколько задач | to-task-cards | project-preflight |
| Написать код | implement-verified | tdd-vertical-slice, two-axis-review |
| Ошибка / падение | diagnose-rca | regression-proof |
| Провести приёмку | verify-evidence | two-axis-review, design-system-review |
| Неясно, какой Skill выбрать | ask-promtvn | project-preflight |
| Передать проект другому ИИ | context-handoff | knowledge-ingest |
| Извлечь опыт из ZIP/видео | knowledge-ingest | research-with-citations, skill-evaluation |
| Рефакторинг | architecture-review | diagnose-rca, verify-evidence |
| Вопрос дизайна | design-system-review | prototype-decision |

## Skill W — дерево развития проекта

Команды `skill W` и `skill Warcraft` включают один режим для любого проекта. Определи проверяемое условие победы. Восстанови существующие Task Cards и зависимости. Покажи разделы и пункты, а ближайший доступный пункт раскрой до действий с устойчивыми номерами (например, 1.2.1). Для действия укажи результат, предшественников и проверку приёмки.

По запросу «только карта» покажи дерево и остановись. По запросу «начни» или при обычном вызове выполняй доступные действия в пределах согласованной задачи. Открывай зависимый шаг после подтверждения обязательных предшественников. При внешнем блокере переходи к независимой ветви. Запиши доказательство, блокеры и следующий открытый шаг в текущий checkpoint. По команде «продолжай» сверь checkpoint с фактическим состоянием. Заверши проект сквозной проверкой условия победы.

## Контроль переходов

- `INTAKE → SPEC`: установлен пользовательский результат и принципиальные решения; нет неразрешённых противоречий по scope.
- `SPEC → EXECUTE`: известны репозиторий/база, разрешения, task contract, тестовые seams, gates.
- `EXECUTE → VERIFY`: есть фактические изменения/артефакты; фиксирована проверяемая версия.
- `VERIFY → DELIVER`: все обязательные критерии имеют evidence с актуальным SHA/средой; остальные помечены явно.
- `RELEASE`: отдельная политика, CI, owner action и реальные целевые smoke/e2e/field tests.

## Полномочия

Применять канонический AES Product Decision Layer L0–L5: внешние необратимые, коммерческие, архитектурные, legal/privacy/security решения и затраты передавать Owner Gate по действующему policy. Обозначения уровня в этом документе — указатели на действующий AES, не новая реализация авторизации.
