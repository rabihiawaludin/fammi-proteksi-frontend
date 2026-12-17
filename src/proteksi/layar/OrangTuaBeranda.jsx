import { useId, useState } from "react";
import { Ikon } from "../komponen";
import { PetaHati } from "../bersama/HeartKecil";
import { KartuGim } from "../gim/GimSekolah";
import { statusAspekDariLaporan } from "../api/mapData";
import { hitungSelesai, kelas } from "./OrangTuaAlat";
import { MiniLangkah } from "./OrangTuaBagian";
import {
  ANAK,
  ASPEK_PER_STATUS,
  HASIL_RAKA,
  KS015,
  LAMA_SCREENING,
  RITME,
  SCREENING_ORTU,
  STATUS_TAHAP,
  cuplikanRutin,
} from "./orangTuaData";
import { tr } from "../i18n/bahasa.js";

// Aspek yang disebut di kartu HEART: Perlu Perhatian Lebih lebih dulu, lalu Perlu Diperhatikan.
function sorotDariHasil(hasil) {
  if (!hasil) {
    return ASPEK_PER_STATUS.waspada[0]
      ? { teks: tr("{aspek} terindikasi perlu didampingi", { aspek: tr(ASPEK_PER_STATUS.waspada[0].nama) }), nada: "bad" }
      : ASPEK_PER_STATUS.perhatian[0]
        ? { teks: tr("{aspek} terindikasi perlu diperhatikan", { aspek: tr(ASPEK_PER_STATUS.perhatian[0].nama) }), nada: "warn" }
        : { teks: tr("Semua aspek Aman"), nada: "ok" };
  }
  const entri = Object.entries(hasil);
  const waspada = entri.find(([, s]) => s === "waspada");
  if (waspada) return { teks: tr("Ada aspek terindikasi perlu didampingi"), nada: "bad" };
  const perhatian = entri.find(([, s]) => s === "perhatian");
  if (perhatian) return { teks: tr("Ada aspek terindikasi perlu diperhatikan"), nada: "warn" };
  return { teks: tr("Semua aspek Aman"), nada: "ok" };
}

/**
 * Beranda aplikasi orang tua, urut menurut prioritas (masukan pemilik produk 2026-11-25):
 * 1. Lapor Aman, inti sistem krisis.
 * 2. Keadaan laporan yang sedang berjalan.
 * 3. Cuplikan tiga butir checklist, supaya langsung terbayang yang perlu dilakukan.
 * 4. Ajak anak bercerita: pilihan, tidak wajib.
 * 5. Hasil Screening HEART.
 * Selama orang tua belum mengisi screening, ajakan screening naik ke paling atas (di atas Lapor
 * Aman) dan juga tampil sebagai popup saat aplikasi dibuka (di OrangTua.jsx). Tidak ada tombol
 * menghubungi wali kelas: semua dari orang tua lewat formulir.
 */
export default function OrangTuaBeranda({
  centang,
  onCentang,
  laporanBaru,
  onBukaTab,
  onLapor,
  onCeritaAnak,
  onScreening,
  rutin,
  heartSelesai,
  gim,
  onBukaGim,
  namaAnak = ANAK.nama,
  namaLiveGim = null,
  laporanHeart = null,
  live = false,
  memuat = false,
  sebut = "Ibu",
}) {
  const NAMA = (namaAnak || ANAK.nama).split(/\s+/).filter(Boolean)[0] || "Anak";
  const hasilHeart = laporanHeart ? statusAspekDariLaporan(laporanHeart) : HASIL_RAKA;
  const SOROT = sorotDariHasil(laporanHeart ? hasilHeart : null);
  const laporanAktif = (laporanBaru || []).filter((l) => l.tahap !== "selesai");
  // Live: hanya laporan belum selesai. Demo: tambah KS-015 contoh bila tidak ada di daftar.
  const laporan = laporanAktif[0] || (live ? null : KS015);
  const jumlahAktif = live ? laporanAktif.length : laporanAktif.length + 1;
  const nSelesai = hitungSelesai(rutin, centang);
  // Butir cuplikan dipilih ulang hanya saat isi daftarnya berganti (mis. data baru selesai dimuat),
  // supaya butir yang baru dicentang tetap di tempatnya (tercoret).
  const kunciRutin = rutin.map((b) => b.id).join("|");
  const [pilihan, setPilihan] = useState({ kunci: null, ids: [] });
  if (pilihan.kunci !== kunciRutin) {
    setPilihan({ kunci: kunciRutin, ids: cuplikanRutin(rutin, centang).map((b) => b.id) });
  }
  const cuplikan = pilihan.ids.map((id) => rutin.find((b) => b.id === id)).filter(Boolean);
  // Urutan animasi masuk: kartu screening yang belum diisi menggeser kartu lain satu langkah.
  const geser = heartSelesai ? 0 : 1;

  const kartuScreening = (
    <button type="button" className="hp-bk hp-bk-heart hp-lebar" style={{ "--urut": 0 }} onClick={onScreening}>
      <span className="hp-bk-ikon hp-bk-ikonungu">
        <Ikon nama="hati" size={26} />
      </span>
      <span className="hp-fleks">
        <b className="hp-bk-judul">{tr("Isi Screening HEART {nama}", { nama: NAMA })}</b>
        <span className="hp-bk-ket">{tr("{n} pernyataan, {lama}", { n: SCREENING_ORTU.length, lama: tr(LAMA_SCREENING) })}</span>
      </span>
      <Ikon nama="kanan" size={20} className="hp-chev" />
    </button>
  ); return (
    <div className="hp-pad">
      <div className="hp-bento">
        {!heartSelesai && kartuScreening}

        <button type="button" className="hp-bk hp-bk-lapor hp-lebar" style={{ "--urut": geser }} onClick={onLapor}>
          <span className="hp-bk-ikon">
            <Ikon nama="perisaiCentang" size={26} />
          </span>
          <span className="hp-fleks">
            <b>{tr("Lapor Aman")}</b>
            <span>{tr("Anak tidak aman? Lapor sekarang.")}</span>
          </span>
          <Ikon nama="kanan" size={22} />
        </button>

        {laporan ? (
          <button type="button" className="hp-bk hp-bk-putih hp-lebar hp-bk-laporan" style={{ "--urut": geser + 1 }} onClick={() => onBukaTab("laporanku")}>
            <span className="hp-fleks">
              <span className="hp-bk-label">{tr("Laporanku · {n} aktif", { n: jumlahAktif })}</span>
              <span className="hp-bk-baris">
                <b className="hp-bk-judul">{laporan.kode}</b>
                <span className={`pill sm ${laporan.tahap === "triage" ? "warn" : "mid"}`}>{tr(STATUS_TAHAP[laporan.tahap])}</span>
              </span>
              <MiniLangkah tahap={laporan.tahap} />
            </span>
            <Ikon nama="kanan" size={20} className="hp-chev" />
          </button>
        ) : (
          <button type="button" className="hp-bk hp-bk-putih hp-lebar hp-bk-laporan" style={{ "--urut": geser + 1 }} onClick={() => onBukaTab("laporanku")}>
            <span className="hp-fleks">
              <span className="hp-bk-label">{tr("Laporanku")}</span>
              <b className="hp-bk-judul">{tr("Belum ada laporan aktif")}</b>
              <span className="hp-bk-ket">{tr("Ketuk untuk buat laporan baru.")}</span>
            </span>
            <Ikon nama="kanan" size={20} className="hp-chev" />
          </button>
        )}

        <section className="hp-bk hp-bk-putih hp-lebar hp-bk-cek" style={{ "--urut": geser + 2 }} aria-labelledby="ortu-b-cek">
          <div className="hp-bk-baris">
            <h3 id="ortu-b-cek" className="hp-bk-label">
              {tr("Checklist")}
            </h3>
            {rutin.length > 0 && <span className="hp-bk-label">{tr("{n} dari {m} selesai", { n: nSelesai, m: rutin.length })}</span>}
          </div>
          {cuplikan.length > 0 ? (
            <ul className="hp-cuplik">
              {cuplikan.map((b) => (
                <BarisCuplikan key={b.id} butir={b} selesai={Boolean(centang[b.id])} onCentang={onCentang} />
              ))}
            </ul>
          ) : (
            <p className="hp-bk-ket">
              {memuat
                ? tr("Memuat checklist...")
                : !rutin.length
                  ? tr("Belum ada checklist.")
                  : sebut
                    ? tr("Semua checklist selesai. Terima kasih, {sebut}.", { sebut })
                    : tr("Semua checklist selesai. Terima kasih.")}
            </p>
          )}
          <button type="button" className="hp-tautan" onClick={() => onBukaTab("checklist")}>
            {tr("Lihat semua")}
            <Ikon nama="kanan" size={16} />
          </button>
        </section>

        <button type="button" className="hp-bk hp-bk-cerita hp-lebar" style={{ "--urut": geser + 3 }} onClick={onCeritaAnak}>
          <span className="hp-bk-ikonkecil">
            <Ikon nama="senyum" size={22} />
          </span>
          <span className="hp-fleks">
            <b>{tr("Ajak {nama} bercerita", { nama: NAMA })}</b>
            <span className="hp-bk-ket">{tr("Pilihan, kapan saja.")}</span>
          </span>
          <Ikon nama="kanan" size={20} className="hp-chev" />
        </button>

        {heartSelesai && (
          <button type="button" className="hp-bk hp-bk-heart hp-lebar" style={{ "--urut": 4 }} onClick={() => onBukaTab("heart")}>
            <span className="hp-bk-hati" aria-hidden="true">
              <PetaHati hasil={hasilHeart} lebar={72} label={tr("Peta HEART {nama}", { nama: NAMA })} />
            </span>
            <span className="hp-fleks">
              <span className="hp-bk-label">{tr("Hasil Screening HEART")}</span>
              <span className={`hp-bk-sorot hp-st-${SOROT.nada}`}>
                <span className="hp-sorotdot" aria-hidden="true" />
                {SOROT.teks}
              </span>
            </span>
            <Ikon nama="kanan" size={20} className="hp-chev" />
          </button>
        )}

        {/* Gim Sekolah Proteksi: tambahan, selalu paling bawah supaya urutan prioritas tidak berubah. */}
        {gim && <KartuGim state={gim} onBuka={onBukaGim} namaLive={namaLiveGim} />}
      </div>
    </div>
  );
}

/** Satu butir cuplikan checklist: kotak centang, judul, dan ritmenya. */
function BarisCuplikan({ butir, selesai, onCentang }) {
  const id = useId();
  return (
    <li className={kelas("hp-cuplikb", selesai && "hp-selesai")}>
      <input
        id={id}
        type="checkbox"
        className="hp-cek"
        checked={selesai}
        onChange={(e) => onCentang(butir, e.target.checked)} />
      <label htmlFor={id}>
        <span className="hp-cuplikjudul">{tr(butir.judul)}</span>
        {butir.ritme && RITME[butir.ritme] ? <span className="hp-cm">{tr(RITME[butir.ritme])}</span> : null}
      </label>
    </li>
  );
}
