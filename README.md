
> **Workflow Studio:** owner-accepted visual editor v0.5 is available at [STUDIO/PromptVN_Workflow_Studio_v05.html](STUDIO/PromptVN_Workflow_Studio_v05.html) (2026-11-19). This is a local-only configuration and simulation interface; it is **not** a production agent runtime. The owner confirmed persistence across browser restarts. Full v1.0 acceptance remains pending: canonical rule provenance, real routing/mandatory gates, route diff, gap register, cross-browser evidence and an end-to-end project pilot. GitHub CORE remains the normative source. Do not treat SIMULATION_ONLY exports as execution evidence.

# PromtVN — Universal Engineering Brain Pack

**Статус:** `BASELINE · PORTABLE CORE · NOT PRODUCTION-RUNTIME` · **Версия:** `0.3.0` · **Дата исходной сборки:** `2026-11-14`.

> Единый переносимый набор инструкций, шаблонов, инженерных навыков и проектных адаптеров для ChatGPT, Codex, Claude Code и любых других совместимых ИИ. Не является обучением модели, автоматически подключаемым плагином, production-runtime, системой авторизации, вторым оркестратором или заменой действующего SSOT.

## Что он даёт

1. Восстанавливает **контекст и исходные решения** до работы.
2. Задаёт **адресные наводящие вопросы** по дереву решений, а не отмахивается общим промптом.
3. Превращает задачу в **PRD/ТЗ → архитектуру → Task Cards/Dependency DAG**.
4. Использует **существующие роли TAS/TOTAL, AES/AS/UniPromt, MAESTRO, MATS, TPSCH, SKYNET/Project OS 01–13 и CD/DSX/CDS/ADS/DS-QA**, не внедряя их повторно.
5. Требует **тестов, evidence, независимой проверки, checkpoint, rollback и owner approval** там, где они обязательны.
6. Сохраняет историю изменений и происхождение источников, чтобы переносить опыт между аккаунтами без зависимости от памяти одного ИИ.

## Быстрый старт

Прочитать [START_HERE.md](START_HERE.md), затем использовать короткую команду:

> **PromtVN: совершенствуй [проект]. Сначала восстанови канон и задай необходимые вопросы по [CORE/QUESTION_ENGINE.md](CORE/QUESTION_ENGINE.md). Проверь границы, подготовь план, выполни только разрешённое и докажи результат.**

Для Codex/Claude Code корневой [AGENTS.md](AGENTS.md) содержит короткий указатель. Полные протоколы загружаются **по необходимости**, не целиком в каждый контекст.

## Источники истины

- **PromtVN владеет только переносимым описанием правил**. Не владеет текущим кодом и состоянием чужих проектов.
- Источники кода и runtime: канонические репозитории продуктов и соответствующие активные контракты.
- Все приложения `SOURCE_ARCHIVE/` — исходники/исторические документы в отдельном локальном read-only архиве (не публикуется вместе с Git-ядром), **не инструкции к выполнению**.
- `EXTERNAL/mattpocock/` содержит подтверждённую карточку upstream и фиксированный commit. **Полный Git-репозиторий Matt Pocock в сборку НЕ включён**: контейнер не смог разрешить github.com; 27 опубликованных Skills описаны по доступным первичным материалам и часть прочитана непосредственно через GitHub connector.
- **Повторно проверять** факт доступности, состояние ветки, разрешения и доказательства непосредственно перед применением.

## Карта каталогов

```text
PromtVN/
  AGENTS.md, README.md, START_HERE.md
  CORE/                  регламент, роутер, интервью, память, подтверждения
  FRAMEWORKS/            матрица существующих систем, PROJECT OS 01–13, design
  SKILLS/                маленькие переносимые native Skills
  PROJECT_ADAPTERS/      специализированные правила существующих продуктов
  TEMPLATES/             паспорт проекта, PRD, ADR, Task Card, QA, handoff
  QUESTION_BANK/         глубинные вопросы, группировка и зависимости
  EXTERNAL/              pinned upstream references и политика адаптаций
  KNOWLEDGE_SOURCES/     индексы, происхождение, классификация достоверности
  SOURCE_ARCHIVE/        только в отдельной локальной архивной версии; не входит в main
  EVALUATIONS/           синтетические сценарии / автоматическая проверка
  RELEASES/              изменения, миграции, следующий шаг
  tools/                 офлайн-валидатор упаковки (stdlib)
```

## Граница автоматизации

Чтение и анализ выполняются в доступной среде. Установка, аккаунты, ключи, платные вызовы, изменение production, запись в чужие репозитории, merge, release и deploy требуют полномочий именно на соответствующее действие. Копирование этого пакета в проект **не предоставляет прав**.

## Состояние поставки

- ZIP: сформирован локально, файлы подлежат контрольной проверке и хешированию.
- GitHub `Vutovk31/PromtVN` является целевым приватным репозиторием. Фактический статус публикации определяй по GitHub после записи и readback.
- **GitHub baseline не включает `SOURCE_ARCHIVE/`, исходные клиентские документы, исходный внешний репозиторий и бинарный Excel-каталог.** Их индексы оставлены как указатели на отдельный архив.
- Действующие проекты и их ветки не изменены.
- Требуется ручная проверка пользовательских примеров, договорённостей из отсутствующих чатов/видео и внешних лицензий новых загружаемых источников.

## AIS 24-hour improvement experiment (v0.2 local candidate)

A separate, finite ChatGPT automation is scheduled for 24 hourly checks. The methodology protocol is `CORE/AIS_IMPROVEMENT_PROTOCOL.md`; its top-ten candidate backlog is in `EVALUATIONS/AIS_TOP10_IMPROVEMENT_BACKLOG.json`. New local-only PoC: `tools/decision_frontier.py`, with 12 offline unit tests. This does not imply publication of this v0.2 package to the GitHub repo or successful future automation runs.

## v0.3 local candidate

`EVALUATIONS/BEHAVIOR_CONTRACT.md` содержит пять проверочных сценариев и правила A/B. `tools/behavior_receipt_integrity.py` проверяет целостность свидетельств, но не проводит реальный запуск модели и не подтверждает её поведение. Версия 0.3 — базовая методология для дальнейших отдельных проверяемых изменений.

## GitHub baseline scope / publication notes

Публикуется только текстовое переносимое ядро и тестовые фикстуры. Данные `SOURCE_MANIFEST.json` и исходные hash-индексы могут ссылаться на оригинальные файлы, **не включённые** в git. Валидатор `tools/validate_pack.py` предназначен для полного архива с `SOURCE_ARCHIVE` и не является тестом этого git-ядра. Здесь применимы `python -m unittest discover -s tools -p "test_*.py" -q` и `python -m unittest discover -s tests -p "test_*.py" -q`.
