import { useState } from "react";
import { login, register, ApiError } from "../api.js";

const EMAIL_RX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Форма входу / реєстрації (контрольовані поля + клієнтська валідація)
export default function AuthPanel({ onAuth }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ email: "", password: "", full_name: "" });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  const isRegister = mode === "register";
  const set = field => e => setForm({ ...form, [field]: e.target.value });

  function validate() {
    const e = {};
    if (!EMAIL_RX.test(form.email.trim())) e.email = "Введіть коректний email";
    if (isRegister) {
      if (form.full_name.trim().length < 2) e.full_name = "Вкажіть ім'я (мінімум 2 символи)";
      if (form.password.length < 8) e.password = "Пароль — мінімум 8 символів";
      else if (!/[A-Za-zА-Яа-яІіЇїЄєҐґ]/.test(form.password) || !/\d/.test(form.password)) {
        e.password = "Пароль має містити літеру й цифру";
      }
    } else if (!form.password) {
      e.password = "Введіть пароль";
    }
    return e;
  }

  async function handleSubmit(ev) {
    ev.preventDefault();
    setFormError("");
    const clientErrors = validate();
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length) return;

    setBusy(true);
    try {
      const body = isRegister
        ? { email: form.email, password: form.password, full_name: form.full_name }
        : { email: form.email, password: form.password };
      const user = await (isRegister ? register(body) : login(body));
      onAuth(user);
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.fieldErrors); // помилки валідації з сервера — біля полів
        setFormError(Object.keys(err.fieldErrors).length ? "" : err.message);
      } else {
        setFormError("Не вдалося з'єднатися з сервером");
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="panel" onSubmit={handleSubmit} noValidate>
      <h2>{isRegister ? "Реєстрація" : "Вхід"}</h2>

      {isRegister && (
        <label>
          Ім'я
          <input value={form.full_name} onChange={set("full_name")} autoComplete="name" />
          {errors.full_name && <span className="field-error">{errors.full_name}</span>}
        </label>
      )}
      <label>
        Email
        <input type="email" value={form.email} onChange={set("email")} autoComplete="email" />
        {errors.email && <span className="field-error">{errors.email}</span>}
      </label>
      <label>
        Пароль
        <input
          type="password"
          value={form.password}
          onChange={set("password")}
          autoComplete={isRegister ? "new-password" : "current-password"}
        />
        {errors.password && <span className="field-error">{errors.password}</span>}
      </label>

      {formError && <p className="field-error">{formError}</p>}

      <div className="row">
        <button type="submit" disabled={busy}>{isRegister ? "Зареєструватися" : "Увійти"}</button>
        <button
          type="button"
          className="link"
          onClick={() => { setMode(isRegister ? "login" : "register"); setErrors({}); setFormError(""); }}
        >
          {isRegister ? "Вже є акаунт? Увійти" : "Немає акаунта? Зареєструватися"}
        </button>
      </div>
    </form>
  );
}
