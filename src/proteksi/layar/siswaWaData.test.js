import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { TEMPLATE_BAWAAN, bolehKeSiswa, isiDemo, kodeAsing, ringkasSiswa, saringSiswa } from "./siswaWaData.js";

const DAFTAR = [
  { id: 1, nama: "Bima", ortu: { nama: "Ibu Sari" }, heart: { status: "baik" } },
  { id: 2, nama: "Ayu", ortu: { nama: "Pak Doni" }, heart: { status: "waspada" } },
  { id: 3, nama: "Citra", ortu: null, heart: null },
];

describe("menu Siswa wali kelas", () => {
  it("siswa SMP ke atas boleh dikirimi pesan, TK dan SD hanya orang tua", () => {
    for (const j of ["SMP", "sma", "SMK", "MA", "MTs"]) assert.equal(bolehKeSiswa(j), true, j);
    for (const j of ["SD", "TK", "", null]) assert.equal(bolehKeSiswa(j), false, String(j));
  });

  it("kode isian yang salah ketik ditolak, template bawaan bersih", () => {
    assert.deepEqual(kodeAsing("Halo [NAMA_SISWAA] dan [NAMA_ORTU]"), ["NAMA_SISWAA"]);
    assert.deepEqual(kodeAsing(TEMPLATE_BAWAAN.ortu), []);
    assert.deepEqual(kodeAsing(TEMPLATE_BAWAAN.siswa), []);
    assert.deepEqual(kodeAsing("Sandi: [PASSWORD]"), [], "pesan tersimpan lama tetap sah");
  });

  it("yang paling perlu perhatian tampil di atas, pencarian ikut nama orang tua", () => {
    assert.deepEqual(saringSiswa(DAFTAR).map((s) => s.id), [2, 3, 1]);
    assert.deepEqual(saringSiswa(DAFTAR, { cari: "doni" }).map((s) => s.id), [2]);
    assert.deepEqual(saringSiswa(DAFTAR, { status: "belum" }).map((s) => s.id), [3]);
    assert.deepEqual(ringkasSiswa(DAFTAR), { total: 3, waspada: 1, perhatian: 0, baik: 1, belum: 1 });
  });

  it("demo mengisi semua kode dan tidak pernah membuat passcode sungguhan", () => {
    const teks = isiDemo(TEMPLATE_BAWAAN.ortu, { nama: "Ayu", kelas: "2B", ortu: { nama: "Pak Doni" }, heart: { status: "waspada" } }, "ortu");
    assert.doesNotMatch(teks, /\[[A-Z_]+\]/);
    assert.match(teks, /Perlu Perhatian Lebih/);
    assert.match(teks, /\(contoh passcode\)/);
  });
});
