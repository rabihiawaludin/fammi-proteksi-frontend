import { useState } from "react";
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
      setError(err.message || "Login gagal");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={css.page}>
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
          <h1>Sekolah Proteksi</h1>
          <p>Masuk dengan username dari sekolah atau Admin Fammi.</p>
        </header>

        <form className={css.card} onSubmit={kirim} noValidate>
          {!apiSiap && (
            <div className={css.warn} role="status">
              Backend belum disambung. Isi <code>VITE_API_BASE</code> di <code>app/.env.local</code> lalu restart Vite.
            </div>
          )}

          {error && (
            <div className={css.err} role="alert">
              {error}
            </div>
          )}

          <div className={css.field}>
            <label htmlFor="username">Username</label>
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
            <label htmlFor="password">Sandi</label>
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
                {lihatSandi ? "Sembunyi" : "Lihat"}
              </button>
            </div>
          </div>

          <button className={css.btn} type="submit" disabled={!apiSiap || loading}>
            {loading ? "Masuk..." : "Masuk"}
          </button>

          {/* <p className={css.hint}>
            Contoh: <code>ortu.demo</code> / <code>kirana.pratama</code> · sandi <code>password</code>
          </p> */}
        </form>

        <p className={css.foot}>Orang tua dan siswa bisa pasang ke layar utama HP.</p>
      </div>
    </div>
  );
}
