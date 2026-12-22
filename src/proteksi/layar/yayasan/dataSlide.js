/** Urutan slide, bab di dock, dan aturan warna laporan yayasan. Angkanya sudah jadi dari API. */

export const BAB = [
  { id: "A", nama: "Ringkasan", ikon: "data_usage", pisah: true },
  { id: "B", nama: "Hal Mendesak", ikon: "notification_important", nada: "merah" },
  { id: "C", nama: "Kondisi Siswa", ikon: "favorite" },
  { id: "D", nama: "Suara Siswa", ikon: "forum", pisah: true },
  { id: "E", nama: "Tindak Lanjut", ikon: "assignment_ind" },
  { id: "F", nama: "Keputusan", ikon: "checklist", nada: "hijau" },
];

export const SLIDE = [
  { id: "A1", nama: "Ringkasan Kelas", judul: "Ringkasan Kondisi Kelas {kelas}" },
  { id: "B1", nama: "Perlu Segera Ditindaklanjuti", judul: "Hal yang Perlu Segera Ditindaklanjuti" },
  { id: "C1", nama: "Peta HEART Kelas", judul: "Peta HEART Kelas" },
  { id: "C2", nama: "Indikator yang Paling Menonjol", judul: "Indikator Perlu Perhatian vs Indikator Terbaik" },
  { id: "D1", nama: "Rasa Aman dan Tempat Bercerita", judul: "Gambaran Rasa Aman dan Tempat Bercerita para Siswa" },
  { id: "D2", nama: "Celah Perundungan", judul: "Celah Perundungan" },
  { id: "D3", nama: "Cara Siswa Mengelola Emosi", judul: "Cara Siswa Mengelola Emosi" },
  { id: "D4", nama: "Kepedulian Siswa", judul: "Kepedulian Siswa" },
  { id: "D5", nama: "Gadget dan Emosi", judul: "Gadget dan Emosi" },
  { id: "E1", nama: "Lapisan Prioritas", judul: "Lapisan Prioritas Pendampingan" },
  { id: "F1", nama: "Rekomendasi untuk Yayasan", judul: "Rekomendasi untuk Yayasan" },
];

/** Slide milik satu bab, lengkap dengan nomor urutnya di seluruh laporan. */
export function slideBab(bab) {
  return SLIDE.map((s, nomor) => ({ ...s, nomor })).filter((s) => s.id[0] === bab);
}

export function judulSlide(slide, kelas) {
  return slide.judul.replace("{kelas}", kelas);
}

export function siswa(h) {
  return `${h.n} siswa (${h.p}%)`;
}

const DIPENDAM = ["Menangis", "Diam sendiri", "Menghindar"];
const BANGKIT = ["Langsung mencoba lagi", "Butuh waktu untuk tenang"];

/** Merah bila di bawah 25%, sesuai panduan rumus slide D1. */
export function nadaAman(x) {
  return x.label === "Di sekolah" && x.p < 25 ? "merah" : "ungu";
}

export function nadaCerita(x) {
  if (x.label === "Tidak cerita ke siapa pun") return "merah";
  return x.label === "Guru BK" && x.n === 0 ? "merah" : "ungu";
}

export function nadaMarah(x) {
  return DIPENDAM.includes(x.label) || x.label.startsWith("Marah-marah") ? "merah" : "ungu";
}

export function nadaGagal(x) {
  return BANGKIT.includes(x.label) ? "hijau" : "merah";
}

const JENIS = new Set(["sma", "smk", "smp", "sd", "tk", "ma", "mts", "mi", "paud", "islam", "negeri", "swasta"]);

/** Dua huruf untuk lencana sekolah: kata pertama dan terakhir tanpa jenis sekolahnya. */
export function inisialSekolah(nama) {
  const semua = String(nama || "").split(/\s+/).filter(Boolean);
  const kata = semua.filter((k) => !JENIS.has(k.toLowerCase()));
  const pakai = kata.length ? kata : semua;
  if (!pakai.length) return "?";
  const huruf = pakai.length === 1 ? pakai[0].slice(0, 2) : pakai[0][0] + pakai[pakai.length - 1][0];
  return huruf.toUpperCase();
}

export function namaBerkas(sekolah, kelas, periode) {
  const teks = `Laporan ${sekolah} Kelas ${kelas} ${periode}`;
  return `${teks.replace(/·/g, "").replace(/[\\/:*?"<>|]+/g, "-").replace(/\s+/g, " ").trim()}.pptx`;
}
