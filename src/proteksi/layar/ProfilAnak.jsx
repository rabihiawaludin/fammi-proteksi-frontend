import { useEffect, useMemo, useRef, useState } from "react";
import { useProteksi } from "../konteks";
import { Ikon, KepalaLaci, Laci, MuatLayar } from "../komponen";
import { ORANG } from "../layarProteksi";
import AlurBar from "../bersama/AlurBar";
import { PilStatus } from "../bersama/HeartKecil";
import { HEART, LAPORAN_RAKA, URUTAN_STATUS, cariAspek } from "../bersama/heart";
import { DUKUNGAN_RAKA } from "../bersama/dukungan";
import LaporanHeart from "./LaporanHeart";
import ProfilAnakDukungan from "./ProfilAnakDukungan";
import ProfilAnakTindak from "./ProfilAnakTindak";
import { RiwayatAnak } from "./ProfilAnakKasus";
import { HARI_INI, PENANDA, RIWAYAT_AWAL } from "./profilAnakData";
import { pesanWalasKeOrtu, tautanWa } from "../bersama/whatsapp";
import { namaBk } from "../bersama/persona";
import { tanggalPanjang } from "../bersama/tanggal";
import {
  apiAktif,
  apiBuatPendamping,
  apiBuatPengamatan,
  apiHeartResults,
  apiHeartShow,
  apiPendamping,
  apiRiwayatSiswa,
  apiSiswa,
} from "../api/client";
import { mapLaporanDariApi } from "../api/mapData";
import css from "./ProfilAnak.module.css";

/** Peta dukungan dari data live (bukan persona Raka). */
function petaDukunganLive({ namaAnak, ortu, buddy, ketBuddy, wali, bk, kelas }) {
  const panggilan = String(namaAnak || "").split(/\s+/).filter(Boolean)[0] || "Anak";
  const kelompok = [];
  if (ortu) {
    kelompok.push({
      id: "keluarga",
      label: "Keluarga",
      orang: [
        {
          nama: ortu,
          inisial: inisialDariNama(ortu),
          peran: "Orang tua",
          ket: `Orang tua ${panggilan}`,
          utama: true,
        },
      ],
    });
  }
  kelompok.push({
    id: "teman",
    label: "Teman sebaya",
    orang: buddy
      ? [
          {
            nama: buddy,
            inisial: inisialDariNama(buddy),
            peran: "Teman pendamping",
            ket: ketBuddy || "Ditetapkan sekolah",
            buddy: true,
          },
        ]
      : [],
  });
  const sekolah = [];
  if (wali) {
    sekolah.push({
      nama: wali,
      inisial: inisialDariNama(wali),
      peran: kelas ? `Wali kelas ${kelas}` : "Wali kelas",
      ket: "Penanggung jawab di kelas",
    });
  }
  if (bk) {
    sekolah.push({
      nama: bk,
      inisial: inisialDariNama(bk),
      peran: "Guru BK",
      ket: "Pendampingan di sekolah",
    });
  }
  if (sekolah.length) {
    kelompok.push({ id: "sekolah", label: "Orang dewasa di sekolah", orang: sekolah });
  }
  return {
    anak: namaAnak,
    diperbarui: "Disusun dari data sekolah",
    kelompok,
    // Tempat aman belum punya API: jangan isi data contoh di live.
    tempatAman: [],
    titikRawan: [],
  };
}

/** Aspek yang paling butuh perhatian (status terberat, lalu skor tertinggi), dipakai laci pertama kali. */
function aspekAwalDari(laporan) {
  const aspek = laporan?.aspek || {};
  return (
    [...HEART].sort((a, b) => {
      const x = aspek[a.id] || { status: "baik", skor: 0 };
      const y = aspek[b.id] || { status: "baik", skor: 0 };
      return URUTAN_STATUS.indexOf(y.status) - URUTAN_STATUS.indexOf(x.status) || (y.skor || 0) - (x.skor || 0);
    })[0]?.id || HEART[0].id
  );
}

/** "Ditetapkan 14 Des oleh Bu Rina", dari data pendamping di server. */
function ketPendamping(row) {
  return ["Ditetapkan", row?.sejak, row?.oleh ? `oleh ${row.oleh}` : null].filter(Boolean).join(" ");
}

/** Teman pendamping Raka menurut peta dukungan bersama. */
const BUDDY_AWAL = DUKUNGAN_RAKA.kelompok.flatMap((k) => k.orang).find((o) => o.buddy)?.nama ?? "";

function inisialDariNama(nama) {
  return (
    String(nama || "")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w.charAt(0).toUpperCase())
      .join("") || "?"
  );
}

/**
 * Laporan anak: Raka Pratama, kelas 2B, dibuka wali kelas atau Guru BK. Langkah "Hasil per anak" dan
 * "Tindak lanjut" di alur pencegahan. Mode live: buka per studentId/nama dari aksi navigasi.
 */
export default function ProfilAnak() {
  const { peran, pindah, toast, modeDemo, user, aksi, stafSekolah } = useProteksi();
  const live = !modeDemo && apiAktif();
  const [laporan, setLaporan] = useState(() => (live ? null : LAPORAN_RAKA));
  const [memuat, setMemuat] = useState(live);
  const [langkah, setLangkah] = useState("tindak");
  const [aspek, setAspek] = useState(() => (live ? null : aspekAwalDari(LAPORAN_RAKA)));
  const [buddy, setBuddy] = useState(() => (live ? "" : BUDDY_AWAL));
  const [ketBuddy, setKetBuddy] = useState("");
  const [calonBuddy, setCalonBuddy] = useState([]);
  const [tambahan, setTambahan] = useState([]);
  const [riwayatServer, setRiwayatServer] = useState([]);
  const [laciObs, setLaciObs] = useState(false);
  const [teksObs, setTeksObs] = useState("");
  const [penanda, setPenanda] = useState({});
  const [aspekObs, setAspekObs] = useState("");
  const akarRef = useRef(null);
  const namaSaya = !modeDemo && user?.name ? user.name : ORANG[peran]?.nama ?? "Wali kelas";
  const labelBk = live ? namaBk(stafSekolah) : "Bu Laras";
  const peranWa =
    peran === "bk" ? "Guru BK" : peran === "kepsek" ? "Kepala Sekolah" : "wali kelas";
  const ANAK = laporan?.anak;
  const studentIdAksi = aksi?.studentId || aksi?.student_id || null;
  const namaAksi = aksi?.nama || null;
  // Wali kelas anak dari hasil HEART (kelas siswa), bukan wali kelas pertama di daftar staf.
  const namaWalasAsli = live ? ANAK?.wali || null : null;
  const pesanWa = live
    ? pesanWalasKeOrtu({
        namaOrtu: ANAK?.ortu && ANAK.ortu !== "Orang tua" ? ANAK.ortu : "Orang tua",
        namaWalas: namaSaya,
        kelas: ANAK?.kelas || "",
        namaAnak: ANAK?.nama || "anak",
        peran: peranWa,
      })
    : pesanWalasKeOrtu();
  const petaLive = live
    ? petaDukunganLive({
        namaAnak: ANAK?.nama,
        ortu: ANAK?.ortu && ANAK.ortu !== "Orang tua" ? ANAK.ortu : null,
        buddy,
        ketBuddy,
        wali: namaWalasAsli || (peran === "walas" ? namaSaya : null),
        bk: labelBk,
        kelas: ANAK?.kelas,
      })
    : null;

  useEffect(() => {
    if (modeDemo || !apiAktif()) {
      setMemuat(false);
      return undefined;
    }
    let hidup = true;
    setMemuat(true);

    const params = { per_page: 1 };
    if (studentIdAksi) params.student_id = studentIdAksi;
    else if (namaAksi) params.q = namaAksi;
    else params.status = "waspada";

    apiHeartResults(params)
      .then((list) => {
        const rows = list?.data || [];
        if (rows[0]?.id) return apiHeartShow(rows[0].id);
        if (studentIdAksi || namaAksi) {
          return apiHeartResults({ per_page: 1, student_id: studentIdAksi || undefined, q: namaAksi || undefined }).then(
            (all) => (all?.data?.[0]?.id ? apiHeartShow(all.data[0].id) : null),
          );
        }
        return apiHeartResults({ per_page: 1 }).then((all) => {
          const row = all?.data?.[0];
          return row?.id ? apiHeartShow(row.id) : null;
        });
      })
      .then((detail) => {
        if (!hidup) return;
        if (!detail) {
          setLaporan(null);
          return;
        }
        const namaAnak = detail.siswa?.nama || "Anak";
        const kelasAnak = detail.siswa?.kelas || "—";
        const ortuAnak = detail.siswa?.ortu || "Orang tua";
        const cadangan = {
          ...LAPORAN_RAKA,
          anak: {
            ...LAPORAN_RAKA.anak,
            nama: namaAnak,
            inisial: inisialDariNama(namaAnak),
            kelas: kelasAnak,
            wali: detail.siswa?.wali || null,
            ortu: ortuAnak,
            usia: "",
          },
          sumber: "Hasil Screening HEART",
          disusun: "Hasil screening bukan diagnosis.",
          ringkas: `${namaAnak.split(/\s+/)[0] || namaAnak} sudah ikut Screening HEART.`,
          aspek: Object.fromEntries(
            HEART.map((a) => [a.id, { skor: 0, status: "baik", indikator: [], pendukung: [], saran: [] }]),
          ),
        };
        const mapped = mapLaporanDariApi(detail, cadangan, { proseCadangan: false });
        mapped.studentId = detail.siswa?.id || studentIdAksi || null;
        setLaporan(mapped);
        setAspek(aspekAwalDari(mapped));
      })
      .catch(() => {
        if (hidup) setLaporan(null);
      })
      .finally(() => {
        if (hidup) setMemuat(false);
      });
    return () => {
      hidup = false;
    };
  }, [modeDemo, namaSaya, studentIdAksi, namaAksi]);

  useEffect(() => {
    if (!live || !laporan?.studentId) return undefined;
    let hidup = true;
    const sid = laporan.studentId;
    const nama = laporan.anak?.nama;
    const kelas = laporan.anak?.kelas;

    apiPendamping()
      .then((res) => {
        if (!hidup) return;
        const row = (res?.data || []).find((p) => p.student_id === sid || p.anak === nama);
        setBuddy(row?.buddy || "");
        setKetBuddy(row?.buddy ? ketPendamping(row) : "");
      })
      .catch(() => {});

    Promise.all([apiSiswa(), apiHeartResults({ per_page: 500 })])
      .then(([siswaRes, heartRes]) => {
        if (!hidup) return;
        const statusByNama = new Map((heartRes?.data || []).map((r) => [r.siswa?.nama, r.status_ringkas]));
        const calon = (siswaRes?.data || [])
          .filter((s) => s.id !== sid && s.nama !== nama && (!kelas || s.kelas === kelas))
          .filter((s) => (statusByNama.get(s.nama) || "baik") === "baik")
          .map((s) => ({ nama: s.nama, studentId: s.id, inisial: s.inisial || inisialDariNama(s.nama) }));
        setCalonBuddy(calon);
      })
      .catch(() => {});

    apiRiwayatSiswa(sid)
      .then((res) => {
        if (!hidup) return;
        setRiwayatServer(res?.data || []);
      })
      .catch(() => {
        if (hidup) setRiwayatServer([]);
      });

    return () => {
      hidup = false;
    };
  }, [live, laporan?.studentId, laporan?.anak?.nama, laporan?.anak?.kelas]);

  useEffect(() => {
    if (memuat || !laporan) return undefined;
    const bagian = akarRef.current?.querySelector('[data-bagian="hasil"]');
    if (!bagian || typeof IntersectionObserver === "undefined") return undefined;
    const pengamat = new IntersectionObserver(
      ([e]) => {
        const sudahLewat = e.boundingClientRect.top < (e.rootBounds ? e.rootBounds.top : 0);
        setLangkah(e.isIntersecting || sudahLewat ? "hasil" : "tindak");
      },
      { rootMargin: "0px 0px -55% 0px" },
    );
    pengamat.observe(bagian);
    return () => pengamat.disconnect();
  }, [memuat, laporan]);

  function tambahRiwayat(entri) {
    setTambahan((lama) => [{ id: `baru-${lama.length + 1}`, d: live ? tanggalPanjang() : HARI_INI, ...entri }, ...lama]);
  }

  function hubungiOrtu() {
    tambahRiwayat({ jenis: "kontak", t: `Menghubungi ${ANAK.ortu}`, x: "Lewat WhatsApp dari laporan anak." });
    toast(`WhatsApp terbuka. Pilih kontak ${ANAK.ortu}, lalu lanjutkan pesannya.`);
  }

  function gantiBuddy(nama) {
    if (!nama || nama === buddy) return;
    const namaAnak = ANAK?.nama || "Anak";
    if (live) {
      const calon = calonBuddy.find((c) => c.nama === nama);
      apiBuatPendamping({
        anak: namaAnak,
        student_id: laporan?.studentId || null,
        buddy: nama,
        buddy_student_id: calon?.studentId || null,
        alasan: buddy ? "Diganti dari laporan anak" : "Dipilih dari laporan anak",
      })
        .then((row) => {
          tambahRiwayat({ jenis: "tindak", t: "Teman pendamping ditetapkan", x: `${nama} menemani ${namaAnak.split(/\s+/)[0]}.` });
          setBuddy(row?.buddy || nama);
          setKetBuddy(ketPendamping(row));
          toast(`Teman pendamping sekarang ${nama}.`);
        })
        .catch(() => toast("Pendamping belum tersimpan. Coba lagi."));
      return;
    }
    tambahRiwayat({
      jenis: "tindak",
      t: "Teman pendamping diganti",
      x: `${nama} menggantikan ${buddy || "pendamping sebelumnya"} sebagai teman pendamping ${namaAnak.split(/\s+/)[0]}.`,
    });
    setBuddy(nama);
    toast(`Teman pendamping sekarang ${nama}, tercatat di riwayat.`);
  }

  function bukaObs() {
    setTeksObs("");
    setPenanda({});
    setAspekObs(aspek);
    setLaciObs(true);
  }

  function simpanObs() {
    const tanda = PENANDA.filter((g) => penanda[g]).join(", ");
    const teks = (teksObs.trim() || "Tanpa catatan tambahan.") + (tanda ? ` (${tanda})` : "");
    const namaAspek = cariAspek(aspekObs)?.nama;
    const namaAnak = ANAK?.nama || "Anak";
    tambahRiwayat({ jenis: "obs", t: `Pengamatan ${namaSaya}${namaAspek ? ` · ${namaAspek}` : ""}`, x: teks });
    setLaciObs(false);
    toast(`Pengamatan ${namaAnak.split(/\s+/)[0] || namaAnak} tersimpan di riwayat.`);

    if (!live) return;
    apiBuatPengamatan({
      anak: namaAnak,
      student_id: laporan?.studentId || null,
      teks,
      aspek: aspekObs ? [aspekObs] : [],
      membaik: Boolean(penanda.Membaik),
      bk: false,
    }).catch(() => toast("Pengamatan belum tersimpan. Coba lagi."));
  }

  const riwayat = useMemo(() => {
    if (!live) return [...tambahan, ...RIWAYAT_AWAL];
    return [...tambahan, ...riwayatServer];
  }, [live, tambahan, riwayatServer]);

  if (memuat) {
    return (
      <div className={`isi ${css.layar}`}>
        <AlurBar alur="cegah" aktif="tindak" />
        <MuatLayar judul="Laporan anak" lead="Memuat hasil HEART..." baris={4} />
      </div>
    );
  }

  if (!laporan || !ANAK) {
    return (
      <div className={`isi ${css.layar}`}>
        <AlurBar alur="cegah" aktif="tindak" />
        <section className="titlerow" aria-live="polite">
          <div>
            <p className="eyebrow">Laporan anak</p>
            <h1 className="h1" data-judul-layar="">
              Belum ada hasil screening
            </h1>
            <p className="lead">
              Tidak ada anak di kelas Anda yang punya hasil screening. Cek kelas binaan akun
              wali kelas, atau buka Ruang wali kelas.
            </p>
            <button type="button" className="btnp" onClick={() => pindah("kelas")}>
              Buka Ruang wali kelas
            </button>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div ref={akarRef} className={`isi ${css.layar}`}>
      <AlurBar alur="cegah" aktif={langkah} />

      <div className="idn">
        <span className="idnav" aria-hidden="true">
          {ANAK.inisial}
        </span>
        <div className="idnisi">
          <nav aria-label="Lokasi halaman">
            <p className="idnjejak">
              <button type="button" onClick={() => pindah("kelas")}>
                Ruang wali kelas {ANAK.kelas}
              </button>
              <Ikon nama="kanan" size={14} />
              <span aria-current="page">Laporan anak</span>
            </p>
          </nav>
          <div className="idnjudul">
            <h1 className="idnnama" data-judul-layar="">
              {ANAK.nama}
            </h1>
            <PilStatus status={laporan.status} />
          </div>
          <p className="idnmeta">
            {[ANAK.usia, ANAK.kelas ? `Kelas ${ANAK.kelas}` : null, ANAK.wali ? `Wali kelas ${ANAK.wali}` : null, ANAK.ortu ? `Orang tua ${ANAK.ortu}` : null]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        <div className="idnaksi">
          <a
            className="ghost"
            href={tautanWa(pesanWa)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={hubungiOrtu}
          >
            <Ikon nama="obrolan" size={17} warna="var(--sp-hijau-batang)" />
            Hubungi orang tua
          </a>
          <button type="button" className="btnp" onClick={bukaObs}>
            <Ikon nama="pena" size={17} />
            Catat pengamatan
          </button>
        </div>
        <p className="idnrahasia">
          <Ikon nama="gembok" size={14} />
          Rahasia: hanya wali kelas {ANAK.kelas}, Guru BK, dan Kepala Sekolah, setiap akses tercatat. Hasil screening
          bukan diagnosis.
        </p>
      </div>

      <ProfilAnakTindak namaAnak={ANAK.nama} laporan={laporan} />
      <LaporanHeart aspek={aspek || aspekAwalDari(laporan)} onPilih={setAspek} laporan={laporan} />

      <section className="card pmkartu" aria-label={`Data lain ${ANAK.nama.split(/\s+/)[0]}`}>
        <ul className="pmdaftar">
          <ProfilAnakDukungan
            buddy={buddy}
            onGanti={gantiBuddy}
            namaAnak={ANAK.nama}
            calonLive={live ? calonBuddy : null}
            petaLive={petaLive}
          />
          <RiwayatAnak riwayat={riwayat} />
        </ul>
      </section>

      {laciObs && (
        <Laci label={`Catat pengamatan ${ANAK.nama.split(/\s+/)[0]}`} labelTutup="Tutup catatan" lebar={520} className="laciobs" onTutup={() => setLaciObs(false)}>
          <KepalaLaci
            awal={
              <div className="tile p">
                <Ikon nama="pena" size={22} />
              </div>
            }
            judul="Catat pengamatan"
            sub={`${ANAK.nama}`}
            onTutup={() => setLaciObs(false)}
          />
          <div className="fld">
            <span className="flabel" id="anak-obs-tanda">
              Yang terlihat
            </span>
            <div className="chips" role="group" aria-labelledby="anak-obs-tanda">
              {PENANDA.map((g) => {
                const aktif = !!penanda[g];
                return (
                  <button
                    key={g}
                    type="button"
                    className={`chip${aktif ? " on" : ""}`}
                    aria-pressed={aktif}
                    onClick={() => setPenanda((lama) => ({ ...lama, [g]: !lama[g] }))}
                  >
                    {g}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="fld">
            <label className="flabel" htmlFor="anak-obs-aspek">
              Aspek HEART terkait
            </label>
            <select id="anak-obs-aspek" className="inp" value={aspekObs} onChange={(e) => setAspekObs(e.target.value)}>
              <option value="">Tidak spesifik</option>
              {HEART.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.kode} · {a.nama}
                </option>
              ))}
            </select>
          </div>
          <div className="fld">
            <label className="flabel" htmlFor="anak-obs">
              Catatan
            </label>
            <textarea
              id="anak-obs"
              className="inp"
              rows={5}
              placeholder="Tulis yang Anda lihat sendiri. Contoh: istirahat kedua bermain bola dengan Alif, tidak ke kantin."
              value={teksObs}
              onChange={(e) => setTeksObs(e.target.value)}
            />
          </div>
          <p className="reco info">Catatan masuk riwayat anak dan dibaca Guru BK saat evaluasi.</p>
          <div className="dacts">
            <button type="button" className="ghost" onClick={() => setLaciObs(false)}>
              Batal
            </button>
            <button type="button" className="btnp" onClick={simpanObs}>
              Simpan catatan
            </button>
          </div>
        </Laci>
      )}
    </div>
  );
}
