# Architecture playbook — умеренная сложность, проверяемые границы

- Прежде чем писать код, выписать domain entities, use cases, invariants, data lifecycle, security boundaries, critical NFR and failure modes.
- **Modular monolith first**, если нет измеренных оснований для разделения: масштаб деплоя, независимое владение командами, разные требования изоляции/доступности. Сервисы только с осознанной ценой сложности.
- Внутри модуля — глубокая реализация за маленьким устойчивым interface: контракт включает ошибки, invariants, sequencing, permissions, performance. Изучить подход Matt `codebase-design`.
- Обозначить data owner per entity; избегать двусторонних write-flow и общих таблиц без boundary.
- Contract-first для внешних интеграций: OpenAPI/JSON Schema, ошибки, versioning, backwards compatibility, idempotency и timeout.
- Миграции опасных схем: expand → migrate batches → contract, откат и тестирование реальных данных на обезличенной копии.
- API: input validation, authentication, authorization, rate limits, auditing, secrets management, idempotency keys for mutation/retries.
- DB: migrations committed, constraints/indexes, transaction boundaries, backup/restore drill, privacy retention, no plaintext secrets.
- Cross-cutting: structured logs, trace/correlation IDs, metrics, cost budgets, incident response, disaster recovery.
- ADR только когда решение сложно откатить, неочевидно без контекста и есть реальные альтернативы; иначе Task Card с rationale.
- Не добавлять инфраструктуру «на будущее» ради эстетики архитектурной диаграммы. Измерять impact code ownership и изменение публичного interface.

Содержимое этого playbook — **PROPOSED синтез** из исторических материалов и общепринятых инженерных практик; не объявлять все пункты решением пользователя для конкретного продукта.
