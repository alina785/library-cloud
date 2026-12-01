const express = require("express");
const bcrypt = require("bcryptjs");
const rateLimit = require("express-rate-limit");
const { User } = require("../models");
const { wrap, validationFail } = require("../helpers");
const { validateRegister, validateLogin } = require("../validate");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

// Обмеження спроб: 10 запитів на хвилину з однієї IP (вхід і реєстрація)
const limiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Забагато спроб. Спробуйте за хвилину." }
});

const toDto = u => ({ id: String(u._id ?? u.id), email: u.email, full_name: u.full_name, role: u.role });

// «Фіктивний» хеш: порівнюємо пароль завжди, навіть якщо користувача немає,
// щоб час відповіді не розкривав, чи існує обліковий запис
const DUMMY_HASH = bcrypt.hashSync("dummy-password-1", 10);

router.post("/register", limiter, wrap(async (req, res) => {
  const { clean, errors } = validateRegister(req.body);
  if (Object.keys(errors).length) return validationFail(res, errors);

  const password_hash = await bcrypt.hash(clean.password, 10);
  let user;
  try {
    user = await User.create({ email: clean.email, password_hash, full_name: clean.full_name });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ error: "Користувач з таким email уже існує" });
    throw err;
  }
  req.session = null;                       // захист від фіксації сесії
  req.session = { userId: String(user._id) };
  res.status(201).json(toDto(user));
}));

router.post("/login", limiter, wrap(async (req, res) => {
  const { clean, errors } = validateLogin(req.body);
  if (Object.keys(errors).length) return validationFail(res, errors);

  const user = await User.findOne({ email: clean.email });
  const ok = await bcrypt.compare(clean.password, user ? user.password_hash : DUMMY_HASH);
  if (!user || !ok) return res.status(401).json({ error: "Невірний email або пароль" });

  req.session = null;
  req.session = { userId: String(user._id) };
  res.json(toDto(user));
}));

router.post("/logout", (req, res) => {
  req.session = null;
  res.status(204).end();
});

router.get("/me", requireAuth, (req, res) => res.json(req.user));

module.exports = router;
