/**
 * Label peran netral (tanpa nama persona demo).
 * Mode live wajib memakai ini atau nama akun sungguhan, bukan Bu Rina / Bu Laras / dst.
 */

export const LABEL_PERAN = {
  kepsek: "Kepala Sekolah",
  bk: "Guru BK",
  walas: "Wali kelas",
  ortu: "Orang tua",
  remaja: "Siswa",
  piket: "Guru piket",
  psikolog: "Psikolog pendamping",
};

/** Label singkat dari kode peran API / sudut UI. */
export function labelPeran(kode) {
  if (!kode) return "Staf sekolah";
  const k = String(kode);
  if (LABEL_PERAN[k]) return LABEL_PERAN[k];
  if (k === "KepalaSekolah" || k === "WakilKepalaSekolah") return LABEL_PERAN.kepsek;
  if (k === "GuruBK") return LABEL_PERAN.bk;
  if (k === "WaliKelas") return LABEL_PERAN.walas;
  if (k === "OrangTua") return LABEL_PERAN.ortu;
  if (k === "Siswa") return LABEL_PERAN.remaja;
  return "Staf sekolah";
}

/** Inisial 1–2 huruf dari nama. */
export function inisialNama(nama) {
  return (
    String(nama || "")
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || "")
      .join("") || "?"
  );
}

/** Nama tampilan singkat: potong gelar setelah koma. "Hj. Umi Kalsum, S.Pd." → "Hj. Umi Kalsum". */
export function namaPendek(nama) {
  const utuh = String(nama || "").trim();
  if (!utuh) return "";
  return utuh.split(",")[0].trim() || utuh;
}

/**
 * Nama staf untuk satu peran UI (`bk`, `kepsek`, …).
 * Satu orang: namanya. Lebih dari satu: "A dan B" (maks 2) atau "A, B, dan N lainnya".
 * Kosong: label peran.
 */
export function namaStafPeran(staf, ui, cadangan) {
  const daftar = (staf || [])
    .filter((s) => s && (s.ui === ui || s.role === ui))
    .map((s) => namaPendek(s.nama || s.name))
    .filter(Boolean);
  if (!daftar.length) return cadangan || labelPeran(ui);
  if (daftar.length === 1) return daftar[0];
  if (daftar.length === 2) return `${daftar[0]} dan ${daftar[1]}`;
  return `${daftar[0]}, ${daftar[1]}, dan ${daftar.length - 2} lainnya`;
}

/** Nama Guru BK dari daftar staf API. */
export function namaBk(staf) {
  return namaStafPeran(staf, "bk", LABEL_PERAN.bk);
}
