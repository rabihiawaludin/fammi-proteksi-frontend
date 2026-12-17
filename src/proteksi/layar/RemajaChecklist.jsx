import { useState } from "react";
import { tr } from "../i18n/bahasa.js";
import { PilStatus } from "../bersama/HeartKecil";

/** Kartu pertama yang tampil; sisanya lewat tombol, karena satu anak bisa punya puluhan. */
const KARTU_AWAL = 3;

/** Checklist tindak lanjut HEART yang dicentang siswa sendiri, satu kartu per pernyataan yang belum Aman. */
export default function RemajaChecklist({ kartu, centang, onCentang, adaHasil, memuat = false }) {
  const [semua, setSemua] = useState(false);
  const tampil = semua ? kartu : kartu.slice(0, KARTU_AWAL);

  return (
    <section className="rj-checklist" aria-labelledby="rj-checklist-judul">
      <h2 id="rj-checklist-judul" className="rj-judulkartu">
        {tr("Checklist kamu")}
      </h2>
      <p className="rj-ket">
        {kartu.length > 0
          ? tr("Tindak lanjut dari hasil Screening HEART-mu. Centang yang udah kamu lakuin, +2 keping tiap langkah.")
          : memuat
            ? tr("Checklist kamu lagi dimuat.")
            : adaHasil
              ? tr("Dari hasil screening-mu belum ada yang perlu ditindaklanjuti. Pertahanin yang udah bagus, ya.")
              : tr("Checklist muncul di sini setelah hasil Screening HEART-mu ada.")}
      </p>

      {tampil.map((k) => (
        <article key={k.key} className="rj-kartu rj-putih" aria-label={tr(k.teks)}>
          <div className="rj-checklistpil">
            <span className="rj-tagmisi personal">{tr(k.aspekNama)}</span>
            <PilStatus status={k.status} kecil />
          </div>
          <h3 className="rj-checklistteks">{tr(k.teks)}</h3>
          {k.pembuka ? <p className="rj-ket">{tr(k.pembuka)}</p> : null}
          <ul className="rj-misi">
            {k.tahap.map((t) => (
              <li key={t.id}>
                <label className={centang[t.id] ? "beres" : ""}>
                  <input type="checkbox" checked={Boolean(centang[t.id])} onChange={() => onCentang(t)} />
                  <span>{tr(t.teks)}</span>
                </label>
              </li>
            ))}
          </ul>
        </article>
      ))}

      {kartu.length > KARTU_AWAL && (
        <button type="button" className="rj-tombol kecil lembut" aria-expanded={semua} onClick={() => setSemua((s) => !s)}>
          {semua ? tr("Tampilkan 3 teratas aja") : tr("Lihat {n} checklist lainnya", { n: kartu.length - KARTU_AWAL })}
        </button>
      )}
    </section>
  );
}
