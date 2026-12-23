import { Fragment, useState } from "react";
import { BAB, SLIDE, slideBab } from "./dataSlide.js";
import { Ikon } from "./bagianSlide.jsx";
import s from "./LaporanYayasan.module.css";

/** Dock bab laporan: satu ikon per bab, titik di bawahnya jumlah slide, daftar slide muncul saat disorot. */
export default function Dock({ nomor, onPindah }) {
  // Daftar terbuka ke bawah seperti di desain, atau ke atas bila layarnya tidak cukup tinggi.
  const [keAtas, setKeAtas] = useState(false);
  const aktif = SLIDE[nomor].id[0];

  function ukur(e) {
    const perlu = 70 + 30 * slideBab(e.currentTarget.dataset.bab).length;
    setKeAtas(e.currentTarget.getBoundingClientRect().bottom + perlu > window.innerHeight);
  }

  return (
    <nav className={s.dock} aria-label="Bab laporan">
      {BAB.map((b) => {
        const isi = slideBab(b.id);
        const nama = `${b.id} · ${b.nama}`;
        return (
          <Fragment key={b.id}>
            <div className={s.bab} data-bab={b.id} onMouseEnter={ukur} onFocus={ukur}>
              <button
                type="button"
                className={`${s.babTombol} ${b.nada ? s[b.nada] : ""}`}
                aria-label={nama}
                aria-current={b.id === aktif ? "true" : undefined}
                onClick={() => onPindah(isi[0].nomor)}
              >
                <Ikon nama={b.ikon} ukuran={24} />
              </button>
              <div className={s.titik} aria-hidden="true">
                {isi.map((x) => <span key={x.id} className={x.nomor === nomor ? s.titikAktif : ""} />)}
              </div>
              <div className={`${s.daftarSlide} ${keAtas ? s.keAtas : ""}`}>
                <div>
                  <span>{nama}</span>
                  {isi.map((x) => (
                    <button key={x.id} type="button" aria-current={x.nomor === nomor ? "true" : undefined} onClick={() => onPindah(x.nomor)}>
                      {x.id} · {x.nama}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            {b.pisah ? <span className={s.pemisah} aria-hidden="true" /> : null}
          </Fragment>
        );
      })}
    </nav>
  );
}
