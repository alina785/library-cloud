import { useEffect, useState } from "react";

// Стан React, синхронізований із localStorage.
// Не зберігайте тут паролі чи токени: localStorage доступний будь-якому скрипту сторінки.
export default function useLocalStorage(key, initialValue) {
  const [value, setValue] = useState(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? initialValue : JSON.parse(raw);
    } catch {
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* сховище недоступне — ігноруємо */
    }
  }, [key, value]);

  return [value, setValue];
}
