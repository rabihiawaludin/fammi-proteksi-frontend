/**
 * Data contoh layar Ringkasan (sudut pandang Kepala Sekolah, Bu Hartini) prototipe Sekolah Proteksi.
 * Urutan layar (2026-11-25, "less is more"): yang perlu keputusan dulu, lalu beberapa angka kunci
 * per alur (semua langkah ada di laci "Lihat semua langkah"), lalu hasil HEART sekolah yang dilipat.
 *   pencegahan : angka skrining dibaca dari bersama/heart.js (RINGKAS_SEKOLAH). Tindak lanjut anak
 *                Waspada sama dengan layar Skrining (13 dari 18, 5 menunggu disusun Guru BK) dan ikut
 *                bertambah saat Guru BK menyusun rencana di sana (rencanaBaru di konteks). Checklist
 *                kelas 2B dihitung hidup dari centang demo, ditambah angka tetap kelas lain.
 *   kejadian   : jumlah kasus per tahap sama dengan kasus contoh di kasusData.js (16 laporan sejak
 *                19 Okt: 1 cek awal, 1 bagi tugas, 3 tangani, 3 dipantau, 8 selesai), termasuk aturan
 *                kasusAwal(): KS-015 pindah ke tangani begitu tanggapan pertamanya dicentang Bu Rina.
 * Semua nama, kelas, dan angka hanya contoh untuk demonstrasi.
 */
import { ALUR } from "../bersama/alur.js";
import { RINGKAS_SEKOLAH } from "../bersama/heart.js";
import { CHECKLIST } from "../bersama/tindakLanjut.js";
import { tr } from "../i18n/bahasa.js";

/** Label langkah alur kejadian (bukan id mentah triage/tugas). */
const LABEL_TAHAP = {
  ...Object.fromEntries(ALUR.kejadian.langkah.map((l) => [l.id, l.label])),
  selesai: "Selesai",
};

export const TANGGAL = "Rabu, 11 Nov 2026";

const persen = (bagian, total) => `${total ? Math.round((bagian / total) * 100) : 0}%`;

// Spasi tak terputus (U+00A0): angka dan labelnya tetap sebaris di kolom yang sempit.
const NB = String.fromCharCode(160);

// ── Alur pencegahan ─────────────────────────────────────────────────────────────────────────────

/** Kelas yang formulir wali kelasnya belum lengkap. Jumlah `anak` = anak yang belum diskrining. */
export const BELUM_TERPETAKAN = [
  { kelas: "1B", wali: "Pak Fajar", anak: 4 },
  { kelas: "2B", wali: "Bu Rina", anak: 2 },
  { kelas: "4A", wali: "Bu Fitri", anak: 6 },
];
export const JUMLAH_BELUM = BELUM_TERPETAKAN.reduce((n, k) => n + k.anak, 0);
const KELAS_BELUM = BELUM_TERPETAKAN.map((k) => k.kelas).join(", ");

/** Anak Waspada yang sudah punya tindak lanjut saat demo dibuka (layar Skrining: 13, sisanya 5). */
const WASPADA_BERTINDAK_LANJUT = 13;

/**
 * Tindak lanjut anak Waspada. `rencanaBaru` = rencana yang disusun Guru BK selama demo (konteks),
 * tiap rencana mengurangi anak yang menunggu.
 */
export function hitungTindakLanjut(rencanaBaru = {}) {
  const total = RINGKAS_SEKOLAH.waspada;
  const awalMenunggu = total - WASPADA_BERTINDAK_LANJUT;
  const baru = Math.min(Object.keys(rencanaBaru).length, awalMenunggu);
  return { total, punya: WASPADA_BERTINDAK_LANJUT + baru, menunggu: awalMenunggu - baru };
}

/**
 * Checklist tindak lanjut minggu ini. Kelas 2B memakai butir demo (tanpa tugas kasus, yang milik
 * alur kejadian) ditambah butir dari rencana baru di layar Skrining, supaya centang di Ruang wali
 * kelas ikut mengubah angka di sini; kelas lain angka tetap. Keadaan awal: 41 dari 64 butir (64%).
 */
const KELAS_LAIN = { butir: 50, selesai: 37 };

export function hitungChecklist(centang, tambahan = []) {
  const butir2B = [...CHECKLIST, ...tambahan].filter((c) => c.alur !== "kejadian");
  const selesai2B = butir2B.filter((c) => centang[c.id]).length;
  return { butir: KELAS_LAIN.butir + butir2B.length, selesai: KELAS_LAIN.selesai + selesai2B };
}

/**
 * Isi tiap langkah alur pencegahan, kunci = id langkah di bersama/alur.js. `nilai` angka besar,
 * `satuan` kata kecil sesudahnya, `nada` warna angka (r merah, o jingga; kosong = ungu tua),
 * `ket` keterangan di bawahnya, `bacaan` kalimat utuhnya untuk pembaca layar.
 */
export function isiCegah(tindak, checklist, heart = RINGKAS_SEKOLAH) {
  const r = heart || RINGKAS_SEKOLAH;
  return {
    skrining: {
      nilai: persen(r.terpetakan, r.total),
      ket: tr("{n} dari {m} anak sudah ikut screening", { n: r.terpetakan, m: r.total }),
      bacaan: tr("{n} dari {m} anak sudah ikut screening", { n: r.terpetakan, m: r.total }),
    },
    hasil: {
      nilai: String(r.waspada),
      satuan: tr("Perlu Perhatian Lebih"),
      nada: "r",
      ket: `${r.perhatian}${NB}${tr("Perlu Diperhatikan").replace(" ", NB)}, ${r.baik}${NB}${tr("Aman")}`,
      bacaan: tr("{a} anak Perlu Perhatian Lebih, {b} Perlu Diperhatikan, {c} Aman", {
        a: r.waspada,
        b: r.perhatian,
        c: r.baik,
      }),
    },
    tindak: {
      nilai: `${tindak.punya}/${tindak.total}`,
      satuan: tr("Perlu Perhatian Lebih"),
      nada: tindak.menunggu ? "o" : "",
      ket: tindak.menunggu
        ? `${tindak.menunggu}${NB}${tr("menunggu disusun Guru BK").replaceAll(" ", NB)}`
        : tr("semua sudah disusun"),
      bacaan: tindak.menunggu
        ? tr("{punya} dari {total} anak Perlu Perhatian Lebih punya tindak lanjut, {n} menunggu disusun Guru BK", {
            punya: tindak.punya,
            total: tindak.total,
            n: tindak.menunggu,
          })
        : tr("{punya} dari {total} anak Perlu Perhatian Lebih punya tindak lanjut", {
            punya: tindak.punya,
            total: tindak.total,
          }),
    },
    checklist: {
      nilai: persen(checklist.selesai, checklist.butir),
      ket: tr("{n} dari {m} butir minggu ini", { n: checklist.selesai, m: checklist.butir }),
      bacaan: tr("{n} dari {m} butir checklist minggu ini selesai", { n: checklist.selesai, m: checklist.butir }),
    },
  };
}

// ── Alur kejadian ───────────────────────────────────────────────────────────────────────────────

// Butir checklist tanggapan pertama KS-015 (milik Bu Rina). Sama dengan kasusAwal() di kasusData.js.
const BUTIR_KS015 = CHECKLIST.filter((b) => b.kasus === "KS-015").map((b) => b.id);

/** Isi tiap langkah alur kejadian. `tanda` = bagian keterangan yang ditulis merah. */
export function isiKejadian(centang, kasusApi) {
  const p = kasusApi?.per_tahap;
  if (p) {
    const total = ["triage", "tugas", "tangani", "pantau", "selesai"].reduce((n, k) => n + (Number(p[k]) || 0), 0);
    const triage = Number(p.triage) || 0;
    const tugas = Number(p.tugas) || 0;
    const tangani = Number(p.tangani) || 0;
    const pantau = Number(p.pantau) || 0;
    const selesai = Number(p.selesai) || 0;
    return {
      lapor: {
        nilai: String(total),
        satuan: tr("laporan"),
        ket: tr("tercatat di sekolah"),
        bacaan: tr("{n} laporan tercatat di sekolah", { n: total }),
      },
      triage: {
        nilai: String(triage),
        satuan: tr("menunggu"),
        nada: triage ? "r" : "",
        ket: triage ? tr("menunggu dicek") : tr("antrean kosong"),
        bacaan: triage ? tr("{n} laporan menunggu dicek", { n: triage }) : tr("Tidak ada laporan menunggu dicek"),
      },
      tugas: {
        nilai: String(tugas),
        satuan: tr("menunggu"),
        ket: tugas ? tr("belum dibagi tugas") : tr("semua sudah dibagi"),
        bacaan: tugas
          ? tr("{n} kasus menunggu pembagian tugas", { n: tugas })
          : tr("Tidak ada kasus menunggu pembagian tugas"),
      },
      tangani: {
        nilai: String(tangani),
        satuan: tr("berjalan"),
        ket: tr("rencana penanganan"),
        bacaan: tr("{n} kasus dalam rencana penanganan", { n: tangani }),
      },
      pantau: {
        nilai: String(pantau),
        satuan: tr("dipantau"),
        ket: tr("{n} kasus sudah selesai", { n: selesai }),
        bacaan: tr("{pantau} kasus dipantau, {selesai} kasus sudah selesai", { pantau, selesai }),
      },
    };
  }

  const ks015Ditanggapi = BUTIR_KS015.length > 0 && BUTIR_KS015.every((id) => centang[id]);
  const tugas = ks015Ditanggapi ? 0 : 1;
  const tangani = ks015Ditanggapi ? 4 : 3;
  return {
    lapor: {
      nilai: "16",
      satuan: tr("laporan"),
      ket: tr("sejak 19 Okt, 8 di November").replaceAll(" ", NB),
      bacaan: tr("16 laporan sejak 19 Oktober, 8 di bulan November"),
    },
    triage: {
      nilai: "1",
      satuan: tr("menunggu"),
      nada: "r",
      ket: tr("KS-016, Darurat"),
      bacaan: tr("1 laporan Darurat menunggu dicek"),
    },
    tugas: {
      nilai: String(tugas),
      satuan: tr("menunggu"),
      ket: tugas ? tr("tanggapan pertama") : tr("semua sudah ditanggapi"),
      bacaan: tugas
        ? tr("1 kasus menunggu tanggapan pertama penanggung jawab")
        : tr("Tidak ada kasus yang menunggu tanggapan pertama"),
    },
    tangani: {
      nilai: String(tangani),
      satuan: tr("berjalan"),
      ket: `${tr("rencana penanganan").replace(" ", NB)},`,
      tanda: tr("1 terlambat"),
      bacaan: tr("{n} kasus dalam rencana penanganan, 1 lewat batas waktu", { n: tangani }),
    },
    pantau: {
      nilai: "3",
      satuan: tr("dipantau"),
      ket: tr("8 kasus sudah selesai"),
      bacaan: tr("3 kasus dipantau, 8 kasus sudah selesai"),
    },
  };
}

/** Angka kaki panel kejadian, sama dengan kartu angka di layar Kasus. */
export const KINERJA_KASUS = { aktif: 8, ketepatanSla: "96%", responRata: "42 menit" };
export const responRataTampil = () => tr("{n} menit", { n: 42 });

/**
 * Langkah yang angkanya tampil langsung di halaman, per alur (id langkah di bersama/alur.js).
 * Semua langkah tetap ada di laci "Lihat semua langkah".
 */
export const LANGKAH_KUNCI = {
  cegah: ["skrining", "tindak", "checklist"],
  kejadian: ["triage", "tugas", "tangani"],
};

// ── Perlu keputusan Anda ────────────────────────────────────────────────────────────────────────

/** Kalimat pembuka di bawah sapaan, mengikuti isi kartu Perlu keputusan Anda. */
export function kalimatPembuka({ kasus = 0, menunggu = 0, belumScreening = 0 }) {
  const bagian = [];
  if (kasus) bagian.push(tr("{n} kasus", { n: kasus }));
  if (menunggu) bagian.push(tr("{n} anak terindikasi Perlu Perhatian Lebih tanpa tindak lanjut", { n: menunggu }));
  else if (belumScreening) bagian.push(tr("{n} anak yang belum ikut screening", { n: belumScreening }));
  return bagian.length
    ? tr("{bagian} menunggu keputusan Anda.", { bagian: bagian.join(tr(" dan ")) })
    : tr("Tidak ada yang menunggu keputusan Anda saat ini.");
}

/**
 * Tiga butir, tidak lebih, Darurat paling atas. `pil` = nada pil penanda, `warna` = warna teks
 * status (r merah, o jingga), `tujuan` = layar dan aksi tombol Buka, `ingatkan` = butir yang bisa
 * dikirimi pengingat. Butir ketiga: anak Waspada tanpa tindak lanjut selama masih ada, lalu
 * formulir skrining yang belum lengkap.
 */
export function daftarKeputusan(tindak, opsi = {}) {
  const kasusMendesak = Array.isArray(opsi.kasusMendesak) ? opsi.kasusMendesak : null;
  const belumScreening = Number(opsi.belumScreening);
  const kelasBelum = Array.isArray(opsi.kelasBelum) ? opsi.kelasBelum : null;

  const labelBelum =
    kelasBelum?.length > 0
      ? kelasBelum
          .slice(0, 3)
          .map((k) => `${k.kelas} (${k.belum ?? k.anak})`)
          .join(", ")
      : KELAS_BELUM;
  const jumlahBelum = Number.isFinite(belumScreening) ? belumScreening : JUMLAH_BELUM;

  const skrining = tindak.menunggu
    ? {
        id: "skrining",
        penanda: tr("Screening"),
        pil: "mid",
        judul: tr("{n} anak terindikasi Perlu Perhatian Lebih", { n: tindak.menunggu }),
        status: tr("belum punya tindak lanjut"),
        warna: "o",
        meta: tr("Disusun Guru BK · {n} anak lain belum ikut screening ({kelas})", { n: jumlahBelum, kelas: labelBelum }),
        labelBuka: tr("Buka screening HEART"),
        tujuan: { layar: "skrining", aksi: { jenis: "gulir", id: "daftar-anak" } },
        ingatkan: true,
      }
    : {
        id: "skrining",
        penanda: tr("Screening"),
        pil: "mid",
        judul: tr("{n} anak", { n: jumlahBelum }),
        status: tr("belum ikut screening"),
        warna: "",
        meta: tr("Formulir kelas {kelas} belum lengkap", { kelas: labelBelum }),
        labelBuka: tr("Buka screening HEART"),
        tujuan: { layar: "skrining" },
        ingatkan: true,
      };

  if (kasusMendesak) {
    const dariKasus = kasusMendesak.slice(0, 2).map((c) => ({
      id: c.id,
      penanda: tr(c.tingkat || "Kasus"),
      pil: c.tingkat === "Darurat" ? "crit" : "bad",
      judul: c.id,
      status:
        c.tahap === "triage"
          ? tr("menunggu dicek")
          : tr(LABEL_TAHAP[c.tahap] || (c.tahap ? String(c.tahap) : "berjalan")),
      warna: c.tingkat === "Darurat" ? "o" : "r",
      meta: [tr(c.judul), c.kelas ? tr("kelas {kelas}", { kelas: c.kelas }) : null, c.anak].filter(Boolean).join(" · "),
      labelBuka: tr("Buka kasus {id}", { id: c.id }),
      tujuan: { layar: "kasus", aksi: { jenis: "kasus", id: c.id } },
    }));
    return [...dariKasus, skrining];
  }

  return [
    {
      id: "ks-016",
      penanda: tr("Darurat"),
      pil: "crit",
      judul: "KS-016",
      status: tr("menunggu dicek, sisa 15 menit"),
      warna: "o",
      meta: tr("Dugaan pendekatan tidak wajar di 3A · Anda memutuskan rujukan ke UPTD PPA"),
      labelBuka: tr("Buka kasus KS-016"),
      tujuan: { layar: "kasus", aksi: { jenis: "kasus", id: "KS-016" } },
    },
    {
      id: "ks-010",
      penanda: tr("Tinggi"),
      pil: "bad",
      judul: "KS-010",
      status: tr("rencana penanganan terlambat 2 hari"),
      warna: "r",
      meta: tr("Pemukulan di 4B · orang tua belum bisa dihubungi · diteruskan ke Anda"),
      labelBuka: tr("Buka kasus KS-010"),
      tujuan: { layar: "kasus", aksi: { jenis: "kasus", id: "KS-010" } },
    },
    skrining,
  ];
}

const PENGINGAT_WALAS = {
  peran: "walas",
  ikon: "skrining",
  nada: "warn",
  judul: "Pengingat dari Bu Hartini",
  isi: "Lengkapi screening HEART Bagas dan Putri sebelum Jumat, 13 Nov.",
  tujuan: { layar: "kelas", aksi: { jenis: "gulir", id: "checklist" } },
};

/**
 * Pengingat tombol Ingatkan: notifikasi lonceng Guru BK (selama ada anak Waspada tanpa tindak
 * lanjut) dan wali kelas (Bu Rina, satu-satunya wali kelas di demo), plus teks pemberitahuannya.
 */
export function pengingat(tindak) {
  const wali = BELUM_TERPETAKAN.map((k) => k.wali);
  if (!tindak.menunggu) {
    return {
      notifikasi: [PENGINGAT_WALAS],
      pesan: tr("Pengingat terkirim ke {a}, dan {b}", { a: wali.slice(0, -1).join(", "), b: wali[wali.length - 1] }),
      label: tr("Ingatkan wali kelas {kelas}", { kelas: KELAS_BELUM }),
    };
  }
  return {
    notifikasi: [
      {
        peran: "bk",
        ikon: "skrining",
        nada: "warn",
        judul: "Pengingat dari Bu Hartini",
        isi: `Susun tindak lanjut untuk ${tindak.menunggu} anak terindikasi Perlu Perhatian Lebih.`,
        tujuan: { layar: "skrining", aksi: { jenis: "gulir", id: "daftar-anak" } },
      },
      PENGINGAT_WALAS,
    ],
    pesan: tr("Pengingat terkirim ke Bu Laras dan wali kelas {kelas}", { kelas: KELAS_BELUM }),
    label: tr("Ingatkan Guru BK dan wali kelas {kelas}", { kelas: KELAS_BELUM }),
  };
}

export const PESAN_UNDUH = "Laporan pimpinan (PDF) sedang disiapkan";
