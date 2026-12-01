// Помилка API: зберігає код відповіді та помилки по полях (422)
export class ApiError extends Error {
  constructor(status, message, fieldErrors = {}) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

async function request(url, options = {}) {
  const res = await fetch(url, {
    credentials: "same-origin", // cookie сесії (HttpOnly) надсилається автоматично
    headers: options.body ? { "Content-Type": "application/json" } : undefined,
    ...options,
    body: options.body ? JSON.stringify(options.body) : undefined
  });
  if (res.status === 204) return null;

  let data = null;
  try {
    data = await res.json();
  } catch {
    /* тіла немає */
  }
  if (!res.ok) {
    throw new ApiError(res.status, (data && data.error) || `Помилка сервера: ${res.status}`, (data && data.errors) || {});
  }
  return data;
}

export const getBooks = () => request("/api/books");
export const getGenres = () => request("/api/genres");

export const register = body => request("/api/auth/register", { method: "POST", body });
export const login = body => request("/api/auth/login", { method: "POST", body });
export const logout = () => request("/api/auth/logout", { method: "POST" });
export const getMe = () => request("/api/auth/me");

export const getReservations = () => request("/api/reservations");
export const createReservation = body => request("/api/reservations", { method: "POST", body });
export const deleteReservation = id => request(`/api/reservations/${id}`, { method: "DELETE" });
