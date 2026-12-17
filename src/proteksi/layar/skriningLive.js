/**
 * Aturan murni layar Screening dan Hasil HEART untuk data sekolah dari server. Data contoh demo ada
 * di skriningData.js; bentuk barisnya disamakan supaya komponennya satu.
 */
import { HEART } from "../bersama/heart.js";
import { iso, labelTanggal } from "../bersama/tanggal.js";
import { tr } from "../i18n/bahasa.js";

const KODE_STATUS = { baik: "b", perhatian: "p", waspada: "w" };

/** Kunci satu anak. Nama bisa kembar, jadi id siswa dipakai lebih dulu. */
export const kunciAnak = (a) => a?.studentId || a?.nama;

const tanggalDari = (waktu) => labelTanggal(String(waktu || "").slice(0, 10), true);

/** Rencana dari server jadi bentuk yang dibaca baris dan laci, null bila belum disusun. */
export function tindakDariRencana(rencana) {
  if (!rencana) return null;
  return {
    jenis: "berjalan",
    evaluasi: rencana.evaluasi_at ? tanggalDari(rencana.evaluasi_at) : "belum dijadwalkan",
    disusun: tanggalDari(rencana.dibuat_at),
    penyusun: rencana.oleh || "Guru BK",
    butir: (rencana.butir || []).map((b) => ({ id: b.id, teks: b.judul, oleh: b.pemilik })),
  };
}

/** Anak hasil HEART dari server jadi baris Screening. `pendamping` = Map studentId -> { buddy, sejak }. */
export function barisAnakLive(a, pendamping = new Map()) {
  const p = pendamping.get(a.studentId);
  const tindak = tindakDariRencana(a.rencana) || { jenis: "belum" };
  return {
    nama: a.nama,
    kelas: a.kelas,
    wali: a.data?.siswa?.wali || null,
    status: a.status,
    heart: HEART.map((x) => KODE_STATUS[a.heart?.[x.id]] || "b").join(""),
    studentId: a.studentId || null,
    apiId: a.apiId || null,
    tindak: { ...tindak, buddy: p?.buddy || null, sejak: p?.sejak || null },
  };
}

/** Formulir wali kelas dengan jawaban Ya pada pertanyaan keamanan, lengkap dengan kasusnya. */
export function tandaBahayaLive(rows) {
  return (rows || [])
    .filter((r) => r.tanda_bahaya)
    .map((r) => ({
      nama: r.anak || "Tanpa nama",
      kelas: r.kelas || "-",
      studentId: r.student_id || null,
      butir: r.butir_bahaya?.[0] ?? null,
      lainnya: Math.max(0, (r.butir_bahaya?.length || 0) - 1),
      sumber: "Wali kelas",
      kasus: r.kasus?.kode || null,
      tingkat: r.kasus?.tingkat || null,
      oleh: r.kasus?.pj || "Menunggu dicek",
      selesai: r.kasus?.tahap === "selesai" ? `selesai ${tanggalDari(r.kasus.selesai_at)}`.trim() : null,
    }));
}

/** Dua aspek dengan anak ditandai terbanyak menurut ringkasan sekolah. */
export function aspekTeratasLive(ringkas, n = 2) {
  return HEART.map((a) => {
    const x = ringkas?.perAspek?.[a.id] || {};
    return { aspek: a, n: (x.perhatian || 0) + (x.waspada || 0) };
  })
    .filter((x) => x.n > 0)
    .sort((p, q) => q.n - p.n)
    .slice(0, n);
}

/** Hasil tiap kelas per aspek, sebentuk dengan HASIL_KELAS di data contoh. Kelas tanpa hasil dilewati. */
export function hasilKelasLive(anak, perKelas) {
  const berisi = (perKelas || []).filter((k) => anak.some((a) => a.kelas === k.kelas));
  return berisi.map((k) => {
    const isi = anak.filter((a) => a.kelas === k.kelas);
    return {
      kelas: k.kelas,
      wali: k.wali,
      jumlah: isi.filter((a) => a.status !== "baik").length,
      waspada: isi.filter((a) => a.status === "waspada").length,
      belum: k.belum || 0,
      perAspek: HEART.map((aspek) => {
        const st = isi.map((a) => a.heart?.[aspek.id]);
        const waspada = st.filter((s) => s === "waspada").length;
        return { aspek, waspada, ditandai: waspada + st.filter((s) => s === "perhatian").length };
      }),
    };
  });
}

/** Pilihan jadwal evaluasi dihitung dari hari ini. */
export function pilihanEvaluasi(hariIni = new Date()) {
  return [2, 4, 6].map((n) => {
    const d = new Date(hariIni);
    d.setDate(d.getDate() + n * 7);
    return { id: String(n), label: `${n} minggu lagi`, tanggal: labelTanggal(iso(d), true), iso: iso(d) };
  });
}

/** Siapa yang benar-benar menerima pemberitahuan sesudah rencana disimpan. */
export function penerimaRencana({ peran, wali, keOrtu }) {
  const daftar = [peran !== "walas" && wali ? wali : null, keOrtu ? tr("orang tua") : null].filter(Boolean);
  return daftar.length ? tr("{daftar} diberi tahu.", { daftar: daftar.join(tr(" dan ")) }) : "";
}
