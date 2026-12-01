# ---- Етап 1: збирання React-клієнта ----
FROM node:20-alpine AS client
WORKDIR /client
COPY client/package*.json ./
RUN npm install
COPY client/ ./
RUN npm run build

# ---- Етап 2: сервер (Node.js + Express) зі зібраним клієнтом ----
FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY server/package*.json ./
RUN npm install --omit=dev
COPY server/ ./
COPY --from=client /client/dist ./public

# Порт задає платформа через змінну PORT (Render використовує 10000)
EXPOSE 10000

# Спочатку перевірка/підготовка БД, потім запуск сервера
CMD ["sh", "-c", "node prepare_db.js && exec node app.js"]
