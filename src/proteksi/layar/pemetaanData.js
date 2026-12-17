/**
 * Data halaman Hasil HEART (pemetaan): seluruh sekolah, per kelas, sampai satu anak. Tidak ada data
 * baru di sini; semuanya disusun ulang dari skriningData.js (kelas, anak Waspada dan Perlu
 * Perhatian) dan bersama/heart.js (kelas 2B lengkap, ringkasan sekolah), jadi angkanya selalu sama
 * dengan layar Skrining dan Ringkasan (diuji pemetaanData.test.js).
 *
 * Anak Baik hanya bernama di kelas 2B (kelas wali kelas di prototipe); di kelas lain mereka cukup
 * dihitung. Semua nama dan angka data contoh untuk demonstrasi.
 */
import { ANAK_2B, HEART, RINGKAS_SEKOLAH } from "../bersama/heart.js";
import { tr } from "../i18n/bahasa.js";
import {
  KELAS,
  KELAS_WALAS,
  PERHATIAN,
  TANDA_BAHAYA,
  WASPADA,
  WASPADA_BELUM,
  aspekMenonjol,
  bacaHeart,
} from "./skriningData.js";
import { tindakDariRencana } from "./skriningLive.js";

export const SEMUA = "semua";

/** Satu anak dalam bentuk halaman ini: { nama, kelas, status, heart, kode, sumber }. */
function dariSkrining(a, status) {
  return { nama: a.nama, kelas: a.kelas, status, heart: bacaHeart(a.heart), kode: a.heart, data: a };
}

const DITANDAI = [
  ...WASPADA.map((a) => dariSkrining(a, "waspada")),
  ...PERHATIAN.map((a) => dariSkrining(a, "perhatian")),
];

/** Anak kelas 2B lengkap (termasuk Baik dan belum diskrining), dengan data skrining bila ada. */
const ANAK_KELAS_WALAS = ANAK_2B.map((a) => {
  const dariDaftar = DITANDAI.find((x) => x.nama === a.nama);
  if (dariDaftar) return dariDaftar;
  return { nama: a.nama, kelas: KELAS_WALAS, status: a.status, heart: a.heart, kode: null, data: null };
});

/** Anak yang bernama untuk satu cakupan: kelas 2B lengkap, kelas lain hanya yang ditandai. */
export function anakUntuk(kelas) {
  if (kelas === KELAS_WALAS) return ANAK_KELAS_WALAS;
  if (kelas === SEMUA) return [...DITANDAI];
  return DITANDAI.filter((a) => a.kelas === kelas);
}

const URUT = { waspada: 0, perhatian: 1, baik: 2, belum: 3 };
/** Urutan tampil: Waspada, Perlu Perhatian, Baik, belum diskrining; dalam status urut nama. */
export function urutkan(daftar) {
  return [...daftar].sort((p, q) => URUT[p.status] - URUT[q.status] || p.nama.localeCompare(q.nama, "id"));
}

/**
 * Ringkasan satu cakupan (SEMUA atau nama kelas): jumlah anak, sudah diskrining, per status, per
 * aspek ({ baik, perhatian, waspada }), dan kelas yang tercakup.
 */
export function ringkasan(kelas) {
  const daftarKelas = kelas === SEMUA ? KELAS : KELAS.filter((k) => k.kelas === kelas);
  const anak = daftarKelas.reduce((n, k) => n + k.anak, 0);
  const diskrining = daftarKelas.reduce((n, k) => n + k.walas, 0);
  const ditandai = DITANDAI.filter((a) => kelas === SEMUA || a.kelas === kelas);
  const waspada = ditandai.filter((a) => a.status === "waspada").length;
  const perhatian = ditandai.filter((a) => a.status === "perhatian").length;
  const perAspek = Object.fromEntries(
    HEART.map((asp) => {
      const st = ditandai.map((a) => a.heart[asp.id]);
      const w = st.filter((x) => x === "waspada").length;
      const p = st.filter((x) => x === "perhatian").length;
      return [asp.id, { waspada: w, perhatian: p, baik: diskrining - w - p }];
    }),
  );
  return {
    kelas,
    daftarKelas,
    anak,
    diskrining,
    belum: anak - diskrining,
    waspada,
    perhatian,
    baik: diskrining - waspada - perhatian,
    perAspek,
  };
}

/** Sebaran per kelas untuk grafik kolom: anak Waspada dan Perlu Perhatian tiap kelas. */
export const PER_KELAS = KELAS.map((k) => {
  const r = ringkasan(k.kelas);
  return { kelas: k.kelas, wali: k.wali, waspada: r.waspada, perhatian: r.perhatian, baik: r.baik, belum: r.belum };
});

function persen(n, dari) {
  return dari ? Math.round((n / dari) * 100) : 0;
}

/** Aspek urut dari yang paling banyak ditandai (Waspada dihitung lebih berat saat seri). */
export function aspekTeratas(r, n = 2) {
  return HEART.map((a) => ({ aspek: a, ...r.perAspek[a.id], ditandai: r.perAspek[a.id].waspada + r.perAspek[a.id].perhatian }))
    .filter((x) => x.ditandai > 0)
    .sort((p, q) => q.ditandai - p.ditandai || q.waspada - p.waspada)
    .slice(0, n);
}

/** Anak Perlu Perhatian Lebih di data contoh, dengan penanda sudah punya tindak lanjut. */
const DATA_CONTOH = {
  perKelas: PER_KELAS,
  waspada: WASPADA.map((a) => ({ nama: a.nama, kelas: a.kelas, punya: !WASPADA_BELUM.includes(a) })),
};

/** Paling banyak lima nama supaya kalimatnya tetap terbaca di kelas yang ramai. */
function ringkasNama(nama, maks = 5) {
  return nama.length > maks ? tr("{daftar}, dan {n} lainnya", { daftar: nama.slice(0, maks).join(", "), n: nama.length - maks }) : nama.join(", ");
}

/**
 * Tiga sampai empat kalimat temuan untuk satu cakupan, dibaca sebelum masuk ke rincian. `nada`:
 * ok, warn, bad, info (warna ikon kecil di depan kalimat). Kalimatnya disusun dari angka di atas.
 * `data` = { perKelas, waspada: [{ nama, kelas, punya }] }; tanpa itu dibaca dari data contoh.
 */
export function temuan(r, data = DATA_CONTOH) {
  const daftar = [];
  const cakupan = r.kelas === SEMUA ? tr("sekolah") : tr("kelas {kelas}", { kelas: r.kelas });
  daftar.push({
    nada: "ok",
    teks: tr("{p}% anak di {cakupan} terindikasi Aman di semua aspek ({baik} dari {dari} yang sudah ikut screening).", {
      p: persen(r.baik, r.diskrining),
      cakupan,
      baik: r.baik,
      dari: r.diskrining,
    }),
  });
  const atas = aspekTeratas(r);
  if (atas.length) {
    daftar.push({
      nada: "warn",
      teks: tr("Paling banyak terindikasi perlu diperhatikan: {daftar}.", {
        daftar: atas.map((x) => tr("{aspek} ({n} anak)", { aspek: tr(x.aspek.nama), n: x.ditandai })).join(tr(" dan ")),
      }),
    });
  }
  if (r.kelas === SEMUA) {
    const puncak = Math.max(0, ...data.perKelas.map((k) => k.waspada || 0));
    const terbanyak = data.perKelas.filter((k) => puncak && k.waspada === puncak).map((k) => k.kelas);
    const belum = data.waspada.filter((a) => !a.punya).length;
    if (r.waspada) daftar.push({
      nada: "bad",
      teks: belum
        ? tr("{n} anak terindikasi Perlu Perhatian Lebih; terbanyak di kelas {kelas} ({m} anak). {belum} di antaranya belum punya tindak lanjut.", {
            n: r.waspada,
            kelas: terbanyak.join(tr(" dan ")),
            m: puncak,
            belum,
          })
        : tr("{n} anak terindikasi Perlu Perhatian Lebih; terbanyak di kelas {kelas} ({m} anak). Semua sudah punya tindak lanjut.", {
            n: r.waspada,
            kelas: terbanyak.join(tr(" dan ")),
            m: puncak,
          }),
    });
  } else if (r.waspada) {
    const anak = data.waspada.filter((a) => a.kelas === r.kelas);
    const nama = ringkasNama(anak.map((a) => a.nama.split(" ")[0]));
    const belum = anak.filter((a) => !a.punya).length;
    daftar.push({
      nada: "bad",
      teks: belum
        ? tr("{n} anak terindikasi Perlu Perhatian Lebih: {nama}. {belum} belum punya tindak lanjut.", {
            n: r.waspada,
            nama,
            belum,
          })
        : tr("{n} anak terindikasi Perlu Perhatian Lebih: {nama}. Semua sudah punya tindak lanjut.", {
            n: r.waspada,
            nama,
          }),
    });
  } else {
    daftar.push({ nada: "ok", teks: tr("Tidak ada anak yang terindikasi Perlu Perhatian Lebih di kelas ini.") });
  }
  if (r.belum) {
    daftar.push({
      nada: "info",
      teks: tr("{n} anak belum ikut screening; hasilnya menyusul setelah formulir wali kelas masuk.", { n: r.belum }),
    });
  }
  return daftar;
}

/** Hal yang sedang dilakukan untuk satu anak, satu kalimat. Null untuk anak Baik. */
export function tindakAnak(a) {
  // Live API: payload hasil HEART tidak punya tindak demo; jangan dibaca seperti data contoh.
  if (a?.dariApi) {
    const t = tindakDariRencana(a.rencana);
    if (t) return tr("Tindak lanjut berjalan, evaluasi {tanggal}.", { tanggal: tr(t.evaluasi) });
    if (a.status === "waspada") return tr("Perlu tindak lanjut dari Guru BK.");
    if (a.status === "perhatian") return tr("Perlu dipantau wali kelas.");
    return null;
  }
  const d = a?.data;
  if (!d) return null;
  if (a.status === "perhatian") return tr("Diamati wali kelas, minggu ke-{n} dari 4.", { n: d.minggu ?? "—" });
  const t = d.tindak;
  if (!t || typeof t !== "object") return null;
  if (t.jenis === "belum") return tr("Belum punya tindak lanjut. Guru BK menyusunnya.");
  if (t.jenis === "laporan") return tr("Tindak lanjut berjalan, juga ditangani sebagai kasus {kasus}.", { kasus: t.kasus });
  if (t.jenis === "berjalan") return tr("Tindak lanjut berjalan, dievaluasi {tanggal}.", { tanggal: t.evaluasi });
  if (t.kasus) {
    return tr("Ditangani sebagai kasus {kasus} ({tingkat}) oleh {oleh}.", {
      kasus: t.kasus,
      tingkat: tr(t.tingkat || "—"),
      oleh: t.oleh || tr("staf"),
    });
  }
  return null;
}

/** Aspek yang menonjol untuk satu anak: [{ aspek, status }], Waspada lebih dulu. */
export function aspekAnak(a) {
  // Live: pakai objek heart { aspekId: status }, bukan kode lima huruf demo.
  if (a?.heart && typeof a.heart === "object" && !Array.isArray(a.heart)) {
    return [
      ...HEART.filter((aspek) => a.heart[aspek.id] === "waspada").map((aspek) => ({
        aspek,
        status: "waspada",
      })),
      ...HEART.filter((aspek) => a.heart[aspek.id] === "perhatian").map((aspek) => ({
        aspek,
        status: "perhatian",
      })),
    ];
  }
  return a?.kode && typeof a.kode === "string" ? aspekMenonjol(a.kode) : [];
}

/** Tanda bahaya (jawaban keamanan) milik anak ini, bila ada. */
export function tandaBahaya(nama) {
  return TANDA_BAHAYA.find((t) => t.nama === nama) || null;
}

/** Ringkasan sekolah harus sama dengan bersama/heart.js; dipakai uji. */
export const RINGKAS_SEKOLAH_BERSAMA = RINGKAS_SEKOLAH;
