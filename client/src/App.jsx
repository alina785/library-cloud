import { useCallback, useEffect, useMemo, useState } from "react";
import { getBooks, getGenres, getMe, getReservations, logout } from "./api.js";
import useLocalStorage from "./hooks/useLocalStorage.js";
import AuthPanel from "./components/AuthPanel.jsx";
import ReservationForm from "./components/ReservationForm.jsx";
import MyReservations from "./components/MyReservations.jsx";
import Filters from "./components/Filters.jsx";
import BookList from "./components/BookList.jsx";

const DEFAULT_FILTERS = { search: "", genreId: "", onlyFavorites: false };

export default function App() {
  const [books, setBooks] = useState([]);
  const [genres, setGenres] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [reservations, setReservations] = useState([]);
  const [selectedBookId, setSelectedBookId] = useState("");

  // Інтерфейсні налаштування зберігаються в localStorage
  const [filters, setFilters] = useLocalStorage("filters", DEFAULT_FILTERS);
  const [favorites, setFavorites] = useLocalStorage("favorites", []);

  const loadCatalog = useCallback(() => {
    return Promise.all([getBooks(), getGenres()])
      .then(([b, g]) => { setBooks(b); setGenres(g); setError(null); })
      .catch(err => setError(err.message));
  }, []);

  const loadReservations = useCallback(() => {
    return getReservations().then(setReservations).catch(() => setReservations([]));
  }, []);

  // Каталог + відновлення сесії після оновлення сторінки (cookie HttpOnly -> GET /api/auth/me)
  useEffect(() => {
    loadCatalog().finally(() => setLoading(false));
    getMe()
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setAuthChecked(true));
  }, [loadCatalog]);

  useEffect(() => {
    if (user) loadReservations();
    else setReservations([]);
  }, [user, loadReservations]);

  async function handleLogout() {
    try { await logout(); } catch { /* ігноруємо */ }
    localStorage.removeItem("reservationDraft"); // чернетка не має лишатися після виходу
    setUser(null);
    setSelectedBookId("");
  }

  const refreshAll = () => Promise.all([loadCatalog(), loadReservations()]);

  const toggleFavorite = id =>
    setFavorites(favorites.includes(id) ? favorites.filter(x => x !== id) : [...favorites, id]);

  function reserve(bookId) {
    setSelectedBookId(bookId);
    document.getElementById("reserve")?.scrollIntoView({ behavior: "smooth" });
  }

  const filtered = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return books.filter(b =>
      (!filters.genreId || b.genre_id === filters.genreId) &&
      (!filters.onlyFavorites || favorites.includes(b.id)) &&
      (b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q))
    );
  }, [books, filters, favorites]);

  return (
    <div className="app">
      <header className="header">
        <div>
          <h1>Міська бібліотека</h1>
          <p>Каталог книг і бронювання</p>
        </div>
        {user && (
          <div className="user-box">
            <span>{user.full_name}{user.role === "admin" ? " (адмін)" : ""}</span>
            <button type="button" onClick={handleLogout}>Вийти</button>
          </div>
        )}
      </header>

      <main>
        {authChecked && !user && <AuthPanel onAuth={setUser} />}
        {user && (
          <div className="two-col">
            <ReservationForm
              books={books}
              selectedBookId={selectedBookId}
              onSelectBook={setSelectedBookId}
              onCreated={refreshAll}
            />
            <MyReservations reservations={reservations} onChanged={refreshAll} />
          </div>
        )}

        <h2>Каталог</h2>
        <Filters filters={filters} onChange={setFilters} genres={genres} />
        {loading && <p className="info">Завантаження...</p>}
        {error && <p className="info error">Помилка: {error}</p>}
        {!loading && !error && (
          <>
            <p className="info">Знайдено книг: {filtered.length}</p>
            <BookList
              books={filtered}
              favorites={favorites}
              onToggleFavorite={toggleFavorite}
              canReserve={!!user}
              onReserve={reserve}
            />
          </>
        )}
      </main>
    </div>
  );
}
