// Моніторинг: структуровані логи запитів і прості метрики продуктивності (без залежностей)
const crypto = require("crypto");

const WINDOW = 1000; // для середнього та p95 беремо останні 1000 запитів

function createMetrics() {
  const startedAt = Date.now();
  const byClass = { "2xx": 0, "3xx": 0, "4xx": 0, "5xx": 0 };
  const durations = [];
  let total = 0;

  const round = (n, d = 1) => Math.round(n * 10 ** d) / 10 ** d;

  return {
    record(status, ms) {
      total += 1;
      const cls = `${Math.floor(status / 100)}xx`;
      if (cls in byClass) byClass[cls] += 1;
      durations.push(ms);
      if (durations.length > WINDOW) durations.shift();
    },
    snapshot() {
      const sorted = [...durations].sort((a, b) => a - b);
      const avg = sorted.length ? sorted.reduce((s, x) => s + x, 0) / sorted.length : 0;
      const p95 = sorted.length ? sorted[Math.ceil(sorted.length * 0.95) - 1] : 0;
      const mem = process.memoryUsage();
      return {
        uptime_seconds: Math.round((Date.now() - startedAt) / 1000),
        requests_total: total,
        by_status: { ...byClass },
        avg_ms: round(avg),
        p95_ms: round(p95),
        error_rate_5xx: total ? round(byClass["5xx"] / total, 4) : 0,
        memory_mb: { rss: round(mem.rss / 1048576), heap_used: round(mem.heapUsed / 1048576) },
        window_size: sorted.length
      };
    }
  };
}

// Middleware: один JSON-рядок на запит. Тіло запиту, query та cookie в лог не потрапляють
// (там можуть бути паролі й персональні дані).
function requestLogger(metrics, write = line => console.log(line)) {
  return (req, res, next) => {
    const start = process.hrtime.bigint();
    res.on("finish", () => {
      const ms = Number(process.hrtime.bigint() - start) / 1e6;
      metrics.record(res.statusCode, ms);
      write(JSON.stringify({
        time: new Date().toISOString(),
        method: req.method,
        path: req.path,
        status: res.statusCode,
        duration_ms: Math.round(ms * 10) / 10,
        ip: req.ip
      }));
    });
    next();
  };
}

const sha = s => crypto.createHash("sha256").update(String(s)).digest();

// Доступ до /api/metrics: токен METRICS_TOKEN (Bearer) або сесія адміністратора
function metricsAuth(token) {
  return (req, res, next) => {
    const header = req.headers.authorization || "";
    const given = header.startsWith("Bearer ") ? header.slice(7) : "";
    if (token && given && crypto.timingSafeEqual(sha(given), sha(token))) return next();
    if (req.user && req.user.role === "admin") return next();
    res.status(req.user ? 403 : 401).json({ error: "Доступ заборонено" });
  };
}

module.exports = { createMetrics, requestLogger, metricsAuth };
