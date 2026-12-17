// Susunan checklist rumah orang tua dari hasil HEART dan butir API. Dipakai tab Checklist, cuplikan
// Beranda, dan misi personal game supaya jumlahnya selalu sama.
import { HEART, STATUS, URUTAN_STATUS } from "../bersama/heart.js";
import { kodeTahap, saranUntukPernyataan, statusIndikator, teksPernyataanIndikator } from "../bersama/tahapHeart.js";

const MAKS_TAHAP = 5;
const AWALAN_TAHAP = "ortu-tahap-";
/** Aspeknya diisi saat tampil supaya ikut bahasa yang dipilih. */
export const INTRO_BAKU = "Langkah berikut membantu dampingan {aspek} di rumah.";

export function tanpaNomorTahap(teks) {
  return String(teks || "")
    .replace(/^Tahap\s*\d+\s*[:.\-–]?\s*/i, "")
    .trim();
}

function teksPembuka(ind, saranRow) {
  if (saranRow?.pembuka) return String(saranRow.pembuka).trim();
  if (ind && typeof ind === "object") return String(ind.pembuka || ind.deskripsi || "").trim();
  return "";
}

/** Tahap = tindak lanjut master (caranya), kodenya sama dengan yang dibaca laci HEART sekolah. */
function bangunTahap({ aspekId, indIdx, saranRow, tugasAspek, pakaiChecklistAspek }) {
  const teksList = (saranRow?.caranya || []).map((t) => String(t));
  if (!teksList.length && pakaiChecklistAspek) {
    return tugasAspek
      .filter((c) => !String(c.id).startsWith(AWALAN_TAHAP))
      .slice(0, MAKS_TAHAP)
      .map((c) => ({ id: c.id, teks: c.judul, butir: c }));
  }
  return teksList.slice(0, MAKS_TAHAP).map((teks, j) => {
    const id = kodeTahap(aspekId, indIdx, j);
    const dariApi = tugasAspek.find((c) => c.id === id);
    if (dariApi) return { id, teks: dariApi.judul || teks, butir: dariApi };
    return { id, teks, butir: { id, judul: teks, aspek: aspekId, oleh: "ortu", ritme: "mingguan", alur: "cegah" } };
  });
}

/** Satu kartu per indikator yang belum Aman, aspek paling perlu perhatian di atas. */
export function kartuIndikatorRumah(laporan, tugas = []) {
  const aspekLaporan = laporan?.aspek || {};
  const bobot = (a) => URUTAN_STATUS.indexOf(aspekLaporan[a.id]?.status || "baik");
  return [...HEART]
    .sort((a, b) => bobot(b) - bobot(a))
    .flatMap((a) => {
      const row = aspekLaporan[a.id];
      if (!row || row.status === "baik") return [];
      const indikator = Array.isArray(row.indikator) ? row.indikator : [];
      const saran = Array.isArray(row.saran) ? row.saran : [];
      const tugasAspek = tugas.filter((c) => c.aspek === a.id);
      const butuh = indikator.filter((ind) => statusIndikator(ind, row.status) !== "baik");
      const daftar = butuh.length
        ? butuh
        : [{ nama: a.nama, deskripsi: STATUS[row.status]?.arti || a.nama, status: row.status }];
      return daftar.map((ind, i) => {
        const pernyataan = ind ? teksPernyataanIndikator(ind) : "";
        const saranRow = saranUntukPernyataan(saran, pernyataan, ind?.heart_item_id ?? ind?.id);
        return {
          key: `${a.id}-${i}-${pernyataan.slice(0, 24)}`,
          aspekId: a.id,
          aspekNama: a.nama,
          status: statusIndikator(ind, row.status),
          teks: pernyataan || a.nama,
          intro: teksPembuka(ind, saranRow) || INTRO_BAKU,
          tahap: bangunTahap({ aspekId: a.id, indIdx: i, saranRow, tugasAspek, pakaiChecklistAspek: i === 0 }),
          rubrik: Array.isArray(ind?.rubrik) ? ind.rubrik : [],
        };
      });
    });
}

/** Butir dari sekolah yang tidak masuk kartu mana pun. Kode tahap dari hasil screening lama dilewati. */
export function tambahanSekolah(kartu, tugas = []) {
  const diKartu = new Set(kartu.flatMap((k) => k.tahap.map((t) => t.id)));
  return tugas.filter((c) => !diKartu.has(c.id) && !String(c.id).startsWith(AWALAN_TAHAP));
}

/** Seluruh butir tab Checklist sebagai satu daftar datar, tanpa butir ganda. */
export function rutinRumah(laporan, tugas = []) {
  const kartu = kartuIndikatorRumah(laporan, tugas);
  const semua = [...kartu.flatMap((k) => k.tahap.map((t) => t.butir)), ...tambahanSekolah(kartu, tugas)];
  return [...new Map(semua.map((b) => [b.id, b])).values()].map((b) => ({
    ...b,
    judul: tanpaNomorTahap(b.judul),
    ritme: b.ritme === "harian" ? "harian" : "mingguan",
  }));
}
