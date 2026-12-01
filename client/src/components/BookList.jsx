import BookCard from "./BookCard.jsx";

export default function BookList({ books, favorites, onToggleFavorite, canReserve, onReserve }) {
  if (books.length === 0) return <p className="info">Нічого не знайдено.</p>;
  return (
    <div className="cards">
      {books.map(b => (
        <BookCard
          key={b.id}
          book={b}
          isFavorite={favorites.includes(b.id)}
          onToggleFavorite={() => onToggleFavorite(b.id)}
          canReserve={canReserve}
          onReserve={() => onReserve(b.id)}
        />
      ))}
    </div>
  );
}
