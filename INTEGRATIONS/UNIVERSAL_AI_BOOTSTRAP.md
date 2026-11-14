# Bootstrap any AI: ChatGPT / Codex / Claude / other

## Short message to paste after attaching PromtVN ZIP

> Используй прикреплённый пакет PromtVN v0.1.0 как **read-only методологию**. Прочитай `AGENTS.md`, `CORE/MASTER_PROTOCOL.md` и `CORE/ROUTER.md`. Для текущей задачи восстанови действующий канон, не создавай второй SSOT. Выбери SHORT/STANDARD/DEEP, а при существенной неопределённости проведи интервью по `CORE/QUESTION_ENGINE.md` и `QUESTION_BANK/DEEP_DISCOVERY.md`. После решений подготовь PRD/Task Cards, реализуй только разрешённое, проверь результат, сохрани evidence, checkpoint и NEXT_ACTION. Не объявляй инструменты установленными или проекты проверенными без фактов.

## Special intents

- `PromtVN: grill [idea]` — ask deep discovery questions.
- `PromtVN: build [feature]` — preflight → specification → tasks → implementation → evidence.
- `PromtVN: debug [symptom]` — reproduce and verify root cause before fix.
- `PromtVN: design [screen]` — CD directions → real UI prototype/implementation → DS-QA.
- `PromtVN: restore [project]` — evidence-based state recovery and no replay.
- `PromtVN: ingest [file]` — catalog and check the new skill/source.

**Caution:** A ChatGPT upload, a Codex directory and a Claude plugin have different tool capabilities; these names are conventions in text and do not automatically register executable commands.

## New versions

Add new archive documents under `SOURCE_ARCHIVE`, hash them and create source/claim entries, compare with existing canonical projects, update skills only for real outcomes, increment version, run static verification and save an export. Never rely exclusively on chatbot memory.
