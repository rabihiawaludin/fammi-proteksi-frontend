import { test } from "node:test";
import assert from "node:assert/strict";
import { pasangKamusEn, setBahasa, terapkanBahasaAkun, tr, bacaBahasa } from "./bahasa.js";
import { KAMUS_EN } from "./kamusEn.js";

pasangKamusEn(KAMUS_EN);

test("bahasa bawaan Indonesia, kunci tidak diterjemahkan", () => {
  setBahasa("id");
  assert.equal(bacaBahasa(), "id");
  assert.equal(tr("Keluar"), "Keluar");
  assert.equal(tr("Langkah {n} dari {m}", { n: 2, m: 5 }), "Langkah 2 dari 5");
});

test("bahasa Inggris memakai kamus UI", () => {
  setBahasa("en");
  assert.equal(tr("Keluar"), "Sign out");
  assert.equal(tr("Masuk"), "Sign in");
  assert.equal(tr("Ganti passcode"), "Change passcode");
  assert.equal(tr("Ringkasan"), "Overview");
  assert.equal(tr("{n} kasus aktif", { n: 8 }), "8 active cases");
  setBahasa("id");
});

test("kunci yang belum ada di kamus EN tetap Indonesia", () => {
  setBahasa("en");
  assert.equal(tr("Teks instrumen yang belum diterjemahkan"), "Teks instrumen yang belum diterjemahkan");
  setBahasa("id");
});

test("bahasa akun diterapkan hanya bila id atau en", () => {
  setBahasa("id");
  terapkanBahasaAkun("en");
  assert.equal(bacaBahasa(), "en");
  terapkanBahasaAkun("fr");
  assert.equal(bacaBahasa(), "en");
  terapkanBahasaAkun("id");
  assert.equal(bacaBahasa(), "id");
});

test("label yang bukan teks dikembalikan apa adanya", () => {
  const label = { jenis: "elemen" };
  assert.equal(tr(label), label);
});

test("peran dan aspek ikut kamus Inggris", () => {
  setBahasa("en");
  assert.equal(tr("Wali Kelas"), "Homeroom teacher");
  assert.equal(tr("Hiperaktivitas"), "Hyperactivity");
  assert.equal(tr("Januari"), "January");
  assert.equal(tr("Seneng"), "Happy");
  assert.equal(tr("B aja"), "Okay");
  assert.equal(tr("Capek"), "Tired");
  assert.equal(tr("Lapor ke {guru}. Bisa anonim.", { guru: "Bu Laras" }), "Report to Bu Laras. Can be anonymous.");
  assert.equal(tr("Rab 11 Nov"), "Wed 11 Nov");
  assert.equal(tr("Sisa 15 menit"), "15 minutes left");
  assert.equal(tr("Terlambat 2 hari"), "Overdue 2 days");
  assert.equal(tr("Gelisah dan tidak dapat diam"), "Restless and cannot sit still");
  assert.equal(tr("dikirim baru saja"), "sent just now");
  assert.equal(tr("Rab, 25 Nov 2026"), "Wed, 25 Nov 2026");
  assert.equal(tr("Ya: kekerasan fisik."), "Yes: physical harm.");
  assert.equal(tr("Ya: kekerasan fisik. Tidak yakin: berulang."), "Yes: physical harm. Not sure: repeated.");
  assert.equal(tr("Laporan masuk, tingkat ditetapkan, dan ditugaskan ke Bu Rina."), "Report received, level set, and assigned to Bu Rina.");
  assert.equal(tr("Sekolah menanggapi paling lambat 1 hari sekolah"), "The school responds within 1 school day");
  assert.equal(tr("Laporan KS-021 · Tinggi"), "Report KS-021 · High");
  assert.equal(tr("Diejek atau dikatain. Menunggu dicek."), "Teased or insulted. Waiting to be checked.");
  assert.equal(tr("Laporan KS-021: Sedang ditangani"), "Report KS-021: Being handled");
  assert.equal(tr("Anda ditugaskan di KS-021"), "You are assigned to KS-021");
  assert.equal(tr("Bu Rina mengisi Screening HEART"), "Bu Rina filled HEART screening");
  assert.equal(tr("Lapor Aman masuk: Diejek atau dikatain"), "Safe Report received: Teased or insulted");
  assert.equal(tr("Kelas 8B · Sekolah Proteksi"), "Class 8B · Sekolah Proteksi");
  assert.equal(tr("KS-021 masuk pemantauan. Cek ulang Sel 15 Des."), "KS-021 moved to watching. Recheck Tue 15 Dec.");
  assert.equal(tr("Ditetapkan 14 Des oleh Bu Rina"), "Set 14 Dec by Bu Rina");
  assert.equal(tr("Terima kasih. {sebut} sudah melakukan hal yang benar.", { sebut: "Bapak" }), "Thank you. You did the right thing.");
  setBahasa("id");
});
