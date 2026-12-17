import { useEffect, useState } from "react";
import { localeTanggal, tr } from "../i18n/bahasa.js";
import { useProteksi } from "../konteks";
import { Ikon, KepalaKartu, KepalaLaci, Laci, MuatLayar, Segmen } from "../komponen";
import { ORANG } from "../layarProteksi";
import { MISI_GIM } from "../gim/gimData";
import { PerisaiSekolah } from "../gim/GambarGim";
import { tautanWa } from "../bersama/whatsapp";
import { KASUS_AWAL, TAHAP, kasusDariLapor } from "./kasusData";
import { TANGGAL } from "./ringkasanData";
import {
  JALUR_LENCANA,
  KELAS_ORTU_RENDAH,
  STUDI_KASUS,
  dariAplikasi,
  kalimatGerakan,
  kelas2B,
  misiMingguIni,
  misiPerAspek,
  namaOrtu,
  pantauMisiDunia,
  pesanGrupKepsek,
  pesanGrupWalas,
  ringkasGerakan,
} from "./gerakanData";
import { apiAktif, apiKasusList } from "../api/client";
import { mapKasusDariApi } from "../api/mapData";
import { ringkasDariGerakanApi, useGerakanApi } from "../api/useGerakanApi";
import css from "./Gerakan.module.css";

const NADA_TINGKAT = { Darurat: "crit", Tinggi: "bad", Sedang: "warn", Rendah: "gray" };
const LABEL_STATUS = { waspada: "Perlu Perhatian Lebih", perhatian: "Perlu Diperhatikan" };
const PIL_STATUS = { waspada: "bad", perhatian: "warn" };
/** Nama orang tua yang belum mulai, paling banyak sekian chip; sisanya diringkas. */
const CHIP_MAKS = 6;

/**
 * Layar Gerakan PROTEKSI (2026-12-03): laporan sisi sekolah untuk proses bisnis aplikasi remaja dan
 * orang tua, yaitu gim Sekolah PROTEKSI, misi personal vs Misi Sekolah PROTEKSI, misi pengasuhan,
 * dan Lapor Aman dari aplikasi. Isinya mengikuti sudut pandang (peran layar null, seperti Hasil
 * HEART): Kepala Sekolah melihat syarat menyala seluruh sekolah, Guru BK laporan dari aplikasi dan
 * misi pengasuhan, wali kelas orang tua kelasnya. Less is more: yang perlu ditindaklanjuti dulu,
 * rincian sesudahnya. Data dan aturannya di gerakanData.js.
 */
export default function Gerakan() {
  const { peran } = useProteksi();
  if (peran === "walas") return <GerakanWalas />; if (peran === "bk") return <GerakanBk />; return <GerakanKepsek />;
}

/** Bilah kemajuan dengan penanda ambang 80%. */
function BarAmbang({ label, k, satuan }) {
  return (
    <div className="gkBar">
      <div className="gkBarAtas">
        <span className="gkBarLabel">{tr(label)}</span>
        <span className="gkBarNilai">
          <b>{k.persen}%</b> {tr("{n} dari {m} {satuan}", { n: k.n, m: k.dari, satuan: tr(satuan) })}
        </span>
      </div>
      <div
        className="gkJalur"
        role="img"
        aria-label={k.cukup
          ? tr("{label}: {persen}%, syarat 80%, sudah tercapai", { label: tr(label), persen: k.persen })
          : tr("{label}: {persen}%, syarat 80%, kurang {n} {satuan}", { label: tr(label), persen: k.persen, n: k.kurang, satuan: tr(satuan) })}
      >
        <span className={`gkIsi${k.cukup ? " cukup" : ""}`} style={{ "--p": `${Math.min(100, k.persen)}%` }} />
        <span className="gkAmbang" aria-hidden="true" />
      </div>
      <p className="gkBarKet">{k.cukup ? tr("Syarat 80% tercapai") : tr("Kurang {n} {satuan} untuk 80%", { n: k.kurang, satuan: tr(satuan) })}</p>
    </div>
  );
}

/** Delapan tempat rawan di peta gim: terang atau masih berkabut. */
function DaftarTempat({ g }) {
  return (
    <div className="gkTempatBlok">
      <p className="gkSub">
        <b>{tr("{n} dari {m}", { n: g.terang, m: g.total })}</b> {tr("tempat rawan sudah terang")}
      </p>
      <ul className="gkTempat">
        {g.tempat.map((t) => (
          <li key={t.id} className={t.terang ? "terang" : ""}>
            <span className="gkTitik" aria-hidden="true" />
            {tr(t.nama)}
            <span className="sr">{t.terang ? tr(", terang") : tr(", masih berkabut")}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const KELOMPOK_PANTAU = [
  { id: "siswa", label: "Siswa" },
  { id: "ortu", label: "Orang tua" },
];

/**
 * Pemantauan penyelesaian Misi Sekolah PROTEKSI minggu ini: tren empat minggu, lalu tiap misi
 * dengan yang paling jarang selesai di atas. `kelas` "2B" = orang tua kelas 2B saja (wali kelas),
 * tanpa pilihan kelompok dan tanpa tren.
 */
function PantauMisi({ kelas = null }) {
  const { keluarga } = useProteksi();
  const [kelompok, setKelompok] = useState("siswa");
  const k = kelas ? "ortu" : kelompok;
  const p = pantauMisiDunia(keluarga, k, kelas);
  const satuan = k === "ortu" ? "orang tua" : "siswa";
  const sebelum = p.tren ? p.tren[p.tren.length - 2].n : null;
  const naik = sebelum != null ? p.total - sebelum : null;
  const puncak = p.tren ? Math.max(...p.tren.map((t) => t.n)) : 1; const terendah = p.baris[0]; const labelKelas = kelas || ""; return (
    <section className="card tcard" aria-labelledby={`gk-pantau-${kelas || "sekolah"}`}>
      <div className="tophead">
        <KepalaKartu
          ikon="perisaiCentang"
          judul={kelas ? tr("Misi Sekolah PROTEKSI orang tua {kelas}", { kelas: labelKelas }) : tr("Penyelesaian Misi Sekolah PROTEKSI")}
        />
        {!kelas && <Segmen label={tr("Kelompok yang dipantau")} pilihan={KELOMPOK_PANTAU} nilai={kelompok} onPilih={setKelompok} />}
      </div>
      <h3 className="sr" id={`gk-pantau-${kelas || "sekolah"}`}>
        {tr("Penyelesaian tiap Misi Sekolah PROTEKSI oleh {satuan} minggu ini", { satuan: tr(satuan) })}
      </h3>
      {p.tren && (
        <div className="gkTren">
          <p className="gkBesar">
            <b>{p.total.toLocaleString(localeTanggal())}</b> {tr("misi selesai minggu ini")}
            {naik != null && (
              <span className={`gkDelta${naik < 0 ? " turun" : ""}`}>{tr("{n} dari minggu lalu", { n: `${naik >= 0 ? "+" : ""}${naik}` })}</span>
            )}
          </p>
          <ol className="gkKolom" aria-label={tr("Misi selesai per minggu: {daftar}", { daftar: p.tren.map((t) => `${tr(t.label)} ${t.n}`).join(", ") })}>
            {p.tren.map((t, i) => (
              <li key={t.label} className={i === p.tren.length - 1 ? "kini" : ""} aria-hidden="true">
                <span className="gkKolomAngka">{t.n}</span>
                <span className="gkKolomBatang" style={{ "--t": `${Math.round((t.n / puncak) * 100)}%`, "--i": i }} />
                <span className="gkKolomLabel">{tr(t.label)}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
      <ul className="gkDaftar">
        {p.baris.map((b) => (
          <li key={b.id}>
            <span className="gkNama">
              <b>{tr(b.judul)}</b>
              <span>{tr(b.jenis)}</span>
            </span>
            <span className="gkMini" aria-hidden="true">
              <span style={{ "--p": `${b.persen}%` }} />
            </span>
            <span className="gkAngka" aria-label={tr("{n} dari {m} {satuan}, {p}%", { n: b.selesai, m: b.dari, satuan: tr(satuan), p: b.persen })}>
              {`${b.persen}%`}
              <small>{`${b.selesai}/${b.dari}`}</small>
            </span>
          </li>
        ))}
      </ul>
      <p className="gkKet">{kelas
        ? tr("Paling jarang selesai: {judul} ({jenis}). Persen dari seluruh {satuan} kelas {kelas}.", { judul: tr(terendah.judul), jenis: tr(terendah.jenis), satuan: tr(satuan), kelas: labelKelas })
        : tr("Paling jarang selesai: {judul} ({jenis}). Persen dari seluruh {satuan}.", { judul: tr(terendah.judul), jenis: tr(terendah.jenis), satuan: tr(satuan) })}</p>
    </section>
  );
}

function tanggalHariIni() {
  return new Date().toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/** Pantau misi Dunia Proteksi dari agregat gim_states (live). */
function PantauMisiServer({ baris = [] }) {
  const terendah = baris[0];
  return (
    <section className="card tcard" aria-labelledby="gk-pantau-misi">
      <div className="tophead">
        <KepalaKartu ikon="perisaiCentang" judul={tr("Penyelesaian Misi Sekolah PROTEKSI")} />
      </div>
      <h3 className="sr" id="gk-pantau-misi">
        {tr("Penyelesaian tiap misi gim oleh keluarga, paling jarang di atas")}
      </h3>
      {baris.length === 0 ? (
        <p className="gkKet">{tr("Belum ada data penyelesaian misi dari gim keluarga.")}</p>
      ) : (
        <ul className="gkDaftar">
          {baris.map((b) => (
            <li key={b.id}>
              <span className="gkNama">
                <b>{tr(b.judul)}</b>
                <span>{tr(b.jenis)}</span>
              </span>
              <span className="gkMini" aria-hidden="true">
                <span style={{ "--p": `${b.persen}%` }} />
              </span>
              <span className="gkAngka" aria-label={tr("{n} dari {m}, {p}%", { n: b.selesai, m: b.dari, p: b.persen })}>
                {`${b.persen}%`}
                <small>{`${b.selesai}/${b.dari}`}</small>
              </span>
            </li>
          ))}
        </ul>
      )}
      {terendah ? (
        <p className="gkKet">{tr("Paling jarang selesai: {judul}. Persen dari keluarga yang punya keadaan gim.", { judul: tr(terendah.judul) })}</p>
      ) : null}
    </section>
  );
}

/** Hasil misi refleksi gim (renungkan) untuk Kepala Sekolah dan Guru BK. */
function RefleksiServer({ baris = [] }) {
  return (
    <section className="card tcard" aria-labelledby="gk-refleksi">
      <KepalaKartu ikon="buku" judul={tr("Refleksi Sekolah PROTEKSI")} />
      <h3 className="sr" id="gk-refleksi">
        {tr("Penyelesaian misi refleksi di gim keluarga")}
      </h3>
      {baris.length === 0 ? (
        <p className="gkKet">{tr("Belum ada keluarga yang menyelesaikan misi refleksi minggu ini.")}</p>
      ) : (
        <ul className="gkDaftar">
          {baris.map((b) => (
            <li key={b.id}>
              <span className="gkNama">
                <b>{tr(b.judul)}</b>
                <span>{tr("Refleksi")}</span>
              </span>
              <span className="gkMini" aria-hidden="true">
                <span style={{ "--p": `${b.persen}%` }} />
              </span>
              <span className="gkAngka" aria-label={tr("{n} dari {m}, {p}%", { n: b.selesai, m: b.dari, p: b.persen })}>
                {`${b.persen}%`}
                <small>{`${b.selesai}/${b.dari}`}</small>
              </span>
            </li>
          ))}
        </ul>
      )}
      <p className="gkKet">{tr("Isi jawaban refleksi tetap pribadi. Sekolah hanya melihat berapa keluarga yang sudah mengisi.")}</p>
    </section>
  );
}

/**
 * Kepala halaman yang sama untuk ketiga sudut pandang, dengan lencana Sekolah PROTEKSI di kanan.
 * `statusG` wajib dari sumber yang sama dengan kartu syarat (API live atau ringkasGerakan demo).
 */
function Judul({ eyebrow, judul, lead, statusG }) {
  const { keluarga } = useProteksi();
  const g = statusG || ringkasGerakan(keluarga);
  const skin = g?.skin || "redup";
  const label = g?.status?.label || "Belum menyala";
  return (
    <section className="titlerow gkJudul">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="h1" data-judul-layar="">
          {judul}
        </h1>
        <p className="lead">{lead}</p>
      </div>
      <div className={`gkLencana s-${skin}`}>
        <PerisaiSekolah skin={skin} ukuran={64} label={tr("Lencana Sekolah PROTEKSI: {label}", { label: tr(label) })} />
        <span className="gkLencanaTeks">
          <span>{tr("Sekolah PROTEKSI")}</span>
          <b>{tr(label)}</b>
        </span>
      </div>
    </section>
  );
}

/** Jalur tiga tingkat lencana: yang sudah dicapai menyala, berikutnya tampil redup sebagai tujuan. */
function LencanaJalur({ skin }) {
  const kini = JALUR_LENCANA.findIndex((j) => j.skin === skin); return (
    <ol className="gkJalurLencana" aria-label={tr("Tingkat lencana Sekolah PROTEKSI")}>
      {JALUR_LENCANA.map((j, i) => {
        const keadaan = i < kini ? "lewat" : i === kini ? "kini" : "nanti";
        return (
          <li key={j.skin} className={keadaan} aria-current={keadaan === "kini" ? "step" : undefined}>
            <PerisaiSekolah skin={j.skin} ukuran={52} />
            <span className="gkNama">
              <b>{tr(j.label)}</b>
              <span>{keadaan === "kini" ? tr("Sekarang") : j.syarat}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/**
 * Tombol pesan grup WhatsApp: membuka pratinjau pesan berformat (tebal, daftar bernomor) yang siap
 * dikirim ke grup. Pengirim menyalin pesannya atau membuka WhatsApp (wa.me tanpa nomor), lalu
 * memilih grupnya sendiri.
 */
function TombolPesanGrup({ label, judul, grup, pesan }) {
  const { toast } = useProteksi();
  const [buka, setBuka] = useState(false);
  async function salin() {
    try {
      await navigator.clipboard.writeText(pesan);
      toast(tr("Pesan disalin. Tempel di grup WhatsApp."));
    } catch {
      toast(tr("Salin tidak tersedia di peramban ini. Pakai tombol Buka WhatsApp."));
    }
  }
  return (
    <>
      <button type="button" className="ghost sm" onClick={() => setBuka(true)} aria-haspopup="dialog">
        <Ikon nama="kirim" size={16} />
        {label}
      </button>
      {buka && (
        <Laci label={judul} labelTutup={tr("Tutup pesan")} onTutup={() => setBuka(false)} lebar={440}>
          <KepalaLaci
            awal={
              <span className="tile ok hdr" aria-hidden="true">
                <Ikon nama="obrolan" size={16} />
              </span>
            }
            judul={judul}
            sub={tr("Pesan untuk {grup}. Pilih grupnya di WhatsApp, lalu kirim.", { grup: tr(grup) })}
            onTutup={() => setBuka(false)} />
          <div className="gkWa">
            <div className="gkWaGelembung">
              <PesanWa teks={pesan} />
            </div>
            <p className="gkKet">{tr("Pesan ini tidak menyebut nama orang tua atau anak, karena dibaca seluruh grup.")}</p>
            <div className="gkWaTombol">
              <button type="button" className="ghost" onClick={salin}>
                <Ikon nama="tugas" size={16} />
                {tr("Salin pesan")}
              </button>
              <a className="btnp" href={tautanWa(pesan)} target="_blank" rel="noreferrer">
                <Ikon nama="kirim" size={16} />
                {tr("Buka WhatsApp")}
              </a>
            </div>
          </div>
        </Laci>
      )}
    </>
  );
}

/** Pratinjau format WhatsApp: *teks* jadi tebal, baris dipertahankan. */
function PesanWa({ teks }) {
  return teks.split("\n").map((baris, i) =>
    baris === "" ? (
      <br key={i} />
    ) : (
      <p key={i}>
        {baris.split(/(\*[^*]+\*)/g).map((b, j) => (b.startsWith("*") && b.endsWith("*") && b.length > 2 ? <b key={j}>{b.slice(1, -1)}</b> : b))}
      </p>
    ),
  );
}

/* ---------- Kepala Sekolah ---------- */

function GerakanKepsek() {
  const { keluarga, misiRemaja, centang, checklistTambahan, laporanBaru, pindah, modeDemo, user } = useProteksi();
  const gerakanApi = useGerakanApi({ enabled: !modeDemo });
  const gApi = ringkasDariGerakanApi(gerakanApi.data);
  // Live: hanya API. Demo: mock gim keluarga.
  const g = !modeDemo ? gApi : ringkasGerakan(keluarga);
  const kelasRendah = !modeDemo
    ? gerakanApi.data?.kelas_ortu_rendah || []
    : KELAS_ORTU_RENDAH;
  const namaKepsek = gerakanApi.data?.kepsek?.nama || user?.name || ORANG.kepsek.nama;
  const misiMock = misiMingguIni({ keluarga, misiRemaja, centang, tambahan: checklistTambahan });
  const misi = !modeDemo
    ? gerakanApi.data?.misi_personal
      ? {
          siswa: {
            ...gerakanApi.data.misi_personal.siswa,
            dunia: gerakanApi.data.misi_personal.siswa.selesai,
          },
          ortu: {
            ...gerakanApi.data.misi_personal.ortu,
            dunia: gerakanApi.data.misi_personal.ortu.selesai,
          },
        }
      : { siswa: { selesai: 0, total: 0, dunia: 0 }, ortu: { selesai: 0, total: 0, dunia: 0 } }
    : misiMock;
  const kasusApi = useKasusKeluargaApi(modeDemo);
  const laporan = laporanAplikasi(laporanBaru, kasusApi, modeDemo);
  const dariServer = !modeDemo;

  if (!modeDemo && (gerakanApi.loading || !g)) {
    return (
      <div className={`isi ${css.layar}`}>
        <MuatLayar
          eyebrow={tr("Gerakan Sekolah PROTEKSI")}
          judul={tr("Sekolah PROTEKSI")}
          lead={gerakanApi.error || tr("Memuat data gerakan...")}
          baris={4}
        />
      </div>
    ); } return (
    <div className={`isi ${css.layar}`}>
      <Judul
        eyebrow={tr("Gerakan Sekolah PROTEKSI · {tanggal}", { tanggal: !modeDemo ? tanggalHariIni() : TANGGAL })}
        judul={tr("Sekolah PROTEKSI")}
        statusG={g}
        lead={
          dariServer
            ? `${tr(kalimatGerakan(g))} ${tr("Angka dari checklist, screening, dan hasil HEART.")}`
            : tr(kalimatGerakan(g))
        }
      />

      {!g.ortu.cukup && kelasRendah.length > 0 && (
        <section className="card tcard" aria-labelledby="gk-dorong">
          <div className="tophead">
            <KepalaKartu ikon="bendera" nada="red" judul={tr("Perlu didorong")} />
            <TombolPesanGrup
              label={tr("Minta wali kelas mengajak")}
              judul={tr("Pesan untuk grup wali kelas")}
              grup={tr("grup wali kelas")}
              pesan={pesanGrupKepsek(g, kelasRendah, namaKepsek)}
            />
          </div>
          <h3 className="sr" id="gk-dorong">
            {tr("Kelas dengan orang tua paling sedikit ikut")}
          </h3>
          <p className="gkKet">
            {dariServer
              ? tr("Kelas dengan orang tua paling sedikit yang sudah ikut (checklist atau screening).")
              : tr("Kelas dengan orang tua paling sedikit menjalankan misi minggu ini.")}
          </p>
          <ul className="gkDaftar">
            {kelasRendah.map((k) => (
              <li key={k.kelas}>
                <span className="gkNama">
                  <b>{tr("Kelas {kelas}", { kelas: k.kelas })}</b>
                  <span>{k.wali}</span>
                </span>
                <span className="gkMini" aria-hidden="true">
                  <span style={{ "--p": `${k.persen}%` }} />
                </span>
                <span className="gkAngka">{`${k.ikut}/${k.dari}`}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="card tcard" aria-labelledby="gk-syarat">
        <div className="tophead">
          <KepalaKartu ikon="perisai" judul={tr("Syarat Sekolah PROTEKSI menyala")} />
          <span className={`pill sm ${g.status.nada === "ok" ? "ok" : "warn"}`}>{tr(g.status.label)}</span>
        </div>
        <h3 className="sr" id="gk-syarat">
          {tr("Syarat menyala: 80% siswa ikut, ditambah 80% orang tua untuk skin keluarga")}
        </h3>
        <LencanaJalur skin={g.skin} />
        <div className="gkDua">
          <BarAmbang label={tr("Siswa ikut gerakan")} k={g.siswa} satuan="siswa" />
          <BarAmbang label={tr("Orang tua ikut gerakan")} k={g.ortu} satuan="orang tua" />
        </div>
        <DaftarTempat g={g} />
        {dariServer && (
          <p className="gkKet">{tr("Status dihitung dari partisipasi warga; peta tempat rawan di gim belum ikut dihitung.")}</p>
        )}
      </section>

      {dariServer ? <PantauMisiServer baris={gerakanApi.data?.pantau_misi || []} /> : <PantauMisi />}
      {dariServer ? <RefleksiServer baris={gerakanApi.data?.refleksi || []} /> : null}

      <div className="gkPasang">
        <section className="card tcard" aria-labelledby="gk-misi">
          <KepalaKartu ikon="ceklis" judul={tr("Misi minggu ini")} />
          <h3 className="sr" id="gk-misi">
            {dariServer ? tr("Checklist personal siswa dan orang tua") : tr("Misi personal dan Misi Sekolah PROTEKSI minggu ini")}
          </h3>
          <dl className="gkAngkaDaftar">
            <div>
              <dt>{dariServer ? tr("Checklist siswa") : tr("Misi personal siswa")}</dt>
              <dd>
                <b>{misi.siswa.persen}%</b> {tr("butir selesai")}
              </dd>
            </div>
            <div>
              <dt>{dariServer ? tr("Checklist orang tua") : tr("Misi personal orang tua")}</dt>
              <dd>
                <b>{misi.ortu.persen}%</b> {tr("butir selesai")}
              </dd>
            </div>
            {!dariServer && (
              <div>
                <dt>{tr("Misi Sekolah PROTEKSI")}</dt>
                <dd>
                  <b>{(misi.siswa.dunia + misi.ortu.dunia).toLocaleString(localeTanggal())}</b> {tr("misi selesai")}
                </dd>
              </div>
            )}
          </dl>
          <p className="gkKet">
            {dariServer
              ? tr("Dihitung dari checklist yang sudah selesai di aplikasi.")
              : tr("Misi personal adalah tindak lanjut hasil Screening HEART tiap anak.")}
          </p>
        </section>

        <section className="card tcard" aria-labelledby="gk-lapor">
          <div className="tophead">
            <KepalaKartu ikon="lapor" nada="red" judul={tr("Laporan dari aplikasi")} />
            <button type="button" className="ghost sm" onClick={() => pindah("kasus")}>
              {tr("Buka kasus")}
              <Ikon nama="kanan" size={16} />
            </button>
          </div>
          <h3 className="sr" id="gk-lapor">
            {tr("Lapor Aman dari aplikasi orang tua dan remaja")}
          </h3>
          <p className="gkBesar">
            <b>{laporan.aktif.length}</b> {tr("laporan berjalan")}
          </p>
          <p className="gkKet">{tr("{n} menunggu dicek Guru BK. Lapor Aman orang tua dan remaja masuk ke antrean yang sama.", { n: laporan.menunggu })}</p>
        </section>
      </div>
    </div>
  );
}

/* ---------- Guru BK ---------- */

/** Kasus dari aplikasi keluarga yang belum selesai, laporan baru selama demo di atas. */
function laporanAplikasi(laporanBaru = [], kasusApi = null, modeDemo = true) {
  if (!modeDemo) {
    const aktif = Array.isArray(kasusApi) ? kasusApi.filter((c) => c.tahap !== "selesai") : [];
    return { aktif, menunggu: aktif.filter((c) => c.tahap === "triage").length, sumber: "api" };
  }
  if (Array.isArray(kasusApi)) {
    const aktif = kasusApi.filter((c) => c.tahap !== "selesai");
    return { aktif, menunggu: aktif.filter((c) => c.tahap === "triage").length, sumber: "api" };
  }
  const baru = laporanBaru.map((l) => kasusDariLapor(l.lapor, l.id, 0, l.sumber));
  const aktif = [...baru, ...KASUS_AWAL].filter((c) => dariAplikasi(c.sumber) && c.tahap !== "selesai");
  return { aktif, menunggu: aktif.filter((c) => c.tahap === "triage").length, sumber: "mock" };
}

/** Mode aplikasi: ambil kasus kanal Lapor Aman / cerita anak dari server. */
function useKasusKeluargaApi(modeDemo) {
  const [kasusApi, setKasusApi] = useState(() => (!modeDemo && apiAktif() ? [] : null));
  useEffect(() => {
    if (modeDemo || !apiAktif()) {
      setKasusApi(null);
      return undefined;
    }
    let hidup = true;
    apiKasusList({ per_page: 50 })
      .then((res) => {
        if (!hidup) return;
        const rows = (res?.data || []).map(mapKasusDariApi).filter((c) => {
          const kanal = String(c.kanal || c.sumber || "");
          return /lapor_aman|cerita_anak|aplikasi|Lapor Aman/i.test(kanal);
        });
        setKasusApi(rows);
      })
      .catch(() => {
        if (hidup) setKasusApi([]);
      });
    return () => {
      hidup = false;
    };
  }, [modeDemo]);
  return kasusApi;
}

function GerakanBk() {
  const { keluarga, misiRemaja, centang, checklistTambahan, laporanBaru, pindah, modeDemo, user } = useProteksi();
  const gerakanApi = useGerakanApi({ enabled: !modeDemo });
  const kasusApi = useKasusKeluargaApi(modeDemo);
  const dariServer = !modeDemo && gerakanApi.data;
  const g = dariServer ? ringkasDariGerakanApi(gerakanApi.data) : ringkasGerakan(keluarga);
  const aspek = dariServer
    ? gerakanApi.data.misi_per_aspek || []
    : misiPerAspek({ misiRemaja, centang, tambahan: checklistTambahan });
  const laporan = laporanAplikasi(laporanBaru, kasusApi, modeDemo);
  const namaBk = user?.name || ORANG.bk.nama;

  if (!modeDemo && gerakanApi.loading) {
    return (
      <div className={`isi ${css.layar}`}>
        <MuatLayar
          eyebrow={`${tr(ORANG.bk.peran)} · ${!modeDemo ? tanggalHariIni() : TANGGAL}`}
          judul={tr("Gerakan PROTEKSI")}
          lead={gerakanApi.error || tr("Memuat data gerakan...")}
          baris={4}
        />
      </div>
    ); } return (
    <div className={`isi ${css.layar}`}>
      <Judul
        eyebrow={`${tr(ORANG.bk.peran)} · ${namaBk} · ${!modeDemo ? tanggalHariIni() : TANGGAL}`}
        judul={tr("Gerakan PROTEKSI")}
        statusG={g}
        lead={
          dariServer
            ? tr("Laporan dari aplikasi keluarga dulu, lalu misi personal dari checklist.")
            : tr("Laporan dari aplikasi keluarga dulu, lalu misi personal dan misi pengasuhan minggu ini.")
        }
      />

      <section className="card tcard" aria-labelledby="gk-bk-lapor">
        <div className="tophead">
          <KepalaKartu ikon="lapor" nada="red" judul={tr("Laporan dari aplikasi keluarga")} />
          <button type="button" className="ghost sm" onClick={() => pindah("kasus", { jenis: "tahap", id: "triage" })}>
            {tr("Buka antrean")}
            <Ikon nama="kanan" size={16} />
          </button>
        </div>
        <h3 className="sr" id="gk-bk-lapor">
          {tr("Lapor Aman orang tua dan remaja yang belum selesai")}
        </h3>
        {laporan.aktif.length === 0 ? (
          <p className="gkKet">{tr("Belum ada laporan dari aplikasi yang berjalan.")}</p>
        ) : (
          <ul className="gkDaftar">
            {laporan.aktif.slice(0, 4).map((c) => (
              <li key={c.id}>
                <span className={`pill sm ${NADA_TINGKAT[c.tingkat] || NADA_TINGKAT[c.tingkatUsulan] || "gray"}`}>
                  {tr(c.tingkat || c.tingkatUsulan || "—")}
                </span>
                <span className="gkNama">
                  <b>{tr(c.judul)}</b>
                  <span>{`${c.id} · ${tr(c.sumber)}`}</span>
                </span>
                <span className="gkAngka">{tr(TAHAP[c.tahap]?.label)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {dariServer ? <PantauMisiServer baris={gerakanApi.data?.pantau_misi || []} /> : <PantauMisi />}
      {dariServer ? <RefleksiServer baris={gerakanApi.data?.refleksi || []} /> : null}

      <div className="gkPasang">
        <section className="card tcard" aria-labelledby="gk-aspek">
          <KepalaKartu ikon="hati" judul={tr("Misi personal per aspek HEART")} />
          <h3 className="sr" id="gk-aspek">
            {tr("Butir misi personal yang selesai minggu ini per aspek, paling rendah di atas")}
          </h3>
          <ul className="gkDaftar">
            {aspek.map((a) => (
              <li key={a.id}>
                <span className="gkNama">
                  <b>{tr(a.nama)}</b>
                  <span>{tr("{n} keluarga", { n: a.keluarga })}</span>
                </span>
                <span className="gkMini" aria-hidden="true">
                  <span style={{ "--p": `${a.persen}%` }} />
                </span>
                <span className="gkAngka">{`${a.persen}%`}</span>
              </li>
            ))}
          </ul>
          <p className="gkKet">
            {dariServer
              ? tr("Dari checklist rumah dan misi remaja. Isi misi tetap pribadi.")
              : tr("Paling jarang diselesaikan di atas. Angka keluarga hanya ringkasan, isi misi tetap pribadi.")}
          </p>
        </section>

        {dariServer ? (
          <section className="card tcard" aria-labelledby="gk-studi">
            <KepalaKartu ikon="rumah" judul={tr("Studi kasus pengasuhan")} />
            <h3 className="sr" id="gk-studi">
              {tr("Penyelesaian studi kasus pengasuhan di gim")}
            </h3>
            {(gerakanApi.data?.studi_kasus || []).length === 0 ? (
              <p className="gkKet">{tr("Belum ada keluarga yang menyelesaikan studi kasus minggu ini.")}</p>
            ) : (
              <ul className="gkStudi">
                {(gerakanApi.data.studi_kasus || []).map((s) => (
                  <li key={s.id}>
                    <b>{tr(s.judul)}</b>
                    <span className="gkMini lebar" aria-hidden="true">
                      <span style={{ "--p": `${s.persen}%` }} />
                    </span>
                    <span className="gkBarKet">{tr("{n} dari {m} keluarga selesai ({p}%)", { n: s.selesai, m: s.dari, p: s.persen })}</span>
                  </li>
                ))}
              </ul>
            )}
            <p className="gkKet">{tr("Hitungan dari gim keluarga. Pilihan jawaban tetap pribadi.")}</p>
          </section>
        ) : (
          <section className="card tcard" aria-labelledby="gk-studi">
            <KepalaKartu ikon="rumah" judul={tr("Studi kasus pengasuhan")} />
            <h3 className="sr" id="gk-studi">
              {tr("Sebaran jawaban orang tua di studi kasus Misi Sekolah PROTEKSI")}
            </h3>
            <ul className="gkStudi">
              {STUDI_KASUS.map((s) => {
                const m = MISI_GIM.find((x) => x.id === s.id);
                const total = Object.values(s.pilihan).reduce((n, x) => n + x, 0);
                const tepat = m.pilihan.find((p) => p.tepat);
                const keliru = m.pilihan.filter((p) => !p.tepat).sort((p, q) => s.pilihan[q.id] - s.pilihan[p.id])[0]; const persenTepat = Math.round((s.pilihan[tepat.id] / total) * 100); return (
                  <li key={s.id}>
                    <b>{tr(s.judul)}</b>
                    <span className="gkMini lebar" aria-hidden="true">
                      <span style={{ "--p": `${persenTepat}%` }} />
                    </span>
                    <span className="gkBarKet">{tr("{p}% dari {n} orang tua memilih respons yang tepat", { p: persenTepat, n: total })}</span>
                    <span className="gkKutip">
                      {tr("Keliru terbanyak ({p}%): ", { p: Math.round((s.pilihan[keliru.id] / total) * 100) })}
                      <i>{tr(keliru.teks)}</i>
                    </span>
                  </li>
                );
              })}
            </ul>
            <p className="gkKet">{tr("Bahan untuk pertemuan orang tua berikutnya.")}</p>
          </section>
        )}
      </div>
    </div>
  );
}

/* ---------- Wali kelas ---------- */

function GerakanWalas() {
  const { keluarga, centang, checklistTambahan, pindah, modeDemo, user } = useProteksi();
  const gerakanApi = useGerakanApi({ enabled: !modeDemo });
  const dariServer = !modeDemo && gerakanApi.data?.walas;
  const g = !modeDemo ? ringkasDariGerakanApi(gerakanApi.data) : ringkasGerakan(keluarga);
  const kMock = kelas2B({ keluarga, centang, tambahan: checklistTambahan });
  const w = gerakanApi.data?.walas;
  const k = dariServer
    ? {
        ortu: w.ortu,
        belum: w.belum || [],
        checklist: w.checklist || [],
        checklistPersen: w.checklist_persen || 0,
      }
    : kMock;
  const labelKelas = dariServer ? w.label_kelas || (w.kelas || []).join(", ") || "Kelas" : "2B";
  const namaWalas = !modeDemo && user?.name ? user.name : ORANG.walas.nama;
  const tanggalKepala = !modeDemo ? tanggalHariIni() : TANGGAL;

  if (!modeDemo && gerakanApi.loading) {
    return (
      <div className={`isi ${css.layar}`}>
        <MuatLayar judul={tr("Gerakan PROTEKSI")} lead={tr("Memuat ringkasan kelas...")} baris={4} />
      </div>
    ); } return (
    <div className={`isi ${css.layar}`}>
      <Judul
        eyebrow={`${tr("Wali kelas {kelas}", { kelas: labelKelas })} · ${tanggalKepala}`}
        judul={tr("Gerakan PROTEKSI kelas {kelas}", { kelas: labelKelas })}
        statusG={g}
        lead={tr("Orang tua kelas ikut lewat aplikasi. {n} dari {m} orang tua sudah menjalankan misi.", { n: k.ortu.n, m: k.ortu.dari })}
      />

      {k.belum.length > 0 && (
        <section className="card tcard" aria-labelledby="gk-belum">
          <div className="tophead">
            <KepalaKartu ikon="lonceng" nada="red" judul={tr("Belum mulai minggu ini")} />
            <TombolPesanGrup
              label={tr("Ingatkan lewat WhatsApp")}
              judul={tr("Pesan untuk grup orang tua {kelas}", { kelas: labelKelas })}
              grup={tr("grup orang tua kelas {kelas}", { kelas: labelKelas })}
              pesan={pesanGrupWalas(
                k,
                dariServer ? null : pantauMisiDunia(keluarga, "ortu", labelKelas),
                { labelKelas, namaWalas },
              )}
            />
          </div>
          <h3 className="sr" id="gk-belum">
            {tr("Orang tua kelas {kelas} yang belum menjalankan misi", { kelas: labelKelas })}
          </h3>
          <ul className="gkChip">
            {k.belum.slice(0, CHIP_MAKS).map((n) => (
              <li key={n}>{namaOrtu(n)}</li>
            ))}
            {k.belum.length > CHIP_MAKS && <li className="lagi">{tr("+{n} lainnya", { n: k.belum.length - CHIP_MAKS })}</li>}
          </ul>
        </section>
      )}

      {!dariServer && <PantauMisi kelas={labelKelas} />}

      <div className="gkPasang">
        <section className="card tcard" aria-labelledby="gk-checklist">
          <KepalaKartu ikon="ceklis" judul={tr("Checklist rumah minggu ini")} />
          <h3 className="sr" id="gk-checklist">
            {tr("Misi personal orang tua per anak yang punya tindak lanjut, paling rendah di atas")}
          </h3>
          {k.checklist.length === 0 ? (
            <p className="gkKet">{tr("Belum ada anak dengan tindak lanjut checklist rumah di kelas ini.")}</p>
          ) : (
            <ul className="gkDaftar">
              {k.checklist.map((c) => (
                <li key={c.nama}>
                  <span className="gkNama">
                    <b>{c.nama}</b>
                    <span className={`gkStatus ${PIL_STATUS[c.status]}`}>{tr(LABEL_STATUS[c.status])}</span>
                  </span>
                  <span className="gkMini" aria-hidden="true">
                    <span style={{ "--p": `${c.persen}%` }} />
                  </span>
                  <span className="gkAngka">{`${c.selesai}/${c.butir}`}</span>
                </li>
              ))}
            </ul>
          )}
          <button
            type="button"
            className="ghost sm gkKiri"
            onClick={() =>
              pindah("anak", {
                jenis: "gulir",
                id: "tindak",
                studentId: k.checklist[0]?.student_id || null,
                nama: k.checklist[0]?.nama || null,
              })
            }
          >
            {tr("Buka laporan anak")}
            <Ikon nama="kanan" size={16} />
          </button>
        </section>

        <section className="card tcard" aria-labelledby="gk-kelas">
          <KepalaKartu ikon="kelompok" judul={tr("Orang tua kelas {kelas}", { kelas: labelKelas })} />
          <h3 className="sr" id="gk-kelas">
            {tr("Orang tua kelas {kelas} yang menjalankan misi terhadap syarat 80%", { kelas: labelKelas })}
          </h3>
          <BarAmbang label={tr("Menjalankan misi")} k={k.ortu} satuan="orang tua" />
          <p className="gkKet">{tr("Checklist rumah kelas ini {p}% selesai. Isi misi dan jawaban orang tua tetap pribadi.", { p: k.checklistPersen })}</p>
        </section>
      </div>
    </div>
  );
}
