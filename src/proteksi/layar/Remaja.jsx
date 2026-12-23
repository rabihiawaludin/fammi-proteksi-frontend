import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useProteksi } from "../konteks";
import GimSekolah, { KartuGim } from "../gim/GimSekolah";
import { lihat, misiProfil } from "../gim/gimAturan";
import { Perisai } from "../gim/GambarGim";
import { tombolGim } from "../gim/tombolGim";
import { Ikon } from "../komponen";
import { HEART, metaStatus } from "../bersama/heart";
import { PetaHati, PilStatus, SkalaSkor } from "../bersama/HeartKecil";
import { Cincin } from "../bersama/Grafik";
import { KartuPantau } from "../bersama/KartuPantau";
import { perkembangan, titikBaru } from "../bersama/pantau";
import { AWALAN_TAHAP_REMAJA, kartuTahapRemaja } from "../bersama/tahapHeart";
import DialogVideo from "../bersama/DialogVideo";
import NavMelayang from "../bersama/NavMelayang";
import Wajah from "../bersama/Wajah";
import Kalender from "../bersama/Kalender";
import { IC } from "./orangTuaData";
import { isoHariIni } from "./OrangTuaAlat";
import { apiAktif, apiBuatKasus, apiSimpanMood, apiSimpanPantau } from "../api/client";
import {
  indikatorRemaja,
  mapHasilRemajaDariApi,
  saranAspekDariInstrumen,
  statusAspekDariLaporan,
  teksCobaRemaja,
} from "../api/mapData";
import { useFamilyHome } from "../api/useFamilyHome";
import { useHeartInstruments } from "../api/useHeartInstruments";
import MenuAkun from "../bersama/MenuAkun";
import RemajaChecklist from "./RemajaChecklist";
import {
  ASPEK_BAIK,
  ASPEK_DIJAGA,
  CATATAN_AWAL,
  CEK_DIRI,
  GURU_BK,
  HASIL_KIRANA,
  JANJI,
  KAPAN,
  LAPORAN_AWAL,
  MISI,
  MISI_JAGA,
  MOOD,
  MOOD_MENURUT_ID,
  PANTAU_KIRANA,
  REMAJA,
  STATUS_KIRANA,
  TAB_REMAJA,
  TOPIK,
  tanggalHariIni,
} from "./remajaData";
import { labelPeriodeAtauTanggal } from "../bersama/tanggal";
import { JAWABAN_TINGKAT } from "./kasusData";
import css from "./Remaja.module.css";
import { localeTanggal, tr } from "../i18n/bahasa.js";
import SwitchBahasa from "../i18n/SwitchBahasa.jsx";

/** Mood API bisa ISO; simpan lokal sudah "Rab, 25 Nov". */
function labelTanggalMood(nilai) {
  return tr(labelPeriodeAtauTanggal(nilai) || String(nilai || ""));
}

const LAMA_TOAST = 3000;
const KODE_BARU = ["RJ-7HM3", "RJ-4TQ9", "RJ-9WX2"];

/**
 * Aplikasi remaja (Kirana, 14 tahun, kelas 8B): remaja membaca hasil skrining HEART-nya sendiri,
 * menjalankan misi yang terkait tiap aspek, dan melihat perkembangannya sesudah screening.
 * Masukan pemilik produk 2026-11-25: kemasan kartu, tanpa gradien, tanpa ikon 3D atau emoji.
 *
 * Empat tab di bilah melayang: Beranda (Lapor Aman, mood harian dengan cerita opsional yang dicatat
 * tanggalnya, ringkasan), Hasilku (peta hati, skor tiap aspek, rincian berisi indikator dan saran
 * atau manfaat), Misi (misi per aspek beserta grafik perkembangan dan cek mingguan), dan Lapor
 * (formulir ke Guru BK, bisa anonim, kapan bisa pilih tanggal). Screening HEART sudah diisi dan dikunci:
 * membukanya lagi wewenang tim Fammi, jadi tombolnya hanya membuka dialog info dan video Fammi.
 * Remaja tidak punya tombol menghubungi guru; semua lewat formulir. Data contoh di browser.
 */
export default function Remaja() {
  const {
    buatLaporan,
    beriTahu,
    keluarga,
    kirimKeluarga,
    misiRemaja: misiSelesai,
    setMisiRemaja,
    modeDemo,
    user,
    checklistLive,
    centang,
    ubahCentang,
    stafSekolah,
  } = useProteksi();
  const live = !modeDemo;
  const family = useFamilyHome({ enabled: live });
  const instrumen = useHeartInstruments({
    versi: "remaja",
    usia: "10-17",
    enabled: live && apiAktif(),
  });
  const [halaman, setHalaman] = useState("beranda");
  const [catatan, setCatatan] = useState(() => (live ? [] : CATATAN_AWAL));
  const [pantau, setPantau] = useState(() =>
    live ? {} : Object.fromEntries(Object.entries(PANTAU_KIRANA).map(([k, v]) => [k, v.riwayat])),
  );
  const [sudahCek, setSudahCek] = useState({});
  const [laporan, setLaporan] = useState(() => (live ? [] : LAPORAN_AWAL));
  const [aspekBuka, setAspekBuka] = useState(null);
  const [dialogCek, setDialogCek] = useState(false);
  const [toast, setToast] = useState(null);
  // Gim Sekolah Proteksi: tambahan di atas aplikasi remaja. Keadaannya satu keluarga di konteks
  // prototipe, supaya Lapor Aman dan misi personal memberi keping dan XP. gimBuka = tab pembuka.
  const gim = lihat(keluarga, "remaja");
  const kirimGim = useCallback((a) => kirimKeluarga({ ...a, oleh: "remaja" }), [kirimKeluarga]);
  const [gimBuka, setGimBuka] = useState(false);
  const gulirRef = useRef(null);
  const timerRef = useRef(null);
  const nomorRef = useRef(0);

  const siswaApi = family.data?.anak?.[0] || user?.anak?.[0];
  const namaRemaja = live && user?.name ? user.name.split(/\s+/)[0] : REMAJA.nama;
  const namaLengkap = siswaApi?.nama || (live && user?.name) || REMAJA.namaLengkap;
  const kelasRemaja = siswaApi?.kelas || REMAJA.kelas;

  // Live: kelas sungguhan di peta; cairkan keping Lapor saat status sudah dibaca sekolah.
  useEffect(() => {
    if (!live) return undefined;
    if (kelasRemaja && kelasRemaja !== gim?.kelasku) {
      kirimGim({ jenis: "setKelasku", kelas: kelasRemaja });
    }
    return undefined;
  }, [live, kelasRemaja, gim?.kelasku, kirimGim]);

  useEffect(() => {
    if (!live || !gim?.laporTertunda) return undefined;
    const dibaca = (laporan || []).some((l) => l.status && l.status !== "Menunggu dibaca");
    const kasusApi = (family.data?.kasus || []).some((k) => k.tahap && k.tahap !== "triage");
    if (dibaca || kasusApi) kirimGim({ jenis: "cairkanLapor" });
    return undefined;
  }, [live, laporan, family.data?.kasus, gim?.laporTertunda, kirimGim]);

  const inisialRemaja =
    (namaLengkap || REMAJA.namaLengkap)
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w.charAt(0).toUpperCase())
      .join("") || REMAJA.inisial;
  const guruBk =
    (live && stafSekolah?.find((s) => s.ui === "bk")?.nama) || (live ? tr("Guru BK") : GURU_BK);
  // Tanggal mengikuti hasil HEART yang ditampilkan (bukan kode periode mentah "2026-1").
  const tanggalScreening = siswaApi?.heart
    ? labelPeriodeAtauTanggal(siswaApi.heart.periode, siswaApi.heart.diisi_at) || "—"
    : live
      ? "—"
      : CEK_DIRI.tanggal;
  const sudahScreeningGim = live ? Boolean(siswaApi?.heart) : true;

  const hasilHeart = useMemo(() => {
    if (!siswaApi?.heart) {
      if (!live) return HASIL_KIRANA;
      return {
        ringkas: tr("Belum ada hasil screening HEART buat {nama}.", { nama: namaRemaja }),
        aspek: Object.fromEntries(
          HEART.map((a) => [
            a.id,
            { skor: 0, status: "baik", arti: "", indikator: [], coba: [], pertahanin: "" },
          ]),
        ),
        dariApi: true,
      };
    }
    return (
      mapHasilRemajaDariApi(siswaApi.heart, HASIL_KIRANA, { proseCadangan: !live }) || HASIL_KIRANA
    );
  }, [siswaApi, live, namaRemaja]);
  const statusHeart = useMemo(() => {
    if (!hasilHeart?.dariApi && !live) return STATUS_KIRANA;
    return statusAspekDariLaporan({ aspek: hasilHeart.aspek });
  }, [hasilHeart, live]);
  const aspekDijaga = useMemo(
    () => HEART.filter((a) => statusHeart[a.id] !== "baik"),
    [statusHeart],
  );
  const aspekBaik = useMemo(
    () => HEART.filter((a) => statusHeart[a.id] === "baik"),
    [statusHeart],
  );

  const misiDariApi = useMemo(() => {
    if (!live || !checklistLive?.length) return null;
    const sid = siswaApi?.id;
    return checklistLive
      .filter((c) => {
        if (c.oleh && c.oleh !== "remaja") return false;
        if (String(c.id).startsWith(AWALAN_TAHAP_REMAJA)) return false;
        const idSiswa = c.studentId ?? c.student_id;
        if (sid != null && idSiswa != null) return Number(idSiswa) === Number(sid);
        return true;
      })
      .map((c) => ({ id: c.id, teks: c.judul, aspek: c.aspek, apiId: c.apiId }));
  }, [live, checklistLive, siswaApi?.id]);

  useEffect(() => {
    if (family.sumber !== "api") return;
    const rows = family.data?.kasus || [];
    const dariServer = rows.map((k) => ({
      kode: k.kode_lacak || k.kode,
      topik: k.topik,
      tanggal: (k.created_at || "").slice(0, 10) || tanggalHariIni(),
      status: k.tahap === "selesai" ? "Selesai" : k.tahap === "triage" ? "Menunggu dibaca" : "Sedang ditangani",
      nada: k.tahap === "selesai" ? "ok" : "warn",
      dariApi: true,
      apiId: k.id,
    }));
    // Jaga item baru yang baru dikirim bila refresh keluarga belum membawa kasusnya.
    setLaporan((prev) => {
      const kunci = new Set(dariServer.map((x) => String(x.apiId || x.kode)));
      const ekstra = prev.filter((p) => !kunci.has(String(p.apiId || p.kode)));
      return [...ekstra, ...dariServer];
    });

    const sid = family.data?.anak?.[0]?.id || siswaApi?.id;
    const pantauRow = (family.data?.pantau || []).find((p) => Number(p.student_id) === Number(sid));
    if (pantauRow?.aspek) setPantau(pantauRow.aspek);

    const moodApi = family.data?.mood || [];
    if (moodApi.length) {
      setCatatan(
        moodApi.map((m) => ({
          mood: m.mood,
          tanggal: m.tanggal || isoHariIni(),
          cerita: m.cerita || "",
        })),
      );
    }
  }, [family.sumber, family.data, siswaApi?.id]);

  const tampilkanToast = useCallback((teks) => {
    window.clearTimeout(timerRef.current);
    nomorRef.current += 1;
    setToast({ teks, n: nomorRef.current });
    timerRef.current = window.setTimeout(() => setToast(null), LAMA_TOAST);
  }, []);
  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  const buka = useCallback((id) => {
    setAspekBuka(null);
    setHalaman(id);
    if (gulirRef.current) gulirRef.current.scrollTop = 0;
  }, []);

  // Umpan balik mood tampil di kartu mood sendiri (Beranda), jadi di sini cukup mencatat.
  // Live: simpan pribadi ke server (sekolah tidak membaca).
  function simpanMood(mood, cerita) {
    const entri = { mood, tanggal: isoHariIni(), cerita };
    // Server menyimpan satu mood per hari, jadi yang baru menggantikan yang tadi.
    setCatatan((d) => [entri, ...d.filter((c) => c.tanggal !== entri.tanggal)]);
    if (live && apiAktif()) {
      apiSimpanMood({ mood, cerita: cerita || null, tanggal: entri.tanggal }).catch(() => {
        tampilkanToast(tr("Mood belum tersimpan. Cek koneksi lalu coba lagi."));
      });
    }
  }

  // Live: hanya checklist server. Demo: misi contoh Kirana.
  const SEMUA_MISI = live ? misiDariApi || [] : [...MISI, ...MISI_JAGA];
  const misiSelesaiEfektif = live
    ? Object.fromEntries((misiDariApi || []).map((m) => [m.id, Boolean(centang[m.id] ?? misiSelesai[m.id])]))
    : misiSelesai;

  // Checklist tindak lanjut HEART milik siswa sendiri, hanya dari hasil server.
  const kartuChecklist = useMemo(
    () => (live && siswaApi?.heart ? kartuTahapRemaja(hasilHeart.aspek, HEART) : []),
    [live, siswaApi?.heart, hasilHeart],
  );
  const langkahChecklist = kartuChecklist.flatMap((k) => k.tahap);

  // Daftar di game sama dengan menu Misi: langkah dari hasil HEART dan tambahan sekolah.
  const misiPersonal = [
    ...langkahChecklist.map((t) => ({ ...t, selesai: Boolean(centang[t.id]) })),
    ...SEMUA_MISI.map((m) => ({ ...m, selesai: Boolean(misiSelesaiEfektif[m.id]) })),
  ].map(({ id, teks, aspek, selesai }) => ({ id, judul: teks, aspek, selesai }));

  // Keping dan XP hanya untuk centang pertama tiap minggu; bonusnya saat semua butir beres.
  function beriHadiah(id, aspek, sebutan) {
    const beres = (x) => (String(x.id).startsWith(AWALAN_TAHAP_REMAJA) ? centang[x.id] : misiSelesaiEfektif[x.id]);
    const sisa = [...SEMUA_MISI, ...langkahChecklist].filter((x) => x.id !== id && !beres(x)).length;
    kirimGim({ jenis: "pribadiSelesai", id, aspek, sisa });
    if (sisa === 0 && !gim.bonusPribadi) {
      tampilkanToast(tr("Semua {sebutan} beres. Bonus +5 keping di Sekolah PROTEKSI.", { sebutan: sebutan.toLowerCase() }));
    } else {
      tampilkanToast(
        gim.pribadiSelesai?.[id]
          ? tr("{sebutan} beres.", { sebutan })
          : tr("{sebutan} beres. +2 keping buat Sekolah PROTEKSI.", { sebutan }),
      );
    }
  }

  function ubahChecklist(tahap) {
    const selesai = !centang[tahap.id];
    ubahCentang(tahap.id, selesai, { judul: tahap.teks, aspek: tahap.aspek, studentId: siswaApi?.id });
    if (selesai) beriHadiah(tahap.id, tahap.aspek, "Langkah");
  }

  // Misi personal (tindak lanjut hasil screening) tersambung ke gim: centang pertama tiap minggu
  // memberi keping dan XP di Sekolah PROTEKSI. Live: juga PATCH checklist server.
  function ubahMisi(id) {
    const selesai = !misiSelesaiEfektif[id];
    setMisiRemaja((m) => ({ ...m, [id]: selesai }));
    if (live) ubahCentang(id, selesai);
    if (!selesai) return;
    beriHadiah(id, SEMUA_MISI.find((x) => x.id === id)?.aspek, "Misi");
  }

  function jawabPantau(idAspek, jawaban) {
    if (live && apiAktif() && siswaApi?.id) {
      apiSimpanPantau({ student_id: siswaApi.id, aspek: idAspek, jawaban })
        .then((res) => {
          setPantau((p) => ({ ...p, [idAspek]: res.riwayat || [] }));
          setSudahCek((s) => ({ ...s, [idAspek]: true }));
          tampilkanToast(tr("Tercatat. Grafiknya udah diperbarui."));
        })
        .catch((err) => tampilkanToast(err.message || tr("Gagal menyimpan cek mingguan")));
      return;
    }
    const dasar = pantau[idAspek] || [];
    if (!dasar.length) {
      tampilkanToast(tr("Belum ada skor screening buat aspek ini."));
      return;
    }
    setPantau((p) => ({ ...p, [idAspek]: [...dasar, titikBaru(dasar, jawaban)] }));
    setSudahCek((s) => ({ ...s, [idAspek]: true }));
    tampilkanToast(tr("Tercatat. Grafiknya udah diperbarui."));
  }

  // Laporan remaja masuk antrean cek awal di layar Kasus (nomor dibagi konteks) dan Guru BK diberi
  // tahu lewat lonceng; Kepala Sekolah ikut bila tingkatnya Darurat. Remaja melihat kode lacaknya.
  function kirimLaporan(isi) {
    const tingkat = isi.topik.tingkat;
    const cerita = `${isi.isi.trim() || "Pelapor belum menambahkan cerita."} Dikirim lewat aplikasi remaja.`;

    if (apiAktif() && !modeDemo) {
      const anonim = Boolean(isi.anonim);
      return apiBuatKasus({
        topik: isi.topik.label,
        uraian: cerita,
        lokasi: "Sekolah",
        // Anonim: jangan kirim identitas siswa; server juga mengabaikannya.
        siswa_id: anonim ? null : siswaApi?.id || null,
        siswa_nama: anonim ? null : namaLengkap,
        siswa_kelas: anonim ? null : kelasRemaja,
        tingkat_usulan: tingkat || "Sedang",
        cek_awal: { jawaban: JAWABAN_TINGKAT[tingkat] || JAWABAN_TINGKAT.Sedang },
        kanal: "lapor_aman_remaja",
        anonim,
      })
        .then((res) => {
          const kode = res.kode_lacak || res.kode;
          setLaporan((d) => [
            { kode, topik: isi.topik.label, tanggal: isi.tanggal, status: "Menunggu dibaca", nada: "warn", dariApi: true, apiId: res.id },
            ...d,
          ]);
          if (typeof family.muatUlang === "function") family.muatUlang({ diam: true });
          kirimGim({ jenis: "laporTerkirim" });
          tampilkanToast(tr("Terkirim. Kode {kode}", { kode }));
          return kode;
        })
        .catch((err) => {
          tampilkanToast(err.message || tr("Gagal kirim laporan"));
          throw err;
        });
    }

    const kode = KODE_BARU[laporan.length - LAPORAN_AWAL.length] || `RJ-${1000 + laporan.length}`;
    const idKasus = buatLaporan({
      lapor: {
        jenis: isi.topik.label,
        nama: isi.anonim ? "" : namaLengkap,
        kelas: isi.anonim ? "" : kelasRemaja,
        lokasi: "Sekolah",
        kapan: isi.tanggal,
        cerita: `${cerita} Kode ${kode}.`,
        jawaban: JAWABAN_TINGKAT[tingkat] || JAWABAN_TINGKAT.Sedang,
      },
      sumber: isi.anonim ? "Remaja tanpa nama · aplikasi remaja" : `${namaLengkap} (remaja) · aplikasi remaja`,
    });
    beriTahu({
      peran: tingkat === "Darurat" || tingkat === "Tinggi" ? ["bk", "kepsek"] : "bk",
      ikon: "peringatan",
      nada: "red",
      judul: `Laporan remaja ${kode} · ${tingkat}`,
      isi: isi.anonim
        ? `${isi.topik.label}. Tanpa nama. Menunggu dicek.`
        : `${isi.topik.label}. Kelas ${kelasRemaja}. Menunggu dicek.`,
      tujuan: { layar: "kasus", aksi: { jenis: "kasus", id: idKasus } },
    });
    setLaporan((d) => [{ kode, topik: isi.topik.label, tanggal: isi.tanggal, status: "Menunggu dibaca", nada: "warn" }, ...d]);
    // Rekognisi di gim: lencana langsung, keping dan XP baru masuk setelah Guru BK membaca laporannya.
    kirimGim({ jenis: "laporTerkirim" });
    return kode;
  }

  const nMisi =
    SEMUA_MISI.filter((m) => misiSelesaiEfektif[m.id]).length + langkahChecklist.filter((t) => centang[t.id]).length; const totalMisi = SEMUA_MISI.length + langkahChecklist.length; const bisaKeluar = live; const menuAkun = (
    <>
      <SwitchBahasa />
      {bisaKeluar ? <MenuAkun inisial={inisialRemaja} username={user?.username} /> : null}
    </>
  );
  const namaLiveGim = live
    ? { anak: namaRemaja, ortu: gim?.sebutOrtu || "Ibu", sebut: gim?.sebutOrtu || "Ibu" }
    : null;

  return (
    <div className={css.layar}>
      <h1 className="sr" data-judul-layar>
        {tr("Aplikasi remaja")}
      </h1>
      <div className="rj-panggung">
        <section className="rj-ponsel" aria-label={tr("Aplikasi remaja")}>
          <div ref={gulirRef} className="rj-gulir">
            {halaman === "beranda" && (
              <Beranda
                catatan={catatan}
                onSimpanMood={simpanMood}
                nMisi={nMisi}
                totalMisi={totalMisi}
                pantau={pantau}
                onBuka={buka}
                onCekDiri={() => setDialogCek(true)}
                gim={gim}
                onBukaGim={() => setGimBuka("peta")}
                namaLiveGim={namaLiveGim}
                nama={namaRemaja}
                kelas={kelasRemaja}
                inisial={inisialRemaja}
                menuAkun={menuAkun}
                status={statusHeart}
                aspekDijaga={aspekDijaga}
                tanggalScreening={tanggalScreening}
                guruBk={guruBk}
              />
            )}
            {halaman !== "beranda" && menuAkun ? <div className="rj-akunlekat">{menuAkun}</div> : null}
            {halaman === "hasil" && (
              <Hasilku
                onAspek={setAspekBuka}
                onBuka={buka}
                onCekDiri={() => setDialogCek(true)}
                hasil={hasilHeart}
                status={statusHeart}
                aspekBaik={aspekBaik}
                aspekDijaga={aspekDijaga}
                tanggalScreening={tanggalScreening}
              />
            )}
            {halaman === "misi" && (
              <Misi
                pantau={pantau}
                sudahCek={sudahCek}
                onJawab={jawabPantau}
                misiSelesai={misiSelesaiEfektif}
                onMisi={ubahMisi}
                nMisi={nMisi}
                totalMisi={totalMisi}
                checklist={
                  live ? (
                    <RemajaChecklist
                      kartu={kartuChecklist}
                      centang={centang}
                      onCentang={ubahChecklist}
                      adaHasil={Boolean(siswaApi?.heart)}
                      memuat={family.loading}
                    />
                  ) : null
                }
                gim={gim}
                onDunia={() => setGimBuka("misi")}
                aspekBaik={aspekBaik}
                aspekDijaga={aspekDijaga}
                hasil={hasilHeart}
                daftarMisi={SEMUA_MISI}
                live={live}
              />
            )}
            {halaman === "lapor" && (
              <Lapor
                laporan={laporan}
                onKirim={kirimLaporan}
                guruBk={guruBk}
                memuatLaporan={live && family.loading && laporan.length === 0}
              />
            )}
          </div>

          <NavMelayang tab={TAB_REMAJA} aktif={halaman} onPilih={buka} label={tr("Menu aplikasi remaja")} nada="remaja" tengah={tombolGim(gim, () => setGimBuka("peta"))} />

          {gimBuka && (
            <GimSekolah
              state={gim}
              kirim={kirimGim}
              tabAwal={gimBuka}
              pasangan={lihat(keluarga, "ortu")}
              pribadi={misiPersonal}
              onPribadi={(id) => {
                const langkah = langkahChecklist.find((t) => t.id === id);
                if (langkah) ubahChecklist(langkah);
                else ubahMisi(id);
              }}
              guruBk={guruBk}
              namaLive={namaLiveGim}
              modeDemo={modeDemo}
              sekolahAwalId={user?.school_id || null}
              sudahScreening={sudahScreeningGim}
              onTutup={() => setGimBuka(false)}
              onLapor={() => {
                setGimBuka(false);
                buka("lapor");
              }}
            />
          )}

          {aspekBuka && (
            <LembarAspek
              idAspek={aspekBuka}
              onTutup={() => setAspekBuka(null)}
              onMisi={() => buka("misi")}
              hasil={hasilHeart}
              daftarMisi={[...SEMUA_MISI, ...langkahChecklist]}
              saranInstrumen={
                hasilHeart.aspek?.[aspekBuka]?.langkah ||
                saranAspekDariInstrumen(instrumen.mentah, aspekBuka, hasilHeart.aspek?.[aspekBuka]?.status)
              }
            />
          )}

          {dialogCek && (
            <DialogVideo
              judul={tr("Screening HEART udah kamu isi")}
              isi={
                tanggalScreening && tanggalScreening !== "—"
                  ? tr(
                      "Kamu udah ngisi Screening HEART tanggal {tanggal}. Screening berikutnya dibuka sama tim Fammi, nanti kamu dikabarin. Sekarang waktunya baca hasilmu dan jalanin misinya.",
                      { tanggal: tr(tanggalScreening) },
                    )
                  : tr("Screening berikutnya dibuka sama tim Fammi. Sekarang waktunya baca hasilmu dan jalanin misinya.")
              }
              idVideo={CEK_DIRI.idVideo}
              labelVideo={tr("Video Fammi: Screening HEART itu apa sih?")}
              aksi="Baca hasilku"
              onAksi={() => {
                setDialogCek(false);
                buka("hasil");
              }}
              onTutup={() => setDialogCek(false)} /> )}

          <div className="rj-toastwadah" role="status">
            {toast && (
              <div key={toast.n} className="rj-toast">
                {tr(toast.teks)}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

/* ================================== Beranda ================================== */

function Beranda({
  catatan,
  onSimpanMood,
  nMisi,
  totalMisi,
  pantau,
  onBuka,
  onCekDiri,
  gim,
  onBukaGim,
  namaLiveGim = null,
  nama,
  kelas,
  inisial,
  menuAkun,
  status = STATUS_KIRANA,
  aspekDijaga = ASPEK_DIJAGA,
  tanggalScreening = CEK_DIRI.tanggal,
  guruBk = GURU_BK,
}) {
  const [mood, setMood] = useState(null);
  const [cerita, setCerita] = useState("");
  // Umpan balik sesudah menyimpan: mengakui perasaannya dan menjelaskan manfaat menamai emosi.
  const [umpan, setUmpan] = useState(null);
  const terakhir = catatan[0];
  const dipilih = mood ? MOOD_MENURUT_ID[mood] : null;
  const namaTampil = nama || REMAJA.nama;
  const kelasTampil = kelas || REMAJA.kelas;
  const inisialTampil = inisial || REMAJA.inisial;
  const total = totalMisi ?? MISI.length + MISI_JAGA.length;

  function simpan(denganCerita) {
    const teks = denganCerita ? cerita.trim() : "";
    onSimpanMood(mood, teks);
    setUmpan({ mood, adaCerita: Boolean(teks), tanggal: isoHariIni() });
    setMood(null);
    setCerita("");
  }

  const membaik = aspekDijaga.filter((a) => pantau[a.id] && perkembangan(a.id, pantau[a.id]).arah === "membaik").length; return (
    <div className="rj-isi">
      <header className="rj-kepala">
        <span className="rj-avatar" aria-hidden="true">
          {inisialTampil}
        </span>
        <div className="rj-kepalateks">
          <p className="rj-sapa">{tr("Hai, {nama}", { nama: namaTampil })}</p>
          <p className="rj-sub">{tr("Kelas {kelas} · Sekolah Proteksi", { kelas: kelasTampil })}</p>
        </div>
        {menuAkun}
      </header>

      <div className="rj-bento">
        <button type="button" className="rj-kartu rj-aman rj-lebar" style={{ "--urut": 0 }} onClick={() => onBuka("lapor")}>
          <span className="rj-ikonbulat">
            <Ikon nama="perisaiCentang" size={24} />
          </span>
          <span className="rj-teks">
            <b>{tr("Ngerasa nggak aman?")}</b>
            <span>{tr("Lapor ke {guru}. Bisa anonim.", { guru: guruBk })}</span>
          </span>
          <Ikon nama="kanan" size={22} />
        </button>

        <KartuGim state={gim} onBuka={onBukaGim} namaLive={namaLiveGim} />

        <section className="rj-kartu rj-putih rj-lebar rj-mood" style={{ "--urut": 1 }} aria-labelledby="rj-mood">
          <h2 id="rj-mood" className="rj-judulkartu">
            {tr("Gimana perasaanmu hari ini?")}
          </h2>
          <div className="rj-moodbaris" role="group" aria-label={tr("Pilih mood hari ini")}>
            {MOOD.map((m) => (
              <button
                key={m.id}
                type="button"
                className={`rj-moodb${mood === m.id ? " on" : ""}`}
                aria-pressed={mood === m.id}
                onClick={() => setMood(m.id)} >
                <Wajah isi={m.isi} mulut={m.mulut} ukuran={36} className="rj-wajah" />
                {tr(m.label)}
              </button>
            ))}
          </div>
          {umpan ? (
            <div className="rj-umpan" role="status">
              <span className="rj-umpanikon" aria-hidden="true">
                <Ikon nama="sukses" size={22} />
              </span>
              <div className="rj-teks">
                <b>{tr(MOOD_MENURUT_ID[umpan.mood].balas)}</b>
                <span>{tr(MOOD_MENURUT_ID[umpan.mood].manfaat)}</span>
                <span className="rj-umpantgl">
                  {umpan.adaCerita
                    ? tr("Tercatat {tanggal}, beserta ceritamu.", { tanggal: labelTanggalMood(umpan.tanggal) })
                    : tr("Tercatat {tanggal}.", { tanggal: labelTanggalMood(umpan.tanggal) })}
                </span>
              </div>
              <button type="button" className="rj-tombol kecil lembut" onClick={() => setUmpan(null)}>
                {tr("Oke")}
              </button>
            </div>
          ) : mood ? (
            <div className="rj-moodcerita">
              <label htmlFor="rj-mood-cerita" className="rj-moodtanya">
                {tr(dipilih.tanya)}
              </label>
              <textarea
                id="rj-mood-cerita"
                className="rj-input"
                rows={3}
                placeholder={tr("Tulis pakai kata-katamu sendiri. Boleh dilewati.")}
                value={cerita}
                onChange={(e) => setCerita(e.target.value)}
              />
              {cerita.trim().length > 0 && (
                <p className="rj-semangat" aria-live="polite">
                  {tr("Bagus. Nyebut apa yang kamu rasain udah langkah pertama buat ngatur perasaan.")}
                </p>
              )}
              <div className="rj-duatombol">
                <button type="button" className="rj-tombol kecil lembut" onClick={() => simpan(false)}>
                  {tr("Simpan aja")}
                </button>
                <button type="button" className="rj-tombol kecil" disabled={!cerita.trim()} onClick={() => simpan(true)}>
                  {tr("Simpan cerita")}
                </button>
              </div>
            </div>
          ) : terakhir ? (
            <p className="rj-ket">
              {tr("Terakhir dicatat: {mood}, {tanggal}", {
                mood: tr(MOOD_MENURUT_ID[terakhir.mood].label),
                tanggal: labelTanggalMood(terakhir.tanggal),
              })}
            </p>
          ) : null}
        </section>

        <button type="button" className="rj-kartu rj-ungu" style={{ "--urut": 2 }} onClick={() => onBuka("hasil")}>
          <span className="rj-label">{tr("Hasilku")}</span>
          <span className="rj-hatikecil" aria-hidden="true">
            <PetaHati hasil={status} lebar={88} label={tr("Peta HEART {nama}", { nama: namaTampil })} />
          </span>
          <b>{tr("{n} hal terindikasi perlu dijaga", { n: aspekDijaga.length })}</b>
        </button>

        <button type="button" className="rj-kartu rj-putih" style={{ "--urut": 3 }} onClick={() => onBuka("misi")}>
          <span className="rj-label">{tr("Misi")}</span>
          <Cincin nilai={nMisi} dari={total || 1} warna="var(--sp-ungu)" ukuran={80} tebal={11} label={tr("{n} dari {m} misi beres", { n: nMisi, m: total })} />
          <b>{membaik ? tr("{n} bagian membaik", { n: membaik }) : tr("{n} dari {m} beres", { n: nMisi, m: total })}</b>
        </button>

        <button type="button" className="rj-kartu rj-abu rj-lebar" style={{ "--urut": 4 }} onClick={onCekDiri}>
          <span className="rj-ikonkecil">
            <Ikon nama="gembok" size={20} />
          </span>
          <span className="rj-teks">
            <b>{tr("Screening HEART")}</b>
            <span>{tanggalScreening && tanggalScreening !== "—" ? tr("Udah diisi {tanggal}", { tanggal: tr(tanggalScreening) }) : tr("Hasil dari sekolah")}</span>
          </span>
          <Ikon nama="kanan" size={20} />
        </button>
      </div>

      {catatan.length > 0 && (
        <section aria-labelledby="rj-jurnal">
          <h2 id="rj-jurnal" className="rj-bagian">
            {tr("Catatan perasaanmu")}
          </h2>
          <ul className="rj-jurnal">
            {catatan.slice(0, 4).map((c, i) => {
              const m = MOOD_MENURUT_ID[c.mood];
              return (
                <li key={`${c.tanggal}-${i}`}>
                  <Wajah isi={m.isi} mulut={m.mulut} ukuran={30} className="rj-wajah" />
                  <span className="rj-teks">
                    <b>{`${tr(m.label)} · ${labelTanggalMood(c.tanggal)}`}</b>
                    <span>{c.cerita || tr("Tanpa cerita")}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}

/* ================================== Hasilku ================================== */

/**
 * Hasilku: judul hasil, peta hati dengan hitungan status, ringkasan, lalu skor tiap aspek sebagai
 * baris batang yang bisa diketuk. Rincian (indikator, saran atau manfaat) terbuka di lembar bawah.
 */
function Hasilku({
  onAspek,
  onBuka,
  onCekDiri,
  hasil = HASIL_KIRANA,
  status = STATUS_KIRANA,
  aspekBaik = ASPEK_BAIK,
  aspekDijaga = ASPEK_DIJAGA,
  tanggalScreening = CEK_DIRI.tanggal,
}) {
  const jumlah = {
    baik: aspekBaik.length,
    perhatian: HEART.filter((a) => status[a.id] === "perhatian").length,
    waspada: HEART.filter((a) => status[a.id] === "waspada").length,
  };
  const labelTgl =
    tanggalScreening && tanggalScreening !== "—"
      ? tr("Hasil Screening HEART · {tanggal}", { tanggal: tr(tanggalScreening) })
      : tr("Hasil Screening HEART");
  return (
    <div className="rj-isi">
      <div className="rj-hasilatas">
        <p className="rj-label">{labelTgl}</p>
        <h2 className="rj-judulbesar kiri">
          {tr("Kuat di {baik} bagian, {jaga} terindikasi perlu dijaga", { baik: jumlah.baik, jaga: aspekDijaga.length })}
        </h2>
      </div>

      <section className="rj-kartu rj-putih rj-hero" aria-label={tr("Peta HEART dan hitungan status")}>
        <div className="rj-herohati">
          <PetaHati hasil={status} onPilih={onAspek} lebar={150} label={tr("Peta HEART, pilih bagian")} />
        </div>
        <ul className="rj-hitungan">
          <li className="baik">
            <b>{jumlah.baik}</b>
            <span>{tr("Aman")}</span>
          </li>
          <li className="perhatian">
            <b>{jumlah.perhatian}</b>
            <span>{tr("Perlu Diperhatikan")}</span>
          </li>
          <li className="waspada">
            <b>{jumlah.waspada}</b>
            <span>{tr("Perlu Perhatian Lebih")}</span>
          </li>
        </ul>
      </section>

      <p className="rj-ringkas">{tr(hasil.ringkas)}</p>

      <section className="rj-kartu rj-putih" aria-labelledby="rj-skor">
        <div className="rj-barisjudul">
          <h2 id="rj-skor" className="rj-judulkartu">
            {tr("Skor tiap bagian")}
          </h2>
          <span className="rj-ket">{tr("0 sampai 10")}</span>
        </div>
        <ul className="rj-skorlist">
          {HEART.map((a) => {
            const x = hasil.aspek?.[a.id] || { skor: 0, status: "baik" };
            return (
              <li key={a.id}>
                <button type="button" className="rj-skorb" onClick={() => onAspek(a.id)}>
                  <span className={`rj-hurufst ${x.status}`} aria-hidden="true">
                    {a.kode}
                  </span>
                  <span className="rj-skornama">
                    <b>{tr(a.nama)}</b>
                    <span className="rj-skorbar" aria-hidden="true">
                      <span className={x.status} style={{ width: `${Math.max(x.skor, 0.4) * 10}%` }} />
                      <i style={{ left: `${a.ambang.perhatian * 10}%` }} />
                    </span>
                  </span>
                  <span className="rj-skorangka">{`${x.skor}/10`}</span>
                  <span className="sr">{tr(metaStatus(x.status).label)}</span>
                  <Ikon nama="kanan" size={18} className="rj-chev" />
                </button>
              </li>
            );
          })}
        </ul>
        <p className="rj-ket">{tr("Makin kecil makin baik. Garis tipis = batas Perlu Diperhatikan. Ketuk bagian buat lihat indikatornya.")}</p>
      </section>

      <button type="button" className="rj-kartu rj-ungu rj-lebarpenuh" onClick={() => onBuka("misi")}>
        <span className="rj-ikonkecil">
          <Ikon nama="ceklis" size={20} />
        </span>
        <span className="rj-teks">
          <b>{tr("Lihat perkembanganmu")}</b>
          <span>{tr("Misi dan grafik sejak screening")}</span>
        </span>
        <Ikon nama="kanan" size={20} />
      </button>

      <button type="button" className="rj-kartu rj-abu rj-lebarpenuh" onClick={onCekDiri}>
        <span className="rj-ikonkecil">
          <Ikon nama="gembok" size={20} />
        </span>
        <span className="rj-teks">
          <b>{tr("Screening berikutnya")}</b>
          <span>{tr("Dibuka sama tim Fammi")}</span>
        </span>
        <Ikon nama="kanan" size={20} />
      </button>
    </div>
  );
}

/** Lembar bawah rincian satu aspek: skor, arti, indikator, lalu saran atau manfaat. */
function LembarAspek({
  idAspek,
  onTutup,
  onMisi,
  hasil = HASIL_KIRANA,
  daftarMisi = MISI,
  saranInstrumen = null,
}) {
  const aspek = HEART.find((a) => a.id === idAspek);
  const x = (hasil || HASIL_KIRANA).aspek?.[idAspek] || {
    skor: 0,
    status: "baik",
    arti: "",
    indikator: [],
    coba: [],
    pertahanin: "",
  };
  const ref = useRef(null);
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
  }, [idAspek]);
  const misi = (daftarMisi || MISI).filter((m) => m.aspek === idAspek); const indikator = indikatorRemaja(x.indikator, aspek.indikator, x.status); const coba = teksCobaRemaja(x.coba); return (
    <>
      <button type="button" className="rj-lapis" aria-label={tr("Tutup")} tabIndex={-1} onClick={onTutup} />
      <div
        ref={ref}
        className="rj-lembar"
        role="dialog"
        aria-modal="true"
        aria-labelledby="rj-lembar-judul"
        tabIndex={-1}
        onKeyDown={(e) => {
          if (e.key === "Escape") onTutup();
        }}
      >
        <span className="rj-pegangan" aria-hidden="true" />
        <div className="rj-lembarkepala">
          <span className={`rj-hurufst besar ${x.status}`} aria-hidden="true">
            {aspek.kode}
          </span>
          <div className="rj-teks">
            <h2 id="rj-lembar-judul">{tr(aspek.nama)}</h2>
            <span>{tr("Skor {n} dari 10", { n: x.skor })}</span>
          </div>
          <PilStatus status={x.status} kecil />
          <button type="button" className="rj-tutup" aria-label={tr("Tutup")} onClick={onTutup}>
            <Ikon nama="tutup" size={18} />
          </button>
        </div>

        {x.arti ? <p className="rj-arti">{tr(x.arti)}</p> : null}
        <SkalaSkor aspek={aspek} skor={x.skor} />

        <h3 className="rj-bagian">{tr("Yang dilihat dari bagian ini")}</h3>
        {indikator.length > 0 ? (
          <ul className="rj-indikator">
            {indikator.map(({ nama, status: st, teks }, i) => (
              <li key={`${i}-${nama}`}>
                <span className={`rj-titikst ${st}`} aria-hidden="true" />
                <span className="rj-teks">
                  <b>{tr(nama)}</b>
                  {teks ? <span>{tr(teks)}</span> : null}
                </span>
                <span className="sr">{tr(metaStatus(st).label)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="rj-ket">{tr("Rincian indikator belum tersedia. Skor dan status di atas sudah dari hasil screening.")}</p>
        )}

        {x.status === "baik" ? (
          <div className="rj-manfaat">
            <h3>{tr("Kalau kamu pertahanin")}</h3>
            <p>{tr(saranInstrumen?.pembuka || x.pertahanin || "Pertahanin kebiasaan baik di bagian ini.")}</p>
            {saranInstrumen?.tindak_lanjut?.length ? (
              <ol>
                {saranInstrumen.tindak_lanjut.map((c) => (
                  <li key={c}>{tr(c.replace(/^Tahap\s*\d+\s*:\s*/i, ""))}</li>
                ))}
              </ol>
            ) : null}
          </div>
        ) : (
          <div className="rj-coba">
            <h3>{tr("Coba ini")}</h3>
            {saranInstrumen?.pembuka ? <p>{tr(saranInstrumen.pembuka)}</p> : null}
            <ol>
              {(saranInstrumen?.tindak_lanjut?.length
                ? saranInstrumen.tindak_lanjut.map((c) => c.replace(/^Tahap\s*\d+\s*:\s*/i, "")) : coba ).map((c, i) => (
                <li key={`${i}-${c}`}>{tr(c)}</li>
              ))}
            </ol>
            {!saranInstrumen?.tindak_lanjut?.length && !coba.length ? (
              <p className="rj-ket">{tr("Saran dari instrumen muncul di sini setelah tersedia.")}</p>
            ) : null}
            {misi.length > 0 && (
              <button type="button" className="rj-tombol kecil" onClick={onMisi}>
                {tr("Lihat {n} misi buat bagian ini", { n: misi.length })}
              </button>
            )}
          </div>
        )}
      </div>
    </>
  );
}

/* ================================== Misi ================================== */

/**
 * Misi dikelompokkan per aspek HEART yang perlu dijaga. Tiap kelompok punya grafik perkembangan
 * sejak screening dan cek mingguan, jadi kelihatan apakah misinya berdampak (delta skor). Aspek yang
 * sudah Baik ditampilkan dengan manfaatnya bila dipertahankan.
 */
function Misi({
  pantau,
  sudahCek,
  onJawab,
  misiSelesai,
  onMisi,
  nMisi,
  totalMisi,
  checklist = null,
  gim,
  onDunia,
  aspekBaik = ASPEK_BAIK,
  aspekDijaga = ASPEK_DIJAGA,
  hasil = HASIL_KIRANA,
  daftarMisi,
  live = false,
}) {
  const sisaDunia = gim.fase === "main" ? misiProfil(gim).filter((m) => !gim.misiSelesai[m.id]).length : 4;
  const semua = daftarMisi || (live ? [] : [...MISI, ...MISI_JAGA]);
  const misiPerAspek = (id) => semua.filter((m) => m.aspek === id); const tanpaAspek = semua.filter((m) => !m.aspek || !HEART.some((a) => a.id === m.aspek)); return (
    <div className="rj-isi">
      <div className="rj-hasilatas">
        {totalMisi > 0 && <p className="rj-label">{tr("{n} dari {m} misi beres", { n: nMisi, m: totalMisi })}</p>}
        <h2 className="rj-judulbesar kiri">{tr("Misi dan perkembanganmu")}</h2>
      </div>

      {/* Dua jenis misi dibedakan: personal (di bawah, tindak lanjut hasil screening) dan Dunia Proteksi. */}
      <button type="button" className="rj-kartu rj-putih rj-misidunia" onClick={onDunia}>
        <span className="rj-misiduniaikon" aria-hidden="true">
          <Perisai tingkat={2} ukuran={30} />
        </span>
        <span className="rj-teks">
          <span className="rj-tagmisi dunia">{tr("Misi Dunia Proteksi")}</span>
          <b>{sisaDunia ? tr("{n} misi buat usir kabut sekolahmu", { n: sisaDunia }) : tr("Misi Dunia Proteksi minggu ini beres")}</b>
          <span>{tr("Dikerjain di peta Sekolah PROTEKSI.")}</span>
        </span>
        <Ikon nama="kanan" size={20} />
      </button>
      {checklist}
      <p className="rj-ket rj-misiket">
        <span className="rj-tagmisi personal">{tr("Misi personal")}</span>
        {tr("Tindak lanjut hasil Screening HEART-mu. Tiap misi beres +2 keping, semua beres bonus +5 keping di Sekolah PROTEKSI.")}
      </p>

      {aspekDijaga.map((a) => {
        const butir = misiPerAspek(a.id);
        const tanya = tr(PANTAU_KIRANA[a.id]?.tanya || "Minggu ini, gimana bagian {aspek} kamu?", {
          aspek: tr(a.nama).toLowerCase(),
        });
        const riwayat = pantau[a.id];
        if (live && !riwayat?.length) {
          return (
            <section key={a.id} className="rj-kartu rj-putih" aria-labelledby={`rj-misi-${a.id}`}>
              <h2 id={`rj-misi-${a.id}`} className="rj-judulkartu">
                {tr(a.nama)}
              </h2>
              {butir.length === 0 ? (
                <p className="rj-ket">{tr("Belum ada misi personal untuk bagian ini.")}</p>
              ) : (
                <ul className="rj-misi">
                  {butir.map((m) => (
                    <li key={m.id}>
                      <label className={misiSelesai[m.id] ? "beres" : ""}>
                        <input type="checkbox" checked={Boolean(misiSelesai[m.id])} onChange={() => onMisi(m.id)} />
                        <span>{tr(m.teks)}</span>
                      </label>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ); } return (
          <KartuPantau
            key={a.id}
            idAspek={a.id}
            tanya={tanya}
            riwayat={riwayat || []}
            sudahCek={sudahCek[a.id]}
            onJawab={(j) => onJawab(a.id, j)} suara="remaja" >
            <ul className="rj-misi">
              {butir.map((m) => (
                <li key={m.id}>
                  <label className={misiSelesai[m.id] ? "beres" : ""}>
                    <input type="checkbox" checked={Boolean(misiSelesai[m.id])} onChange={() => onMisi(m.id)} />
                    <span>{tr(m.teks)}</span>
                  </label>
                </li>
              ))}
            </ul>
          </KartuPantau>
        );
      })}

      {tanpaAspek.length > 0 && (
        <section className="rj-kartu rj-putih" aria-labelledby="rj-misi-lain">
          <h2 id="rj-misi-lain" className="rj-judulkartu">
            {tr("Misi lain")}
          </h2>
          <ul className="rj-misi">
            {tanpaAspek.map((m) => (
              <li key={m.id}>
                <label className={misiSelesai[m.id] ? "beres" : ""}>
                  <input type="checkbox" checked={Boolean(misiSelesai[m.id])} onChange={() => onMisi(m.id)} />
                  <span>{tr(m.teks)}</span>
                </label>
              </li>
            ))}
          </ul>
        </section>
      )}

      {live && semua.length === 0 && (
        <p className="rj-ket">{tr("Belum ada misi personal dari sekolah. Nanti muncul di sini.")}</p>
      )}

      <section className="rj-kartu rj-hijau" aria-labelledby="rj-pertahanin">
        <h2 id="rj-pertahanin" className="rj-judulkartu">
          {tr("Udah bagus, pertahanin")}
        </h2>
        <p className="rj-ket">{tr("Bagian ini terindikasi udah bagus. Tetap dijaga lewat satu misi kecil.")}</p>
        <ul className="rj-pertahanin">
          {aspekBaik.map((a) => {
            const m = misiPerAspek(a.id)[0] || (!live ? MISI_JAGA.find((x) => x.aspek === a.id) : null); const teks = hasil.aspek?.[a.id]?.pertahanin || "Pertahanin kebiasaan baik di bagian ini."; return (
              <li key={a.id}>
                <span className="rj-hurufst baik" aria-hidden="true">
                  {a.kode}
                </span>
                <span className="rj-teks">
                  <b>{tr(a.nama)}</b>
                  <span>{tr(teks)}</span>
                  {m && (
                    <label className={`rj-jaga${misiSelesai[m.id] ? " beres" : ""}`}>
                      <input type="checkbox" checked={Boolean(misiSelesai[m.id])} onChange={() => onMisi(m.id)} />
                      <span>{tr(m.teks)}</span>
                    </label>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

/* ================================== Lapor ================================== */

/**
 * Lapor Aman versi remaja: pilih topik, kapan (pilihan cepat atau tanggal), cerita singkat (boleh
 * dilewati), dan anonim. Sesudah dikirim muncul kode dan janji kapan dibalas. Tanpa nomor layanan.
 */
function Lapor({ laporan, onKirim, guruBk = GURU_BK, memuatLaporan = false }) {
  const [topik, setTopik] = useState(null);
  const [kapan, setKapan] = useState(KAPAN[0]);
  const [tanggal, setTanggal] = useState("");
  const [isi, setIsi] = useState("");
  const [anonim, setAnonim] = useState(false);
  const [terkirim, setTerkirim] = useState(null);
  const [kirimSedang, setKirimSedang] = useState(false);
  const hariIni = isoHariIni();

  function ulang() {
    setTopik(null);
    setKapan(KAPAN[0]);
    setTanggal("");
    setIsi("");
    setAnonim(false);
    setTerkirim(null);
    setKirimSedang(false);
  }

  async function kirim() {
    if (kirimSedang) return;
    let label = kapan;
    if (kapan === "Pilih tanggal") {
      label = tanggal ? new Date(`${tanggal}T00:00:00`).toLocaleDateString(localeTanggal(), { day: "numeric", month: "short" }) : tr("Hari ini");
    }
    setKirimSedang(true);
    try {
      const kode = await onKirim({ topik, tanggal: label, isi, anonim });
      if (kode) setTerkirim({ kode, tingkat: topik.tingkat });
    } catch {
      /* toast dari induk */
    } finally {
      setKirimSedang(false);
    }
  }

  if (terkirim) {
    return (
      <div className="rj-isi rj-tengah">
        <span className="rj-ikonbesar" aria-hidden="true">
          <Ikon nama="centang" size={36} />
        </span>
        <h2 className="rj-judulbesar">{tr("Laporanmu udah sampai")}</h2>
        <p className="rj-paragraf">
          {tr("{guru} bakal bales {janji}. Kamu nggak sendirian.", {
            guru: guruBk,
            janji: tr(JANJI[terkirim.tingkat] || JANJI.Sedang),
          })}
        </p>
        <div className="rj-kartu rj-putih rj-kode">
          <span className="rj-label">{tr("Kode laporanmu")}</span>
          <b>{terkirim.kode}</b>
          <span className="rj-ket">{anonim ? tr("Simpan kode ini buat ngecek kabarnya.") : tr("Kabarnya muncul di daftar Laporanku.")}</span>
        </div>
        <div className="rj-kartu rj-ungu rj-rekognisi">
          <span className="rj-label">{tr("Lencana Berani Bersuara")}</span>
          <b>{tr("Makasih udah berani bersuara.")}</b>
          <span className="rj-ket">
            {tr("Cuma kamu yang bisa lihat lencana ini. Setelah {guru} membaca laporanmu, kamu dapat keping dan XP buat karaktermu di Sekolah Proteksi.", { guru: guruBk })}
          </span>
        </div>
        <button type="button" className="rj-tombol" onClick={ulang}>
          {tr("Oke")}
        </button>
      </div>
    );
  }

  if (topik) {
    const serius = topik.tingkat === "Darurat" || topik.tingkat === "Tinggi";
    return (
      <div className="rj-isi">
        <button type="button" className="rj-kembaliteks" onClick={() => setTopik(null)}>
          <Ikon nama="kembali" size={18} />
          {tr("Ganti topik")}
        </button>
        <div className="rj-kartu rj-ungu rj-topikpilih">
          <span className="rj-ikonkecil">
            <Ikon nama={topik.ikon} d={topik.ic ? IC[topik.ic] : undefined} size={22} />
          </span>
          <b>{tr(topik.label)}</b>
        </div>
        {serius && <p className="rj-catatan">{tr("Kalau kamu dalam bahaya sekarang, cari guru atau orang dewasa terdekat yang kamu percaya.")}</p>}

        <h2 className="rj-bagian">{tr("Kapan kejadiannya?")}</h2>
        <div className="rj-chips" role="group" aria-label={tr("Kapan kejadiannya")}>
          {KAPAN.map((k) => (
            <button key={k} type="button" className={`rj-chip${kapan === k ? " on" : ""}`} aria-pressed={kapan === k} onClick={() => setKapan(k)}>
              {tr(k)}
            </button>
          ))}
        </div>
        {kapan === "Pilih tanggal" && <Kalender nilai={tanggal} onPilih={setTanggal} maks={hariIni} label={tr("Tanggal kejadian")} />}

        <label className="rj-bagian" htmlFor="rj-isi-lapor">
          {tr("Ceritain dikit (boleh dilewati)")}
        </label>
        <textarea
          id="rj-isi-lapor"
          className="rj-input"
          rows={4}
          placeholder={tr("Tulis pakai kata-katamu sendiri.")}
          value={isi}
          onChange={(e) => setIsi(e.target.value)} />

        <button type="button" className={`rj-saklar${anonim ? " on" : ""}`} role="switch" aria-checked={anonim} onClick={() => setAnonim((a) => !a)}>
          <span className="rj-saklarbulat" aria-hidden="true" />
          <span className="rj-teks">
            <b>{tr("Kirim anonim")}</b>
            <span>{anonim ? tr("Namamu nggak ditampilkan.") : tr("{guru} tahu ini dari kamu.", { guru: guruBk })}</span>
          </span>
        </button>

        <button type="button" className="rj-tombol merah" onClick={kirim} disabled={kirimSedang} aria-busy={kirimSedang || undefined}>
          {kirimSedang ? (
            <>
              <span className="rj-spin" aria-hidden="true" />
              {tr("Mengirim…")}
            </>
          ) : (
            <>
              {tr("Kirim ke {guru}", { guru: guruBk })}
              <Ikon nama="kirim" size={18} />
            </>
          )}
        </button>
      </div>
    ); } return (
    <div className="rj-isi">
      <div className="rj-hasilatas">
        <p className="rj-label">{tr("Lapor Aman")}</p>
        <h2 className="rj-judulbesar kiri">{tr("Ada yang bikin kamu nggak aman?")}</h2>
        <p className="rj-paragraf kiri">
          {tr("Pilih yang paling pas. Laporanmu cuma dibaca {guru} dan tim sekolah yang nanganin.", { guru: guruBk })}
        </p>
      </div>
      <div className="rj-topik">
        {TOPIK.map((t, i) => (
          <button
            key={t.id}
            type="button"
            className={`rj-kartu rj-putih rj-topikb${t.id === "dewasa" ? " merah" : ""}`}
            style={{ "--urut": i }}
            onClick={() => setTopik(t)} >
            <span className="rj-ikonkecil">
              <Ikon nama={t.ikon} d={t.ic ? IC[t.ic] : undefined} size={22} />
            </span>
            <b>{tr(t.label)}</b>
          </button>
        ))}
      </div>

      <h2 className="rj-bagian">{tr("Laporanku")}</h2>
      {memuatLaporan && laporan.length === 0 ? (
        <ul className="rj-daftarlapor" aria-busy="true" aria-label={tr("Memuat laporan")}>
          {[0, 1, 2].map((i) => (
            <li key={i} className="rj-kartu rj-putih rj-skel" aria-hidden="true">
              <span className="rj-skelbatang" />
              <span className="rj-skelbatang pendek" />
            </li>
          ))}
        </ul>
      ) : (
        <ul className="rj-daftarlapor">
          {laporan.length === 0 ? (
            <li className="rj-kartu rj-putih">
              <span className="rj-teks">
                <b>{tr("Belum ada laporan")}</b>
                <span>{tr("Laporan yang kamu kirim muncul di sini.")}</span>
              </span>
            </li>
          ) : ( laporan.map((c) => (
              <li key={c.kode} className="rj-kartu rj-putih">
                <span className="rj-teks">
                  <b>{tr(c.topik)}</b>
                  <span>{`${c.kode} · ${labelTanggalMood(c.tanggal)}`}</span>
                </span>
                <span className={`pill sm ${c.nada}`}>{tr(c.status)}</span>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
