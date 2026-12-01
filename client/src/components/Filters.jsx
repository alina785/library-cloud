export default function Filters({ filters, onChange, genres }) {
  const set = patch => onChange({ ...filters, ...patch });
  return (
    <div className="filters">
      <input
        type="search"
        placeholder="Пошук за назвою або автором"
        value={filters.search}
        onChange={e => set({ search: e.target.value })}
      />
      <select value={filters.genreId} onChange={e => set({ genreId: e.target.value })}>
        <option value="">Усі жанри</option>
        {genres.map(g => (
          <option key={g.id} value={g.id}>{g.name}</option>
        ))}
      </select>
      <label className="check">
        <input type="checkbox" checked={filters.onlyFavorites} onChange={e => set({ onlyFavorites: e.target.checked })} />
        Лише обрані
      </label>
    </div>
  );
}
