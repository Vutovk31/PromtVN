# Atlas World 03
Запуск локально — откройте Atlas_World_03.html. На сайте откройте ../index.html. Для прямого перехода добавьте #drive, #tower, #floor, #office, #map, #flow или #time.
В 2D при масштабе ниже 68% наведите указатель на блок для просмотра названия. Двойной щелчок приближает блок. При экстремальном отдалении ориентируйтесь по расположению групп.
Граф содержит 695 узлов и 417 связей из 30 источников на 66 этажах. WG02_PREVIEW.html — оригинал. Дополнение overview.js применяется только к встроенной копии.
Вождение — симуляция. Машина в задней камере использует процедурную графику Canvas, башня — WebGL с CPU-режимом. Улицы офлайн схематичны. Для загрузки дорог из сети используются данные © OpenStreetMap contributors, ODbL https://www.openstreetmap.org/copyright
Сборка из этой папки — Python 3.11+, python -X utf8 pack.py. Тесты — Node.js 22, npm install --no-save @napi-rs/canvas@0.1.100, node render.cjs и node drive2.cjs. Дополнительно в Linux с EGL и Pillow выполните node render.cjs --gles и python egl.py.
