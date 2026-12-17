/**
 * Bahasa UI: id atau en. Konten instrumen, cerita gim, dan data CMS tetap bahasa aslinya
 * sampai ada terjemahan terpisah. `tr` memakai teks Indonesia sebagai kunci.
 */

import { KAMUS_EN } from "./kamusEn.js";

const KUNCI = "sp-bahasa";
const PENDENGAR = new Set();

let bahasa = "id";
// Kamus dipasang dari awal supaya HMR tidak mengosongkan terjemahan saat switch EN.
let kamusEn = KAMUS_EN;

function kamus() {
  return kamusEn && Object.keys(kamusEn).length ? kamusEn : KAMUS_EN;
}

export function bacaBahasa() {
  return bahasa;
}

export function localeTanggal() {
  return bahasa === "en" ? "en-GB" : "id-ID";
}

export function pasangKamusEn(kamus) {
  kamusEn = kamus || {};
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

const HARI_EN = { Sen: "Mon", Sel: "Tue", Rab: "Wed", Kam: "Thu", Jum: "Fri", Sab: "Sat", Min: "Sun" };
const BULAN_EN = { Mei: "May", Agu: "Aug", Okt: "Oct", Des: "Dec" };
const HARI_PANJANG_EN = {
  Senin: "Monday",
  Selasa: "Tuesday",
  Rabu: "Wednesday",
  Kamis: "Thursday",
  Jumat: "Friday",
  Sabtu: "Saturday",
  Minggu: "Sunday",
};

/** Tanggal, durasi, dan label batas waktu yang disusun saat tampil, tanpa kunci kamus utuh. */
function cadanganEn(teks) {
  const sla = [
    [/^Laporan remaja (.+) · (.+)$/, (m) => "Teen report " + m[1] + " · " + terjemahFrag(m[2])],
    [/^(.+)\. Tanpa nama\. Menunggu dicek\.$/, (m) => terjemahFrag(m[1]) + ". No name. Waiting to be checked."],
    [/^(.+)\. Kelas (.+)\. Menunggu dicek\.$/, (m) => terjemahFrag(m[1]) + ". Class " + m[2] + ". Waiting to be checked."],
    [/^(.+)\. Menunggu dicek\.$/, (m) => terjemahFrag(m[1]) + ". Waiting to be checked."],
    [/^Laporan (.+) · (.+)$/, (m) => "Report " + m[1] + " · " + terjemahFrag(m[2])],
    [/^Laporan (.+): (.+)$/, (m) => "Report " + m[1] + ": " + terjemahFrag(m[2])],
    [/^(.+) ditetapkan (Darurat|Tinggi|Sedang|Rendah)$/, (m) => m[1] + " set to " + terjemahFrag(m[2])],
    [/^Anda ditugaskan di (.+)$/, (m) => "You are assigned to " + m[1]],
    [/^Anda pendukung di (.+)$/, (m) => "You support case " + m[1]],
    [/^Tugas rumah baru untuk (.+)$/, (m) => "New home task for " + m[1]],
    [/^(.+) menyelesaikan checklist$/, (m) => m[1] + " finished a checklist item"],
    [/^(.+) mengisi cek mingguan$/, (m) => m[1] + " filled the weekly check"],
    [/^(.+) mengisi Screening HEART (.+)$/, (m) => m[1] + " filled HEART screening for " + m[2]],
    [/^(.+) mengisi Screening HEART$/, (m) => m[1] + " filled HEART screening"],
    [/^Tanda bahaya dari screening (.+)$/, (m) => "Screening danger sign for " + m[1]],
    [/^Catatan pengamatan (.+) perlu dibahas$/, (m) => "Observation note for " + m[1] + " needs review"],
    [/^(.+) memilih teman pendamping untuk (.+)$/, (m) => m[1] + " chose a peer companion for " + m[2]],
    [/^Pesan sekolah · (.+)$/, (m) => "School message · " + m[1]],
    [/^Balasan pelapor · (.+)$/, (m) => "Reporter reply · " + m[1]],
    [/^Pindah ke (.+): Tingkat (.+)$/, (m) => "Moved to " + terjemahFrag(labelTahap(m[1])) + ". Level " + terjemahFrag(m[2])],
    [/^Pindah ke (.+)$/, (m) => "Moved to " + terjemahFrag(labelTahap(m[1]))],
    [/^Tingkat (Darurat|Tinggi|Sedang|Rendah)$/, (m) => "Level " + terjemahFrag(m[1])],
    [/^Sekolah menanggapi (.+)$/, (m) => "The school responds " + terjemahFrag(m[1])],
    [/^Kelas ([A-Za-z0-9]+)$/, (m) => "Class " + m[1]],
    [/^Formulir wali kelas dari (.+), menunggu analisis\.$/, (m) => "Homeroom form from " + m[1] + ", waiting for review."],
    [/^(.+): screening masuk, menunggu tinjauan Fammi\.$/, (m) => m[1] + ": screening received, waiting for Fammi review."],
    [/^Semester (\d+) · (\d{4})$/, (m) => "Semester " + m[1] + " · " + m[2]],
    [/^Lapor ke (.+)\. Bisa anonim\.$/, (m) => "Report to " + m[1] + ". Can be anonymous."],
    [/^dikirim (.+)$/, (m) => "sent " + cadanganEn(m[1])],
    [/^Terlambat (.+)$/, (m) => "Overdue " + cadanganEn(m[1])],
    [/^Sisa (.+)$/, (m) => cadanganEn(m[1]) + " left"],
    [/^sisa (.+)$/, (m) => cadanganEn(m[1]) + " left"],
    [/^Batas (.+)$/, (m) => "Due " + cadanganEn(m[1])],
    [/^Selesai (?!·)(.+)$/, (m) => "Done " + cadanganEn(m[1])],
    [/^Cek ulang (.+)$/, (m) => "Recheck " + cadanganEn(m[1])],
    [/^Tercatat (.+)$/, (m) => "Recorded " + cadanganEn(m[1])],
    [/^Siap (.+)$/, (m) => "Ready " + cadanganEn(m[1])],
    [/^Target (.+): (.+)$/, (m) => "Target " + terjemahFrag(m[1]) + ": " + cadanganEn(m[2])],
    [/^Ya: ([^.]+)\.$/, (m) => "Yes: " + m[1].split(", ").map((s) => terjemahFrag(s)).join(", ") + "."],
    [/^Tidak yakin: ([^.]+)\.$/, (m) => "Not sure: " + m[1].split(", ").map((s) => terjemahFrag(s)).join(", ") + "."],
    [/^Laporan dibuat\. Usulan tingkat (.+) dari penilaian awal pelapor\.$/, (m) =>
      "Report created. Suggested level " + terjemahFrag(m[1]) + " from the reporter's first check."],
    [/^Laporan dibuat\. Usulan tingkat (.+) dari penilaian awal pelapor\. Kepala Sekolah diberi tahu otomatis\.$/, (m) =>
      "Report created. Suggested level " + terjemahFrag(m[1]) + " from the reporter's first check. The Principal was notified automatically."],
    [/^(.+) menetapkan tingkat (.+)\. Tanggapan pertama paling lambat (.+)\.$/, (m) =>
      m[1] + " set the level to " + terjemahFrag(m[2]) + ". First response by " + cadanganEn(m[3]) + "."],
    [/^(.+) menugaskan (.+) sebagai penanggung jawab utama(?:, didukung (.+))?\. Tanggapan pertama paling lambat (.+)\.$/, (m) =>
      m[1] + " assigned " + m[2] + " as lead" + (m[3] ? ", supported by " + m[3] : "") + ". First response by " + cadanganEn(m[4]) + "."],
    [/^Tanggapan pertama tercatat, (tepat waktu|terlambat)\. (.+) sudah menemui anak, pelapor dikabari\.$/, (m) =>
      "First response recorded, " + (m[1] === "tepat waktu" ? "on time" : "late") + ". " + m[2] + " has met the child and informed the reporter."],
    [/^Masuk pemantauan\. Cek ulang (.+)\.$/, (m) => "Moved to watching. Recheck " + cadanganEn(m[1]) + "."],
    [/^Kasus selesai: (.+)\.$/, (m) => "Case closed: " + terjemahFrag(m[1]) + "."],
    [/^Laporan masuk, tingkat ditetapkan, dan ditugaskan ke (.+)\.$/, (m) =>
      "Report received, level set, and assigned to " + m[1] + "."],
    [/^(.+) mencentang tanggapan pertama di checklist\. Kasus masuk tahap Tangani\.$/, (m) =>
      m[1] + " checked the first response on the checklist. The case moved to Handle."],
    [/^Tingkat (.+) ditetapkan (.+)\. Berikutnya: bagi tugas\.$/, (m) =>
      "Level for " + m[1] + " set to " + terjemahFrag(m[2]) + ". Next: assign tasks."],
    [/^(.+) ditugaskan ke (.+)\. Notifikasi aplikasi dan WhatsApp terkirim\.$/, (m) =>
      m[1] + " assigned to " + m[2] + ". App and WhatsApp notices sent."],
    [/^Tanggapan pertama (.+) tercatat (.+), (tepat waktu|terlambat)\. Rencana penanganan paling lambat (.+)\.$/, (m) =>
      "First response for " + m[1] + " recorded " + cadanganEn(m[2]) + ", " + (m[3] === "tepat waktu" ? "on time" : "late") + ". Response plan by " + cadanganEn(m[4]) + "."],
    [/^Jalankan minimal (\d+) langkah rencana penanganan dulu$/, (m) => "Run at least " + m[1] + " response-plan steps first"],
    [/^(.+) masuk pemantauan\. Pengingat cek ulang (.+) dikirim ke penanggung jawab\.$/, (m) =>
      m[1] + " moved to watching. Recheck reminder " + cadanganEn(m[2]) + " sent to the person in charge."],
    [/^(.+) ditugaskan ke (.+)\. Notifikasi aplikasi terkirim\.$/, (m) => m[1] + " assigned to " + m[2] + ". App notice sent."],
    [/^(.+) masuk pemantauan\. Cek ulang (.+)\.$/, (m) => m[1] + " moved to watching. Recheck " + cadanganEn(m[2]) + "."],
    [/^Tindak lanjut baru untuk (.+)$/, (m) => "New follow-up for " + m[1]],
    [/^(\d+) butir checklist dari (.+) untuk (.+)\. Evaluasi (.+)\.$/, (m) =>
      m[1] + " checklist items from " + m[2] + " for " + m[3].split(", ").map((s) => terjemahFrag(s)).join(", ") + ". Review " + cadanganEn(m[4]) + "."],
    [/^Evaluasi bersama orang tua, disusun (.+)$/, (m) => "Review with parents, prepared by " + terjemahFrag(m[1])],
    [/^Ditetapkan (\d.*?)(?: oleh (.+))?$/, (m) => "Set " + cadanganEn(m[1]) + (m[2] ? " by " + m[2] : "")],
    [/^(\d+) minggu lagi$/, (m) => "in " + m[1] + " weeks"],
    [/^selesai (\d.*)$/, (m) => "done " + cadanganEn(m[1])],
    [/^(.+) selesai\. Pelapor sudah dikabari\.$/, (m) => m[1] + " closed. The reporter has been informed."],
  ];
  for (const [pola, ubah] of sla) {
    const m = teks.match(pola);
    if (m) return ubah(m);
  }
  if (/^\d+ menit$/.test(teks)) return teks.replace(" menit", " minutes");
  if (/^\d+ hari$/.test(teks)) return teks.replace(" hari", " days");
  if (/^\d+ j \d+ m$/.test(teks)) return teks.replace(" j ", " h ");
  if (/^\d+ jam$/.test(teks)) return teks.replace(" jam", teks === "1 jam" ? " hour" : " hours");
  if (teks.startsWith("Ya: ") || teks.startsWith("Tidak yakin: ")) {
    return teks
      .replace(/Ya: ([^.]+)\./, (_, daftar) => "Yes: " + daftar.split(", ").map((s) => terjemahFrag(s)).join(", ") + ".")
      .replace(/Tidak yakin: ([^.]+)\./, (_, daftar) => "Not sure: " + daftar.split(", ").map((s) => terjemahFrag(s)).join(", ") + ".");
  }
  if (teks.includes(": ") && teks.length <= 140) {
    const i = teks.indexOf(": ");
    const kiri = teks.slice(0, i);
    const kanan = teks.slice(i + 2);
    const uk = terjemahFrag(kiri);
    const ua = terjemahFrag(kanan);
    if (uk !== kiri || ua !== kanan) return uk + ": " + ua;
  }
  if (teks.endsWith(".") && kamus()[teks.slice(0, -1)]) return kamus()[teks.slice(0, -1)] + ".";
  if (teks.includes(" · ") && teks.length <= 80) {
    const bagian = teks.split(" · ");
    if (bagian.length <= 4) {
      const ubah = bagian.map((b) => terjemahFrag(b));
      if (ubah.some((u, i) => u !== bagian[i])) return ubah.join(" · ");
    }
  }
  const pendek =
    teks.length <= 48 &&
    (/\b(Sen|Sel|Rab|Kam|Jum|Sab|Min)\b/.test(teks) ||
      /^(Senin|Selasa|Rabu|Kamis|Jumat|Sabtu),/.test(teks) ||
      /^(Sen|Sel|Rab|Kam|Jum|Sab|Min),/.test(teks) ||
      /^hari ini/.test(teks) ||
      /^Mulai /.test(teks) ||
      /^Selesai ·/.test(teks) ||
      /^\d{1,2} (Jan|Feb|Mar|Apr|Mei|Jun|Jul|Agu|Sep|Okt|Nov|Des)/.test(teks));
  if (!pendek) return teks;
  let t = teks;
  t = t.replace(/\b(Senin|Selasa|Rabu|Kamis|Jumat|Sabtu|Minggu)\b/g, (hari) =>
    hari === "Minggu" && /\bMinggu ini\b/.test(teks) ? hari : HARI_PANJANG_EN[hari],
  );
  t = t.replace(/\b(Sen|Sel|Rab|Kam|Jum|Sab|Min)\b/g, (hari) => HARI_EN[hari]);
  t = t.replace(/\b(Mei|Agu|Okt|Des)\b/g, (bulan) => BULAN_EN[bulan]);
  t = t.replace(/\bhari ini\b/g, "today");
  t = t.replace(/\btepat waktu\b/g, "on time");
  t = t.replace(/\bterlambat\b/g, "late");
  t = t.replace(/\bMulai\b/g, "From");
  t = t.replace(/\bSelesai\b/g, "Done");
  return t;
}

const LABEL_TAHAP = {
  lapor: "Lapor",
  triage: "Cek awal",
  tugas: "Bagi tugas",
  tangani: "Tangani",
  pantau: "Pantau & selesai",
  selesai: "Selesai",
};

function labelTahap(id) {
  return LABEL_TAHAP[id] || id;
}

function terjemahFrag(s) {
  return kamus()[s] ?? cadanganEn(s);
}

/** Terjemahkan teks UI. Kunci = kalimat Indonesia. Hilang di kamus EN: tampil Indonesia. */
export function tr(kunci, vars) {
  if (kunci == null || kunci === "") return "";
  // Label segmen kadang berupa elemen React (teks + angka). Jangan diubah jadi string.
  if (typeof kunci !== "string") return kunci;
  const asli = kunci;
  const teks = bahasa === "en" ? (kamus()[asli] ?? cadanganEn(asli)) : asli;
  return isi(teks, vars);
}

export function daftarKamusEn() {
  return kamus();
}

if (typeof window !== "undefined") initBahasa();
