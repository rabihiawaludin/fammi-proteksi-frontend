import { useEffect, useMemo, useState } from "react";
import { useProteksi } from "../konteks";
import { Ikon, KepalaKartu, MuatLayar } from "../komponen";
import AlurBar from "../bersama/AlurBar";
import { nomorLangkah } from "../bersama/alur";
import { HEART, RINGKAS_SEKOLAH } from "../bersama/heart";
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
import { useHeartSchoolApi } from "../api/useHeartSchoolApi";
import { apiAktif, apiScreeningWalas } from "../api/client";
import { ORANG } from "../layarProteksi";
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
        const rows = (res?.data || [])
          .filter((r) => r.tanda_bahaya)
          .map((r) => ({
            nama: r.anak || "Tanpa nama",
            kelas: r.kelas || "-",
            butir: 0,
            sumber: "Wali kelas",
            kasus: null,
            tingkat: "Tinggi",
            oleh: "Guru BK",
            selesai: false,
            studentId: r.student_id || null,
          }));
        setTandaApi(rows);
      })
      .catch(() => {
        if (hidup) setTandaApi([]);
      });
    return () => {
      hidup = false;
    };
  }, [live]);

  const pakaiApi = live && heartApi.sumber === "api" && !heartApi.loading;
  const apiAnak = heartApi.anak || [];
  const apiRingkas = heartApi.ringkas;
  const perKelasApi = heartApi.perKelas || [];
  const waspadaLive = useMemo(
    () => (pakaiApi ? apiAnak.filter((a) => a.status === "waspada").map(anakDariApiKeBaris) : WASPADA),
    [pakaiApi, apiAnak],
  );
  const perhatianLive = useMemo(
    () => (pakaiApi ? apiAnak.filter((a) => a.status === "perhatian").map(anakDariApiKeBaris) : PERHATIAN),
    [pakaiApi, apiAnak],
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

  function simpanTindak(anak, hasil) {
    simpanRencana(anak.nama, hasil);
    setLaciAnak(null);
    // Semua kelas: butir masuk checklist (live → POST server lewat tambahChecklist + student_id).
    const awalan = `tl-${anak.nama.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
    tambahChecklist(
      hasil.butir.map((b) => ({
        id: `${awalan}-${b.id}`,
        anak: anak.nama,
        studentId: anak.studentId || null,
        aspek: b.aspek,
        alur: "cegah",
        judul: b.teks,
        oleh: b.oleh,
        waktu: tr("Minggu ini"),
        selesai: false,
        sumber: b.sumber || user?.name || ORANG.bk?.nama || "Guru BK",
      })),
    );
    const wali = WALI[anak.kelas] || `wali kelas ${anak.kelas}`;
    const n = hasil.butir.length;
    const tanggal = hasil.evaluasi.tanggal;
    const aspek = aspekMenonjol(anak.heart)
      .filter((x) => hasil.butir.some((b) => b.aspek === x.aspek.id))
      .map((x) => x.aspek.nama)
      .join(" dan ");
    const keOrtu = hasil.kirimOrtu && hasil.butir.some((b) => b.oleh === "ortu");
    const dariBk = user?.name || "Guru BK";
    // Demo: lonceng lokal ke walas 2B. Live: notifikasi ortu sudah dari API checklist; walas lewat lonceng lokal.
    if (!live || anak.kelas === KELAS_WALAS) {
      beriTahu({
        peran: "walas",
        ikon: "ceklis",
        nada: "p",
        judul: `Tindak lanjut baru untuk ${anak.nama}`,
        isi: `${n} butir checklist dari ${dariBk} untuk ${aspek}. Evaluasi ${tanggal}.`,
        tujuan: { layar: "kelas", aksi: { jenis: "gulir", id: "checklist" } },
      });
    }
    toast(
      tr("Tindak lanjut {nama} tersimpan: {n} butir checklist, evaluasi {tanggal}. {wali}{ortu} diberi tahu.", {
        nama: anak.nama,
        n,
        tanggal: tr(tanggal),
        wali,
        ortu: keOrtu ? tr(" dan orang tua") : "",
      }),
    );
  }

  const bukaKasus = (id) => pindah("kasus", { jenis: "kasus", id });
  const bukaRingkasan = (nama) => setLaciAnak({ jenis: "ringkasan", nama });
  const bukaTindak = (nama) => setLaciAnak({ jenis: "tindak", nama });

  const aksiRingkasan = (nama) => ({ label: tr("Lihat ringkasan"), label2: nama, dialog: true, onClick: () => bukaRingkasan(nama) });

  // Baris anak Waspada. Satu baris = nama, aspek yang menonjol, status tindak lanjut, satu tombol.
  function barisWaspada(a) {
    const t = a.tindak;
    const baru = disusun[a.nama];
    const butirAnak = checklistAnak(a.nama);
    const selesaiAnak = butirAnak.filter((b) => centang[b.id]).length;
    const dasar = { nama: a.nama, kelas: a.kelas, heart: a.heart, ket: <AspekMenonjol kode={a.heart} /> };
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
        aksi: aksiRingkasan(a.nama),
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
      nama: a.nama,
      kelas: a.kelas,
      heart: HEART_ANAK[a.nama],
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
      aksi: aksiRingkasan(a.nama),
    };
  }

  // 1. Paling mendesak: tanda bahaya yang kasusnya terbuka, lalu anak Waspada tanpa tindak lanjut.
  // Anak yang tindak lanjutnya baru disimpan tetap di barisnya (tombol yang sama, label berganti)
  // supaya fokus kembali ke tempatnya sesudah laci ditutup.
  const mendesak = [
    ...tandaTerbukaLive.map((a) => ({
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
      const baru = disusun[a.nama];
      return {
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
  const sisa = tandaTerbukaLive.length + waspadaBelumLive.filter((a) => !disusun[a.nama]).length;

  let barisDaftar;
  if (daftar === "waspada") barisDaftar = waspadaLive.map(barisWaspada);
  else if (daftar === "perhatian") barisDaftar = perhatianLive.map(barisPerhatian);
  else barisDaftar = tandaLive.map(barisTanda);

  const semuaAnakLive = pakaiApi
    ? [...waspadaLive, ...perhatianLive]
    : SEMUA_ANAK;
  const anakLaci = laciAnak ? semuaAnakLive.find((a) => a.nama === laciAnak.nama) : null;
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
            <BarisAnak key={r.nama} r={r} ringkas />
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
      {laci === "sebaran" && <LaciSebaran onTutup={tutup} />}
      {laci === "formulir" && <LaciFormulir onTutup={tutup} />}
      {laci === "daftar" && (
        <LaciDaftar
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
        <LaciTindakLanjut anak={anakLaci} onTutup={tutupAnak} onSimpan={simpanTindak} />
      )}
      {laciAnak?.jenis === "ringkasan" && anakLaci && (
        <LaciRingkasan
          anak={anakLaci}
          disusun={disusun[anakLaci.nama] || null}
          onTutup={tutupAnak}
          lebar={laci === "daftar" ? 612 : 480}
        />
      )}
    </div>
  );
}
