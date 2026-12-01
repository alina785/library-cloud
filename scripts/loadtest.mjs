// Простий навантажувальний тест (Node.js 18+, без залежностей).
// Використання: node scripts/loadtest.mjs <url> [запитів=100] [одночасно=10]
const [url, totalArg, concArg] = process.argv.slice(2);
if (!url) {
  console.error("Використання: node scripts/loadtest.mjs <url> [запитів=100] [одночасно=10]");
  process.exit(1);
}
const total = Number(totalArg) || 100;
const concurrency = Math.min(Number(concArg) || 10, total);

const durations = [];
let errors = 0;
let next = 0;

async function worker() {
  while (next < total) {
    next += 1;
    const start = performance.now();
    try {
      const res = await fetch(url);
      await res.arrayBuffer();
      if (!res.ok) errors += 1;
    } catch {
      errors += 1;
    }
    durations.push(performance.now() - start);
  }
}

const t0 = performance.now();
await Promise.all(Array.from({ length: concurrency }, worker));
const elapsed = (performance.now() - t0) / 1000;

durations.sort((a, b) => a - b);
const avg = durations.reduce((s, x) => s + x, 0) / durations.length;
const p95 = durations[Math.ceil(durations.length * 0.95) - 1];
const fmt = n => n.toFixed(1);

console.log(`URL:               ${url}`);
console.log(`Запитів:           ${total}`);
console.log(`Одночасно:         ${concurrency}`);
console.log(`Час тесту:         ${fmt(elapsed)} с`);
console.log(`Запитів за секунду: ${fmt(total / elapsed)}`);
console.log(`Середній час:      ${fmt(avg)} мс`);
console.log(`Мінімум / максимум: ${fmt(durations[0])} / ${fmt(durations[durations.length - 1])} мс`);
console.log(`p95:               ${fmt(p95)} мс`);
console.log(`Помилок:           ${errors}`);
