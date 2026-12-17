import { useEffect, useState } from "react";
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
  if (peran === "walas") return <GerakanWalas />;
  if (peran === "bk") return <GerakanBk />;
  return <GerakanKepsek />;
}

/** Bilah kemajuan dengan penanda ambang 80%. */
function BarAmbang({ label, k, satuan }) {
  return (
    <div className="gkBar">
      <div className="gkBarAtas">
        <span className="gkBarLabel">{label}</span>
        <span className="gkBarNilai">
          <b>{k.persen}%</b> {`${k.n} dari ${k.dari} ${satuan}`}
        </span>
      </div>
      <div
        className="gkJalur"
        role="img"
        aria-label={`${label}: ${k.persen}%, syarat 80%${k.cukup ? ", sudah tercapai" : `, kurang ${k.kurang} ${satuan}`}`}
      >
        <span className={`gkIsi${k.cukup ? " cukup" : ""}`} style={{ "--p": `${Math.min(100, k.persen)}%` }} />
        <span className="gkAmbang" aria-hidden="true" />
      </div>
      <p className="gkBarKet">{k.cukup ? "Syarat 80% tercapai" : `Kurang ${k.kurang} ${satuan} untuk 80%`}</p>
    </div>
  );
}

/** Delapan tempat rawan di peta gim: terang atau masih berkabut. */
function DaftarTempat({ g }) {
  return (
    <div className="gkTempatBlok">
      <p className="gkSub">
        <b>{`${g.terang} dari ${g.total}`}</b> tempat rawan sudah terang
      </p>
      <ul className="gkTempat">
        {g.tempat.map((t) => (
          <li key={t.id} className={t.terang ? "terang" : ""}>
            <span className="gkTitik" aria-hidden="true" />
            {t.nama}
            <span className="sr">{t.terang ? ", terang" : ", masih berkabut"}</span>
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
  const puncak = p.tren ? Math.max(...p.tren.map((t) => t.n)) : 1;
  const terendah = p.baris[0];
  const labelKelas = kelas || "";
  return (
    <section className="card tcard" aria-labelledby={`gk-pantau-${kelas || "sekolah"}`}>
      <div className="tophead">
        <KepalaKartu
          ikon="perisaiCentang"
          judul={kelas ? `Misi Sekolah PROTEKSI orang tua ${labelKelas}` : "Penyelesaian Misi Sekolah PROTEKSI"}
        />
        {!kelas && <Segmen label="Kelompok yang dipantau" pilihan={KELOMPOK_PANTAU} nilai={kelompok} onPilih={setKelompok} />}
      </div>
      <h3 className="sr" id={`gk-pantau-${kelas || "sekolah"}`}>
        {`Penyelesaian tiap Misi Sekolah PROTEKSI oleh ${satuan} minggu ini`}
      </h3>
      {p.tren && (
        <div className="gkTren">
          <p className="gkBesar">
            <b>{p.total.toLocaleString("id-ID")}</b> misi selesai minggu ini
            {naik != null && (
              <span className={`gkDelta${naik < 0 ? " turun" : ""}`}>{`${naik >= 0 ? "+" : ""}${naik} dari minggu lalu`}</span>
            )}
          </p>
          <ol className="gkKolom" aria-label={`Misi selesai per minggu: ${p.tren.map((t) => `${t.label} ${t.n}`).join(", ")}`}>
            {p.tren.map((t, i) => (
              <li key={t.label} className={i === p.tren.length - 1 ? "kini" : ""} aria-hidden="true">
                <span className="gkKolomAngka">{t.n}</span>
                <span className="gkKolomBatang" style={{ "--t": `${Math.round((t.n / puncak) * 100)}%`, "--i": i }} />
                <span className="gkKolomLabel">{t.label}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
      <ul className="gkDaftar">
        {p.baris.map((b) => (
          <li key={b.id}>
            <span className="gkNama">
              <b>{b.judul}</b>
              <span>{b.jenis}</span>
            </span>
            <span className="gkMini" aria-hidden="true">
              <span style={{ "--p": `${b.persen}%` }} />
            </span>
            <span className="gkAngka" aria-label={`${b.selesai} dari ${b.dari} ${satuan}, ${b.persen}%`}>
              {`${b.persen}%`}
              <small>{`${b.selesai}/${b.dari}`}</small>
            </span>
          </li>
        ))}
      </ul>
      <p className="gkKet">{`Paling jarang selesai: ${terendah.judul} (${terendah.jenis}). Persen dari seluruh ${satuan}${kelas ? ` kelas ${labelKelas}` : ""}.`}</p>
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
        <KepalaKartu ikon="perisaiCentang" judul="Penyelesaian Misi Sekolah PROTEKSI" />
      </div>
      <h3 className="sr" id="gk-pantau-misi">
        Penyelesaian tiap misi gim oleh keluarga, paling jarang di atas
      </h3>
      {baris.length === 0 ? (
        <p className="gkKet">Belum ada data penyelesaian misi dari gim keluarga.</p>
      ) : (
        <ul className="gkDaftar">
          {baris.map((b) => (
            <li key={b.id}>
              <span className="gkNama">
                <b>{b.judul}</b>
                <span>{b.jenis}</span>
              </span>
              <span className="gkMini" aria-hidden="true">
                <span style={{ "--p": `${b.persen}%` }} />
              </span>
              <span className="gkAngka" aria-label={`${b.selesai} dari ${b.dari}, ${b.persen}%`}>
                {`${b.persen}%`}
                <small>{`${b.selesai}/${b.dari}`}</small>
              </span>
            </li>
          ))}
        </ul>
      )}
      {terendah ? (
        <p className="gkKet">{`Paling jarang selesai: ${terendah.judul}. Persen dari keluarga yang punya keadaan gim.`}</p>
      ) : null}
    </section>
  );
}

/** Hasil misi refleksi gim (renungkan) untuk Kepala Sekolah dan Guru BK. */
function RefleksiServer({ baris = [] }) {
  return (
    <section className="card tcard" aria-labelledby="gk-refleksi">
      <KepalaKartu ikon="buku" judul="Refleksi Sekolah PROTEKSI" />
      <h3 className="sr" id="gk-refleksi">
        Penyelesaian misi refleksi di gim keluarga
      </h3>
      {baris.length === 0 ? (
        <p className="gkKet">Belum ada keluarga yang menyelesaikan misi refleksi minggu ini.</p>
      ) : (
        <ul className="gkDaftar">
          {baris.map((b) => (
            <li key={b.id}>
              <span className="gkNama">
                <b>{b.judul}</b>
                <span>Refleksi</span>
              </span>
              <span className="gkMini" aria-hidden="true">
                <span style={{ "--p": `${b.persen}%` }} />
              </span>
              <span className="gkAngka" aria-label={`${b.selesai} dari ${b.dari}, ${b.persen}%`}>
                {`${b.persen}%`}
                <small>{`${b.selesai}/${b.dari}`}</small>
              </span>
            </li>
          ))}
        </ul>
      )}
      <p className="gkKet">Isi jawaban refleksi tetap pribadi. Sekolah hanya melihat berapa keluarga yang sudah mengisi.</p>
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
        <PerisaiSekolah skin={skin} ukuran={64} label={`Lencana Sekolah PROTEKSI: ${label}`} />
        <span className="gkLencanaTeks">
          <span>Sekolah PROTEKSI</span>
          <b>{label}</b>
        </span>
      </div>
    </section>
  );
}

/** Jalur tiga tingkat lencana: yang sudah dicapai menyala, berikutnya tampil redup sebagai tujuan. */
function LencanaJalur({ skin }) {
  const kini = JALUR_LENCANA.findIndex((j) => j.skin === skin);
  return (
    <ol className="gkJalurLencana" aria-label="Tingkat lencana Sekolah PROTEKSI">
      {JALUR_LENCANA.map((j, i) => {
        const keadaan = i < kini ? "lewat" : i === kini ? "kini" : "nanti";
        return (
          <li key={j.skin} className={keadaan} aria-current={keadaan === "kini" ? "step" : undefined}>
            <PerisaiSekolah skin={j.skin} ukuran={52} />
            <span className="gkNama">
              <b>{j.label}</b>
              <span>{keadaan === "kini" ? "Sekarang" : j.syarat}</span>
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
      toast("Pesan disalin. Tempel di grup WhatsApp.");
    } catch {
      toast("Salin tidak tersedia di peramban ini. Pakai tombol Buka WhatsApp.");
    }
  }
  return (
    <>
      <button type="button" className="ghost sm" onClick={() => setBuka(true)} aria-haspopup="dialog">
        <Ikon nama="kirim" size={16} />
        {label}
      </button>
      {buka && (
        <Laci label={judul} labelTutup="Tutup pesan" onTutup={() => setBuka(false)} lebar={440}>
          <KepalaLaci
            awal={
              <span className="tile ok hdr" aria-hidden="true">
                <Ikon nama="obrolan" size={16} />
              </span>
            }
            judul={judul}
            sub={`Pesan untuk ${grup}. Pilih grupnya di WhatsApp, lalu kirim.`}
            onTutup={() => setBuka(false)}
          />
          <div className="gkWa">
            <div className="gkWaGelembung">
              <PesanWa teks={pesan} />
            </div>
            <p className="gkKet">Pesan ini tidak menyebut nama orang tua atau anak, karena dibaca seluruh grup.</p>
            <div className="gkWaTombol">
              <button type="button" className="ghost" onClick={salin}>
                <Ikon nama="tugas" size={16} />
                Salin pesan
              </button>
              <a className="btnp" href={tautanWa(pesan)} target="_blank" rel="noreferrer">
                <Ikon nama="kirim" size={16} />
                Buka WhatsApp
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
          eyebrow="Gerakan Sekolah PROTEKSI"
          judul="Sekolah PROTEKSI"
          lead={gerakanApi.error || "Memuat data gerakan..."}
          baris={4}
        />
      </div>
    );
  }

  return (
    <div className={`isi ${css.layar}`}>
      <Judul
        eyebrow={`Gerakan Sekolah PROTEKSI · ${!modeDemo ? tanggalHariIni() : TANGGAL}`}
        judul="Sekolah PROTEKSI"
        statusG={g}
        lead={
          dariServer
            ? `${kalimatGerakan(g)} Angka dari checklist, screening, dan hasil HEART.`
            : kalimatGerakan(g)
        }
      />

      {!g.ortu.cukup && kelasRendah.length > 0 && (
        <section className="card tcard" aria-labelledby="gk-dorong">
          <div className="tophead">
            <KepalaKartu ikon="bendera" nada="red" judul="Perlu didorong" />
            <TombolPesanGrup
              label="Minta wali kelas mengajak"
              judul="Pesan untuk grup wali kelas"
              grup="grup wali kelas"
              pesan={pesanGrupKepsek(g, kelasRendah, namaKepsek)}
            />
          </div>
          <h3 className="sr" id="gk-dorong">
            Kelas dengan orang tua paling sedikit ikut
          </h3>
          <p className="gkKet">
            {dariServer
              ? "Kelas dengan orang tua paling sedikit yang sudah ikut (checklist atau screening)."
              : "Kelas dengan orang tua paling sedikit menjalankan misi minggu ini."}
          </p>
          <ul className="gkDaftar">
            {kelasRendah.map((k) => (
              <li key={k.kelas}>
                <span className="gkNama">
                  <b>{`Kelas ${k.kelas}`}</b>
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
          <KepalaKartu ikon="perisai" judul="Syarat Sekolah PROTEKSI menyala" />
          <span className={`pill sm ${g.status.nada === "ok" ? "ok" : "warn"}`}>{g.status.label}</span>
        </div>
        <h3 className="sr" id="gk-syarat">
          Syarat menyala: 80% siswa ikut, ditambah 80% orang tua untuk skin keluarga
        </h3>
        <LencanaJalur skin={g.skin} />
        <div className="gkDua">
          <BarAmbang label="Siswa ikut gerakan" k={g.siswa} satuan="siswa" />
          <BarAmbang label="Orang tua ikut gerakan" k={g.ortu} satuan="orang tua" />
        </div>
        {dariServer ? (
          <p className="gkKet">Status dihitung dari partisipasi warga; peta tempat rawan di gim belum ikut dihitung.</p>
        ) : (
          <DaftarTempat g={g} />
        )}
      </section>

      {dariServer ? <PantauMisiServer baris={gerakanApi.data?.pantau_misi || []} /> : <PantauMisi />}
      {dariServer ? <RefleksiServer baris={gerakanApi.data?.refleksi || []} /> : null}

      <div className="gkPasang">
        <section className="card tcard" aria-labelledby="gk-misi">
          <KepalaKartu ikon="ceklis" judul="Misi minggu ini" />
          <h3 className="sr" id="gk-misi">
            {dariServer ? "Checklist personal siswa dan orang tua" : "Misi personal dan Misi Sekolah PROTEKSI minggu ini"}
          </h3>
          <dl className="gkAngkaDaftar">
            <div>
              <dt>{dariServer ? "Checklist siswa" : "Misi personal siswa"}</dt>
              <dd>
                <b>{misi.siswa.persen}%</b> butir selesai
              </dd>
            </div>
            <div>
              <dt>{dariServer ? "Checklist orang tua" : "Misi personal orang tua"}</dt>
              <dd>
                <b>{misi.ortu.persen}%</b> butir selesai
              </dd>
            </div>
            {!dariServer && (
              <div>
                <dt>Misi Sekolah PROTEKSI</dt>
                <dd>
                  <b>{(misi.siswa.dunia + misi.ortu.dunia).toLocaleString("id-ID")}</b> misi selesai
                </dd>
              </div>
            )}
          </dl>
          <p className="gkKet">
            {dariServer
              ? "Dihitung dari checklist yang sudah selesai di aplikasi."
              : "Misi personal adalah tindak lanjut hasil Screening HEART tiap anak."}
          </p>
        </section>

        <section className="card tcard" aria-labelledby="gk-lapor">
          <div className="tophead">
            <KepalaKartu ikon="lapor" nada="red" judul="Laporan dari aplikasi" />
            <button type="button" className="ghost sm" onClick={() => pindah("kasus")}>
              Buka kasus
              <Ikon nama="kanan" size={16} />
            </button>
          </div>
          <h3 className="sr" id="gk-lapor">
            Lapor Aman dari aplikasi orang tua dan remaja
          </h3>
          <p className="gkBesar">
            <b>{laporan.aktif.length}</b> laporan berjalan
          </p>
          <p className="gkKet">{`${laporan.menunggu} menunggu dicek Guru BK. Lapor Aman orang tua dan remaja masuk ke antrean yang sama.`}</p>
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
          eyebrow={`${ORANG.bk.peran} · ${!modeDemo ? tanggalHariIni() : TANGGAL}`}
          judul="Gerakan PROTEKSI"
          lead={gerakanApi.error || "Memuat data gerakan..."}
          baris={4}
        />
      </div>
    );
  }

  return (
    <div className={`isi ${css.layar}`}>
      <Judul
        eyebrow={`${ORANG.bk.peran} · ${namaBk} · ${!modeDemo ? tanggalHariIni() : TANGGAL}`}
        judul="Gerakan PROTEKSI"
        statusG={g}
        lead={
          dariServer
            ? "Laporan dari aplikasi keluarga dulu, lalu misi personal dari checklist."
            : "Laporan dari aplikasi keluarga dulu, lalu misi personal dan misi pengasuhan minggu ini."
        }
      />

      <section className="card tcard" aria-labelledby="gk-bk-lapor">
        <div className="tophead">
          <KepalaKartu ikon="lapor" nada="red" judul="Laporan dari aplikasi keluarga" />
          <button type="button" className="ghost sm" onClick={() => pindah("kasus", { jenis: "tahap", id: "triage" })}>
            Buka antrean
            <Ikon nama="kanan" size={16} />
          </button>
        </div>
        <h3 className="sr" id="gk-bk-lapor">
          Lapor Aman orang tua dan remaja yang belum selesai
        </h3>
        {laporan.aktif.length === 0 ? (
          <p className="gkKet">Belum ada laporan dari aplikasi yang berjalan.</p>
        ) : (
          <ul className="gkDaftar">
            {laporan.aktif.slice(0, 4).map((c) => (
              <li key={c.id}>
                <span className={`pill sm ${NADA_TINGKAT[c.tingkat] || NADA_TINGKAT[c.tingkatUsulan] || "gray"}`}>
                  {c.tingkat || c.tingkatUsulan || "—"}
                </span>
                <span className="gkNama">
                  <b>{c.judul}</b>
                  <span>{`${c.id} · ${c.sumber}`}</span>
                </span>
                <span className="gkAngka">{TAHAP[c.tahap]?.label}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {dariServer ? <PantauMisiServer baris={gerakanApi.data?.pantau_misi || []} /> : <PantauMisi />}
      {dariServer ? <RefleksiServer baris={gerakanApi.data?.refleksi || []} /> : null}

      <div className="gkPasang">
        <section className="card tcard" aria-labelledby="gk-aspek">
          <KepalaKartu ikon="hati" judul="Misi personal per aspek HEART" />
          <h3 className="sr" id="gk-aspek">
            Butir misi personal yang selesai minggu ini per aspek, paling rendah di atas
          </h3>
          <ul className="gkDaftar">
            {aspek.map((a) => (
              <li key={a.id}>
                <span className="gkNama">
                  <b>{a.nama}</b>
                  <span>{`${a.keluarga} keluarga`}</span>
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
              ? "Dari checklist rumah dan misi remaja. Isi misi tetap pribadi."
              : "Paling jarang diselesaikan di atas. Angka keluarga hanya ringkasan, isi misi tetap pribadi."}
          </p>
        </section>

        {dariServer ? (
          <section className="card tcard" aria-labelledby="gk-studi">
            <KepalaKartu ikon="rumah" judul="Studi kasus pengasuhan" />
            <h3 className="sr" id="gk-studi">
              Penyelesaian studi kasus pengasuhan di gim
            </h3>
            {(gerakanApi.data?.studi_kasus || []).length === 0 ? (
              <p className="gkKet">Belum ada keluarga yang menyelesaikan studi kasus minggu ini.</p>
            ) : (
              <ul className="gkStudi">
                {(gerakanApi.data.studi_kasus || []).map((s) => (
                  <li key={s.id}>
                    <b>{s.judul}</b>
                    <span className="gkMini lebar" aria-hidden="true">
                      <span style={{ "--p": `${s.persen}%` }} />
                    </span>
                    <span className="gkBarKet">{`${s.selesai} dari ${s.dari} keluarga selesai (${s.persen}%)`}</span>
                  </li>
                ))}
              </ul>
            )}
            <p className="gkKet">Hitungan dari gim keluarga. Pilihan jawaban tetap pribadi.</p>
          </section>
        ) : (
          <section className="card tcard" aria-labelledby="gk-studi">
            <KepalaKartu ikon="rumah" judul="Studi kasus pengasuhan" />
            <h3 className="sr" id="gk-studi">
              Sebaran jawaban orang tua di studi kasus Misi Sekolah PROTEKSI
            </h3>
            <ul className="gkStudi">
              {STUDI_KASUS.map((s) => {
                const m = MISI_GIM.find((x) => x.id === s.id);
                const total = Object.values(s.pilihan).reduce((n, x) => n + x, 0);
                const tepat = m.pilihan.find((p) => p.tepat);
                const keliru = m.pilihan.filter((p) => !p.tepat).sort((p, q) => s.pilihan[q.id] - s.pilihan[p.id])[0];
                const persenTepat = Math.round((s.pilihan[tepat.id] / total) * 100);
                return (
                  <li key={s.id}>
                    <b>{s.judul}</b>
                    <span className="gkMini lebar" aria-hidden="true">
                      <span style={{ "--p": `${persenTepat}%` }} />
                    </span>
                    <span className="gkBarKet">{`${persenTepat}% dari ${total} orang tua memilih respons yang tepat`}</span>
                    <span className="gkKutip">
                      {`Keliru terbanyak (${Math.round((s.pilihan[keliru.id] / total) * 100)}%): `}
                      <i>{keliru.teks}</i>
                    </span>
                  </li>
                );
              })}
            </ul>
            <p className="gkKet">Bahan untuk pertemuan orang tua berikutnya.</p>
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
        <MuatLayar judul="Gerakan PROTEKSI" lead="Memuat ringkasan kelas..." baris={4} />
      </div>
    );
  }

  return (
    <div className={`isi ${css.layar}`}>
      <Judul
        eyebrow={`${ORANG.walas.peran} · ${tanggalKepala}`}
        judul={`Gerakan PROTEKSI kelas ${labelKelas}`}
        statusG={g}
        lead={`Orang tua kelas ikut lewat aplikasi. ${k.ortu.n} dari ${k.ortu.dari} orang tua sudah menjalankan misi.`}
      />

      {k.belum.length > 0 && (
        <section className="card tcard" aria-labelledby="gk-belum">
          <div className="tophead">
            <KepalaKartu ikon="lonceng" nada="red" judul="Belum mulai minggu ini" />
            <TombolPesanGrup
              label="Ingatkan lewat WhatsApp"
              judul={`Pesan untuk grup orang tua ${labelKelas}`}
              grup={`grup orang tua kelas ${labelKelas}`}
              pesan={pesanGrupWalas(
                k,
                dariServer ? null : pantauMisiDunia(keluarga, "ortu", labelKelas),
                { labelKelas, namaWalas },
              )}
            />
          </div>
          <h3 className="sr" id="gk-belum">
            {`Orang tua kelas ${labelKelas} yang belum menjalankan misi`}
          </h3>
          <ul className="gkChip">
            {k.belum.slice(0, CHIP_MAKS).map((n) => (
              <li key={n}>{namaOrtu(n)}</li>
            ))}
            {k.belum.length > CHIP_MAKS && <li className="lagi">{`+${k.belum.length - CHIP_MAKS} lainnya`}</li>}
          </ul>
        </section>
      )}

      {!dariServer && <PantauMisi kelas={labelKelas} />}

      <div className="gkPasang">
        <section className="card tcard" aria-labelledby="gk-checklist">
          <KepalaKartu ikon="ceklis" judul="Checklist rumah minggu ini" />
          <h3 className="sr" id="gk-checklist">
            Misi personal orang tua per anak yang punya tindak lanjut, paling rendah di atas
          </h3>
          {k.checklist.length === 0 ? (
            <p className="gkKet">Belum ada anak dengan tindak lanjut checklist rumah di kelas ini.</p>
          ) : (
            <ul className="gkDaftar">
              {k.checklist.map((c) => (
                <li key={c.nama}>
                  <span className="gkNama">
                    <b>{c.nama}</b>
                    <span className={`gkStatus ${PIL_STATUS[c.status]}`}>{LABEL_STATUS[c.status]}</span>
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
            Buka laporan anak
            <Ikon nama="kanan" size={16} />
          </button>
        </section>

        <section className="card tcard" aria-labelledby="gk-kelas">
          <KepalaKartu ikon="kelompok" judul={`Orang tua kelas ${labelKelas}`} />
          <h3 className="sr" id="gk-kelas">
            {`Orang tua kelas ${labelKelas} yang menjalankan misi terhadap syarat 80%`}
          </h3>
          <BarAmbang label="Menjalankan misi" k={k.ortu} satuan="orang tua" />
          <p className="gkKet">{`Checklist rumah kelas ini ${k.checklistPersen}% selesai. Isi misi dan jawaban orang tua tetap pribadi.`}</p>
        </section>
      </div>
    </div>
  );
}
