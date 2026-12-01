const express = require("express");
const { Book, Genre } = require("../models");
const { wrap, idParam, validationFail } = require("../helpers");
const { validateBook, isObjectId, escapeRegex } = require("../validate");
const { requireRole } = require("../middleware/auth");

const router = express.Router();
const admin = requireRole("admin");

const toDto = b => ({
  id: String(b._id),
  title: b.title,
  author: b.author,
  year: b.year ?? null,
  shelf: b.shelf ?? null,
  copies: b.copies,
  genre_id: b.genre ? String(b.genre._id) : null,
  genre: b.genre ? b.genre.name : null
});

async function prepare(req, res) {
  const { clean, errors } = validateBook(req.body);
  if (!errors.genre_id && !(await Genre.exists({ _id: clean.genre }))) {
    errors.genre_id = "Жанр з таким id не знайдено";
  }
  if (Object.keys(errors).length) {
    validationFail(res, errors);
    return null;
  }
  return clean;
}

// Читання — для всіх
router.get("/", wrap(async (req, res) => {
  const filter = {};
  const search = String(req.query.search ?? "").trim();
  if (search) {
    const rx = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ title: rx }, { author: rx }];
  }
  if (req.query.genre_id !== undefined) {
    if (!isObjectId(req.query.genre_id)) return res.status(400).json({ error: "Некоректний genre_id" });
    filter.genre = req.query.genre_id;
  }
  const books = await Book.find(filter).populate("genre").sort({ title: 1 }).lean();
  res.json(books.map(toDto));
}));

router.get("/:id", wrap(async (req, res) => {
  const id = idParam(req, res);
  if (!id) return;
  const book = await Book.findById(id).populate("genre").lean();
  if (!book) return res.status(404).json({ error: "Книгу не знайдено" });
  res.json(toDto(book));
}));

// Зміна каталогу — лише для адміністратора (401 / 403)
router.post("/", admin, wrap(async (req, res) => {
  const clean = await prepare(req, res);
  if (!clean) return;
  const created = await Book.create(clean);
  const book = await Book.findById(created._id).populate("genre").lean();
  res.status(201).location(`/api/books/${created._id}`).json(toDto(book));
}));

router.put("/:id", admin, wrap(async (req, res) => {
  const id = idParam(req, res);
  if (!id) return;
  const clean = await prepare(req, res);
  if (!clean) return;
  const book = await Book.findByIdAndUpdate(id, clean, { new: true, runValidators: true }).populate("genre").lean();
  if (!book) return res.status(404).json({ error: "Книгу не знайдено" });
  res.json(toDto(book));
}));

router.delete("/:id", admin, wrap(async (req, res) => {
  const id = idParam(req, res);
  if (!id) return;
  const deleted = await Book.findByIdAndDelete(id);
  if (!deleted) return res.status(404).json({ error: "Книгу не знайдено" });
  res.status(204).end();
}));

module.exports = router;
