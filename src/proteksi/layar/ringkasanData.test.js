import { test } from "node:test";
import assert from "node:assert/strict";
import { isiCegah, kalimatPembuka } from "./ringkasanData.js";

test("kalimat pembuka hanya menyebut yang benar-benar menunggu", () => {
  assert.equal(
    kalimatPembuka({ kasus: 0, menunggu: 155, belumScreening: 1 }),
    "155 anak terindikasi Perlu Perhatian Lebih tanpa tindak lanjut menunggu keputusan Anda.",
  );
  assert.equal(
    kalimatPembuka({ kasus: 2, menunggu: 3 }),
    "2 kasus dan 3 anak terindikasi Perlu Perhatian Lebih tanpa tindak lanjut menunggu keputusan Anda.",
  );
  assert.equal(kalimatPembuka({ kasus: 1, belumScreening: 4 }), "1 kasus dan 4 anak yang belum ikut screening menunggu keputusan Anda.");
  assert.equal(kalimatPembuka({}), "Tidak ada yang menunggu keputusan Anda saat ini.");
});

test("persentase alur pencegahan 0% saat belum ada data", () => {
  const isi = isiCegah({ menunggu: 0 }, { butir: 0, selesai: 0 }, { terpetakan: 0, total: 0, waspada: 0 });
  assert.equal(isi.checklist.nilai, "0%");
  assert.equal(isi.skrining.nilai, "0%");
});
