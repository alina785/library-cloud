// Конфігурація зі змінних середовища (принцип Twelve-Factor: конфігурація — в оточенні, не в коді).
// Якщо обов'язкової змінної немає, сервер зупиняється зі зрозумілим повідомленням.
function required(key, minLength = 1) {
  const value = String(process.env[key] ?? "").trim();
  if (value.length < minLength) {
    console.error(`Не задано змінну середовища ${key}` + (minLength > 1 ? ` (мінімум ${minLength} символів)` : "") + ". Дивіться .env.example");
    process.exit(1);
  }
  return value;
}

const nodeEnv = process.env.NODE_ENV || "development";
const isProd = nodeEnv === "production";

module.exports = {
  nodeEnv,
  isProd,
  port: Number(process.env.PORT) || 4000,          // у хмарі порт задає платформа
  mongoUri: required("MONGODB_URI"),
  sessionSecret: required("SESSION_SECRET", 16),
  metricsToken: isProd ? required("METRICS_TOKEN", 16) : String(process.env.METRICS_TOKEN ?? "").trim(),
  allowedOrigins: (process.env.ALLOWED_ORIGINS || "http://localhost:5173,http://localhost:4000")
    .split(",").map(s => s.trim()).filter(Boolean),
  version: (process.env.RENDER_GIT_COMMIT || "dev").slice(0, 7)   // хеш коміту, який підставляє Render
};
