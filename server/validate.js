// Валідація вхідних даних (без залежностей, щоб її можна було тестувати окремо)
const OBJECT_ID = /^[0-9a-fA-F]{24}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PERSON_NAME = /^[\p{L}][\p{L} .'’-]*$/u;

const isObjectId = v => typeof v === "string" && OBJECT_ID.test(v);
const str = v => (typeof v === "string" ? v.trim() : "");
const escapeRegex = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// ---------- дати (локальний час сервера) ----------
const pad = n => String(n).padStart(2, "0");
const toIso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

function parseIsoDate(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  // перевірка, що дата реальна (не 2026-02-31)
  return toIso(d) === s ? d : null;
}

// ---------- користувачі ----------
function checkEmail(raw, errors) {
  const email = str(raw).toLowerCase();
  if (!email) errors.email = "Email обов'язковий";
  else if (email.length > 254 || !EMAIL.test(email)) errors.email = "Некоректний email";
  return email;
}

function checkPersonName(raw, field, errors, label) {
  const name = str(raw).replace(/\s+/g, " ");
  if (name.length < 2 || name.length > 150) errors[field] = `${label}: від 2 до 150 символів`;
  else if (!PERSON_NAME.test(name)) errors[field] = `${label}: лише літери, пробіли, апостроф, дефіс і крапка`;
  return name;
}

function validateRegister(body) {
  const errors = {};
  const email = checkEmail(body.email, errors);
  const full_name = checkPersonName(body.full_name, "full_name", errors, "Ім'я");

  const password = typeof body.password === "string" ? body.password : "";
  // bcrypt обробляє лише перші 72 байти
  if (password.length < 8 || Buffer.byteLength(password, "utf8") > 72) {
    errors.password = "Пароль: від 8 до 72 символів";
  } else if (!/\p{L}/u.test(password) || !/\d/.test(password)) {
    errors.password = "Пароль має містити щонайменше одну літеру й одну цифру";
  }
  return { clean: { email, full_name, password }, errors };
}

function validateLogin(body) {
  const errors = {};
  const email = str(body.email).toLowerCase();
  const password = typeof body.password === "string" ? body.password : "";
  if (!email) errors.email = "Email обов'язковий";
  if (!password) errors.password = "Пароль обов'язковий";
  return { clean: { email, password }, errors };
}

// ---------- бронювання ----------
const MAX_DAYS_AHEAD = 14;

function validateReservation(body, now = new Date()) {
  const errors = {};
  const clean = {};

  if (!isObjectId(body.book_id)) errors.book_id = "Оберіть книгу";
  else clean.book = body.book_id;

  clean.reader_name = checkPersonName(body.reader_name, "reader_name", errors, "ПІБ");

  const phone = str(body.phone).replace(/[\s\-()]/g, "");
  if (!/^\+?\d{10,13}$/.test(phone)) errors.phone = "Телефон: від 10 до 13 цифр";
  clean.phone = phone;

  const dateStr = str(body.pickup_date);
  const date = parseIsoDate(dateStr);
  if (!date) {
    errors.pickup_date = "Дата у форматі РРРР-ММ-ДД";
  } else {
    const today = toIso(now);
    const max = new Date(now.getFullYear(), now.getMonth(), now.getDate() + MAX_DAYS_AHEAD);
    if (dateStr < today) errors.pickup_date = "Дата не може бути в минулому";
    else if (dateStr > toIso(max)) errors.pickup_date = `Бронювання — не більше ніж на ${MAX_DAYS_AHEAD} днів уперед`;
  }
  clean.pickup_date = dateStr;

  if (body.comment === undefined || body.comment === null || body.comment === "") {
    clean.comment = null;
  } else if (typeof body.comment !== "string" || body.comment.length > 500) {
    errors.comment = "Коментар — до 500 символів";
  } else {
    clean.comment = body.comment.trim();
  }
  return { clean, errors };
}

// ---------- книги та жанри (з лабораторної №3) ----------
function validateBook(body) {
  const errors = {};
  const clean = {};

  const title = str(body.title);
  if (!title) errors.title = "Назва обов'язкова";
  else if (title.length > 200) errors.title = "Назва не довша за 200 символів";
  else clean.title = title;

  const author = str(body.author);
  if (!author) errors.author = "Автор обов'язковий";
  else if (author.length > 150) errors.author = "Ім'я автора не довше за 150 символів";
  else clean.author = author;

  if (!isObjectId(body.genre_id)) errors.genre_id = "Потрібен коректний id жанру";
  else clean.genre = body.genre_id;

  if (body.year === undefined || body.year === null || body.year === "") clean.year = null;
  else if (!Number.isInteger(body.year) || body.year < 1 || body.year > new Date().getFullYear() + 1) {
    errors.year = "Рік має бути цілим числом від 1 до поточного";
  } else clean.year = body.year;

  if (body.shelf === undefined || body.shelf === null || body.shelf === "") clean.shelf = null;
  else if (typeof body.shelf !== "string" || body.shelf.trim().length > 10) errors.shelf = "Полиця — рядок до 10 символів";
  else clean.shelf = body.shelf.trim();

  if (body.copies === undefined || body.copies === null) clean.copies = 1;
  else if (!Number.isInteger(body.copies) || body.copies < 0) errors.copies = "Кількість примірників — ціле число від 0";
  else clean.copies = body.copies;

  return { clean, errors };
}

function validateGenre(body) {
  const errors = {};
  const clean = {};
  const name = str(body.name);
  if (!name) errors.name = "Назва обов'язкова";
  else if (name.length > 100) errors.name = "Назва не довша за 100 символів";
  else clean.name = name;

  if (body.description === undefined || body.description === null || body.description === "") clean.description = null;
  else if (typeof body.description !== "string" || body.description.length > 500) errors.description = "Опис — рядок до 500 символів";
  else clean.description = body.description.trim();
  return { clean, errors };
}

module.exports = {
  isObjectId, escapeRegex, toIso, parseIsoDate,
  validateRegister, validateLogin, validateReservation, validateBook, validateGenre
};
