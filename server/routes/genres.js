const express = require("express");
const { Genre, Book } = require("../models");
const { wrap, idParam, validationFail } = require("../helpers");
const { validateGenre } = require("../validate");
const { requireRole } = require("../middleware/auth");

const router = express.Router();
const admin = requireRole("admin");

const toDto = (g, count) => ({
  id: String(g._id),
  name: g.name,
  description: g.description ?? null,
  ...(count !== undefined && { books_count: count })
});

router.get("/", wrap(async (req, res) => {
  const [genres, counts] = await Promise.all([
    Genre.find().sort({ name: 1 }).lean(),
    Book.aggregate([{ $group: { _id: "$genre", n: { $sum: 1 } } }])
  ]);
  const map = new Map(counts.map(c => [String(c._id), c.n]));
  res.json(genres.map(g => toDto(g, map.get(String(g._id)) || 0)));
}));

router.get("/:id", wrap(async (req, res) => {
  const id = idParam(req, res);
  if (!id) return;
  const genre = await Genre.findById(id).lean();
  if (!genre) return res.status(404).json({ error: "Жанр не знайдено" });
  res.json(toDto(genre, await Book.countDocuments({ genre: id })));
}));

router.post("/", admin, wrap(async (req, res) => {
  const { clean, errors } = validateGenre(req.body);
  if (Object.keys(errors).length) return validationFail(res, errors);
  const genre = await Genre.create(clean);
  res.status(201).location(`/api/genres/${genre._id}`).json(toDto(genre.toObject(), 0));
}));

router.delete("/:id", admin, wrap(async (req, res) => {
  const id = idParam(req, res);
  if (!id) return;
  const genre = await Genre.findById(id).lean();
  if (!genre) return res.status(404).json({ error: "Жанр не знайдено" });
  if (await Book.exists({ genre: id })) {
    return res.status(409).json({ error: "Неможливо видалити жанр: до нього прив'язані книги" });
  }
  await Genre.deleteOne({ _id: id });
  res.status(204).end();
}));

module.exports = router;
