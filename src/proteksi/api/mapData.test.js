import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { LAPORAN_RAKA } from "../bersama/heart.js";
import {
  indikatorRemaja,
  labelRubrikSingkat,
  mapHeartAnakDariApi,
  mapHasilRemajaDariApi,
  mapInstrumenKeScreening,
  mapKasusDariApi,
  mapLaporanDariApi,
  mapLaporanKeluargaDariApi,
  saranAspekDariInstrumen,
  statusAspekDariLaporan,
  teksCobaRemaja,
} from "./mapData.js";

describe("mapKasusDariApi", () => {
  it("memetakan kode, tahap, dan riwayat detail", () => {
    const k = mapKasusDariApi({
      id: 9,
      kode: "KS-020",
      kode_lacak: "LA-ABC123",
      tahap: "triage",
      tingkat: null,
      tingkat_usulan: "Sedang",
      kanal: "lapor_aman",
      topik: "Diganggu di kantin",
      lokasi: "Kantin",
      uraian: "Cerita singkat.",
      siswa: { id: 1, nama: "Raka Pratama", kelas: "2B" },
      pelapor: { nama: "Ibu Dewi", peran: "OrangTua", anonim: false },
      pj: null,
      created_at: "2026-12-08T08:30:00+07:00",
      riwayat: [{ at: "2026-12-08T08:30:00+07:00", judul: "Lapor Aman masuk", isi: "Diganggu di kantin" }],
      cek_awal: { jawaban: [0, 1, 0, 0, 0, 0] },
    });
    assert.equal(k.id, "KS-020");
    assert.equal(k.apiId, 9);
    assert.equal(k.dariApi, true);
    assert.equal(k.detailDimuat, true);
    assert.equal(k.uraian, "Cerita singkat.");
    assert.equal(k.jawaban[1], 1);
    assert.equal(k.riwayat.length, 1);
  });

  it("membawa waktu tanggapan, cek ulang, dan selesai dari server", () => {
    const k = mapKasusDariApi({
      id: 3,
      kode: "KS-003",
      tahap: "pantau",
      tingkat: "Tinggi",
      created_at: "2026-12-08T08:30:00+07:00",
      respon_at: "2026-12-08T09:10:00+07:00",
      pantau_at: "2026-12-09T10:00:00+07:00",
      selesai_at: null,
    });
    assert.equal(k.tRespon - k.masuk, 40);
    assert.match(k.tinjauLabel, /16 Des/);
    assert.equal(mapKasusDariApi({ id: 4, tahap: "tangani", created_at: "2026-12-08T08:30:00+07:00" }).tRespon, null);
  });

  it("kasus terlapor staf tampil sebagai baris terkunci", () => {
    const k = mapKasusDariApi({ id: 5, kode: "KS-005", tahap: "tugas", tingkat: "Darurat", terbatas: true, created_at: "2026-12-08T08:30:00+07:00" });
    assert.equal(k.terbatas, true);
    assert.equal(k.judul, "Kasus akses terbatas");
    assert.equal(k.anakSingkat, "Akses terbatas");
    assert.equal(k.tugas, null);
  });

  it("tanpa uraian menandai detail belum dimuat", () => {
    const k = mapKasusDariApi({
      id: 1,
      kode: "KS-001",
      tahap: "tugas",
      topik: "Tes",
      siswa: { nama: "A", kelas: "1A" },
      pelapor: { anonim: true },
      created_at: null,
    });
    assert.equal(k.detailDimuat, false);
    assert.match(k.uraian, /Memuat/);
  });

  it("tanpa cek_awal memakai jawaban dari tingkat_usulan", () => {
    const k = mapKasusDariApi({
      id: 2,
      kode: "KS-002",
      tahap: "triage",
      tingkat_usulan: "Tinggi",
      topik: "Diejek",
      siswa: { nama: "B", kelas: "2B" },
      pelapor: { anonim: false, nama: "Ibu" },
      uraian: "Cerita.",
      created_at: "2026-12-08T08:30:00+07:00",
    });
    assert.deepEqual(k.jawaban, [0, 0, 2, 0, 0, 0]);
    assert.equal(k.tingkatUsulan, "Tinggi");
  });
});

describe("mapLaporanDariApi", () => {
  it("overlay skor dan status, jaga indikator cadangan", () => {
    const L = mapLaporanDariApi(
      {
        id: 3,
        periode: "2026-1",
        diisi_at: "2026-03-15T08:00:00+07:00",
        status_ringkas: "perhatian",
        arti_ringkas: "Terindikasi perlu dipantau.",
        siswa: { nama: "Raka Pratama", kelas: "2B" },
        aspek: [
          { kode: "H", skor: 2, status: "baik" },
          { kode: "E", skor: 7, status: "waspada" },
          { kode: "A", skor: 1, status: "baik" },
          { kode: "R", skor: 5, status: "perhatian" },
          { kode: "T", skor: 2, status: "baik" },
        ],
      },
      LAPORAN_RAKA,
    );
    assert.equal(L.dariApi, true);
    assert.equal(L.status, "perhatian");
    assert.equal(L.aspek.emosional.skor, 7);
    assert.equal(L.aspek.emosional.status, "waspada");
    assert.ok(L.aspek.emosional.indikator.length >= 5);
    assert.equal(statusAspekDariLaporan(L).emosional, "waspada");
    assert.equal(L.tanggal, "15 Mar 2026");
    assert.equal(L.periode, "2026-1");
  });
});

describe("mapHeartAnakDariApi", () => {
  it("mengisi peta heart per kode", () => {
    const a = mapHeartAnakDariApi({
      id: 1,
      status_ringkas: "waspada",
      siswa: { nama: "Budi", kelas: "3A" },
      aspek: [{ kode: "R", status: "waspada" }],
    });
    assert.equal(a.heart.relasi, "waspada");
    assert.equal(a.status, "waspada");
    assert.equal(a.dariApi, true);
    assert.equal(a.apiId, 1);
    assert.equal(a.kode, null);
  });
});

describe("mapInstrumenKeScreening", () => {
  it("menyusun butir form dengan tiga opsi skor", () => {
    const butir = mapInstrumenKeScreening([
      {
        id: 11,
        aspek: "e",
        nomor: 1,
        pernyataan: "Anak tampak cemas.",
        skor: [
          { skor: 0, rubrik: "Tidak Benar (tidak pernah)", pembuka: "A", tindak_lanjut: ["1"] },
          { skor: 1, rubrik: "Agak Benar (kadang)", pembuka: "B", tindak_lanjut: ["2"] },
          { skor: 2, rubrik: "Benar (sering)", pembuka: "C", tindak_lanjut: ["3"] },
        ],
      },
    ]);
    assert.equal(butir.length, 1);
    assert.equal(butir[0].aspek, "emosional");
    assert.equal(butir[0].opsi.length, 3);
    assert.equal(labelRubrikSingkat("Tidak Benar (x)"), "Tidak Benar");
    const saran = saranAspekDariInstrumen(
      [
        {
          aspek: "e",
          skor: [{ skor: 2, pembuka: "Perlu dampingan.", tindak_lanjut: ["Tahap 1: Amati"] }],
        },
      ],
      "emosional",
      "waspada",
    );
    assert.equal(saran.pembuka, "Perlu dampingan.");
    assert.equal(saran.tindak_lanjut.length, 1);
  });
});

describe("mapLaporanKeluargaDariApi", () => {
  it("selalu punya sla dan tahap untuk Laporanku", () => {
    const l = mapLaporanKeluargaDariApi({
      id: 12,
      kode: "KS-021",
      kode_lacak: "LA-ZZ99",
      tahap: "triage",
      tingkat: null,
      tingkat_usulan: "Tinggi",
      topik: "Didorong di tangga",
      created_at: "2026-12-10T10:00:00+07:00",
      pj: { id: 3, nama: "Bu Laras" },
    });
    assert.equal(l.kode, "LA-ZZ99");
    assert.equal(l.tahap, "triage");
    assert.equal(l.tingkat, "Tinggi");
    assert.ok(l.sla?.judul);
    assert.match(l.sla.judul, /4 jam/);
    assert.equal(l.penangan[0].nama, "Bu Laras");
    assert.ok(l.langkah.lapor);
  });
});

describe("langkah di laporan orang tua", () => {
  it("memakai langkah dari server, bukan instrumen usia lain", () => {
    const langkah = { pembuka: "Dari jawaban Ananda sendiri.", tindak_lanjut: ["Tahap 1: Ajak ngobrol."] };
    const l = mapLaporanDariApi({ id: 4, aspek: [{ kode: "H", skor: 6, status: "perhatian", langkah }, { kode: "E", skor: 1, status: "baik" }] });
    assert.deepEqual(l.aspek.hiperaktivitas.langkah, langkah);
    assert.equal(l.aspek.emosional.langkah, null);
  });
});

describe("mapHasilRemajaDariApi", () => {
  it("menyimpan saran remaja saat skor overlay", () => {
    const cadangan = {
      ringkas: "Cadangan.",
      aspek: {
        emosional: { skor: 6, status: "perhatian", arti: "A", indikator: [], coba: ["satu"] },
        hiperaktivitas: { skor: 2, status: "baik", arti: "B", indikator: [], pertahanin: "jaga" },
        agresi: { skor: 1, status: "baik", arti: "C", indikator: [] },
        relasi: { skor: 4, status: "perhatian", arti: "D", indikator: [] },
        tolong: { skor: 2, status: "baik", arti: "E", indikator: [] },
      },
    };
    const h = mapHasilRemajaDariApi(
      { id: 2, aspek: [{ kode: "E", skor: 8, status: "waspada", arti: "Baru" }] },
      cadangan,
    );
    assert.equal(h.aspek.emosional.skor, 8);
    assert.equal(h.aspek.emosional.status, "waspada");
    assert.deepEqual(h.aspek.emosional.coba, ["satu"]);
    assert.equal(h.aspek.emosional.langkah, null);
  });

  it("membawa langkah dari jawaban siswa sendiri", () => {
    const langkah = { pembuka: "Dari jawabanmu, kamu tenang.", tindak_lanjut: ["Tahap 1: Lanjutkan."] };
    const h = mapHasilRemajaDariApi(
      { id: 3, aspek: [{ kode: "H", skor: 2, status: "baik", langkah }] },
      { aspek: { hiperaktivitas: { skor: 0, status: "baik" } } },
      { proseCadangan: false },
    );
    assert.deepEqual(h.aspek.hiperaktivitas.langkah, langkah);
  });
});

describe("indikatorRemaja", () => {
  it("data contoh [status, teks] memakai nama indikator dari HEART", () => {
    const r = indikatorRemaja([["baik", "Bisa tenang."]], ["Tenang"], "perhatian");
    assert.deepEqual(r, [{ nama: "Tenang", status: "baik", teks: "Bisa tenang." }]);
  });

  it("data API berupa objek tidak membuat lembar rincian crash", () => {
    const r = indikatorRemaja(
      [{ pernyataan: "Saya mudah cemas.", status: "waspada", deskripsi: "Cukup sering cemas.", heart_item_id: 56 }, null],
      ["Kecemasan"],
      "perhatian",
    );
    assert.deepEqual(r, [{ nama: "Saya mudah cemas.", status: "waspada", teks: "Cukup sering cemas." }]);
  });
});

describe("teksCobaRemaja", () => {
  it("menerima teks maupun objek saran", () => {
    assert.deepEqual(teksCobaRemaja(["Tarik napas.", { lakukan: "Cerita ke teman." }, {}]), ["Tarik napas.", "Cerita ke teman."]);
  });
});
