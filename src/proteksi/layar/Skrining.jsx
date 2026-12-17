import { useEffect, useMemo, useState } from "react";
import { useProteksi } from "../konteks";
import { Ikon, KepalaKartu, MuatLayar } from "../komponen";
import AlurBar from "../bersama/AlurBar";
import { nomorLangkah } from "../bersama/alur";
import { RINGKAS_SEKOLAH } from "../bersama/heart";
import { checklistAnak } from "../bersama/tindakLanjut";
import {
  ASPEK_TERATAS,
  HEART_ANAK,
  KELAS,
  KELAS_WALAS,
  KELAS_WALAS_BELUM,
  PERHATIAN,
  PERTANYAAN_KEAMANAN,
  SEMUA_ANAK,
  TANDA_BAHAYA,
  TANDA_TERBUKA,
  TOTAL,
  WALI,
  WASPADA,
  aspekMenonjol,
} from "./skriningData";
import {
  AspekMenonjol,
  BarisAnak,
  LaciDaftar,
  LaciFormulir,
  LaciKemajuan,
  LaciRingkasan,
  LaciSebaran,
  LaciTindakLanjut,
} from "./SkriningLaci";
import { Cincin } from "../bersama/Grafik";
import { catatRencanaHeart, useHeartSchoolApi } from "../api/useHeartSchoolApi";
import { apiAktif, apiBuatPendamping, apiPendamping, apiScreeningWalas, apiSimpanRencana } from "../api/client";
import { ORANG } from "../layarProteksi";
import {
  aspekTeratasLive,
  barisAnakLive,
  hasilKelasLive,
  kunciAnak,
  penerimaRencana,
  pilihanEvaluasi,
  tandaBahayaLive,
} from "./skriningLive";
import css from "./Skrining.module.css";
import { tr } from "../i18n/bahasa.js";

/** Objek status HEART → kode lima huruf (b/p/w) yang dipakai baris Skrining. */
function heartKeKode(heart) {
  const map = { baik: "b", perhatian: "p", waspada: "w" };
  return HEART.map((a) => map[heart?.[a.id]] || "b").join("");
}

function anakDariApiKeBaris(a) {
  return {
    nama: a.nama,
    kelas: a.kelas,
    heart: heartKeKode(a.heart),
    studentId: a.studentId || null,
    tindak: { jenis: "belum" },
    minggu: 1,
    catatan: tr("Pantau dan susun tindak lanjut bila perlu."),
  };
}

const PENGANTAR = {
  waspada: "Guru BK menyusun tindak lanjut bersama wali kelas dan orang tua.",
  perhatian: "Wali kelas mengamati 4 minggu, lalu Guru BK menyusun tindak lanjut bila belum membaik.",
  tanda: "Jawaban Ya pada pertanyaan keamanan langsung jadi laporan kejadian.",
};

const persen = (n, dari) => `${Math.round((n / dari) * 100)}%`;

/**
 * Skrining HEART (sudut pandang Bu Laras, Koordinator BK, seluruh sekolah): langkah pertama alur
 * pencegahan. Halaman utama ringkas seperti menu, urut menurut journey Guru BK:
 *   1. Perlu ditangani sekarang  tanda bahaya yang kasusnya terbuka dan anak Waspada tanpa tindak
 *                                lanjut ([data-bagian="daftar-anak"], tujuan gulir dari Ringkasan)
 *   2. Kemajuan skrining         berapa anak sudah diskrining, kelas mana yang belum
 *   3. Rincian hasil             daftar lengkap anak, sebaran per aspek dan kelas, isi formulir
 * Rincian ada di laci (SkriningLaci.jsx). Laci anak (susun tindak lanjut, ringkasan) bisa terbuka di
 * atas laci daftar; menutupnya kembali ke daftar. Semua data contoh.
 */
export default function Skrining() {
  const { pindah, toast, beriTahu, centang, rencanaBaru, simpanRencana, tambahChecklist, modeDemo, user, peran } = useProteksi();
  const eyebrow = tr("Alur pencegahan · Langkah {n}", { n: nomorLangkah("cegah", "skrining", peran) });
  const [laci, setLaci] = useState(null);
  const [laciAnak, setLaciAnak] = useState(null);
  const [daftar, setDaftar] = useState("waspada");
  const [semua, setSemua] = useState(false);
  // Tindak lanjut yang disusun di layar ini disimpan di konteks, jadi tetap ada saat layar berganti.
  const disusun = rencanaBaru;
  const [diingatkan, setDiingatkan] = useState({});
  const [semuaDiingatkan, setSemuaDiingatkan] = useState(false);
  const [walasDiingatkan, setWalasDiingatkan] = useState(false);
  const live = !modeDemo;
  const heartApi = useHeartSchoolApi({ enabled: live });
  const [tandaApi, setTandaApi] = useState([]);
  const [pendamping, setPendamping] = useState(() => new Map());
  const namaBk = user?.name || ORANG.bk?.nama || "Guru BK";

  useEffect(() => {
    if (!live || !apiAktif()) {
      setTandaApi([]);
      return undefined;
    }
    let hidup = true;
    apiScreeningWalas()
      .then((res) => {
        if (!hidup) return;
        setTandaApi(tandaBahayaLive(res?.data));
      })
      .catch(() => {
        if (hidup) setTandaApi([]);
      });
    apiPendamping()
      .then((res) => {
        if (hidup) setPendamping(new Map((res?.data || []).map((p) => [p.student_id, { buddy: p.buddy, sejak: p.sejak }])));
      })
      .catch(() => {});
    return () => {
      hidup = false;
    };
  }, [live]);

  const pakaiApi = live && heartApi.sumber === "api" && !heartApi.loading;
  const apiAnak = heartApi.anak || [];
  const apiRingkas = heartApi.ringkas;
  const perKelasApi = heartApi.perKelas || [];
  const waspadaLive = useMemo(
    () => (pakaiApi ? apiAnak.filter((a) => a.status === "waspada").map((a) => barisAnakLive(a, pendamping)) : WASPADA),
    [pakaiApi, apiAnak, pendamping],
  );
  const perhatianLive = useMemo(
    () => (pakaiApi ? apiAnak.filter((a) => a.status === "perhatian").map((a) => barisAnakLive(a, pendamping)) : PERHATIAN),
    [pakaiApi, apiAnak, pendamping],
  );
  const waspadaBelumLive = useMemo(
    () => waspadaLive.filter((a) => a.tindak?.jenis === "belum"),
    [waspadaLive],
  );
  const ringkasLive = pakaiApi && apiRingkas ? apiRingkas : RINGKAS_SEKOLAH;
  const tandaLive = pakaiApi ? tandaApi : TANDA_BAHAYA;
  const tandaTerbukaLive = pakaiApi ? tandaApi.filter((t) => !t.selesai) : TANDA_TERBUKA;
  const totalLive = pakaiApi
    ? {
        anak: ringkasLive.total || 0,
        walas: ringkasLive.terpetakan || 0,
        ortu: ringkasLive.terpetakan || 0,
        belumOrtu: Math.max(0, (ringkasLive.total || 0) - (ringkasLive.terpetakan || 0)),
      }
    : TOTAL;
  const kelasBelumLive = pakaiApi
    ? perKelasApi.filter((k) => (k.belum || 0) > 0).map((k) => ({ kelas: k.kelas, wali: k.wali, anak: k.anak, ortu: k.terpetakan, walas: k.terpetakan }))
    : KELAS_WALAS_BELUM;

  const teratas = pakaiApi ? aspekTeratasLive(ringkasLive) : ASPEK_TERATAS;
  const waliAnak = (a) => a.wali || WALI[a.kelas] || "Wali kelas";
  /** Teman sekelas berstatus Aman yang bisa dipilih jadi pendamping. */
  const calonPendamping = (a) =>
    pakaiApi
      ? apiAnak.filter((x) => x.kelas === a.kelas && x.status === "baik" && x.studentId !== a.studentId).map((x) => x.nama)
      : a.calonBuddy || [];

  const DAFTAR = [
    { id: "waspada", label: tr("Perlu Perhatian Lebih ({n})", { n: waspadaLive.length }) },
    { id: "perhatian", label: tr("Perlu Diperhatikan ({n})", { n: perhatianLive.length }) },
    { id: "tanda", label: tr("Tanda bahaya ({n})", { n: tandaLive.length }) },
  ];

  function pilihDaftar(id) {
    setDaftar(id);
    setSemua(false);
  }

  function ingatkanSemua() {
    if (semuaDiingatkan) return;
    setSemuaDiingatkan(true);
    const nKelas = pakaiApi ? perKelasApi.length || 1 : KELAS.length;
    toast(tr("Pengingat WhatsApp terkirim ke {n} orang tua di {k} kelas", { n: totalLive.belumOrtu, k: nKelas }));
  }

  function ingatkanKelas(k) {
    setDiingatkan((d) => ({ ...d, [k.kelas]: true }));
    toast(tr("Pengingat WhatsApp terkirim ke {n} orang tua kelas {kelas}", { n: k.anak - k.ortu, kelas: k.kelas }));
  }

  function ingatkanWalas() {
    if (walasDiingatkan) return;
    setWalasDiingatkan(true);
    const walas = kelasBelumLive.find((k) => k.kelas === KELAS_WALAS) || kelasBelumLive[0];
    if (walas) {
      beriTahu({
        peran: "walas",
        ikon: "skrining",
        nada: "warn",
        judul: `Pengingat screening HEART dari ${namaBk}`,
        isi: `Formulir ${walas.anak - walas.walas} anak kelas ${walas.kelas} belum diisi.`,
        tujuan: { layar: "kelas", aksi: { jenis: "gulir", id: "checklist" } },
      });
    }
    toast(
      kelasBelumLive.length
        ? tr("Pengingat terkirim ke {daftar}", { daftar: kelasBelumLive.map((k) => `${k.wali} (${k.kelas})`).join(", ") })
        : tr("Tidak ada kelas yang belum lengkap"),
    );
  }

  /** Butir untuk checklist; butir rumah ikut hanya bila dikirim ke orang tua. */
  function butirChecklist(anak, hasil) {
    const awalan = `tl-${anak.nama.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
    return hasil.butir
      .filter((b) => b.oleh !== "ortu" || hasil.kirimOrtu)
      .map((b) => ({
        id: `${awalan}-${b.id}`,
        anak: anak.nama,
        studentId: anak.studentId || null,
        aspek: b.aspek,
        alur: "cegah",
        judul: b.teks,
        oleh: b.oleh,
        waktu: tr("Minggu ini"),
        selesai: false,
        sumber: b.sumber || namaBk,
      }));
  }

  async function simpanTindakLive(anak, hasil) {
    let res;
    try {
      res = await apiSimpanRencana(anak.apiId, {
        evaluasi_at: hasil.evaluasi.iso,
        butir: hasil.butir.map((b) => ({ judul: b.teks, aspek: b.aspek || null, pemilik: b.oleh, sumber: b.sumber || null })),
      });
    } catch {
      toast("Tindak lanjut belum tersimpan. Coba lagi.");
      return;
    }
    catatRencanaHeart(anak.apiId, res.rencana);
    simpanRencana(kunciAnak(anak), { ...hasil, oleh: namaBk });
    setLaciAnak(null);
    const butir = butirChecklist(anak, hasil);
    tambahChecklist(butir);
    const penerima = penerimaRencana({ peran, wali: anak.wali, keOrtu: butir.some((b) => b.oleh === "ortu") });
    toast(`Tindak lanjut ${anak.nama} tersimpan, evaluasi ${hasil.evaluasi.tanggal}. ${penerima}`.trim());
    if (!hasil.buddy || hasil.buddy === anak.tindak.buddy) return;
    const calon = apiAnak.find((a) => a.nama === hasil.buddy && a.kelas === anak.kelas);
    apiBuatPendamping({
      anak: anak.nama,
      student_id: anak.studentId,
      buddy: hasil.buddy,
      buddy_student_id: calon?.studentId || null,
      alasan: "Dari tindak lanjut HEART",
    })
      .then((p) => setPendamping((m) => new Map(m).set(anak.studentId, { buddy: p.buddy, sejak: p.sejak })))
      .catch(() => toast("Teman pendamping belum tersimpan. Coba lagi dari Laporan anak."));
  }

  function simpanTindak(anak, hasil) {
    if (live) return simpanTindakLive(anak, hasil);
    simpanRencana(kunciAnak(anak), hasil);
    setLaciAnak(null);
    const butir = butirChecklist(anak, hasil);
    tambahChecklist(butir);
    const wali = WALI[anak.kelas] || `wali kelas ${anak.kelas}`;
    const n = butir.length;
    const tanggal = hasil.evaluasi.tanggal;
    const aspek = aspekMenonjol(anak.heart)
      .filter((x) => hasil.butir.some((b) => b.aspek === x.aspek.id))
      .map((x) => x.aspek.nama)
      .join(" dan ");
    const keOrtu = butir.some((b) => b.oleh === "ortu");
    beriTahu({
      peran: "walas",
      ikon: "ceklis",
      nada: "p",
      judul: `Tindak lanjut baru untuk ${anak.nama}`,
      isi: `${n} butir checklist dari ${namaBk} untuk ${aspek}. Evaluasi ${tanggal}.`,
      tujuan: { layar: "kelas", aksi: { jenis: "gulir", id: "checklist" } },
    });
    toast(
      tr("Tindak lanjut {nama} tersimpan: {n} butir checklist, evaluasi {tanggal}. {wali}{ortu} diberi tahu.", {
        nama: anak.nama,
        n,
        tanggal: tr(tanggal),
        wali,
        ortu: keOrtu ? tr(" dan orang tua") : "",
      }),
    );
    return undefined;
  }

  const bukaKasus = (id) => pindah("kasus", { jenis: "kasus", id });
  const bukaRingkasan = (a) => setLaciAnak({ jenis: "ringkasan", kunci: kunciAnak(a) });
  const bukaTindak = (a) => setLaciAnak({ jenis: "tindak", kunci: kunciAnak(a) });

  const aksiRingkasan = (nama) => ({ label: tr("Lihat ringkasan"), label2: nama, dialog: true, onClick: () => bukaRingkasan(nama) });

  // Baris anak Waspada. Satu baris = nama, aspek yang menonjol, status tindak lanjut, satu tombol.
  function barisWaspada(a) {
    const t = a.tindak;
    const baru = disusun[kunciAnak(a)];
    const butirAnak = checklistAnak(a.nama);
    const selesaiAnak = butirAnak.filter((b) => centang[b.id]).length;
    const dasar = { kunci: kunciAnak(a), nama: a.nama, kelas: a.kelas, heart: a.heart, ket: <AspekMenonjol kode={a.heart} /> };
    if (t.jenis === "laporan") {
      return {
        ...dasar,
        status: (
          <>
            <span className="tlbar" aria-hidden="true">
              <span style={{ width: persen(selesaiAnak, butirAnak.length || 1) }} />
            </span>
            <b>{tr("{n} dari {m} checklist", { n: selesaiAnak, m: butirAnak.length })}</b>
            <span className="mut">{tr("Kasus {id}", { id: t.kasus })}</span>
          </>
        ),
        aksi: {
          label: tr("Buka laporan"),
          label2: a.nama,
          onClick: () => pindah("anak", { jenis: "gulir", id: "hasil", studentId: a.studentId || null, nama: a.nama }),
        },
      };
    }
    if (t.jenis === "kasus") {
      return {
        ...dasar,
        status: (
          <>
            <span className="pill sm bad">{tr("Kasus {id}", { id: t.kasus })}</span>
            <span className="mut">{`${tr(t.tingkat)} · ${t.oleh}`}</span>
          </>
        ),
        aksi: { label: tr("Buka kasus"), label2: `${t.kasus} ${a.nama}`, onClick: () => bukaKasus(t.kasus) },
      };
    }
    if (t.jenis === "berjalan" || baru) {
      return {
        ...dasar,
        status: (
          <>
            <span className="pill sm mid">{baru ? tr("Tersimpan hari ini") : tr("Berjalan")}</span>
            <span className="mut">{tr("evaluasi {tanggal}", { tanggal: tr(baru ? baru.evaluasi.tanggal : t.evaluasi) })}</span>
          </>
        ),
        aksi: aksiRingkasan(a),
      };
    }
    return {
      ...dasar,
      status: (
        <>
          <span className="pill sm warn">{tr("Belum ada tindak lanjut")}</span>
          {t.buddy ? <span className="mut">{tr("pendamping sebaya sejak {tanggal}", { tanggal: tr(t.sejak) })}</span> : null}
        </>
      ),
      aksi: { label: tr("Susun tindak lanjut"), label2: tr("untuk {nama}", { nama: a.nama }), ikon: "tambah", utama: true, dialog: true, onClick: () => bukaTindak(a.nama) },
    };
  }

  function barisTanda(a) {
    const pertanyaan =
      a.butir != null && PERTANYAAN_KEAMANAN[a.butir]
        ? tr("{tanya} (isian {sumber})", { tanya: tr(PERTANYAAN_KEAMANAN[a.butir].replace(/\.$/, "")), sumber: tr((a.sumber || "wali kelas").toLowerCase()) })
        : tr("Tanda bahaya dari isian {sumber}", { sumber: tr((a.sumber || "wali kelas").toLowerCase()) });
    const bukaAnak = () =>
      pindah("anak", { jenis: "gulir", id: "hasil", studentId: a.studentId || null, nama: a.nama });
    return {
      kunci: kunciAnak(a),
      nama: a.nama,
      kelas: a.kelas,
      heart: pakaiApi ? null : HEART_ANAK[a.nama],
      ket: pertanyaan,
      status: a.selesai ? (
        <>
          <span className="pill sm ok">{a.kasus ? tr("Kasus {id} selesai", { id: a.kasus }) : tr("Sudah ditangani")}</span>
          <span className="mut">{tr(a.selesai)}</span>
        </>
      ) : a.kasus ? (
        <>
          <span className="pill sm bad">{tr("Kasus {id}", { id: a.kasus })}</span>
          <span className="mut">{`${tr(a.tingkat || "Tinggi")} · ${a.oleh || tr("Guru BK")}`}</span>
        </>
      ) : (
        <>
          <span className="pill sm bad">{tr("Tanda bahaya")}</span>
          <span className="mut">{a.oleh || tr("Perlu dicek Guru BK")}</span>
        </>
      ),
      aksi: a.kasus
        ? { label: tr("Buka kasus"), label2: `${a.kasus} ${a.nama}`, onClick: () => bukaKasus(a.kasus) }
        : { label: tr("Buka laporan"), label2: a.nama, onClick: bukaAnak },
    };
  }

  function barisPerhatian(a) {
    if (pakaiApi) {
      const rencana = a.tindak.jenis === "berjalan";
      return {
        kunci: kunciAnak(a),
        nama: a.nama,
        kelas: a.kelas,
        heart: a.heart,
        ket: <AspekMenonjol kode={a.heart} />,
        status: (
          <>
            <span className="pill sm mid">{rencana ? "Berjalan" : "Dipantau wali kelas"}</span>
            <span className="mut">{rencana ? `evaluasi ${a.tindak.evaluasi}` : waliAnak(a)}</span>
          </>
        ),
        aksi: aksiRingkasan(a),
      };
    }
    return {
      nama: a.nama,
      kelas: a.kelas,
      heart: a.heart,
      ket: <AspekMenonjol kode={a.heart} />, status: (
        <>
          <span className="pill sm mid">{tr("Pengamatan minggu {n} dari 4", { n: a.minggu })}</span>
          <span className="mut">{WALI[a.kelas]}</span>
        </>
      ),
      aksi: aksiRingkasan(a),
    };
  }

  // 1. Paling mendesak: tanda bahaya yang kasusnya terbuka, lalu anak Waspada tanpa tindak lanjut.
  // Anak yang tindak lanjutnya baru disimpan tetap di barisnya (tombol yang sama, label berganti)
  // supaya fokus kembali ke tempatnya sesudah laci ditutup.
  const mendesak = [
    ...tandaTerbukaLive.map((a) => ({
      kunci: `tanda-${kunciAnak(a)}`,
      nama: a.nama,
      kelas: a.kelas,
      ket: (
        <>
          <span className="pill sm crit">{tr("Tanda bahaya")}</span>
          {tr("Kasus {id} · {oleh}", { id: a.kasus, oleh: a.oleh })}
        </>
      ),
      aksi: { label: tr("Buka kasus"), label2: `${a.kasus} ${a.nama}`, onClick: () => bukaKasus(a.kasus) },
    })),
    ...waspadaBelumLive.map((a) => {
      const baru = disusun[kunciAnak(a)];
      return {
        kunci: kunciAnak(a),
        nama: a.nama,
        kelas: a.kelas,
        ket: baru ? (
          <>
            <span className="pill sm ok">{tr("Tersimpan")}</span>
            {tr("evaluasi {tanggal}", { tanggal: tr(baru.evaluasi.tanggal) })}
          </>
        ) : (
          <>
            <span className="pill sm bad">{tr("Perlu Perhatian Lebih")}</span>
            <AspekMenonjol kode={a.heart} />
          </>
        ),
        aksi: baru
          ? aksiRingkasan(a.nama)
          : { label: tr("Susun tindak lanjut"), label2: tr("untuk {nama}", { nama: a.nama }), ikon: "tambah", utama: true, dialog: true, onClick: () => bukaTindak(a.nama) },
      };
    }),
  ];
  const sisa = tandaTerbukaLive.length + waspadaBelumLive.filter((a) => !disusun[kunciAnak(a)]).length;

  let barisDaftar;
  if (daftar === "waspada") barisDaftar = waspadaLive.map(barisWaspada);
  else if (daftar === "perhatian") barisDaftar = perhatianLive.map(barisPerhatian);
  else barisDaftar = tandaLive.map(barisTanda);

  const semuaAnakLive = pakaiApi
    ? [...waspadaLive, ...perhatianLive]
    : SEMUA_ANAK;
  const anakLaci = laciAnak ? semuaAnakLive.find((a) => kunciAnak(a) === laciAnak.kunci) : null;
  const tutup = () => setLaci(null);
  const tutupAnak = () => setLaciAnak(null);
  const menu = [
    {
      id: "daftar",
      ikon: "kelompok",
      judul: tr("Daftar anak"),
      ket: tr("{a} Perlu Perhatian Lebih · {b} Perlu Diperhatikan · {c} Aman", { a: ringkasLive.waspada, b: ringkasLive.perhatian, c: ringkasLive.baik }),
    },
    {
      id: "sebaran",
      ikon: "hati",
      judul: tr("Sebaran per aspek dan kelas"),
      ket: tr("Terbanyak: {aspek}", { aspek: ASPEK_TERATAS.map((t) => tr(t.aspek.nama)).join(tr(" dan ")) }),
    },
    { id: "formulir", ikon: "skrining", judul: tr("Isi formulir"), ket: tr("Versi orang tua dan wali kelas") },
  ];

  if (live && heartApi.loading) {
    return (
      <div className={`isi ${css.layar}`}>
        <AlurBar alur="cegah" aktif="skrining" />
        <MuatLayar
          eyebrow={eyebrow}
          judul={tr("Screening HEART")}
          lead={tr("Memuat hasil screening...")}
          baris={5}
        />
      </div>
    ); } return (
    <div className={`isi ${css.layar}`}>
      <AlurBar alur="cegah" aktif="skrining" />

      <section className="titlerow">
        <div>
          <p className="eyebrow">{eyebrow}</p>
          <h1 className="h1">{tr("Screening HEART")}</h1>
          <p className="lead">
            {tr("Orang tua dan wali kelas mengisi pernyataan yang sama untuk tiap anak.")}
          </p>
        </div>
      </section>

      <section className="card tcard" data-bagian="daftar-anak" aria-label={tr("Perlu ditangani sekarang")}>
        <div className="tophead">
          <KepalaKartu ikon="peringatan" nada="red" judul={tr("Perlu ditangani sekarang")} />
          {sisa ? <span className="pill sm bad">{tr("{n} anak", { n: sisa })}</span> : <span className="pill sm ok">{tr("Semua sudah ditangani")}</span>}
        </div>
        <ul className="anaklist">
          {mendesak.map((r) => (
            <BarisAnak key={r.kunci || r.nama} r={r} ringkas />
          ))}
        </ul>
      </section>

      <div className="duakolom">
        <section className="card tcard" aria-label={tr("Kemajuan screening")}>
          <div className="tophead">
            <KepalaKartu ikon="baris" judul={tr("Kemajuan screening")} />
            {/* Batas screening belum ada di data sekolah, jadi chip ini hanya untuk demo. */}
            {!pakaiApi && (
              <span className="pill sm warn">
                <Ikon nama="jam" size={14} />
                {tr("Batas Jumat, 13 Nov")}
              </span>
            )}
          </div>
          <div className="cincin2">
            <div className="cincinItem">
              <Cincin
                nilai={totalLive.walas}
                dari={Math.max(1, totalLive.anak)}
                ukuran={108}
                tebal={11}
                sub={tr("ikut screening")}
                label={tr("{n} dari {m} anak sudah ikut screening", { n: totalLive.walas, m: totalLive.anak })}
              />
              <span className="cincinTeks">
                <b>{tr("{n} dari {m} anak", { n: totalLive.walas, m: totalLive.anak })}</b>
                <span>
                  {kelasBelumLive.length
                    ? tr("Belum lengkap: {kelas}", { kelas: kelasBelumLive.map((k) => k.kelas).join(", ") }) : tr("Semua kelas sudah ikut")}
                </span>
              </span>
            </div>
            <div className="cincinItem">
              <Cincin
                nilai={totalLive.ortu}
                dari={Math.max(1, totalLive.anak)}
                warna="var(--sp-jingga)"
                ukuran={108}
                tebal={11}
                sub={tr("orang tua")}
                label={tr("{n} dari {m} formulir orang tua masuk", { n: totalLive.ortu, m: totalLive.anak })}
              />
              <span className="cincinTeks">
                <b>{tr("{n} formulir orang tua", { n: totalLive.ortu })}</b>
                <span>{semuaDiingatkan ? tr("Pengingat terkirim") : tr("{n} belum mengisi", { n: totalLive.belumOrtu })}</span>
              </span>
            </div>
          </div>
          <button type="button" className="menub" aria-haspopup="dialog" onClick={() => setLaci("kemajuan")}>
            <span className="menut">
              <b>{tr("Lihat per kelas")}</b>
              <span className="mut">{tr("Kirim pengingat ke wali kelas dan orang tua")}</span>
            </span>
            <Ikon nama="kanan" size={20} />
          </button>
        </section>

        <section className="card tcard" aria-label={tr("Rincian hasil")}>
          <KepalaKartu ikon="grafik" judul={tr("Rincian hasil")} />
          <ul className="menu">
            <li>
              <button type="button" className="menub" onClick={() => pindah("pemetaan")}>
                <span className="tile p" aria-hidden="true">
                  <Ikon nama="grafik" size={18} />
                </span>
                <span className="menut">
                  <b>{tr("Hasil HEART per kelas")}</b>
                  <span className="mut">{tr("Ringkasan, grafik, dan rincian tiap anak")}</span>
                </span>
                <Ikon nama="kanan" size={20} />
              </button>
            </li>
            {menu.map((m) => (
              <li key={m.id}>
                <button type="button" className="menub" aria-haspopup="dialog" onClick={() => setLaci(m.id)}>
                  <span className="tile p" aria-hidden="true">
                    <Ikon nama={m.ikon} size={18} />
                  </span>
                  <span className="menut">
                    <b>{tr(m.judul)}</b>
                    <span className="mut">{tr(m.ket)}</span>
                  </span>
                  <Ikon nama="kanan" size={20} />
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {laci === "kemajuan" && (
        <LaciKemajuan
          bisaIngatkan={!live}
          diingatkan={diingatkan}
          semuaDiingatkan={semuaDiingatkan}
          walasDiingatkan={walasDiingatkan}
          onIngatkanSemua={ingatkanSemua}
          onIngatkanKelas={ingatkanKelas}
          onIngatkanWalas={ingatkanWalas}
          onTutup={tutup}
          total={totalLive}
          kelas={
            pakaiApi
              ? perKelasApi.map((k) => ({
                  kelas: k.kelas,
                  wali: k.wali,
                  anak: k.anak,
                  walas: k.terpetakan,
                  ortu: k.terpetakan,
                }))
              : KELAS
          }
        />
      )}
      {laci === "sebaran" && (
        <LaciSebaran
          onTutup={tutup}
          ringkas={ringkasLive}
          teratas={teratas}
          perKelas={pakaiApi ? hasilKelasLive(apiAnak, perKelasApi) : undefined}
          belumLengkap={kelasBelumLive}
        />
      )}
      {laci === "formulir" && <LaciFormulir onTutup={tutup} />}
      {laci === "daftar" && (
        <LaciDaftar
          aman={ringkasLive.baik}
          pilihan={DAFTAR}
          kelompok={daftar}
          onPilih={pilihDaftar}
          pengantar={tr(PENGANTAR[daftar])}
          baris={barisDaftar}
          semua={semua}
          onSemua={() => setSemua((s) => !s)}
          onTutup={tutup}
        />
      )}
      {laciAnak?.jenis === "tindak" && anakLaci && (
        <LaciTindakLanjut
          anak={anakLaci}
          calon={calonPendamping(anakLaci)}
          evaluasiPilihan={pakaiApi ? pilihanEvaluasi() : undefined}
          onTutup={tutupAnak}
          onSimpan={simpanTindak}
        />
      )}
      {laciAnak?.jenis === "ringkasan" && anakLaci && (
        <LaciRingkasan
          anak={anakLaci}
          disusun={disusun[kunciAnak(anakLaci)] || null}
          onTutup={tutupAnak}
          lebar={laci === "daftar" ? 612 : 480}
        />
      )}
    </div>
  );
}
