import { deleteReservation } from "../api.js";

export default function MyReservations({ reservations, onChanged }) {
  async function cancel(id) {
    try {
      await deleteReservation(id);
    } finally {
      onChanged(); // оновлюємо список і каталог (кількість примірників змінилась)
    }
  }

  return (
    <section className="panel">
      <h2>Мої бронювання</h2>
      {reservations.length === 0 ? (
        <p className="info">У вас ще немає бронювань.</p>
      ) : (
        <ul className="reservations">
          {reservations.map(r => (
            <li key={r.id}>
              <div>
                <strong>{r.book_title}</strong> — {r.book_author}
                <br />
                <small>Отримання: {r.pickup_date} · {r.reader_name} · {r.phone}</small>
                {r.comment && <><br /><small>Коментар: {r.comment}</small></>}
              </div>
              <button type="button" className="danger" onClick={() => cancel(r.id)}>Скасувати</button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
