import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { LAPORAN_RAKA } from "./heart.js";
import { barisAksiIndikator, kartuTahapRemaja, kodeTahap, labelPencentang } from "./tahapHeart.js";

// Bentuk aspek dari API: indikator ber-heart_item_id, saran per indikator yang belum Aman.
const ASPEK_API = {
  status: "waspada",
  indikator: [
    { heart_item_id: 11, nama: "Saya merasakan sakit kepala.", status: "perhatian", deskripsi: "Sesekali." },
    { heart_item_id: 12, nama: "Saya suka membantu teman.", status: "baik", deskripsi: "Sering." },
    { heart_item_id: 13, nama: "Saya mudah gugup.", status: "waspada", deskripsi: "Cukup sering." },
  ],
  saran: [
    { heart_item_id: 13, pernyataan: "Saya mudah gugup.", lakukan: "Dampingi", caranya: ["Tahap 1: A", "Tahap 2: B", "Tahap 3: C"] },
    { heart_item_id: 11, pernyataan: "Saya merasakan sakit kepala.", lakukan: "Pantau", caranya: ["Tahap 1: X", "Tahap 2: Y", "Tahap 3: Z"] },
  ],
};

describe("tahap HEART per indikator", () => {
  it("tiap indikator yang belum Aman membawa tiga aksinya, indikator Aman tanpa aksi", () => {
    const r = barisAksiIndikator({ aspekId: "emosional", hasil: ASPEK_API });
    assert.equal(r.baris.length, 3);
    assert.deepEqual(r.baris[0].aksi.map((a) => a.teks), ["X", "Y", "Z"]);
    assert.equal(r.baris[1].aman, true);
    assert.deepEqual(r.baris[1].aksi, []);
    assert.deepEqual(r.baris[2].aksi.map((a) => a.teks), ["A", "B", "C"]);
    assert.equal(r.total, 6);
    assert.equal(r.sisaSaran.length, 0);
  });

  it("kode tahap memakai urutan indikator yang belum Aman, sama dengan checklist orang tua", () => {
    const r = barisAksiIndikator({ aspekId: "emosional", hasil: ASPEK_API });
    assert.equal(r.baris[0].aksi[0].kode, kodeTahap("emosional", 0, 0));
    // Indikator ketiga adalah indikator kedua yang belum Aman.
    assert.equal(r.baris[2].aksi[2].kode, "ortu-tahap-emosional-1-2");
  });

  it("centang dibaca per anak dan membawa siapa serta kapan", () => {
    const checklist = [
      { id: "ortu-tahap-emosional-0-0", studentId: 7, selesai: true, selesaiAt: "2026-12-11T09:05:44+07:00", selesaiOleh: { peran: "OrangTua" } },
      { id: "ortu-tahap-emosional-0-1", studentId: 8, selesai: true },
    ];
    const r = barisAksiIndikator({ aspekId: "emosional", hasil: ASPEK_API, checklist, studentId: 7 });
    assert.equal(r.baris[0].aksi[0].selesai, true);
    assert.match(r.baris[0].aksi[0].oleh, /^orang tua, 11 Des$/);
    // Centang anak lain tidak terbaca.
    assert.equal(r.baris[0].aksi[1].selesai, false);
    assert.equal(r.selesai, 1);
  });

  it("di mode live, peta centang (kode tanpa anak) tidak dipakai", () => {
    const r = barisAksiIndikator({
      aspekId: "emosional",
      hasil: ASPEK_API,
      checklist: [],
      studentId: 7,
      centang: { "ortu-tahap-emosional-0-0": true },
    });
    assert.equal(r.selesai, 0);
  });

  it("laporan contoh dengan saran per aspek tetap menampilkan sarannya", () => {
    const r = barisAksiIndikator({ aspekId: "emosional", hasil: LAPORAN_RAKA.aspek.emosional });
    assert.equal(r.total, 0);
    assert.equal(r.sisaSaran.length, LAPORAN_RAKA.aspek.emosional.saran.length);
  });

  it("label pencentang kosong bila belum selesai", () => {
    assert.equal(labelPencentang({ selesai: false, selesaiOleh: { peran: "OrangTua" } }), "");
  });
});

describe("checklist siswa dari hasil HEART", () => {
  const DAFTAR = [
    { id: "hiperaktivitas", nama: "Hiperaktivitas" },
    { id: "emosional", nama: "Emosional" },
  ];

  it("hanya pernyataan yang belum Aman, yang paling perlu perhatian di atas", () => {
    const kartu = kartuTahapRemaja({ hiperaktivitas: { ...ASPEK_API, status: "baik" }, emosional: ASPEK_API }, DAFTAR);
    assert.deepEqual(kartu.map((k) => k.teks), ["Saya mudah gugup.", "Saya merasakan sakit kepala."]);
    assert.deepEqual(kartu[0].tahap.map((t) => t.teks), ["A", "B", "C"]);
  });

  it("kode memakai id pernyataan dan tidak sama dengan kode orang tua", () => {
    const kartu = kartuTahapRemaja({ emosional: ASPEK_API }, DAFTAR);
    assert.equal(kartu[0].tahap[2].id, "remaja-tahap-emosional-13-2");
    const tanpaPertama = { ...ASPEK_API, indikator: ASPEK_API.indikator.slice(1) };
    assert.equal(kartuTahapRemaja({ emosional: tanpaPertama }, DAFTAR)[0].tahap[2].id, "remaja-tahap-emosional-13-2");
  });

  it("tanpa hasil atau tanpa saran tidak ada kartu", () => {
    assert.deepEqual(kartuTahapRemaja(undefined, DAFTAR), []);
    assert.deepEqual(kartuTahapRemaja({ emosional: { status: "waspada", indikator: ["Teks"] } }, DAFTAR), []);
  });
});
