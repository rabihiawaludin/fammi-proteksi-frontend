import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { HARI_DEMO, kelasBerisi, kelasDibuka, kelompokWaktu, kunciUrut } from "./ruangKelasData.js";

const PER_KELAS = [
  { kelas: "X", anak: 0 },
  { kelas: "X.1", anak: 24 },
  { kelas: "X.2", anak: 26 },
];

describe("pilihan kelas di Ruang wali kelas", () => {
  it("kelas tanpa siswa tidak bisa dipilih", () => {
    assert.deepEqual(kelasBerisi(PER_KELAS).map((k) => k.kelas), ["X.1", "X.2"]);
    assert.deepEqual(kelasBerisi(undefined), []);
  });

  it("dibuka di kelas pertama yang berisi, lalu mengikuti pilihan", () => {
    assert.equal(kelasDibuka(PER_KELAS, null), "X.1");
    assert.equal(kelasDibuka(PER_KELAS, "X.2"), "X.2");
    assert.equal(kelasDibuka(PER_KELAS, "X"), "X.1");
  });

  it("tanpa kelas berisi tidak ada yang dibuka", () => {
    assert.equal(kelasDibuka([{ kelas: "X", anak: 0 }], null), null);
    assert.equal(kelasDibuka([], "X.1"), null);
  });
});

describe("kelompok waktu checklist", () => {
  const kelompok = (waktu, kini) => kelompokWaktu({ id: "x", waktu }, kini);

  it("mengikuti hari ini, bukan tanggal contoh", () => {
    const rabu = new Date(2026, 11, 16);
    assert.equal(kelompok("14 Des 2026", rabu), "hari");
    assert.equal(kelompok("16 Des 2026", rabu), "hari");
    assert.equal(kelompok("20 Des 2026", rabu), "minggu");
    assert.equal(kelompok("21 Des 2026", rabu), "nanti");
    assert.equal(kelompok("Setiap hari", rabu), "hari");
    assert.equal(kelompok("Minggu ini", rabu), "minggu");
  });

  it("melewati pergantian tahun", () => {
    assert.equal(kelompok("2 Jan 2027", new Date(2026, 11, 30)), "minggu");
    assert.equal(kelompok("30 Des 2026", new Date(2027, 0, 4)), "hari");
  });

  it("hari Minggu: besok sudah masuk Berikutnya", () => {
    assert.equal(kelompok("21 Des 2026", new Date(2026, 11, 20)), "nanti");
  });

  it("data contoh tetap memakai Rabu, 11 Nov", () => {
    assert.equal(kelompok("Rabu, 11 Nov", HARI_DEMO.kini), "hari");
    assert.equal(kelompok("Jumat, 13 Nov"), "minggu");
    assert.equal(kelompok("3 Des"), "nanti");
  });

  it("urutan: kasus, tenggat terdekat, lalu rutinitas", () => {
    const kini = new Date(2026, 11, 16);
    const urut = [{ waktu: "Mulai 1 Des 2026" }, { waktu: "18 Des 2026" }, { waktu: "1 Des 2026" }, { waktu: "", alur: "kejadian" }]
      .sort((a, b) => kunciUrut(a, kini) - kunciUrut(b, kini))
      .map((b) => b.waktu);
    assert.deepEqual(urut, ["", "1 Des 2026", "18 Des 2026", "Mulai 1 Des 2026"]);
  });
});
