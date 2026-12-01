import { useEffect, useState } from "react";
import { createReservation, ApiError } from "../api.js";
import useLocalStorage from "../hooks/useLocalStorage.js";

const PHONE_RX = /^\+?\d{10,13}$/;

function isoDate(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const p = n => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

// Форма бронювання книги. Чернетка (ПІБ, телефон, коментар) зберігається в localStorage.
export default function ReservationForm({ books, selectedBookId, onSelectBook, onCreated }) {
  const [draft, setDraft] = useLocalStorage("reservationDraft", { reader_name: "", phone: "", comment: "" });
  const [pickupDate, setPickupDate] = useState(isoDate(1));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);

  const available = books.filter(b => b.copies > 0);
  const setField = field => e => setDraft({ ...draft, [field]: e.target.value });

  // якщо вибрана книга зникла з доступних — скидаємо вибір
  useEffect(() => {
    if (selectedBookId && !available.some(b => b.id === selectedBookId)) onSelectBook("");
  }, [books]); // eslint-disable-line react-hooks/exhaustive-deps

  function validate() {
    const e = {};
    if (!selectedBookId) e.book_id = "Оберіть книгу";
    if (draft.reader_name.trim().length < 2) e.reader_name = "Вкажіть ПІБ";
    if (!PHONE_RX.test(draft.phone.replace(/[\s\-()]/g, ""))) e.phone = "Телефон: від 10 до 13 цифр";
    if (!pickupDate) e.pickup_date = "Оберіть дату";
    else if (pickupDate < isoDate(0)) e.pickup_date = "Дата не може бути в минулому";
    else if (pickupDate > isoDate(14)) e.pickup_date = "Не більше ніж на 14 днів уперед";
    if (draft.comment.length > 500) e.comment = "Коментар — до 500 символів";
    return e;
  }

  async function handleSubmit(ev) {
    ev.preventDefault();
    setFormError("");
    setSuccess("");
    const clientErrors = validate();
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length) return;

    setBusy(true);
    try {
      await createReservation({
        book_id: selectedBookId,
        reader_name: draft.reader_name,
        phone: draft.phone,
        pickup_date: pickupDate,
        comment: draft.comment
      });
      setDraft({ reader_name: "", phone: "", comment: "" }); // чернетка більше не потрібна
      onSelectBook("");
      setSuccess("Книгу заброньовано!");
      onCreated();
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.fieldErrors);
        setFormError(Object.keys(err.fieldErrors).length ? "" : err.message);
        if (err.status === 409) onCreated(); // дані застаріли — оновлюємо каталог
      } else {
        setFormError("Не вдалося з'єднатися з сервером");
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <form id="reserve" className="panel" onSubmit={handleSubmit} noValidate>
      <h2>Забронювати книгу</h2>

      <label>
        Книга
        <select value={selectedBookId} onChange={e => onSelectBook(e.target.value)}>
          <option value="">— оберіть книгу —</option>
          {available.map(b => (
            <option key={b.id} value={b.id}>{b.title} ({b.author}) — є {b.copies}</option>
          ))}
        </select>
        {errors.book_id && <span className="field-error">{errors.book_id}</span>}
      </label>

      <label>
        ПІБ
        <input value={draft.reader_name} onChange={setField("reader_name")} autoComplete="name" />
        {errors.reader_name && <span className="field-error">{errors.reader_name}</span>}
      </label>
      <label>
        Телефон
        <input value={draft.phone} onChange={setField("phone")} placeholder="+380501234567" autoComplete="tel" />
        {errors.phone && <span className="field-error">{errors.phone}</span>}
      </label>
      <label>
        Дата отримання
        <input type="date" value={pickupDate} min={isoDate(0)} max={isoDate(14)} onChange={e => setPickupDate(e.target.value)} />
        {errors.pickup_date && <span className="field-error">{errors.pickup_date}</span>}
      </label>
      <label>
        Коментар (необов'язково)
        <textarea rows="2" value={draft.comment} onChange={setField("comment")} />
        {errors.comment && <span className="field-error">{errors.comment}</span>}
      </label>

      {formError && <p className="field-error">{formError}</p>}
      {success && <p className="success">{success}</p>}

      <button type="submit" disabled={busy}>Забронювати</button>
    </form>
  );
}
