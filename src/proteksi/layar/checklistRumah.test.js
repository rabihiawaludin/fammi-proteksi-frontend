import { test } from "node:test";
import assert from "node:assert/strict";
import { cuplikanRutin } from "./orangTuaData.js";
import { kartuIndikatorRumah, rutinRumah, tambahanSekolah } from "./checklistRumah.js";

const laporan = {
  aspek: {
    emosional: {
      status: "perhatian",
      indikator: [
        { heart_item_id: 1, pernyataan: "Mudah cemas", status: "perhatian" },
        { heart_item_id: 2, pernyataan: "Mudah menangis", status: "baik" },
      ],
      saran: [{ heart_item_id: 1, pernyataan: "Mudah cemas", pembuka: "Temani dulu.", caranya: ["Tahap 1: Dengarkan", "Tahap 2: Beri nama perasaannya"] }],
    },
    relasi: {
      status: "waspada",
      indikator: [{ heart_item_id: 3, pernyataan: "Sulit berteman", status: "waspada" }],
      saran: [{ heart_item_id: 3, pernyataan: "Sulit berteman", caranya: ["Tahap 1: Ajak main bersama"] }],
    },
    agresi: { status: "baik", indikator: [], saran: [] },
  },
};
const tugas = [
  { id: "ortu-tahap-emosional-0-0", apiId: 9, judul: "Tahap 1: Dengarkan", aspek: "emosional", oleh: "ortu" },
  { id: "ortu-tahap-agresi-0-0", apiId: 10, judul: "Sisa screening lama", aspek: "agresi", oleh: "ortu" },
  { id: "tl-1", apiId: 11, judul: "Jemput tepat waktu", aspek: "relasi", oleh: "ortu", ritme: "harian" },
];

test("satu kartu per indikator yang belum Aman, paling perlu perhatian di atas", () => {
  assert.deepEqual(kartuIndikatorRumah(laporan, tugas).map((k) => [k.aspekId, k.tahap.length]), [["relasi", 1], ["emosional", 2]]);
});

test("daftar Beranda sama dengan isi tab Checklist, tanpa butir ganda dan tanpa sisa screening lama", () => {
  const kartu = kartuIndikatorRumah(laporan, tugas);
  const idTab = [...kartu.flatMap((k) => k.tahap.map((t) => t.id)), ...tambahanSekolah(kartu, tugas).map((b) => b.id)];
  const rutin = rutinRumah(laporan, tugas);
  assert.deepEqual(rutin.map((b) => b.id), idTab);
  assert.equal(rutin.length, 4);
  assert.equal(rutin.find((b) => b.id === "ortu-tahap-emosional-0-0").apiId, 9);
  assert.ok(rutin.every((b) => !/^Tahap/.test(b.judul)));
  assert.deepEqual(cuplikanRutin(rutin, {}).map((b) => b.id)[0], "tl-1");
});

test("belum ada hasil screening berarti daftar kosong, bukan selesai", () => {
  assert.deepEqual(rutinRumah(null, []), []);
});
