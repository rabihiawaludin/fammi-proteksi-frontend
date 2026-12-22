import s from "./slide.module.css";
import { IKON_YAYASAN } from "./ikonYayasan.js";
import { siswa } from "./dataSlide.js";

export function Ikon({ nama, ukuran = 18 }) {
  return (
    <svg viewBox="0 0 24 24" width={ukuran} height={ukuran} fill="currentColor" aria-hidden="true" className={s.ikon}>
      <path d={IKON_YAYASAN[nama]} />
    </svg>
  );
}

const LATAR = { ungu: "#EEEAFF", merah: "#FFDCDC", kuning: "#FFEEC1", hijau: "#DCF4CA" };
const TINTA = { ungu: "#521FAC", merah: "#CB494B", kuning: "#7A4600", hijau: "#236F1A" };
const ISI = { ungu: "#521FAC", merah: "#CB494B", kuning: "#F2B20F", hijau: "#4EB826", muda: "#B9A8F0" };

export function Ubin({ ikon, nada = "ungu", sisi = 32, ukuran = 18 }) {
  return (
    <span className={s.ubin} style={{ width: sisi, height: sisi, borderRadius: sisi === 36 ? 10 : 8, background: LATAR[nada], color: TINTA[nada] }}>
      <Ikon nama={ikon} ukuran={ukuran} />
    </span>
  );
}

export function Kepala({ ikon, nada, judul, children }) {
  return (
    <div className={s.kepala}>
      <Ubin ikon={ikon} nada={nada} />
      <h2>{judul}</h2>
      {children}
    </div>
  );
}

export function Kartu({ children, className = "" }) {
  return <section className={`${s.kartu} ${className}`}>{children}</section>;
}

/** Kesimpulan di dasar kartu. Teksnya sudah ditinjau Admin Fammi. */
export function Simpul({ children, redup = false }) {
  if (!children) return null;
  return <p className={s.simpul} style={redup ? { color: "#5E5E5E" } : undefined}>{children}</p>;
}

export function KotakUngu({ children }) {
  if (!children) return null;
  return <p className={s.kotakUngu}>{children}</p>;
}

export function Batang({ lebar, nada = "ungu", tinggi = 12 }) {
  return (
    <span className={s.jalur} style={{ height: tinggi, borderRadius: tinggi / 2 }} aria-hidden="true">
      <span style={{ width: `${lebar}%`, borderRadius: tinggi / 2, background: ISI[nada] }} />
    </span>
  );
}

const TINTA_NILAI = { merah: "#9E2B2E", kuning: "#7A4600", hijau: "#236F1A" };

/** Satu baris: nama, jumlah siswa, lalu batangnya. */
export function Baris({ label, sub, hit, nada = "ungu", nadaNilai, besar = false, tinggi }) {
  return (
    <div className={besar ? s.barisBesar : s.baris}>
      <span className={s.barisTeks}>
        <span>{label}{sub ? <span className={s.redup}> · {sub}</span> : null}</span>
        <b style={{ color: TINTA_NILAI[nadaNilai] ?? "#000000" }}>{siswa(hit)}</b>
      </span>
      <Batang lebar={hit.p} nada={nada} tinggi={tinggi ?? (besar ? 14 : 12)} />
    </div>
  );
}

export function Daftar({ jarak = 12, children }) {
  return <div className={s.daftar} style={{ gap: jarak }}>{children}</div>;
}
