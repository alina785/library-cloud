import { useState } from "react";

export default function BookCard({ book, isFavorite, onToggleFavorite, canReserve, onReserve }) {
  const [open, setOpen] = useState(false);

  return (
    <article className="card">
      <div className="card-head">
        <h3>{book.title}</h3>
        <button
          type="button"
          className="star"
          onClick={onToggleFavorite}
          aria-pressed={isFavorite}
          title={isFavorite ? "Прибрати з обраних" : "Додати до обраних"}
        >
          {isFavorite ? "★" : "☆"}
        </button>
      </div>
      <p>{book.author}</p>
      <p className="genre">{book.genre}</p>
      <div className="row">
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open}>
          {open ? "Сховати деталі" : "Детальніше"}
        </button>
        {canReserve && book.copies > 0 && (
          <button type="button" className="accent" onClick={onReserve}>Забронювати</button>
        )}
      </div>
      {open && (
        <dl className="details">
          <dt>Рік</dt><dd>{book.year}</dd>
          <dt>Полиця</dt><dd>{book.shelf}</dd>
          <dt>Доступно</dt>
          <dd>{book.copies > 0 ? `${book.copies} прим.` : "немає в наявності"}</dd>
        </dl>
      )}
    </article>
  );
}
