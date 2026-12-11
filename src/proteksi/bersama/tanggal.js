/** Alat tanggal bersama (kalender, laporan, mood). Waktu setempat, format ISO "2026-11-25". */

/**
 * Sapaan menurut jam setempat.
 * 04–10 pagi, 11–14 siang, 15–18 sore, selain itu malam.
 */
export function salamHariIni(d = new Date()) {
  const jam = d instanceof Date ? d.getHours() : new Date().getHours();
  if (jam >= 4 && jam <= 10) return "Selamat pagi";
  if (jam >= 11 && jam <= 14) return "Selamat siang";
  if (jam >= 15 && jam <= 18) return "Selamat sore";
  return "Selamat malam";
}

/** Tanggal setempat jadi ISO "2026-11-25". */
export function iso(d = new Date()) {
  const t = new Date(d);
  t.setMinutes(t.getMinutes() - t.getTimezoneOffset());
  return t.toISOString().slice(0, 10);
}

/** Tanggal ISO jadi "25 Nov 2026" (atau "25 Nov" bila `tanpaTahun`). */
export function labelTanggal(nilai, tanpaTahun = false) {
  if (!nilai) return "";
  const opsi = tanpaTahun ? { day: "numeric", month: "short" } : { day: "numeric", month: "short", year: "numeric" };
  return new Date(`${nilai}T00:00:00`).toLocaleDateString("id-ID", opsi);
}
