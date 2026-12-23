import { apiAktif, apiTeks, apiTeksIsi, bacaToken } from "../api/client.js";
import { pasangUbahan } from "./bahasa.js";

/**
 * Teks yang diubah di menu Bahasa CMS. Salinan terakhir disimpan di perangkat supaya langsung dipakai
 * saat dibuka; bila server tidak menjawab, aplikasi tetap memakai salinan itu atau teks bawaan.
 */
const SIMPAN = "sp-teks";
const JEDA = 10 * 60 * 1000;

let data = { aplikasi: null, isi: null };
let terakhir = 0;

function pasang() {
  const { aplikasi, isi } = data;
  // Teks aplikasi di belakang: bila kuncinya sama dengan isi HEART, ubahan aplikasi yang dipakai.
  pasangUbahan({ id: { ...isi?.id, ...aplikasi?.id }, en: { ...isi?.en, ...aplikasi?.en } });
}

function simpan() {
  try {
    localStorage.setItem(SIMPAN, JSON.stringify(data));
  } catch {
    /* penyimpanan penuh atau ditolak; dimuat lagi lain kali */
  }
}

async function ambil(nama, api) {
  const res = await api(data[nama]?.versi);
  if (!res?.versi || res.sama) return false;
  data = { ...data, [nama]: { versi: res.versi, id: res.id ?? {}, en: res.en ?? {} } };
  return true;
}

/** Pasang salinan di perangkat. Dipanggil sekali sebelum layar pertama tampil. */
export function pasangTeksTersimpan() {
  if (!apiAktif()) return;
  try {
    const isi = JSON.parse(localStorage.getItem(SIMPAN) || "null");
    if (isi && typeof isi === "object") {
      data = { aplikasi: isi.aplikasi ?? null, isi: isi.isi ?? null };
      pasang();
    }
  } catch {
    /* salinan rusak: pakai teks bawaan */
  }
}

/** Muat teks terbaru. Teks HEART dan misi hanya diminta bila sudah masuk. */
export async function muatTeks({ paksa = false } = {}) {
  if (!apiAktif() || (!paksa && Date.now() - terakhir < JEDA)) return;
  terakhir = Date.now();
  const hasil = await Promise.allSettled([ambil("aplikasi", apiTeks), bacaToken() ? ambil("isi", apiTeksIsi) : false]);
  if (!hasil.some((h) => h.status === "fulfilled" && h.value)) return;
  pasang();
  simpan();
}
