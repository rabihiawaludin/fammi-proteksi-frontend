import { useMemo, useState } from "react";
import { useProteksi } from "../konteks";
import { Ikon, KepalaKartu, KepalaLaci, Laci, MuatLayar } from "../komponen";
import { ORANG } from "../layarProteksi";
import AlurBar from "../bersama/AlurBar";
import { nomorLangkah } from "../bersama/alur";
import { HEART, metaStatus } from "../bersama/heart";
import { HurufHeart, PetaHati, PilStatus } from "../bersama/HeartKecil";
import { BatangTumpuk, Donat, KolomKelas, Legenda } from "../bersama/Grafik";
import { WARNA_STATUS } from "../bersama/grafikAlat";
import { KELAS, KELAS_WALAS, WALI } from "./skriningData";
import {
  PER_KELAS,
  SEMUA,
  anakUntuk,
  aspekAnak,
  ringkasan,
  tandaBahaya,
  temuan,
  tindakAnak,
  urutkan,
} from "./pemetaanData";
import FormTindakLanjut from "../bersama/FormTindakLanjut";
import { PEMILIK } from "../bersama/tindakLanjut";
import { useHeartSchoolApi } from "../api/useHeartSchoolApi";
import css from "./Pemetaan.module.css";
import { tr } from "../i18n/bahasa.js";

const IKON_TEMUAN = { ok: "sukses", warn: "info", bad: "peringatan", info: "jam" };

/** Pilihan saring status di daftar anak. */
function pilihanStatus(r, adaBaik) {
  return [
    { id: "ditandai", label: tr("Perlu dipantau {n}", { n: r.waspada + r.perhatian }) },
    { id: "waspada", label: tr("Perlu Perhatian Lebih ({n})", { n: r.waspada }) },
    { id: "perhatian", label: tr("Perlu Diperhatikan ({n})", { n: r.perhatian }) },
    ...(adaBaik ? [{ id: "semua", label: tr("Semua") }] : []),
  ];
}

function cocokStatus(a, saring) {
  if (saring === "semua") return true;
  if (saring === "ditandai") return a.status === "waspada" || a.status === "perhatian";
  return a.status === saring;
}

/**
 * Hasil HEART: pemetaan hasil skrining dari tingkat sekolah sampai satu anak. Urutannya mengikuti
 * cara membaca laporan: ringkasan dan temuan dulu, lalu sebaran per aspek dan per kelas, baru daftar
 * anak; rincian satu anak terbuka di laci.
 *
 * Isinya menurut sudut pandang: Wali Kelas hanya melihat kelasnya (2B) dan mencari nama anak;
 * Kepala Sekolah dan Guru BK melihat seluruh sekolah dan bisa menyaring per kelas (lewat pemilih
 * kelas atau klik kolom grafik). Data contoh, dibaca dari pemetaanData.js.
 */
export default function Pemetaan() {
  const { peran, pindah, modeDemo } = useProteksi();
  const eyebrow = tr("Alur pencegahan · Langkah {n}", { n: nomorLangkah("cegah", "hasil", peran) });
  const walas = peran === "walas";
  const [pilihKelas, setPilihKelas] = useState(SEMUA);
  const [cari, setCari] = useState("");
  const [saring, setSaring] = useState("ditandai");
  const [aspekDipilih, setAspekDipilih] = useState(null);
  const [anakBuka, setAnakBuka] = useState(null);
  const live = !modeDemo;
  const heartApi = useHeartSchoolApi({ enabled: live });
  const sumberData = live ? "api" : "mock";
  const apiRingkas = heartApi.ringkas;
  const apiAnak = heartApi.anak || [];
  const perKelasApi = heartApi.perKelas || [];
  // Live walas: kelas binaan dari API (bukan kunci demo "2B"). Satu kelas = kode itu; banyak = SEMUA.
  const kelasWalasLive =
    perKelasApi.length === 1 ? perKelasApi[0].kelas : perKelasApi.length > 1 ? SEMUA : null;
  const kelas = walas ? (live ? kelasWalasLive || SEMUA : KELAS_WALAS) : pilihKelas;

  const rMock = useMemo(() => ringkasan(kelas), [kelas]);
  const r = useMemo(() => {
    if (live) {
      if (!apiRingkas) {
        return {
          anak: 0,
          diskrining: 0,
          belum: 0,
          baik: 0,
          perhatian: 0,
          waspada: 0,
          perAspek: Object.fromEntries(HEART.map((a) => [a.id, { baik: 0, perhatian: 0, waspada: 0 }])),
        };
      }
      const anakKelas = kelas === SEMUA ? apiAnak : apiAnak.filter((a) => a.kelas === kelas);
      const baik = anakKelas.filter((a) => a.status === "baik").length;
      const perhatian = anakKelas.filter((a) => a.status === "perhatian").length;
      const waspada = anakKelas.filter((a) => a.status === "waspada").length;
      const diskrining = anakKelas.length;
      const totalKelas =
        kelas === SEMUA
          ? apiRingkas.total || diskrining
          : perKelasApi.find((k) => k.kelas === kelas)?.anak || diskrining;
      const perAspek = Object.fromEntries(
        HEART.map((asp) => {
          const st = anakKelas.map((a) => a.heart?.[asp.id]).filter(Boolean);
          const w = st.filter((x) => x === "waspada").length;
          const p = st.filter((x) => x === "perhatian").length;
          return [asp.id, { waspada: w, perhatian: p, baik: Math.max(0, diskrining - w - p) }];
        }),
      );
      return {
        kelas,
        anak: totalKelas,
        diskrining,
        belum: Math.max(0, totalKelas - diskrining),
        baik,
        perhatian,
        waspada,
        perAspek,
      };
    }
    return rMock;
  }, [live, apiRingkas, apiAnak, kelas, rMock, perKelasApi]);

  const daftarTemuan = useMemo(() => {
    if (!live) return temuan(r);
    const waspada = (heartApi.anak || [])
      .filter((a) => a.status === "waspada")
      .map((a) => ({ nama: a.nama, kelas: a.kelas, punya: Boolean(a.rencana) }));
    return temuan(r, { perKelas: heartApi.perKelas || [], waspada });
  }, [r, live, heartApi.anak, heartApi.perKelas]);
  const adaBaik = kelas === KELAS_WALAS || sumberData === "api";
  const semuaAnak = useMemo(() => {
    if (live) {
      const daftar = kelas === SEMUA ? apiAnak : apiAnak.filter((a) => a.kelas === kelas);
      return urutkan(daftar);
    }
    return urutkan(anakUntuk(kelas));
  }, [kelas, apiAnak, live]);

  const daftarKelas = live && perKelasApi.length
    ? perKelasApi.map((k) => ({ kelas: k.kelas, wali: k.wali }))
    : KELAS;

  const kata = cari.trim().toLowerCase();
  const tampil = semuaAnak.filter((a) => {
    if (kata) return a.nama.toLowerCase().includes(kata);
    if (aspekDipilih && (!a.heart || a.heart[aspekDipilih] === "baik")) return false;
    return cocokStatus(a, saring);
  });

  function gantiKelas(k) {
    setPilihKelas(k);
    setAspekDipilih(null);
    setSaring("ditandai");
  }

  const dataDonat = [
    { id: "baik", label: tr("Aman"), nilai: r.baik, warna: WARNA_STATUS.baik },
    { id: "perhatian", label: tr("Perlu Diperhatikan"), nilai: r.perhatian, warna: WARNA_STATUS.perhatian },
    { id: "waspada", label: tr("Perlu Perhatian Lebih"), nilai: r.waspada, warna: WARNA_STATUS.waspada },
    { id: "belum", label: tr("Belum ikut screening"), nilai: r.belum, warna: WARNA_STATUS.belum },
  ];

  const barisAspek = HEART.map((a) => {
    const x = r.perAspek[a.id];
    return {
      id: a.id,
      label: tr(a.nama),
      kiri: (
        <span className="hurufAspek" aria-hidden="true">
          {a.kode}
        </span>
      ),
      kanan: x.waspada + x.perhatian ? tr("{n} anak", { n: x.waspada + x.perhatian }) : tr("Semua Aman"),
      bagian: [
        { id: "baik", label: tr("Aman"), nilai: x.baik, warna: WARNA_STATUS.baik },
        { id: "perhatian", label: tr("Perlu Diperhatikan"), nilai: x.perhatian, warna: WARNA_STATUS.perhatian },
        { id: "waspada", label: tr("Perlu Perhatian Lebih"), nilai: x.waspada, warna: WARNA_STATUS.waspada },
      ],
    };
  });

  const sumberKolom = live && perKelasApi.length ? perKelasApi : PER_KELAS;
  const kolomKelas = sumberKolom.map((k) => ({
    id: k.kelas,
    label: k.kelas,
    atas: (k.waspada || 0) + (k.perhatian || 0),
    bagian: [
      { id: "waspada", label: tr("Perlu Perhatian Lebih"), nilai: k.waspada || 0, warna: WARNA_STATUS.waspada },
      { id: "perhatian", label: tr("Perlu Diperhatikan"), nilai: k.perhatian || 0, warna: WARNA_STATUS.perhatian },
    ],
  }));

  const judulCakupan =
    kelas === SEMUA
      ? tr("Seluruh sekolah")
      : tr("Kelas {kelas} · {wali}", {
          kelas,
          wali: WALI[kelas] || perKelasApi.find((k) => k.kelas === kelas)?.wali || tr("Wali kelas"),
        });
  const sisaBaik = kelas !== KELAS_WALAS ? r.baik : 0;

  if (live && heartApi.loading) {
    return (
      <div className={`isi ${css.layar}`}>
        <AlurBar alur="cegah" aktif="hasil" />
        <MuatLayar
          eyebrow={eyebrow}
          judul={tr("Hasil HEART")}
          lead={tr("Memuat hasil HEART...")}
          baris={5}
        />
      </div>
    );
  }

  if (live && heartApi.error && !heartApi.ringkas) {
    return (
      <div className={`isi ${css.layar}`}>
        <AlurBar alur="cegah" aktif="hasil" />
        <section className="titlerow">
          <div>
            <p className="eyebrow">{eyebrow}</p>
            <h1 className="h1">{tr("Hasil HEART")}</h1>
            <p className="lead">{heartApi.error}</p>
          </div>
        </section>
      </div>
    ); } return (
    <div className={`isi ${css.layar}`}>
      <AlurBar alur="cegah" aktif="hasil" />

      <section className="titlerow">
        <div>
          <p className="eyebrow">{eyebrow}</p>
          <h1 className="h1" data-judul-layar>
            {tr("Hasil HEART")}
          </h1>
          <p className="lead">
            {tr("{cakupan} · {n} dari {m} anak sudah ikut screening", { cakupan: judulCakupan, n: r.diskrining, m: r.anak })}
          </p>
        </div>
      </section>

      <div className="pmkontrol">
        {!walas && (
          <div className="pmkelas" role="group" aria-label={tr("Pilih kelas")}>
            {[{ kelas: SEMUA }, ...daftarKelas].map((k) => {
              const aktif = k.kelas === kelas;
              return (
                <button
                  key={k.kelas}
                  type="button"
                  className={`pmchip${aktif ? " on" : ""}`}
                  aria-pressed={aktif}
                  onClick={() => gantiKelas(k.kelas)}
                >
                  {k.kelas === SEMUA ? tr("Semua kelas") : k.kelas}
                </button>
              );
            })}
          </div>
        )}
        <label className="pmcari">
          <Ikon nama="cari" size={18} />
          <span className="sr">{tr("Cari nama anak")}</span>
          <input
            type="search"
            placeholder={walas && !live ? tr("Cari nama anak di kelas 2B") : tr("Cari nama anak")}
            value={cari}
            onChange={(e) => setCari(e.target.value)} />
        </label>
      </div>

      {/* Saat mencari nama, hanya hasil pencarian yang tampil supaya langsung terlihat di bawah kolom cari. */}
      {!kata && (
        <>
        <section className="card tcard pmringkas" aria-label={tr("Ringkasan hasil")}>
          <div className="pmdonat">
            <Donat data={dataDonat} tengah={r.diskrining} sub={tr("anak ikut screening")} ukuran={156} label={tr("Hasil HEART {nama}", { nama: judulCakupan })} />
            <Legenda data={dataDonat} kolom />
          </div>
          <div className="pmtemuan">
            <h2 className="pmjudul">{tr("Yang perlu diketahui")}</h2>
            <ul>
              {daftarTemuan.map((t) => (
                <li key={t.teks} className={`pmt ${t.nada}`}>
                  <Ikon nama={IKON_TEMUAN[t.nada]} size={16} />
                  <span>{tr(t.teks)}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <div className={kelas === SEMUA ? "duakolom" : ""}>
          <section className="card tcard" aria-label={tr("Hasil per aspek")}>
            <div className="tophead">
              <KepalaKartu ikon="hati" judul={tr("Per aspek HEART")} />
              {aspekDipilih ? (
                <button type="button" className="abtn" onClick={() => setAspekDipilih(null)}>
                  {tr("Semua aspek")}
                </button>
              ) : (
                <span className="pmket">{tr("Klik aspek untuk menyaring daftar")}</span>
              )}
            </div>
            <BatangTumpuk
              baris={barisAspek}
              terpilih={aspekDipilih}
              onPilih={(id) => setAspekDipilih((x) => (x === id ? null : id))} />
          </section>

          {kelas === SEMUA && (
            <section className="card tcard" aria-label={tr("Anak yang perlu dipantau per kelas")}>
              <div className="tophead">
                <KepalaKartu ikon="kelompok" judul={tr("Per kelas")} />
                <span className="pmket">{tr("Klik kolom untuk membuka kelas")}</span>
              </div>
              <KolomKelas kolom={kolomKelas} onPilih={gantiKelas} tinggi={120} />
              <Legenda
                data={[
                  { id: "w", label: tr("Perlu Perhatian Lebih"), nilai: r.waspada, warna: WARNA_STATUS.waspada },
                  { id: "p", label: tr("Perlu Diperhatikan"), nilai: r.perhatian, warna: WARNA_STATUS.perhatian },
                ]}
              />
            </section>
          )}
        </div>
        </>
      )}

      <section className="card tcard" aria-label={tr("Daftar anak")} data-bagian="daftar">
        <div className="tophead">
          <KepalaKartu ikon="orang" judul={kata ? tr("Hasil pencarian \"{kata}\"", { kata: cari.trim() }) : tr("Daftar anak")} />
          {!kata && (
            <div className="seg" role="group" aria-label={tr("Saring status")}>
              {pilihanStatus(r, adaBaik).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={`segb${saring === p.id ? " active" : ""}`}
                  aria-pressed={saring === p.id}
                  onClick={() => setSaring(p.id)}
                >
                  {tr(p.label)}
                </button>
              ))}
            </div>
          )}
        </div>
        {aspekDipilih && !kata && (
          <p className="pmket">{tr("Hanya anak yang ditandai pada {aspek}.", { aspek: tr(HEART.find((a) => a.id === aspekDipilih).nama) })}</p>
        )}
        {tampil.length === 0 ? (
          <p className="pmkosong">
            {kata ? tr("Tidak ada anak dengan nama itu di cakupan ini.") : tr("Tidak ada anak pada saringan ini.")}
          </p>
        ) : (
          <ul className="pmdaftar">
            {tampil.map((a) => (
              <li key={`${a.kelas}-${a.nama}`}>
                <button type="button" className="pmanak" onClick={() => setAnakBuka(a)}>
                  <span className={`av pmav ${a.status}`} aria-hidden="true">
                    {a.nama
                      .split(" ")
                      .slice(0, 2)
                      .map((k) => k[0]) .join("")}
                  </span>
                  <span className="pmnama">
                    <b>{a.nama}</b>
                    <span>{kelas === SEMUA ? tr("Kelas {kelas}", { kelas: a.kelas }) : tr(tindakAnak(a) || "Aman di semua aspek")}</span>
                  </span>
                  <span className="pmhuruf">{a.heart ? <HurufHeart heart={a.heart} /> : <span className="pmket">{tr("Belum ikut screening")}</span>}</span>
                  <PilStatus status={a.status} kecil />
                  <Ikon nama="kanan" size={18} className="pmchev" />
                </button>
              </li>
            ))}
          </ul>
        )}
        {!kata && sisaBaik > 0 && (saring === "ditandai" || saring === "semua") && !aspekDipilih && (
          <p className="pmket">{tr("{n} anak lain Aman di semua aspek.", { n: sisaBaik })}</p>
        )}
      </section>

      {anakBuka && (
        <LaciAnak
          anak={anakBuka}
          peran={peran}
          onTutup={() => setAnakBuka(null)}
          onLaporan={() =>
            pindah("anak", {
              jenis: "gulir",
              id: "hasil",
              studentId: anakBuka?.studentId || null,
              nama: anakBuka?.nama || null,
            })
          }
          onSkrining={() => pindah("skrining")} /> )}
    </div>
  );
}

/**
 * Rincian satu anak: status, peta hati, aspek yang ditandai, yang sedang dilakukan, catatan wali
 * kelas, dan tanda bahaya bila ada. Mode live: laporan lengkap tersedia untuk setiap anak lewat
 * layar Laporan anak (studentId/nama). Demo: laporan contoh lengkap hanya untuk Raka.
 */
function LaciAnak({ anak, peran, onTutup, onLaporan, onSkrining }) {
  const { checklistTambahan, tambahChecklist, toast, modeDemo, user } = useProteksi();
  const [formBuka, setFormBuka] = useState(false);
  const ditambah = checklistTambahan.filter((c) => c.anak === anak.nama && c.sumber);
  const menonjol = aspekAnak(anak);
  const tindak = tindakAnak(anak);
  const bahaya = !modeDemo ? null : tandaBahaya(anak.nama);
  const catatan = anak.data?.catatan;
  const laporanLengkap = !modeDemo || Boolean(anak.studentId) || anak.nama === "Raka Pratama";
  const meta = metaStatus(anak.status);

  return (
    <Laci label={tr("Hasil HEART {nama}", { nama: anak.nama })} onTutup={onTutup} lebar={480}>
      <KepalaLaci
        awal={
          <span className={`av pmav besar ${anak.status}`} aria-hidden="true">
            {anak.nama
              .split(" ")
              .slice(0, 2)
              .map((k) => k[0])
              .join("")}
          </span>
        }
        judul={anak.nama}
        sub={tr("Kelas {kelas} · Wali kelas {wali}", {
          kelas: anak.kelas,
          wali: (modeDemo ? WALI[anak.kelas] : anak.data?.siswa?.wali) || tr("belum ditetapkan"),
        })}
        onTutup={onTutup}
      >
        <PilStatus status={anak.status} kecil />
      </KepalaLaci>

      <div className="pmlaci">
        {anak.heart ? (
          <>
            <PetaHati hasil={anak.heart} berlabel lebar={190} label={tr("Peta HEART {nama}", { nama: anak.nama })} />
            <p className="pmarti">{tr(meta.arti || "Hasil screening belum ada.")}</p>
            {menonjol.length > 0 ? (
              <div className="pmblok">
                <h3>{tr("Aspek yang ditandai")}</h3>
                <ul className="pmaspek">
                  {menonjol.map((x) => (
                    <li key={x.aspek.id}>
                      <span>{tr(x.aspek.nama)}</span>
                      <PilStatus status={x.status} kecil />
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </>
        ) : (
          <p className="pmarti">{tr("Formulir wali kelas untuk anak ini belum masuk, jadi hasilnya belum ada.")}</p>
        )}

        {tindak && (
          <div className="pmblok">
            <h3>{tr("Yang sedang dilakukan")}</h3>
            <p>{tindak}</p>
          </div>
        )}
        {catatan && (
          <div className="pmblok">
            <h3>{tr("Catatan wali kelas terakhir")}</h3>
            <p>{tr(catatan)}</p>
          </div>
        )}
        <div className="pmblok">
          <h3>{tr("Tindak lanjut tambahan sekolah")}</h3>
          <p className="pmket">{tr("Rekomendasi Fammi sudah ada di checklist anak. Tambah bila sekolah punya langkah lain.")}</p>
          {ditambah.length > 0 && (
            <ul className="pmaspek">
              {ditambah.map((c) => (
                <li key={c.id}>
                  <span>{tr(c.judul)}</span>
                  <span className="pmket">{`${tr(PEMILIK[c.oleh].label)} · ${tr(c.waktu)}`}</span>
                </li>
              ))}
            </ul>
          )}
          {formBuka ? (
            <FormTindakLanjut
              anak={anak.nama}
              aspekAwal={menonjol[0]?.aspek.id}
              oleh={(!modeDemo && user?.name) || ORANG[peran]?.nama || "Sekolah"}
              onTambah={(b) => {
                tambahChecklist([{ ...b, studentId: anak.studentId || null }]);
                setFormBuka(false);
                toast(tr("Tindak lanjut untuk {nama} ditambahkan.", { nama: anak.nama.split(" ")[0] }));
              }}
              onBatal={() => setFormBuka(false)} /> ) : (
            <button type="button" className="ghost sm pmtambah" onClick={() => setFormBuka(true)}>
              <Ikon nama="tambah" size={16} />
              {tr("Tambah tindak lanjut sendiri")}
            </button>
          )}
        </div>
        {bahaya && (
          <div className="pmblok bahaya">
            <h3>{tr("Tanda bahaya dari formulir {sumber}", { sumber: tr(bahaya.sumber).toLowerCase() })}</h3>
            <p>
              {bahaya.selesai
                ? tr("Kasus {kasus} sudah selesai.", { kasus: bahaya.kasus })
                : tr("Ditangani sebagai kasus {kasus} oleh {oleh}.", { kasus: bahaya.kasus, oleh: bahaya.oleh })}
            </p>
          </div>
        )}
      </div>

      <div className="pmkaki">
        {laporanLengkap ? (
          <button type="button" className="btnp" onClick={onLaporan}>
            {tr("Buka laporan lengkap")}
            <Ikon nama="kanan" size={16} />
          </button>
        ) : anak.data?.tindak?.jenis === "belum" && peran !== "walas" ? (
          <button type="button" className="btnp" onClick={onSkrining}>
            {tr("Susun tindak lanjut di Screening")}
            <Ikon nama="kanan" size={16} />
          </button>
        ) : (
          <span className="pmket">{tr("Dilihat sebagai {peran}.", { peran: tr(ORANG[peran]?.peran || "sekolah") })}</span>
        )}
        <button type="button" className="ghost" onClick={onTutup}>
          {tr("Tutup")}
        </button>
      </div>
    </Laci>
  );
}
