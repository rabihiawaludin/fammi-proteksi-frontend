import { test } from "node:test";
import assert from "node:assert/strict";
import { kalimatPembuka } from "./ringkasanData.js";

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
