import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { HEART, statusDariSkor } from "../bersama/heart.js";
import { gabungKasus, usulanTugasLive } from "./kasusData.js";
import { temuan } from "./pemetaanData.js";
import {
  aspekTeratasLive,
  barisAnakLive,
  hasilKelasLive,
  penerimaRencana,
  pilihanEvaluasi,
  tandaBahayaLive,
  tindakDariRencana,
} from "./skriningLive.js";

const heart = (isi = {}) => ({
  hiperaktivitas: "baik",
  emosional: "baik",
  agresi: "baik",
  relasi: "baik",
  tolong: "baik",
  ...isi,
});

describe("rencana tindak lanjut dari server", () => {
  test("anak tanpa rencana tidak ditampilkan berjalan", () => {
    const b = barisAnakLive({ nama: "Siswa A", kelas: "X.1", status: "waspada", heart: heart(), studentId: 1 });
    assert.equal(b.tindak.jenis, "belum");
    assert.equal(b.tindak.buddy, null);
  });

  test("rencana tersimpan membawa tanggal, penyusun, dan butirnya", () => {
    const t = tindakDariRencana({
      oleh: "Guru BK A",
      dibuat_at: "2026-12-16",
      evaluasi_at: "2026-12-30",
      butir: [{ id: 1, judul: "Sesi BK", pemilik: "bk" }],
    });
    assert.equal(t.jenis, "berjalan");
    assert.match(t.evaluasi, /30 Des/);
    assert.equal(t.penyusun, "Guru BK A");
    assert.deepEqual(t.butir, [{ id: 1, teks: "Sesi BK", oleh: "bk" }]);
  });

  test("pilihan evaluasi dihitung dari hari ini", () => {
    assert.deepEqual(pilihanEvaluasi(new Date(2026, 11, 16)).map((e) => e.iso), ["2026-12-30", "2027-01-13", "2027-01-27"]);
  });

  test("pesan hanya menyebut yang benar-benar dikabari", () => {
    assert.equal(penerimaRencana({ peran: "bk", wali: "Wali A", keOrtu: true }), "Wali A dan orang tua diberi tahu.");
    assert.equal(penerimaRencana({ peran: "walas", wali: "Wali A", keOrtu: false }), "");
  });
});

describe("tanda bahaya dari server", () => {
  test("memakai pertanyaan yang dijawab Ya dan tahan tanpa kasus", () => {
    const [a, b] = tandaBahayaLive([
      { anak: "Siswa A", kelas: "X.1", tanda_bahaya: true, butir_bahaya: [2, 4], kasus: null },
      { anak: "Siswa B", kelas: "X.1", tanda_bahaya: true, butir_bahaya: [0], kasus: { kode: "KS-001", tahap: "selesai", selesai_at: "2026-12-10" } },
      { anak: "Siswa C", tanda_bahaya: false },
    ]);
    assert.equal(a.butir, 2);
    assert.equal(a.lainnya, 1);
    assert.equal(a.kasus, null);
    assert.equal(a.selesai, null);
    assert.match(b.selesai, /^selesai 10 Des/);
  });
});

describe("sebaran dan temuan dari data sekolah", () => {
  const anak = [
    { kelas: "X.1", status: "waspada", heart: heart({ emosional: "waspada" }) },
    { kelas: "X.1", status: "perhatian", heart: heart({ emosional: "perhatian" }) },
    { kelas: "X.2", status: "baik", heart: heart() },
  ];

  test("hitungan per kelas berasal dari anaknya", () => {
    const [x1, x2] = hasilKelasLive(anak, [{ kelas: "X.1" }, { kelas: "X.2" }]);
    assert.deepEqual([x1.jumlah, x1.waspada, x2.jumlah], [2, 1, 0]);
    const emo = x1.perAspek.find((p) => p.aspek.id === "emosional");
    assert.deepEqual([emo.ditandai, emo.waspada], [2, 1]);
  });

  test("aspek tanpa anak ditandai tidak disebut terbanyak", () => {
    const t = aspekTeratasLive({ perAspek: { emosional: { perhatian: 1, waspada: 1 }, agresi: { perhatian: 0, waspada: 0 } } });
    assert.deepEqual(t.map((x) => [x.aspek.id, x.n]), [["emosional", 2]]);
  });

  test("temuan sekolah menyebut semua kelas yang seri", () => {
    const r = { kelas: null, total: 3, terpetakan: 3, belum: 0, baik: 1, perhatian: 0, waspada: 2, perAspek: {} };
    const teks = temuan({ ...r, kelas: "semua", perAspek: Object.fromEntries(Object.keys(heart()).map((k) => [k, { baik: 1, perhatian: 0, waspada: 2 }])) }, {
      perKelas: [{ kelas: "X.1", waspada: 1 }, { kelas: "X.2", waspada: 1 }],
      waspada: [{ nama: "Siswa A", kelas: "X.1", punya: true }, { nama: "Siswa B", kelas: "X.2", punya: false }],
    }).map((t) => t.teks || t.isi || "").join(" ");
    assert.match(teks, /X\.1 dan X\.2 \(1 anak\)/);
    assert.match(teks, /1 di antaranya belum punya tindak lanjut/);
  });
});

test("batas skor sama dengan penilaian server", () => {
  const server = { hiperaktivitas: [5, 6], emosional: [5, 6], agresi: [3, 4], relasi: [3, 5], tolong: [4, 5] };
  for (const [id, [aman, perhatian]] of Object.entries(server)) {
    for (let skor = 0; skor <= 10; skor += 1) {
      const harap = skor <= aman ? "baik" : skor <= perhatian ? "perhatian" : "waspada";
      assert.equal(statusDariSkor(HEART.find((a) => a.id === id), skor), harap, `${id} skor ${skor}`);
    }
  }
});

test("usulan penanggung jawab mengikuti kelas anak", () => {
  const staf = [
    { id: 1, nama: "Wali A", ui: "walas", kelas: ["X.1"] },
    { id: 2, nama: "Wali B", ui: "walas", kelas: ["X.2"] },
    { id: 3, nama: "Guru BK A", ui: "bk", kelas: [] },
  ];
  assert.deepEqual(usulanTugasLive("Rendah", [], staf, "X.2"), { utama: "2", pendukung: [] });
  assert.deepEqual(usulanTugasLive("Tinggi", [], staf, "X.1"), { utama: "1", pendukung: ["3"] });
  assert.equal(usulanTugasLive("Rendah", [], staf, "XII.9").utama, "3");
});

test("penyegaran daftar tidak menghapus rincian kasus yang sudah dibaca", () => {
  const lama = [{ id: "KS-1", tahap: "tugas", uraian: "Isi", riwayat: [1], detailDimuat: true }];
  const [a, b] = gabungKasus(lama, [{ id: "KS-1", tahap: "tangani", uraian: "", riwayat: [] }, { id: "KS-2", uraian: "" }]);
  assert.deepEqual([a.tahap, a.uraian, a.riwayat], ["tangani", "Isi", [1]]);
  assert.equal(b.uraian, "");
});
