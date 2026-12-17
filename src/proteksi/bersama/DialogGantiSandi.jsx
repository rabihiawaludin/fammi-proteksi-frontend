import { useEffect, useId, useRef, useState } from "react";
import { tr } from "../i18n/bahasa.js";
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
    const t = window.setTimeout(() => pertamaRef.current?.focus(), 40); return () => window.clearTimeout(t); }, [gantiSandiMode]); if (!gantiSandiMode) return null; return (
    <div className={css.akar} role="presentation">
      <button
        type="button"
        className={css.lapis}
        aria-label={tr("Tutup")}
        onClick={() => (gantiSandiMode === "tanya" ? tundaGantiSandi() : tutupGantiSandi())} />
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
          {tr("Ganti passcode sekarang?")}
        </h2>
      </div>
      <p className={css.isi}>
        {tr("Akun ini masih memakai passcode awal dari sekolah. Lebih aman diganti (6 digit angka).")}
      </p>
      <button ref={pertamaRef} type="button" className={css.utama} onClick={onYa}>
        {tr("Ya, ganti")}
      </button>
      <button type="button" className={css.kedua} onClick={onNanti}>
        {tr("Nanti")}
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

  function hanyaDigit(nilai) {
    return String(nilai || "").replace(/\D/g, "").slice(0, 6);
  }

  async function kirim(e) {
    e.preventDefault();
    setErr(null);
    if (!/^\d{6}$/.test(baru)) {
      setErr(tr("Passcode baru harus 6 digit angka."));
      return;
    }
    if (baru !== ulang) {
      setErr(tr("Ulangan passcode belum sama."));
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
        tr("Gagal mengganti passcode.");
      setErr(pesan);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className={css.form} onSubmit={kirim} noValidate>
      <div className={css.kepala}>
        <h2 id={judulId} className={css.judul}>
          {tr("Ganti passcode")}
        </h2>
        <button type="button" className={css.tutup} aria-label={tr("Tutup")} onClick={onBatal}>
          <Ikon nama="tutup" size={18} />
        </button>
      </div>

      {err ? (
        <p className={css.err} role="alert">
          {err}
        </p>
      ) : null}

      <label className={css.field}>
        <span>{tr("Passcode lama")}</span>
        <input
          ref={pertamaRef}
          type={lihat ? "text" : "password"}
          autoComplete="current-password"
          inputMode="numeric"
          value={lama}
          onChange={(e) => setLama(e.target.value)}
          required
          disabled={loading}
        />
      </label>
      <label className={css.field}>
        <span>{tr("Passcode baru (6 digit)")}</span>
        <input
          type={lihat ? "text" : "password"}
          autoComplete="new-password"
          inputMode="numeric"
          pattern="[0-9]{6}"
          maxLength={6}
          value={baru}
          onChange={(e) => setBaru(hanyaDigit(e.target.value))}
          required
          disabled={loading}
        />
      </label>
      <label className={css.field}>
        <span>{tr("Ulangi passcode baru")}</span>
        <input
          type={lihat ? "text" : "password"}
          autoComplete="new-password"
          inputMode="numeric"
          pattern="[0-9]{6}"
          maxLength={6}
          value={ulang}
          onChange={(e) => setUlang(hanyaDigit(e.target.value))}
          required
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
        {lihat ? tr("Sembunyikan passcode") : tr("Lihat passcode")}
      </button>

      <button type="submit" className={css.utama} disabled={loading}>
        {loading ? tr("Menyimpan...") : tr("Simpan passcode")}
      </button>
      <button type="button" className={css.kedua} onClick={onBatal} disabled={loading}>
        {tr("Batal")}
      </button>
    </form>
  );
}
