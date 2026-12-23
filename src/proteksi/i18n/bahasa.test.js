import { test } from "node:test";
import assert from "node:assert/strict";
import { bacaVersiTeks, pasangUbahan, setBahasa, terapkanBahasaAkun, tr, bacaBahasa } from "./bahasa.js";
import { KAMUS_EN } from "./kamusEn.js";
import { POLA } from "./pola.js";
import { awalGim, isiPoster } from "../gim/gimAturan.js";
import { TEMPAT } from "../gim/gimData.js";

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
  assert.equal(tr("Ganti password"), "Change password");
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

test("ubahan dari CMS dipakai di kedua bahasa, sisanya tetap bawaan", () => {
  const versi = bacaVersiTeks();
  pasangUbahan({
    id: { Keluar: "Sign off dulu", "{n} kasus aktif": "Ada {n} kasus berjalan", "Sisa {lama}": "Tinggal {lama}", "{n} hari": "{n} hr" },
    en: { Keluar: "Log out", "Sisa {lama}": "{lama} to go" },
  });
  assert.ok(bacaVersiTeks() > versi);
  setBahasa("id");
  assert.equal(tr("Keluar"), "Sign off dulu");
  assert.equal(tr("{n} kasus aktif", { n: 3 }), "Ada 3 kasus berjalan");
  assert.equal(tr("Sisa 2 hari"), "Tinggal 2 hr");
  assert.equal(tr("Masuk"), "Masuk");
  assert.equal(tr("Rab 11 Nov"), "Rab 11 Nov");
  setBahasa("en");
  assert.equal(tr("Keluar"), "Log out");
  assert.equal(tr("Sisa 2 hari"), "2 days to go");
  assert.equal(tr("Masuk"), "Sign in");
  setBahasa("id");
  pasangUbahan(null);
  assert.equal(tr("Keluar"), "Keluar");
});

test("teks HEART yang tampil sebagian ikut diterjemahkan", () => {
  const panjang = "Anak sering merasa gelisah, terlalu aktif, dan tidak bisa diam dalam waktu yang lama di mana pun";
  pasangUbahan({
    en: {
      "Tahap 1: Ajak bermain di luar.": "Step 1: Play outside.",
      "Agak Contoh (Sesekali dalam sebulan)": "Sort of (Once in a while)",
      [panjang]: "Child is often restless",
    },
  });
  setBahasa("en");
  assert.equal(tr("Ajak bermain di luar."), "Play outside.");
  assert.equal(tr("Agak Contoh"), "Sort of");
  assert.equal(tr(`Pantau: ${panjang.slice(0, 69).trimEnd()}…`), "Watch: Child is often restless");
  assert.equal(tr(`Kadang tampak. ${panjang}`), "Seen sometimes. Child is often restless");
  setBahasa("id");
  pasangUbahan(null);
});

test("isian di versi Inggris selalu dikenal versi Indonesianya", () => {
  const isian = (t) => [...new Set(t.match(/\{\w+\}/g) ?? [])];
  for (const [id, en] of Object.entries(KAMUS_EN)) {
    assert.deepEqual(isian(en).filter((x) => !isian(id).includes(x)), [], id);
  }
});

test("kunci pola tidak ganda", () => {
  assert.equal(new Set(POLA.map(([id]) => id)).size, POLA.length);
});

test("nama di tengah kalimat dan kabar dari server ikut diterjemahkan", () => {
  setBahasa("en");
  assert.equal(tr("Kabut di kantin hilang."), "The fog at the canteen is gone.");
  assert.equal(tr("Misi personal beres: +2 keping, +20 XP."), "Personal mission done: +2 tokens, +20 XP.");
  assert.equal(tr("Tahap cek awal, tingkat Sedang"), "Step: initial check, level Medium");
  assert.equal(tr("KS-012 diteruskan ke Anda"), "KS-012 forwarded to you");
  assert.equal(tr("Anak menemani temannya belajar."), "Anak menemani temannya belajar.");
  setBahasa("id");
});

test("angka 1 memakai bentuk tunggal, angka lain tetap jamak", () => {
  setBahasa("en");
  assert.equal(tr("{n} hal terindikasi perlu dijaga", { n: 1 }), "1 area indicated as needing care");
  assert.equal(tr("{n} hal terindikasi perlu dijaga", { n: 11 }), "11 areas indicated as needing care");
  setBahasa("id");
  assert.equal(tr("{n} hal terindikasi perlu dijaga", { n: 1 }), "1 hal terindikasi perlu dijaga");
});

test("poster, balon kata, dan cerita di peta game punya versi Inggris", () => {
  setBahasa("en");
  for (const profil of ["remaja", "ortu"]) {
    const isi = isiPoster(awalGim(profil));
    for (const teks of [isi.sekolah, isi.ajakan, isi.caption]) assert.notEqual(tr(teks), teks);
  }
  for (const t of Object.values(TEMPAT)) for (const teks of [t.cerita.sebelum, t.cerita.sesudah]) assert.notEqual(tr(teks), teks);
  setBahasa("id");
});
