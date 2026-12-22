import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "../../api/AuthContext";
import { apiYayasanLaporan, apiYayasanLaporanShow } from "../../api/client";
import { Ikon } from "./bagianSlide.jsx";
import { SLIDE, inisialSekolah, namaBerkas } from "./dataSlide.js";
import Dock from "./Dock.jsx";
import Slide from "./Slide.jsx";
import s from "./LaporanYayasan.module.css";

const LEBAR = 1060;
const TINGGI = 596;

/** Ukuran slide mengikuti jendela; rasionya tetap 16:9 karena seluruh slide diperbesar sekaligus. */
function useSkala() {
  const hitung = () => {
    const { innerWidth: w, innerHeight: h } = window;
    // 262 dan 180: ruang untuk kepala, dock, dan jarak di layar tinggi dan layar pendek.
    const muat = Math.min((w - 40) / LEBAR, (h - (h >= 840 ? 262 : 200)) / TINGGI, Math.max(1, w / 1440));
    return Math.max(0.3, muat);
  };
  const [skala, setSkala] = useState(hitung);
  useEffect(() => {
    const ubah = () => setSkala(hitung());
    window.addEventListener("resize", ubah);
    return () => window.removeEventListener("resize", ubah);
  }, []);
  return skala;
}

/** Tombol dengan daftar pilihan; menutup saat klik di luar atau Escape. */
function Pilihan({ label, tombol, kanan = false, children }) {
  const [buka, setBuka] = useState(false);
  const akar = useRef(null);
  useEffect(() => {
    if (!buka) return undefined;
    const luar = (e) => { if (!akar.current?.contains(e.target)) setBuka(false); };
    const esc = (e) => { if (e.key === "Escape") setBuka(false); };
    document.addEventListener("mousedown", luar);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", luar);
      document.removeEventListener("keydown", esc);
    };
  }, [buka]);
  return (
    <div ref={akar} className={s.pilihan}>
      <button type="button" className={s.tombol} aria-haspopup="menu" aria-expanded={buka} aria-label={label} onClick={() => setBuka((v) => !v)}>
        {tombol}
      </button>
      {buka ? <div role="menu" className={`${s.menu} ${kanan ? s.menuKanan : ""}`} onClick={() => setBuka(false)}>{children}</div> : null}
    </div>
  );
}

function Pesan({ judul, isi, aksi }) {
  return (
    <div className={s.pesan} role="status">
      <h1>{judul}</h1>
      <p>{isi}</p>
      {aksi ? <button type="button" className={s.tombol} onClick={aksi}><b>Coba lagi</b></button> : null}
    </div>
  );
}

export default function LaporanYayasan({ tinjau = null }) {
  const { logout, bukaGantiSandi } = useAuth();
  const [daftar, setDaftar] = useState(null);
  const [laporanId, setLaporanId] = useState(tinjau);
  const [laporan, setLaporan] = useState(null);
  const [kode, setKode] = useState(null);
  const [nomor, setNomor] = useState(0);
  const [gagal, setGagal] = useState(false);
  const [coba, setCoba] = useState(0);
  const [unduh, setUnduh] = useState(null);
  const skala = useSkala();

  useEffect(() => {
    if (tinjau) return undefined;
    let hidup = true;
    apiYayasanLaporan()
      .then((d) => {
        if (!hidup) return;
        setDaftar(d);
        setLaporanId((id) => id ?? d.sekolah.find((x) => x.laporan)?.laporan.id ?? null);
      })
      .catch(() => hidup && setGagal(true));
    return () => { hidup = false; };
  }, [tinjau, coba]);

  useEffect(() => {
    if (!laporanId) return undefined;
    let hidup = true;
    apiYayasanLaporanShow(laporanId)
      .then((d) => {
        if (!hidup) return;
        setLaporan(d);
        setKode((k) => (d.kelas.some((x) => x.kode === k) ? k : d.kelas[0]?.kode ?? null));
      })
      .catch(() => hidup && setGagal(true));
    return () => { hidup = false; };
  }, [laporanId, coba]);

  const pindah = useCallback((n) => setNomor(Math.max(0, Math.min(SLIDE.length - 1, n))), []);

  useEffect(() => {
    const tekan = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.("input, textarea, select, [role=dialog], [role=menu]")) return;
      const geser = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 }[e.key];
      if (geser) setNomor((n) => Math.max(0, Math.min(SLIDE.length - 1, n + geser)));
      else if (e.key === "Home") setNomor(0);
      else if (e.key === "End") setNomor(SLIDE.length - 1);
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", tekan);
    return () => window.removeEventListener("keydown", tekan);
  }, []);

  const kelas = laporan?.kelas.find((x) => x.kode === kode) ?? null;

  async function unduhPpt() {
    setUnduh("proses");
    try {
      const { unduhPptx } = await import("./buatPptx.jsx");
      await unduhPptx({
        kelas,
        asal: `${laporan.sekolah} · ${laporan.periode}`,
        nama: namaBerkas(laporan.sekolah, kelas.kode, laporan.periode),
      });
      setUnduh(null);
    } catch (e) {
      console.error(e);
      setUnduh("gagal");
    }
  }

  function ulangi() {
    setGagal(false);
    setCoba((n) => n + 1);
  }

  let isi;
  if (gagal) {
    isi = <Pesan judul="Laporan belum bisa dibuka" isi="Periksa koneksi internet, lalu coba lagi." aksi={ulangi} />;
  } else if (kelas) {
    isi = (
      <div className={s.bingkaiSlide} style={{ width: LEBAR * skala, height: TINGGI * skala }}>
        <div key={`${laporan.id}-${kode}-${nomor}`} className={s.muncul}>
          <div style={{ transform: `scale(${skala})`, transformOrigin: "0 0" }}>
            <Slide kelas={kelas} nomor={nomor} onPindah={pindah} />
          </div>
        </div>
      </div>
    );
  } else if (daftar && !laporanId) {
    isi = daftar.sekolah.length
      ? <Pesan judul="Laporan sedang disiapkan" isi="Laporan tampil di sini setelah ditinjau tim Fammi." />
      : <Pesan judul="Belum ada sekolah" isi="Hubungkan sekolah ke yayasan ini lewat tim Fammi." />;
  } else if (laporan) {
    isi = <Pesan judul="Laporan masih kosong" isi="Belum ada kelas dengan hasil screening di periode ini." />;
  } else {
    isi = <div className={`${s.bingkaiSlide} ${s.memuat}`} style={{ width: LEBAR * skala, height: TINGGI * skala }} role="status" aria-label="Memuat laporan" />;
  }

  const namaSekolah = laporan?.sekolah ?? daftar?.yayasan ?? "";

  return (
    <div className={s.halaman}>
      <header className={s.kepala} style={{ maxWidth: LEBAR * Math.max(skala, 1) }}>
        <Pilihan
          label={`Pilih sekolah, sekarang ${namaSekolah}`}
          tombol={<><Ikon nama="menu" ukuran={24} /><span className={s.lencana} aria-hidden="true">{inisialSekolah(namaSekolah)}</span><span className={s.namaSekolah}>{namaSekolah}</span></>}
        >
          {daftar ? (
            <>
              <p>{daftar.yayasan}</p>
              {daftar.sekolah.map((x) => (
                <button
                  key={x.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={x.laporan?.id === laporanId}
                  disabled={!x.laporan}
                  onClick={() => { setLaporanId(x.laporan.id); setNomor(0); }}
                >
                  <span>{x.nama}</span>
                  <small>{x.laporan ? x.laporan.periode : "Laporan sedang disiapkan"}</small>
                </button>
              ))}
              <hr />
            </>
          ) : null}
          <button type="button" role="menuitem" onClick={bukaGantiSandi}>Ganti password</button>
          <button type="button" role="menuitem" onClick={logout}>Keluar</button>
        </Pilihan>
        {tinjau ? <span className={s.tinjau}>Tinjauan admin</span> : null}
        <span className={s.renggang} />
        {kelas ? (
          <>
            <Pilihan
              kanan
              label={`Pilih kelas, sekarang ${kode}`}
              tombol={<><Ikon nama="groups" ukuran={24} /><b>Kelas</b><span className={s.kelasAktif}>{kode}</span><Ikon nama="expand_more" ukuran={24} /></>}
            >
              {laporan.kelas.map((x) => (
                <button key={x.kode} type="button" role="menuitemradio" aria-checked={x.kode === kode} onClick={() => setKode(x.kode)}>
                  <span>Kelas {x.kode}</span><small>{x.n} siswa</small>
                </button>
              ))}
            </Pilihan>
            <button type="button" className={s.tombol} disabled={unduh === "proses"} onClick={unduhPpt}>
              <Ikon nama="file_download" ukuran={24} /><b>{unduh === "proses" ? "Menyiapkan PPT..." : "Download Laporan"}</b>
            </button>
          </>
        ) : null}
      </header>
      {unduh === "gagal" ? <p className={s.gagalUnduh} role="alert">PPT belum berhasil dibuat. Coba tekan Download Laporan lagi.</p> : null}
      <main className={s.utama}>{isi}</main>
      {kelas && !gagal ? <Dock nomor={nomor} onPindah={pindah} /> : null}
    </div>
  );
}
