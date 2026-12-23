/**
 * Bahasa UI: id atau en. `tr` memakai teks Indonesia di kode sebagai kunci.
 * Urutan sumber: ubahan dari CMS (menu Bahasa), lalu kamus bawaan, lalu teks aslinya.
 */

import { KAMUS_EN } from "./kamusEn.js";
import { POLA_SIAP } from "./pola.js";

const KUNCI = "sp-bahasa";
const PENDENGAR = new Set();

let bahasa = "id";
let ubahan = { id: {}, en: {} };
let turunan = {};
let adaUbahanId = false;
let versi = 0;

const BATAS_INGATAN = 5000;
const ingatan = new Map();

export function bacaBahasa() {
  return bahasa;
}

export function localeTanggal() {
  return bahasa === "en" ? "en-GB" : "id-ID";
}

/** Naik setiap teks dari CMS diganti, supaya layar merender ulang. */
export function bacaVersiTeks() {
  return versi;
}

const NOMOR_TAHAP = /^\p{L}+\s*\d+\s*:\s*/u;

/**
 * Teks instrumen HEART kadang tampil sebagian: "Tahap 1:" dibuang, rubrik dipotong sebelum kurung,
 * dan pernyataan panjang dipendekkan server jadi 69 huruf.
 */
function susunTurunan(peta) {
  const hasil = {};
  for (const [asli, baru] of Object.entries(peta)) {
    if (/^Tahap\s*\d+\s*:/i.test(asli)) hasil[asli.replace(NOMOR_TAHAP, "")] ??= baru.replace(NOMOR_TAHAP, "");
    const kurung = asli.indexOf(" (");
    if (kurung > 0 && baru.includes(" (")) hasil[asli.slice(0, kurung)] ??= baru.slice(0, baru.indexOf(" ("));
    if (asli.length > 72) hasil[`${asli.slice(0, 69).trimEnd()}…`] ??= baru.length > 72 ? `${baru.slice(0, 69).trimEnd()}…` : baru;
  }
  return hasil;
}

/** Pasang teks yang diubah di CMS: { id: {kunci: teks}, en: {kunci: teks} }. */
export function pasangUbahan(teks) {
  const id = teks?.id ?? {};
  const en = teks?.en ?? {};
  ubahan = { id: { ...susunTurunan(id), ...id }, en };
  turunan = susunTurunan(en);
  adaUbahanId = Object.keys(id).length > 0;
  ingatan.clear();
  versi += 1;
  PENDENGAR.forEach((fn) => fn(bahasa));
}

function terapkanDokumen() {
  if (typeof document === "undefined") return;
  document.documentElement.lang = bahasa === "en" ? "en" : "id";
}

export function initBahasa() {
  try {
    const simpan = localStorage.getItem(KUNCI);
    if (simpan === "en" || simpan === "id") bahasa = simpan;
  } catch {
    /* penyimpanan ditolak */
  }
  terapkanDokumen();
  return bahasa;
}

/** Terapkan bahasa akun setelah login atau auth/me. Nilai lain diabaikan. */
export function terapkanBahasaAkun(nilai) {
  if (nilai === "en" || nilai === "id") setBahasa(nilai);
}

export function setBahasa(berikut) {
  const nilai = berikut === "en" ? "en" : "id";
  if (nilai === bahasa) return bahasa;
  bahasa = nilai;
  ingatan.clear();
  try {
    localStorage.setItem(KUNCI, bahasa);
  } catch {
    /* penyimpanan ditolak */
  }
  terapkanDokumen();
  PENDENGAR.forEach((fn) => fn(bahasa));
  return bahasa;
}

export function langganBahasa(fn) {
  PENDENGAR.add(fn);
  return () => PENDENGAR.delete(fn);
}

function isi(teks, vars) {
  if (!vars) return teks;
  return String(teks).replace(/\{(\w+)\}/g, (_, k) => (vars[k] == null ? "" : String(vars[k])));
}

const SATU_JAMAK =
  /(^|[^\d.,])1 (area|place|token|case|parent|note|statement|report|mission|item|pair|tap|hit|student|minute|message|badge|school|stage|session|point|step|day|week)s\b/g;

/** Kamus Inggris memakai bentuk jamak; angka 1 dikembalikan ke bentuk tunggal. */
function tunggal(teks) {
  if (bahasa !== "en" || !teks.includes("1 ")) return teks;
  return teks.replace(SATU_JAMAK, "$11 $2").replace(/(^|[^\d.,])1 children\b/g, "$11 child");
}

const LABEL_TAHAP = {
  lapor: "Lapor",
  triage: "Cek awal",
  tugas: "Bagi tugas",
  tangani: "Tangani",
  pantau: "Pantau & selesai",
  selesai: "Selesai",
};

const HARI_PANJANG = "Senin|Selasa|Rabu|Kamis|Jumat|Sabtu|Minggu(?! ini)";
const HARI_PENDEK = "Sen|Sel|Rab|Kam|Jum|Sab|Min";
const BULAN = "Jan|Feb|Mar|Apr|Mei|Jun|Jul|Agu|Sep|Okt|Nov|Des";
const TANDA_TANGGAL = new RegExp(`\\b(?:${HARI_PENDEK})\\b|^(?:${HARI_PANJANG}),|^hari ini|^\\d{1,2} (?:${BULAN})`);
const KATA_DI_TANGGAL = new RegExp(`\\b(?:${HARI_PANJANG}|${HARI_PENDEK}|${BULAN}|hari ini|tepat waktu|terlambat)\\b`, "g");

/** Teks pengganti untuk satu kunci di bahasa aktif. Undefined bila tidak ada. */
function cari(kunci) {
  const pas = cariPas(kunci);
  if (pas !== undefined || kunci.length > 48 || !/^\p{Ll}/u.test(kunci)) return pas;
  // Nama di tengah kalimat ditulis huruf kecil, mis. "kantin" dari "Kantin".
  const besar = cariPas(kunci[0].toUpperCase() + kunci.slice(1));
  return besar && besar[0].toLowerCase() + besar.slice(1);
}

function cariPas(kunci) {
  const ubah = ubahan[bahasa];
  if (Object.hasOwn(ubah, kunci)) return ubah[kunci];
  if (bahasa === "id") return undefined;
  const bawaan = KAMUS_EN[kunci];
  if (bawaan !== undefined) return bawaan;
  return turunan[kunci];
}

function isiPola(isian, aturan) {
  const hasil = {};
  for (const [nama, nilai] of Object.entries(isian)) {
    const jenis = aturan[nama]?.jenis;
    if (jenis === "tahap") hasil[nama] = potongan(LABEL_TAHAP[nilai] ?? nilai);
    else if (jenis === "daftar") hasil[nama] = nilai.split(", ").map(potongan).join(", ");
    else hasil[nama] = jenis === "teks" ? potongan(nilai) : nilai;
  }
  return hasil;
}

/** Kalimat susunan: tanpa titik akhir, pola, lalu "a: b", "a · b", dan tanggal singkat. */
function susunan(teks) {
  if (teks.endsWith(".")) {
    const tanpaTitik = cari(teks.slice(0, -1));
    if (tanpaTitik !== undefined) return `${tanpaTitik}.`;
  }
  for (const { id, regex, aturan } of POLA_SIAP) {
    const cocok = teks.match(regex);
    if (cocok) return isi(cari(id) ?? id, isiPola(cocok.groups ?? {}, aturan));
  }
  if (teks.includes(": ") && teks.length <= 140) {
    const i = teks.indexOf(": ");
    const kiri = teks.slice(0, i);
    const kanan = teks.slice(i + 2);
    const a = potongan(kiri);
    const b = potongan(kanan);
    if (a !== kiri || b !== kanan) return `${a}: ${b}`;
  }
  if (teks.includes(" · ") && teks.length <= 80) {
    const bagian = teks.split(" · ");
    const ubah = bagian.map(potongan);
    if (bagian.length <= 4 && ubah.some((u, i) => u !== bagian[i])) return ubah.join(" · ");
  }
  if (teks.length <= 48 && TANDA_TANGGAL.test(teks)) return teks.replace(KATA_DI_TANGGAL, (kata) => cari(kata) ?? kata);
  return teks;
}

function potongan(teks) {
  return cari(teks) ?? susunan(teks);
}

/** Tampilkan teks menurut bahasa aktif. Kunci = kalimat Indonesia asli di kode. */
export function tr(kunci, vars) {
  if (kunci == null || kunci === "") return "";
  // Label segmen kadang berupa elemen React (teks + angka). Jangan diubah jadi string.
  if (typeof kunci !== "string") return kunci;
  if (bahasa === "id" && !adaUbahanId) return isi(kunci, vars);
  let teks = ingatan.get(kunci);
  if (teks === undefined) {
    teks = potongan(kunci);
    if (ingatan.size > BATAS_INGATAN) ingatan.clear();
    ingatan.set(kunci, teks);
  }
  return tunggal(isi(teks, vars));
}

if (typeof window !== "undefined") initBahasa();
