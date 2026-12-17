/**
 * Dua alur Sekolah Proteksi yang tampil di bilah alur (AlurBar) di atas tiap layar:
 *   cegah    : skrining HEART -> hasil per anak -> tindak lanjut -> checklist
 *   kejadian : lapor -> cek awal -> bagi tugas -> tangani -> pantau & selesai (id: triage, tugas, tangani, pantau)
 *
 * Tiap langkah menunjuk layar (`layar`) dan, bila perlu, aksi yang dibaca layar tujuan:
 *   { jenis: "gulir", id }  ditangani SekolahProteksi: gulir ke elemen [data-bagian="<id>"]
 *   { jenis: "lapor" }      layar Kasus membuka formulir Lapor kejadian
 *   { jenis: "tahap", id }  layar Kasus menyaring antrean ke tahap itu (TAHAP_KASUS)
 */

export const ALUR = {
  cegah: {
    id: "cegah",
    nama: "Alur pencegahan",
    ringkas: "Screening HEART, tindak lanjut, lalu checklist",
    langkah: [
      { id: "skrining", label: "Screening HEART", ket: "Orang tua dan wali kelas mengisi", layar: "skrining" },
      { id: "hasil", label: "Hasil HEART", ket: "Hasil sekolah, per kelas, sampai tiap anak", layar: "pemetaan" },
      { id: "tindak", label: "Tindak lanjut", ket: "Siapa melakukan apa, kapan", layar: "anak", aksi: { jenis: "gulir", id: "tindak" } },
      { id: "checklist", label: "Checklist", ket: "Dicentang tiap orang, dievaluasi 4 minggu", layar: "kelas", aksi: { jenis: "gulir", id: "checklist" } },
    ],
  },
  kejadian: {
    id: "kejadian",
    nama: "Alur kejadian",
    ringkas: "Laporan keselamatan, penanggung jawab, dan batas waktu",
    langkah: [
      { id: "lapor", label: "Lapor", ket: "Siapa saja bisa melapor", layar: "kasus", aksi: { jenis: "lapor" } },
      { id: "triage", label: "Cek awal", ket: "Nilai seberapa serius", layar: "kasus", aksi: { jenis: "tahap", id: "triage" } },
      { id: "tugas", label: "Bagi tugas", ket: "Tunjuk penanggung jawab dan batas waktu", layar: "kasus", aksi: { jenis: "tahap", id: "tugas" } },
      { id: "tangani", label: "Tangani", ket: "Tanggapan pertama dan rencana penanganan", layar: "kasus", aksi: { jenis: "tahap", id: "tangani" } },
      { id: "pantau", label: "Pantau & selesai", ket: "Cek ulang 2 sampai 4 minggu", layar: "kasus", aksi: { jenis: "tahap", id: "pantau" } },
    ],
  },
};

/** Urutan langkah di bilah alur dan Ringkasan, dimulai dari hasil. Panduan memakai urutan baku. */
const URUTAN_BILAH = {
  cegah: ["hasil", "checklist", "skrining", "tindak"],
};

/** Kepala Sekolah menerima laporan, tidak membuatnya. */
export const bolehLapor = (peran) => peran !== "kepsek";

/** Langkah satu alur dengan urutan baku. Tanpa hak lapor, langkah Lapor hanya membuka daftar kasus. */
export function langkahBaku(alur, peran) {
  return ALUR[alur].langkah.map((l) => (l.id === "lapor" && !bolehLapor(peran) ? { ...l, aksi: undefined } : l));
}

/** Langkah satu alur, urut seperti di bilah alur. */
export function langkahUntuk(alur, peran) {
  const langkah = langkahBaku(alur, peran);
  const urutan = URUTAN_BILAH[alur];
  return urutan ? urutan.map((id) => langkah.find((l) => l.id === id)) : langkah;
}

/** Nomor langkah di bilah alur, mulai dari 1. */
export function nomorLangkah(alur, id, peran) {
  return langkahUntuk(alur, peran).findIndex((l) => l.id === id) + 1;
}

export const ALUR_IDS = Object.keys(ALUR);

/** Id tahap antrean kasus yang wajib dikenali layar Kasus (empat langkah alur kejadian + selesai). */
export const TAHAP_KASUS = ["triage", "tugas", "tangani", "pantau", "selesai"];
