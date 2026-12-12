/**
 * Tautan WhatsApp untuk tombol "Hubungi orang tua" di prototipe Sekolah Proteksi. Memakai wa.me
 * tanpa nomor (instruksi pemilik produk 2026-11-25): WhatsApp terbuka dengan kalimat pembuka yang
 * sudah terisi, wali kelas memilih kontaknya sendiri lalu melanjutkan pesannya. Arahnya hanya dari
 * sekolah ke keluarga: orang tua dan remaja TIDAK punya tombol untuk menghubungi wali kelas atau
 * Guru BK; semua dari mereka lewat formulir (Lapor Aman, Cerita). Tidak ada nomor telepon, nomor
 * layanan, atau panggilan di prototipe ini.
 */

/** URL wa.me dengan teks terisi, tanpa nomor tujuan. */
export function tautanWa(teks) {
  return `https://wa.me/?text=${encodeURIComponent(teks)}`;
}

/**
 * Kalimat pembuka staf sekolah ke orang tua (laporan anak).
 * Live: isi dari nama sungguhan dan peran pengirim (wali kelas / Guru BK / Kepala Sekolah).
 */
export function pesanWalasKeOrtu({
  namaOrtu = "Ibu Dewi",
  namaWalas = "Bu Rina",
  kelas = "2B",
  namaAnak = "Raka",
  peran = "wali kelas",
} = {}) {
  const ortu = String(namaOrtu || "Orang tua").trim() || "Orang tua";
  const pengirim = String(namaWalas || "Staf sekolah").trim() || "Staf sekolah";
  const kodeKelas = String(kelas || "").trim();
  const anak = String(namaAnak || "anak").split(/\s+/).filter(Boolean)[0] || "anak";
  const peranTampil = String(peran || "wali kelas").trim() || "wali kelas";
  // Hindari "wali kelas kelas X": bila peran sudah "wali kelas", sisipkan kode tanpa kata "kelas" ganda.
  const labelKelas =
    peranTampil === "wali kelas" && kodeKelas
      ? ` ${kodeKelas}`
      : kodeKelas
        ? ` kelas ${kodeKelas}`
        : "";
  return (
    `Halo ${ortu}, saya ${pengirim}, ${peranTampil}${labelKelas}. ` +
    `Saya ingin ngobrol sebentar tentang ${anak}, terutama hasil screening HEART-nya ` +
    `dan dukungan yang sedang kami jalankan di sekolah. `
  );
}

/** Cadangan demo (persona Raka). */
export const PESAN_WA = {
  walasKeOrtu: pesanWalasKeOrtu(),
};
