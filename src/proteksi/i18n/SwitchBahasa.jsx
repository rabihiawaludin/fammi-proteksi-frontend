import { apiAktif, apiSimpanBahasa, bacaToken } from "../api/client.js";
import { setBahasa, tr } from "./bahasa.js";
import { useBahasa } from "./useBahasa.js";
import s from "./switchBahasa.module.css";

function pilihBahasa(kode) {
  setBahasa(kode);
  // Login belum punya akun; demo tanpa token hanya simpan di peramban.
  if (!apiAktif() || !bacaToken()) return;
  apiSimpanBahasa(kode).catch(() => {
    /* UI sudah ganti; simpan akun dicoba lagi saat switch berikutnya */
  });
}

/** Tombol ID / EN. Ganti layar dulu, lalu simpan ke akun bila sudah login. */
export default function SwitchBahasa({ className = "" }) {
  const aktif = useBahasa();
  return (
    <div className={`${s.saklar} ${className}`.trim()} role="group" aria-label={tr("Bahasa")}>
      <button
        type="button"
        className={`${s.opsi} ${aktif === "id" ? s.on : ""}`}
        aria-pressed={aktif === "id"}
        onClick={() => pilihBahasa("id")}
      >
        ID
      </button>
      <button
        type="button"
        className={`${s.opsi} ${aktif === "en" ? s.on : ""}`}
        aria-pressed={aktif === "en"}
        onClick={() => pilihBahasa("en")}
      >
        EN
      </button>
    </div>
  );
}
