import { useRef, useState } from "react";
import { tr } from "./i18n/bahasa.js";
import SwitchBahasa from "./i18n/SwitchBahasa.jsx";
import { useProteksi } from "./konteks";
import { Ikon } from "./komponen";
import { cariLayar, LAYAR, layarMerek, ORANG, PANDUAN_DI_AKUN, PERAN, TAB, tabUntuk } from "./layarProteksi";
import { bolehLapor } from "./bersama/alur";
import { useAuth } from "./api/AuthContext";
import dasar from "./proteksi.module.css";
import { PerisaiSekolah } from "./gim/GambarGim";
import { ringkasGerakan } from "./layar/gerakanData";
import { ringkasDariGerakanApi, useGerakanApi } from "./api/useGerakanApi";

const HITUNG_KASUS_AWAL = LAYAR.find((l) => l.id === "kasus")?.hitung ?? null;

function inisialDari(nama) {
  if (!nama) return "?";
  const bagian = String(nama).trim().split(/\s+/).slice(0, 2);
  return bagian.map((b) => b[0]?.toUpperCase() || "").join("") || "?";
}

/**
 * Header ringkas yang menempel di atas saat digulir: merek, tab yang selalu terlihat (Ringkasan,
 * Pencegahan, Kejadian, Orang tua, Panduan), lalu lonceng notifikasi, sudut pandang ("Lihat
 * sebagai"), dan Lapor kejadian. Lapor kejadian membuka formulir di layar Kasus dari layar mana
 * pun; di aplikasi orang tua tombol ini disembunyikan karena ponsel punya Lapor Aman sendiri.
 */
export default function ProteksiHeader() {
  const { layar, peran, pindah, hitungKasus, notifikasi, bacaNotifikasi, bacaSemua, keluarga, modeDemo, user } = useProteksi();
  const { logout, bukaGantiSandi, user: authUser } = useAuth();
  const gerakanApi = useGerakanApi({ enabled: !modeDemo });
  const gerakan =
    (!modeDemo && ringkasDariGerakanApi(gerakanApi.data)) ||
    (modeDemo ? ringkasGerakan(keluarga) : { skin: "redup", status: { label: tr("Memuat"), nada: "o" } });
  const [buka, setBuka] = useState(null);
  const loncengRef = useRef(null);
  const peranRef = useRef(null);
  const orangDemo = ORANG[peran] || ORANG.kepsek;
  const orang = modeDemo
    ? orangDemo
    : {
        inisial: inisialDari(user?.name),
        nama: user?.name || orangDemo.nama,
        peran: tr(user?.role_label || orangDemo.peran),
      };
  const tabAktif = cariLayar(layar)?.tab;
  // Live: hanya angka dari layar Kasus (setHitungKasus). Jangan jatuh ke hitungan contoh.
  const jumlahKasus = hitungKasus ?? (modeDemo ? HITUNG_KASUS_AWAL : null);
  const tabs = modeDemo ? TAB : tabUntuk(peran);
  const tujuanMerek = layarMerek(peran);

  const milikSaya = notifikasi.filter((n) => n.peran === peran);
  const belumDibaca = milikSaya.filter((n) => !n.dibaca).length;

  function tutup(kembalikanFokus) {
    const asal = buka === "lonceng" ? loncengRef.current : peranRef.current;
    setBuka(null);
    if (kembalikanFokus) asal?.focus();
  }

  function pilih(id, aksi) {
    setBuka(null);
    pindah(id, aksi);
  }

  function bukaNotifikasi(n) {
    bacaNotifikasi(n.id);
    setBuka(null);
    if (n.tujuan) pindah(n.tujuan.layar, n.tujuan.aksi);
  }

  return (
    <>
      {buka && <button type="button" className="backdrop" aria-label={tr("Tutup menu")} tabIndex={-1} onClick={() => tutup(false)} />}
      <header
        className="header"
        onKeyDown={(e) => {
          if (e.key === "Escape" && buka) {
            e.stopPropagation();
            tutup(true);
          }
        }}
      >
        <div className="hkiri">
          {/* Lencana Sekolah PROTEKSI hidup (sama dengan ujung peta gim keluarga) sebagai logo merek,
              jadi statusnya terlihat di semua layar sekolah; ketuk untuk membuka Gerakan
              (wali kelas: Hasil HEART). */}
          <button
            type="button"
            className={`hmerek s-${gerakan.skin}`}
            onClick={() => pilih(tujuanMerek)}
            aria-label={tr("Sekolah PROTEKSI, {status}. Buka {tujuan}", {
              status: tr(gerakan.status.label),
              tujuan: tujuanMerek === "pemetaan" ? tr("Hasil HEART") : tr("Gerakan"),
            })}
            title={tr("Sekolah PROTEKSI: {status}", { status: tr(gerakan.status.label) })}
          >
            <PerisaiSekolah skin={gerakan.skin} ukuran={30} />
            <span className="brand">{tr("Sekolah Proteksi")}</span>
          </button>
          <nav className="htabs" aria-label={tr("Menu Sekolah Proteksi")}>
            {tabs.map((t) => {
              const aktif = t.id === tabAktif;
              return (
                <button
                  key={t.id}
                  type="button"
                  className={`htab${aktif ? " active" : ""}`}
                  aria-current={aktif ? "page" : undefined}
                  onClick={() => pilih(t.layar)}
                >
                  {tr(t.label)}
                  {t.hitung && jumlahKasus ? (
                    <span className="cnt" aria-label={tr("{n} kasus aktif", { n: jumlahKasus })}>
                      {jumlahKasus}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="hkanan">
          <SwitchBahasa />
          <div className="hpos">
            <button
              ref={loncengRef}
              type="button"
              className="hikon"
              aria-expanded={buka === "lonceng"}
              aria-controls={buka === "lonceng" ? "sp-notif" : undefined}
              aria-label={belumDibaca ? tr("Notifikasi, {n} belum dibaca", { n: belumDibaca }) : tr("Notifikasi")}
              onClick={() => setBuka(buka === "lonceng" ? null : "lonceng")} >
              <Ikon nama="lonceng" size={20} />
              {belumDibaca > 0 && (
                <span className="hbadge" aria-hidden="true">
                  {belumDibaca}
                </span>
              )}
            </button>
            {buka === "lonceng" && (
              <div id="sp-notif" className={`npanel ${dasar.menuMasuk}`} role="dialog" aria-label={tr("Notifikasi {nama}", { nama: orang.nama })}>
                <div className="nhead">
                  <b>{tr("Notifikasi")}</b>
                  <span className="mut">{orang.nama}</span>
                  {belumDibaca > 0 && (
                    <button type="button" className="nsemua" onClick={() => bacaSemua(peran)}>
                      {tr("Tandai semua dibaca")}
                    </button>
                  )}
                </div>
                {milikSaya.length === 0 ? (
                  <p className="nkosong">{tr("Belum ada notifikasi.")}</p>
                ) : (
                  <ul className="nlist">
                    {milikSaya.map((n) => (
                      <li key={n.id}>
                        <button type="button" className={`nitem${n.dibaca ? "" : " baru"}`} onClick={() => bukaNotifikasi(n)}>
                          <span className={`tile ${n.nada} nikon`}>
                            <Ikon nama={n.ikon} size={16} />
                          </span>
                          <span className="nteks">
                            <b>{tr(n.judul)}</b>
                            <span>{tr(n.isi)}</span>
                            <span className="nwaktu">{tr(n.waktu)}</span>
                          </span>
                          {!n.dibaca && <span className="ntitik" aria-label={tr("Belum dibaca")} />}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          <div className="hpos">
            <button
              ref={peranRef}
              type="button"
              className="hbtn peran"
              aria-expanded={modeDemo ? buka === "peran" : buka === "akun"}
              aria-controls={modeDemo && buka === "peran" ? "sp-peran" : buka === "akun" ? "sp-akun" : undefined}
              aria-label={modeDemo ? tr("Ganti sudut pandang, sekarang {peran}", { peran: tr(orang.peran) }) : tr("Akun {nama}", { nama: orang.nama })}
              onClick={() => setBuka(buka ? null : modeDemo ? "peran" : "akun")} >
              <span className="av">{orang.inisial}</span>
              <span className="who">
                <b>{orang.nama}</b>
                <span>{tr(orang.peran)}</span>
              </span>
              <Ikon nama="turun" size={20} />
            </button>
            {modeDemo && buka === "peran" && (
              <nav id="sp-peran" className={`dd ${dasar.menuMasuk}`} style={{ right: 0, width: 284 }} aria-label={tr("Lihat sebagai")}>
                <span className="ddl">{tr("Lihat sebagai")}</span>
                {PERAN.map((p) => {
                  const aktif = p.id === peran;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      className={`navitem${aktif ? " active" : ""}`}
                      aria-current={aktif ? "true" : undefined}
                      onClick={() => pilih(p.layar)}
                    >
                      {tr(p.label)}
                      <span className="sub">{tr(p.sub)}</span>
                    </button>
                  );
                })}
              </nav>
            )}
            {!modeDemo && buka === "akun" && (
              <nav id="sp-akun" className={`dd ${dasar.menuMasuk}`} style={{ right: 0, width: 240 }} aria-label={tr("Akun")}>
                <span className="ddl">{user?.username || authUser?.username}</span>
                {PANDUAN_DI_AKUN.includes(peran) && (
                  <button
                    type="button"
                    className={`navitem${layar === "alur" ? " active" : ""}`}
                    aria-current={layar === "alur" ? "page" : undefined}
                    onClick={() => pilih("alur")}
                  >
                    {tr("Panduan")}
                  </button>
                )}
                <button
                  type="button"
                  className="navitem"
                  onClick={() => {
                    setBuka(null);
                    bukaGantiSandi();
                  }}
                >
                  {tr("Ganti passcode")}
                </button>
                <button type="button" className="navitem" onClick={() => logout()}>
                  {tr("Keluar")}
                </button>
              </nav>
            )}
          </div>

          {layar !== "orangtua" && layar !== "remaja" && bolehLapor(peran) && (
            <button type="button" className="hbtn lapor" onClick={() => pilih("kasus", { jenis: "lapor" })}>
              <Ikon nama="lapor" size={17} />
              {tr("Lapor kejadian")}
            </button>
          )}
        </div>
      </header>
    </>
  );
}
