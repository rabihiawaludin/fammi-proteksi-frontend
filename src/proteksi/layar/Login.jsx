import { useState } from "react";
import { tr } from "../i18n/bahasa.js";
import SwitchBahasa from "../i18n/SwitchBahasa.jsx";
import { useAuth } from "../api/AuthContext";
import css from "./Login.module.css";

/**
 * Halaman masuk aplikasi Sekolah Proteksi (React).
 * Auth lewat Laravel POST /api/v1/auth/login.
 */
export default function Login() {
  const { login, error, setError, apiSiap } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [lihatSandi, setLihatSandi] = useState(false);
  const [loading, setLoading] = useState(false);

  async function kirim(e) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await login(username.trim(), password);
    } catch (err) {
      setError(err.message || tr("Login gagal"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={css.page}>
      <div className={css.bahasa}>
        <SwitchBahasa />
      </div>
      <div className={css.shell}>
        <header className={css.brand}>
          <img
            src="/img/fammi-logo.png"
            alt=""
            width={64}
            height={64}
            className={css.logo}
            onError={(e) => {
              e.currentTarget.style.display = "none";
            }}
          />
          <h1>{tr("Sekolah Proteksi")}</h1>
          <p>{tr("Masuk dengan username dari sekolah atau Admin Fammi.")}</p>
        </header>

        <form className={css.card} onSubmit={kirim} noValidate>
          {!apiSiap && (
            <div className={css.warn} role="status">
              {tr("Backend belum disambung. Isi VITE_API_BASE di app/.env.local lalu restart Vite.")}
            </div>
          )}

          {error && (
            <div className={css.err} role="alert">
              {error}
            </div>
          )}

          <div className={css.field}>
            <label htmlFor="username">{tr("Username")}</label>
            <input
              id="username"
              name="username"
              autoComplete="username"
              inputMode="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              disabled={!apiSiap || loading}
              autoFocus
            />
          </div>

          <div className={css.field}>
            <label htmlFor="password">{tr("Password atau passcode")}</label>
            <div className={css.inputWrap}>
              <input
                id="password"
                name="password"
                type={lihatSandi ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={!apiSiap || loading}
                className={css.hasToggle}
              />
              <button
                type="button"
                className={css.toggle}
                onClick={() => setLihatSandi((v) => !v)}
                disabled={!apiSiap || loading}
                aria-pressed={lihatSandi}
              >
                {lihatSandi ? tr("Sembunyi") : tr("Lihat")}
              </button>
            </div>
            <p className={css.bantu}>{tr("Baru pertama kali masuk? Pakai passcode dari sekolah.")}</p>
          </div>

          <button className={css.btn} type="submit" disabled={!apiSiap || loading}>
            {loading ? tr("Masuk...") : tr("Masuk")}
          </button>

          {/* <p className={css.hint}>
            {tr("Contoh:")} <code>ortu.demo</code> / <code>kirana.pratama</code> )· sandi <code>password</code>
          </p> */}
        </form>

        <p className={css.foot}>{tr("Orang tua dan siswa bisa pasang ke layar utama HP.")}</p>
      </div>
    </div>
  );
}
