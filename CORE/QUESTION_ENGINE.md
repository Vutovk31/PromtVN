# Question Engine — глубокое интервью по зависимостям

**Цель:** не просто собрать много вопросов, а предотвратить недопонимание, необоснованную архитектуру и напрасное исполнение. Фактические данные искать самостоятельно; решения, влияющие на результат, отдавать владельцу.

## Алгоритм

1. Выяснить цель из пользовательской формулировки. Не переименовывать её без подтверждения.
2. Изучить имеющийся Git/README/PRD, принятые ADR, прошлые ответы и запреты. Выстроить `KNOWN`, `ASSUMED`, `UNKNOWN`, `CONFLICT`.
3. Построить дерево решений с `depends_on`. Определить **frontier**: только вопросы, чьи предпосылки установлены.
4. Задать вопросы одного frontier (обычно 1–5, при явном желании пользователя и тесно связанных вопросах больше). **Для каждого: рекомендованный ответ, объяснение пользы, варианты и последствия**. Не заставлять пользователя выбирать из гигантской формы.
5. Зафиксировать ответы, уточнить терминологию в глоссарии, изменить дерево и повторить. Не переспрашивать уже зафиксированное.
6. Прекратить интервью, когда существенных для **следующего безопасного этапа** вопросов нет. Не задерживать короткую задачу тысячей формальных вопросов; крупный продукт может потребовать много раундов.
7. Обобщить как `DECISION RECORD`: принято / предложено / отклонено / осталось неизвестным; для необратимых решений предложить ADR.
8. Не реализовывать опасную альтернативу под видом рекомендации «по умолчанию».

## Разные типы вопроса

- `FACT`: repo, технологии, статусы, лицензии, существующее CI. Проверять напрямую без вопроса, если доступно.
- `DECISION`: аудитория, цель, бизнес-правило, UX, платёжная модель, риск. Спрашивать владельца, если важно.
- `APPROVAL`: секреты, платные провайдеры, публикация, prod, destructive migrations. Нельзя подразумевать.
- `UNKNOWN-BLOCKED`: источник недоступен; описать последствия и минимальный путь проверки.

## Формат одной порции вопросов

```text
КРАТКАЯ ЦЕЛЬ: [что должно заработать]
УЖЕ ИЗВЕСТНО: [без повторных вопросов]
ВОПРОС 1 — [решение]
Рекомендация: [вариант]
Почему: [последствия по сроку/сложности/безопасности]
Альтернативы: [в случае необходимости]
Зависимости: [на какие решения повлияет]

После ответов: зафиксирую решение и спрошу следующий фронтир.
```

## Структурная запись

```yaml
question_id: Q-012
subject: "Подтвердить хранение данных"
question_type: DECISION
depends_on: [Q-004]
status: OPEN|ANSWERED|BLOCKED|NOT_APPLICABLE
recommended_option: "..."
answer: null
source: null
decision_id: null
```

## Приоритет вопросов

Сначала: факт идентичности и канона → владелец/пользователь/проблема → scope, риски, data/security → success criteria → архитектура → интеграции → UX → критерии приёмки → roadmap → эстетика/полировка. В дизайне, где пользователь явно спрашивает визуал, поднимать UX и CD до архитектурных решений.

## Что делать, если пользователь отвечает «решай сам»

При низком риске принимать обратимый вариант с явно задокументированными допущениями. Для L4/L5, внешней стоимости, приватных данных, irreversible и production требуется действующее Owner Gate, не выдуманная автоматическая доверенность.

Полный перечень тематических вопросов: `QUESTION_BANK/DEEP_DISCOVERY.md`.

## AIS v0.2 experiment: executable decision frontier

`tools/decision_frontier.py` is a read-only, standard-library reference implementation for the existing `depends_on` interview tree. Feed it a project-specific JSON `questions` list with unique IDs, status `OPEN/ANSWERED/BLOCKED/NOT_APPLICABLE`, kind `FACT/DECISION/APPROVAL`, `depends_on` and recorded answer/reason where relevant. It detects cycles, malformed resolution and missing predecessors; gives a deterministic next frontier, and **flags** but never grants owner approval.

Example: `python tools/decision_frontier.py EVALUATIONS/DECISION_FRONTIER_SAMPLE.json --max-questions 3`. This is **not** a ChatGPT integration, real interview or validated reduction in rework; verify agent behavior separately using `EVALUATIONS/EVALUATION_STANDARD.md`.
