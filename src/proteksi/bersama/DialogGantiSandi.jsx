import { useEffect, useId, useRef, useState } from "react";
import { tr } from "../i18n/bahasa.js";
import { useAuth } from "../api/AuthContext";
import { Ikon } from "../komponen";
import css from "./dialogGantiSandi.module.css";

/** Ganti password dari menu akun. */
export default function DialogGantiSandi() {
  const { gantiSandiTerbuka, tutupGantiSandi, gantiPassword } = useAuth();
  const judulId = useId();
  const pertamaRef = useRef(null);

  useEffect(() => {
    if (!gantiSandiTerbuka) return undefined;
    const t = window.setTimeout(() => pertamaRef.current?.focus(), 40);
    return () => window.clearTimeout(t);
  }, [gantiSandiTerbuka]);

  if (!gantiSandiTerbuka) return null;
  return (
    <div className={css.akar} role="presentation">
      <button type="button" className={css.lapis} aria-label={tr("Tutup")} onClick={tutupGantiSandi} />
      <div className={css.dialog} role="dialog" aria-modal="true" aria-labelledby={judulId}>
        <FormSandi judulId={judulId} pertamaRef={pertamaRef} onBatal={tutupGantiSandi} onSimpan={gantiPassword} />
      </div>
    </div>
  );
}

/** `wajib`: sesudah masuk dengan passcode. Tanpa password lama dan tanpa tombol tutup. */
export function FormSandi({ judulId, pertamaRef, onBatal, onSimpan, wajib = false }) {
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
      setErr(tr("Password baru harus 6 digit angka."));
      return;
    }
    if (baru !== ulang) {
      setErr(tr("Ulangan password belum sama."));
      return;
    }
    setLoading(true);
    try {
      await onSimpan({
        password_lama: wajib ? undefined : lama,
        password: baru,
        password_confirmation: ulang,
      });
    } catch (e2) {
      const pesan =
        tr(e2?.data?.errors?.password?.[0]) ||
        e2?.data?.message ||
        e2?.message ||
        tr("Password belum tersimpan. Coba lagi.");
      setErr(pesan);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className={css.form} onSubmit={kirim} noValidate>
      {!wajib && (
        <div className={css.kepala}>
          <h2 id={judulId} className={css.judul}>
            {tr("Ganti password")}
          </h2>
          <button type="button" className={css.tutup} aria-label={tr("Tutup")} onClick={onBatal}>
            <Ikon nama="tutup" size={18} />
          </button>
        </div>
      )}

      {err ? (
        <p className={css.err} role="alert">
          {err}
        </p>
      ) : null}

      {!wajib && (
        <label className={css.field}>
          <span>{tr("Password lama")}</span>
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
      )}
      <label className={css.field}>
        <span>{tr("Password baru (6 digit angka)")}</span>
        <input
          ref={wajib ? pertamaRef : undefined}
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
        <span>{tr("Ulangi password baru")}</span>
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
        {lihat ? tr("Sembunyikan password") : tr("Lihat password")}
      </button>

      <button type="submit" className={css.utama} disabled={loading}>
        {loading ? tr("Menyimpan...") : tr("Simpan password")}
      </button>
      <button type="button" className={css.kedua} onClick={onBatal} disabled={loading}>
        {wajib ? tr("Keluar") : tr("Batal")}
      </button>
    </form>
  );
}
