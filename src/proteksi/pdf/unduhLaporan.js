import { apiLaporanPdf } from "../api/client";
import { tr } from "../i18n/bahasa.js";

/** Unduh PDF hasil HEART. Pembuat PDF baru dimuat saat dipakai karena ukurannya besar. */
export async function unduhLaporanHeart(heartId) {
  const isi = await apiLaporanPdf(heartId);
  const { buatBlobLaporan } = await import("./buatLaporan.jsx");
  const url = URL.createObjectURL(await buatBlobLaporan(isi));
  const a = document.createElement("a");
  a.href = url;
  a.download = namaBerkas(isi);
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return isi;
}

/** Galat dari server dipakai apa adanya; sisanya gagal memuat pembuat PDF. */
export function pesanGagalUnduh(err) {
  return err?.status ? err.message : tr("PDF belum bisa dibuat. Muat ulang halaman, lalu coba lagi.");
}

function namaBerkas({ siswa }) {
  const bersih = `${siswa.nama || "siswa"} ${siswa.kelas || ""}`.replace(/[^\p{L}\p{N}. ]/gu, "").trim().replace(/\s+/g, "-");
  return `Hasil-HEART-${bersih}.pdf`;
}
