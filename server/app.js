require("dotenv").config();
const fs = require("fs");
const path = require("path");
const express = require("express");
const helmet = require("helmet");
const cookieSession = require("cookie-session");
const mongoose = require("mongoose");
const config = require("./config");
const { attachUser, checkOrigin } = require("./middleware/auth");
const { createMetrics, requestLogger, metricsAuth } = require("./monitoring");

const app = express();
const metrics = createMetrics();

// За проксі платформи (Render): правильні IP клієнта й визначення HTTPS для cookie Secure
if (config.isProd) app.set("trust proxy", 1);

app.use(requestLogger(metrics));                 // структуровані логи + метрики
app.use(helmet());
app.use(express.json({ limit: "10kb" }));

app.use(cookieSession({
  name: "library.session",
  keys: [config.sessionSecret],
  httpOnly: true,
  sameSite: "lax",
  secure: config.isProd,                         // у production cookie лише по HTTPS
  maxAge: 8 * 60 * 60 * 1000
}));

app.use(checkOrigin(config.allowedOrigins));

app.use((req, res, next) => {
  if (["POST", "PUT"].includes(req.method)) {
    const b = req.body;
    if (b === null || typeof b !== "object" || Array.isArray(b)) {
      return res.status(400).json({ error: "Тіло запиту має бути JSON-об'єктом" });
    }
  }
  next();
});

app.use(attachUser);

// Розширений health check: перевіряє з'єднання з БД, повертає 200 або 503
app.get("/api/health", async (req, res) => {
  const started = process.hrtime.bigint();
  let dbUp = false;
  try {
    if (mongoose.connection.readyState === 1) {
      await mongoose.connection.db.admin().ping();
      dbUp = true;
    }
  } catch {
    dbUp = false;
  }
  const latency = Number(process.hrtime.bigint() - started) / 1e6;
  res.status(dbUp ? 200 : 503).json({
    status: dbUp ? "ok" : "degraded",
    database: dbUp ? "up" : "down",
    db_latency_ms: Math.round(latency * 10) / 10,
    uptime_seconds: Math.round(process.uptime()),
    version: config.version
  });
});

// Метрики: лише за токеном METRICS_TOKEN або для адміністратора
app.get("/api/metrics", metricsAuth(config.metricsToken), (req, res) => res.json(metrics.snapshot()));

app.use("/api/auth", require("./routes/auth"));
app.use("/api/books", require("./routes/books"));
app.use("/api/genres", require("./routes/genres"));
app.use("/api/reservations", require("./routes/reservations"));

app.use("/api", (req, res) => res.status(404).json({ error: "Маршрут не знайдено" }));

// Зібраний React-клієнт (копіюється в server/public під час збирання Docker-образу)
const publicDir = path.join(__dirname, "public");
if (fs.existsSync(path.join(publicDir, "index.html"))) {
  app.use(express.static(publicDir));
  app.get(/^\/(?!api\/).*/, (req, res) => res.sendFile(path.join(publicDir, "index.html")));
}

app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") return res.status(400).json({ error: "Некоректний JSON" });
  if (err.type === "entity.too.large") return res.status(413).json({ error: "Тіло запиту занадто велике" });
  if (err.code === 11000) return res.status(409).json({ error: "Запис з такими даними вже існує" });
  console.error(err);
  res.status(500).json({ error: "Внутрішня помилка сервера" });
});

mongoose.connect(config.mongoUri)
  .then(() => {
    console.log("MongoDB підключено");
    const server = app.listen(config.port, () => {
      console.log(`Сервер запущено на порту ${config.port} (${config.nodeEnv}, версія ${config.version})`);
    });

    // Коректне завершення: платформа надсилає SIGTERM під час перезапуску/деплою
    const shutdown = () => {
      console.log("Отримано сигнал завершення");
      server.close(() => mongoose.disconnect().finally(() => process.exit(0)));
      setTimeout(() => process.exit(1), 10000).unref();
    };
    process.on("SIGTERM", shutdown);
    process.on("SIGINT", shutdown);
  })
  .catch(err => {
    console.error("Не вдалося підключитися до MongoDB:", err.message);
    process.exit(1);
  });
