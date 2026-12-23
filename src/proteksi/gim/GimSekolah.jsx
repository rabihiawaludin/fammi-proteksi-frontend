import { useCallback, useEffect, useRef, useState } from "react";
import { Ikon } from "../komponen";
import Wajah from "../bersama/Wajah";
import { AdeganProlog } from "./AdeganGim";
import GimPenolong from "./GimPenolong";
import GimPeta, { GimKawasan } from "./GimPeta";
import GimTempa from "./GimTempa";
import { LembarBagikan } from "./GimPoster";
import GimDefs from "./GimDefs";
import GimTur from "./GimTur";
import RuangTempat, { KabutRuang } from "./RuangTempat";


import { Bayangan, GambarNetral, GedungKecil, Kabut, Penjaga, Perisai, PerisaiSekolah } from "./GambarGim";
import { apiAktif, apiGimDaerahSekolah } from "../api/client";
import {
  BAYANGAN,
  BUKTI_MIN,
  EVOLUSI,
  GELAR,
  LENCANA,
  PENJAGA,
  PENJAGA_IDS,
  PROLOG,
  REAKSI,
  SAMBUTAN,
  SEKOLAH_DAERAH_DEMO,
  SKENARIO,
  STAT,
  STAT_IDS,
  STAT_MAKS,
  TINGKAT,
} from "./gimData";
import {
  cariMisi,
  dunia,
  gimReducer,
  kemajuan,
  langkahBerikutnya,
  misiProfil,
  namaKecil,
  namaTingkat,
  pratinjauTempa,
  profilDari,
  ringkasKarakter,
  ringkasKawasan,
  ringkasSekolah,
  tempatBerikutnya,
  tempatUntuk,
  tujuanTempa,
  urutanTempat,
  xpUntukLevel,
} from "./gimAturan";
import css from "./gim.module.css";
import { localeTanggal, tr } from "../i18n/bahasa.js";

/**
 * Gim Sekolah Proteksi untuk remaja dan orang tua (Tahap 0, data contoh tanpa Supabase). Terbuka
 * sebagai lapisan di atas aplikasi lewat kartu di Beranda; fitur aplikasi yang lain tetap seperti
 * semula. Keadaan gim dipegang aplikasinya (gimReducer) supaya Lapor Aman bisa memberi rekognisi.
 *
 * Alur: prolog, pilih karakter, pilih daerah, keping pertama, lalu main. Beranda gim langsung
 * menunjukkan sekolah yang berkabut dan petanya: tempat rawan perundungan dari gerbang sampai
 * Sekolah PROTEKSI. Karakter berdiri di tempat berkabut berikutnya; keping dari misi selalu ditempa
 * di sana. Karakter naik level dari XP misi. Setelah sekolah sendiri menyala, pemain memilih sekolah
 * sekitar untuk dibantu.
 */

const TAB_GIM = [
  { id: "peta", label: "Peta" },
  { id: "misi", label: "Misi" },
  { id: "karakter", label: "Karakter" },
  { id: "kabar", label: "Kabar" },
];

const angka = (n) => n.toLocaleString(localeTanggal());
const misiBaru = (state) => misiProfil(state).filter((m) => !state.misiSelesai[m.id]).length;
const hadiahTeks = (m) => tr("+{keping} keping · +{xp} XP", { keping: m.keping, xp: m.xp });

/**
 * Teks yang berbeda nada antara remaja (santai) dan orang tua (sopan, hangat).
 * `namaLive`: { anak, ortu, anakMuda } mengganti persona demo di mode aplikasi.
 */
/** Sebutan orang tua: Ibu/Bapak dari onboarding atau namaLive, bukan kata pertama nama akun. */
function sebutanOrtu(namaLive, stateSebut) {
  if (stateSebut === "Ibu" || stateSebut === "Bapak") return stateSebut;
  if (namaLive?.sebut === "Ibu" || namaLive?.sebut === "Bapak") return namaLive.sebut;
  const n = String(namaLive?.ortu || "").trim();
  if (/^(pak|bapak|bp\.?)\b/i.test(n)) return "Bapak";
  if (/^(bu|ibu|bunda)\b/i.test(n)) return "Ibu";
  return "Ibu";
}

function kataUntuk(p, namaLive = null, state = null) {
  const ortu = p.id === "ortu";
  const anak = namaLive?.anak || "Nia";
  const anakMuda = namaLive?.anakMuda || "anak";
  const sebut = sebutanOrtu(namaLive, state?.sebutOrtu);
  const sebutmu = `${sebut.toLowerCase()}mu`;
  const namaOrtu = namaLive?.ortu && !/^(orang\s*tua)\b/i.test(String(namaLive.ortu).trim())
    ? namaLive.ortu
    : sebut;
  return {
    ortu,
    sebut,
    kartuAwal: ortu
      ? tr("Sekolah {anak} berkabut. {sebut} bisa ikut menerangi.", { anak, sebut: tr(sebut) })
      : tr("Sekolahmu berkabut. Bantu usir, yuk."),
    bannerKita: ortu
      ? tr("Sekolah {anak} berkabut. Butuh bantuan {sebut}.", { anak, sebut: tr(sebut) })
      : tr("Sekolahmu berkabut. Butuh bantuanmu!"),
    bannerLain: (nama) =>
      ortu ? tr("{nama} berkabut. Mari bantu.", { nama }) : tr("{nama} berkabut. Bantu, yuk!", { nama }),
    bannerSub: (n, total, depan) =>
      tr("{n} dari {total} tempat masih berkabut. Paling dekat: {depan}.", { n, total, depan: tr(depan) }),
    bannerProteksi: ortu
      ? tr("Sekolah {anak} sudah jadi Sekolah PROTEKSI. Sekolah sekitar masih berkabut.", { anak })
      : tr("Sekolahmu udah jadi Sekolah PROTEKSI. Sekolah sekitar masih berkabut."),
    caraMain: ortu
      ? [
          [tr("Kerjakan misi"), tr("Setiap misi memberi keping dan XP.")],
          [tr("Tempa di tempat berkabut"), tr("Keping jadi perisai di tempat yang ditandai karakter {sebut}.", { sebut: tr(sebut) })],
          [tr("Naik level, usir kabut"), tr("Semua tempat aman, sekolah {anak} jadi Sekolah PROTEKSI.", { anak })],
        ]
      : [
          [tr("Beresin misi"), tr("Tiap misi ngasih keping dan XP.")],
          [tr("Tempa di tempat berkabut"), tr("Keping jadi perisai di tempat yang ditandai karaktermu.")],
          [tr("Naik level, usir kabut"), tr("Semua tempat aman, sekolahmu jadi Sekolah PROTEKSI.")],
        ],
    karakterJudul: ortu ? tr("Pilih karakter {sebut}", { sebut: tr(sebut) }) : tr("Pilih karaktermu"),
    karakterSub: ortu
      ? tr("Karakter {sebut} naik level setiap misi selesai.", { sebut: tr(sebut) })
      : tr("Karaktermu naik level tiap misi beres."),
    daerahJudul: ortu ? tr("{sebut} tinggal di mana?", { sebut: tr(sebut) }) : tr("Kamu tinggal di mana?"),
    daerahSub: ortu
      ? tr("Pilih kota, kecamatan, lalu centang sekolah dari data sekolah. Di peta gim nama sekolah tetap fiksi.")
      : tr("Pilih kota, kecamatan, lalu centang sekolah dari data sekolah. Di peta gim nama sekolah tetap fiksi."),
    sambutan: (sekolah, tempat) =>
      ortu
        ? tr("Di gim, sekolah {anak} bernama {sekolah}. Kabut paling dekat ada di {tempat}. Tempa keping pertama {sebut} di sana.", {
            anak,
            sekolah,
            tempat: tr(tempat),
            sebut: tr(sebut),
          })
        : tr("Di gim, sekolahmu bernama {sekolah}. Kabut paling dekat ada di {tempat}. Tempa keping pertamamu di sana.", {
            sekolah,
            tempat: tr(tempat),
          }),
    misiAwal: ortu ? tr("Kerjakan misi") : tr("Beresin misi"),
    tempaSub: ortu ? tr("Kabut di sana makin tipis.") : tr("Biar kabut di sana makin tipis."),
    bantuJudul: ortu ? tr("Pilih sekolah berikutnya") : tr("Selamatkan sekolah berikutnya"),
    bantuSub: ortu ? tr("Sekolah sekitar masih berkabut.") : tr("Sekolah sekitar masih berkabut."),
    mingguJudul: tr("Misi minggu ini selesai"),
    mingguSub: ortu ? tr("Lanjut ke minggu depan untuk misi baru.") : tr("Lanjut ke minggu depan buat misi baru."),
    misiIntro: ortu
      ? tr("Checklist {anak} adalah misi personal {sebut}. Misi Dunia Proteksi melindungi sekolah {sekolah}.", {
          anak: anakMuda,
          sebut: tr(sebut),
          sekolah: anak,
        })
      : tr("Misi personal dari hasil Screening HEART-mu, dan Misi Dunia Proteksi buat sekolahmu."),
    pribadi: ortu ? tr("Hanya {sebut} yang bisa membaca ini.", { sebut: tr(sebut) }) : tr("Cuma kamu yang bisa baca."),
    galat: ortu ? tr("Tulis sedikit lagi. Satu kalimat pendek sudah cukup.") : tr("Tulis dikit lagi. Satu kalimat pendek cukup."),
    reaksi: ortu ? tr("Bagaimana rasanya?") : tr("Gimana rasanya?"),
    cerita: ortu ? tr("Ceritakan dalam satu kalimat") : tr("Ceritain satu kalimat"),
    beres: ortu ? tr("Selesaikan") : tr("Beresin"),
    teman: p.sebut.teman,
    tanpaKeping: ortu ? tr("Kerjakan misi untuk dapat keping") : tr("Beresin misi buat dapat keping"),
    puncakKutipan: (siswa) =>
      ortu
        ? tr("\"Orang tua dan siswa memasangnya bersama,\" kata Pak Darto. \"{n} anak sekarang aman di bawahnya.\"", { n: siswa })
        : tr("\"Kalian masangnya bareng-bareng,\" kata Pak Darto. \"{n} siswa sekarang aman di bawahnya.\"", { n: siswa }),
    lencanaKosong: tr("Belum ada. Lencana pertama biasanya dari keping pertama."),
    jurusUntuk: ortu ? tr("Jurus untuk diajarkan ke {anak}", { anak }) : tr("Jurus khas"),
    bannerTunggu: ortu
      ? tr("Semua tempat sudah terang. Sekolah PROTEKSI menyala saat 80% siswa menjalankan misi.")
      : tr("Semua tempat udah terang. Sekolah PROTEKSI nyala kalau 80% siswa beresin misi."),
    bannerNyala: ortu
      ? tr("Sekolah PROTEKSI menyala. Skin keluarga terbuka saat 80% orang tua ikut menjalankan misi.")
      : tr("Sekolah PROTEKSI nyala. Ajak orang tua ikut, skin keluarga kebuka di 80%."),
    bannerKeluarga: ortu
      ? tr("Sekolah PROTEKSI berskin keluarga: siswa dan orang tua sama-sama ikut.")
      : tr("Sekolah PROTEKSI berskin keluarga. Siswa dan orang tua kompak."),
    misiDuniaKet: (tujuan) =>
      tujuan
        ? tr("Usir kabut di peta sekolah. Kepingnya ditempa di {tujuan}.", { tujuan: tr(tujuan) })
        : tr("Usir kabut di peta sekolah."),
    misiPribadiKet: ortu
      ? tr("Checklist {anak} dari hasil Screening HEART. Tiap butir +2 keping.", { anak: anakMuda })
      : tr("Tindak lanjut hasil Screening HEART-mu. Tiap misi beres +2 keping."),
    misiDuniaJudul: tr("Misi Sekolah PROTEKSI"),
    misiPribadiJudul: tr("Misi personal"),
    pribadiSama: ortu ? tr("Daftar yang sama ada di menu Checklist.") : tr("Daftar yang sama ada di menu Misi."),
    pasanganNama: ortu
      ? tr("{anak}, anak {sebut}", { anak, sebut: tr(sebut) })
      : tr("{nama}, {sebut}", { nama: namaOrtu === sebut ? tr(sebut) : namaOrtu, sebut: tr(sebutmu) }),
    pasanganBelum: ortu
      ? tr("{anak} belum mulai main.", { anak })
      : tr("{sebut} belum mulai main.", { sebut: tr(sebut) }),
    sekolahTab: ortu ? tr("Sekolah {anak}", { anak }) : tr("Sekolahku"),
    tagSekolah: ortu ? tr("Sekolah {anak}", { anak }) : tr("Sekolahmu"),
    kawasanKunci: ortu
      ? tr("Terbuka setelah sekolah {anak} jadi Sekolah PROTEKSI.", { anak })
      : tr("Terbuka setelah sekolahmu jadi Sekolah PROTEKSI."),
    pulangSekolah: ortu ? tr("Kembali ke sekolah {anak}", { anak }) : tr("Kembali ke sekolahmu"),
    kutipanKeluarga: ortu
      ? tr("Terima kasih sudah ikut menjaga bersama {anak}.", { anak })
      : tr("Kamu dan {sebut} sama-sama ikut jaga. Keren.", { sebut: tr(sebutmu) }),
    namaPasanganPeta: ortu ? anak : tr(sebut),
  };
}

/* ================================ Kartu Beranda ================================ */

/** Kartu di Beranda aplikasi: sekolah berkabut, karakter, dan badge misi baru. */
export function KartuGim({ state, onBuka, namaLive = null }) {
  const r = ringkasSekolah(state, "kita");
  const k = kataUntuk(profilDari(state), namaLive, state);
  const kar = ringkasKarakter(state);
  const main = state.fase === "main";
  const baru = main ? misiBaru(state) : 0;
  return (
    <button type="button" className={`${css.kartu} rj-kartu rj-putih rj-lebar`} onClick={onBuka}>
      <span className="gp-kartugambar">
        <GedungKecil id="kita" tingkat={r.proteksi ? 1 : 0} lebar={72} />
        {!r.proteksi && <Kabut tebal={0.85} />}
        {kar.penjaga ? (
          <span className="gp-kartupahlawan">
            <Penjaga id={kar.penjaga.id} tingkat={kar.wujud} ukuran={32} />
          </span>
        ) : (
          <span className="gp-kartuperisai">
            <Perisai tingkat={r.proteksi ? 2 : 1} bintang={r.bintang} ukuran={28} />
          </span>
        )}
      </span>
      <span className="gp-kartuteks">
        <b>{r.proteksi ? tr("Sekolah PROTEKSI") : tr("Sekolah Proteksi")}</b>
        <span>{main ? tr("Lv {level} · {n} dari {m} tempat aman", { level: kar.level, n: r.terang, m: r.total }) : k.kartuAwal}</span>
        <span className="gp-bar kecil" aria-hidden="true">
          <span style={{ width: `${(r.terang / r.total) * 100}%` }} />
        </span>
      </span>
      {baru > 0 ? (
        <span className="gp-badge" aria-label={tr("{n} misi baru", { n: baru })}>
          {baru}
        </span>
      ) : (
        <Ikon nama="kanan" size={20} />
      )}
    </button>
  );
}

/* ================================ Gim ================================ */

export default function GimSekolah({
  state,
  kirim,
  onTutup,
  onLapor,
  guruBk,
  tabAwal,
  pasangan,
  pribadi = [],
  onPribadi,
  namaLive = null,
  modeDemo = true,
  sudahScreening = true,
  sekolahAwalId = null,
}) {
  const p = profilDari(state);
  const kata = kataUntuk(p, namaLive, state);
  const anakProlog = namaLive?.anak || (p.id === "ortu" ? p.anak : null) || "anak";
  const [tab, setTab] = useState(tabAwal === "misi" ? "misi" : "peta");
  const [syarat, setSyarat] = useState(false);
  const [lihat, setLihat] = useState("sekolah");
  const [detail, setDetail] = useState(null);
  const [misiBuka, setMisiBuka] = useState(null);
  const [tempa, setTempa] = useState(null);
  const [hadiah, setHadiah] = useState(null);
  // Walkthrough "kenapa ikut Sekolah PROTEKSI": terbuka sendiri sekali di awal, lalu lewat tombol info.
  const [tur, setTur] = useState(!state.caraMainTerlihat);
  const [bagikan, setBagikan] = useState(false);
  const [kabarDibaca, setKabarDibaca] = useState(0);
  const [toast, setToast] = useState(null);
  // Live: null = masih memuat (jangan flash data demo Bandung). Demo: SEKOLAH_DAERAH_DEMO.
  const [daftarSekolah, setDaftarSekolah] = useState(modeDemo ? SEKOLAH_DAERAH_DEMO : null);
  const [muatDaerah, setMuatDaerah] = useState(() => !modeDemo && apiAktif());
  const [sekolahAwal, setSekolahAwal] = useState(sekolahAwalId);
  const timer = useRef(null);
  const gulir = useRef(null);

  useEffect(() => {
    if (modeDemo || !apiAktif()) {
      setDaftarSekolah(SEKOLAH_DAERAH_DEMO);
      setMuatDaerah(false);
      return undefined;
    }
    let hidup = true;
    setMuatDaerah(true);
    apiGimDaerahSekolah()
      .then((res) => {
        if (!hidup) return;
        const data = Array.isArray(res?.data) ? res.data : [];
        setDaftarSekolah(data);
        if (res?.school_id != null && sekolahAwalId == null) setSekolahAwal(res.school_id);
      })
      .catch(() => {
        if (hidup) setDaftarSekolah([]);
      })
      .finally(() => {
        if (hidup) setMuatDaerah(false);
      });
    return () => {
      hidup = false;
    };
  }, [modeDemo, sekolahAwalId]);

  const beriTahu = useCallback((teks) => {
    window.clearTimeout(timer.current);
    setToast({ teks, n: Date.now() });
    timer.current = window.setTimeout(() => setToast(null), 3200);
  }, []);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const nama = (id) => tempatUntuk(state, id).nama;

  function pilihTab(id, sub = "sekolah") {
    setTab(id);
    if (id === "peta") setLihat(sub);
    if (id === "kabar") setKabarDibaca(state.nKabar);
    if (gulir.current) gulir.current.scrollTop = 0;
  }

  /** Semua keping ditempa dulu di tempat tujuan; perisai baru dipasang setelah tempa selesai. */
  function mulaiTempa() {
    const pr = pratinjauTempa(state);
    if (pr) setTempa(pr);
  }

  function selesaiTempa() {
    const pr = tempa;
    kirim({ jenis: "tempa" });
    setTempa(null);
    setDetail(null);
    const sesudah = gimReducer(state, { jenis: "tempa" });
    const depan = tempatBerikutnya(sesudah);
    if (pr.terang) {
      beriTahu(
        depan
          ? tr("{tempat} terang. Berikutnya: {berikut}.", { tempat: tr(nama(pr.id)), berikut: tr(namaKecil(nama(depan))) })
          : tr("{tempat} terang.", { tempat: tr(nama(pr.id)) }),
      );
    } else {
      beriTahu(
        pr.naik
          ? tr("{tempat} naik ke {tingkat}.", { tempat: tr(nama(pr.id)), tingkat: tr(namaTingkat(pr.ke)) })
          : tr("{n} keping masuk ke {tempat}.", { n: pr.n, tempat: tr(namaKecil(nama(pr.id))) }),
      );
    }
  }

  function selesaiMisi(id) {
    const aksi = { jenis: "misiSelesai", id };
    const sesudah = gimReducer(state, aksi);
    kirim(aksi);
    setMisiBuka(null);
    setHadiah({ misi: cariMisi(id), tujuan: tujuanTempa(sesudah) });
  }

  function majukan() {
    kirim({ jenis: "majukanMinggu" });
    beriTahu(kata.ortu ? tr("Seminggu berlalu. Keluarga dan siswa lain ikut menyumbang.") : tr("Seminggu lewat. Warga sekolah ikut nyumbang."));
  }

  function bantu(id) {
    kirim({ jenis: "bantuSekolah", id });
    pilihTab("peta", "sekolah");
    beriTahu(tr("Sekarang {siapa} bantu {sekolah}.", { siapa: kata.ortu ? tr("Ibu") : tr("kamu"), sekolah: dunia(state).sekolah[id] }));
  }

  function tutupTur() {
    setTur(false);
    if (!state.caraMainTerlihat) kirim({ jenis: "lihatCaraMain" });
  }

  const r = ringkasSekolah(state);
  const kw = ringkasKawasan(state);
  const d = dunia(state);
  const kar = ringkasKarakter(state);
  const main = state.fase === "main";
  const naikLevel = main && state.naikLevel && !tempa ? state.naikLevel : null;
  const puncak = main && !naikLevel && !tempa && r.proteksi && !state.dirayakan[state.aktif];
  const puncakKawasan = main && !naikLevel && !puncak && kw.kawasanProteksi && !state.kawasanDirayakan;
  const nMisi = misiBaru(state) + pribadi.filter((m) => !m.selesai).length;
  const rKita = ringkasSekolah(state, "kita");
  const puncakKeluarga = main && !naikLevel && !tempa && !puncak && rKita.skin === "keluarga" && state.dirayakan.kita && !state.dirayakan["kita-keluarga"];
  const misiTerbuka = misiBuka ? cariMisi(misiBuka) : null;

  return (
    <div className={css.gim} role="dialog" aria-modal="true" aria-label={tr("Gim Sekolah Proteksi")}>
      <GimDefs />
      <header className="gp-kepala">
        <button type="button" className="gp-ikonb" onClick={onTutup} aria-label={tr("Kembali ke aplikasi")}>
          <Ikon nama="kembali" size={20} />
        </button>
        {main && kar.penjaga ? (
          <button type="button" className="gp-hud" onClick={() => pilihTab("karakter")} aria-label={tr("{nama}, level {level}. Buka karakter", { nama: tr(kar.penjaga.nama), level: kar.level })}>
            <span className="gp-hudwajah">
              <Penjaga id={kar.penjaga.id} tingkat={kar.wujud} ukuran={32} />
            </span>
            <span className="gp-hudteks">
              <b>{tr("Lv {level} · {gelar}", { level: kar.level, gelar: tr(kar.gelar) })}</b>
              <span className="gp-bar kecil xp" aria-hidden="true">
                <span style={{ width: `${kar.persen}%` }} />
              </span>
            </span>
          </button>
        ) : (
          <b className="gp-judul">{tr("Sekolah Proteksi")}</b>
        )}
        <span className="gp-chip" title={tr("Keping yang belum ditempa")}>
          <Perisai tingkat={1} ukuran={16} />
          {state.keping}
        </span>
        {state.caraMainTerlihat && (
          <button type="button" className="gp-ikonb kecil" onClick={() => setTur(true)} aria-label={tr("Kenapa ikut Sekolah PROTEKSI dan cara main")}>
            <Ikon nama="info" size={18} />
          </button>
        )}
      </header>

      {state.fase === "prolog" && (
        <Prolog
          panel={PROLOG[p.id]}
          anak={anakProlog}
          onMulai={() => kirim({ jenis: "mulai", sudahScreening: Boolean(sudahScreening) })}
        />
      )}
      {state.fase === "karakter" && <PilihKarakter kata={kata} onPilih={(id) => kirim({ jenis: "pilihKarakter", id })} />}
      {state.fase === "sebut" && (
        <PilihSebut
          kata={kata}
          onPilih={(sebut) => kirim({ jenis: "pilihSebut", sebut })}
        />
      )}
      {state.fase === "daerah" && (
        <PilihDaerah
          kata={kata}
          daftarSekolah={daftarSekolah || []}
          memuat={muatDaerah}
          sekolahAwalId={sekolahAwal}
          onPilih={(kota, kecamatan, sekolah) => kirim({ jenis: "pilihDaerah", kota, kecamatan, sekolah })}
        />
      )}
      {state.fase === "sambutan" && <Sambutan state={state} kata={kata} sekolah={d.sekolah.kita} onTempa={mulaiTempa} />}
      {main && (
        <>
          <nav className="gp-tab" aria-label={tr("Menu gim")}>
            {TAB_GIM.map((t) => (
              <button key={t.id} type="button" className={tab === t.id ? "on" : ""} aria-pressed={tab === t.id} onClick={() => pilihTab(t.id)}>
                {tr(t.label)}
                {t.id === "misi" && nMisi > 0 && <i className="gp-badge kecil">{nMisi}</i>}
                {t.id === "kabar" && state.nKabar > kabarDibaca && tab !== "kabar" && <i className="gp-titik" aria-label={tr("Ada kabar baru")} />}
              </button>
            ))}
          </nav>
          <div ref={gulir} className="gp-gulir">
            {tab === "peta" && (
              <>
                <div className="gp-isi rapat">
                  <div className="gp-segmen" role="tablist" aria-label={tr("Pilih peta")}>
                    <button type="button" role="tab" aria-selected={lihat === "sekolah"} className={lihat === "sekolah" ? "on" : ""} onClick={() => setLihat("sekolah")}>
                      {state.aktif === "kita" ? kata.sekolahTab : tr("Sedang dibantu")}
                    </button>
                    <button type="button" role="tab" aria-selected={lihat === "kawasan"} className={lihat === "kawasan" ? "on" : ""} onClick={() => setLihat("kawasan")}>
                      {tr("Sekolah sekitar")}
                      {ringkasSekolah(state, "kita").proteksi && state.aktif === "kita" && kw.proteksi < kw.total && <i className="gp-titik" aria-label={tr("Bisa dibantu")} />}
                    </button>
                  </div>
                </div>
                {lihat === "sekolah" ? (
                  <TabPeta
                    state={state}
                    kata={kata}
                    pasangan={pasangan}
                    modeDemo={modeDemo}
                    onSyarat={() => setSyarat(true)}
                    namaSekolah={d.sekolah[state.aktif]}
                    onTempat={setDetail}
                    onMisi={setMisiBuka}
                    onTempa={mulaiTempa}
                    onMinggu={majukan}
                    onKawasan={() => setLihat("kawasan")} /> ) : (
                  <GimKawasan state={state} kata={kata} onBantu={bantu} onPulang={() => { kirim({ jenis: "pulangSekolah" }); setLihat("sekolah"); }} />
                )}
              </>
            )}
            {tab === "misi" && (
              <>
                <LangkahBerikutnya state={state} kata={kata} onMisi={setMisiBuka} onTempa={mulaiTempa} onMinggu={majukan} onKawasan={() => pilihTab("peta", "kawasan")} />
                <TabMisi state={state} kata={kata} onMisi={setMisiBuka} pribadi={pribadi} onPribadi={onPribadi} />
              </>
            )}
            {tab === "karakter" && <TabKarakter state={state} kata={kata} pasangan={pasangan} onBagikan={() => setBagikan(true)} />}
            {tab === "kabar" && <TabKabar state={state} />}
          </div>
        </>
      )}

      {detail && (
        <DetailTempat
          id={detail}
          state={state}
          kata={kata}
          onTutup={() => setDetail(null)}
          onTempa={mulaiTempa}
          onBuka={setDetail}
          onMisi={() => {
            setDetail(null);
            pilihTab("misi");
          }}
        />
      )}

      {misiTerbuka?.jenis === "Misi Penolong" && (
        <GimPenolong
          skenario={SKENARIO[misiTerbuka.id]}
          hadiah={hadiahTeks(misiTerbuka)}
          onTutup={() => setMisiBuka(null)}
          onSelesai={() => selesaiMisi(misiTerbuka.id)}
          onLapor={onLapor}
          guruBk={guruBk}
        />
      )}
      {misiTerbuka && misiTerbuka.jenis !== "Misi Penolong" && <LembarMisi misi={misiTerbuka} kata={kata} onTutup={() => setMisiBuka(null)} onSelesai={() => selesaiMisi(misiTerbuka.id)} />}

      {hadiah && (
        <LembarHadiah
          hadiah={hadiah}
          namaTujuan={hadiah.tujuan ? nama(hadiah.tujuan) : null}
          onTempa={() => {
            setHadiah(null);
            mulaiTempa();
          }}
          onTutup={() => setHadiah(null)}
        />
      )}

      {tempa && (
        <GimTempa
          nama={nama(tempa.id)}
          penjaga={tempatUntuk(state, tempa.id).penjaga}
          tempat={tempa.id}
          pratinjau={tempa}
          ortu={kata.ortu}
          onSelesai={selesaiTempa}
          onBatal={() => setTempa(null)}
        />
      )}

      {tur && <GimTur profil={p.id} kata={kata} onSelesai={tutupTur} />}

      {naikLevel && (
        <NaikLevel
          naik={naikLevel}
          kar={kar}
          kata={kata}
          onTutup={() => kirim({ jenis: "tutupNaikLevel" })}
          onBagikan={() => {
            kirim({ jenis: "tutupNaikLevel" });
            setBagikan(true);
          }}
        />
      )}

      {bagikan && <LembarBagikan state={state} onTutup={() => setBagikan(false)} onToast={beriTahu} />}

      {puncak && (
        <Puncak
          judul={tr("SEKOLAH PROTEKSI")}
          skin={r.skin === "keluarga" ? "keluarga" : "nyala"}
          sub={d.sekolah[state.aktif]}
          teks={tr("Kabut terakhir hilang. Semua bayangan jadi kunang-kunang di atas gerbang.")}
          kutipan={kata.puncakKutipan(angka(r.siswa))}
          bintang={r.bintang}
          aksi={kw.kawasanProteksi ? tr("Lihat sekolah") : kata.bantuJudul}
          aksiLain={kw.kawasanProteksi ? null : tr("Lihat sekolah ini")}
          onLanjut={() => {
            kirim({ jenis: "rayakan", id: state.aktif });
            if (!kw.kawasanProteksi) pilihTab("peta", "kawasan");
          }}
          onLain={() => kirim({ jenis: "rayakan", id: state.aktif })}
          onBagikan={() => {
            kirim({ jenis: "rayakan", id: state.aktif });
            setBagikan(true);
          }}
        />
      )}
      {syarat && <LembarSyarat state={state} kata={kata} onTutup={() => setSyarat(false)} />}

      {puncakKeluarga && (
        <Puncak
          judul={tr("SKIN KELUARGA")}
          sub={d.sekolah.kita}
          skin="keluarga"
          teks={tr("80% orang tua ikut menjalankan misi. Sekolah PROTEKSI kini berskin keluarga: perisai bersayap dan bermahkota.")}
          kutipan={kata.kutipanKeluarga}
          bintang={rKita.bintang}
          aksi={tr("Lihat sekolah")}
          onLanjut={() => kirim({ jenis: "rayakan", id: "kita-keluarga" })}
          onBagikan={() => {
            kirim({ jenis: "rayakan", id: "kita-keluarga" });
            setBagikan(true);
          }}
        />
      )}

      {puncakKawasan && (
        <Puncak
          judul={tr("KAWASAN PROTEKSI")}
          sub={d.kawasan}
          teks={tr("Semua sekolah di kawasan ini sudah menyala. Para penjaga berkumpul di lapangan.")}
          kutipan={kata.ortu ? tr("Terima kasih sudah ikut menjaga, Bu.") : tr("Makasih udah ikut jaga sampai akhir.")}
          bintang={0}
          aksi={tr("Lihat kawasan")}
          onLanjut={() => {
            kirim({ jenis: "rayakanKawasan" });
            pilihTab("peta", "kawasan");
          }}
        />
      )}

      <div className="gp-toastwadah" role="status">
        {toast && (
          <div key={toast.n} className="gp-toast">
            <Ikon nama="sukses" size={18} />
            {tr(toast.teks)}
          </div>
        )}
      </div>
    </div>
  );
}

/* ================================ Onboarding ================================ */

function teksProlog(teks, anak) {
  return tr(teks, { anak: anak || "anak" });
}

function Prolog({ panel, onMulai, anak = "anak" }) {
  const [i, setI] = useState(0);
  const pn = panel[i];
  const akhir = i === panel.length - 1;
  return (
    <div className="gp-prolog">
      <div className="gp-panggungadegan besar" key={pn.id}>
        <AdeganProlog adegan={pn.adegan} />
        {pn.tokoh && <span className="gp-tokohpanel">{tr(pn.tokoh)}</span>}
      </div>
      <p className="gp-proloteks" key={`t${pn.id}`}>
        {teksProlog(pn.teks, anak)}
      </p>
      <div className="gp-titikbaris" aria-label={tr("Panel {n} dari {m}", { n: i + 1, m: panel.length })}>
        {panel.map((x, n) => (
          <i key={x.id} className={n === i ? "on" : ""} />
        ))}
      </div>
      <div className="gp-isi-spasi" />
      <div className="gp-duatombol">
        {!akhir && (
          <button type="button" className="gp-tombol lembut" onClick={() => setI(panel.length - 1)}>
            {tr("Lewati")}
          </button>
        )}
        <button type="button" className="gp-tombol" onClick={() => (akhir ? onMulai() : setI(i + 1))}>
          {akhir ? tr("Mulai") : tr("Lanjut")}
        </button>
      </div>
    </div>
  );
}

/** Langkah onboarding 1 dari 3: memilih karakter dari enam penjaga. */
/** Onboarding: sebutan Ibu atau Bapak (disimpan bersama keluarga). */
function PilihSebut({ kata, onPilih }) {
  const [pilih, setPilih] = useState(null);
  return (
    <div className="gp-prolog kiri">
      <p className="gp-langkah">{tr("Sebelum daerah")}</p>
      <h2 className="gp-judulbesar kiri">{kata.ortu ? tr("Panggilannya apa?") : tr("Orang tuamu dipanggil apa?")}</h2>
      <p className="gp-paragraf kiri">{tr("Dipakai di peta dan kartu pasangan. Bukan dari nama akun.")}</p>
      <div className="gp-reaksi" role="radiogroup" aria-label={tr("Sebutan orang tua")}>
        {["Ibu", "Bapak"].map((s) => (
          <button key={s} type="button" role="radio" aria-checked={pilih === s} className={pilih === s ? "on" : ""} onClick={() => setPilih(s)}>
            {tr(s)}
          </button>
        ))}
      </div>
      <button type="button" className="gp-tombol" disabled={!pilih} onClick={() => onPilih(pilih)}>
        {pilih ? tr("Lanjut sebagai {sebut}", { sebut: tr(pilih) }) : tr("Pilih Ibu atau Bapak")}
      </button>
    </div>
  );
}

function PilihKarakter({ kata, onPilih }) {
  const [pilih, setPilih] = useState(null);
  const pj = pilih ? PENJAGA[pilih] : null;
  return (
    <div className="gp-prolog kiri">
      <div className="gp-langkahonboarding" aria-hidden="true">
        <i className="on" />
        <i />
        <i />
      </div>
      <h2 className="gp-judulbesar kiri">{kata.karakterJudul}</h2>
      <p className="gp-paragraf kiri">{kata.karakterSub}</p>
      <div className="gp-pilihkarakter" role="radiogroup" aria-label={kata.karakterJudul}>
        {PENJAGA_IDS.map((id) => {
          const x = PENJAGA[id];
          return (
            <button key={id} type="button" role="radio" aria-checked={pilih === id} className={pilih === id ? "on" : ""} onClick={() => setPilih(id)}>
              <Penjaga id={id} tingkat={pilih === id ? 3 : 2} ukuran={56} />
              <b>{tr(x.nama)}</b>
              <span className="gp-peran">{tr(x.peran)}</span>
            </button>
          );
        })}
      </div>
      {pj && (
        <div className="gp-karakterinfo" key={pj.id}>
          <span className="gp-teks">
            <b>{`${tr(pj.nama)} · ${tr(pj.peran)}`}</b>
            <span>{tr("{ket} Jurus khas: {jurus}. Kuat di {stat}.", { ket: tr(pj.ket), jurus: tr(pj.namaJurus), stat: tr(STAT[pj.stat].label) })}</span>
          </span>
        </div>
      )}
      <div className="gp-isi-spasi" />
      <button type="button" className="gp-tombol" disabled={!pj} onClick={() => onPilih(pilih)}>
        {pj ? tr("Pilih {nama}", { nama: tr(pj.nama) }) : tr("Pilih satu karakter")}
      </button>
    </div>
  );
}

/** Unik + urut dari daftar sekolah master. */
function unikUrut(nilai) {
  return [...new Set(nilai.filter(Boolean))].sort((a, b) => String(a).localeCompare(String(b), "id"));
}

/** Langkah onboarding: dropdown kota & kecamatan dari master sekolah, lalu pilih satu sekolah. */
function PilihDaerah({ kata, daftarSekolah = [], memuat = false, sekolahAwalId = null, onPilih }) {
  const sumber = Array.isArray(daftarSekolah) ? daftarSekolah : [];
  const daftarKota = unikUrut(sumber.map((s) => s.kota));
  const [kota, setKota] = useState("");
  const [kecamatan, setKecamatan] = useState("");
  const [pilihId, setPilihId] = useState(null);

  const daftarKec = unikUrut(sumber.filter((s) => s.kota === kota).map((s) => s.kecamatan || "Lainnya"));
  const daftarSek = sumber.filter(
    (s) => s.kota === kota && (s.kecamatan || "Lainnya") === kecamatan,
  );

  useEffect(() => {
    if (memuat || !sekolahAwalId || kota) return;
    const awal = sumber.find((s) => String(s.id) === String(sekolahAwalId));
    if (!awal?.kota) return;
    setKota(awal.kota);
    setKecamatan(awal.kecamatan || "Lainnya");
    setPilihId(String(awal.id));
  }, [memuat, sekolahAwalId, sumber, kota]);

  function gantiKota(nilai) {
    setKota(nilai);
    setKecamatan("");
    setPilihId(null);
  }

  function gantiKecamatan(nilai) {
    setKecamatan(nilai);
    setPilihId(null);
  }

  const dipilih = daftarSek.find((s) => String(s.id) === String(pilihId));
  const siap = Boolean(kota && kecamatan && dipilih);

  if (memuat) {
    return (
      <div className="gp-prolog kiri">
        <div className="gp-langkahonboarding" aria-hidden="true">
          <i className="on" />
          <i className="on" />
          <i />
        </div>
        <h2 className="gp-judulbesar kiri">{kata.daerahJudul}</h2>
        <p className="gp-paragraf kiri">{tr("Memuat daftar sekolah…")}</p>
      </div>
    ); } return (
    <div className="gp-prolog kiri">
      <div className="gp-langkahonboarding" aria-hidden="true">
        <i className="on" />
        <i className="on" />
        <i />
      </div>
      <h2 className="gp-judulbesar kiri">{kata.daerahJudul}</h2>
      <p className="gp-paragraf kiri">{kata.daerahSub}</p>

      {sumber.length === 0 ? (
        <p className="gp-ket">{tr("Belum ada data sekolah dengan kota. Lengkapi di CMS dulu.")}</p>
      ) : (
        <>
          <label className="gp-field">
            <span className="gp-bagian">{tr("Kota atau kabupaten")}</span>
            <select
              className="gp-select"
              value={kota}
              onChange={(e) => gantiKota(e.target.value)}
              aria-label={tr("Kota atau kabupaten")}
            >
              <option value="">{tr("Pilih kota")}</option>
              {daftarKota.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </label>

          <label className="gp-field">
            <span className="gp-bagian">{tr("Kecamatan")}</span>
            <select
              className="gp-select"
              value={kecamatan}
              onChange={(e) => gantiKecamatan(e.target.value)}
              disabled={!kota}
              aria-label={tr("Kecamatan")}
            >
              <option value="">{kota ? tr("Pilih kecamatan") : tr("Pilih kota dulu")}</option>
              {daftarKec.map((k) => (
                <option key={k} value={k}>
                  {k === "Lainnya" ? tr(k) : k}
                </option>
              ))}
            </select>
          </label>

          {kecamatan && (
            <fieldset className="gp-pilihan">
              <legend className="gp-bagian">{tr("Sekolah di {kecamatan}", { kecamatan: kecamatan === "Lainnya" ? tr("Lainnya") : kecamatan })}</legend>
              {daftarSek.length === 0 ? (
                <p className="gp-ket">{tr("Belum ada sekolah di kecamatan ini. Lengkapi data sekolah di CMS.")}</p>
              ) : (
                <ul className="gp-sekolahlist" role="radiogroup" aria-label={tr("Pilih satu sekolah")}>
                  {daftarSek.map((s) => {
                    const on = String(pilihId) === String(s.id);
                    return (
                      <li key={s.id}>
                        <label className={`gp-sekolah gp-sekolahpilih${on ? " aktif" : ""}`}>
                          <span className="gp-sekolahgambar" aria-hidden="true">
                            <GedungKecil id="kita" tingkat={on ? 1 : 0} lebar={56} />
                            {!on && <Kabut tebal={0.85} />}
                          </span>
                          <span className="gp-teks">
                            <b>{s.nama}</b>
                            {s.jenjang ? <span>{s.jenjang}</span> : null}
                          </span>
                          <input
                            type="radio"
                            name="sekolah-gim-daerah"
                            className="gp-ceklissekolah"
                            checked={on}
                            onChange={() => setPilihId(String(s.id))}
                            aria-label={tr("Pilih {nama}", { nama: s.nama })}
                          />
                        </label>
                      </li>
                    );
                  })}
                </ul>
              )}
            </fieldset>
          )}
        </>
      )}

      <div className="gp-isi-spasi" />
      <button
        type="button"
        className="gp-tombol"
        disabled={!siap}
        onClick={() => onPilih(kota, kecamatan, [dipilih])}
      >
        {tr("Lanjut")}
      </button>
    </div>
  );
}

/** Langkah onboarding 3 dari 3: keping pertama dari Screening HEART (bila sudah diisi), ditempa di tempat berkabut terdekat. */
function Sambutan({ state, kata, sekolah, onTempa }) {
  const depan = tempatBerikutnya(state);
  const def = tempatUntuk(state, depan);
  const k = kemajuan(state, depan);
  const kar = ringkasKarakter(state);
  const keping =
    typeof state.sambutanKeping === "number" ? state.sambutanKeping : SAMBUTAN.keping;
  return (
    <div className="gp-prolog">
      <div className="gp-langkahonboarding" aria-hidden="true">
        <i className="on" />
        <i className="on" />
        <i className="on" />
      </div>
      <div className="gp-adegan kecil" aria-hidden="true">
        <svg className="gp-ruangdetail" viewBox="0 0 360 300" preserveAspectRatio="xMidYMid slice">
          <RuangTempat id={depan} />
          <KabutRuang tebal={1} />
          <rect width="360" height="300" fill="url(#gpr-vinyet)" />
        </svg>
        <span className="gp-adeganbayangankiri">
          <Bayangan id={def.bayangan} ukuran={44} />
        </span>
        {kar.penjaga && (
          <span className="gp-adeganpahlawan">
            <Penjaga id={kar.penjaga.id} tingkat={kar.wujud} ukuran={56} />
          </span>
        )}
      </div>
      <h2 className="gp-judulbesar">
        {keping > 0 ? tr("+{keping} keping dari Screening HEART", { keping }) : tr("Siap jaga sekolahmu")}
      </h2>
      <p className="gp-proloteks kecil">{kata.sambutan(sekolah, namaKecil(def.nama))}</p>
      <p className="gp-ket tengah">{tr("{nama}: kurang {n} keping lagi", { nama: tr(def.nama), n: k.sisa })}</p>
      <div className="gp-isi-spasi" />
      <button type="button" className="gp-tombol" onClick={onTempa}>
        {tr("Tempa sekarang")}
      </button>
    </div>
  );
}

/* ================================ Peta ================================ */

const persen = (v) => Math.floor(v * 100);

/** Dua bilah warga sekolah: siswa dan orang tua yang sudah menjalankan misi, dengan garis target 80%. */
function WargaMini({ w }) {
  return (
    <div className="gp-warga">
      {[
        ["Siswa", w.siswa],
        ["Orang tua", w.ortu],
      ].map(([label, v]) => (
        <div key={label} className={`gp-wargabaris${v >= 0.8 ? " cukup" : ""}`}>
          <span>{tr(label)}</span>
          <span className="gp-wargabar" aria-hidden="true">
            <span style={{ width: `${Math.min(100, v * 100)}%` }} />
            <i />
          </span>
          <b>{`${persen(v)}%`}</b>
        </div>
      ))}
    </div>
  );
}

/** Beranda gim: ajakan sekolah berkabut, satu langkah berikutnya, lalu peta tempat rawan. */
function TabPeta({ state, kata, namaSekolah, pasangan, modeDemo = true, onTempat, onMisi, onTempa, onMinggu, onKawasan, onSyarat }) {
  const r = ringkasSekolah(state);
  const depan = tempatBerikutnya(state);
  const kita = state.aktif === "kita";
  const terang = r.proteksi;
  let judul;
  let sub = null;
  if (!r.semuaTerang) {
    judul = kita ? kata.bannerKita : kata.bannerLain(namaSekolah);
    sub = kata.bannerSub(r.berkabut, r.total, namaKecil(tempatUntuk(state, depan).nama));
  } else if (!r.proteksi) judul = kata.bannerTunggu;
  else if (!kita) judul = kata.bannerProteksi;
  else judul = r.skin === "keluarga" ? kata.bannerKeluarga : kata.bannerNyala;
  return (
    <>
      <div className="gp-isi rapat">
        <section className={`gp-banner${terang ? " terang" : ""}`} aria-label={tr("Status sekolah")}>
          {terang ? (
            <span className="gp-bannerperisai" aria-hidden="true">
              <PerisaiSekolah skin={r.skin} ukuran={56} />
            </span>
          ) : (
            <>
              <Kabut tebal={0.7} />
              <span className="gp-bannerbayangan" aria-hidden="true">
                <Bayangan id={depan ? tempatUntuk(state, depan).bayangan : "sepi"} ukuran={44} />
              </span>
            </>
          )}
          <span className="gp-teks">
            <span className="gp-label">{tr("{sekolah} · minggu {n}", { sekolah: namaSekolah, n: state.minggu })}</span>
            <b>{judul}</b>
            {sub && <span>{sub}</span>}
            {kita && r.warga && (
              <button type="button" className="gp-wargatombol" onClick={onSyarat} aria-label={tr("Lihat syarat Sekolah PROTEKSI")}>
                <WargaMini w={r.warga} />
              </button>
            )}
          </span>
        </section>
      </div>
      <LangkahBerikutnya state={state} kata={kata} onMisi={onMisi} onTempa={onTempa} onMinggu={onMinggu} onKawasan={onKawasan} />
      <div className="gp-isi">
        <GimPeta state={state} pasangan={pasangan} namaPasangan={kata.namaPasanganPeta} onTempat={onTempat} onUjung={() => (kita ? onSyarat() : onKawasan())} />
        <ul className="gp-legenda" aria-label={tr("Keterangan peta")}>
          <li>
            <Perisai tingkat={1} ukuran={16} />
            {tr("Terlindungi")}
          </li>
          <li>
            <Perisai tingkat={0} ukuran={16} />
            {tr("Berkabut")}
          </li>
          <li>
            <i className="gp-legendakini" aria-hidden="true" />
            {tr("Tujuan kepingmu")}
          </li>
        </ul>
        <p className="gp-ket">{tr("Ketuk tempat atau Sekolah PROTEKSI untuk melihat detailnya.")}</p>
        {modeDemo && (
          <div className="gp-majukan">
            <button type="button" className="gp-tombol lembut" onClick={onMinggu}>
              <Ikon nama="jam" size={18} />
              {tr("Lanjut ke minggu depan")}
            </button>
            <p className="gp-ket tengah">{tr("Demo: warga sekolah ikut menyumbang, laporan dibaca, misi baru muncul.")}</p>
          </div>
        )}
      </div>
    </>
  );
}

/** Syarat Sekolah PROTEKSI: tempat terang, 80% siswa, dan 80% orang tua untuk skin keluarga. */
function LembarSyarat({ state, kata, onTutup }) {
  const r = ringkasSekolah(state, "kita");
  const w = r.warga;
  const baris = [
    { id: "tempat", judul: tr("Semua tempat terlindungi"), nilai: `${r.terang}/${r.total}`, isi: r.terang / r.total, beres: r.semuaTerang, ket: tr("Langkah pertama: usir kabut di peta.") },
    { id: "siswa", judul: tr("80% siswa menjalankan misi"), nilai: `${persen(w.siswa)}% · ${w.nSiswa}/${w.totalSiswa}`, isi: Math.min(1, w.siswa / 0.8), beres: w.siswa >= 0.8, ket: tr("Syarat Sekolah PROTEKSI benar-benar menyala.") },
    { id: "ortu", judul: tr("80% orang tua menjalankan misi"), nilai: `${persen(w.ortu)}% · ${w.nOrtu}/${w.totalOrtu}`, isi: Math.min(1, w.ortu / 0.8), beres: w.ortu >= 0.8, ket: tr("Membuka skin keluarga yang jauh lebih megah.") }, ]; return (
    <div className="gp-lapis" onClick={onTutup}>
      <section className="gp-laci" role="dialog" aria-modal="true" aria-label={tr("Syarat Sekolah PROTEKSI")} onClick={(e) => e.stopPropagation()}>
        <span className="gp-pegangan" aria-hidden="true" />
        <div className="gp-lacikepala">
          <div>
            <span className="gp-label">{tr("Ujung peta")}</span>
            <h2 className="gp-judulkartu">{tr("Syarat Sekolah PROTEKSI")}</h2>
          </div>
          <button type="button" className="gp-ikonb" onClick={onTutup} aria-label={tr("Tutup")}>
            <Ikon nama="tutup" size={20} />
          </button>
        </div>
        <ol className="gp-skin" aria-label={tr("Tiga tampilan Sekolah PROTEKSI")}>
          {[
            ["redup", "Belum menyala"],
            ["nyala", "Menyala"],
            ["keluarga", "Skin keluarga"],
          ].map(([id, label]) => (
            <li key={id} className={r.skin === id ? "kini" : ""}>
              <PerisaiSekolah skin={id} ukuran={64} />
              <span>{tr(label)}</span>
            </li>
          ))}
        </ol>
        <ul className="gp-syaratlist">
          {baris.map((b) => (
            <li key={b.id} className={b.beres ? "beres" : ""}>
              <Ikon nama={b.beres ? "centang" : "jam"} size={18} />
              <span className="gp-teks">
                <span className="gp-barisjudul">
                  <b>{tr(b.judul)}</b>
                  <em>{b.nilai}</em>
                </span>
                <span className="gp-bar kecil" aria-hidden="true">
                  <span style={{ width: `${b.isi * 100}%` }} />
                </span>
                <span>{tr(b.ket)}</span>
              </span>
            </li>
          ))}
        </ul>
        <p className="gp-ket">{kata.ortu ? tr("Misi personal dan Misi Dunia Proteksi sama-sama dihitung. Satu orang dihitung sekali.") : tr("Misi personal dan Misi Dunia Proteksi sama-sama dihitung. Satu orang dihitung sekali.")}</p>
        <div className="gp-lacikaki">
          <button type="button" className="gp-tombol" onClick={onTutup}>
            {tr("Oke")}
          </button>
        </div>
      </section>
    </div>
  );
}

/** Kartu satu aksi yang paling penting sekarang: tempa, bantu sekolah lain, kerjakan misi, atau ganti minggu. */
function LangkahBerikutnya({ state, kata, onMisi, onTempa, onMinggu, onKawasan }) {
  const l = langkahBerikutnya(state);
  if (!l) return null;
  let judul;
  let sub;
  let tombol;
  let aksi;
  if (l.jenis === "tempa") {
    judul = tr("Tempa {n} keping di {tempat}", { n: l.n, tempat: tr(namaKecil(tempatUntuk(state, l.id).nama)) });
    sub = kata.tempaSub;
    tombol = tr("Tempa");
    aksi = onTempa;
  } else if (l.jenis === "bantu") {
    judul = kata.bantuJudul;
    sub = kata.bantuSub;
    tombol = tr("Pilih");
    aksi = onKawasan;
  } else if (l.jenis === "misi") {
    judul = `${kata.misiAwal}: ${tr(l.misi.judul)}`;
    sub = tr("Hadiahnya {hadiah}.", { hadiah: hadiahTeks(l.misi) });
    tombol = tr("Mulai");
    aksi = () => onMisi(l.id);
  } else {
    judul = kata.mingguJudul;
    sub = kata.mingguSub;
    tombol = tr("Lanjut");
    aksi = onMinggu;
  }
  return (
    <div className="gp-isi rapat">
      <section className="gp-langkah" aria-label={tr("Langkah berikutnya")}>
        <span className="gp-langkahikon" aria-hidden="true">
          {l.jenis === "tempa" ? <Perisai tingkat={1} ukuran={28} /> : l.jenis === "misi" ? <Ikon nama="ceklis" size={22} /> : l.jenis === "bantu" ? <Ikon nama="sekolah" size={22} /> : <Ikon nama="jam" size={22} />}
        </span>
        <span className="gp-teks">
          <span className="gp-label">{tr("Langkah berikutnya")}</span>
          <b>{tr(judul)}</b>
          <span>{tr(sub)}</span>
        </span>
        <button type="button" className="gp-tombol kecil" onClick={aksi}>
          {tombol}
        </button>
      </section>
    </div>
  );
}

/** Lembar satu tempat: apa yang terjadi di sana, seberapa tebal kabutnya, dan satu aksi yang menempel di bawah. */
function DetailTempat({ id, state, kata, onTutup, onTempa, onBuka, onMisi }) {
  const def = tempatUntuk(state, id);
  const urut = urutanTempat(state);
  const k = kemajuan(state, id);
  const t = k.tingkat;
  const bay = BAYANGAN[def.bayangan];
  const penjaga = PENJAGA[def.penjaga];
  const tujuan = tujuanTempa(state);
  const depan = tempatBerikutnya(state);
  const iniTujuan = id === tujuan;

  let kaki;
  if (iniTujuan && state.keping > 0) {
    kaki = (
      <button type="button" className="gp-tombol" onClick={onTempa}>
        <Perisai tingkat={1} ukuran={20} />
        {tr("Tempa {n} keping di sini", { n: state.keping })}
      </button>
    );
  } else if (iniTujuan) {
    kaki = (
      <button type="button" className="gp-tombol" onClick={onMisi}>
        {kata.tanpaKeping}
      </button>
    );
  } else if (t === 0 && depan) {
    kaki = (
      <>
        <p className="gp-ket tengah">
          {kata.ortu
            ? tr("Keping {siapa} masuk ke {tempat} dulu. {lain} sedang membantu di sini.", {
                siapa: tr("Ibu"),
                tempat: tr(namaKecil(tempatUntuk(state, depan).nama)),
                lain: tr("Siswa dan keluarga lain"),
              })
            : tr("Keping kamu masuk ke {tempat} dulu. Teman-temanmu sedang membantu di sini.", {
                tempat: tr(namaKecil(tempatUntuk(state, depan).nama)),
              })}
        </p>
        <button type="button" className="gp-tombol lembut" onClick={() => onBuka(depan)}>
          {tr("Lihat {tempat}", { tempat: tr(namaKecil(tempatUntuk(state, depan).nama)) })}
        </button>
      </>
    );
  } else {
    kaki = (
      <button type="button" className="gp-tombol lembut" onClick={onTutup}>
        {tr("Tutup")}
      </button>
    ); } return (
    <div className="gp-lapis" onClick={onTutup}>
      <section className="gp-laci" role="dialog" aria-modal="true" aria-label={tr(def.nama)} onClick={(e) => e.stopPropagation()}>
        <span className="gp-pegangan" aria-hidden="true" />
        <div className="gp-lacikepala">
          <div>
            <span className="gp-label">{tr("Tempat {n} dari {m}{online}", { n: urut.indexOf(id) + 1, m: urut.length, online: def.online ? tr(" · online") : "" })}</span>
            <h2 className="gp-judulkartu">{tr(def.nama)}</h2>
          </div>
          <button type="button" className="gp-ikonb" onClick={onTutup} aria-label={tr("Tutup")}>
            <Ikon nama="tutup" size={20} />
          </button>
        </div>

        <div className={`gp-panggung${t ? " terang" : ""}`}>
          <svg className="gp-ruangdetail" viewBox="0 0 360 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            <RuangTempat id={id} />
            <KabutRuang tebal={t === 0 ? 1 : t === 1 ? 0.25 : 0} />
            <rect width="360" height="300" fill="url(#gpr-vinyet)" />
          </svg>
          <span className="gp-panggungperisai" key={t}>
            <Perisai tingkat={t} penjaga={def.penjaga} ukuran={48} label={namaTingkat(t)} />
          </span>
          {t < 2 && (
            <span className="gp-panggungbayangan" style={{ transform: `scale(${1 - t * 0.3})` }}>
              <Bayangan id={def.bayangan} ukuran={44} />
            </span>
          )}
          {t >= 1 && (
            <span className="gp-panggungpenjaga">
              <Penjaga id={def.penjaga} tingkat={Math.min(4, t + 1)} ukuran={48} label={penjaga.nama} />
            </span>
          )}
        </div>

        <div className="gp-statusbaris">
          <span className={`gp-tag${t ? " emas" : ""}`}>{tr(namaTingkat(t))}</span>
          {iniTujuan && <span className="gp-tag ungu">{tr("Tujuan kepingmu")}</span>}
        </div>

        <div className="gp-rawan">
          <span className="gp-label">{tr("Yang sering terjadi di sini")}</span>
          <p>{tr(def.rawan)}</p>
          {t === 0 && <span className="gp-ket">{tr("{nama} tinggal di sini: {takut}.", { nama: tr(bay.nama), takut: tr(namaKecil(bay.takut)) })}</span>}
        </div>

        <div className="gp-kemajuan">
          <div className="gp-barisjudul">
            <span>{k.maks ? tr("Perisai sudah penuh") : t === 0 ? tr("Kabut tinggal") : tr("Menuju {tingkat}", { tingkat: tr(namaTingkat(t + 1)) })}</span>
            <b>{k.maks ? tr("Bercahaya") : tr("{n} keping lagi", { n: angka(k.sisa) })}</b>
          </div>
          <span className="gp-bar" aria-hidden="true">
            <span style={{ width: `${k.persen}%` }} />
          </span>
          <span className="gp-ket">
            {tr("Tiap minggu {siapa} menambah sekitar {n} keping di sini.", {
              siapa: state.aktif === "kita" ? tr(kata.teman) : tr("warga sekolah ini"),
              n: k.mingguan,
            })}
          </span>
        </div>

        <div className="gp-kutipan">
          <GambarNetral label={tr("Foto {nama}", { nama: def.cerita.korban })} className="avatar" />
          <span className="gp-teks">
            <span className="gp-label">{def.cerita.korban}</span>
            <q>{tr(t >= 2 ? def.cerita.sesudah : def.cerita.sebelum)}</q>
            {t < 2 && <span className="gp-kunci">{tr("Lanjutan ceritanya terbuka di Perisai Berbingkai")}</span>}
          </span>
        </div>

        <ul className="gp-barang" aria-label={tr("Yang terpasang")}>
          {def.barang.map((b, i) => (
            <li key={b} className={t >= i + 2 ? "buka" : ""}>
              <Ikon nama={t >= i + 2 ? "centang" : "gembok"} size={16} />
              <span>{tr(b)}</span>
              <em>{tr(TINGKAT[i + 2].nama.replace("Perisai ", ""))}</em>
            </li>
          ))}
        </ul>

        <div className="gp-lacikaki">{kaki}</div>
      </section>
    </div>
  );
}

/** Lembar hadiah setelah misi: keping dan XP, lalu langsung tawarkan tempa di tempat tujuan. */
function LembarHadiah({ hadiah, namaTujuan, onTempa, onTutup }) {
  const { misi } = hadiah;
  return (
    <div className="gp-lapis" onClick={onTutup}>
      <section className="gp-laci tengah" role="dialog" aria-modal="true" aria-label={tr("Hadiah misi")} onClick={(e) => e.stopPropagation()}>
        <span className="gp-pegangan" aria-hidden="true" />
        <div className="gp-hadiahbesar" aria-hidden="true">
          {Array.from({ length: Math.min(misi.keping, 6) }, (_, i) => (
            <span key={i} style={{ "--i": i }}>
              <Perisai tingkat={1} ukuran={32} />
            </span>
          ))}
        </div>
        <h2 className="gp-judulbesar">{hadiahTeks(misi)}</h2>
        <p className="gp-paragraf">
          {namaTujuan
            ? tr("Kabut paling dekat ada di {tempat}. Tempa sekarang supaya menipis.", { tempat: tr(namaKecil(namaTujuan)) })
            : tr("{judul} selesai. Kepingnya tersimpan.", { judul: tr(misi.judul) })}
        </p>
        <div className="gp-lacikaki">
          {namaTujuan && (
            <button type="button" className="gp-tombol" onClick={onTempa}>
              {tr("Tempa di {tempat}", { tempat: tr(namaKecil(namaTujuan)) })}
            </button>
          )}
          <button type="button" className={namaTujuan ? "gp-tombol lembut" : "gp-tombol"} onClick={onTutup}>
            {namaTujuan ? tr("Nanti saja") : tr("Oke")}
          </button>
        </div>
      </section>
    </div>
  );
}

/* ================================ Misi ================================ */

/**
 * Tab Misi gim: dua jenis misi yang jelas dibedakan. Dunia Proteksi = misi untuk mengusir kabut di
 * peta. Personal = tindak lanjut hasil Screening HEART (misi Kirana, atau checklist Raka untuk Ibu),
 * daftar yang SAMA dengan menu Misi/Checklist aplikasi: mencentang di salah satu tempat tercatat di
 * keduanya, dan centang pertama tiap minggu memberi keping.
 */
function TabMisi({ state, kata, onMisi, pribadi, onPribadi }) {
  const [jenis, setJenis] = useState("dunia");
  const tujuan = tujuanTempa(state);
  const sisaDunia = misiProfil(state).filter((m) => !state.misiSelesai[m.id]).length; const sisaPribadi = pribadi.filter((m) => !m.selesai).length; const totalDunia = misiProfil(state).length; return (
    <div className="gp-isi">
      <div className="gp-judulbaris">
        <h2 className="gp-judulbesar kiri">{tr("Misi minggu ini")}</h2>
        <span className="gp-ket">{tr("Minggu {n}", { n: state.minggu })}</span>
      </div>
      <div className="gp-jenismisi" role="tablist" aria-label={tr("Jenis misi")}>
        {[
          { id: "dunia", judul: kata.misiDuniaJudul, ket: tr("Usir kabut di peta"), selesai: totalDunia - sisaDunia, total: totalDunia, sisa: sisaDunia },
          { id: "pribadi", judul: kata.misiPribadiJudul, ket: tr("Dari hasil Screening HEART"), selesai: pribadi.length - sisaPribadi, total: pribadi.length, sisa: sisaPribadi },
        ].map((x) => (
          <button key={x.id} type="button" role="tab" aria-selected={jenis === x.id} className={`gp-jenis ${x.id}${jenis === x.id ? " on" : ""}`} onClick={() => setJenis(x.id)}>
            <span className="gp-jenisatas">
              <span className="gp-jenisikon" aria-hidden="true">
                {x.id === "dunia" ? <PerisaiSekolah skin="nyala" ukuran={34} /> : <Ikon nama="hati" size={22} />}
              </span>
              {x.sisa > 0 && <i className="gp-badge kecil">{x.sisa}</i>}
            </span>
            <b>{x.judul}</b>
            <span>{x.ket}</span>
            <span className="gp-bar kecil" aria-hidden="true">
              <span style={{ width: `${x.total ? (x.selesai / x.total) * 100 : 0}%` }} />
            </span>
            <em>{tr("{n} dari {m} selesai", { n: x.selesai, m: x.total })}</em>
          </button>
        ))}
      </div>
      {jenis === "dunia" ? (
        <>
          <p className="gp-ket">{kata.misiDuniaKet(tujuan ? namaKecil(tempatUntuk(state, tujuan).nama) : null)}</p>
          {misiProfil(state).map((m) => {
            const beres = Boolean(state.misiSelesai[m.id]);
            return (
              <button key={m.id} type="button" className={`gp-misi${beres ? " beres" : ""}`} disabled={beres} onClick={() => onMisi(m.id)}>
                <GambarNetral label={tr("Sampul {judul}", { judul: tr(m.judul) })} putar={m.jenis === "Tonton dan Jawab"} />
                <span className="gp-teks">
                  <span className="gp-tagjenis dunia">{tr(m.jenis)}</span>
                  <b>{tr(m.judul)}</b>
                  <span>{tr(m.ket)}</span>
                  <span className="gp-hadiah">
                    {beres ? (
                      <>
                        <Ikon nama="centang" size={14} />
                        {tr("Selesai minggu ini")}
                      </>
                    ) : (
                      <>
                        <Perisai tingkat={1} ukuran={14} />
                        {hadiahTeks(m)}
                      </>
                    )}
                  </span>
                </span>
              </button>
            );
          })}
        </>
      ) : (
        <>
          <p className="gp-ket">{kata.misiPribadiKet}</p>
          <div className={`gp-bonuspribadi${state.bonusPribadi ? " dapat" : ""}`}>
            <span className="gp-bonusikon" aria-hidden="true">
              <Ikon nama={state.bonusPribadi ? "centang" : "bintang"} size={18} />
            </span>
            <span className="gp-teks">
              <b>{state.bonusPribadi ? tr("Bonus minggu ini sudah didapat") : tr("Selesaikan semua, dapat bonus")}</b>
              <span>{state.bonusPribadi ? tr("+5 keping dan +50 XP masuk.") : tr("+5 keping dan +50 XP. Tinggal {n} lagi.", { n: sisaPribadi })}</span>
            </span>
          </div>
          <ul className="gp-pribadi">
            {pribadi.map((m) => (
              <li key={m.id}>
                <label className={m.selesai ? "beres" : ""}>
                  <input type="checkbox" checked={m.selesai} onChange={() => onPribadi?.(m.id)} />
                  <span className="gp-centang" aria-hidden="true">
                    <Ikon nama="centang" size={16} />
                  </span>
                  <span className="gp-teks">
                    <span className="gp-tagjenis pribadi">{tr("Personal")}</span>
                    <b>{tr(m.judul)}</b>
                    <span className="gp-hadiah">{state.pribadiSelesai?.[m.id] ? tr("+2 keping didapat") : m.selesai ? tr("Selesai") : tr("+2 keping · +20 XP")}</span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
          <p className="gp-ket">{kata.pribadiSama}</p>
        </>
      )}
    </div>
  );
}

/** Lembar misi Praktikkan, Tonton dan Jawab, dan Jawab dan Renungkan. Bukti hanya terlihat pemiliknya. */
function LembarMisi({ misi, kata, onTutup, onSelesai }) {
  const [pilih, setPilih] = useState(null);
  const [reaksi, setReaksi] = useState(null);
  const [teks, setTeks] = useState("");
  const [tonton, setTonton] = useState(false);
  const praktik = misi.jenis === "Praktikkan";
  const video = misi.jenis === "Tonton dan Jawab";
  // Video sungguhan punya videoId; tanpa itu misi tidak bisa diselesaikan (placeholder).
  const videoAda = Boolean(misi.videoId);
  const pendek = teks.trim().length > 0 && teks.trim().length < BUKTI_MIN;
  const studi = misi.jenis === "Studi Kasus";
  const tepat = studi && misi.pilihan.find((o) => o.id === pilih)?.tepat; const siap = studi ? tepat : teks.trim().length >= BUKTI_MIN && (!praktik || reaksi) && (!video || (videoAda && tonton)); return (
    <div className="gp-lapis" onClick={onTutup}>
      <section className="gp-laci" role="dialog" aria-modal="true" aria-label={tr(misi.judul)} onClick={(e) => e.stopPropagation()}>
        <span className="gp-pegangan" aria-hidden="true" />
        <div className="gp-lacikepala">
          <div>
            <span className="gp-label">{tr(misi.jenis)}</span>
            <h2 className="gp-judulkartu">{tr(misi.judul)}</h2>
          </div>
          <button type="button" className="gp-ikonb" onClick={onTutup} aria-label={tr("Tutup")}>
            <Ikon nama="tutup" size={20} />
          </button>
        </div>
        <p className="gp-paragraf kiri">{tr(misi.ket)}</p>
        {video && !videoAda && (
          <p className="gp-galat">{tr("Video Fammi belum tersedia. Misi ini belum bisa diselesaikan.")}</p>
        )}
        {video && videoAda && (
          <button type="button" className={`gp-video${tonton ? " ditonton" : ""}`} onClick={() => setTonton(true)} aria-label={tr("Putar video Fammi")}>
            <GambarNetral label={tr("Video Fammi")} putar={!tonton} durasi={misi.durasi} className="lebar" />
            {tonton && <span className="gp-videoselesai">{tr("Sudah ditonton")}</span>}
          </button>
        )}
        {praktik && (
          <>
            <p className="gp-bagian">{kata.reaksi}</p>
            <div className="gp-reaksi" role="radiogroup" aria-label={kata.reaksi}>
              {REAKSI.map((x) => (
                <button key={x.id} type="button" role="radio" aria-checked={reaksi === x.id} className={reaksi === x.id ? "on" : ""} onClick={() => setReaksi(x.id)}>
                  <Wajah isi={x.isi} mulut={x.mulut} ukuran={32} />
                  {tr(x.label)}
                </button>
              ))}
            </div>
          </>
        )}
        {studi ? (
          <>
            <div className="gp-kasus">
              <span className="gp-label">{tr("Kejadian di rumah")}</span>
              <p>{tr(misi.kasus)}</p>
            </div>
            <p className="gp-bagian">{tr(misi.tanya)}</p>
            <div className="gp-opsikasus" role="radiogroup" aria-label={tr(misi.tanya)}>
              {misi.pilihan.map((o) => {
                const dipilih = pilih === o.id;
                return (
                  <button key={o.id} type="button" role="radio" aria-checked={dipilih} className={dipilih ? (o.tepat ? "tepat" : "kurang") : ""} onClick={() => setPilih(o.id)}>
                    <span className="gp-opsihuruf" aria-hidden="true">
                      {dipilih ? <Ikon nama={o.tepat ? "centang" : "info"} size={16} /> : o.id.toUpperCase()}
                    </span>
                    <span className="gp-teks">
                      <b>{tr(o.teks)}</b>
                      {dipilih && <span className="gp-alasan">{`${o.tepat ? tr("Tepat. ") : tr("Kurang tepat. ")}${tr(o.alasan)}`}</span>}
                    </span>
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <>
            <label className="gp-bagian" htmlFor="gp-bukti">
              {video ? tr(misi.tanya) : praktik ? kata.cerita : tr("Jawaban")}
            </label>
            <textarea id="gp-bukti" className="gp-input" rows={3} value={teks} onChange={(e) => setTeks(e.target.value)} placeholder={kata.pribadi} />
            {pendek && <p className="gp-galat">{kata.galat}</p>}
          </>
        )}
        <div className="gp-lacikaki">
          <button type="button" className="gp-tombol" disabled={!siap} onClick={onSelesai}>
            {studi && !tepat ? tr("Pilih respons yang tepat") : `${kata.beres} · ${hadiahTeks(misi)}`}
          </button>
        </div>
      </section>
    </div>
  );
}

/* ================================ Karakter ================================ */

/** Tonggak level: gelar, wujud, dan tingkat jurus yang terbuka di level tertentu. */
function tonggak(penjaga) {
  const peta = new Map();
  for (const g of GELAR.filter((x) => x.dari > 1)) peta.set(g.dari, [...(peta.get(g.dari) || []), tr("Gelar {nama}", { nama: tr(g.nama) })]);
  for (const e of EVOLUSI.filter((x) => x.dari > 1)) peta.set(e.dari, [...(peta.get(e.dari) || []), tr(e.nama), tr("{jurus} tingkat {n}", { jurus: tr(penjaga.namaJurus), n: e.jurus })]);
  return [...peta.entries()].sort((a, b) => a[0] - b[0]);
}

/** Pasangan keluarga: remaja dan orang tua jalan sendiri-sendiri di sekolah yang sama. */
function KartuPasangan({ pasangan, kata }) {
  if (!pasangan) return null;
  const kp = ringkasKarakter(pasangan);
  const main = pasangan.fase === "main" && kp.penjaga;
  const beres = misiProfil(pasangan).filter((m) => pasangan.misiSelesai[m.id]).length + Object.keys(pasangan.pribadiSelesai || {}).length;
  return (
    <section className="gp-pasangan" aria-label={tr("Pasangan keluarga")}>
      <span className="gp-pasanganwajah" aria-hidden="true">
        {main ? <Penjaga id={kp.penjaga.id} tingkat={kp.wujud} ukuran={48} /> : <GambarNetral label="" className="avatar" />}
      </span>
      <span className="gp-teks">
        <span className="gp-label">{tr("Pasangan keluarga")}</span>
        <b>{kata.pasanganNama}</b>
        <span>{main ? tr("{nama} · Lv {level} · {n} misi minggu ini", { nama: tr(kp.penjaga.nama), level: kp.level, n: beres }) : kata.pasanganBelum}</span>
      </span>
      <span className="gp-tag">{tr("Satu sekolah")}</span>
    </section>
  );
}

function TabKarakter({ state, kata, pasangan, onBagikan }) {
  const kar = ringkasKarakter(state);
  const pj = kar.penjaga;
  const punya = Object.values(LENCANA).filter((l) => state.lencana[l.id]); if (!pj) return null; return (
    <div className="gp-isi">
      <section className={`gp-pahlawankartu w-${pj.id}`} aria-label={tr("Karakter")}>
        <span className="gp-pahlawanpanggung">
          <Penjaga id={pj.id} tingkat={kar.wujud} ukuran={136} label={pj.nama} ekspresi={kar.level > 1 ? "senang" : "biasa"} />
        </span>
        <span className="gp-teks tengah">
          <span className="gp-tag">{tr(pj.peran)}</span>
          <b className="gp-herojudul">{`${tr(pj.nama)} · Lv ${kar.level}`}</b>
          <span>{tr(kar.gelar)}</span>
        </span>
        <div className="gp-xp">
          <div className="gp-barisjudul">
            <span>{kar.maks ? tr("Level tertinggi") : tr("Menuju level {n}", { n: kar.level + 1 })}</span>
            <b>{kar.maks ? tr("Penuh") : `${angka(kar.xpLevel)}/${angka(kar.xpPerlu)} XP`}</b>
          </div>
          <span className="gp-bar xp" aria-hidden="true">
            <span style={{ width: `${kar.persen}%` }} />
          </span>
        </div>
        <button type="button" className="gp-tombol lembut" onClick={onBagikan}>
          <Ikon nama="kirim" size={18} />
          {kata.ortu ? tr("Bagikan pencapaian") : tr("Pamerin pencapaianmu")}
        </button>
      </section>

      <KartuPasangan pasangan={pasangan} kata={kata} />

      <section className="gp-kartuputih" aria-labelledby="gp-evolusi">
        <div className="gp-judulbaris">
          <h2 id="gp-evolusi" className="gp-judulkartu">
            {tr("Jalur tumbuh")}
          </h2>
          <span className="gp-ket">{kar.evolusiBerikut ? tr("{n} XP lagi", { n: angka(xpUntukLevel(kar.evolusiBerikut.dari) - state.xp) }) : tr("Sudah wujud tertinggi")}</span>
        </div>
        <ol className="gp-evolusi">
          {EVOLUSI.map((e) => {
            const status = kar.level >= e.dari ? (kar.wujud === e.wujud ? "kini" : "lewat") : "kunci";
            return (
              <li key={e.dari} className={status}>
                <span className="gp-evolusigambar">
                  <Penjaga id={pj.id} tingkat={e.wujud} ukuran={64} siluet={status === "kunci"} />
                </span>
                <b>{tr(e.nama)}</b>
                <span>{status === "kunci" ? `Lv ${e.dari}` : status === "kini" ? tr("Sekarang") : tr("Sudah")}</span>
              </li>
            );
          })}
        </ol>
        <p className="gp-ket">{kata.ortu ? tr("Setiap misi menambah XP. Karakter Ibu tumbuh di level 5 dan 10.") : tr("Rajin beresin misi, karaktermu tumbuh di level 5 dan 10.")}</p>
      </section>

      <section className="gp-kartuputih" aria-labelledby="gp-kekuatan">
        <div className="gp-judulbaris">
          <h2 id="gp-kekuatan" className="gp-judulkartu">
            {tr("Kekuatan")}
          </h2>
          <span className="gp-ket">{tr("Naik tiap misi")}</span>
        </div>
        <ul className="gp-stat">
          {STAT_IDS.map((s) => (
            <li key={s}>
              <span>{tr(STAT[s].label)}</span>
              <span className="gp-bar kecil" aria-hidden="true">
                <span style={{ width: `${Math.min(100, (state.stat[s] / STAT_MAKS) * 100)}%` }} />
              </span>
              <b>{state.stat[s]}</b>
            </li>
          ))}
        </ul>
        <p className="gp-ket">{tr("{nama} kuat di {stat}: tumbuh satu poin lebih banyak tiap misi.", { nama: tr(pj.nama), stat: tr(STAT[pj.stat].label) })}</p>
      </section>

      <section className="gp-kartuputih" aria-labelledby="gp-jurus">
        <div className="gp-judulbaris">
          <h2 id="gp-jurus" className="gp-judulkartu">
            {`${kata.jurusUntuk}: ${tr(pj.namaJurus)}`}
          </h2>
          <span className="gp-tingkatjurus" aria-label={tr("Tingkat {n} dari 3", { n: kar.tingkatJurus })}>
            {[1, 2, 3].map((n) => (
              <i key={n} className={n <= kar.tingkatJurus ? "on" : ""} />
            ))}
          </span>
        </div>
        <ol className="gp-tips">
          {pj.tips.map((tip, i) => {
            const buka = i < kar.tingkatJurus;
            return (
              <li key={tip} className={buka ? "buka" : ""}>
                <Ikon nama={buka ? "centang" : "gembok"} size={16} />
                <span>{buka ? tr(tip) : tr("Terbuka di level {n}", { n: EVOLUSI[i].dari })}</span>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="gp-kartuputih" aria-labelledby="gp-jalurlevel">
        <h2 id="gp-jalurlevel" className="gp-judulkartu">
          {tr("Jalur level")}
        </h2>
        <ul className="gp-barang">
          {tonggak(pj).map(([lv, isi]) => (
            <li key={lv} className={kar.level >= lv ? "buka" : ""}>
              <Ikon nama={kar.level >= lv ? "centang" : "gembok"} size={16} />
              <span>{isi.join(", ")}</span>
              <em>{`Lv ${lv}`}</em>
            </li>
          ))}
        </ul>
        <p className="gp-ket">{kata.ortu ? tr("Level hanya dibandingkan dengan diri sendiri. Tidak ada papan peringkat.") : tr("Level cuma dibandingin sama dirimu sendiri. Nggak ada papan peringkat.")}</p>
      </section>

      <section className="gp-kartuputih" aria-labelledby="gp-lencana">
        <div className="gp-judulbaris">
          <h2 id="gp-lencana" className="gp-judulkartu">
            {tr("Lencana")}
          </h2>
          <span className="gp-ket">{tr("Hanya terlihat oleh pemiliknya")}</span>
        </div>
        {punya.length ? (
          <ul className="gp-lencana">
            {punya.map((l) => (
              <li key={l.id}>
                <Perisai tingkat={3} penjaga={l.id === "beraniBersuara" ? "gema" : pj.id} ukuran={36} />
                <span className="gp-teks">
                  <b>{tr(l.nama)}</b>
                  <span>{tr(l.ket)}</span>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="gp-ket">{kata.lencanaKosong}</p>
        )}
      </section>
    </div>
  );
}

/** Perayaan naik level: wujud baru, gelar, dan apa yang terbuka. */
function NaikLevel({ naik, kar, kata, onTutup, onBagikan }) {
  const pj = kar.penjaga;
  const buka = [
    ...GELAR.filter((g) => g.dari > naik.dari && g.dari <= naik.ke).map((g) => tr("Gelar baru: {nama}", { nama: tr(g.nama) })),
    ...EVOLUSI.filter((e) => e.dari > naik.dari && e.dari <= naik.ke).map((e) => tr("{wujud} dan {jurus} tingkat {n}", { wujud: tr(e.nama), jurus: tr(pj.namaJurus), n: e.jurus })),
  ];
  return (
    <div className="gp-naiklevel" role="dialog" aria-modal="true" aria-label={tr("Naik ke level {n}", { n: naik.ke })}>
      <div className="gp-kunang" aria-hidden="true">
        {Array.from({ length: 9 }, (_, i) => (
          <i key={i} style={{ "--i": i }} />
        ))}
      </div>
      <span className="gp-naikpahlawan">
        <Penjaga id={pj.id} tingkat={kar.wujud} ukuran={128} label={pj.nama} ekspresi="senang" />
      </span>
      <span className="gp-label">{`${tr(pj.nama)} · ${tr(pj.peran)}`}</span>
      <h2 className="gp-puncakjudul">{tr("LEVEL {n}", { n: naik.ke })}</h2>
      <p className="gp-paragraf">{tr(kar.gelar)}</p>
      {buka.length > 0 && (
        <ul className="gp-terbuka">
          {buka.map((b) => (
            <li key={b}>
              <Ikon nama="bintang" size={16} />
              {b}
            </li>
          ))}
        </ul>
      )}
      {!buka.length && kar.evolusiBerikut && <p className="gp-ket tengah">{tr("Berikutnya di level {n}: {nama}.", { n: kar.evolusiBerikut.dari, nama: tr(namaKecil(kar.evolusiBerikut.nama)) })}</p>}
      <button type="button" className="gp-tombol" onClick={onTutup}>
        {kata.ortu ? tr("Lanjutkan") : tr("Lanjut")}
      </button>
      <button type="button" className="gp-tombol lembut" onClick={onBagikan}>
        <Ikon nama="kirim" size={18} />
        {tr("Bagikan")}
      </button>
    </div>
  );
}

/* ================================ Kabar ================================ */

function TabKabar({ state }) {
  return (
    <div className="gp-isi">
      <h2 className="gp-judulbesar kiri">{tr("Kabar")}</h2>
      {state.kabar.length ? (
        <ul className="gp-kabar">
          {state.kabar.map((k) => (
            <li key={k.id}>
              <i className={`gp-kabartitik ${k.nada}`} aria-hidden="true" />
              <span className="gp-teks">
                <span>{tr(k.teks)}</span>
                <span className="gp-label">{tr("Minggu {n}", { n: k.minggu })}</span>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="gp-ket">{tr("Belum ada kabar.")}</p>
      )}
    </div>
  );
}

/* ================================ Puncak ================================ */

function Puncak({ judul, sub, teks, kutipan, bintang, aksi, aksiLain, onLanjut, onLain, onBagikan, skin = "nyala" }) {
  return (
    <div className="gp-puncak" role="dialog" aria-modal="true" aria-label={judul}>
      <div className="gp-konfeti" aria-hidden="true">
        {Array.from({ length: 18 }, (_, i) => (
          <i key={i} style={{ "--i": i }} />
        ))}
      </div>
      <div className="gp-kunang" aria-hidden="true">
        {Array.from({ length: 9 }, (_, i) => (
          <i key={i} style={{ "--i": i }} />
        ))}
      </div>
      <div className="gp-puncakperisai">
        <PerisaiSekolah skin={judul.startsWith("KAWASAN") ? "keluarga" : skin} bintang={bintang} ukuran={168} label={tr("Perisai {judul}", { judul })} />
      </div>
      <span className="gp-label">{sub}</span>
      <h2 className="gp-puncakjudul">{judul}</h2>
      <p className="gp-paragraf">{teks}</p>
      <p className="gp-ket tengah">{kutipan}</p>
      <button type="button" className="gp-tombol" onClick={onLanjut}>
        {aksi}
      </button>
      {aksiLain && (
        <button type="button" className="gp-tombol lembut" onClick={onLain}>
          {aksiLain}
        </button>
      )}
      {onBagikan && (
        <button type="button" className="gp-tautanbagikan" onClick={onBagikan}>
          <Ikon nama="kirim" size={16} />
          {tr("Bagikan")}
        </button>
      )}
    </div>
  );
}
