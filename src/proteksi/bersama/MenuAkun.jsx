import { useEffect, useRef, useState } from "react";
import { tr } from "../i18n/bahasa.js";
import { useAuth } from "../api/AuthContext";
import { Ikon } from "../komponen";

/**
 * Tombol akun halus untuk aplikasi keluarga: avatar/inisial, menu kecil, Keluar.
 * Sengaja bukan pil ungu "Keluar" yang mencolok di kepala layar.
 */
export default function MenuAkun({ inisial = "?", username, className = "" }) {
  const { logout, user, bukaGantiSandi } = useAuth();
  const [buka, setBuka] = useState(false);
  const akarRef = useRef(null);
  const label = username || user?.username || "Akun";
  const huruf = (inisial || "?").toString().charAt(0).toUpperCase();

  useEffect(() => {
    if (!buka) return undefined;
    function tutup(e) {
      if (!akarRef.current?.contains(e.target)) setBuka(false);
    }
    function esc(e) {
      if (e.key === "Escape") setBuka(false);
    }
    document.addEventListener("mousedown", tutup);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", tutup);
      document.removeEventListener("keydown", esc);
    };
  }, [buka]);

  return (
    <div ref={akarRef} className={`sp-akun ${className}`.trim()}>
      <button
        type="button"
        className="sp-akun-tombol"
        aria-expanded={buka}
        aria-haspopup="menu"
        aria-label={tr("Akun {nama}", { nama: label })}
        onClick={() => setBuka((v) => !v)} >
        <span className="sp-akun-av" aria-hidden="true">
          {huruf}
        </span>
      </button>
      {buka ? (
        <div className="sp-akun-menu" role="menu">
          <p className="sp-akun-user">{label}</p>
          <button
            type="button"
            className="sp-akun-keluar"
            role="menuitem"
            onClick={() => {
              setBuka(false);
              bukaGantiSandi();
            }}
          >
            <Ikon nama="gembok" size={18} />
            {tr("Ganti passcode")}
          </button>
          <button
            type="button"
            className="sp-akun-keluar"
            role="menuitem"
            onClick={() => {
              setBuka(false);
              logout();
            }}
          >
            <Ikon nama="keluar" size={18} />
            {tr("Keluar")}
          </button>
        </div>
      ) : null}
    </div>
  );
}
