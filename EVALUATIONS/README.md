# PromtVN evaluations

- [EVALUATION_STANDARD.md](EVALUATION_STANDARD.md): правила приёмки архива и будущих сравнений агентов.
- [BEHAVIOR_CONTRACT.md](BEHAVIOR_CONTRACT.md): контракт проверок AIS-01, **не** второй runtime или SSOT.
- [BEHAVIOR_CASES.json](BEHAVIOR_CASES.json): 5 синтетических случаев BC-001–BC-005.
- [BEHAVIOR_RECEIPT_TEMPLATE.json](BEHAVIOR_RECEIPT_TEMPLATE.json): исходный статус NOT_RUN.
- `../tools/behavior_receipt_integrity.py`: детерминированный контроль структуры и наличия byte-matched outputs. Не заменяет настоящего тестирования ИИ и независимую оценку поведения.

Не отмечай `PASS`, пока реальный тест с релевантными доказательствами не выполнен.
