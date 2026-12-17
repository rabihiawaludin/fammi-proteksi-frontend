import { useEffect, useMemo, useState } from "react";
import { useProteksi } from "../konteks";
import { Ikon, KepalaKartu, KepalaLaci, Laci } from "../komponen";
import { ORANG } from "../layarProteksi";
import { PilStatus } from "../bersama/HeartKecil";
import { HEART, LAPORAN_RAKA, URUTAN_STATUS, cariAspek } from "../bersama/heart";
import { LABEL_ALUR, PEMILIK, checklistAnak } from "../bersama/tindakLanjut";
import { KasusAktif } from "./ProfilAnakKasus";
import { EVALUASI, EVALUASI_LIVE, TUJUAN, TUJUAN_LIVE } from "./profilAnakData";
import FormTindakLanjut from "../bersama/FormTindakLanjut";
import { KartuPantau } from "../bersama/KartuPantau";
import { PANTAU_RAKA, perkembangan } from "../bersama/pantau";
import { namaBk } from "../bersama/persona";
import { apiAktif, apiKasusList, apiPantau } from "../api/client";
import { mapKasusDariApi } from "../api/mapData";
import { tr } from "../i18n/bahasa.js";

const NAMA_DEMO = LAPORAN_RAKA.anak.nama;

function labelPemilik(oleh) {
  return PEMILIK[oleh]?.label || "Petugas";
}

function orangPemilik(oleh, live = false) {
  // Live: label peran saja (Guru BK), bukan persona demo (Bu Laras).
  if (live) return labelPemilik(oleh);
  return PEMILIK[oleh]?.orang || labelPemilik(oleh);
}

/**
 * Butir checklist dikelompokkan: per aspek HEART (status terberat dulu), lalu yang berlaku untuk
 * semua aspek, lalu tugas dari tiap kasus (alur kejadian) secara terpisah.
 */
function kelompokkan(butir, laporan = LAPORAN_RAKA) {
  const aspekLaporan = laporan?.aspek || LAPORAN_RAKA.aspek;
  const aspekDipakai = HEART.filter((a) => butir.some((c) => !c.kasus && c.aspek === a.id)).sort(
    (a, b) =>
      URUTAN_STATUS.indexOf(aspekLaporan[b.id]?.status || "baik") -
      URUTAN_STATUS.indexOf(aspekLaporan[a.id]?.status || "baik"),
  );
  const grup = aspekDipakai.map((a) => ({
    id: a.id,
    judul: a.nama,
    kode: a.kode,
    status: aspekLaporan[a.id]?.status || "baik",
    butir: butir.filter((c) => !c.kasus && c.aspek === a.id),
  }));
  const umum = butir.filter((c) => !c.kasus && !c.aspek);
  if (umum.length) grup.push({ id: "semua", judul: tr("Semua aspek"), butir: umum });
  for (const kasus of [...new Set(butir.filter((c) => c.kasus).map((c) => c.kasus))]) {
    grup.push({ id: kasus, judul: tr("Dari kasus {kasus}", { kasus }), kasus, butir: butir.filter((c) => c.kasus === kasus) });
  }
  return grup;
}

/** Ringkas jumlah tugas orang lain yang belum selesai, mis. "Guru BK 2, Orang tua 2". */
function ringkasPemilik(butir) {
  const hitung = new Map();
  for (const c of butir) hitung.set(c.oleh || "walas", (hitung.get(c.oleh || "walas") ?? 0) + 1);
  return [...hitung].map(([oleh, n]) => `${tr(labelPemilik(oleh))} ${n}`).join(", ");
}

/**
 * Kartu paling atas Laporan anak (langkah "Tindak lanjut"): kasus aktif bila demo, tugas belum
 * selesai, laci semua tindak lanjut. Mode live: hanya checklist API anak ini, tanpa mock Raka.
 */
export default function ProfilAnakTindak({ namaAnak = NAMA_DEMO, laporan = LAPORAN_RAKA }) {
  const {
    peran,
    toast,
    beriTahu,
    centang,
    ubahCentang,
    checklistTambahan,
    checklistLive,
    pantauRaka,
    modeDemo,
    user,
    stafSekolah,
  } = useProteksi();
  const [laci, setLaci] = useState(false);
  const [dicentangDiSini, setDicentangDiSini] = useState(() => new Set());
  const [kasusLive, setKasusLive] = useState(null);
  const [pantauLive, setPantauLive] = useState({});
  const live = !modeDemo;
  const namaSaya = live && user?.name ? user.name : ORANG[peran]?.nama ?? tr("Wali kelas");
  const nama = namaAnak || NAMA_DEMO;
  const labelBk = live ? namaBk(stafSekolah) : orangPemilik("bk");
  const evaluasi = live ? EVALUASI_LIVE : EVALUASI;
  const studentId = laporan?.studentId || null;

  useEffect(() => {
    if (!live || !apiAktif()) {
      setKasusLive(null);
      return undefined;
    }
    let hidup = true;
    const params = { per_page: 5 };
    if (studentId) params.student_id = studentId;
    else if (nama) params.anak = nama;
    apiKasusList(params)
      .then((res) => {
        if (!hidup) return;
        const rows = (res?.data || [])
          .map(mapKasusDariApi)
          .filter((c) => c.tahap !== "selesai");
        const cocok = studentId
          ? rows.find((c) => c.anak === nama) || rows[0]
          : rows.find((c) => c.anak === nama) || null;
        setKasusLive(cocok || null);
      })
      .catch(() => {
        if (hidup) setKasusLive(null);
      });
    return () => {
      hidup = false;
    };
  }, [live, studentId, nama]);

  useEffect(() => {
    if (!live || !apiAktif() || !studentId) {
      setPantauLive({});
      return undefined;
    }
    let hidup = true;
    apiPantau({ student_id: studentId, sumber: "ortu" })
      .then((res) => {
        if (!hidup) return;
        const row = (res?.data || []).find((p) => Number(p.student_id) === Number(studentId)) || res?.data?.[0];
        const aspek = row?.aspek || {};
        const flat = {};
        Object.entries(aspek).forEach(([id, isi]) => {
          flat[id] = Array.isArray(isi) ? isi : isi?.riwayat || [];
        });
        setPantauLive(flat);
      })
      .catch(() => {
        if (hidup) setPantauLive({});
      });
    return () => {
      hidup = false;
    };
  }, [live, studentId]);

  const butir = useMemo(() => {
    const cocokNama = (c) => {
      if (!c?.anak) return false;
      if (c.anak === nama) return true;
      const depan = String(nama).split(/\s+/).filter(Boolean)[0] || "";
      if (!depan) return false;
      return String(c.anak).startsWith(depan);
    };
    if (live) {
      // Checklist siswa sendiri bukan tugas sekolah; yang selesai terbaca di riwayat anak.
      const daftar = (Array.isArray(checklistLive) ? checklistLive : []).filter((c) => c.oleh !== "remaja");
      const tepat = daftar.filter((c) => c.anak === nama);
      if (tepat.length) return tepat;
      const kandidat = daftar.filter(cocokNama);
      const unikAnak = new Set(kandidat.map((c) => c.anak));
      return unikAnak.size === 1 ? kandidat : [];
    }
    const tambahan = checklistTambahan.filter((c) => c.anak === nama);
    const idTambahan = new Set(tambahan.map((c) => c.id));
    return [...checklistAnak(nama).filter((c) => !idTambahan.has(c.id)), ...tambahan];
  }, [checklistTambahan, checklistLive, live, nama]);

  const grup = useMemo(() => kelompokkan(butir, laporan), [butir, laporan]);

  const selesai = (c) => centang[c.id] ?? c.selesai;
  const milikSaya = (c) => (PEMILIK[c.oleh]?.peran || null) === peran;
  const jumlahSelesai = butir.filter(selesai).length;
  const punyaTugas = butir.some(milikSaya);
  const tampil = butir
    .filter((c) => (punyaTugas ? milikSaya(c) : true) && (!selesai(c) || dicentangDiSini.has(c.id)))
    .sort((a, b) => Number(Boolean(b.kasus)) - Number(Boolean(a.kasus)));
  const lainBelum = punyaTugas ? butir.filter((c) => !milikSaya(c) && !selesai(c)) : [];
  const persen = butir.length ? Math.round((jumlahSelesai / butir.length) * 100) : 0;
  const pantauPakai = live ? pantauLive : pantauRaka || {};
  const pantauIds = Object.keys(pantauPakai).filter((id) => pantauPakai[id]?.length > 1);

  function ubah(c, nilai) {
    ubahCentang(c.id, nilai);
    setDicentangDiSini((lama) => new Set(lama).add(c.id));
    if (!nilai) {
      toast(tr("Centang dibatalkan: {judul}.", { judul: tr(c.judul) }));
      return;
    }
    toast(tr("Selesai: {judul}. {bk} diberi tahu.", { judul: tr(c.judul), bk: tr(labelBk) }));
    beriTahu({
      peran: "bk",
      ikon: "ceklis",
      nada: "ok",
      judul: `${namaSaya} menyelesaikan checklist`,
      isi: c.judul,
      tujuan: { layar: "anak", aksi: { jenis: "gulir", id: "tindak" } },
    });
  }

  return (
    <section className="card tcard tl" data-bagian="tindak" aria-label={tr("Yang perlu dilakukan untuk {nama}", { nama })}>
      <div className="tophead">
        <KepalaKartu ikon="ceklis" judul={tr("Yang perlu dilakukan")} />
        <div className="tlprog">
          <span className="tlbatang" aria-hidden="true">
            <span style={{ width: `${persen}%` }} />
          </span>
          <span>
            <b>{jumlahSelesai}</b> {tr("dari")} {butir.length} {tr("selesai")}
          </span>
        </div>
      </div>

      {live ? (kasusLive ? <KasusAktif kasus={kasusLive} /> : null) : <KasusAktif />}

      {pantauIds.length > 0 && (
        <div className="tldelta" aria-label={tr("Perkembangan sejak screening dari cek mingguan orang tua")}>
          <span className="tlsub">{tr("Sejak screening")}</span>
          {pantauIds.map((id) => {
            const aspek = cariAspek(id);
            if (!aspek) return null;
            const p = perkembangan(id, pantauPakai[id]);
            return (
              <span key={id} className={`tldchip ${p.arah}`}>
                {tr("{aspek} {awal} ke {akhir}", { aspek: tr(aspek.nama), awal: p.awal, akhir: p.akhir })}
                <b>{p.arah === "membaik" ? tr("membaik {n}", { n: p.selisih }) : p.arah === "tetap" ? tr("tetap") : tr("naik {n}", { n: -p.selisih })}</b>
              </span>
            );
          })}
        </div>
      )}

      <div className="tlblok">
        <h3 className="tlsub">{punyaTugas ? tr("Tugas Anda") : tr("Belum selesai")}</h3>
        {butir.length === 0 ? (
          <p className="tlkosong">
            <Ikon nama="info" size={16} />
            {tr("Belum ada tindak lanjut untuk anak ini.")}
          </p>
        ) : tampil.length ? (
          <ul className="tldaftar">
            {tampil.map((c) => (
              <Butir key={c.id} c={c} selesai={selesai(c)} bisa={milikSaya(c)} ringkas live={live} onUbah={ubah} />
            ))}
          </ul>
        ) : (
          <p className="tlkosong">
            <Ikon nama="centang" size={16} />
            {punyaTugas ? tr("Semua tugas Anda untuk anak ini sudah selesai.") : tr("Semua tindak lanjut sudah selesai.")}
          </p>
        )}
      </div>

      <div className="tlbawah">
        <div className="tlbawahteks">
          <p className="tlevaluasi">
            <Ikon nama="jam" size={15} />
            {tr(evaluasi.ket)}: <b>{tr(evaluasi.tanggal)}</b>
          </p>
          {lainBelum.length > 0 && <p className="tllainbelum">{tr("Tugas orang lain belum selesai:")} {ringkasPemilik(lainBelum)}.</p>}
        </div>
        <button type="button" className="ghost sm" aria-haspopup="dialog" onClick={() => setLaci(true)}>
          {tr("Lihat semua tindak lanjut (")}{butir.length})
          <Ikon nama="kanan" size={16} />
        </button>
      </div>

      {laci && (
        <LaciSemua
          nama={nama}
          grup={grup}
          selesai={selesai}
          milikSaya={milikSaya}
          onUbah={ubah}
          onTutup={() => setLaci(false)}
          live={live}
          studentId={studentId}
          pantau={pantauPakai}
        />
      )}
    </section>
  );
}

/** Laci seluruh checklist: tujuan 4 minggu, jadwal evaluasi, lalu butir per aspek dan per kasus. */
function LaciSemua({ nama, grup, selesai, milikSaya, onUbah, onTutup, live, studentId = null, pantau = null }) {
  const { pindah, peran, tambahChecklist, beriTahu, toast, pantauRaka, user } = useProteksi();
  const [tambah, setTambah] = useState(false);
  const penambah = live && user?.name ? user.name : ORANG[peran]?.nama || "Sekolah";
  const pantauPakai = pantau || pantauRaka || {};
  const pantauIds = Object.keys(pantauPakai).filter((id) => pantauPakai[id]?.length);
  const tujuan = live ? TUJUAN_LIVE : TUJUAN;
  const evaluasi = live ? EVALUASI_LIVE : EVALUASI;

  function simpanTambahan(butir) {
    tambahChecklist([
      {
        ...butir,
        studentId: butir.studentId || studentId || null,
      },
    ]);
    setTambah(false);
    toast(tr("Tindak lanjut ditambahkan ke checklist {pemilik}.", { pemilik: tr(labelPemilik(butir.oleh)) }));
    // Live: lonceng ortu dari server (ChecklistApiController). Demo: state lokal.
    if (!live && butir.oleh === "ortu") {
      beriTahu({
        peran: "ortu",
        ikon: "ceklis",
        nada: "p",
        judul: `Tugas rumah baru untuk ${nama}`,
        isi: `${butir.judul} (ditambah ${penambah}).`,
        tujuan: { layar: "orangtua", aksi: { jenis: "buka", id: "checklist" } },
      });
    }
  }
  return (
    <Laci label={tr("Semua tindak lanjut {nama}", { nama })} labelTutup={tr("Tutup tindak lanjut")} lebar={600} className="lacitl" onTutup={onTutup}>
      <KepalaLaci
        awal={
          <div className="tile p">
            <Ikon nama="ceklis" size={22} />
          </div>
        }
        judul={tr("Semua tindak lanjut")}
        sub={tr("{nama} · centang butir bertanda Tugas Anda", { nama })}
        onTutup={onTutup}
      />
      <div className="tlinfo">
        <p>
          <b>{tr("Tujuan 4 minggu:")}</b> {tujuan}
        </p>
        <p className="tlsumber">{tr("Butir dari rekomendasi Fammi / sekolah. Sekolah boleh menambah sendiri.")}</p>
        <p className="tlevaluasi">
          <Ikon nama="jam" size={15} />
          {tr(evaluasi.ket)}: <b>{tr(evaluasi.tanggal)}</b>
        </p>
      </div>

      {pantauIds.length > 0 && (
        <div className="tlpantau">
          <h3 className="tlkjudul">{tr("Perkembangan dari cek mingguan orang tua")}</h3>
          {pantauIds.map((id) => {
            const aspek = cariAspek(id);
            const tanya = tr(PANTAU_RAKA[id]?.tanya) || (aspek ? tr("Bagaimana {aspek} minggu ini?", { aspek: tr(aspek.nama).toLowerCase() }) : tr("Cek mingguan"));
            return <KartuPantau key={id} idAspek={id} tanya={tanya} riwayat={pantauPakai[id]} />;
          })}
        </div>
      )}

      {tambah ? (
        <FormTindakLanjut anak={nama} aspekAwal="relasi" oleh={penambah} onTambah={simpanTambahan} onBatal={() => setTambah(false)} /> ) : (
        <button type="button" className="ghost tltambah" onClick={() => setTambah(true)}>
          <Ikon nama="tambah" size={16} />
          {tr("Tambah tindak lanjut sendiri")}
        </button>
      )}

      {grup.length === 0 ? (
        <p className="tlkosong">{tr("Belum ada butir tindak lanjut.")}</p>
      ) : (
        grup.map((g) => {
          const beres = g.butir.filter(selesai).length;
          return (
            <div key={g.id} className={`tlkel${g.kasus ? " kasus" : ""}`}>
              <div className="tlkkepala">
                {g.kode ? (
                  <span className={`tlkode st-${g.status}`} aria-hidden="true">
                    {g.kode}
                  </span>
                ) : (
                  <span className={`tlkode ${g.kasus ? "kasus" : "umum"}`} aria-hidden="true">
                    <Ikon nama={g.kasus ? "tiket" : "hati"} size={14} />
                  </span>
                )}
                <h3 className="tlkjudul">{tr(g.judul)}</h3>
                {g.status && <PilStatus status={g.status} kecil />}
                {g.kasus && (
                  <button type="button" className="tlkbuka" onClick={() => pindah("kasus", { jenis: "kasus", id: g.kasus })}>
                    {tr("Buka kasus")}
                    <Ikon nama="kanan" size={14} />
                  </button>
                )}
                <span className="tlkhitung">
                  {beres}/{g.butir.length}
                </span>
              </div>
              <ul className="tldaftar">
                {g.butir.map((c) => (
                  <Butir key={c.id} c={c} selesai={selesai(c)} bisa={milikSaya(c)} live={live} onUbah={onUbah} />
                ))}
              </ul>
            </div>
          );
        })
      )}
    </Laci>
  );
}

/**
 * Satu butir checklist: kotak centang, judul, penanda alur, lalu pemilik dan waktu. `ringkas` (daftar
 * Tugas Anda) tidak mengulang nama pemilik.
 */
function Butir({ c, selesai, bisa, ringkas = false, live = false, onUbah }) {
  const idMeta = `anak-butir-${ringkas ? "r" : "s"}-${c.id}`;
  const aspek = c.aspek ? cariAspek(c.aspek) : null;
  const alurLabel = LABEL_ALUR[c.alur] || "Tindak lanjut";
  const rincian = (ringkas ? [aspek?.nama, c.waktu, c.ket] : [orangPemilik(c.oleh, live), c.waktu, c.ket]).filter(Boolean).map((x) => tr(x)).join(" · ");
  return (
    <li className={`tlbutir${selesai ? " beres" : ""}${bisa ? "" : " kunci"}`}>
      <label className="tllabel">
        <input
          type="checkbox"
          checked={Boolean(selesai)}
          disabled={!bisa}
          aria-describedby={idMeta}
          onChange={(e) => onUbah(c, e.target.checked)} />
        <span className="tljudul">{tr(c.judul)}</span>
      </label>
      {c.sumber ? <span className="tltambahan">{tr("Ditambah {nama}", { nama: c.sumber })}</span> : null}
      <span className={`tlalur ${c.alur || "cegah"}`} title={aspek ? `${tr(alurLabel)} ${tr(aspek.nama)}` : tr(alurLabel)}>
        {tr(alurLabel)}
      </span>
      <p id={idMeta} className="tlmeta">
        {!ringkas && (
          <>
            <span className={bisa ? "tlsaya" : "tllain"}>{bisa ? tr("Tugas Anda") : tr("Tugas {siapa}", { siapa: tr(labelPemilik(c.oleh)) })}</span>
            {" · "}
          </>
        )}
        {rincian}
      </p>
    </li>
  );
}
