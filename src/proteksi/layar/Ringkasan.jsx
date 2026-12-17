import { useId, useMemo, useState } from "react";
import { useProteksi } from "../konteks";
import { Ikon, KepalaKartu, KepalaLaci, Laci, MuatLayar } from "../komponen";
import { cariLayar } from "../layarProteksi";
import { ALUR, langkahUntuk } from "../bersama/alur";
import { HEART, RINGKAS_SEKOLAH } from "../bersama/heart";
import {
  KINERJA_KASUS,
  LANGKAH_KUNCI,
  PESAN_UNDUH,
  TANGGAL,
  daftarKeputusan,
  hitungChecklist,
  hitungTindakLanjut,
  isiCegah,
  isiKejadian,
  JUMLAH_BELUM,
  kalimatPembuka,
  pengingat,
} from "./ringkasanData";
import { BatangTumpuk, Donat, Legenda } from "../bersama/Grafik";
import { WARNA_STATUS } from "../bersama/grafikAlat";
import GrafikKasus from "./GrafikKasus";
import { kalimatGerakan, ringkasGerakan } from "./gerakanData";
import { PerisaiSekolah } from "../gim/GambarGim";
import { KASUS_AWAL } from "./kasusData";
import { useDashboardApi } from "../api/useDashboardApi";
import { ringkasDariGerakanApi, useGerakanApi } from "../api/useGerakanApi";
import { useHeartSchoolApi } from "../api/useHeartSchoolApi";
import { useKasusListApi } from "../api/useKasusListApi";
import { salamHariIni, tanggalPanjang } from "../bersama/tanggal";
import css from "./Ringkasan.module.css";

const HEART_KOSONG = {
  total: 0,
  terpetakan: 0,
  baik: 0,
  perhatian: 0,
  waspada: 0,
  tandaBahaya: 0,
  perAspek: Object.fromEntries(
    ["hiperaktivitas", "emosional", "agresi", "relasi", "tolong"].map((id) => [
      id,
      { baik: 0, perhatian: 0, waspada: 0 },
    ]),
  ),
};

const NADA_NILAI = { r: "nilaiMerah", o: "nilaiJingga" };
const NADA_STATUS = { r: "statusMerah", o: "statusJingga" };

/** Keterangan kecil di bawah judul tiap alur. */
function ketAlur(aktifKasus) {
  return { cegah: "Batas screening Jumat, 13 Nov", kejadian: `${aktifKasus} kasus aktif` };
}

/** Ke mana sebuah langkah membawa, untuk tooltip dan pembaca layar. */
function tujuanLangkah(l) {
  if (l.aksi?.jenis === "lapor") return "Buka formulir lapor kejadian";
  if (l.aksi?.jenis === "tahap") return `Buka daftar ${l.label.toLowerCase()}`;
  return `Buka ${cariLayar(l.layar)?.label ?? "layar"}`;
}

/**
 * Satu langkah alur sebagai baris yang bisa diklik: label dan keterangan di kiri, angka di kanan.
 * Definisi langkah (label, layar, aksi) dari bersama/alur.js, jadi klik di sini sama dengan klik di
 * bilah alur layar lain. `no` = nomor langkah, hanya di laci rincian.
 */
function BarisLangkah({ l, x, no }) {
  const { pindah } = useProteksi();
  const tujuan = tujuanLangkah(l);
  return (
    <li className="lgButir">
      <button type="button" className="lgTombol" title={tujuan} onClick={() => pindah(l.layar, l.aksi)}>
        {no != null && (
          <span className="lgNo" aria-hidden="true">
            {no}
          </span>
        )}
        <span className="lgTeks">
          <span className="lgLabel">
            {l.label}
            <span className="sr">{`: ${x.bacaan}. ${tujuan}.`}</span>
          </span>
          <span className="lgKet" aria-hidden="true">
            {x.ket}
            {/* Spasi di luar <b> supaya tetap jadi tempat pemenggalan baris. */}
            {x.tanda && (
              <>
                {" "}
                <b>{x.tanda}</b>
              </>
            )}
          </span>
        </span>
        <span className={`lgNilai${x.nada ? ` ${NADA_NILAI[x.nada]}` : ""}`} aria-hidden="true">
          {x.nilai}
          {x.satuan && <small>{x.satuan}</small>}
        </span>
        <Ikon nama="kanan" size={16} className="lgPanah" />
      </button>
    </li>
  );
}

/** Kepala panel dan laci alur: ubin ikon berwarna alur. */
function UbinAlur({ alur }) {
  const kejadian = alur === "kejadian";
  return (
    <span className={`tile hdr ${kejadian ? "red" : "p"}`} aria-hidden="true">
      <Ikon nama={kejadian ? "lapor" : "perisaiCentang"} size={16} />
    </span>
  );
}

/** Satu alur di halaman: beberapa angka kunci (LANGKAH_KUNCI), satu baris kaki, dan tombol rincian. */
function PanelAlur({ alur, isi, kaki, onRinci, ket }) {
  const def = ALUR[alur];
  const idJudul = useId();
  const { peran } = useProteksi();
  const kunci = langkahUntuk(alur, peran).filter((l) => LANGKAH_KUNCI[alur].includes(l.id));

  return (
    <section className={`card alurPanel ${alur === "kejadian" ? "nadaKejadian" : "nadaCegah"}`} aria-labelledby={idJudul}>
      <div className="alurKepala">
        <UbinAlur alur={alur} />
        <div className="alurJudulBlok">
          <h2 className="alurJudul" id={idJudul}>
            {def.nama}
          </h2>
          <p className="alurKet">{ket}</p>
        </div>
        <button type="button" className="ghost sm" onClick={onRinci} aria-haspopup="dialog">
          Lihat semua langkah
        </button>
      </div>
      <ul className="lgDaftar">
        {kunci.map((l) => (
          <BarisLangkah key={l.id} l={l} x={isi[l.id]} />
        ))}
      </ul>
      <div className="alurKaki">{kaki}</div>
    </section>
  );
}

/** Laci rincian satu alur: semua langkah bernomor, masing-masing bisa diklik ke layar tujuannya. */
function LaciAlur({ alur, isi, kaki, onTutup }) {
  const def = ALUR[alur];
  const { peran } = useProteksi();
  return (
    <Laci label={`Semua langkah ${def.nama.toLowerCase()}`} labelTutup="Tutup rincian alur" onTutup={onTutup} lebar={460}>
      <KepalaLaci awal={<UbinAlur alur={alur} />} judul={def.nama} sub={def.ringkas} onTutup={onTutup} />
      <ol className={`lgDaftar lgBernomor ${alur === "kejadian" ? "nadaKejadian" : "nadaCegah"}`}>
        {langkahUntuk(alur, peran).map((l, i) => (
          <BarisLangkah key={l.id} l={l} x={isi[l.id]} no={i + 1} />
        ))}
      </ol>
      <div className="alurKaki">{kaki}</div>
    </Laci>
  );
}

/**
 * Layar Ringkasan, sudut pandang Kepala Sekolah. Urutan dari pemilik produk (2026-11-25): Perlu
 * keputusan Anda (Darurat paling atas), Alur kejadian, Kasus aktif, Alur pencegahan, lalu Hasil
 * HEART sekolah. Tiap alur dipasangkan dengan grafiknya di satu baris (kejadian dengan kasus aktif,
 * pencegahan dengan hasil HEART); di layar sempit urutannya tetap sama. Rincian semua langkah alur
 * ada di laci. Tanpa bilah alur karena kedua alur sudah tampil di sini.
 */
export default function Ringkasan() {
  const { pindah, toast, beriTahu, centang, rencanaBaru, checklistTambahan, keluarga, user, modeDemo } = useProteksi();
  const namaTampil = !modeDemo && user?.name ? user.name : "Bu Hartini";
  const salam = salamHariIni();
  const [pengingatTerkirim, setPengingatTerkirim] = useState(false);
  const [laci, setLaci] = useState(null);
  const live = !modeDemo;
  const dasbor = useDashboardApi({ enabled: live });
  const gerakanApi = useGerakanApi({ enabled: live });
  const heartApi = useHeartSchoolApi({ enabled: live });
  const kasusApi = useKasusListApi({ enabled: live });

  const sedangMuat = live && (dasbor.loading || kasusApi.loading || heartApi.loading);

  // Angka hidup dari konteks: rencana yang disusun Guru BK di layar Skrining dan centang checklist.
  const tindakApi = dasbor.tindak_lanjut;
  const tindak = tindakApi
    ? {
        total: tindakApi.total,
        punya: Math.max(tindakApi.punya, Object.keys(rencanaBaru || {}).length),
        menunggu: Math.max(
          0,
          tindakApi.total - Math.max(tindakApi.punya, Object.keys(rencanaBaru || {}).length),
        ),
      }
    : live
      ? { total: 0, punya: 0, menunggu: 0 }
      : hitungTindakLanjut(rencanaBaru);
  const checklistLokal = hitungChecklist(centang, checklistTambahan);
  const checklistFinal = live
    ? dasbor.checklist
      ? {
          butir: dasbor.checklist.butir,
          selesai: dasbor.checklist.selesai,
        }
      : { butir: 0, selesai: 0 }
    : checklistLokal;
  const r = live ? dasbor.heart || HEART_KOSONG : dasbor.heart || RINGKAS_SEKOLAH;
  const cegah = isiCegah(tindak, checklistFinal, r);
  const kejadian = isiKejadian(centang, live ? dasbor.kasus : null);
  const kasusMendesak = live
    ? kasusApi.daftar
        .filter((c) => c.tahap !== "selesai" && (c.tingkat === "Darurat" || c.tingkat === "Tinggi" || c.tahap === "triage"))
        .sort((a, b) => {
          const urut = { Darurat: 0, Tinggi: 1, Sedang: 2, Rendah: 3 };
          return (urut[a.tingkat] ?? 9) - (urut[b.tingkat] ?? 9);
        })
    : null;
  const kelasBelum = (heartApi.perKelas || []).filter((k) => (k.belum || 0) > 0).sort((a, b) => b.belum - a.belum);
  const belumScreening = live ? Math.max(0, (r.total || 0) - (r.terpetakan || 0)) : JUMLAH_BELUM;
  const keputusan = daftarKeputusan(tindak, live ? { kasusMendesak: kasusMendesak || [], belumScreening, kelasBelum } : undefined);
  const pembuka = kalimatPembuka({
    kasus: live ? kasusMendesak.length : keputusan.filter((k) => k.id !== "skrining").length,
    menunggu: tindak.menunggu,
    belumScreening,
  });
  const isiPengingat = pengingat(tindak);
  const kinerjaAktif = live ? (dasbor.kasus?.aktif ?? 0) : (dasbor.kasus?.aktif ?? KINERJA_KASUS.aktif);
  const ket = ketAlur(kinerjaAktif);
  const gerakan = live
    ? ringkasDariGerakanApi(gerakanApi.data)
    : ringkasGerakan(keluarga);
  const daftarGrafikKasus = live ? kasusApi.daftar : KASUS_AWAL;

  // Dua aspek dengan anak Waspada terbanyak, untuk kalimat di bawah grafik.
  const teratas = useMemo(
    () => [...HEART].sort((a, b) => (r.perAspek?.[b.id]?.waspada || 0) - (r.perAspek?.[a.id]?.waspada || 0)).slice(0, 2),
    [r],
  );

  const kakiCegah = (
    <p className="jembatanKecil">
      <Ikon nama="peringatan" size={15} />
      <span>
        <b>{r.tandaBahaya || 0} tanda bahaya</b> dari screening langsung masuk alur kejadian
      </span>
    </p>
  );
  const kakiKejadian = live ? (
    <p className="kinerja">
      <span>
        <b className="nilaiHijau">{kinerjaAktif}</b> kasus aktif
      </span>
      <span className="pisahTitik" aria-hidden="true" />
      <span>angka hari ini</span>
    </p>
  ) : (
    <p className="kinerja">
      <span>
        <b className="nilaiHijau">{KINERJA_KASUS.ketepatanSla}</b> tepat waktu
      </span>
      <span className="pisahTitik" aria-hidden="true" />
      <span>
        tanggapan pertama rata-rata <b>{KINERJA_KASUS.responRata}</b>
      </span>
    </p>
  );
  const ALUR_LAYAR = {
    cegah: { isi: cegah, kaki: kakiCegah },
    kejadian: { isi: kejadian, kaki: kakiKejadian },
  };

  function ingatkan() {
    if (pengingatTerkirim) {
      toast("Pengingat sudah terkirim hari ini");
      return;
    }
    isiPengingat.notifikasi.forEach((n) => beriTahu(n));
    setPengingatTerkirim(true);
    toast(isiPengingat.pesan);
  }

  // Grafik HEART sekolah: donat status anak dan batang bertumpuk per aspek.
  const dataHeart = [
    { id: "baik", label: "Aman", nilai: r.baik || 0, warna: WARNA_STATUS.baik },
    { id: "perhatian", label: "Perlu Diperhatikan", nilai: r.perhatian || 0, warna: WARNA_STATUS.perhatian },
    { id: "waspada", label: "Perlu Perhatian Lebih", nilai: r.waspada || 0, warna: WARNA_STATUS.waspada },
    {
      id: "belum",
      label: "Belum ikut screening",
      nilai: Math.max(0, (r.total || 0) - (r.terpetakan || 0)),
      warna: WARNA_STATUS.belum,
    },
  ];
  const barisAspek = HEART.map((a) => {
    const x = r.perAspek?.[a.id] || { baik: 0, perhatian: 0, waspada: 0 };
    return {
      id: a.id,
      label: a.nama,
      kanan: `${(x.perhatian || 0) + (x.waspada || 0)} anak`,
      bagian: [
        { id: "baik", label: "Aman", nilai: x.baik || 0, warna: WARNA_STATUS.baik },
        { id: "perhatian", label: "Perlu Diperhatikan", nilai: x.perhatian || 0, warna: WARNA_STATUS.perhatian },
        { id: "waspada", label: "Perlu Perhatian Lebih", nilai: x.waspada || 0, warna: WARNA_STATUS.waspada },
      ],
    };
  });

  if (sedangMuat) {
    return (
      <div className={`isi ${css.layar}`}>
        <MuatLayar
          eyebrow="Ringkasan sekolah"
          judul={`${salam}, ${namaTampil}`}
          lead="Memuat angka sekolah..."
          baris={5}
        />
      </div>
    );
  }

  if (live && dasbor.error && !dasbor.heart) {
    return (
      <div className={`isi ${css.layar}`}>
        <MuatLayar
          eyebrow="Ringkasan sekolah"
          judul={`${salam}, ${namaTampil}`}
          lead={dasbor.error || "Gagal memuat data sekolah."}
          baris={2}
        />
      </div>
    );
  }

  return (
    <div className={`isi ${css.layar}`}>
      <section className="titlerow">
        <div>
          <p className="eyebrow">Ringkasan sekolah · {live ? tanggalPanjang() : TANGGAL}</p>
          <h1 className="h1">{salam}, {namaTampil}</h1>
          <p className="lead">{pembuka}</p>
        </div>
        {!live && (
          <div className="tbtns">
            <button type="button" className="ghost sm" onClick={() => toast(PESAN_UNDUH)}>
              <Ikon nama="unduh" size={16} />
              Unduh laporan pimpinan
            </button>
          </div>
        )}
      </section>

      <section className="card tcard keputusan">
        <div className="tophead">
          <KepalaKartu ikon="bendera" nada="red" judul="Perlu keputusan Anda" />
          <span className="mut kecil">{keputusan.length} butir</span>
        </div>
        <ul className="kepDaftar">
          {keputusan.map((k) => (
            <li key={k.id} className="kepButir">
              <span className={`pill sm ${k.pil} kepPenanda`}>{k.penanda}</span>
              <div className="kepIsi">
                <p className="kepJudul">
                  <b>{k.judul}</b> <span className={NADA_STATUS[k.warna] || undefined}>{k.status}</span>
                </p>
                <p className="kepMeta">{k.meta}</p>
              </div>
              <div className="kepAksi">
                {k.ingatkan && !live && (
                  <button
                    type="button"
                    className={`ghost sm${pengingatTerkirim ? " terkirim" : ""}`}
                    aria-disabled={pengingatTerkirim || undefined}
                    aria-label={pengingatTerkirim ? "Pengingat sudah terkirim" : isiPengingat.label}
                    onClick={ingatkan}
                  >
                    <Ikon nama={pengingatTerkirim ? "centang" : "kirim"} size={15} />
                    {pengingatTerkirim ? "Terkirim" : "Ingatkan"}
                  </button>
                )}
                <button
                  type="button"
                  className="ghost sm"
                  aria-label={k.labelBuka}
                  onClick={() => pindah(k.tujuan.layar, k.tujuan.aksi)}
                >
                  Buka
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Urutan pemilik produk 2026-11-25: keputusan, alur kejadian, kasus aktif, alur pencegahan,
          lalu hasil HEART. Tiap alur dipasangkan dengan grafiknya. */}
      <div className="pasangan">
        <PanelAlur alur="kejadian" isi={kejadian} kaki={kakiKejadian} ket={ket.kejadian} onRinci={() => setLaci("kejadian")} />
        <section className="card tcard" aria-labelledby="rk-kasus">
          <div className="tophead">
            <KepalaKartu ikon="tiket" nada="red" judul="Kasus aktif" />
            <button type="button" className="ghost sm" onClick={() => pindah("kasus")}>
              Buka kasus
              <Ikon nama="kanan" size={16} />
            </button>
          </div>
          <h3 className="sr" id="rk-kasus">
            Kasus aktif per tingkat dan langkah
          </h3>
          <GrafikKasus daftar={daftarGrafikKasus} onTahap={(id) => pindah("kasus", { jenis: "tahap", id })} />
        </section>
      </div>

      <div className="pasangan pasanganHeart">
        <PanelAlur alur="cegah" isi={cegah} kaki={kakiCegah} ket={ket.cegah} onRinci={() => setLaci("cegah")} />
        <section className="card tcard heartSekolah" aria-labelledby="rk-heart">
          <div className="tophead">
            <KepalaKartu ikon="hati" judul="Hasil HEART sekolah" />
            <button type="button" className="ghost sm" onClick={() => pindah("pemetaan")}>
              Lihat hasil lengkap
              <Ikon nama="kanan" size={16} />
            </button>
          </div>
          <h3 className="sr" id="rk-heart">
            Hasil HEART sekolah
          </h3>
          <div className="heartGrafik">
            <div className="heartDonat">
              <Donat data={dataHeart} tengah={r.terpetakan} sub="anak ikut screening" ukuran={132} tebal={16} />
              <Legenda data={dataHeart} kolom />
            </div>
            <BatangTumpuk baris={barisAspek} ringkas />
          </div>
          <p className="heartKaki">
            Paling banyak Perlu Perhatian Lebih:{" "}
            {teratas.map((a, i) => (
              <span key={a.id}>
                {i > 0 && " dan "}
                <b>{a.nama}</b> ({r.perAspek[a.id].waspada})
              </span>
            ))}
            .
          </p>
        </section>
      </div>

      {/* Sesudah urutan terkunci: gerakan Sekolah PROTEKSI dari aplikasi keluarga, satu baris. */}
      <section className="card tcard gerakanBaris" aria-labelledby="rk-gerakan">
        <div className="tophead">
          <div className="chead">
            <PerisaiSekolah
              skin={gerakan?.skin || "redup"}
              ukuran={40}
              label={`Lencana Sekolah PROTEKSI: ${gerakan?.status?.label || "Memuat"}`}
            />
            <h2 className="ctitle">Gerakan Sekolah PROTEKSI</h2>
            <span className={`pill sm ${(gerakan?.status?.nada || "o") === "ok" ? "ok" : "warn"}`}>
              {gerakan?.status?.label || "Memuat..."}
            </span>
          </div>
          <button type="button" className="ghost sm" onClick={() => pindah("gerakan")}>
            Lihat gerakan
            <Ikon nama="kanan" size={16} />
          </button>
        </div>
        <h3 className="sr" id="rk-gerakan">
          Gerakan Sekolah PROTEKSI dari aplikasi remaja dan orang tua
        </h3>
        {gerakan ? (
          <>
            <div className="grkAngka">
              <p>
                <b>{`${gerakan.siswa.persen}%`}</b> siswa
              </p>
              <p>
                <b>{`${gerakan.ortu.persen}%`}</b> orang tua
              </p>
              <p>
                <b>{`${gerakan.terang}/${gerakan.total}`}</b> tempat terang
              </p>
            </div>
            <p className="grkKet">
              {gerakan.dariApi
                ? `Syarat menyala 80% siswa (dan 80% orang tua untuk bersama keluarga). ${kalimatGerakan(gerakan)}`
                : `Syarat menyala 80% siswa dan semua tempat terang. ${kalimatGerakan(gerakan)}`}
            </p>
          </>
        ) : (
          <p className="grkKet">Memuat angka gerakan...</p>
        )}
      </section>

      {laci && (
        <LaciAlur alur={laci} isi={ALUR_LAYAR[laci].isi} kaki={ALUR_LAYAR[laci].kaki} onTutup={() => setLaci(null)} />
      )}
    </div>
  );
}
