/**
 * Pemetaan respons API Laravel → bentuk yang dipakai layar prototipe.
 * Sengaja lengkapi default supaya UI lama tidak pecah bila field API masih tipis.
 */
import { HEART, LAPORAN_RAKA } from "../bersama/heart.js";
import { labelPeriodeAtauTanggal } from "../bersama/tanggal.js";
import { ATURAN, JAM_AWAL, jawabanDariTingkat, labelHari, menitDariIso, tingkatEfektif } from "../layar/kasusData.js";

/** Nama jalur laporan untuk tampilan; server mengirim kodenya. */
const NAMA_KANAL = { cerita_anak: "Mode cerita anak", screening_walas: "Screening wali kelas" };
const namaKanal = (kanal) => NAMA_KANAL[kanal] ?? "Lapor Aman";

function singkatNama(nama) {
  if (!nama) return "Belum diketahui";
  return nama
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.charAt(0) + ".")
    .join(" ");
}

function inisialDariNama(nama) {
  return (
    (nama || "")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w.charAt(0).toUpperCase())
      .join("") || "?"
  );
}

function labelWaktuIso(iso) {
  if (!iso) return "—";
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "—";
    const hari = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"][d.getDay()];
    const jam = String(d.getHours()).padStart(2, "0");
    const mnt = String(d.getMinutes()).padStart(2, "0");
    return `${hari} ${jam}.${mnt}`;
  } catch {
    return "—";
  }
}

function rencanaKosong() {
  return [
    ["Pastikan anak aman hari ini", "Guru BK", "Hari ini", false],
    ["Hubungi orang tua dengan tenang", "Wali kelas", "Hari ini", false],
    ["Catat kejadian dan langkah berikutnya", "Guru BK", "2 hari", false],
  ];
}

/** Rencana API → tuple [langkah, oleh, batas, selesai]. */
function mapRencanaDariApi(rows) {
  if (!Array.isArray(rows) || !rows.length) return null;
  return rows.map((r) => {
    if (Array.isArray(r)) {
      return [String(r[0] || ""), String(r[1] || "Guru BK"), String(r[2] || ""), Boolean(r[3])];
    }
    return [
      String(r.langkah || r[0] || ""),
      String(r.oleh || r[1] || "Guru BK"),
      String(r.batas || r[2] || ""),
      Boolean(r.selesai ?? r[3]),
    ];
  });
}

const KODE_KE_ID = {
  H: "hiperaktivitas",
  E: "emosional",
  A: "agresi",
  R: "relasi",
  T: "tolong",
};

/** Jawaban cek awal dari API (array angka), atau turunan tingkat_usulan, atau nol. */
function jawabanDariCekAwal(cek, tingkatUsulan = null) {
  if (Array.isArray(cek?.jawaban) && cek.jawaban.length >= 6) {
    return cek.jawaban.slice(0, 6).map((n) => Number(n) || 0);
  }
  if (Array.isArray(cek) && cek.length >= 6 && typeof cek[0] === "number") {
    return cek.slice(0, 6);
  }
  // Lapor Aman sering hanya kirim tingkat_usulan; jangan tampilkan semua "Tidak".
  const dariTingkat = jawabanDariTingkat(tingkatUsulan);
  if (dariTingkat) return dariTingkat;
  return [0, 0, 0, 0, 0, 0];
}

/** Baris kasus yang terlapornya staf sekolah: server hanya mengirim tahap dan tingkatnya. */
const KASUS_TERBATAS = {
  topik: "Kasus akses terbatas",
  siswa: { nama: "Akses terbatas", kelas: "" },
  pelapor: { anonim: true },
  uraian: "",
  riwayat: [],
  cek_awal: { jawaban: [0, 0, 0, 0, 2, 0] },
};

/** Kasus API → objek layar Kasus. */
export function mapKasusDariApi(data) {
  const k = data.terbatas ? { ...data, ...KASUS_TERBATAS } : data;
  const nama = k.siswa?.nama || "Belum diketahui";
  const tingkat = k.tingkat || null;
  const usulan = k.tingkat_usulan || null;
  const cap = labelWaktuIso(k.created_at);
  const pantau = menitDariIso(k.pantau_at);
  const punyaDetail = k.uraian != null || Array.isArray(k.riwayat);
  // Server mengurutkan dari yang lama; layar menampilkan terbaru di atas.
  const riwayat = Array.isArray(k.riwayat)
    ? k.riwayat.map((r) => [
        labelWaktuIso(r.at),
        r.jenis === "catatan" ? `${r.oleh || "Staf sekolah"}: ${r.isi || ""}` : `${r.judul || ""}${r.isi ? `: ${r.isi}` : ""}`.trim(),
      ]).reverse()
    : [[cap, "Laporan masuk."]];

  return {
    id: k.kode || `API-${k.id}`,
    apiId: k.id,
    dariApi: true,
    detailDimuat: punyaDetail,
    judul: k.topik || "Lapor Aman",
    kategori: k.topik || "Lapor Aman",
    anak: nama,
    anakSingkat: k.terbatas ? nama : singkatNama(nama),
    terbatas: Boolean(k.terbatas),
    kelas: k.siswa?.kelas ?? "—",
    lokasi: k.lokasi || "",
    sumber: k.pelapor?.anonim
      ? "Anonim · Lapor Aman"
      : `${k.pelapor?.nama || "Pelapor"} · ${namaKanal(k.kanal)}`,
    uraian: k.uraian || (punyaDetail ? "Belum ada uraian." : "Memuat uraian…"),
    tingkat,
    tingkatUsulan: usulan,
    tahap: k.tahap || "triage",
    masuk: menitDariIso(k.created_at) ?? JAM_AWAL,
    masukLabel: cap,
    batasResponAt: k.batas_respon_at || null,
    tRespon: menitDariIso(k.respon_at),
    tRencana: pantau,
    tinjauLabel: pantau == null ? "belum dijadwalkan" : labelHari(pantau + ATURAN[tingkatEfektif(k)].tinjau * 1440),
    selesaiLabel: k.selesai_at ? labelHari(menitDariIso(k.selesai_at)) : "",
    jawaban: jawabanDariCekAwal(k.cek_awal, usulan),
    catatanCek: k.catatan_cek || "",
    hasilAkhir: k.hasil_akhir || null,
    tugas: k.pj
      ? {
          utama: String(k.pj.id),
          pendukung: (k.pendukung || []).map((p) => String(p.id)),
          nama: k.pj.nama,
          waktu: cap,
          tetap: k.tahap !== "tugas" && k.tahap !== "triage",
        }
      : null,
    waktu: { lapor: cap },
    rencanaBawaan: !(Array.isArray(k.rencana) && k.rencana.length),
    rencana: mapRencanaDariApi(k.rencana) || rencanaKosong(),
    riwayat,
    eskalasi: punyaDetail && (k.riwayat || []).some((r) => r.jenis === "teruskan"),
    dariSkrining: k.kanal === "screening_walas",
    kodeLacak: k.kode_lacak,
    kanal: k.kanal || null,
  };
}

/** Checklist API → butir seperti CHECKLIST + peta centang. */
export function mapChecklistDariApi(items) {
  const butir = (items || []).map((i) => ({
    id: i.kode || `api-cl-${i.id}`,
    apiId: i.id,
    dariApi: true,
    anak: i.anak,
    studentId: i.student_id ?? i.studentId ?? null,
    aspek: i.aspek,
    alur: i.alur || "cegah",
    judul: i.judul,
    ket: i.ket,
    oleh: i.oleh || "walas",
    waktu: i.waktu || "",
    ritme: i.ritme,
    kasus: i.kasus,
    sumber: i.sumber,
    selesai: Boolean(i.selesai),
    // Siapa dan kapan mencentang, untuk melacak tahap rumah dari sisi sekolah.
    selesaiAt: i.selesai_at || null,
    selesaiOleh: i.selesai_oleh || null,
  }));
  const centang = Object.fromEntries(butir.map((b) => [b.id, b.selesai]));
  return { butir, centang };
}

const JANJI = {
  Darurat: "paling lambat 1 jam, Kepala Sekolah langsung menerima laporan ini",
  Tinggi: "paling lambat 4 jam di hari sekolah",
  Sedang: "paling lambat 1 hari sekolah",
  Rendah: "paling lambat 2 hari sekolah",
};

/** Kasus family/home → bentuk Laporanku orang tua (wajib punya sla). */
export function mapLaporanKeluargaDariApi(k) {
  const tingkat = k.tingkat || k.tingkat_usulan || "Sedang";
  const jam = labelWaktuIso(k.created_at);
  const kode = k.kode_lacak || k.kode;
  return {
    kode,
    judul: k.topik || "Laporan",
    dikirim: jam === "—" ? "dikirim baru saja" : `dikirim ${jam}`,
    tingkat,
    tahap: k.tahap || "triage",
    sla: {
      judul: `Sekolah menanggapi ${JANJI[tingkat] || JANJI.Sedang}`,
      ket: "Guru BK mengecek seberapa serius, lalu menunjuk penanggung jawab.",
    },
    penangan: k.pj?.nama
      ? [{ inisial: inisialDariNama(k.pj.nama), nama: k.pj.nama, peran: "penanggung jawab" }]
      : null,
    langkah: {
      lapor: { waktu: jam, ket: "Laporan masuk lewat aplikasi." },
      triage: { ket: "Guru BK mengecek seberapa serius kejadiannya." },
      tugas: { ket: "Sekolah menunjuk penanggung jawab dan batas waktunya." },
      tangani: { ket: "Anak ditemui dan keluarga dikabari." },
      pantau: { ket: "Kondisi anak dicek 2 sampai 4 minggu, lalu laporan ditutup." },
    },
    dariApi: true,
    apiId: k.id,
    idKasus: k.kode,
    sumber: namaKanal(k.kanal),
  };
}

/** Notifikasi API → bentuk lonceng prototipe. */
export function mapNotifikasiDariApi(rows, peranUi) {
  return (rows || []).map((n) => ({
    id: `api-n-${n.id}`,
    apiId: n.id,
    peran: n.peran || peranUi,
    ikon: n.ikon || "lonceng",
    nada: n.nada || "p",
    judul: n.judul,
    isi: n.isi,
    tujuan: n.tujuan || null,
    waktu: labelWaktuIso(n.created_at),
    dibaca: Boolean(n.dibaca),
    dariApi: true,
  }));
}

/** Hasil HEART API → anak untuk Pemetaan / Skrining. */
export function mapHeartAnakDariApi(r) {
  const heart = {
    hiperaktivitas: "baik",
    emosional: "baik",
    agresi: "baik",
    relasi: "baik",
    tolong: "baik",
  };
  const daftar = Array.isArray(r.aspek) ? r.aspek : [];
  for (const a of daftar) {
    const id = KODE_KE_ID[String(a.kode || "").toUpperCase()];
    if (id && a.status) heart[id] = a.status;
  }
  return {
    nama: r.siswa?.nama || "Tanpa nama",
    kelas: r.siswa?.kelas || "—",
    status: r.status_ringkas || "baik",
    heart,
    studentId: r.siswa?.id || null,
    // Jangan taruh id numerik di `kode`: pemetaan demo mengartikan kode sebagai lima huruf H/E/A/R/T.
    apiId: r.id,
    rencana: r.rencana || null,
    kode: null,
    data: r,
    dariApi: true,
  };
}

/** Ringkasan HEART API → bentuk RINGKAS_SEKOLAH. */
export function mapHeartRingkasDariApi(h) {
  if (!h) return null;
  const baik = h.baik ?? h.ringkas?.baik ?? 0;
  const perhatian = h.perhatian ?? h.ringkas?.perhatian ?? 0;
  const waspada = h.waspada ?? h.ringkas?.waspada ?? 0;
  return {
    total: h.total ?? baik + perhatian + waspada,
    terpetakan: h.terpetakan ?? baik + perhatian + waspada,
    baik,
    perhatian,
    waspada,
    tandaBahaya: h.tandaBahaya ?? 0,
    perAspek: h.perAspek || {},
  };
}

/**
 * Detail / cuplikan HEART API → bentuk LAPORAN_RAKA.
 * Skor dan status dari server. Indikator/pendukung/saran dari API bila ada; bila `proseCadangan`
 * false (mode live), jangan jatuh ke prosa persona Raka.
 */
export function mapLaporanDariApi(r, cadangan = LAPORAN_RAKA, opsi = {}) {
  if (!r) return cadangan;
  const proseCadangan = opsi.proseCadangan !== false;
  const nama = r.siswa?.nama || cadangan.anak.nama;
  const namaPendek = nama.split(/\s+/).filter(Boolean)[0] || nama;
  const namaLama = (cadangan.anak.nama || "").split(/\s+/).filter(Boolean)[0] || "";
  const kosong = { skor: 0, status: "baik", indikator: [], pendukung: [], saran: [] };

  const aspek = {};
  for (const a of HEART) {
    aspek[a.id] = proseCadangan
      ? { ...(cadangan.aspek?.[a.id] || kosong) }
      : { ...kosong };
  }

  const daftar = Array.isArray(r.aspek)
    ? r.aspek
    : r.aspek && typeof r.aspek === "object"
      ? Object.entries(r.aspek).map(([k, v]) => ({
          ...(v && typeof v === "object" ? v : {}),
          kode: (v && v.kode) || k,
        }))
      : [];
  for (const row of daftar) {
    const id =
      KODE_KE_ID[String(row.kode || "").toUpperCase()] ||
      (HEART.some((a) => a.id === row.kode || a.id === row.id) ? row.kode || row.id : null);
    if (!id || !aspek[id]) continue;
    const cadInd = proseCadangan ? aspek[id].indikator : [];
    const cadPen = proseCadangan ? aspek[id].pendukung : [];
    const cadSar = proseCadangan ? aspek[id].saran : [];
    aspek[id] = {
      ...aspek[id],
      skor: row.skor ?? aspek[id].skor ?? 0,
      status: row.status || aspek[id].status || "baik",
      indikator: Array.isArray(row.indikator) && row.indikator.length ? row.indikator : cadInd,
      pendukung: Array.isArray(row.pendukung) && row.pendukung.length ? row.pendukung : cadPen,
      saran: Array.isArray(row.saran) && row.saran.length ? row.saran : cadSar,
      langkah: row.langkah?.tindak_lanjut?.length ? row.langkah : null,
    };
  }

  // Family/home kadang hanya kirim skor h/e/a/r/t tanpa array aspek.
  if (!daftar.length && r.skor) {
    const peta = { h: "hiperaktivitas", e: "emosional", a: "agresi", r: "relasi", t: "tolong" };
    for (const [k, id] of Object.entries(peta)) {
      if (r.skor[k] == null) continue;
      aspek[id] = { ...aspek[id], skor: Number(r.skor[k]) || 0 };
    }
  }

  const ringkasApi = r.arti_ringkas || r.ringkas || r.label_ringkas;
  const ringkas = proseCadangan
    ? ringkasApi ||
      (namaLama && namaPendek !== namaLama
        ? String(cadangan.ringkas || "").split(namaLama).join(namaPendek)
        : cadangan.ringkas)
    : ringkasApi || `${namaPendek} sudah punya hasil screening HEART dari sekolah.`;

  return {
    ...cadangan,
    anak: {
      ...cadangan.anak,
      nama,
      inisial: inisialDariNama(nama),
      kelas: r.siswa?.kelas || cadangan.anak.kelas,
      // Wali dari kelas anak (API); jangan jatuh ke wali kelas pertama di sekolah.
      wali: r.siswa?.wali || cadangan.anak?.wali || null,
      ortu: r.siswa?.ortu || cadangan.anak?.ortu || null,
    },
    tanggal: labelPeriodeAtauTanggal(r.periode, r.diisi_at) || r.periode || cadangan.tanggal,
    periode: r.periode || cadangan.periode || null,
    status: r.status_ringkas || cadangan.status,
    ringkas,
    aspek,
    rencana: r.rencana || null,
    dariApi: true,
    apiId: r.id,
  };
}

/** Peta { aspekId: status } untuk PetaHati. */
export function statusAspekDariLaporan(laporan) {
  const sumber = laporan?.aspek || LAPORAN_RAKA.aspek;
  return Object.fromEntries(HEART.map((a) => [a.id, sumber[a.id]?.status || "baik"]));
}

const ASPEK_KODE_KE_ID = {
  h: "hiperaktivitas",
  e: "emosional",
  a: "agresi",
  r: "relasi",
  t: "tolong",
};

/** Label singkat dari rubrik panjang sheet ("Tidak Benar (…)" → "Tidak Benar"). */
export function labelRubrikSingkat(rubrik) {
  const teks = String(rubrik || "").trim();
  if (!teks) return "";
  const m = teks.match(/^([^(]+)/);
  return (m ? m[1] : teks).trim();
}

/**
 * Master instrumen API → butir form screening (satu pernyataan, tiga opsi skor 0/1/2).
 * @param {Array<object>} items
 */
export function mapInstrumenKeScreening(items) {
  return (items || []).map((it) => {
    const opsi = (Array.isArray(it.skor) ? [...it.skor] : [])
      .sort((a, b) => Number(a.skor) - Number(b.skor))
      .map((s) => ({
        skor: Number(s.skor),
        label: labelRubrikSingkat(s.rubrik) || `Skor ${s.skor}`,
        rubrik: s.rubrik,
        pembuka: s.pembuka,
        tindak_lanjut: s.tindak_lanjut || [],
      }));
    return {
      id: `instrumen-${it.id}`,
      apiId: it.id,
      aspek: ASPEK_KODE_KE_ID[it.aspek] || it.aspek,
      aspekKode: it.aspek,
      nomor: it.nomor,
      teks: it.pernyataan,
      opsi,
      dariApi: true,
    };
  });
}

/**
 * Ambil pembuka + tindak lanjut untuk satu aspek menurut status ringkas.
 * Status baik→skor 0, perhatian→1, waspada→2; diambil dari pernyataan pertama aspek itu.
 */
export function saranAspekDariInstrumen(mentah, aspekId, status) {
  const kode = Object.entries(ASPEK_KODE_KE_ID).find(([, id]) => id === aspekId)?.[0];
  if (!kode || !Array.isArray(mentah)) return null;
  const item = mentah.find((r) => r.aspek === kode);
  if (!item) return null;
  const skor = status === "waspada" ? 2 : status === "perhatian" ? 1 : 0;
  const baris = (item.skor || []).find((s) => Number(s.skor) === skor);
  if (!baris) return null;
  return {
    pembuka: baris.pembuka || "",
    tindak_lanjut: baris.tindak_lanjut || [],
    skor,
  };
}

/**
 * Indikator lembar rincian remaja. Data contoh berupa [status, teks]; dari API berupa objek
 * {pernyataan, status, deskripsi}. Keduanya jadi {nama, status, teks}.
 */
export function indikatorRemaja(daftar, namaCadangan = [], statusAspek = "baik") {
  return (Array.isArray(daftar) ? daftar : [])
    .map((row, i) => {
      const cadangan = namaCadangan[i] || `Indikator ${i + 1}`;
      if (Array.isArray(row)) return { nama: cadangan, status: row[0] || statusAspek, teks: row[1] || "" };
      if (row && typeof row === "object") {
        const nama = String(row.pernyataan || row.nama || cadangan).trim();
        return { nama, status: row.status || statusAspek, teks: String(row.deskripsi || "").trim() };
      }
      if (typeof row === "string" && row.trim()) return { nama: row.trim(), status: statusAspek, teks: "" };
      return null;
    })
    .filter(Boolean);
}

/** Butir "Coba ini" bisa berupa teks atau objek saran; yang dipakai hanya teksnya. */
export function teksCobaRemaja(daftar) {
  return (Array.isArray(daftar) ? daftar : [])
    .map((c) => (typeof c === "string" ? c : c?.lakukan || c?.teks || c?.judul || ""))
    .map((c) => String(c).trim())
    .filter(Boolean);
}

/**
 * Overlay skor/status API ke bentuk HASIL_KIRANA.
 * Live (`proseCadangan: false`): jangan jatuh ke indikator/saran persona Kirana.
 * @param {object|null} heart cuplikan family/home atau detail API
 * @param {object} cadangan
 * @param {{ proseCadangan?: boolean }} [opsi]
 */
export function mapHasilRemajaDariApi(heart, cadangan, opsi = {}) {
  if (!heart || !cadangan?.aspek) return cadangan;
  const proseCadangan = opsi.proseCadangan !== false;
  const aspek = {};
  for (const [id, isi] of Object.entries(cadangan.aspek)) {
    aspek[id] = proseCadangan
      ? { ...isi }
      : {
          skor: isi.skor ?? 0,
          status: isi.status || "baik",
          arti: "",
          indikator: [],
          coba: [],
          pertahanin: "",
        };
  }
  const daftar = Array.isArray(heart.aspek) ? heart.aspek : [];
  for (const row of daftar) {
    const id = KODE_KE_ID[String(row.kode || "").toUpperCase()];
    if (!id || !aspek[id]) continue;
    aspek[id] = {
      ...aspek[id],
      skor: row.skor ?? aspek[id].skor,
      status: row.status || aspek[id].status,
      arti: row.arti || (proseCadangan ? aspek[id].arti : "") || "",
      indikator:
        Array.isArray(row.indikator) && row.indikator.length
          ? row.indikator
          : proseCadangan
            ? aspek[id].indikator
            : [],
      coba:
        Array.isArray(row.coba) && row.coba.length
          ? row.coba
          : proseCadangan
            ? aspek[id].coba
            : [],
      pertahanin: row.pertahanin || (proseCadangan ? aspek[id].pertahanin : "") || "",
      saran: Array.isArray(row.saran) ? row.saran : [],
      // Langkah dari jawaban siswa sendiri (versi Remaja), dipilih server.
      langkah: row.langkah?.tindak_lanjut?.length ? row.langkah : null,
    };
  }
  if (!daftar.length && heart.skor) {
    const peta = { h: "hiperaktivitas", e: "emosional", a: "agresi", r: "relasi", t: "tolong" };
    for (const [k, id] of Object.entries(peta)) {
      if (heart.skor[k] == null || !aspek[id]) continue;
      aspek[id] = { ...aspek[id], skor: Number(heart.skor[k]) || 0 };
    }
  }
  const ringkasApi = heart.arti_ringkas || heart.ringkas || heart.label_ringkas;
  return {
    ...cadangan,
    ringkas: proseCadangan
      ? ringkasApi || cadangan.ringkas
      : ringkasApi || "Hasil screening HEART dari sekolah. Ini gambaran, bukan diagnosis.",
    aspek,
    dariApi: true,
    apiId: heart.id,
  };
}
