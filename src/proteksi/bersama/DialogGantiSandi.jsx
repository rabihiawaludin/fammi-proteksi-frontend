import { useEffect, useId, useRef, useState } from "react";
import { useAuth } from "../api/AuthContext";
import { Ikon } from "../komponen";
import css from "./dialogGantiSandi.module.css";

/**
 * Modal ganti sandi: tanya setelah login bila must_change_password,
 * form dari tanya atau menu akun. "Nanti" hanya menutup sesi ini.
 */
export default function DialogGantiSandi() {
  const {
    gantiSandiMode,
    lanjutGantiSandi,
    tundaGantiSandi,
    tutupGantiSandi,
    gantiPassword,
  } = useAuth();
  const judulId = useId();
  const pertamaRef = useRef(null);

  useEffect(() => {
    if (!gantiSandiMode) return undefined;
    const t = window.setTimeout(() => pertamaRef.current?.focus(), 40);
    return () => window.clearTimeout(t);
  }, [gantiSandiMode]);

  if (!gantiSandiMode) return null;

  return (
    <div className={css.akar} role="presentation">
      <button
        type="button"
        className={css.lapis}
        aria-label="Tutup"
        onClick={() => (gantiSandiMode === "tanya" ? tundaGantiSandi() : tutupGantiSandi())}
      />
      <div
        className={css.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby={judulId}
      >
        {gantiSandiMode === "tanya" ? (
          <Tanya
            judulId={judulId}
            pertamaRef={pertamaRef}
            onYa={lanjutGantiSandi}
            onNanti={tundaGantiSandi}
          />
        ) : (
          <FormSandi
            judulId={judulId}
            pertamaRef={pertamaRef}
            onBatal={tutupGantiSandi}
            onSimpan={gantiPassword}
          />
        )}
      </div>
    </div>
  );
}

function Tanya({ judulId, pertamaRef, onYa, onNanti }) {
  return (
    <>
      <div className={css.kepala}>
        <span className={css.ikon} aria-hidden="true">
          <Ikon nama="gembok" size={20} />
        </span>
        <h2 id={judulId} className={css.judul}>
          Ganti sandi sekarang?
        </h2>
      </div>
      <p className={css.isi}>
        Akun ini masih memakai sandi awal dari sekolah. Lebih aman diganti.
      </p>
      <button ref={pertamaRef} type="button" className={css.utama} onClick={onYa}>
        Ya, ganti
      </button>
      <button type="button" className={css.kedua} onClick={onNanti}>
        Nanti
      </button>
    </>
  );
}

function FormSandi({ judulId, pertamaRef, onBatal, onSimpan }) {
  const [lama, setLama] = useState("");
  const [baru, setBaru] = useState("");
  const [ulang, setUlang] = useState("");
  const [lihat, setLihat] = useState(false);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState(null);

  async function kirim(e) {
    e.preventDefault();
    setErr(null);
    if (baru.length < 8) {
      setErr("Sandi baru minimal 8 karakter.");
      return;
    }
    if (baru !== ulang) {
      setErr("Ulangan sandi belum sama.");
      return;
    }
    setLoading(true);
    try {
      await onSimpan({
        password_lama: lama,
        password: baru,
        password_confirmation: ulang,
      });
    } catch (e2) {
      const pesan =
        e2?.data?.errors?.password?.[0] ||
        e2?.data?.message ||
        e2?.message ||
        "Gagal mengganti sandi.";
      setErr(pesan);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className={css.form} onSubmit={kirim} noValidate>
      <div className={css.kepala}>
        <h2 id={judulId} className={css.judul}>
          Ganti sandi
        </h2>
        <button type="button" className={css.tutup} aria-label="Tutup" onClick={onBatal}>
          <Ikon nama="tutup" size={18} />
        </button>
      </div>

      {err ? (
        <p className={css.err} role="alert">
          {err}
        </p>
      ) : null}

      <label className={css.field}>
        <span>Sandi lama</span>
        <input
          ref={pertamaRef}
          type={lihat ? "text" : "password"}
          autoComplete="current-password"
          value={lama}
          onChange={(e) => setLama(e.target.value)}
          required
          disabled={loading}
        />
      </label>
      <label className={css.field}>
        <span>Sandi baru</span>
        <input
          type={lihat ? "text" : "password"}
          autoComplete="new-password"
          value={baru}
          onChange={(e) => setBaru(e.target.value)}
          required
          minLength={8}
          disabled={loading}
        />
      </label>
      <label className={css.field}>
        <span>Ulangi sandi baru</span>
        <input
          type={lihat ? "text" : "password"}
          autoComplete="new-password"
          value={ulang}
          onChange={(e) => setUlang(e.target.value)}
          required
          minLength={8}
          disabled={loading}
        />
      </label>

      <button
        type="button"
        className={css.lihat}
        onClick={() => setLihat((v) => !v)}
        aria-pressed={lihat}
        disabled={loading}
      >
        {lihat ? "Sembunyikan sandi" : "Lihat sandi"}
      </button>

      <button type="submit" className={css.utama} disabled={loading}>
        {loading ? "Menyimpan..." : "Simpan sandi"}
      </button>
      <button type="button" className={css.kedua} onClick={onBatal} disabled={loading}>
        Batal
      </button>
    </form>
  );
}
