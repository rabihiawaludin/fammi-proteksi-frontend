import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { tr } from "./i18n/bahasa.js";
import { ProteksiKonteks, useProteksi } from "./konteks";
import { Ikon } from "./komponen";
import { PERAN, cariLayar, layarSah } from "./layarProteksi";
import {
  apiAktif,
  apiBacaNotifikasi,
  apiBacaSemuaNotifikasi,
  apiBuatChecklist,
  apiCentangChecklist,
  apiChecklist,
  apiDashboardSummary,
  apiGimMissions,
  apiGimState,
  apiNotifikasi,
  apiSimpanGimState,
} from "./api/client";
import { mapChecklistDariApi, mapNotifikasiDariApi } from "./api/mapData";
import { NOTIFIKASI_AWAL } from "./bersama/notifikasi";
import { CENTANG_AWAL } from "./bersama/tindakLanjut";
import { AWALAN_TAHAP_REMAJA } from "./bersama/tahapHeart";
import { PANTAU_RAKA, titikBaru } from "./bersama/pantau";
import { awalKeluarga, keluargaReducer, timpaMisiCms } from "./gim/gimAturan";
import { setOrangKasusNetral, setStafKasus } from "./layar/kasusData";
import ProteksiHeader from "./ProteksiHeader";

/** Nomor kasus pertama yang dibuat selama demo (data contoh berhenti di KS-016). */
const NOMOR_KASUS_PERTAMA = 17;
import Ringkasan from "./layar/Ringkasan";
import Skrining from "./layar/Skrining";
import Pemetaan from "./layar/Pemetaan";
import RuangKelas from "./layar/RuangKelas";
import ProfilAnak from "./layar/ProfilAnak";
import Kasus from "./layar/Kasus";
import OrangTua from "./layar/OrangTua";
import Remaja from "./layar/Remaja";
import PetaAlur from "./layar/PetaAlur";
import Gerakan from "./layar/Gerakan";
import SiswaWali from "./layar/SiswaWali";
import dasar from "./proteksi.module.css";

const KOMPONEN = {
  ringkasan: Ringkasan,
  skrining: Skrining,
  pemetaan: Pemetaan,
  kelas: RuangKelas,
  anak: ProfilAnak,
  kasus: Kasus,
  orangtua: OrangTua,
  remaja: Remaja,
  alur: PetaAlur,
  gerakan: Gerakan,
  siswa: SiswaWali,
};

/**
 * Sekolah Proteksi: prototipe klik demo modul Safety & Crisis Management (kanvas desain pemilik
 * produk 2026-11-11, versi ringkas 2026-11-11). Dua alur yang selalu terlihat di header dan bilah
 * alur: pencegahan (skrining HEART -> hasil per anak -> tindak lanjut -> checklist) dan kejadian
 * (lapor -> triage -> penugasan -> penanganan -> pantau dan tutup), plus lonceng notifikasi.
 *
 * Semuanya data contoh di sisi browser: tidak ada panggilan ke Supabase, tidak ada yang disimpan.
 * Dibuka dari penampil demo (DemoReportViewer, tampilan berjenis "prototipe") dan dimuat terpisah
 * (lazy) supaya tidak membebani halaman masuk.
 *
 * layarAwal: id layar pembuka dari registri demo (Kepala Sekolah -> ringkasan, dst).
 */
export default function SekolahProteksi({ layarAwal, peranAwal = null, modeDemo = true, user = null }) {
  const awal = layarSah(layarAwal);
  const [layar, setLayar] = useState(awal);
  const [peran, setPeran] = useState(() => peranAwal || cariLayar(awal).peran || "kepsek");
  const [aksi, setAksi] = useState(null);
  const [pesan, setPesan] = useState(null);
  // Jumlah kasus aktif di lencana menu. Layar Kasus mengirim angka hidupnya selama terbuka; di luar
  // itu lencana memakai angka registri (data contoh kembali ke awal saat layar Kasus ditutup).
  const [hitungKasus, setHitungKasus] = useState(null);
  // Staf sekolah dari API (untuk nama Guru BK / Kepala Sekolah di toast dan penugasan).
  const [stafSekolah, setStafSekolah] = useState([]);
  const [notifikasi, setNotifikasi] = useState(() =>
    modeDemo ? NOTIFIKASI_AWAL.map((n) => ({ ...n, dibaca: Boolean(n.dibaca) })) : [],
  );
  const [centang, setCentang] = useState(() => (modeDemo ? CENTANG_AWAL : {}));
  // Butir checklist dari API (null = belum/mock demo). Live: [] saat kosong, loading lewat checklistLoading.
  const [checklistLive, setChecklistLive] = useState(null);
  const [checklistLoading, setChecklistLoading] = useState(() => !modeDemo && apiAktif());
  const checklistApiIdRef = useRef(new Map());
  // Tindak lanjut yang disusun selama demo (layar Skrining) dan butir checklist yang lahir darinya,
  // supaya alur pencegahan bersambung: rencana di Skrining muncul di checklist Ruang wali kelas.
  const [rencanaBaru, setRencanaBaru] = useState({});
  const [checklistTambahan, setChecklistTambahan] = useState([]);
  // Laporan kejadian yang dibuat selama demo dari layar mana pun (Kasus, skrining wali kelas, Lapor
  // Aman di ponsel), satu urutan nomor, supaya semuanya masuk antrean triage di layar Kasus.
  const [laporanBaru, setLaporanBaru] = useState([]);
  // Cek mingguan orang tua sesudah skrining (perkembangan Raka): diisi di aplikasi orang tua,
  // dibaca juga di Laporan anak, jadi wali kelas dan Guru BK melihat delta yang sama.
  // Live: diisi lewat /api/v1/pantau (OrangTua/ProfilAnak). Demo: riwayat contoh Raka.
  const [pantauRaka, setPantauRaka] = useState(() =>
    modeDemo
      ? Object.fromEntries(Object.entries(PANTAU_RAKA).map(([k, v]) => [k, v.riwayat]))
      : {},
  );
  const [cekRaka, setCekRaka] = useState({});
  // Screening HEART dari orang tua. Demo dibuka sebelum Ibu Dewi mengisinya, jadi ajakannya tampil
  // sebagai popup saat aplikasi orang tua pertama dibuka (masukan pemilik produk 2026-11-25).
  const [heartOrtu, setHeartOrtu] = useState({ selesai: false, popup: true });
  // Gim Sekolah Proteksi satu keluarga: dunia bersama + dua pemain. Live: snapshot di /gim/state
  // (kunci keluarga = guardian). Demo: hanya memori sesi.
  const [keluarga, dispatchKeluarga] = useReducer(keluargaReducer, undefined, awalKeluarga);
  const [gimSiap, setGimSiap] = useState(() => modeDemo || !apiAktif());
  const kirimKeluarga = useCallback((aksi) => dispatchKeluarga(aksi), []);
  // Misi personal remaja (tindak lanjut Screening HEART), dipakai menu Misi dan gim.
  // Live: kosong; diisi dari checklist / centang. Demo: m1 sudah beres sebagai contoh.
  const [misiRemaja, setMisiRemaja] = useState(() => (modeDemo ? { m1: true } : {}));
  const nomorKasusRef = useRef(NOMOR_KASUS_PERTAMA);
  const nomorRef = useRef(0);
  const timerRef = useRef(null);
  const akarRef = useRef(null);
  const sudahPindahRef = useRef(false);
  const gimSimpanAwalRef = useRef(true);

  // Live: muat keadaan gim keluarga dari server sekali saat buka.
  useEffect(() => {
    if (modeDemo || !apiAktif()) {
      setGimSiap(true);
      return undefined;
    }
    let hidup = true;
    Promise.all([apiGimState(), apiGimMissions().catch(() => null)])
      .then(([res, misi]) => {
        if (!hidup) return;
        if (misi?.data) timpaMisiCms(misi.data);
        dispatchKeluarga({
          jenis: "hydrate",
          state: res?.state?.pemain ? res.state : undefined,
          wargaSekolah: res?.warga_sekolah || null,
        });
        // Minggu kalender: maju otomatis (cairkan Lapor + misi baru), tanpa tombol demo.
        dispatchKeluarga({ jenis: "syncMingguKalender", oleh: "remaja" });
      })
      .catch(() => {})
      .finally(() => {
        if (hidup) setGimSiap(true);
      });
    return () => {
      hidup = false;
    };
  }, [modeDemo]);

  // Live: simpan snapshot setelah berubah (debounce). Lewati hydrate pertama.
  useEffect(() => {
    if (modeDemo || !apiAktif() || !gimSiap) return undefined;
    if (gimSimpanAwalRef.current) {
      gimSimpanAwalRef.current = false;
      return undefined;
    }
    const t = window.setTimeout(() => {
      apiSimpanGimState(keluarga).catch(() => {});
    }, 700);
    return () => window.clearTimeout(t);
  }, [keluarga, modeDemo, gimSiap]);

  // Live: jangan tampilkan nama persona demo (Bu Rina, Bu Laras, …) di penugasan kasus.
  useEffect(() => {
    setOrangKasusNetral(!modeDemo);
    return () => setOrangKasusNetral(false);
  }, [modeDemo]);

  const pindah = useCallback((id, aksiBaru = null) => {
    const tujuan = cariLayar(id);
    if (!tujuan) return;
    // Mode aplikasi: staf sekolah boleh semua layar sekolah (skrining/kasus bertanda bk
    // hanya untuk auto-ganti sudut pandang di demo, bukan kunci akses).
    // Ortu/remaja hanya aplikasi masing-masing.
    if (!modeDemo && peranAwal) {
      const staf = ["kepsek", "bk", "walas"];
      const keluarga = ["ortu", "remaja"];
      const layarKeluarga = { ortu: "orangtua", remaja: "remaja" };
      if (keluarga.includes(peranAwal)) {
        if (id !== layarKeluarga[peranAwal]) return;
      } else if (staf.includes(peranAwal)) {
        if (id === "orangtua" || id === "remaja") return;
      } else if (tujuan.peran && tujuan.peran !== peranAwal) {
        return;
      }
    }
    nomorRef.current += 1;
    sudahPindahRef.current = true;
    setAksi(aksiBaru ? { ...aksiBaru, n: nomorRef.current } : null);
    setLayar(id);
    if (modeDemo && tujuan.peran) setPeran(tujuan.peran);
  }, [modeDemo, peranAwal]);

  const aksiSelesai = useCallback(() => setAksi(null), []);

  const toast = useCallback((teks) => {
    window.clearTimeout(timerRef.current);
    nomorRef.current += 1;
    setPesan({ teks, n: nomorRef.current });
    timerRef.current = window.setTimeout(() => setPesan(null), 3000);
  }, []);

  const beriTahu = useCallback((n) => {
    const daftarPeran = Array.isArray(n.peran) ? n.peran : [n.peran];
    const baru = daftarPeran.map((p) => {
      nomorRef.current += 1;
      return { waktu: tr("Baru saja"), nada: "p", ikon: "lonceng", ...n, peran: p, id: `baru-${nomorRef.current}`, dibaca: false };
    });
    setNotifikasi((d) => [...baru, ...d]);
  }, []);

  const bacaNotifikasi = useCallback((id) => {
    setNotifikasi((d) => {
      const target = d.find((n) => n.id === id);
      if (target?.apiId && apiAktif() && !modeDemo) {
        apiBacaNotifikasi(target.apiId).catch(() => {});
      }
      return d.map((n) => (n.id === id ? { ...n, dibaca: true } : n));
    });
  }, [modeDemo]);

  const bacaSemua = useCallback((p) => {
    if (apiAktif() && !modeDemo) {
      apiBacaSemuaNotifikasi().catch(() => {});
    }
    setNotifikasi((d) => d.map((n) => (n.peran === p ? { ...n, dibaca: true } : n)));
  }, [modeDemo]);

  const ubahCentang = useCallback((id, selesai, butir = null) => {
    setCentang((c) => ({ ...c, [id]: selesai }));
    setChecklistLive((daftar) => {
      if (!daftar) return daftar;
      return daftar.map((b) => (b.id === id ? { ...b, selesai } : b));
    });

    if (!apiAktif() || modeDemo) return;

    const terapkanRes = (res, kunci) => {
      const { butir: mappedList, centang: c } = mapChecklistDariApi([res]);
      const mapped = mappedList[0];
      if (!mapped) return;
      if (mapped.apiId) {
        checklistApiIdRef.current.set(mapped.id, mapped.apiId);
        if (kunci && kunci !== mapped.id) checklistApiIdRef.current.set(kunci, mapped.apiId);
      }
      setChecklistLive((lama) => {
        const base = Array.isArray(lama) ? lama : [];
        return [...base.filter((x) => x.id !== kunci && x.id !== mapped.id), mapped];
      });
      setCentang((prev) => ({ ...prev, ...c, [kunci]: Boolean(res?.selesai), [mapped.id]: Boolean(res?.selesai) }));
    };

    const gagal = () => {
      setCentang((c) => ({ ...c, [id]: !selesai }));
      setChecklistLive((daftar) => {
        if (!daftar) return daftar;
        return daftar.map((b) => (b.id === id ? { ...b, selesai: !selesai } : b));
      });
      toast(tr("Gagal menyimpan centang"));
    };

    const apiId = checklistApiIdRef.current.get(id) || butir?.apiId;
    if (apiId) {
      apiCentangChecklist(apiId, selesai).then((res) => terapkanRes(res, id)).catch(gagal);
      return;
    }

    // Tahap saran HEART / butir rumah baru: buat (upsert) di server lalu simpan status centang.
    const tahapSiswa = String(id).startsWith(AWALAN_TAHAP_REMAJA);
    const butuhBuat =
      butir &&
      (tahapSiswa || String(id).startsWith("ortu-tahap-") || (butir.oleh === "ortu" && !butir.dariApi));
    if (!butuhBuat) return;

    apiBuatChecklist({
      judul: butir.judul || butir.teks || "Tahap pendampingan",
      student_id: butir.studentId || butir.student_id || null,
      anak: butir.anak || null,
      aspek: butir.aspek || null,
      alur: butir.alur || "cegah",
      oleh: tahapSiswa ? "remaja" : "ortu",
      ritme: butir.ritme || "mingguan",
      sumber: butir.sumber || (tahapSiswa ? tr("Tindak lanjut siswa") : tr("Pendampingan di rumah")),
      kode: id,
      selesai,
    })
      .then((res) => terapkanRes(res, id))
      .catch(gagal);
  }, [modeDemo, toast]);

  useEffect(() => {
    if (modeDemo || !apiAktif()) {
      setChecklistLoading(false);
      return undefined;
    }
    let hidup = true;
    setChecklistLoading(true);
    apiChecklist()
      .then((res) => {
        if (!hidup) return;
        const { butir, centang: c } = mapChecklistDariApi(res?.data || []);
        const peta = new Map();
        butir.forEach((b) => {
          if (b.apiId) peta.set(b.id, b.apiId);
        });
        checklistApiIdRef.current = peta;
        setChecklistLive(butir);
        setCentang(c);
      })
      .catch(() => {
        if (!hidup) return;
        setChecklistLive([]);
        setCentang({});
      })
      .finally(() => {
        if (hidup) setChecklistLoading(false);
      });
    apiDashboardSummary()
      .then((res) => {
        if (!hidup) return;
        const aktif = res?.kasus?.aktif;
        if (typeof aktif === "number") setHitungKasus(aktif);
        const staf = Array.isArray(res?.staff) ? res.staff : [];
        setStafSekolah(staf);
        setStafKasus(staf);
      })
      .catch(() => {});
    return () => {
      hidup = false;
    };
  }, [modeDemo]);

  useEffect(() => {
    if (modeDemo || !apiAktif()) return undefined;
    let hidup = true;
    const muat = () => {
      apiNotifikasi()
        .then((res) => {
          if (!hidup) return;
          const mapped = mapNotifikasiDariApi(res?.data || [], peranAwal || peran);
          setNotifikasi(mapped);
        })
        .catch(() => {});
    };
    muat();
    const timer = window.setInterval(muat, 30000);
    const onVis = () => {
      if (document.visibilityState === "visible") muat();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      hidup = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [modeDemo, peranAwal, peran]);

  /**
   * Laporan kejadian baru: { lapor, sumber, tambahan? }. `lapor` berbentuk isian formulir Lapor
   * kejadian di layar Kasus (laporKosong di kasusData.js), `tambahan` digabung ke kasusnya (mis.
   * { dariSkrining: true }). Mengembalikan nomor kasus baru (KS-017, KS-018, ...).
   */
  const buatLaporan = useCallback(({ lapor, sumber, tambahan = null }) => {
    const id = `KS-${String(nomorKasusRef.current).padStart(3, "0")}`;
    nomorKasusRef.current += 1;
    setLaporanBaru((d) => [{ id, lapor, sumber, tambahan }, ...d]);
    return id;
  }, []);

  const simpanRencana = useCallback((nama, rencana) => {
    setRencanaBaru((r) => ({ ...r, [nama]: rencana }));
  }, []);

  // Butir baru berbentuk sama dengan CHECKLIST (bersama/tindakLanjut.js). Id yang sudah ada diganti,
  // jadi menyimpan ulang rencana yang sama tidak menggandakan butir. Mode live: juga POST ke server.
  const tambahChecklist = useCallback(
    (daftar) => {
      const id = new Set(daftar.map((b) => b.id));
      setChecklistTambahan((d) => [...d.filter((b) => !id.has(b.id)), ...daftar]);
      setCentang((c) => ({ ...c, ...Object.fromEntries(daftar.map((b) => [b.id, Boolean(b.selesai)])) }));
      if (!modeDemo) {
        setChecklistLive((lama) => {
          if (!Array.isArray(lama)) return daftar;
          return [...lama.filter((b) => !id.has(b.id)), ...daftar];
        });
      }

      if (modeDemo || !apiAktif()) return;

      daftar.forEach((b) => {
        apiBuatChecklist({
          judul: b.judul,
          anak: b.anak || null,
          student_id: b.studentId || b.student_id || null,
          aspek: b.aspek || null,
          alur: b.alur || "cegah",
          ket: b.ket || null,
          oleh: b.oleh || "walas",
          waktu: b.waktu || null,
          ritme: b.ritme || null,
          kasus: b.kasus || null,
          sumber: b.sumber || null,
          kode: b.id,
        })
          .then((res) => {
            const { butir, centang: c } = mapChecklistDariApi([res]);
            const mapped = butir[0];
            if (!mapped) return;
            if (mapped.apiId) checklistApiIdRef.current.set(mapped.id, mapped.apiId);
            setChecklistLive((lama) => {
              const base = Array.isArray(lama) ? lama : [];
              return [...base.filter((x) => x.id !== b.id && x.id !== mapped.id), mapped];
            });
            setCentang((prev) => ({ ...prev, ...c }));
          })
          .catch(() => {
            toast(tr("Tindak lanjut belum tersimpan. Coba lagi."));
          });
      });
    },
    [modeDemo, toast],
  );

  const jawabPantauRaka = useCallback((idAspek, jawaban) => {
    setPantauRaka((p) => ({ ...p, [idAspek]: [...p[idAspek], titikBaru(p[idAspek], jawaban)] }));
    setCekRaka((c) => ({ ...c, [idAspek]: true }));
  }, []);

  const selesaikanHeartOrtu = useCallback(() => setHeartOrtu({ selesai: true, popup: false }), []);
  const tutupPopupHeart = useCallback(() => setHeartOrtu((h) => ({ ...h, popup: false })), []);

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  // Layar baru mulai dari atas, dan fokus pindah ke judulnya supaya pembaca layar tahu isinya
  // berganti. Pembukaan pertama tidak memindahkan fokus (tombol Kembali di bilah demo yang fokus).
  useEffect(() => {
    const akar = akarRef.current;
    if (!akar) return;
    akar.scrollIntoView({ block: "start" });
    if (!sudahPindahRef.current) return;
    const judul = akar.querySelector("[data-judul-layar]") || akar.querySelector("h1");
    if (judul) {
      if (!judul.hasAttribute("tabindex")) judul.setAttribute("tabindex", "-1");
      judul.focus({ preventScroll: true });
    }
  }, [layar]);

  // Aksi gulir dari bilah alur dan notifikasi: berjalan sesudah efek layar di atas, jadi bagian yang
  // dituju menang atas "mulai dari atas". Aksinya sengaja tidak dihapus (layar mengabaikan jenis
  // yang bukan miliknya); permintaan berikutnya selalu membawa `n` baru sehingga tetap terbaca.
  useEffect(() => {
    if (aksi?.jenis !== "gulir") return;
    const bagian = akarRef.current?.querySelector(`[data-bagian="${aksi.id}"]`);
    if (!bagian) return;
    bagian.scrollIntoView({ block: "start" });
    if (!bagian.hasAttribute("tabindex")) bagian.setAttribute("tabindex", "-1");
    bagian.focus({ preventScroll: true });
  }, [aksi]);

  const nilai = useMemo(
    () => ({
      layar,
      peran,
      pindah,
      aksi,
      aksiSelesai,
      toast,
      hitungKasus,
      setHitungKasus,
      notifikasi,
      beriTahu,
      bacaNotifikasi,
      bacaSemua,
      centang,
      ubahCentang,
      rencanaBaru,
      simpanRencana,
      checklistTambahan,
      checklistLive,
      checklistLoading,
      tambahChecklist,
      laporanBaru,
      buatLaporan,
      pantauRaka,
      cekRaka,
      jawabPantauRaka,
      heartOrtu,
      selesaikanHeartOrtu,
      tutupPopupHeart,
      keluarga,
      kirimKeluarga,
      misiRemaja,
      setMisiRemaja,
      modeDemo,
      user,
      stafSekolah,
    }),
    [
      layar,
      peran,
      pindah,
      modeDemo,
      user,
      stafSekolah,
      checklistLive,
      checklistLoading,
      aksi,
      aksiSelesai,
      toast,
      hitungKasus,
      notifikasi,
      beriTahu,
      bacaNotifikasi,
      bacaSemua,
      centang,
      ubahCentang,
      rencanaBaru,
      simpanRencana,
      checklistTambahan,
      tambahChecklist,
      laporanBaru,
      buatLaporan,
      pantauRaka,
      cekRaka,
      jawabPantauRaka,
      heartOrtu,
      selesaikanHeartOrtu,
      tutupPopupHeart,
      keluarga,
      misiRemaja,
    ],
  );

  const Layar = KOMPONEN[layar];
  const aplikasi = layar === "orangtua" || layar === "remaja";

  return (
    <ProteksiKonteks.Provider value={nilai}>
      <div ref={akarRef} className={dasar.scope} data-sp-akar="">
        {aplikasi ? (
          // Aplikasi orang tua dan remaja tampil sendiri seperti aplikasi sungguhan: tanpa header dashboard.
          <>
            <Layar key={layar} />
            {modeDemo ? <PeganganPeran /> : null}
          </>
        ) : (
          <>
            <div className="bg" aria-hidden="true" />
            <div className="wrap">
              <ProteksiHeader />
              <Layar key={layar} />
            </div>
          </>
        )}

        <div className="sr" role="status" aria-live="polite">{pesan?.teks ? tr(pesan.teks) : ""}</div>
        {pesan && (
          <div key={pesan.n} className={`toast ${dasar.toastMasuk}`} aria-hidden="true">
            <Ikon nama="sukses" size={18} warna="var(--sp-toast-ikon)" />
            {tr(pesan.teks)}
          </div>
        )}
      </div>
    </ProteksiKonteks.Provider>
  );
}

/**
 * Pegangan kecil di tepi kanan aplikasi orang tua untuk pindah ke sudut pandang sekolah selama demo.
 * Sengaja tanpa label di luar layar aplikasi; menunya baru terbuka saat ditekan.
 */
function PeganganPeran() {
  const { pindah, peran } = useProteksi();
  const [buka, setBuka] = useState(false);
  return (
    <>
      {buka && (
        <>
          <div className="sp-tirai" onMouseDown={() => setBuka(false)} aria-hidden="true" />
          <nav className={`sp-tepi-menu ${dasar.menuMasuk}`} aria-label={tr("Lihat sebagai")}>
            <p className="sp-tepi-judul">{tr("Lihat sebagai")}</p>
            {PERAN.filter((p) => p.id !== peran).map((p) => (
              <button key={p.id} type="button" className="sp-tepi-butir" onClick={() => pindah(p.layar)}>
                <b>{tr(p.label)}</b>
                <span>{p.sub}</span>
              </button>
            ))}
          </nav>
        </>
      )}
      <button type="button" className="sp-tepi" aria-expanded={buka} aria-label={tr("Lihat sebagai peran lain")} title={tr("Lihat sebagai")} onClick={() => setBuka((b) => !b)}>
        <Ikon nama="kelompok" size={16} />
      </button>
    </>
  );
}

