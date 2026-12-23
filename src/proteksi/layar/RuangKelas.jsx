import { useEffect, useMemo, useState } from "react";
import { useProteksi } from "../konteks";
import { Ikon, KepalaKartu, MuatLayar, Segmen } from "../komponen";
import AlurBar from "../bersama/AlurBar";
import { HurufHeart } from "../bersama/HeartKecil";
import { ANAK_2B, BELUM, HEART, LAPORAN_RAKA, RINGKAS_2B, cariAspek, metaStatus } from "../bersama/heart";
import { BELUM_BUDDY_2B, BUDDY_2B } from "../bersama/dukungan";
import { checklistMilik } from "../bersama/tindakLanjut";
import {
  AKSI_KHUSUS,
  ANAK_BELUM_DIISI,
  ANAK_OBSERVASI,
  CATATAN_AWAL,
  HARI_DEMO,
  KELOMPOK_CHECKLIST,
  PESAN_MATERI,
  PIL_TAHAP,
  SESI_KESADARAN,
  LANGKAH_SKRINING,
  adaTandaBahaya,
  cariAnak as cariAnakDemo,
  kelasBerisi,
  kelasDibuka,
  kelompokWaktu,
  kunciUrut,
  langkahDariInstrumen,
  namaDepan,
  statusAlasan,
} from "./ruangKelasData";
import { HurufAspek, LaciBuddy, LaciObservasi, LaciRingkasan, LaciSkrining, PenandaAlur } from "./RuangKelasLaci";
import { Cincin, Donat, Legenda } from "../bersama/Grafik";
import { WARNA_STATUS } from "../bersama/grafikAlat";
import { useHeartSchoolApi } from "../api/useHeartSchoolApi";
import {
  apiAktif,
  apiBuatPendamping,
  apiBuatPengamatan,
  apiHeartInstruments,
  apiKirimScreeningWalas,
  apiPendamping,
  apiPengamatan,
  apiScreeningWalas,
  apiSiswa,
} from "../api/client";
import { namaBk } from "../bersama/persona";
import { salamHariIni, tanggalPanjang } from "../bersama/tanggal";
import css from "./RuangKelas.module.css";
import { tr } from "../i18n/bahasa.js";

function mapPengamatanApi(rows) {
  return (rows || []).map((p) => ({
    id: `pg-${p.id}`,
    apiId: p.id,
    anak: p.anak,
    teks: p.teks,
    aspek: p.aspek || [],
    membaik: Boolean(p.membaik),
    bk: Boolean(p.bk),
    oleh: p.oleh,
    tgl: p.tgl || "",
  }));
}

function inisialNama(nama) {
  return (
    String(nama || "")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || "")
      .join("") || "?"
  );
}

function anakDariHeartApi(a) {
  return {
    nama: a.nama,
    kelas: a.kelas,
    status: a.status || "baik",
    heart: a.heart || null,
    studentId: a.studentId || null,
    inisial: inisialNama(a.nama),
    dariApi: true,
  };
}

function alasanStatusAnak(a) {
  const label = metaStatus(a.status || "baik").label;
  if (a.status === "baik" || a.status === "belum") return label;
  const aspek = HEART.filter((x) => a.heart && a.heart[x.id] && a.heart[x.id] !== "baik")
    .map((x) => `${tr(x.nama)}: ${tr(metaStatus(a.heart[x.id]).label)}`)
    .slice(0, 1);
  return aspek[0] || label;
}

function kodeKelasDariHeart(heartApi) {
  return heartApi?.perKelas?.[0]?.kelas || "Kelas";
}

/** Checklist Bu Rina (demo): butir tindak lanjut, skrining, dan tugas kasus miliknya. */
const BUTIR_SAYA = checklistMilik("walas");
/** Butir "isi skrining" Bu Rina: tercentang sendiri begitu semua formulir wali kelas terkirim. */
const BUTIR_ISI_SKRINING = BUTIR_SAYA.find((c) => c.alur === "skrining") || null;
const NAMA_RAKA = LAPORAN_RAKA.anak.nama;
/** Urutan segmen saringan peta kelas (sesudah Semua) dan urutan warna di legendanya. */
const SARINGAN = ["waspada", "perhatian", "belum", "baik"];
const URUT_LEGENDA = ["baik", "perhatian", "waspada", "belum"];
/** Kelompok checklist yang terbuka saat layar dibuka: yang jatuh tempo minggu ini. */
const GRUP_TERBUKA_AWAL = { hari: true, minggu: true };
/** Id bagian rincian kelas. Sama dengan target aksi gulir dari notifikasi ({ jenis: "gulir", id }). */
const ID_RINCIAN = ["peta", "buddy", "kesadaran", "observasi"];

// Ikon Material khusus layar ini: supervisor_account (pendamping sebaya) dan compare_arrows (pasangan).
const IKON_PENDAMPING =
  "M16.5 12c1.38 0 2.49-1.12 2.49-2.5S17.88 7 16.5 7C15.12 7 14 8.12 14 9.5s1.12 2.5 2.5 2.5zM9 11c1.66 0 2.99-1.34 2.99-3S10.66 5 9 5C7.34 5 6 6.34 6 8s1.34 3 3 3zm7.5 3c-1.83 0-5.5.92-5.5 2.75V19h11v-2.25c0-1.83-3.67-2.75-5.5-2.75zM9 13c-2.33 0-7 1.17-7 3.5V19h7v-2.25c0-.85.33-2.34 2.37-3.47C10.5 13.1 9.66 13 9 13z";
const IKON_PASANGAN = "M9.01 14H2v2h7.01v3L13 15l-3.99-4v3zm5.98-1v-3H22V8h-7.01V5L11 9l3.99 4z";

/** Label tombol ubin peta kelas untuk pembaca layar: status, aspek yang tidak Baik, dan aksinya. */
function labelUbin(a, kirim, namaLaporan) {
  if (namaLaporan && a.nama === namaLaporan) {
    return tr("{nama}, {status}. Buka laporan HEART lengkap", { nama: a.nama, status: tr(metaStatus(a.status).label) });
  }
  if (!a.heart) {
    if (!kirim) return tr("{nama}, {status}. Isi screening", { nama: a.nama, status: tr(BELUM.label) });
    return kirim.kasus
      ? tr("{nama}, formulir terkirim, laporan {kasus}. Buka ringkasan", { nama: a.nama, kasus: kirim.kasus })
      : tr("{nama}, formulir terkirim. Buka ringkasan", { nama: a.nama });
  }
  const sorot = HEART.filter((x) => a.heart[x.id] !== "baik").map((x) => `${tr(x.nama)} ${tr(metaStatus(a.heart[x.id]).label)}`);
  return sorot.length
    ? tr("{nama}, {status}. {sorot}. Buka ringkasan", {
        nama: a.nama,
        status: tr(metaStatus(a.status).label),
        sorot: sorot.join(", "),
      })
    : tr("{nama}, {status}. Buka ringkasan", { nama: a.nama, status: tr(metaStatus(a.status).label) });
}

/** Satu baris checklist: kotak centang, judul, anak, penanda alur, waktu, dan aksi singkat. */
function BarisChecklist({ butir: c, selesai, aksi, onCentang, cariAnak }) {
  const anak = c.anak ? cariAnak(c.anak) : null;
  const idCek = `rk-ck-${c.id}`;
  return (
    <li className={`ckbaris${selesai ? " beres" : ""}${c.alur === "kejadian" ? " kasus" : ""}`}>
      {/* Kotak centang buatan sendiri tanpa garis tepi: input asli tetap ada untuk papan ketik dan
          pembaca layar, kotak di sebelahnya hanya tampilan. */}
      <label className="ckkotak" htmlFor={idCek}>
        <input
          id={idCek}
          type="checkbox"
          className="ckcek"
          checked={selesai}
          aria-describedby={`${idCek}-ket`}
          onChange={(e) => onCentang(c, e.target.checked)} />
        <span className="ckbox" aria-hidden="true">
          <Ikon nama="centang" size={13} />
        </span>
      </label>
      <label htmlFor={idCek} className="ckjudul">
        {tr(c.judul)}
      </label>
      <span className="ckmeta" id={`${idCek}-ket`}>
        <span className="ckanak">
          {c.aspek && anak?.heart ? <HurufAspek idAspek={c.aspek} status={anak.heart[c.aspek]} /> : null}
          <span className="cknama">{c.anak || tr("Kelas")}</span>
        </span>
        <span className="ckalur">
          <PenandaAlur alur={c.alur} />
        </span>
        <span className="ckwaktu">
          <Ikon nama="jam" size={13} />
          {tr(c.waktu)}
        </span>
      </span>
      {aksi && !selesai ? (
        <button type="button" className="abtn ckaksi" onClick={aksi.jalankan}>
          {tr(aksi.label)}
          <Ikon nama="kanan" size={15} />
        </button>
      ) : null}
    </li>
  );
}

/**
 * Layar Ruang wali kelas (Bu Rina, wali kelas 2B, 28 anak), langkah Checklist di alur pencegahan.
 * Urutannya mengikuti hari Bu Rina: yang perlu segera (tugas kasus, laporan dari skrining, anak
 * Waspada), lalu checklist yang dicentang tiap hari, lalu rincian kelas yang dibuka lewat menu
 * (peta kelas, pendamping sebaya, kelas kesadaran, catatan pengamatan). Empat laci: formulir
 * skrining HEART versi wali kelas, ringkasan satu anak, tetapkan pendamping, catat pengamatan.
 * Centang checklist hidup di konteks prototipe (terlihat di layar lain); sisanya state layar ini.
 */
export default function RuangKelas() {
  const {
    pindah,
    aksi,
    toast,
    beriTahu,
    centang,
    ubahCentang,
    checklistTambahan,
    checklistLive,
    checklistLoading,
    buatLaporan,
    modeDemo,
    user,
    stafSekolah,
  } = useProteksi();
  const live = !modeDemo;
  const namaTampil = live && user?.name ? user.name : tr("Bu Rina");
  const salam = salamHariIni();
  const kini = live ? new Date() : HARI_DEMO.kini;
  const labelBk = live ? namaBk(stafSekolah) : tr("Bu Laras");
  const heartApi = useHeartSchoolApi({ enabled: live });
  const [siswaKelas, setSiswaKelas] = useState([]);
  const [buddyServer, setBuddyServer] = useState([]);
  const [langkahSkrining, setLangkahSkrining] = useState(LANGKAH_SKRINING);
  const [terkirim, setTerkirim] = useState({}); // { nama: { kasus } }

  useEffect(() => {
    if (!live || !apiAktif()) return undefined;
    let hidup = true;
    apiSiswa()
      .then((res) => {
        if (!hidup) return;
        setSiswaKelas(res?.data || []);
      })
      .catch(() => {
        if (hidup) setSiswaKelas([]);
      });
    apiPendamping()
      .then((res) => {
        if (!hidup) return;
        setBuddyServer(
          (res?.data || []).map((p) => ({
            anak: p.anak,
            studentId: p.student_id,
            buddy: p.buddy,
            buddyStudentId: p.buddy_student_id,
            sejak: p.sejak || "",
            alasan: p.alasan || "Teman pendamping",
            apiId: p.id,
          })),
        );
      })
      .catch(() => {
        if (hidup) setBuddyServer([]);
      });
    apiScreeningWalas()
      .then((res) => {
        if (!hidup) return;
        const isi = {};
        for (const s of res?.data || []) {
          if (!s.anak) continue;
          isi[s.anak] = { kasus: s.tanda_bahaya ? "ada" : null, studentId: s.student_id, apiId: s.id };
        }
        setTerkirim((lama) => ({ ...isi, ...lama }));
      })
      .catch(() => {});
    apiHeartInstruments({ versi: "walas-observasi", kelompok_usia: "walas" })
      .then((res) => {
        if (!hidup) return;
        const dariApi = langkahDariInstrumen(res?.data || []);
        if (dariApi) setLangkahSkrining(dariApi);
      })
      .catch(() => {});
    return () => {
      hidup = false;
    };
  }, [live]);

  const semuaAnak = useMemo(() => {
    if (!live) return ANAK_2B;
    const dariHeart = (heartApi.anak || []).map(anakDariHeartApi);
    const petaHeart = new Map(dariHeart.map((a) => [a.nama, a]));
    const gabung = [...dariHeart];
    for (const s of siswaKelas) {
      if (petaHeart.has(s.nama)) {
        const ada = petaHeart.get(s.nama);
        if (!ada.studentId && s.id) ada.studentId = s.id;
        continue;
      }
      gabung.push({
        nama: s.nama,
        kelas: s.kelas || kodeKelasDariHeart(heartApi),
        status: "belum",
        heart: null,
        studentId: s.id,
        inisial: s.inisial || inisialNama(s.nama),
        dariApi: true,
      });
    }
    return gabung;
  }, [live, heartApi.anak, heartApi.perKelas, siswaKelas]);

  // Kepala Sekolah dan Guru BK menerima siswa semua kelas, jadi isi layar disaring ke satu kelas.
  const [kelasDipilih, setKelasDipilih] = useState(null);
  const daftarKelas = useMemo(() => (live ? kelasBerisi(heartApi.perKelas) : []), [live, heartApi.perKelas]);
  const banyakKelas = daftarKelas.length > 1;
  const kodeKelas = useMemo(() => {
    if (!live) return "2B";
    return kelasDibuka(heartApi.perKelas, kelasDipilih) || semuaAnak[0]?.kelas || "Kelas";
  }, [live, heartApi.perKelas, kelasDipilih, semuaAnak]);
  const anakKelas = useMemo(
    () => (banyakKelas ? semuaAnak.filter((a) => a.kelas === kodeKelas) : semuaAnak),
    [banyakKelas, semuaAnak, kodeKelas],
  );

  const ringkasKelas = useMemo(() => {
    if (!live) return RINGKAS_2B;
    const dariKelas = heartApi.perKelas?.find((k) => k.kelas === kodeKelas);
    if (dariKelas) {
      return {
        total: dariKelas.anak,
        baik: dariKelas.baik,
        perhatian: dariKelas.perhatian,
        waspada: dariKelas.waspada,
        belum: dariKelas.belum,
      };
    }
    const baik = anakKelas.filter((a) => a.status === "baik").length;
    const perhatian = anakKelas.filter((a) => a.status === "perhatian").length;
    const waspada = anakKelas.filter((a) => a.status === "waspada").length;
    const diskrining = anakKelas.length;
    const total = heartApi.ringkas?.total || diskrining;
    return {
      total,
      baik,
      perhatian,
      waspada,
      belum: Math.max(0, total - diskrining),
    };
  }, [live, heartApi.perKelas, heartApi.ringkas, kodeKelas, anakKelas]);

  const dataKelas = useMemo(
    () => [
      { id: "baik", label: tr("Aman"), nilai: ringkasKelas.baik || 0, warna: WARNA_STATUS.baik },
      { id: "perhatian", label: tr("Perlu Diperhatikan"), nilai: ringkasKelas.perhatian || 0, warna: WARNA_STATUS.perhatian },
      { id: "waspada", label: tr("Perlu Perhatian Lebih"), nilai: ringkasKelas.waspada || 0, warna: WARNA_STATUS.waspada },
      { id: "belum", label: tr("Belum ikut screening"), nilai: ringkasKelas.belum || 0, warna: WARNA_STATUS.belum },
    ],
    [ringkasKelas],
  );

  const cariAnak = useMemo(() => {
    const peta = new Map(semuaAnak.map((a) => [a.nama, a]));
    return (nama) => peta.get(nama) || (!live ? cariAnakDemo(nama) : null);
  }, [semuaAnak, live]);
  const diKelasIni = (baris) => !banyakKelas || cariAnak(baris.anak)?.kelas === kodeKelas;

  const namaLaporan = live ? anakKelas.find((a) => a.status === "waspada")?.nama || anakKelas[0]?.nama || null : NAMA_RAKA;
  const anakWaspada = anakKelas.filter((a) => a.status === "waspada");
  const belumDiisiAwal = live
    ? anakKelas.filter((a) => a.status === "belum" || !a.heart).map((a) => a.nama)
    : ANAK_BELUM_DIISI;

  // Live: hanya checklist API. Demo: mock + tambahan sesi.
  const dasarChecklist = live
    ? (checklistLive || []).filter((c) => !c.oleh || c.oleh === "walas")
    : BUTIR_SAYA;
  const butirSaya = live
    ? dasarChecklist
    : [...dasarChecklist, ...checklistTambahan.filter((c) => c.oleh === "walas")];
  const [saring, setSaring] = useState("semua");
  const [laci, setLaci] = useState(null); // { jenis: "isi" | "anak" | "buddy" | "obs", nama }
  const [jawaban, setJawaban] = useState({}); // { nama: { idLangkah: { indeks: pilihan } } }
  const [buddyBaru, setBuddyBaru] = useState([]);
  const [grupTerbuka, setGrupTerbuka] = useState(GRUP_TERBUKA_AWAL);
  const [sesiSelesai, setSesiSelesai] = useState(false);
  const [catatanBaru, setCatatanBaru] = useState([]);
  const [catatanServer, setCatatanServer] = useState([]);
  const [catatanLoading, setCatatanLoading] = useState(false);
  const [semuaCatatan, setSemuaCatatan] = useState(false);
  const [rincian, setRincian] = useState(null); // id ID_RINCIAN yang terbuka, atau null
  const [aksiDibaca, setAksiDibaca] = useState(null);
  // Butir yang sudah selesai saat layar dibuka masuk kelompok Selesai. Butir yang dicentang
  // sesudahnya tetap di tempatnya (dicoret) supaya baris tidak melompat dan fokus tidak hilang.
  const selesaiAwal = useMemo(
    () => new Set(butirSaya.filter((c) => centang[c.id]).map((c) => c.id)),
    // Sengaja sekali dari set awal saat butir pertama datang; jangan ikut tiap centang.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [live ? checklistLive : "demo"],
  );

  // Notifikasi yang menuju salah satu rincian kelas ({ jenis: "gulir", id: "buddy" }) membuka
  // rinciannya. SekolahProteksi yang menggulir ke [data-bagian]; di sini cukup membuka isinya.
  // Dibaca saat render (bukan efek) supaya bagian sudah terbuka sebelum digulir.
  if (aksi !== aksiDibaca) {
    setAksiDibaca(aksi);
    if (aksi?.jenis === "gulir" && ID_RINCIAN.includes(aksi.id)) setRincian(aksi.id);
  }

  function gantiKelas(kode) {
    setKelasDipilih(kode);
    setSaring("semua");
    setSemuaCatatan(false);
  }

  const tutupLaci = () => setLaci(null);
  const bukaIsi = (nama) => setLaci({ jenis: "isi", nama });
  const bukaAnak = (nama) => setLaci({ jenis: "anak", nama });
  const bukaBuddy = (nama) => setLaci({ jenis: "buddy", nama });
  const bukaObs = (nama) => setLaci({ jenis: "obs", nama: nama || namaLaporan || NAMA_RAKA });

  const belumDiisi = belumDiisiAwal.filter((n) => !terkirim[n]);
  const pasangan = live
    ? [
        ...buddyBaru,
        ...buddyServer.filter((s) => !buddyBaru.some((b) => b.anak === s.anak)),
      ].filter(diKelasIni)
    : [...buddyBaru, ...BUDDY_2B];
  const belumBuddy = live
    ? anakKelas
        .filter((a) => (a.status === "waspada" || a.status === "perhatian") && !pasangan.some((p) => p.anak === a.nama))
        .map((a) => {
          const calon = anakKelas
            .filter((x) => x.nama !== a.nama && (x.status === "baik" || !x.heart))
            .slice(0, 6)
            .map((x) => x.nama);
          return {
            anak: a.nama,
            studentId: a.studentId,
            alasan: alasanStatusAnak(a),
            calon: calon.length ? calon : anakKelas.filter((x) => x.nama !== a.nama).slice(0, 6).map((x) => x.nama),
          };
        })
    : BELUM_BUDDY_2B.filter((b) => !buddyBaru.some((p) => p.anak === b.anak));
  const perluBuddy = (nama) => belumBuddy.some((b) => b.anak === nama);
  const catatan = live
    ? [...catatanBaru, ...catatanServer.filter((s) => !catatanBaru.some((b) => b.apiId && b.apiId === s.apiId))].filter(diKelasIni)
    : [...catatanBaru, ...CATATAN_AWAL];

  useEffect(() => {
    if (!live || !apiAktif()) return undefined;
    let hidup = true;
    setCatatanLoading(true);
    apiPengamatan()
      .then((res) => {
        if (!hidup) return;
        setCatatanServer(mapPengamatanApi(res?.data || res || []));
      })
      .catch(() => {
        if (hidup) setCatatanServer([]);
      })
      .finally(() => {
        if (hidup) setCatatanLoading(false);
      });
    return () => {
      hidup = false;
    };
  }, [live]);

  // ---- perlu segera ----
  const kasusSaya = butirSaya.filter((c) => c.alur === "kejadian" && c.kasus && !centang[c.id]);
  const laporanSkrining = Object.entries(terkirim)
    .filter(([, v]) => v.kasus)
    .map(([nama, v]) => ({ nama, kasus: v.kasus }));

  // ---- checklist ----
  const jumlahSelesai = butirSaya.filter((c) => centang[c.id]).length;
  const kelompok = Object.fromEntries(KELOMPOK_CHECKLIST.map((k) => [k.id, []]));
  for (const c of butirSaya) kelompok[selesaiAwal.has(c.id) ? "selesai" : kelompokWaktu(c, kini)].push(c);
  for (const daftar of Object.values(kelompok)) daftar.sort((a, b) => kunciUrut(a, kini) - kunciUrut(b, kini));

  if (live && (heartApi.loading || checklistLoading)) {
    return (
      <div className={`isi ${css.layar}`}>
        <AlurBar alur="cegah" aktif="checklist" />
        <MuatLayar
          eyebrow={tr("Ruang wali kelas")}
          judul={tr("{salam}, {nama}", { salam: tr(salam), nama: namaTampil })}
          lead={tr("Memuat checklist dan hasil HEART kelas...")}
          baris={5}
        />
      </div>
    );
  }

  function centangButir(c, selesai) {
    ubahCentang(c.id, selesai);
    if (!selesai) {
      toast(tr("Dibuka lagi: {judul}", { judul: tr(c.judul) }));
      return;
    }
    toast(tr("Selesai: {judul}. {bk} diberi tahu.", { judul: tr(c.judul), bk: tr(labelBk) }));
    beriTahu({
      peran: "bk",
      ikon: "ceklis",
      nada: "ok",
      judul: `${namaTampil} menyelesaikan checklist`,
      isi: c.judul,
      tujuan: { layar: "kelas", aksi: { jenis: "gulir", id: "checklist" } },
    });
  }

  function aksiButir(c) {
    if (c.alur === "kejadian" && c.kasus) {
      return { label: tr("Buka kasus"), jalankan: () => pindah("kasus", { jenis: "kasus", id: c.kasus }) };
    }
    if (c.alur === "skrining") return belumDiisi.length ? { label: tr("Isi screening"), jalankan: () => bukaIsi(belumDiisi[0]) } : null;
    const khusus = AKSI_KHUSUS[c.id];
    if (khusus === "buddy") return perluBuddy(c.anak) ? { label: tr("Pilih pendamping"), jalankan: () => bukaBuddy(c.anak) } : null;
    if (khusus === "observasi") {
      const target = live ? anakKelas.find((a) => a.status === "perhatian")?.nama : ANAK_OBSERVASI[0];
      return target ? { label: tr("Catat pengamatan"), jalankan: () => bukaObs(target) } : null;
    }
    if (c.anak && namaLaporan && c.anak === namaLaporan) {
      return {
        label: tr("Lihat tindak lanjut"),
        jalankan: () => bukaLaporanAnak(cariAnak(c.anak) || { nama: c.anak }, "tindak"),
      };
    }
    if (c.anak) return { label: tr("Lihat ringkasan"), jalankan: () => bukaAnak(c.anak) };
    return null;
  }

  // ---- formulir skrining ----
  function jawab(nama, idLangkah, i, j) {
    setJawaban((lama) => {
      const anak = lama[nama] || {};
      return { ...lama, [nama]: { ...anak, [idLangkah]: { ...(anak[idLangkah] || {}), [i]: j } } };
    });
  }

  async function kirimSkrining(nama) {
    const isi = jawaban[nama] || {};
    const tanda = adaTandaBahaya(isi);
    const depan = namaDepan(nama);
    const anak = cariAnak(nama);
    const sisaBelum = () => belumDiisiAwal.filter((n) => !terkirim[n] && n !== nama);

    if (live && apiAktif()) {
      try {
        const res = await apiKirimScreeningWalas({
          anak: nama,
          student_id: anak?.studentId || null,
          jawaban: isi,
          tanda_bahaya: tanda,
        });
        // Kasus cek awal dibuat di server saat tanda bahaya; jangan buat ulang dari klien.
        const kasusKode = res?.kasus?.kode || null;
        setTerkirim((lama) => ({ ...lama, [nama]: { kasus: kasusKode } }));
        const sisa = sisaBelum();
        setLaci(sisa.length ? { jenis: "isi", nama: sisa[0] } : null);
        toast(
          tanda
            ? `Screening ${nama} tersimpan.${kasusKode ? ` Laporan ${kasusKode} diteruskan ke ${labelBk}.` : ` ${labelBk} diberi tahu.`}`
            : `Screening ${nama} tersimpan. ${labelBk} diberi tahu.`,
        );
      } catch (err) {
        toast(err?.message || tr("Screening belum tersimpan. Coba lagi."));
      }
      return;
    }

    // Demo: jembatan ke antrean kasus lokal + lonceng prototipe.
    const kasus = tanda
      ? buatLaporan({
          lapor: {
            jenis: tr("Tanda bahaya dari screening"),
            nama,
            kelas: "2B",
            lokasi: tr("Sekolah"),
            kapan: tr("Hari ini"),
            cerita: `Jawaban Ya pada pertanyaan keamanan di formulir screening HEART wali kelas untuk ${nama}.`,
            jawaban: [0, 0, 0, 0, 0, 1],
          },
          sumber: tr("Bu Rina (wali kelas) · screening HEART"),
          tambahan: { dariSkrining: true },
        })
      : null;
    const baru = { ...terkirim, [nama]: { kasus } };
    const sisa = ANAK_BELUM_DIISI.filter((n) => !baru[n]);
    setTerkirim(baru);
    if (sisa.length === 0 && BUTIR_ISI_SKRINING) ubahCentang(BUTIR_ISI_SKRINING.id, true);
    setLaci(sisa.length ? { jenis: "isi", nama: sisa[0] } : null);
    beriTahu(
      tanda
        ? {
            peran: "bk",
            ikon: "peringatan",
            nada: "red",
            judul: `Laporan baru ${kasus} dari screening ${depan}`,
            isi: tr("Jawaban Ya pada pertanyaan keamanan. Menunggu dicek."),
            tujuan: { layar: "kasus", aksi: { jenis: "kasus", id: kasus } },
          }
        : {
            peran: "bk",
            ikon: "skrining",
            nada: "p",
            judul: `Screening HEART ${depan} masuk`,
            isi: tr("Formulir wali kelas 2B dari Bu Rina, menunggu analisis."),
            tujuan: { layar: "skrining" },
          },
    );
    const akhir = sisa.length === 0 ? tr(" Checklist screening selesai.") : "";
    toast(
      tanda
        ? tr("Screening {nama} terkirim. Ada tanda bahaya: laporan {kasus} dibuat dan diteruskan ke {bk}.{akhir}", {
            nama,
            kasus,
            bk: labelBk,
            akhir,
          })
        : tr("Screening {nama} terkirim. Hasil HEART keluar setelah dianalisis tim ahli Fammi.{akhir}", { nama, akhir }),
    );
  }

  // ---- pendamping sebaya ----
  function tetapkanBuddy(data, calon) {
    const lokal = {
      anak: data.anak,
      studentId: data.studentId,
      buddy: calon,
      sejak: live ? tr("Baru saja") : HARI_DEMO.sejak,
      alasan: data.alasan,
      baru: true,
    };
    setBuddyBaru((l) => [lokal, ...l.filter((x) => x.anak !== data.anak)]);
    if (!live) {
      const butir = BUTIR_SAYA.find((c) => AKSI_KHUSUS[c.id] === "buddy" && c.anak === data.anak);
      if (butir) ubahCentang(butir.id, true);
    }
    setLaci(null);
    toast(tr("{calon} jadi teman pendamping {anak}. {bk} diberi tahu.", { calon, anak: namaDepan(data.anak), bk: labelBk }));

    if (!live || !apiAktif()) {
      beriTahu({
        peran: "bk",
        ikon: "kelompok",
        nada: "ok",
        judul: `${namaTampil} memilih teman pendamping untuk ${namaDepan(data.anak)}`,
        isi: `${calon} menemani ${namaDepan(data.anak)} (${data.alasan}).`,
        tujuan: { layar: "kelas", aksi: { jenis: "gulir", id: "buddy" } },
      });
      return;
    }

    const buddyAnak = cariAnak(calon);
    apiBuatPendamping({
      anak: data.anak,
      student_id: data.studentId || cariAnak(data.anak)?.studentId || null,
      buddy: calon,
      buddy_student_id: buddyAnak?.studentId || null,
      alasan: data.alasan,
    })
      .then((res) => {
        setBuddyServer((lama) => [
          {
            anak: res.anak || data.anak,
            studentId: res.student_id,
            buddy: res.buddy || calon,
            buddyStudentId: res.buddy_student_id,
            sejak: res.sejak || "Baru saja",
            alasan: res.alasan || data.alasan,
            apiId: res.id,
          },
          ...lama.filter((x) => x.anak !== data.anak),
        ]);
      })
      .catch(() => toast(tr("Pendamping belum tersimpan. Coba lagi.")));
  }

  // ---- peta kelas ----
  const anakTampil = anakKelas.filter((a) => saring === "semua" || a.status === saring);
  const pilihanSaring = [
    { id: "semua", label: tr("Semua ({n})", { n: ringkasKelas.total }) },
    ...SARINGAN.map((id) => ({ id, label: tr("{status} ({n})", { status: tr(metaStatus(id).label), n: ringkasKelas[id] || 0 }) })),
  ];

  function bukaLaporanAnak(anak, gulirId = "hasil") {
    pindah("anak", {
      jenis: "gulir",
      id: gulirId,
      studentId: anak?.studentId || null,
      nama: anak?.nama || null,
    });
  }

  function klikAnak(a) {
    if (namaLaporan && a.nama === namaLaporan) bukaLaporanAnak(a, "hasil");
    else if (!a.heart && !terkirim[a.nama]) bukaIsi(a.nama);
    else bukaAnak(a.nama);
  }

  // ---- kelas kesadaran ----
  const sesi = SESI_KESADARAN.map((l) =>
    l.tahap === "next" && sesiSelesai ? { ...l, tahap: "done", waktu: l.waktuSelesai } : l,
  );
  const sesiBeres = sesi.filter((l) => l.tahap === "done").length;

  function selesaikanSesi(l, nomor) {
    setSesiSelesai(true);
    toast(tr("Sesi \"{judul}\" selesai. Ringkasannya dikirim ke orang tua kelas 2B.", { judul: l.judul }));
    beriTahu({
      peran: "ortu",
      ikon: "buku",
      nada: "p",
      judul: `Kelas kesadaran 2B: sesi ${nomor} selesai`,
      isi: `${l.judul}. Lihat ringkasan dan cara membahasnya di rumah.`,
      tujuan: { layar: "orangtua" },
    });
  }

  // ---- catatan pengamatan ----
  function simpanObs(isian) {
    const lokal = {
      id: `baru-${Date.now()}`,
      tgl: live ? tr("Baru saja") : HARI_DEMO.label,
      ...isian,
    };
    setCatatanBaru((l) => [lokal, ...l]);
    setLaci(null);
    toast(isian.bk ? tr("Catatan untuk {anak} tersimpan. {bk} diberi tahu.", { anak: isian.anak, bk: labelBk }) : tr("Catatan untuk {anak} tersimpan.", { anak: isian.anak }));

    if (!live || !apiAktif()) {
      if (isian.bk) {
        beriTahu({
          peran: "bk",
          ikon: "pena",
          nada: "p",
          judul: `Catatan pengamatan ${namaDepan(isian.anak)} perlu dibahas`,
          isi: isian.teks,
          tujuan: { layar: "kelas", aksi: { jenis: "gulir", id: "observasi" } },
        });
      }
      return;
    }

    apiBuatPengamatan({
      anak: isian.anak,
      student_id: cariAnak(isian.anak)?.studentId || null,
      teks: isian.teks,
      aspek: isian.aspek || [],
      membaik: Boolean(isian.membaik),
      bk: Boolean(isian.bk),
    })
      .then((res) => {
        const mapped = mapPengamatanApi([res])[0];
        if (!mapped) return;
        setCatatanBaru((l) => l.map((c) => (c.id === lokal.id ? mapped : c)));
        setCatatanServer((l) => [mapped, ...l.filter((c) => c.apiId !== mapped.apiId)]);
      })
      .catch(() => {
        toast(tr("Pengamatan belum tersimpan. Coba lagi."));
      });
  }

  const catatanTampil = semuaCatatan ? catatan : catatan.slice(0, 3);
  const dataBuddy = laci?.jenis === "buddy" ? belumBuddy.find((b) => b.anak === laci.nama) : null;

  // ---- rincian kelas: menu ringkas, isi dibuka lewat klik ----
  const menuRincian = [
    {
      id: "peta",
      ikon: "kelompok",
      judul: tr("Peta kelas"),
      ket: tr("{n} anak · {a} Perlu Perhatian Lebih · {b} Perlu Diperhatikan", { n: ringkasKelas.total, a: ringkasKelas.waspada, b: ringkasKelas.perhatian }),
    },
    {
      id: "buddy",
      d: IKON_PENDAMPING,
      judul: tr("Pendamping sebaya"),
      ket: belumBuddy.length
        ? tr("{n} pasangan · {m} anak menunggu", { n: pasangan.length, m: belumBuddy.length })
        : tr("{n} pasangan", { n: pasangan.length }),
      tanda: belumBuddy.length > 0,
    },
    ...(!live
      ? [{ id: "kesadaran", ikon: "buku", judul: tr("Kelas kesadaran"), ket: tr("{n} dari {m} sesi selesai", { n: sesiBeres, m: sesi.length }) }]
      : []),
    {
      id: "observasi",
      ikon: "pena",
      judul: tr("Catatan pengamatan"),
      ket: live
        ? catatanLoading
          ? tr("Memuat catatan…")
          : catatan.length
            ? tr("{n} catatan · terbaru {tanggal}", { n: catatan.length, tanggal: catatan[0].tgl })
            : tr("Belum ada catatan")
        : catatan.length
          ? tr("{n} catatan · terbaru {tanggal}", { n: catatan.length, tanggal: catatan[0].tgl })
          : tr("Belum ada catatan"),
    },
  ];
  const rincianAktif = menuRincian.find((m) => m.id === rincian) || null;

  function isiRincian(id) {
    if (id === "peta") {
      return (
        <>
          <Segmen label={tr("Saring anak menurut status")} pilihan={pilihanSaring} nilai={saring} onPilih={setSaring} style={{ alignSelf: "flex-start" }} />
          <div className="pklegenda">
            <span className="pkkode">
              {HEART.map((a) => (
                <span key={a.id}>
                  <b>{a.kode}</b>
                  {tr(a.nama)}
                </span>
              ))}
            </span>
            <span className="pkwarna">
              {URUT_LEGENDA.map((s) => (
                <span key={s}>
                  <i className={s} aria-hidden="true" />
                  {tr(metaStatus(s).label)}
                </span>
              ))}
            </span>
          </div>
          <ul className="pkgrid">
            {anakTampil.map((a) => {
              const kirim = terkirim[a.nama];
              return (
                <li key={a.nama}>
                  <button type="button" className={`pktile ${a.status}`} aria-label={labelUbin(a, kirim, namaLaporan)} onClick={() => klikAnak(a)}>
                    <span className="pkatas">
                      <span className={`pkav ${a.status}`}>{a.inisial}</span>
                      <span className="pknama">{a.nama}</span>
                      {namaLaporan && a.nama === namaLaporan && <Ikon nama="sebelah" size={15} className="pkpanah" />}
                    </span>
                    {a.heart ? (
                      <HurufHeart heart={a.heart} />
                    ) : kirim ? (
                      <span className={`pkchip${kirim.kasus ? " bahaya" : ""}`}>
                        <Ikon nama={kirim.kasus ? "peringatan" : "sukses"} size={13} />
                        {kirim.kasus ? tr("Laporan {kasus}", { kasus: kirim.kasus }) : tr("Terkirim")}
                      </span>
                    ) : (
                      <span className="pkchip ajak">
                        <Ikon nama="pena" size={13} />
                        {tr("Isi screening")}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      );
    }

    if (id === "buddy") {
      return (
        <>
          {belumBuddy.map((b) => {
            const anak = cariAnak(b.anak);
            return (
              <div key={b.anak} className="bdbelum">
                <span className={`pkav ${anak?.status}`} aria-hidden="true">
                  {anak?.inisial}
                </span>
                <div className="bdbelumteks">
                  <p>
                    <b>{b.anak}</b>
                    {tr(" belum punya teman pendamping ")}
                    <span className={`pill sm ${metaStatus(statusAlasan(b.alasan)).nada}`}>{tr(b.alasan)}</span>
                  </p>
                  <p className="mut">
                    {live
                      ? tr("Calon: {calon}.", { calon: b.calon.join(", ") })
                      : tr("Calon: {calon}. Paling lambat Jumat 13 Nov.", { calon: b.calon.join(", ") })}
                  </p>
                </div>
                <button type="button" className="btnp" onClick={() => bukaBuddy(b.anak)}>
                  <Ikon nama="tambah" size={16} />
                  {tr("Pilih pendamping")}
                </button>
              </div>
            );
          })}
          <ul className="bdgrid">
            {pasangan.map((p) => {
              const anak = cariAnak(p.anak);
              const buddy = cariAnak(p.buddy);
              return (
                <li key={p.anak} className={`bdpasang${p.baru ? " baru" : ""}`}>
                  <span className="bdnama">
                    <span className={`pkav ${anak?.status}`} aria-hidden="true">
                      {anak?.inisial}
                    </span>
                    <span className="bdorang">{p.anak}</span>
                    <Ikon d={IKON_PASANGAN} size={16} className="bdpanah" label={tr("ditemani")} />
                    <span className={`pkav ${buddy?.status}`} aria-hidden="true">
                      {buddy?.inisial}
                    </span>
                    <span className="bdorang">{p.buddy}</span>
                  </span>
                  <span className="bdmeta">
                    <span className={`pill sm ${metaStatus(statusAlasan(p.alasan)).nada}`}>{tr(p.alasan)}</span>
                    <span>{tr("sejak {tanggal}", { tanggal: p.sejak })}</span>
                    {p.baru && <span className="pill sm mid">{tr("Baru")}</span>}
                  </span>
                </li>
              );
            })}
          </ul>
          <p className="bdcatat">{tr("Pendamping menemani saat kerja kelompok dan istirahat, ditinjau bersama")} {labelBk} {tr("setelah 4 minggu.")}</p>
        </>
      );
    }

    if (id === "kesadaran") {
      return (
        <ol className="kzlist">
          {sesi.map((l, i) => (
            <li key={l.judul} className={`kzbaris ${l.tahap}`}>
              <span className={`kzno ${l.tahap}`} aria-hidden="true">
                {l.tahap === "done" ? <Ikon nama="centang" size={14} /> : i + 1}
              </span>
              <div className="kzisi">
                <p className="kzjudul">{tr(l.judul)}</p>
                <p className="kzaspek">
                  {l.keamanan ? tr("Keamanan diri, di luar HEART") : tr("HEART: {aspek}", { aspek: l.aspek.map((x) => tr(cariAspek(x)?.nama)).join(", ") })}
                </p>
                {l.tahap === "next" && (
                  <>
                    <p className="kzket">{tr(l.isi)}</p>
                    <div className="kzaksi">
                      <button type="button" className="abtn" onClick={() => toast(tr(PESAN_MATERI))}>
                        <Ikon nama="unduh" size={15} />
                        {tr("Unduh materi")}
                      </button>
                      <button type="button" className="abtn" onClick={() => selesaikanSesi(l, i + 1)}>
                        <Ikon nama="centang" size={15} />
                        {tr("Tandai selesai")}
                      </button>
                    </div>
                  </>
                )}
              </div>
              <span className={`pill sm ${PIL_TAHAP[l.tahap]}`}>{tr(l.waktu)}</span>
            </li>
          ))}
        </ol>
      );
    }
    // observasi
    return (
      <>
        <button type="button" className="abtn" style={{ alignSelf: "flex-start" }} onClick={() => bukaObs()}>
          <Ikon nama="tambah" size={16} warna="var(--sp-ungu)" />
          {tr("Tambah catatan")}
        </button>
        <ul className="oblist">
          {catatanTampil.map((n) => (
            <li key={n.id} className="obbaris">
              <span className="av" aria-hidden="true">
                {cariAnak(n.anak)?.inisial}
              </span>
              <div className="obisi">
                <p className="obkepala">
                  <b>{n.anak}</b>
                  {` · ${n.tgl}`}
                </p>
                <p className="obteks">{n.teks}</p>
                <p className="obtag">
                  {n.aspek.map((x) => (
                    <span key={x} className="pill sm gray">
                      {cariAspek(x)?.nama}
                    </span>
                  ))}
                  {n.membaik && <span className="pill sm ok">{tr("Membaik")}</span>}
                  {n.bk && <span className="pill sm mid">{tr("Dibahas dengan Guru BK")}</span>}
                </p>
              </div>
            </li>
          ))}
        </ul>
        {catatan.length > 3 && (
          <button type="button" className="obsemua" aria-expanded={semuaCatatan} onClick={() => setSemuaCatatan((v) => !v)}>
            {semuaCatatan ? tr("Tampilkan 3 terbaru") : tr("Tampilkan semua ({n})", { n: catatan.length })}
          </button>
        )}
        <p className="obprivasi">
          <Ikon nama="gembok" size={14} />
          {tr("Hanya untuk Anda, Guru BK, dan Kepala Sekolah. Orang tua menerima ringkasan dari Guru BK.")}
        </p>
      </>
    );
  }
  return (
    <div className={`isi ${css.layar}`}>
      <AlurBar alur="cegah" aktif="checklist" />

      <section className="titlerow">
        <div>
          <p className="eyebrow">{tr("Kelas {kelas} · {n} anak", { kelas: kodeKelas, n: ringkasKelas.total })}</p>
          <h1 className="h1">{tr(salam)}, {namaTampil}</h1>
          <p className="lead">{tr("Mulai dari yang perlu segera, lalu centang checklist Anda.")}</p>
        </div>
        <div className="tbtns">
          <button type="button" className="ghost" onClick={() => bukaObs()}>
            <Ikon nama="pena" size={17} />
            {tr("Catat pengamatan")}
          </button>
          {belumDiisi.length > 0 && (
            <button type="button" className="btnp" onClick={() => bukaIsi(belumDiisi[0])}>
              <Ikon nama="skrining" size={17} />
              {tr("Isi screening ({n} anak)", { n: belumDiisi.length })}
            </button>
          )}
        </div>
      </section>

      {banyakKelas && (
        <div className="rkpilih" role="group" aria-label={tr("Pilih kelas")}>
          {daftarKelas.map((k) => (
            <button
              key={k.kelas}
              type="button"
              className={`rkchip${k.kelas === kodeKelas ? " on" : ""}`}
              aria-pressed={k.kelas === kodeKelas}
              onClick={() => gantiKelas(k.kelas)}
            >
              {k.kelas}
            </button>
          ))}
        </div>
      )}

      {/* ---------- 1. perlu segera ---------- */}
      <section className="card tcard" data-bagian="segera" aria-label={tr("Perlu segera")}>
        <KepalaKartu ikon="peringatan" nada="red" judul={tr("Perlu segera")} />
        <ul className="sglist">
          {kasusSaya.map((c) => (
            <li key={c.id} className="sgbaris">
              <span className="sgtitik" aria-hidden="true" />
              <div className="sgisi">
                <p className="sgjudul">{tr(c.judul)}</p>
                <p className="sgket">{tr("Batas waktu: {waktu}", { waktu: tr(c.waktu) })}</p>
              </div>
              <button type="button" className="btnp sgaksi" onClick={() => pindah("kasus", { jenis: "kasus", id: c.kasus })}>
                {tr("Buka kasus")}
              </button>
            </li>
          ))}
          {laporanSkrining.map((l) => (
            <li key={l.kasus} className="sgbaris">
              <span className="sgtitik" aria-hidden="true" />
              <div className="sgisi">
                <p className="sgjudul">{tr("Laporan {kasus}: tanda bahaya dari screening {nama}", { kasus: l.kasus, nama: namaDepan(l.nama) })}</p>
                <p className="sgket">{tr("Menunggu dicek")} {tr(labelBk)}.</p>
              </div>
              <button type="button" className="abtn sgaksi" onClick={() => pindah("kasus", { jenis: "kasus", id: l.kasus })}>
                {tr("Buka laporan")}
                <Ikon nama="kanan" size={15} />
              </button>
            </li>
          ))}
          {anakWaspada.length > 0 ? (
            <li className="sgbaris sganakbaris">
              <span className="sgtitik" aria-hidden="true" />
              <div className="sgisi">
                <p className="sgjudul">{tr("{n} anak berstatus Perlu Perhatian Lebih", { n: anakWaspada.length })}</p>
                <p className="sgket">{tr("Pantau tiap hari. Ketuk nama untuk melihat ringkasannya.")}</p>
              </div>
              <span className="sganakdaftar">
                {anakWaspada.map((a) => (
                  <button
                    key={a.nama}
                    type="button"
                    className="sganak"
                    aria-label={labelUbin(a, terkirim[a.nama], namaLaporan)}
                    onClick={() => klikAnak(a)} >
                    <span className={`pkav ${a.status}`} aria-hidden="true">
                      {a.inisial}
                    </span>
                    {namaDepan(a.nama)}
                  </button>
                ))}
              </span>
            </li>
          ) : (
            <li className="sgbaris">
              <span className="sgtitik" aria-hidden="true" />
              <div className="sgisi">
                <p className="sgjudul">{tr("Tidak ada yang mendesak dari kelas ini")}</p>
                <p className="sgket">{tr("Checklist dan hasil HEART kelas di bawah.")}</p>
              </div>
            </li>
          )}
        </ul>
      </section>

      {/* ---------- grafik kelas: hasil HEART dan kemajuan checklist ---------- */}
      <section className={`card tcard rkgrafik`} aria-label={tr("Kelas {kelas} sekarang", { kelas: kodeKelas })}>
        <div className="tophead">
          <KepalaKartu ikon="grafik" judul={tr("Kelas {kelas} sekarang", { kelas: kodeKelas })} />
          <button type="button" className="ghost sm" onClick={() => pindah("pemetaan")}>
            {tr("Lihat hasil HEART kelas")}
            <Ikon nama="kanan" size={16} />
          </button>
        </div>
        <div className="rkgrafikisi">
          <div className="rkgrafikitem">
            <Donat data={dataKelas} tengah={ringkasKelas.total} sub={tr("anak")} ukuran={124} tebal={15} />
            <Legenda data={dataKelas} kolom />
          </div>
          <div className="rkgrafikitem">
            <Cincin
              nilai={jumlahSelesai}
              dari={Math.max(1, butirSaya.length)}
              ukuran={124}
              tebal={13}
              sub={tr("checklist")}
              label={tr("{n} dari {m} butir checklist selesai", { n: jumlahSelesai, m: butirSaya.length })}
            />
            <span className="rkgrafikteks">
              <b>{tr("{n} dari {m} butir selesai", { n: jumlahSelesai, m: butirSaya.length })}</b>
              <span>{tr("Checklist dievaluasi bersama Guru BK tiap 4 minggu.")}</span>
            </span>
          </div>
        </div>
      </section>

      {/* ---------- 2. checklist ---------- */}
      <section className="card tcard" data-bagian="checklist" aria-label={tr("Checklist saya")}>
        <div className="tophead">
          <KepalaKartu ikon="ceklis" judul={tr("Checklist saya")} />
          <span className="ckkemajuan">
            <span className="ckbar" aria-hidden="true">
              <span style={{ width: `${Math.round((jumlahSelesai / butirSaya.length) * 100)}%` }} />
            </span>
            {tr("{n} dari {m} selesai", { n: jumlahSelesai, m: butirSaya.length })}
          </span>
        </div>
        {KELOMPOK_CHECKLIST.map((k) => {
          const daftar = kelompok[k.id];
          if (daftar.length === 0) return null;
          const terbuka = Boolean(grupTerbuka[k.id]);
          const idDaftar = `rk-ck-${k.id}`;
          return (
            <div key={k.id} className="ckgrup">
              <button
                type="button"
                className="ckkepala cktoggle"
                aria-expanded={terbuka}
                aria-controls={idDaftar}
                onClick={() => setGrupTerbuka((g) => ({ ...g, [k.id]: !g[k.id] }))}
              >
                <Ikon nama="turun" size={16} className="ckpanah" />
                {tr(k.label)}
                <span className="ckjml">{daftar.length}</span>
              </button>
              <ul className="cklist" id={idDaftar} hidden={!terbuka} aria-label={tr(k.label)}>
                {daftar.map((c) => (
                  <BarisChecklist
                    key={c.id}
                    butir={c}
                    selesai={Boolean(centang[c.id])}
                    aksi={aksiButir(c)}
                    onCentang={centangButir}
                    cariAnak={cariAnak}
                  />
                ))}
              </ul>
            </div>
          );
        })}
      </section>

      {/* ---------- 3. rincian kelas: menu, isi dibuka lewat klik ---------- */}
      <section className="rkrincian" aria-labelledby="rk-rincian-judul">
        <h2 className="rkjudul" id="rk-rincian-judul">
          {tr("Kelas {kelas}", { kelas: kodeKelas })}
        </h2>
        <ul className="rkmenu">
          {menuRincian.map((m) => {
            const aktif = m.id === rincian;
            return (
              <li key={m.id} data-bagian={m.id}>
                <button
                  type="button"
                  className={`rkubin${aktif ? " on" : ""}`}
                  aria-expanded={aktif}
                  aria-controls="rk-rincian-isi"
                  onClick={() => setRincian(aktif ? null : m.id)} >
                  <span className="tile p" aria-hidden="true">
                    <Ikon nama={m.ikon} d={m.d} size={19} />
                  </span>
                  <span className="rkteks">
                    <span className="rknama">
                      {m.judul}
                      {m.tanda && <span className="rktanda" aria-label={tr("perlu tindakan")} role="img" />}
                    </span>
                    <span className="rkket">{m.ket}</span>
                  </span>
                  <Ikon nama="turun" size={18} className="rkpanah" />
                </button>
              </li>
            );
          })}
        </ul>
        {rincianAktif && (
          <section className="card tcard" id="rk-rincian-isi" aria-label={rincianAktif.judul}>
            <KepalaKartu ikon={rincianAktif.ikon} d={rincianAktif.d} judul={rincianAktif.judul} as="h3" />
            {isiRincian(rincianAktif.id)}
          </section>
        )}
      </section>

      {laci?.jenis === "isi" && (
        <LaciSkrining
          anakIsi={laci.nama}
          pilihanAnak={belumDiisiAwal}
          jawaban={jawaban[laci.nama] || {}}
          terkirim={terkirim[laci.nama] || null}
          sudahDikirim={(n) => Boolean(terkirim[n])}
          onPilihAnak={(n) => bukaIsi(n)}
          onJawab={(idLangkah, i, j) => jawab(laci.nama, idLangkah, i, j)}
          onKirim={kirimSkrining}
          onTutup={tutupLaci}
          toast={toast}
          labelBk={labelBk}
          langkahList={langkahSkrining}
        />
      )}

      {laci?.jenis === "anak" && (
        <LaciRingkasan
          nama={laci.nama}
          anakData={cariAnak(laci.nama)}
          buddy={pasangan.find((p) => p.anak === laci.nama || p.buddy === laci.nama) || null}
          butir={butirSaya.filter((c) => c.anak === laci.nama)}
          centang={centang}
          catatan={catatan.find((n) => n.anak === laci.nama) || null}
          terkirim={terkirim[laci.nama] || null}
          perluBuddy={perluBuddy(laci.nama)}
          onIsi={() => bukaIsi(laci.nama)}
          onObs={() => bukaObs(laci.nama)}
          onBuddy={() => bukaBuddy(laci.nama)}
          onRaka={() => bukaLaporanAnak(cariAnak(laci.nama), "hasil")}
          onLaporan={() => bukaLaporanAnak(cariAnak(laci.nama), "hasil")}
          onTutup={tutupLaci}
          labelKelas={tr("Kelas {kelas} · {nama}", { kelas: kodeKelas, nama: namaTampil })}
          modeDemo={!live}
        />
      )}

      {dataBuddy && (
        <LaciBuddy
          data={dataBuddy}
          onTetapkan={(calon) => tetapkanBuddy(dataBuddy, calon)}
          onTutup={tutupLaci}
          cariAnakFn={cariAnak}
        />
      )}

      {laci?.jenis === "obs" && (
        <LaciObservasi
          anakAwal={laci.nama}
          daftarAnak={anakKelas.map((a) => a.nama)}
          tanggal={tanggalPanjang(kini)}
          onSimpan={simpanObs}
          onTutup={tutupLaci}
          labelBk={labelBk}
        />
      )}
    </div>
  );
}
