// Запускається перед стартом сервера (див. Dockerfile): чекає на доступність БД
// і додає тестові дані ЛИШЕ якщо база порожня — при повторному деплої дані не втрачаються.
require("dotenv").config();
const mongoose = require("mongoose");
const { Genre } = require("./models");
const { insertSampleData } = require("./seedData");

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error("Не задано змінну середовища MONGODB_URI. Дивіться .env.example");
    process.exit(1);
  }

  for (let attempt = 1; attempt <= 10; attempt++) {
    try {
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
      break;
    } catch (err) {
      console.log(`База даних недоступна (спроба ${attempt}/10): ${err.message}`);
      if (attempt === 10) process.exit(1);
      await sleep(3000);
    }
  }

  if ((await Genre.countDocuments()) === 0) {
    await insertSampleData();
    console.log("Тестові дані додано");
  } else {
    console.log("Дані вже є — пропускаємо наповнення");
  }
  await mongoose.disconnect();
}

main().catch(err => { console.error(err); process.exit(1); });
