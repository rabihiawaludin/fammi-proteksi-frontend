import { useState } from "react";
import { useProteksi } from "../konteks";
import { Ikon, KepalaLaci, Laci } from "../komponen";
import { ALUR } from "../bersama/alur";
import { CHECKLIST } from "../bersama/tindakLanjut";
import { IKON_RIWAYAT, KASUS_RAKA } from "./profilAnakData";
import { tr } from "../i18n/bahasa.js";

const K = KASUS_RAKA;

/** Butir checklist tanggapan pertama kasus ini (tugas wali kelas), dibaca untuk batas waktunya. */
const BUTIR_TANGGAPAN = CHECKLIST.find((c) => c.kasus === K.id && c.oleh === "walas");

/** Sudah ditanggapi? Mengikuti centang butir tanggapan pertama di konteks prototipe. */
function useSudahDitanggapi() {
  const { centang } = useProteksi();
  return BUTIR_TANGGAPAN ? (centang[BUTIR_TANGGAPAN.id] ?? BUTIR_TANGGAPAN.selesai) : false;
}

const LABEL_TAHAP = {
  triage: "Menunggu dicek",
  tugas: "Mencari penanggung jawab",
  tangani: "Sedang ditangani",
  pantau: "Dipantau",
  selesai: "Selesai",
};

/**
 * Kasus aktif di kartu "Yang perlu dilakukan".
 * Demo: KASUS_RAKA. Live: props `kasus` dari API (kode, judul, tingkat, tahap).
 */
export function KasusAktif({ kasus = null }) {
  const { pindah } = useProteksi();
  const [laci, setLaci] = useState(false);
  const sudah = useSudahDitanggapi();
  const live = Boolean(kasus?.dariApi || kasus?.apiId);

  if (live) {
    const kode = kasus.id || kasus.kode || "Kasus";
    const judul = kasus.judul || kasus.topik || "Laporan kejadian";
    const tingkat = kasus.tingkat || kasus.tingkatUsulan || "Sedang";
    const tahap = kasus.tahap || "triage";
    const nada = tingkat === "Darurat" || tingkat === "Tinggi" ? "bad" : tingkat === "Sedang" ? "warn" : "gray";
    return (
      <div className="ksbaris">
        <span className="tile red" aria-hidden="true">
          <Ikon nama="tiket" size={19} />
        </span>
        <div className="ksbarisisi">
          <p className="ksjudul">
            <span className={`pill sm ${nada}`}>{tr(tingkat)}</span>
            <b>
              {tr("Kasus")} {kode}: {tr(judul)}
            </b>
          </p>
          <p className="ksket">{tr(LABEL_TAHAP[tahap] || tahap)}</p>
        </div>
        <button
          type="button"
          className="ghost sm"
          onClick={() => pindah("kasus", { jenis: "kasus", id: kode })}
        >
          {tr("Buka kasus")}
          <Ikon nama="kanan" size={16} />
        </button>
      </div>
    ); } return (
    <div className="ksbaris">
      <span className="tile red" aria-hidden="true">
        <Ikon nama="tiket" size={19} />
      </span>
      <div className="ksbarisisi">
        <p className="ksjudul">
          <span className="pill sm bad">{tr(K.tingkat)}</span>
          <b>
            {tr("Kasus")} {K.id}: {tr(K.judul)}
          </b>
        </p>
        <p className="ksket">
          {sudah ? tr("{label} sudah tercatat, tepat waktu.", { label: tr(K.sla.label) }) : `${tr(K.sla.label)}: ${tr(K.sla.sisa)} · ${tr(K.sla.batas)}`}
        </p>
      </div>
      <button type="button" className="ghost sm" aria-haspopup="dialog" onClick={() => setLaci(true)}>
        {tr("Lihat kasus")}
        <Ikon nama="kanan" size={16} />
      </button>

      {laci && (
        <Laci label={tr("Kasus {id}", { id: K.id })} labelTutup={tr("Tutup kasus")} lebar={560} className="lacikasus" onTutup={() => setLaci(false)}>
          <KepalaLaci
            awal={
              <div className="tile red">
                <Ikon nama="tiket" size={22} />
              </div>
            }
            judul={tr("Kasus {id}", { id: K.id })}
            sub={tr(K.judul)}
            onTutup={() => setLaci(false)}
          />
          <p className="ksjudul">
            <span className="pill sm bad">{tr(K.tingkat)}</span>
            <span className="ksket">
              {tr(K.kategori)} · {tr(K.ket)}
            </span>
          </p>

          <div className="kswaktu">
            {sudah ? (
              <p>
                <b>{tr(K.sla.label)} {tr("sudah tercatat, tepat waktu.")}</b>
                <span>{K.sla.sesudah}</span>
              </p>
            ) : (
              <>
                <p>
                  <b>
                    {tr(K.sla.label)}: {K.sla.sisa}
                  </b>
                  <span>{K.sla.batas}</span>
                </p>
                <span className="kswbatang" aria-hidden="true">
                  <span style={{ width: `${K.sla.persen}%` }} />
                </span>
              </>
            )}
          </div>

          <ol className="kstahap" aria-label={tr("Posisi kasus di alur kejadian")}>
            {ALUR.kejadian.langkah.map((l, i) => {
              const t = K.tahap[l.id];
              const status = t?.status ?? "nanti";
              const ket = sudah && t?.ketSesudahTanggapan ? t.ketSesudahTanggapan : t?.ket;
              return (
                <li key={l.id} className={`kst ${status}`} aria-current={status === "aktif" ? "step" : undefined}>
                  <span className="kstno" aria-hidden="true">
                    {status === "selesai" ? <Ikon nama="centang" size={13} /> : i + 1}
                  </span>
                  <span className="kstteks">
                    <b>{tr(l.label)}</b>
                    {ket && <span>{ket}</span>}
                  </span>
                </li>
              );
            })}
          </ol>
          <p className="ksnote">{K.sebelumnya}</p>

          <div className="dacts">
            <button type="button" className="btnp" onClick={() => pindah("kasus", { jenis: "kasus", id: K.id })}>
              {tr("Buka di layar Kasus")}
              <Ikon nama="kanan" size={16} />
            </button>
          </div>
        </Laci>
      )}
    </div>
  );
}

/**
 * Baris "Riwayat" di menu bawah Laporan anak: catatan terbaru sebagai cuplikan, seluruh riwayat
 * (skrining, pengamatan, tindak lanjut, kasus, kontak orang tua) terbuka di laci.
 */
export function RiwayatAnak({ riwayat = [] }) {
  const [laci, setLaci] = useState(false);
  const daftar = Array.isArray(riwayat) ? riwayat : [];
  const terbaru = daftar[0];
  const cuplikan = terbaru
    ? tr("{n} catatan · Terakhir {tanggal}: {teks}", { n: daftar.length, tanggal: tr(terbaru.d), teks: tr(terbaru.t) })
    : tr("Belum ada catatan di sesi ini.");

  return (
    <li>
      <button type="button" className="pmbaris" aria-haspopup="dialog" onClick={() => setLaci(true)}>
        <span className="tile p" aria-hidden="true">
          <Ikon nama="riwayat" size={19} />
        </span>
        <span className="pmteks">
          <b>{tr("Riwayat")}</b>
          <span>{cuplikan}</span>
        </span>
        <Ikon nama="kanan" size={18} className="pmpanah" />
      </button>

      {laci && (
        <Laci label={tr("Riwayat anak")} labelTutup={tr("Tutup riwayat")} lebar={560} className="laciriwayat" onTutup={() => setLaci(false)}>
          <KepalaLaci
            awal={
              <div className="tile p">
                <Ikon nama="riwayat" size={22} />
              </div>
            }
            judul={tr("Riwayat")}
            sub={daftar.length ? tr("{n} catatan, terbaru di atas.", { n: daftar.length }) : tr("Belum ada catatan.")}
            onTutup={() => setLaci(false)}
          />
          {daftar.length === 0 ? (
            <p className="tlkosong">{tr("Belum ada catatan pengamatan atau tindak lanjut di sesi ini.")}</p>
          ) : (
            <ol className="rwdaftar">
              {daftar.map((e) => (
                <li key={e.id} className="rwi">
                  <span className="rwtgl">{tr(e.d)}</span>
                  <span className={`rwikon ${e.jenis}`} aria-hidden="true">
                    <Ikon nama={IKON_RIWAYAT[e.jenis] || "riwayat"} size={15} />
                  </span>
                  <span className="rwteks">
                    <b>{tr(e.t)}</b>
                    {tr(e.x)}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </Laci>
      )}
    </li>
  );
}
