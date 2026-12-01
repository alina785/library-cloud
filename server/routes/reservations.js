const express = require("express");
const { Book, Reservation } = require("../models");
const { wrap, idParam, validationFail } = require("../helpers");
const { validateReservation } = require("../validate");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();
router.use(requireAuth); // усі маршрути — лише для авторизованих

const toDto = r => ({
  id: String(r._id),
  book_id: r.book ? String(r.book._id) : null,
  book_title: r.book ? r.book.title : null,
  book_author: r.book ? r.book.author : null,
  reader_name: r.reader_name,
  phone: r.phone,
  pickup_date: r.pickup_date,
  comment: r.comment ?? null,
  created_at: r.created_at
});

// Мої бронювання (фільтр за user із сесії)
router.get("/", wrap(async (req, res) => {
  const list = await Reservation.find({ user: req.user.id })
    .populate("book", "title author").sort({ pickup_date: 1 }).lean();
  res.json(list.map(toDto));
}));

router.post("/", wrap(async (req, res) => {
  const { clean, errors } = validateReservation(req.body);
  if (Object.keys(errors).length) return validationFail(res, errors);

  // Власник береться з сесії, а не з тіла запиту — підробити чужий id неможливо
  if (await Reservation.exists({ user: req.user.id, book: clean.book })) {
    return res.status(409).json({ error: "Ви вже забронювали цю книгу" });
  }

  // Атомарно зменшуємо кількість примірників, лише якщо вони є
  const book = await Book.findOneAndUpdate({ _id: clean.book, copies: { $gt: 0 } }, { $inc: { copies: -1 } });
  if (!book) {
    const exists = await Book.exists({ _id: clean.book });
    return exists
      ? res.status(409).json({ error: "Немає вільних примірників" })
      : validationFail(res, { book_id: "Книгу не знайдено" });
  }

  let created;
  try {
    created = await Reservation.create({ ...clean, user: req.user.id });
  } catch (err) {
    await Book.updateOne({ _id: clean.book }, { $inc: { copies: 1 } }); // відкат
    if (err.code === 11000) return res.status(409).json({ error: "Ви вже забронювали цю книгу" });
    throw err;
  }
  const full = await Reservation.findById(created._id).populate("book", "title author").lean();
  res.status(201).location(`/api/reservations/${created._id}`).json(toDto(full));
}));

// Скасувати можна лише власне бронювання; чужого «не існує» -> 404
router.delete("/:id", wrap(async (req, res) => {
  const id = idParam(req, res);
  if (!id) return;
  const deleted = await Reservation.findOneAndDelete({ _id: id, user: req.user.id });
  if (!deleted) return res.status(404).json({ error: "Бронювання не знайдено" });
  await Book.updateOne({ _id: deleted.book }, { $inc: { copies: 1 } });
  res.status(204).end();
}));

module.exports = router;
