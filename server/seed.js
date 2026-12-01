// Ручне наповнення: повністю перезаписує жанри й книги (користувачі та бронювання не чіпає)
require("dotenv").config();
const mongoose = require("mongoose");
const { Genre, Book } = require("./models");
const { insertSampleData } = require("./seedData");

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI);
  await Book.deleteMany({});
  await Genre.deleteMany({});
  await insertSampleData();
  console.log("Готово: жанрів —", await Genre.countDocuments(), ", книг —", await Book.countDocuments());
  await mongoose.disconnect();
}

seed().catch(err => { console.error(err); process.exit(1); });
