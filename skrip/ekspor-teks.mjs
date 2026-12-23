/* global process, console */
/**
 * Tulis semua teks aplikasi ke satu berkas JSON untuk menu Bahasa di CMS.
 * Jalankan setiap ada teks baru: npm run teks:ekspor
 * Tujuan bawaan: ../fammi-proteksi-backend/database/data/teks_aplikasi.json
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { KAMUS_EN } from "../src/proteksi/i18n/kamusEn.js";
import { KAMUS_EN_SERVER } from "../src/proteksi/i18n/kamusEnSisa7.js";
import { KAMUS_POLA, KATA_TANGGAL } from "../src/proteksi/i18n/pola.js";
import { LANGKAH_SKRINING } from "../src/proteksi/layar/ruangKelasData.js";
import { BUTIR_HEART, PENDUKUNG, PERTANYAAN_KEAMANAN } from "../src/proteksi/layar/skriningData.js";

const akar = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const tujuan = path.resolve(process.argv[2] ?? path.join(akar, "../fammi-proteksi-backend/database/data/teks_aplikasi.json"));

const BAGIAN = [
  ["Game", /\/gim\//],
  ["Aplikasi orang tua", /\/layar\/(OrangTua|orangTua|checklistRumah)/],
  ["Aplikasi siswa", /\/layar\/(Remaja|remaja)/],
  ["Masuk dan akun", /\/(App|Login|BuatPassword|GantiPassword|AuthContext)\.jsx$/],
  ["Kasus", /\/layar\/(Kasus|kasus|GrafikKasus)/],
  ["Laporan anak", /\/layar\/(ProfilAnak|profilAnak|LaporanHeart)/],
  ["Ruang wali kelas", /\/layar\/(RuangKelas|ruangKelas)/],
  ["Screening dan hasil HEART", /\/layar\/(Skrining|skrining|Pemetaan|pemetaan)/],
  ["Ringkasan dan Gerakan", /\/layar\/(Ringkasan|ringkasan|Gerakan|gerakan)/],
];
const URUTAN = [
  "Umum", "Masuk dan akun", "Aplikasi orang tua", "Aplikasi siswa", "Game", "Ringkasan dan Gerakan", "Kasus",
  "Laporan anak", "Ruang wali kelas", "Screening dan hasil HEART", "Formulir observasi", "Kalimat otomatis", "Tanggal", "Pesan server", "Contoh demo",
];
// Nama tokoh dan nomor kasus contoh: hanya tampil di mode demo.
const CONTOH = /\b(Raka|Kirana|Bagas|Putri|Rizky|Nadia|Nia|Bu Rina|Bu Laras|Bu Hartini|Ibu Dewi|Pak Bambang|Pak Hadi|Pak Joko|KS-0\d\d|2B|8B)\b/;

function berkasKode(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return e.name === "i18n" ? [] : berkasKode(p);
    return /\.jsx?$/.test(e.name) && !/\.test\./.test(e.name) ? [{ nama: p.replaceAll("\\", "/"), isi: fs.readFileSync(p, "utf8") }] : [];
  });
}

const kode = berkasKode(path.join(akar, "src"));

function bagianDari(kunci) {
  const kutip = JSON.stringify(kunci).slice(1, -1);
  const bentuk = [`"${kutip}"`, `'${kunci}'`, `\`${kunci}\``];
  const ada = kode.filter(({ isi }) => bentuk.some((b) => isi.includes(b)));
  const hasil = new Set(ada.map(({ nama }) => BAGIAN.find(([, pola]) => pola.test(nama))?.[0] ?? "Umum"));
  return hasil.size === 1 ? [...hasil][0] : "Umum";
}

const daftar = new Map();
const tambah = (kunci, bagian) => {
  if (!kunci || !/\p{L}{2}/u.test(kunci) || daftar.has(kunci)) return;
  daftar.set(kunci, { kunci, en: KAMUS_EN[kunci] ?? null, bagian: CONTOH.test(kunci) ? "Contoh demo" : bagian });
};

Object.keys(KATA_TANGGAL).forEach((k) => tambah(k, "Tanggal"));
Object.keys(KAMUS_POLA).forEach((k) => tambah(k, "Kalimat otomatis"));
Object.keys(KAMUS_EN_SERVER).forEach((k) => tambah(k, "Pesan server"));
[
  ...LANGKAH_SKRINING.flatMap((l) => l.butir),
  ...Object.values(BUTIR_HEART).flat(),
  ...Object.values(PENDUKUNG).flatMap((p) => p.butir),
  ...PERTANYAAN_KEAMANAN,
].forEach((k) => tambah(k, "Formulir observasi"));
Object.keys(KAMUS_EN).forEach((k) => tambah(k, bagianDari(k)));
for (const { isi } of kode) {
  for (const [, kutip] of isi.matchAll(/\btr\(\s*("(?:[^"\\\n]|\\.)*")/g)) {
    const kunci = JSON.parse(kutip);
    tambah(kunci, bagianDari(kunci));
  }
}

const hasil = [...daftar.values()].sort((a, b) => URUTAN.indexOf(a.bagian) - URUTAN.indexOf(b.bagian));
fs.writeFileSync(tujuan, `${JSON.stringify(hasil, null, 1)}\n`);

for (const b of URUTAN) {
  const isi = hasil.filter((t) => t.bagian === b);
  if (isi.length) console.log(`${b}: ${isi.length}, tanpa Inggris ${isi.filter((t) => !t.en).length}`);
}
console.log(`Total ${hasil.length} teks ditulis ke ${tujuan}`);
