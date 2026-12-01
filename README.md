# library-cloud
Лабораторна робота №5: хмарні сервіси та деплоймент (Render + Docker), змінні середовища, моніторинг.
Додаток: React + Node.js (Express) + MongoDB Atlas. У production сервер віддає зібраний React-клієнт.

## Локальний запуск
1. `cd server`, скопіюйте `.env.example` у `.env` (база `library_lab5`, `SESSION_SECRET`, `METRICS_TOKEN`).
2. `npm install && npm run seed && npm start` — API на http://localhost:4000
3. `cd client && npm install && npm run dev` — клієнт на http://localhost:5173

## Деплой на Render
1. У Atlas: Network Access → дозволити доступ звідусіль (`0.0.0.0/0`), бо IP Render змінюються.
2. Запушити проєкт на GitHub (у корені: `Dockerfile`, `render.yaml`, `client/`, `server/`).
3. Render → New → Blueprint → обрати репозиторій → ввести `MONGODB_URI` → Apply.
4. Відкрити `https://<назва>.onrender.com`. Перевірка: `/api/health`.

## Моніторинг
- `GET /api/health` — стан сервісу та БД (200 / 503)
- `GET /api/metrics` — метрики (заголовок `Authorization: Bearer <METRICS_TOKEN>`)
- `node scripts/loadtest.mjs https://<назва>.onrender.com/api/health 200 10` — навантажувальний тест
