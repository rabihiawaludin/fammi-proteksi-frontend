import { tr } from "../i18n/bahasa.js";
import { Perisai } from "./GambarGim";
import { misiProfil } from "./gimAturan";

/**
 * Isi tombol tengah bilah navigasi aplikasi remaja dan orang tua: perisai emas Sekolah PROTEKSI
 * dengan titik merah bila gim belum dimulai atau masih ada misi minggu ini yang belum selesai.
 */
export function tombolGim(state, onPilih) {
  const titik = state.fase !== "main" || misiProfil(state).some((m) => !state.misiSelesai[m.id]);
  return { label: tr("PROTEKSI"), ikon: <Perisai tingkat={2} ukuran={34} />, onPilih, titik };
}
