import { localeTanggal, tr } from "../i18n/bahasa.js";

/** Alat tanggal bersama (kalender, laporan, mood). Waktu setempat, format ISO "2026-11-25". */

/**
 * Sapaan menurut jam setempat.
 * 04–10 pagi, 11–14 siang, 15–18 sore, selain itu malam.
 */
export function salamHariIni(d = new Date()) {
  const jam = d instanceof Date ? d.getHours() : new Date().getHours();
  if (jam >= 4 && jam <= 10) return tr("Selamat pagi");
  if (jam >= 11 && jam <= 14) return tr("Selamat siang");
  if (jam >= 15 && jam <= 18) return tr("Selamat sore");
  return tr("Selamat malam");
}

/** Tanggal setempat jadi ISO "2026-11-25". */
/** "Senin, 14 Des 2026" untuk baris tanggal di kepala layar. */
export function tanggalPanjang(d = new Date()) {
  return d.toLocaleDateString(localeTanggal(), { weekday: "long", day: "numeric", month: "short", year: "numeric" });
}

export function iso(d = new Date()) {
  const t = new Date(d);
  t.setMinutes(t.getMinutes() - t.getTimezoneOffset());
  return t.toISOString().slice(0, 10);
}

/** Tanggal ISO jadi "25 Nov 2026" (atau "25 Nov" bila `tanpaTahun`). */
export function labelTanggal(nilai, tanpaTahun = false) {
  if (!nilai) return "";
  const opsi = tanpaTahun ? { day: "numeric", month: "short" } : { day: "numeric", month: "short", year: "numeric" };
  return new Date(`${nilai}T00:00:00`).toLocaleDateString(localeTanggal(), opsi);
}

/**
 * Tampilkan tanggal HEART / mood: ISO → "25 Nov 2026", periode "2026-1" → "Semester 1 · 2026",
 * teks lain (mis. "Rab, 25 Nov 2026") dibiarkan. `diisiAt` menang kalau ada.
 */
export function labelPeriodeAtauTanggal(nilai, diisiAt) {
  if (diisiAt) {
    const iso = String(diisiAt).slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) return labelTanggal(iso);
  }
  if (!nilai) return "";
  const s = String(nilai).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return labelTanggal(s.slice(0, 10));
  const m = s.match(/^(\d{4})-(\d{1,2})$/);
  if (m) return `${tr("Semester")} ${Number(m[2])} · ${m[1]}`;
  return s;
}
