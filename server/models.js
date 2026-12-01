const mongoose = require("mongoose");

const genreSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true, maxlength: 100 },
  description: { type: String, maxlength: 500 }
});

const bookSchema = new mongoose.Schema({
  title: { type: String, required: true, maxlength: 200 },
  author: { type: String, required: true, maxlength: 150 },
  genre: { type: mongoose.Schema.Types.ObjectId, ref: "Genre", required: true, index: true },
  year: { type: Number, min: 1 },
  shelf: { type: String, maxlength: 10 },
  copies: { type: Number, default: 1, min: 0 }
});

const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, maxlength: 254 },
  password_hash: { type: String, required: true },
  full_name: { type: String, required: true, maxlength: 150 },
  role: { type: String, enum: ["reader", "admin"], default: "reader" },
  created_at: { type: Date, default: Date.now }
});

const reservationSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  book: { type: mongoose.Schema.Types.ObjectId, ref: "Book", required: true },
  reader_name: { type: String, required: true, maxlength: 150 },
  phone: { type: String, required: true, maxlength: 20 },
  pickup_date: { type: String, required: true }, // YYYY-MM-DD
  comment: { type: String, maxlength: 500 },
  created_at: { type: Date, default: Date.now }
});
// Один читач не може двічі забронювати ту саму книгу
reservationSchema.index({ user: 1, book: 1 }, { unique: true });

module.exports = {
  Genre: mongoose.model("Genre", genreSchema),
  Book: mongoose.model("Book", bookSchema),
  User: mongoose.model("User", userSchema),
  Reservation: mongoose.model("Reservation", reservationSchema)
};
