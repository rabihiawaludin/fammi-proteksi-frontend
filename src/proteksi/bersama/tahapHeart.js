// Checklist orang tua dan laci HEART sekolah wajib memakai kode tahap yang sama,
// kalau tidak centang di rumah tidak terbaca di sekolah.

/** Status satu indikator; tanpa status sendiri ikut status aspeknya. */
export function statusIndikator(ind, statusAspek) {
  if (ind && typeof ind === "object" && ind.status) return ind.status;
  return statusAspek || "perhatian";
}

/** Urutan indikator dihitung di antara indikator yang belum Aman saja. */
export function kodeTahap(aspekId, indIdx, j) {
  return `ortu-tahap-${aspekId}-${indIdx}-${j}`;
}

/** Awalan kode tahap yang dicentang siswa sendiri; server menolak kode lain dari akun siswa. */
export const AWALAN_TAHAP_REMAJA = "remaja-tahap-";

/**
 * Kartu checklist siswa dari hasil HEART-nya (aspek ber-`indikator` dan `saran` versi Remaja).
 * Yang paling perlu perhatian di atas. Kodenya memakai id pernyataan, bukan urutan, supaya centang
 * tidak berpindah ke pernyataan lain saat hasil screening berganti.
 */
export function kartuTahapRemaja(aspekHasil, daftarAspek) {
  const bobot = { waspada: 0, perhatian: 1 };
  const kartu = daftarAspek.flatMap((a) => {
    const hasil = aspekHasil?.[a.id];
    if (!hasil || hasil.status === "baik" || !Array.isArray(hasil.saran)) return [];
    return (hasil.indikator || []).flatMap((ind) => {
      const status = statusIndikator(ind, hasil.status);
      const idButir = ind?.heart_item_id;
      if (status === "baik" || idButir == null) return [];
      const teks = teksPernyataanIndikator(ind);
      const saran = saranUntukPernyataan(hasil.saran, teks, idButir);
      const tahap = (saran?.caranya || []).map((t, j) => ({
        id: `${AWALAN_TAHAP_REMAJA}${a.id}-${idButir}-${j}`,
        teks: String(t).replace(/^Tahap\s*\d+\s*[:.-]?\s*/i, "").trim(),
        aspek: a.id,
      }));
      if (!tahap.length) return [];
      return [{ key: `${a.id}-${idButir}`, aspekId: a.id, aspekNama: a.nama, status, teks, pembuka: saran.pembuka || "", tahap }];
    });
  });
  return kartu.sort((x, y) => (bobot[x.status] ?? 2) - (bobot[y.status] ?? 2));
}

export function teksPernyataanIndikator(ind) {
  if (typeof ind === "string") return ind;
  return String(ind?.pernyataan || ind?.nama || "").trim();
}

/** Cocokkan saran lewat heart_item_id dulu; teks pernyataan hanya cadangan. Tanpa cocokan: null. */
export function saranUntukPernyataan(saran, pernyataan, heartItemId = null) {
  const daftar = Array.isArray(saran) ? saran : [];
  if (heartItemId != null) {
    const byId = daftar.find((s) => s.heart_item_id != null && Number(s.heart_item_id) === Number(heartItemId));
    if (byId) return byId;
  }
  if (pernyataan) {
    const cocok = daftar.find((s) => String(s.pernyataan || "").trim() === String(pernyataan).trim());
    if (cocok) return cocok;
  }
  return null;
}

function tanggalPendek(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("id-ID", { day: "numeric", month: "short" }).replace(".", "");
}

const LABEL_PERAN = {
  OrangTua: "orang tua",
  Siswa: "anak",
  GuruBK: "Guru BK",
  WaliKelas: "wali kelas",
  KepalaSekolah: "Kepala Sekolah",
  WakilKepalaSekolah: "Wakil Kepala Sekolah",
  AdminFammi: "Admin Fammi",
};

export function labelPencentang(butir) {
  if (!butir?.selesai) return "";
  const peran = LABEL_PERAN[butir.selesaiOleh?.peran] || "";
  const tgl = tanggalPendek(butir.selesaiAt);
  return [peran, tgl].filter(Boolean).join(", ");
}

/** `sisaSaran` berisi saran yang tidak cocok ke indikator mana pun (laporan contoh menyusunnya per aspek). */
export function barisAksiIndikator({ aspekId, hasil, checklist = null, studentId = null, centang = {} }) {
  const statusAspek = hasil?.status || "baik";
  const indikator = Array.isArray(hasil?.indikator) ? hasil.indikator : [];
  const saran = Array.isArray(hasil?.saran) ? hasil.saran : [];
  const adaLive = Array.isArray(checklist);
  const live = adaLive ? checklist : [];
  const dipakai = new Set();
  let urutBelumAman = 0;

  const baris = indikator.map((ind, i) => {
    const status = statusIndikator(ind, statusAspek);
    const nama = teksPernyataanIndikator(ind);
    const deskripsi = typeof ind === "object" ? ind?.deskripsi || "" : "";
    if (status === "baik") {
      return { key: `${aspekId}-${i}`, nama, status, deskripsi, aman: true, aksi: [] };
    }

    const indIdx = urutBelumAman;
    urutBelumAman += 1;
    const s = saranUntukPernyataan(saran, nama, ind?.heart_item_id ?? ind?.id);
    if (s) dipakai.add(s);
    const aksi = (s?.caranya || []).slice(0, 5).map((teks, j) => {
      const kode = kodeTahap(aspekId, indIdx, j);
      const butir = live.find((b) => b.id === kode && (studentId == null || Number(b.studentId) === Number(studentId)));
      // Peta centang memakai kode tanpa anak, jadi hanya dipakai di mode demo (satu anak).
      const selesai = butir ? Boolean(butir.selesai) : !adaLive && Boolean(centang?.[kode]);
      return {
        kode,
        teks: String(teks).replace(/^Tahap\s*\d+\s*[:.-]?\s*/i, ""),
        selesai,
        oleh: butir ? labelPencentang(butir) : "",
      };
    });
    return { key: `${aspekId}-${i}`, nama, status, deskripsi, aman: false, aksi };
  });

  const semuaAksi = baris.flatMap((b) => b.aksi);
  return {
    baris,
    sisaSaran: saran.filter((s) => !dipakai.has(s)),
    total: semuaAksi.length,
    selesai: semuaAksi.filter((a) => a.selesai).length,
  };
}
