/**
 * Data dan aturan murni menu Siswa wali kelas (pesan WhatsApp ke orang tua atau siswa).
 * Aturan yang sama dipegang server (PesanWa.php); di sini hanya untuk tampilan dan mode demo.
 */
import { ANAK_2B } from "../bersama/heart.js";

export const KODE_WA = {
  NAMA_SISWA: "Nama lengkap siswa",
  NAMA_ORTU: "Nama orang tua atau wali",
  KELAS: "Kelas siswa",
  HASIL_HEART: "Status hasil Screening HEART terakhir",
  LINK_APLIKASI: "Alamat aplikasi Sekolah Proteksi",
  USERNAME: "Username penerima",
  PASSCODE: "Passcode masuk pertama, selama akun penerima belum aktif",
  NAMA_WALI_KELAS: "Nama wali kelas pengirim",
};

/** Nama kode lama di pesan yang sudah telanjur disimpan; server mengisinya sama. */
const KODE_LAMA = { PASSWORD: "PASSCODE" };

/** Jenjang yang siswanya boleh dikirimi pesan langsung; di bawahnya orang tua saja. */
const JENJANG_SISWA = ["SMP", "MTS", "SMA", "SMK", "MA"];

export function bolehKeSiswa(jenjang) {
  return JENJANG_SISWA.includes(String(jenjang || "").trim().toUpperCase());
}

/** Kode di dalam [ ] yang tidak dikenal. */
export function kodeAsing(isi) {
  const asing = new Set();
  for (const [, kode] of String(isi || "").matchAll(/\[([^[\]]*)\]/g)) {
    if (!Object.hasOwn(KODE_WA, KODE_LAMA[kode] || kode)) asing.add(kode);
  }
  return [...asing];
}

export const FILTER_STATUS = [
  { id: "semua", label: "Semua" },
  { id: "waspada", label: "Perlu Perhatian Lebih" },
  { id: "perhatian", label: "Perlu Diperhatikan" },
  { id: "baik", label: "Aman" },
  { id: "belum", label: "Belum screening" },
];

const URUT = { waspada: 0, perhatian: 1, belum: 2, baik: 3 };

export function statusSiswa(s) {
  return s?.heart?.status || "belum";
}

/** Saring per status dan nama; yang paling perlu perhatian di atas, lalu urut nama. */
export function saringSiswa(daftar, { status = "semua", cari = "" } = {}) {
  const kata = cari.trim().toLowerCase();
  return daftar
    .filter((s) => status === "semua" || statusSiswa(s) === status)
    .filter((s) => !kata || s.nama.toLowerCase().includes(kata) || (s.ortu?.nama || "").toLowerCase().includes(kata))
    .sort((a, b) => URUT[statusSiswa(a)] - URUT[statusSiswa(b)] || a.nama.localeCompare(b.nama, "id"));
}

export function ringkasSiswa(daftar) {
  const n = { total: daftar.length, waspada: 0, perhatian: 0, baik: 0, belum: 0 };
  for (const s of daftar) n[statusSiswa(s)] += 1;
  return n;
}

export const TEMPLATE_BAWAAN = {
  ortu:
    "Assalamu'alaikum warahmatullahi wabarakatuh.\n\n" +
    "Bapak/Ibu [NAMA_ORTU], orang tua/wali ananda [NAMA_SISWA] (kelas [KELAS]).\n\n" +
    "Hasil Screening HEART ananda sudah bisa dilihat di aplikasi Sekolah Proteksi. Hasil terakhir: [HASIL_HEART].\n\n" +
    "Silakan masuk lewat tautan berikut:\n[LINK_APLIKASI]\nUsername: [USERNAME]\nPasscode: [PASSCODE]\n\n" +
    "Hasil ini bukan diagnosis. Bila ada yang ingin didiskusikan, silakan balas pesan ini.\n\n" +
    "Terima kasih atas kerja sama Bapak/Ibu.\n\n" +
    "Wassalamu'alaikum warahmatullahi wabarakatuh.\n[NAMA_WALI_KELAS], wali kelas [KELAS]",
  siswa:
    "Halo [NAMA_SISWA],\n\n" +
    "Ini [NAMA_WALI_KELAS], wali kelasmu. Aplikasi Sekolah Proteksi sudah bisa kamu pakai.\n\n" +
    "Masuk lewat tautan ini:\n[LINK_APLIKASI]\nUsername: [USERNAME]\nPasscode: [PASSCODE]\n\n" +
    "Di sana ada hasil Screening HEART-mu, misi kecil yang bisa kamu coba, dan tombol Lapor kalau ada yang bikin kamu nggak nyaman.\n\n" +
    "Salam,\n[NAMA_WALI_KELAS]",
};

/** Kode passcode dipakai di pesan ini (nama baru atau lama). */
export function pakaiPasscode(isi) {
  return /\[(PASSCODE|PASSWORD)\]/.test(String(isi || ""));
}

/** Akun penerima sudah punya password sendiri. */
export function akunAktif(siswa, tujuan) {
  return Boolean(tujuan === "siswa" ? siswa?.siswa_akun_aktif : siswa?.ortu?.akun_aktif);
}

/** Kelas 2B contoh untuk mode demo (jenjang SD: pesan hanya ke orang tua). */
export const DEMO_SISWA = {
  sekolah: { nama: "SD Contoh", jenjang: "SD" },
  boleh_siswa: false,
  data: ANAK_2B.map((a, i) => ({
    id: i + 1,
    nama: a.nama,
    kelas: "2B",
    ortu: { nama: `Orang tua ${a.nama.split(" ")[0]}`, punya_akun: true },
    siswa_punya_akun: false,
    heart: a.heart ? { status: a.status, aspek: a.heart } : null,
  })),
};

/** Pengisian kode di mode demo. Passcode tidak pernah dibuat di demo. */
export function isiDemo(template, siswa, tujuan, namaWalas = "Bu Rina") {
  const nilai = {
    NAMA_SISWA: siswa.nama,
    NAMA_ORTU: siswa.ortu?.nama || "Bapak/Ibu",
    KELAS: siswa.kelas || "-",
    HASIL_HEART: siswa.heart ? { baik: "Aman", perhatian: "Perlu Diperhatikan", waspada: "Perlu Perhatian Lebih" }[siswa.heart.status] : "belum ada",
    LINK_APLIKASI: "https://contoh.sekolahproteksi.id",
    USERNAME: tujuan === "siswa" ? "contoh.siswa" : "contoh.ortu",
    PASSCODE: "(contoh passcode)",
    NAMA_WALI_KELAS: namaWalas,
  };
  return String(template).replace(/\[([A-Z_]+)\]/g, (asli, kode) => nilai[KODE_LAMA[kode] || kode] ?? asli);
}
