import { useRef, useState } from "react";
import { Ikon } from "../komponen";
import { cariAspek } from "../bersama/heart";
import { BilahKembali } from "./OrangTuaBagian";
import { kelas, useFokusBerganti } from "./OrangTuaAlat";
import { ANAK, JAWABAN_SCREENING, LAMA_SCREENING, SCREENING_ORTU } from "./orangTuaData";
import { tr } from "../i18n/bahasa.js";

/** Cadangan bila API instrumen belum siap. */
function butirCadangan() {
  return SCREENING_ORTU.map((b) => ({
    ...b,
    opsi: JAWABAN_SCREENING.map((label, skor) => ({ skor, label })),
  }));
}

/**
 * Screening HEART dari orang tua: pembuka singkat, satu pernyataan per layar (jawaban langsung
 * lanjut), lalu layar terima kasih. Butir dari master instrumen API bila ada; kalau tidak, contoh.
 */
export default function OrangTuaScreening({
  onSelesai,
  onLihatHasil,
  onKeluar,
  keAtas,
  butir: butirProp,
  loading = false,
  namaOrtu = "Ibu",
  namaAnak = ANAK.nama,
}) {
  const daftar = butirProp?.length ? butirProp : butirCadangan();
  const jumlah = daftar.length;
  const namaPendek = (namaAnak || ANAK.nama).split(/\s+/)[0] || "Anak";

  // -1 = pembuka, 0..jumlah-1 = pernyataan, jumlah = terkirim.
  const [nomor, setNomor] = useState(-1);
  const [jawaban, setJawaban] = useState({});
  const akarRef = useRef(null);
  useFokusBerganti(akarRef, nomor, "[data-fokus-langkah]");

  function ke(n) {
    setNomor(n);
    keAtas();
  }

  function jawab(opsi) {
    const butir = daftar[nomor];
    setJawaban((j) => ({ ...j, [butir.id]: opsi.skor }));
    if (nomor === jumlah - 1) {
      onSelesai?.({
        jawaban: { ...jawaban, [butir.id]: opsi.skor },
        butir: daftar,
      });
      ke(jumlah);
    } else {
      ke(nomor + 1);
    }
  }

  function kembali() {
    if (nomor > -1 && nomor < jumlah) ke(nomor - 1);
    else onKeluar();
  }

  if (loading && !butirProp?.length) {
    return (
      <div ref={akarRef}>
        <BilahKembali judul={tr("Screening HEART")} onKembali={onKeluar} />
        <div className="hp-pad hp-alur">
          <p className="hp-cd" data-fokus-langkah tabIndex={-1}>
            {tr("Menyiapkan pernyataan screening…")}
          </p>
        </div>
      </div>
    );
  }

  if (nomor === jumlah) {
    return (
      <div ref={akarRef}>
        <BilahKembali judul={tr("Screening HEART")} onKembali={onKeluar} />
        <div className="hp-pad hp-alur">
          <div className="hp-big">
            <span className="hp-ic hp-g hp-icbesar">
              <Ikon nama="centang" size={36} />
            </span>
            <h3 className="hp-h" tabIndex={-1} data-fokus-langkah>
              {tr("Terima kasih, {nama}", { nama: namaOrtu })}
            </h3>
            <p className="hp-cd">{tr("Jawaban screening {nama} sudah tercatat.", { nama: namaPendek })}</p>
          </div>
          <button type="button" className="hp-btnp" onClick={onLihatHasil}>
            {tr("Lihat hasil")}
          </button>
          <button type="button" className="hp-ghost" onClick={onKeluar}>
            {tr("Ke Beranda")}
          </button>
        </div>
      </div>
    );
  }

  if (nomor === -1) {
    return (
      <div ref={akarRef}>
        <BilahKembali judul={tr("Screening HEART")} onKembali={onKeluar} />
        <div className="hp-pad hp-alur">
          <div className="hp-big">
            <span className="hp-ic hp-p hp-icbesar">
              <Ikon nama="hati" size={34} />
            </span>
            <h3 className="hp-h" tabIndex={-1} data-fokus-langkah>
              {tr("Screening HEART {nama}", { nama: namaPendek })}
            </h3>
            <p className="hp-cd">
              {tr("{n} pernyataan, {lama}. Jawab sesuai keseharian {nama} sebulan terakhir.", {
                n: jumlah,
                lama: tr(LAMA_SCREENING),
                nama: namaPendek,
              })}
            </p>
          </div>
          <button type="button" className="hp-btnp" onClick={() => ke(0)} disabled={!jumlah}>
            {tr("Mulai")}
          </button>
        </div>
      </div>
    );
  }

  const butir = daftar[nomor];
  const aspek = cariAspek(butir.aspek);
  const opsi = butir.opsi?.length
    ? butir.opsi
    : JAWABAN_SCREENING.map((label, skor) => ({ skor, label }));

  return (
    <div ref={akarRef}>
      <BilahKembali judul={tr("Screening HEART")} onKembali={kembali} />
      <div className="hp-pad hp-alur">
        <div className="hp-qhead">
          <span>{tr("{n} dari {m}", { n: nomor + 1, m: jumlah })}</span>
          <span>{tr(aspek?.nama || butir.aspek)}</span>
        </div>
        <div className="hp-prog" aria-hidden="true">
          <span style={{ width: `${Math.round(((nomor + 1) / jumlah) * 100)}%` }} />
        </div>
        <h3 className="hp-qtext hp-pernyataan" tabIndex={-1} data-fokus-langkah key={butir.id}>
          {tr(butir.teks)}
        </h3>
        <div className="hp-jawab" role="group" aria-label={tr("Pilih jawaban")}>
          {opsi.map((j) => (
            <button
              key={`${butir.id}-${j.skor}`}
              type="button"
              className={kelas("hp-jawabb", jawaban[butir.id] === j.skor && "hp-on")}
              aria-pressed={jawaban[butir.id] === j.skor}
              onClick={() => jawab(j)}
            >
              {tr(j.label)}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
