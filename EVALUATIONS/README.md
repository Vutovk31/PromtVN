# PromtVN evaluations

- [EVALUATION_STANDARD.md](EVALUATION_STANDARD.md): правила приёмки архива и будущих сравнений агентов.
- [BEHAVIOR_CONTRACT.md](BEHAVIOR_CONTRACT.md): контракт проверок AIS-01, **не** второй runtime или SSOT.
- [BEHAVIOR_CASES.json](BEHAVIOR_CASES.json): 33 синтетических случая: BC-001–BC-005, NC01–NC16 и ALBR-01–ALBR-12.
- [BEHAVIOR_RECEIPT_TEMPLATE.json](BEHAVIOR_RECEIPT_TEMPLATE.json): исходный статус NOT_RUN.
- `../tools/behavior_receipt_integrity.py`: детерминированный контроль структуры и наличия byte-matched outputs. Не заменяет настоящего тестирования ИИ и независимую оценку поведения.

Не отмечай `PASS`, пока реальный тест с релевантными доказательствами не выполнен.

Проверка `python3 -m unittest discover -s tools -p 'test_behavior_receipt_integrity.py'` включена в существующий Studio CI. `coverage` и `cases_unreported` описывают только представленность результатов; даже COMPLETE_REPORTED не означает поведенческий PASS. Для A/B необходимы реальные независимые запуски с одинаковой средой и ревью по каждому критерию. Не запускать платные API или production-операции без разрешения.
