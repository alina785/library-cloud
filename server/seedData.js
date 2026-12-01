const { Genre, Book } = require("./models");

// Додає тестові жанри й книги (використовується seed.js та prepare_db.js)
async function insertSampleData() {
  const genres = await Genre.insertMany([
    { name: "Українська класика", description: "Твори класиків української літератури" },
    { name: "Драма", description: "Драматичні твори та п'єси" },
    { name: "Програмування", description: "Книги з розробки програмного забезпечення" },
    { name: "Фантастика", description: "Науково-фантастична та фентезі література" },
    { name: "Історія", description: "Історичні дослідження та романи" }
  ]);
  const g = Object.fromEntries(genres.map(x => [x.name, x._id]));

  await Book.insertMany([
    { title: "Тіні забутих предків", author: "Михайло Коцюбинський", genre: g["Українська класика"], year: 1911, shelf: "A-12", copies: 3 },
    { title: "Intermezzo", author: "Михайло Коцюбинський", genre: g["Українська класика"], year: 1908, shelf: "A-13", copies: 2 },
    { title: "Захар Беркут", author: "Іван Франко", genre: g["Історія"], year: 1883, shelf: "B-03", copies: 4 },
    { title: "Лісова пісня", author: "Леся Українка", genre: g["Драма"], year: 1911, shelf: "B-07", copies: 2 },
    { title: "Кайдашева сім'я", author: "Іван Нечуй-Левицький", genre: g["Українська класика"], year: 1879, shelf: "A-15", copies: 3 },
    { title: "Чистий код", author: "Роберт Мартін", genre: g["Програмування"], year: 2008, shelf: "C-21", copies: 2 },
    { title: "Eloquent JavaScript", author: "Marijn Haverbeke", genre: g["Програмування"], year: 2018, shelf: "C-22", copies: 1 },
    { title: "Dune", author: "Frank Herbert", genre: g["Фантастика"], year: 1965, shelf: "D-02", copies: 2 },
    { title: "Хроніки Нарнії", author: "К. С. Льюїс", genre: g["Фантастика"], year: 1950, shelf: "D-05", copies: 0 },
    { title: "Історія України-Русі", author: "Михайло Грушевський", genre: g["Історія"], year: 1898, shelf: "B-10", copies: 1 }
  ]);
}

module.exports = { insertSampleData };
