/**
 * Kalimat yang disusun dari potongan (oleh server atau data), mis. "Sisa 2 hari".
 * Kunci pola juga menjadi kunci kamus, jadi bentuk Indonesia dan Inggrisnya bisa diubah dari CMS.
 * Urutan penting: yang lebih khusus di atas.
 *
 * Aturan isian: TEKS ikut diterjemahkan, TAHAP kode tahap kasus, DAFTAR dipisah koma,
 * ANGKA hanya angka, objek {cocok, jenis} untuk bentuk lain. Tanpa aturan: disalin apa adanya.
 */
const TEKS = { jenis: "teks" };
const TAHAP = { jenis: "tahap" };
const DAFTAR = { jenis: "daftar" };
const DAFTAR_PENDEK = { jenis: "daftar", cocok: "[^.]+" };
const ANGKA = { cocok: "\\d+" };
const KODE = { cocok: "[A-Z]+-\\d+" };
const NAMA = { cocok: "\\p{Lu}[\\p{L}'.]*(?: \\p{Lu}[\\p{L}'.]*)*" };
const TINGKAT = { jenis: "teks", cocok: "Darurat|Tinggi|Sedang|Rendah" };
const KETEPATAN = { jenis: "teks", cocok: "tepat waktu|terlambat" };
const TANGGAL =
  { jenis: "teks", cocok: "(?:(?:Sen|Sel|Rab|Kam|Jum|Sab|Min|Senin|Selasa|Rabu|Kamis|Jumat|Sabtu|Minggu),? )?\\d{1,2} \\S+.*|hari ini.*" };

export const POLA = [
  ["{n} dari {m} tempat di sekolah anak saya sudah aman", "{n} of {m} places at my child's school are safe", { n: ANGKA, m: ANGKA }],
  ["{n} dari {m} tempat di sekolahku sudah aman", "{n} of {m} places at my school are safe", { n: ANGKA, m: ANGKA }],
  ["Karakter saya sudah Lv {level} di Sekolah PROTEKSI dari Fammi. Mari jaga sekolah anak kita dari perundungan. #SekolahPROTEKSI",
    "My character is Lv {level} in Sekolah PROTEKSI by Fammi. Let's keep our children's school free from bullying. #SekolahPROTEKSI", { level: ANGKA }],
  ["Karakterku udah Lv {level} di Sekolah PROTEKSI. Yuk jaga sekolah kita dari perundungan. #SekolahPROTEKSI",
    "My character is Lv {level} in Sekolah PROTEKSI. Let's keep our school free from bullying. #SekolahPROTEKSI", { level: ANGKA }],
  ["Laporan remaja {kode} · {tingkat}", "Teen report {kode} · {tingkat}", { tingkat: TEKS }],
  ["{topik}. Tanpa nama. Menunggu dicek.", "{topik}. No name. Waiting to be checked.", { topik: TEKS }],
  ["{topik}. Kelas {kelas}. Menunggu dicek.", "{topik}. Class {kelas}. Waiting to be checked.", { topik: TEKS }],
  ["{topik}. Menunggu dicek.", "{topik}. Waiting to be checked.", { topik: TEKS }],
  ["Laporan {kode} · {tingkat}", "Report {kode} · {tingkat}", { tingkat: TEKS }],
  ["Laporan {kode}: {tahap}", "Report {kode}: {tahap}", { tahap: TEKS }],
  ["{kode} ditetapkan {tingkat}", "{kode} set to {tingkat}", { tingkat: TINGKAT }],
  ["{kode} diteruskan ke Anda", "{kode} forwarded to you", { kode: KODE }],
  ["Diteruskan ke {tujuan}", "Forwarded to {tujuan}", { tujuan: TEKS }],
  ["Sistem, {batas} terlambat", "System, {batas} overdue", { batas: TEKS }],
  ["{topik}. {nama} meminta keputusan Kepala Sekolah.", "{topik}. {nama} asks for the Principal's decision.", { topik: TEKS }],
  ["Jawaban Ya pada pertanyaan keamanan di formulir screening HEART wali kelas untuk {nama}.",
    "Yes to a safety question in the homeroom HEART screening form for {nama}.", {}],
  ["Tahap {tahap}, tingkat {tingkat}", "Step: {tahap}, level {tingkat}", { tahap: TAHAP, tingkat: TINGKAT }],
  ["aspek {aspek}", "{aspek} area", { aspek: DAFTAR }],
  ["{topik}. Tanggapan pertama terlambat.", "{topik}. First response overdue.", { topik: TEKS }],
  ["{topik}. Rencana penanganan terlambat.", "{topik}. Response plan overdue.", { topik: TEKS }],
  ["Anda ditugaskan di {kode}", "You are assigned to {kode}", {}],
  ["Anda pendukung di {kode}", "You support case {kode}", {}],
  ["Tugas rumah baru untuk {nama}", "New home task for {nama}", {}],
  ["{judul} (ditambah {nama})", "{judul} (added by {nama})", { judul: TEKS }],
  ["{nama} menyelesaikan checklist", "{nama} finished a checklist item", {}],
  ["{nama} mengisi cek mingguan", "{nama} filled the weekly check", {}],
  ["{nama} mengisi Screening HEART {anak}", "{nama} filled HEART screening for {anak}", {}],
  ["{nama} mengisi Screening HEART", "{nama} filled HEART screening", {}],
  ["Tanda bahaya dari screening {nama}", "Screening danger sign for {nama}", {}],
  ["Catatan pengamatan {nama} perlu dibahas", "Observation note for {nama} needs review", {}],
  ["{nama} memilih teman pendamping untuk {anak}", "{nama} chose a peer companion for {anak}", {}],
  ["Pesan sekolah · {kode}", "School message · {kode}", {}],
  ["Balasan pelapor · {kode}", "Reporter reply · {kode}", {}],
  ["Pindah ke {tahap}: Tingkat {tingkat}", "Moved to {tahap}. Level {tingkat}", { tahap: TAHAP, tingkat: TEKS }],
  ["Pindah ke {tahap}", "Moved to {tahap}", { tahap: TAHAP }],
  ["Tingkat {tingkat}", "Level {tingkat}", { tingkat: TINGKAT }],
  ["Sekolah menanggapi {batas}", "The school responds {batas}", { batas: TEKS }],
  ["Orang tua {nama}", "Parent of {nama}", { nama: NAMA }],
  ["Kelas {kelas}", "Class {kelas}", { kelas: { cocok: "[A-Za-z0-9]+" } }],
  ["Formulir wali kelas dari {nama}, menunggu analisis.", "Homeroom form from {nama}, waiting for review.", {}],
  ["{nama}: screening masuk, menunggu tinjauan Fammi.", "{nama}: screening received, waiting for Fammi review.", {}],
  ["Semester {n} · {tahun}", "Semester {n} · {tahun}", { n: ANGKA, tahun: { cocok: "\\d{4}" } }],
  ["Lapor ke {guru}. Bisa anonim.", "Report to {guru}. Can be anonymous.", {}],
  ["dikirim {waktu}", "sent {waktu}", { waktu: TEKS }],
  ["Terlambat {lama}", "Overdue {lama}", { lama: TEKS }],
  ["Sisa {lama}", "{lama} left", { lama: TEKS }],
  ["sisa {lama}", "{lama} left", { lama: TEKS }],
  ["Batas {waktu}", "Due {waktu}", { waktu: TEKS }],
  ["Selesai · {tanggal}", "Done · {tanggal}", { tanggal: TEKS }],
  ["Selesai {tanggal}", "Done {tanggal}", { tanggal: { jenis: "teks", cocok: "(?!·).+" } }],
  ["Cek ulang {tanggal}", "Recheck {tanggal}", { tanggal: TEKS }],
  ["Tercatat {waktu}", "Recorded {waktu}", { waktu: TEKS }],
  ["Siap {waktu}", "Ready {waktu}", { waktu: TEKS }],
  ["Target {apa}: {waktu}", "Target {apa}: {waktu}", { apa: TEKS, waktu: TEKS }],
  ["Ya: {daftar}.", "Yes: {daftar}.", { daftar: DAFTAR_PENDEK }],
  ["Ya: {daftar}. {lanjutan}", "Yes: {daftar}. {lanjutan}", { daftar: DAFTAR_PENDEK, lanjutan: TEKS }],
  ["Tidak yakin: {daftar}.", "Not sure: {daftar}.", { daftar: DAFTAR_PENDEK }],
  ["Tidak yakin: {daftar}. {lanjutan}", "Not sure: {daftar}. {lanjutan}", { daftar: DAFTAR_PENDEK, lanjutan: TEKS }],
  ["Laporan dibuat. Usulan tingkat {tingkat} dari penilaian awal pelapor. Kepala Sekolah diberi tahu otomatis.",
    "Report created. Suggested level {tingkat} from the reporter's first check. The Principal was notified automatically.", { tingkat: TEKS }],
  ["Laporan dibuat. Usulan tingkat {tingkat} dari penilaian awal pelapor.",
    "Report created. Suggested level {tingkat} from the reporter's first check.", { tingkat: TEKS }],
  ["{nama} menetapkan tingkat {tingkat}. Tanggapan pertama paling lambat {waktu}.",
    "{nama} set the level to {tingkat}. First response by {waktu}.", { tingkat: TEKS, waktu: TEKS }],
  ["{nama} menugaskan {pj} sebagai penanggung jawab utama, didukung {pendukung}. Tanggapan pertama paling lambat {waktu}.",
    "{nama} assigned {pj} as lead, supported by {pendukung}. First response by {waktu}.", { waktu: TEKS }],
  ["{nama} menugaskan {pj} sebagai penanggung jawab utama. Tanggapan pertama paling lambat {waktu}.",
    "{nama} assigned {pj} as lead. First response by {waktu}.", { waktu: TEKS }],
  ["Tanggapan pertama tercatat, {ketepatan}. {nama} sudah menemui anak, pelapor dikabari.",
    "First response recorded, {ketepatan}. {nama} has met the child and informed the reporter.", { ketepatan: KETEPATAN }],
  ["Masuk pemantauan. Cek ulang {tanggal}.", "Moved to watching. Recheck {tanggal}.", { tanggal: TEKS }],
  ["Kasus selesai: {hasil}.", "Case closed: {hasil}.", { hasil: TEKS }],
  ["Laporan masuk, tingkat ditetapkan, dan ditugaskan ke {nama}.", "Report received, level set, and assigned to {nama}.", {}],
  ["{nama} mencentang tanggapan pertama di checklist. Kasus masuk tahap Tangani.",
    "{nama} checked the first response on the checklist. The case moved to Handle.", {}],
  ["Tingkat {kode} ditetapkan {tingkat}. Berikutnya: bagi tugas.", "Level for {kode} set to {tingkat}. Next: assign tasks.", { tingkat: TEKS }],
  ["{kode} ditugaskan ke {nama}. Notifikasi aplikasi dan WhatsApp terkirim.", "{kode} assigned to {nama}. App and WhatsApp notices sent.", {}],
  ["Tanggapan pertama {kode} tercatat {waktu}, {ketepatan}. Rencana penanganan paling lambat {batas}.",
    "First response for {kode} recorded {waktu}, {ketepatan}. Response plan by {batas}.", { waktu: TEKS, ketepatan: KETEPATAN, batas: TEKS }],
  ["Jalankan minimal {n} langkah rencana penanganan dulu", "Run at least {n} response-plan steps first", { n: ANGKA }],
  ["{kode} masuk pemantauan. Pengingat cek ulang {tanggal} dikirim ke penanggung jawab.",
    "{kode} moved to watching. Recheck reminder {tanggal} sent to the person in charge.", { tanggal: TEKS }],
  ["{kode} ditugaskan ke {nama}. Notifikasi aplikasi terkirim.", "{kode} assigned to {nama}. App notice sent.", {}],
  ["{kode} masuk pemantauan. Cek ulang {tanggal}.", "{kode} moved to watching. Recheck {tanggal}.", { tanggal: TEKS }],
  ["Tindak lanjut baru untuk {nama}", "New follow-up for {nama}", {}],
  ["{n} butir checklist dari {nama} untuk {aspek}. Evaluasi {tanggal}.",
    "{n} checklist items from {nama} for {aspek}. Review {tanggal}.", { n: ANGKA, aspek: DAFTAR, tanggal: TEKS }],
  ["{n} butir dari {nama}. Evaluasi {tanggal}.", "{n} items from {nama}. Review {tanggal}.", { n: ANGKA, tanggal: TEKS }],
  ["Evaluasi bersama orang tua, disusun {siapa}", "Review with parents, prepared by {siapa}", { siapa: TEKS }],
  ["Ditetapkan {tanggal} oleh {nama}", "Set {tanggal} by {nama}", { tanggal: { jenis: "teks", cocok: "\\d.*?" } }],
  ["Ditetapkan {tanggal}", "Set {tanggal}", { tanggal: { jenis: "teks", cocok: "\\d.*" } }],
  ["{n} minggu lagi", "in {n} weeks", { n: ANGKA }],
  ["selesai {tanggal}", "done {tanggal}", { tanggal: { jenis: "teks", cocok: "\\d.*" } }],
  ["{kode} selesai. Pelapor sudah dikabari.", "{kode} closed. The reporter has been informed.", {}],
  ["{teman} menemani {anak} ({alasan}).", "{teman} accompanies {anak} ({alasan}).", { teman: NAMA, anak: NAMA, alasan: TEKS }],
  ["{teman} menemani {anak}.", "{teman} accompanies {anak}.", { teman: NAMA, anak: NAMA }],
  ["{teman} menemani {anak} ({alasan})", "{teman} accompanies {anak} ({alasan})", { teman: NAMA, anak: NAMA, alasan: TEKS }],
  ["{teman} menemani {anak}", "{teman} accompanies {anak}", { teman: NAMA, anak: NAMA }],
  ["{nama} jadi karaktermu.", "{nama} is now your character.", { nama: NAMA }],
  ["Screening HEART sudah diisi: +{n} keping.", "HEART Screening filled in: +{n} tokens.", { n: ANGKA }],
  ["Minggu {n}: warga sekolah ikut menyumbang keping. Misi baru sudah ada.",
    "Week {n}: the school community added tokens too. New missions are ready.", { n: ANGKA }],
  ["Naik ke level {n}.", "Reached level {n}.", { n: ANGKA }],
  ["Laporanmu sudah dibaca Guru BK. +{keping} keping, +{xp} XP.", "The counselor has read your report. +{keping} tokens, +{xp} XP.", { keping: ANGKA, xp: ANGKA }],
  ["Lencana baru: {nama}.", "New badge: {nama}.", { nama: TEKS }],
  ["Kabut di {tempat} hilang.", "The fog at the {tempat} is gone.", { tempat: TEKS }],
  ["Misi personal beres: +{keping} keping, +{xp} XP.", "Personal mission done: +{keping} tokens, +{xp} XP.", { keping: ANGKA, xp: ANGKA }],
  ["Semua misi personal minggu ini selesai: bonus +{keping} keping, +{xp} XP.",
    "All personal missions this week done: bonus +{keping} tokens, +{xp} XP.", { keping: ANGKA, xp: ANGKA }],
  ["{judul}: +{keping} keping, +{xp} XP.", "{judul}: +{keping} tokens, +{xp} XP.", { judul: TEKS, keping: ANGKA, xp: ANGKA }],
  ["Ruang kelas {kelas}", "Classroom {kelas}", { kelas: { cocok: "[A-Za-z0-9.]+" } }],
  ["Mulai {tanggal}", "From {tanggal}", { tanggal: TANGGAL }],
  ["Minggu {n}", "Week {n}", { n: ANGKA }],
  ["Tidak tampak atau jarang. {pernyataan}", "Not seen or rarely. {pernyataan}", { pernyataan: TEKS }],
  ["Kadang tampak. {pernyataan}", "Seen sometimes. {pernyataan}", { pernyataan: TEKS }],
  ["Cukup sering tampak. {pernyataan}", "Seen quite often. {pernyataan}", { pernyataan: TEKS }],
  ["1 menit", "1 minute", {}],
  ["{n} menit", "{n} minutes", { n: ANGKA }],
  ["1 hari", "1 day", {}],
  ["{n} hari", "{n} days", { n: ANGKA }],
  ["{j} j {m} m", "{j} h {m} m", { j: ANGKA, m: ANGKA }],
  ["1 jam", "1 hour", {}],
  ["{n} jam", "{n} hours", { n: ANGKA }],
];

/** Kata yang diganti di dalam tanggal singkat, mis. "Rab 11 Nov" atau "hari ini 10.15". */
export const KATA_TANGGAL = {
  Senin: "Monday", Selasa: "Tuesday", Rabu: "Wednesday", Kamis: "Thursday", Jumat: "Friday", Sabtu: "Saturday", Minggu: "Sunday",
  Sen: "Mon", Sel: "Tue", Rab: "Wed", Kam: "Thu", Jum: "Fri", Sab: "Sat", Min: "Sun",
  Jan: "Jan", Feb: "Feb", Mar: "Mar", Apr: "Apr", Mei: "May", Jun: "Jun", Jul: "Jul", Agu: "Aug", Sep: "Sep", Okt: "Oct", Nov: "Nov", Des: "Dec",
  "hari ini": "today", "tepat waktu": "on time", terlambat: "late",
};

export const KAMUS_POLA = Object.fromEntries(POLA.map(([id, en]) => [id, en]));

const aman = (teks) => teks.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Pola siap cocok: regex dari kalimat Indonesia asli, isian memakai nama isiannya. */
export const POLA_SIAP = POLA.map(([id, , aturan]) => {
  const sumber = id
    .split(/(\{\w+\})/)
    .map((p) => {
      const nama = p.match(/^\{(\w+)\}$/)?.[1];
      return nama ? `(?<${nama}>${aturan[nama]?.cocok ?? ".+"})` : aman(p);
    })
    .join("");
  return { id, regex: new RegExp(`^${sumber}$`, "u"), aturan };
});
