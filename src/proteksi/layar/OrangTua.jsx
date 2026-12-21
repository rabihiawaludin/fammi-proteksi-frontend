import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useProteksi } from "../konteks";
import GimSekolah from "../gim/GimSekolah";
import { lihat } from "../gim/gimAturan";
import { tombolGim } from "../gim/tombolGim";
import { Ikon } from "../komponen";
import { cariAspek, LAPORAN_RAKA } from "../bersama/heart";
import { PEMILIK } from "../bersama/tindakLanjut";
import dasar from "../proteksi.module.css";
import css from "./OrangTua.module.css";
import OrangTuaBeranda from "./OrangTuaBeranda";
import { DetailAspek, HasilHeart, PendampingRaka } from "./OrangTuaHeart";
import OrangTuaChecklist from "./OrangTuaChecklist";
import { LaporAman, Laporanku } from "./OrangTuaLaporan";
import OrangTuaAnak from "./OrangTuaAnak";
import OrangTuaScreening from "./OrangTuaScreening";
import { BilahKembali } from "./OrangTuaBagian";
import NavMelayang from "../bersama/NavMelayang";
import DialogVideo from "../bersama/DialogVideo";
import { apiAktif, apiBuatKasus, apiKirimKasusPesan, apiKirimScreening, apiSimpanPantau } from "../api/client";
import { mapLaporanDariApi, mapLaporanKeluargaDariApi } from "../api/mapData";
import { useFamilyHome } from "../api/useFamilyHome";
import { useHeartInstruments } from "../api/useHeartInstruments";
import MenuAkun from "../bersama/MenuAkun";
import { awalKecil, kelas, useFokusBerganti } from "./OrangTuaAlat";
import { JAWABAN_TINGKAT } from "./kasusData";
import {
  ANAK,
  ASPEK_UTAMA,
  JAM_LAPORAN_BARU,
  JUDUL_TAB,
  KODE_LACAK,
  PENGIRIM_BALASAN,
  PESAN_AWAL,
  TAB,
  TUGAS_RUMAH,
  TUGAS_SEKOLAH,
  TAB_IDS,
  LAMA_SCREENING,
  SCREENING_ORTU,
  laporanBaru as buatLaporan,
  rutinOrtu,
} from "./orangTuaData";
import { rutinRumah } from "./checklistRumah";
import { tr } from "../i18n/bahasa.js";
import SwitchBahasa from "../i18n/SwitchBahasa.jsx";

/** Video Fammi untuk orang tua: inti skrining HEART. */
const VIDEO_ORTU = "hDmkFaquRso";
/** Ponsel ini selalu milik Ibu Dewi, apa pun sudut pandang yang dipilih di header. */
const PERAN_PONSEL = "ortu";
const LAMA_TOAST = 3200;
/** Halaman turunan tab Hasil HEART: detail aspek dan daftar pendamping. */
const TURUNAN_HEART = ["aspek", "pendamping"];
/** Halaman yang memakai tab bawah. */
const HALAMAN_BERTAB = [...TAB_IDS, ...TURUNAN_HEART];
const WALI_DEMO = PEMILIK.walas.orang;
/** Halaman alur yang dibuka di atas tab dan kembali ke tab asal. */
const ALUR_PONSEL = ["lapor", "anak", "screening"];

/**
 * Orang tua & anak: aplikasi ponsel Ibu Dewi, ibu Raka Pratama kelas 2B (kanvas desain pemilik
 * produk 2026-11-11, versi ringkas HEART). Tampil seperti aplikasi sungguhan, tanpa bingkai ponsel
 * tiruan dan tanpa keterangan di luar layarnya (instruksi pemilik produk 2026-11-15): di ponsel
 * Android dan iPhone aplikasinya memenuhi layar (isi menggulir, tab bawah menempel dan menghormati
 * area aman); di layar lebar ia tampil sebagai kolom selebar ponsel di tengah.
 *
 * Beranda adalah menu (masukan pemilik produk 2026-11-25, "less is more"): Lapor Aman paling atas,
 * lalu yang dicek tiap hari, lalu yang dibuka sesekali; rincian ada di halaman masing-masing dan
 * bagian yang jarang dibaca dilipat. Tab bawah: Beranda, Checklist (tugas rumah yang dicentang Ibu
 * Dewi lewat konteks, plus kemajuan sekolah), Laporanku (KS-015, pesan sekolah, riwayat), dan Hasil
 * HEART (ringkasan, lima aspek, lalu halaman detail aspek dan halaman pendamping). Lapor Aman dan
 * mode cerita anak dibuka dari Beranda. Lonceng di kepala aplikasi membaca notifikasi
 * peran "ortu" dari konteks; aksi { jenis: "buka", id } (dari lonceng header atau layar lain)
 * membuka tab itu.
 *
 * Toast hidup di dalam ponsel, jadi toast bersama prototipe tidak dipakai di sini. Semua data contoh:
 * tidak ada suara, mikrofon, atau data yang dikirim ke mana pun.
 */
export default function OrangTua() {
  const {
    aksi,
    aksiSelesai,
    notifikasi,
    bacaNotifikasi,
    bacaSemua,
    beriTahu,
    centang,
    ubahCentang,
    buatLaporan: masukkanKeAntrean,
    checklistTambahan,
    checklistLive,
    pantauRaka,
    cekRaka,
    jawabPantauRaka,
    heartOrtu,
    selesaikanHeartOrtu,
    tutupPopupHeart,
    keluarga,
    kirimKeluarga,
    modeDemo,
    user,
    stafSekolah,
  } = useProteksi();
  const family = useFamilyHome({ enabled: !modeDemo });
  const namaWalas =
    (!modeDemo && stafSekolah?.find((s) => s.ui === "walas")?.nama) || WALI_DEMO;
  const namaBk =
    (!modeDemo && stafSekolah?.find((s) => s.ui === "bk")?.nama) || "Guru BK";
  // Formulir screening ortu. Versi Orangtua Remaja hanya teks bacaan ("Saya ..." diisi anaknya), bukan formulir.
  const instrumen = useHeartInstruments({
    versi: "ortu_4_10",
    usia: "7-10",
    enabled: !modeDemo && apiAktif(),
  });
  const [halaman, setHalaman] = useState("beranda");
  const [aspek, setAspek] = useState(ASPEK_UTAMA);
  const [asalAlur, setAsalAlur] = useState("beranda");
  const [kunjungan, setKunjungan] = useState(0);
  const [notifBuka, setNotifBuka] = useState(false);
  const [laporanBaru, setLaporanBaru] = useState([]);
  const [pesan, setPesan] = useState(() => (modeDemo ? PESAN_AWAL : []));
  const [pesanKasusId, setPesanKasusId] = useState(null);
  const [pantauLive, setPantauLive] = useState(null);
  const [cekLive, setCekLive] = useState({});
  const [toast, setToast] = useState(null);

  // Live: anak dari family/home. Prefer SD/TK (bukan remaja) bila orang tua punya lebih dari satu anak.
  const daftarAnak = family.data?.anak || user?.anak || [];
  const anakApi = useMemo(() => {
    const daftar = family.data?.anak || user?.anak || [];
    if (!daftar.length) return null;
    const sd = (k) => /TK|KB|^[1-4]([A-Z]|\b)/i.test(String(k || ""));
    return (
      daftar.find((a) => a.heart && sd(a.kelas)) ||
      daftar.find((a) => sd(a.kelas)) ||
      daftar.find((a) => a.heart) ||
      daftar[0]
    );
  }, [family.data?.anak, user?.anak]);
  const live = !modeDemo;
  const namaOrtu = live && user?.name ? user.name : tr("Ibu Dewi");
  const namaAnak = anakApi?.nama || ANAK.nama;
  const namaPendek = namaAnak.split(/\s+/).filter(Boolean)[0] || namaAnak;
  const kelasAnak = anakApi?.kelas || ANAK.kelas;
  const studentIdAnak = anakApi?.id || null;
  // Nama live buat UI gim: anak remaja (pasangan), ortu, anak muda yang di-checklist.
  // sebutOrtu dari keadaan gim (diisi setelah `gim` di bawah).
  const laporanHeart = useMemo(() => {
    if (!anakApi?.heart) {
      if (!live) return LAPORAN_RAKA;
      const nama = anakApi?.nama || "Anak";
      return {
        anak: {
          nama,
          kelas: anakApi?.kelas || "",
          inisial: nama
            .split(/\s+/)
            .filter(Boolean)
            .slice(0, 2)
            .map((k) => k[0])
            .join("")
            .toUpperCase(),
          ortu: null,
        },
        tanggal: "—",
        periode: null,
        ringkas: tr("Belum ada hasil screening HEART untuk {nama}.", { nama: nama.split(/\s+/)[0] || "anak" }),
        aspek: Object.fromEntries(
          Object.keys(LAPORAN_RAKA.aspek || {}).map((id) => [
            id,
            { skor: 0, status: "baik", indikator: [], pendukung: [], saran: [] },
          ]),
        ),
        dariApi: true,
      };
    }
    return mapLaporanDariApi(
      {
        id: anakApi.heart.id,
        periode: anakApi.heart.periode,
        diisi_at: anakApi.heart.diisi_at,
        status_ringkas: anakApi.heart.status_ringkas,
        label_ringkas: anakApi.heart.label_ringkas,
        arti_ringkas: anakApi.heart.arti_ringkas,
        skor: anakApi.heart.skor,
        aspek: anakApi.heart.aspek,
        siswa: { nama: anakApi.nama, kelas: anakApi.kelas },
      },
      live
        ? {
            anak: { nama: anakApi.nama, kelas: anakApi.kelas || "", inisial: "", ortu: null },
            tanggal: "—",
            aspek: {},
          }
        : LAPORAN_RAKA,
      { proseCadangan: !live },
    );
  }, [anakApi, live]);

  useEffect(() => {
    if (family.sumber !== "api" || !family.data?.kasus) return;
    const dariApi = family.data.kasus.map((k) => mapLaporanKeluargaDariApi(k));
    if (dariApi.length) setLaporanBaru(dariApi);
  }, [family.sumber, family.data]);

  useEffect(() => {
    if (family.sumber !== "api") return;
    if (anakApi?.screening_ortu?.sudah) selesaikanHeartOrtu();
  }, [family.sumber, anakApi?.screening_ortu?.sudah, selesaikanHeartOrtu]);

  // Cek mingguan + pesan kasus dari family/home.
  useEffect(() => {
    if (family.sumber !== "api" || !family.data) return;
    const sid = anakApi?.id;
    const row = (family.data.pantau || []).find((p) => Number(p.student_id) === Number(sid));
    setPantauLive(row?.aspek || {});

    const pesanApi = family.data.pesan || [];
    if (pesanApi.length) {
      setPesan(
        pesanApi.map((m) => ({
          saya: Boolean(m.saya),
          dari: m.oleh,
          teks: m.teks,
          id: m.id,
          kasus_id: m.kasus_id,
        })),
      );
      setPesanKasusId(pesanApi[pesanApi.length - 1]?.kasus_id || null);
    } else {
      setPesan([]);
      const aktif = (family.data.kasus || []).find((k) => k.tahap !== "selesai");
      setPesanKasusId(aktif?.id || null);
    }
  }, [family.sumber, family.data, anakApi?.id]);

  // Gim Sekolah Proteksi versi orang tua (profil "ortu"): tambahan, dibuka dari kartu paling bawah
  // Beranda. Lapor Aman memberi rekognisi, keping, dan XP (lihat gim/gimAturan.js).
  // Satu keluarga dengan Kirana: dunia gim bersama di konteks prototipe, pemain "ortu" di sini.
  const gim = lihat(keluarga, "ortu");
  const kirimGim = useCallback((a) => kirimKeluarga({ ...a, oleh: "ortu" }), [kirimKeluarga]);
  const namaLiveGim = live
    ? {
        // Nama anak di aplikasi ortu (bukan persona demo Kirana).
        anak: namaPendek || "anak",
        ortu: namaOrtu,
        anakMuda: namaPendek || "anak",
        sebut: gim?.sebutOrtu || undefined,
      }
    : null;
  const [gimBuka, setGimBuka] = useState(false);
  // Dialog skrining terkunci. Cek mingguan (perkembangan Raka) hidup di konteks prototipe supaya
  // ikut terbaca di Laporan anak sisi sekolah.
  const [infoSkrining, setInfoSkrining] = useState(false);

  const ponselRef = useRef(null);
  const gulirRef = useRef(null);
  const loncengRef = useRef(null);
  const timerRef = useRef(null);
  const nomorToastRef = useRef(0);

  // Setiap perpindahan halaman (termasuk membuka tab yang sama lagi) memindah fokus ke judulnya.
  useFokusBerganti(ponselRef, kunjungan, "[data-fokus]");

  // Toast milik ponsel: tampil sebentar di atas tab bawah, pesan baru menggantikan yang lama.
  const tampilkanToast = useCallback((teks) => {
    window.clearTimeout(timerRef.current);
    nomorToastRef.current += 1;
    setToast({ teks, n: nomorToastRef.current });
    timerRef.current = window.setTimeout(() => setToast(null), LAMA_TOAST);
  }, []);
  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  const keAtas = useCallback(() => {
    if (gulirRef.current) gulirRef.current.scrollTop = 0;
  }, []);

  /** Pindah halaman ponsel dan mulai dari atas. */
  const buka = useCallback(
    (id) => {
      setNotifBuka(false);
      setHalaman(id);
      setKunjungan((k) => k + 1);
      keAtas();
    },
    [keAtas],
  );

  /** Lapor Aman ("lapor"), mode cerita anak ("anak"), dan Screening HEART ("screening"); tombol kembalinya pulang ke tab asal. */
  const mulaiAlur = useCallback(
    (id) => {
      setAsalAlur(TURUNAN_HEART.includes(halaman) ? "heart" : TAB_IDS.includes(halaman) ? halaman : "beranda");
      buka(id);
    },
    [buka, halaman],
  );

  /** Buka tab ("beranda", "heart", "checklist", "laporanku") atau alur ("lapor", "anak", "screening"). */
  const bukaTab = useCallback(
    (id) => {
      if (TAB_IDS.includes(id)) buka(id);
      else if (ALUR_PONSEL.includes(id)) mulaiAlur(id);
    },
    [buka, mulaiAlur],
  );

  function bukaAspek(id) {
    setAspek(id);
    buka("aspek");
  }

  function pilihAspek(id) {
    setAspek(id);
    keAtas();
  }

  // Permintaan dari lonceng header atau layar lain: { jenis: "buka", id }. Jenis lain bukan milik
  // layar ini (mis. "gulir" ditangani akar prototipe), jadi dibiarkan. Mengubah state di efek di
  // sini disengaja: permintaannya sekali pakai dan datang dari luar layar.
  useEffect(() => {
    if (aksi?.jenis !== "buka") return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    bukaTab(aksi.id);
    aksiSelesai();
  }, [aksi, aksiSelesai, bukaTab]);

  // ---------- lonceng ----------
  const milikSaya = notifikasi.filter((n) => n.peran === PERAN_PONSEL);
  const belumDibaca = milikSaya.filter((n) => !n.dibaca).length;

  function tutupNotif() {
    setNotifBuka(false);
    loncengRef.current?.focus();
  }

  function bukaNotif(n) {
    bacaNotifikasi(n.id);
    const tujuan = n.tujuan;
    if (tujuan?.layar === "orangtua" && tujuan.aksi?.jenis === "buka") bukaTab(tujuan.aksi.id);
    else tutupNotif();
  }

  // ---------- checklist ----------
  function centangTugas(butir, selesai) {
    // Live: kirim butir lengkap supaya tahap saran (belum punya apiId) ikut upsert ke API.
    ubahCentang(butir.id, selesai, {
      ...butir,
      studentId: butir.studentId ?? butir.student_id ?? studentIdAnak,
      anak: butir.anak || namaAnak,
      oleh: butir.oleh || "ortu",
    });
    if (!selesai) {
      tampilkanToast(tr("Tanda selesai dibatalkan."));
      return;
    }
    // Checklist = misi personal Ibu di gim Sekolah Proteksi: centang pertama tiap minggu memberi keping.
    const sisa = rutin.filter((b) => b.id !== butir.id && !centang[b.id]).length;
    kirimGim({ jenis: "pribadiSelesai", id: butir.id, aspek: butir.aspek, sisa });
    tampilkanToast(
      sisa === 0 && !gim.bonusPribadi
        ? tr("Semua checklist selesai. Bonus +5 keping di Sekolah PROTEKSI.")
        : tr("Tercatat. {nama} ikut diberi tahu.", { nama: namaWalas }),
    );
    beriTahu({
      peran: "walas",
      ikon: "sukses",
      nada: "ok",
      judul: `${namaOrtu} menyelesaikan checklist rumah`,
      isi: butir.judul,
      tujuan: { layar: "anak", aksi: { jenis: "gulir", id: "tindak", studentId: studentIdAnak, nama: namaAnak } },
    });
  }


  // ---------- laporan ----------
  /**
   * Laporan baru selalu mulai di Triage; Guru BK (dan Kepala Sekolah bila Darurat) diberi tahu.
   * Orang tua melihat kode lacak; sekolah menerima laporan yang sama sebagai kasus di antrean triage
   * layar Kasus (nomornya dibagi konteks). `jenis` dan `anak` dari isian Lapor Aman.
   */
  async function kirimLaporan({
    judul,
    jenis,
    anak,
    tingkat,
    sumber,
    tanpaNama = false,
    judulNotif,
    isiNotif,
    peran,
    cerita = "",
    tempat = "Sekolah",
    kapan = "Hari ini",
    tanggal = null,
  }) {
    const namaSiswa = anak === "Anak lain" ? "" : namaAnak;
    const uraianCerita = cerita?.trim()
      ? cerita.trim()
      : `${judul}. Dikirim lewat ${sumber}${tanpaNama ? ", tanpa nama pelapor" : ""}.`;
    const kejadianAt =
      tanggal && /^\d{4}-\d{2}-\d{2}$/.test(tanggal) ? `${tanggal}T08:00:00` : undefined;

    // Mode aplikasi: kirim ke API; tetap tampil di Laporanku.
    if (apiAktif() && !modeDemo) {
      try {
        const tingkatUsulan = tingkat || "Sedang";
        const res = await apiBuatKasus({
          topik: jenis || judul,
          uraian: uraianCerita,
          lokasi: tempat || "Sekolah",
          kejadian_at: kejadianAt,
          siswa_id: anakApi?.id || null,
          siswa_nama: namaSiswa || null,
          siswa_kelas: kelasAnak,
          tingkat_usulan: tingkatUsulan,
          cek_awal: { jawaban: JAWABAN_TINGKAT[tingkatUsulan] || JAWABAN_TINGKAT.Sedang },
          kanal: sumber === "mode cerita anak" ? "cerita_anak" : "lapor_aman",
          anonim: Boolean(tanpaNama),
        });
        const laporan = mapLaporanKeluargaDariApi({
          ...res,
          topik: judul,
          tingkat_usulan: tingkatUsulan || res.tingkat_usulan,
        });
        setLaporanBaru((d) => [laporan, ...d]);
        if (sumber !== "mode cerita anak") kirimGim({ jenis: "laporTerkirim" });
        if (typeof family.muatUlang === "function") family.muatUlang({ diam: true });
        tampilkanToast(tr("Terkirim. Kode {kode}", { kode: laporan.kode }));
        return laporan;
      } catch (err) {
        tampilkanToast(err.message || tr("Gagal kirim laporan"));
        throw err;
      }
    }

    // Cadangan / mode demo.
    const kode = KODE_LACAK[laporanBaru.length] || `LA-${7101 + laporanBaru.length}`;
    const laporan = buatLaporan({ kode, judul, tingkat, sumber, jam: JAM_LAPORAN_BARU });
    setLaporanBaru((d) => [laporan, ...d]);
    const idKasus = masukkanKeAntrean({
      lapor: {
        jenis: jenis || judul,
        nama: namaSiswa,
        kelas: kelasAnak,
        lokasi: tempat || "Sekolah",
        kapan: kapan || "Hari ini",
        cerita: `${uraianCerita} Kode lacak ${kode}${tanpaNama ? ", tanpa nama pelapor" : ""}.`,
        jawaban: JAWABAN_TINGKAT[tingkat] || JAWABAN_TINGKAT.Rendah,
      },
      sumber:
        sumber === "mode cerita anak"
          ? `${namaAnak} lewat mode cerita anak · aplikasi orang tua`
          : tanpaNama
            ? tr("Orang tua tanpa nama · Lapor Aman")
            : `${namaOrtu} (orang tua) · Lapor Aman`,
    });
    if (sumber !== "mode cerita anak") kirimGim({ jenis: "laporTerkirim" });
    const penerima = peran || "bk";
    beriTahu({
      peran: tingkat === "Darurat" ? [...new Set([...[penerima].flat(), "kepsek"])] : penerima,
      ikon: "peringatan",
      nada: "red",
      judul: judulNotif || `Laporan ${sumber} ${kode} · ${tingkat}`,
      isi: isiNotif || `${judul}. Dari orang tua${tanpaNama ? ", tanpa nama" : ""}. Menunggu dicek.`,
      tujuan: { layar: "kasus", aksi: { jenis: "kasus", id: idKasus } },
    });
    return laporan;
  }

  function kirimCeritaAnak({ kejadian, orang }) {
    if (!orang.peran) return null;
    return kirimLaporan({
      judul: `Cerita ${namaAnak}: ${awalKecil(kejadian.label)}`,
      jenis: `Cerita anak: ${awalKecil(kejadian.label)}`,
      anak: namaAnak,
      tingkat: kejadian.tingkat,
      sumber: "mode cerita anak",
      peran: orang.peran,
      judulNotif: `Cerita anak lewat aplikasi orang tua · ${kejadian.tingkat}`,
      isiNotif: `${namaAnak}: "${tr(kejadian.label)}". Ingin bercerita ke ${orang.sapaan}. Menunggu dicek.`,
    });
  }

  /** Screening HEART dari orang tua: kirim ke API bila instrumen punya apiId. */
  async function kirimScreening(hasil) {
    const butir = hasil?.butir || instrumen.butir || [];
    const jawabanMap = hasil?.jawaban || {};
    const jawabanApi = butir
      .filter((b) => b.apiId)
      .map((b) => ({ heart_item_id: b.apiId, skor: Number(jawabanMap[b.id] ?? 0) }));

    if (apiAktif() && !modeDemo && anakApi?.id && jawabanApi.length) {
      try {
        await apiKirimScreening({
          student_id: anakApi.id,
          versi: "ortu_4_10",
          kelompok_usia: "7-10",
          jawaban: jawabanApi,
        });
        selesaikanHeartOrtu();
        if (typeof family.muatUlang === "function") family.muatUlang();
        tampilkanToast(tr("Screening tersimpan."));
        return;
      } catch (err) {
        if (err.status === 409) {
          selesaikanHeartOrtu();
          tampilkanToast(tr("Screening sudah tersimpan sebelumnya."));
          return;
        }
        tampilkanToast(err.message || tr("Gagal menyimpan screening"));
        return;
      }
    }

    selesaikanHeartOrtu();
    const n = butir.length || SCREENING_ORTU.length;
    beriTahu({
      peran: ["walas", "bk"],
      ikon: "hati",
      nada: "p",
      judul: `${namaOrtu} mengisi Screening HEART ${namaAnak.split(/\s+/)[0]}`,
      isi: `${n} pernyataan terjawab. Hasil sementara bisa dibaca di aplikasi.`,
      tujuan: { layar: "anak", aksi: { jenis: "gulir", id: "hasil" } },
    });
    tampilkanToast(tr("Screening tersimpan."));
  }

  function jawabPantau(idAspek, jawaban, catatan = "") {
    const teksCatatan = String(catatan || "").trim();
    if (live && apiAktif() && studentIdAnak) {
      apiSimpanPantau({
        student_id: studentIdAnak,
        aspek: idAspek,
        jawaban,
        ...(teksCatatan ? { catatan: teksCatatan } : {}),
      })
        .then((res) => {
          setPantauLive((p) => ({ ...(p || {}), [idAspek]: res.riwayat || [] }));
          setCekLive((c) => ({ ...c, [idAspek]: true }));
          tampilkanToast(tr("Tercatat. {walas} dan {bk} ikut melihat perkembangannya.", { walas: namaWalas, bk: namaBk }));
        })
        .catch((err) => tampilkanToast(err.message || tr("Gagal menyimpan cek mingguan")));
      return;
    }
    jawabPantauRaka(idAspek, jawaban);
    tampilkanToast(tr("Tercatat. {walas} dan {bk} ikut melihat perkembangannya.", { walas: namaWalas, bk: namaBk }));
    beriTahu({
      peran: "walas",
      ikon: "grafik",
      nada: "p",
      judul: `${namaOrtu} mengisi cek mingguan ${namaPendek}`,
      isi: teksCatatan || "Grafik perkembangan sesudah screening diperbarui.",
      tujuan: { layar: "anak", aksi: { jenis: "gulir", id: "hasil", studentId: studentIdAnak, nama: namaAnak } },
    });
  }

  // Tugas rumah dan sekolah: live saring per student_id/nama; demo tambah butir konteks.
  const tambahanRaka = checklistTambahan.filter((c) => c.anak === namaAnak || c.anak === ANAK.nama);
  // Live: hanya checklist anak dari API (kosong = belum ada butir). Demo: TUGAS_RUMAH Raka.
  const dariApiChecklist = live
    ? (checklistLive || []).filter((c) => {
        const sid = c.studentId ?? c.student_id;
        if (sid != null && studentIdAnak != null) return Number(sid) === Number(studentIdAnak);
        return !c.anak || c.anak === namaAnak;
      })
    : null;
  const tugasRumah = live
    ? dariApiChecklist.filter((c) => c.oleh === "ortu")
    : [...TUGAS_RUMAH, ...tambahanRaka.filter((c) => c.oleh === "ortu")];
  const tugasSekolah = live
    ? dariApiChecklist.filter((c) => c.oleh !== "ortu")
    : [...TUGAS_SEKOLAH, ...tambahanRaka.filter((c) => c.oleh !== "ortu")];
  // Live: jangan gabung PERTAHANKAN contoh Raka; hanya butir API + ritme.
  const rutin = live ? rutinRumah(laporanHeart, tugasRumah) : rutinOrtu(tugasRumah);
  const pantau = live ? pantauLive || {} : pantauRaka;
  const sudahCek = live ? cekLive : cekRaka;

  function keluarAlur(pesanToast) {
    buka(asalAlur);
    if (pesanToast) tampilkanToast(pesanToast);
  }

  function balasPesan(teks) {
    if (live && apiAktif() && pesanKasusId) {
      apiKirimKasusPesan(pesanKasusId, teks)
        .then((m) => {
          setPesan((d) => [
            ...d,
            {
              saya: true,
              dari: m.oleh || PENGIRIM_BALASAN,
              teks: m.teks,
              id: m.id,
              kasus_id: m.kasus_id,
            },
          ]);
          tampilkanToast(tr("Balasan terkirim ke {nama}.", { nama: namaBk }));
        })
        .catch((err) => tampilkanToast(err.message || tr("Gagal mengirim balasan")));
      return;
    }
    setPesan((d) => [...d, { saya: true, dari: PENGIRIM_BALASAN, teks }]);
    tampilkanToast(tr("Balasan terkirim ke {nama}.", { nama: namaBk }));
  }

  const bertab = HALAMAN_BERTAB.includes(halaman);
  const tabAktif = TURUNAN_HEART.includes(halaman) ? "heart" : halaman;

  return (
    <div className={css.layar}>
      <h1 className="sr" data-judul-layar>
        {tr("Aplikasi orang tua")}
      </h1>
      <div className="hp-panggung">
        <section ref={ponselRef} className="hp-phone" aria-label={tr("Aplikasi orang tua")}>
          <div className="hp-bg" aria-hidden="true" />
          <div ref={gulirRef} className={kelas("hp-scr", bertab && "hp-bertab")}>
            {TAB_IDS.includes(halaman) && (
              <BilahAtas
                halaman={halaman}
                belumDibaca={belumDibaca}
                notifBuka={notifBuka}
                loncengRef={loncengRef}
                onLonceng={() => setNotifBuka(!notifBuka)}
                namaOrtu={namaOrtu}
                namaAnak={namaAnak}
                namaPendek={namaPendek}
                kelasAnak={kelasAnak}
                bisaKeluar={!modeDemo}
                username={user?.username}
              />
            )}

            {halaman === "beranda" && (
              <OrangTuaBeranda
                centang={centang}
                onCentang={centangTugas}
                laporanBaru={laporanBaru}
                onBukaTab={bukaTab}
                onLapor={() => mulaiAlur("lapor")}
                onCeritaAnak={() => mulaiAlur("anak")}
                onScreening={() => mulaiAlur("screening")}
                rutin={rutin}
                heartSelesai={heartOrtu.selesai}
                gim={gim}
                onBukaGim={() => setGimBuka("peta")}
                namaAnak={namaAnak}
                namaLiveGim={namaLiveGim}
                laporanHeart={laporanHeart}
                live={live}
                memuat={live && family.loading}
                sebut={live ? gim?.sebutOrtu || "" : "Ibu"}
              />
            )}
            {halaman === "heart" && (
              <HasilHeart
                onBukaAspek={bukaAspek}
                onBukaPendamping={() => buka("pendamping")}
                onInfoSkrining={() => setInfoSkrining(true)}
                onScreening={() => mulaiAlur("screening")}
                onKabar={tampilkanToast}
                heartSelesai={heartOrtu.selesai || Boolean(anakApi?.heart)}
                laporan={laporanHeart}
                live={live}
              />
            )}
            {halaman === "aspek" && (
              <>
                <BilahKembali judul={cariAspek(aspek)?.nama || tr("Hasil HEART")} onKembali={() => buka("heart")} />
                <DetailAspek
                  aspekId={aspek}
                  onPilihAspek={pilihAspek}
                  centang={centang}
                  onCentang={centangTugas}
                  pantau={pantau}
                  sudahCek={sudahCek}
                  onJawabPantau={jawabPantau}
                  tugasRumah={tugasRumah}
                  tugasSekolah={tugasSekolah}
                  laporan={laporanHeart}
                  saranInstrumen={laporanHeart.aspek?.[aspek]?.langkah || null}
                />
              </>
            )}
            {halaman === "pendamping" && (
              <>
                <BilahKembali judul={tr("Yang mendampingi {nama}", { nama: namaPendek })} onKembali={() => buka("heart")} />
                {live ? (
                  <div className="hp-pad">
                    <section className="hp-card" aria-label={tr("Yang mendampingi {nama}", { nama: namaPendek })}>
                      <p className="hp-cd">
                        {tr("Peta dukungan dari sekolah belum terbuka di aplikasi orang tua. Cek hasil HEART atau tanya wali kelas lewat laporan bila perlu.")}
                      </p>
                    </section>
                  </div>
                ) : (
                  <PendampingRaka namaAnak={namaAnak} />
                )}
              </>
            )}
            {halaman === "checklist" && (
              <OrangTuaChecklist
                gim={gim}
                onDunia={() => setGimBuka("misi")}
                centang={centang}
                onCentang={centangTugas}
                onBukaAspek={bukaAspek}
                pantau={pantau}
                sudahCek={sudahCek}
                onJawabPantau={jawabPantau}
                rutin={live ? tugasRumah : rutin}
                tugasSekolah={tugasSekolah}
                namaAnak={namaAnak}
                laporan={laporanHeart}
              />
            )}
            {halaman === "laporanku" && (
              <Laporanku
                laporanBaru={laporanBaru}
                pesan={pesan}
                onBalas={balasPesan}
                onLapor={() => mulaiAlur("lapor")}
                tampilkanToast={tampilkanToast}
                live={live}
                memuat={live && family.loading && laporanBaru.length === 0}
                namaAnak={namaAnak}
                bisaPesan={Boolean(pesanKasusId)}
                kodePesan={
                  laporanBaru.find((l) => Number(l.apiId) === Number(pesanKasusId))?.kode ||
                  family.data?.kasus?.find((k) => Number(k.id) === Number(pesanKasusId))?.kode ||
                  null
                }
              />
            )}
            {/* key: setiap kali dibuka, alur mulai lagi dari langkah pertama dengan isian kosong. */}
            {halaman === "lapor" && (
              <LaporAman
                key={kunjungan}
                onKeluar={() => keluarAlur()}
                onKirim={kirimLaporan}
                onBukaTab={bukaTab}
                tampilkanToast={tampilkanToast}
                keAtas={keAtas}
                namaOrtu={namaOrtu}
                sebut={live ? gim?.sebutOrtu || "Anda" : "Ibu"}
                pilihanAnak={
                  daftarAnak.length
                    ? daftarAnak.map((a) => (a.nama || "").split(/\s+/).filter(Boolean)[0] || a.nama)
                    : undefined
                }
                anakAwal={namaPendek}
              />
            )}
            {halaman === "screening" && (
              <OrangTuaScreening
                key={kunjungan}
                onSelesai={kirimScreening}
                onLihatHasil={() => buka("heart")}
                onKeluar={() => keluarAlur()}
                keAtas={keAtas}
                butir={instrumen.butir}
                loading={instrumen.loading}
                namaOrtu={namaOrtu}
                namaAnak={namaAnak}
              />
            )}
            {halaman === "anak" && (
              <OrangTuaAnak
                key={kunjungan}
                onKirim={kirimCeritaAnak}
                onKeluar={keluarAlur}
                tampilkanToast={tampilkanToast}
                keAtas={keAtas}
                namaAnak={namaPendek}
              />
            )}
          </div>

          {bertab && <NavMelayang tab={TAB} aktif={tabAktif} onPilih={buka} tengah={tombolGim(gim, () => setGimBuka("peta"))} />}

          {gimBuka && (
            <GimSekolah
              state={gim}
              kirim={kirimGim}
              tabAwal={gimBuka}
              pasangan={lihat(keluarga, "remaja")}
              pribadi={rutin.map((b) => ({ id: b.id, judul: b.judul, aspek: b.aspek, selesai: Boolean(centang[b.id]) }))}
              onPribadi={(id) => {
                const butir = rutin.find((b) => b.id === id);
                if (butir) centangTugas(butir, !centang[id]);
              }}
              guruBk={namaBk}
              namaLive={namaLiveGim}
              modeDemo={modeDemo}
              sekolahAwalId={user?.school_id || null}
              sudahScreening={modeDemo ? true : Boolean(heartOrtu.selesai || anakApi?.heart || anakApi?.screening_ortu?.sudah)}
              onTutup={() => setGimBuka(false)}
              onLapor={() => {
                setGimBuka(false);
                mulaiAlur("lapor");
              }}
            />
          )}

          {infoSkrining && (
            <DialogVideo
              judul={tr("Screening {nama} sudah diisi", { nama: namaPendek })}
              isi={tr("Screening berikutnya dibuka tim Fammi. Sekarang, baca hasilnya dan praktikkan sarannya.")}
              idVideo={VIDEO_ORTU}
              labelVideo={tr("Video Fammi: apa itu screening HEART")}
              aksi={tr("Baca saran untuk {nama}", { nama: namaPendek })}
              onAksi={() => {
                setInfoSkrining(false);
                bukaAspek(ASPEK_UTAMA);
              }}
              onTutup={() => setInfoSkrining(false)}
            />
          )}

          {/* Ajakan Screening HEART saat aplikasi dibuka, selama orang tua belum mengisinya. */}
          {heartOrtu.popup && !heartOrtu.selesai && halaman === "beranda" && !notifBuka && (
            <DialogVideo
              ikon="hati"
              judul={tr("Isi Screening HEART {nama}", { nama: namaPendek })}
              isi={tr("{n} pernyataan, {lama}. Hasilnya membantu Ibu dan sekolah mendampingi {nama}.", {
                n: instrumen.butir.length || SCREENING_ORTU.length,
                lama: tr(LAMA_SCREENING),
                nama: namaPendek,
              })}
              aksi="Mulai screening"
              onAksi={() => {
                tutupPopupHeart();
                mulaiAlur("screening");
              }}
              kedua={{ label: tr("Nanti saja"), onClick: tutupPopupHeart }}
              onTutup={tutupPopupHeart}
            />
          )}

          {notifBuka && (
            <PanelNotifikasi
              daftar={milikSaya}
              belumDibaca={belumDibaca}
              onBuka={bukaNotif}
              onBacaSemua={() => bacaSemua(PERAN_PONSEL)}
              onTutup={tutupNotif}
            />
          )}

          {/* Wadah status selalu ada supaya pesan baru dibacakan pembaca layar. */}
          <div className={kelas("hp-toastwadah", !bertab && "hp-tanpatab")} role="status">
            {toast && (
              <div key={toast.n} className={`hp-toast ${dasar.toastMasuk}`}>
                <Ikon nama="sukses" size={18} warna="var(--sp-toast-ikon)" />
                <span>{tr(toast.teks)}</span>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

/** Kepala aplikasi di halaman bertab: sapaan atau judul tab, lonceng, dan menu akun (mode app). */
function BilahAtas({ halaman, belumDibaca, notifBuka, loncengRef, onLonceng, namaOrtu, namaAnak, namaPendek, kelasAnak, bisaKeluar, username }) {
  const beranda = halaman === "beranda";
  const inisial = (namaOrtu || "D").replace(/^Ibu\s+/i, "").charAt(0).toUpperCase() || "D";
  const judul =
    halaman === "beranda"
      ? tr("Halo, {nama}", { nama: namaOrtu })
      : halaman === "heart"
        ? tr("Hasil HEART {nama}", { nama: namaPendek || "anak" })
        : halaman === "checklist"
          ? tr("Checklist {nama}", { nama: namaPendek || "anak" })
          : tr(JUDUL_TAB[halaman]);
  return (
    <header className={kelas("hp-appbar", beranda && "hp-appberanda")}>
      <div className="hp-fleks">
        {beranda ? (
          <p className="hp-appsub">
            {tr("Sekolah Proteksi ·")} {namaAnak}{tr(", kelas")} {kelasAnak}
          </p>
        ) : null}
        <h2 className="hp-appjudul" tabIndex={-1} data-fokus>
          {judul}
        </h2>
      </div>
      <div className="hp-kanan">
        <button
          ref={loncengRef}
          type="button"
          className="hp-lonceng"
          aria-expanded={notifBuka}
          aria-controls={notifBuka ? "hp-notif" : undefined}
          aria-label={
            belumDibaca
              ? tr("Notifikasi {nama}, {n} belum dibaca", { nama: namaOrtu, n: belumDibaca })
              : tr("Notifikasi {nama}", { nama: namaOrtu })
          }
          onClick={onLonceng}
        >
          <Ikon nama="lonceng" size={22} />
          {belumDibaca > 0 && (
            <span className="hp-lencana" aria-hidden="true">
              {belumDibaca}
            </span>
          )}
        </button>
        <SwitchBahasa />
        {bisaKeluar ? <MenuAkun inisial={inisial} username={username} /> : null}
      </div>
    </header>
  );
}

const BISA_FOKUS = "button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex='-1'])";

/**
 * Panel notifikasi di dalam ponsel (dialog). Fokus masuk ke panel, Tab berputar di dalamnya, Escape
 * dan ketukan di luar panel menutup lalu mengembalikan fokus ke lonceng.
 */
function PanelNotifikasi({ daftar, belumDibaca, onBuka, onBacaSemua, onTutup }) {
  const panelRef = useRef(null);

  useEffect(() => {
    panelRef.current?.focus({ preventScroll: true });
  }, []);

  function saatTombol(e) {
    if (e.key === "Escape") {
      e.stopPropagation();
      onTutup();
      return;
    }
    if (e.key !== "Tab" || !panelRef.current) return;
    const semua = [...panelRef.current.querySelectorAll(BISA_FOKUS)];
    if (semua.length === 0) return;
    const pertama = semua[0];
    const terakhir = semua[semua.length - 1];
    if (e.shiftKey && (document.activeElement === pertama || document.activeElement === panelRef.current)) {
      e.preventDefault();
      terakhir.focus();
    } else if (!e.shiftKey && document.activeElement === terakhir) {
      e.preventDefault();
      pertama.focus();
    }
  }

  return (
    <>
      {/* Tanpa animasi masuk: animasi opacity bawaan berakhir di 1 dan akan menimpa redupnya lapisan. */}
      <button type="button" className="hp-nlapis" aria-label={tr("Tutup notifikasi")} tabIndex={-1} onClick={onTutup} />
      <div
        id="hp-notif"
        ref={panelRef}
        className={`hp-npanel ${dasar.menuMasuk}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="hp-notif-judul"
        tabIndex={-1}
        onKeyDown={saatTombol}
      >
        <div className="hp-nhead">
          <h2 id="hp-notif-judul" className="hp-ntitle">
            {tr("Notifikasi")}
          </h2>
          <span className="hp-cm">{belumDibaca ? tr("{n} belum dibaca", { n: belumDibaca }) : tr("Semua sudah dibaca")}</span>
          {belumDibaca > 0 && (
            <button type="button" className="hp-nsemua" onClick={onBacaSemua}>
              {tr("Tandai dibaca")}
            </button>
          )}
          <button type="button" className="hp-ntutup" aria-label={tr("Tutup notifikasi")} onClick={onTutup}>
            <Ikon nama="tutup" size={18} />
          </button>
        </div>
        {daftar.length === 0 ? (
          <p className="hp-nkosong">{tr("Belum ada notifikasi.")}</p>
        ) : (
          <ul className="hp-nlist">
            {daftar.map((n) => (
              <li key={n.id}>
                <button type="button" className={kelas("hp-nitem", !n.dibaca && "hp-baru")} onClick={() => onBuka(n)}>
                  <span className={`tile ${n.nada} hp-nikon`}>
                    <Ikon nama={n.ikon} size={16} />
                  </span>
                  <span className="hp-nteks">
                    <b>{tr(n.judul)}</b>
                    <span>{tr(n.isi)}</span>
                    <span className="hp-nwaktu">
                      {tr(n.waktu)}
                      {n.dibaca ? "" : tr(" · belum dibaca")}
                    </span>
                  </span>
                  {!n.dibaca && <span className="hp-ntitik" aria-hidden="true" />}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
