import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  BAB, SLIDE, inisialSekolah, judulSlide, nadaAman, nadaCerita, nadaGagal, nadaMarah, namaBerkas, siswa, slideBab,
} from "./dataSlide.js";
import { IKON_YAYASAN } from "./ikonYayasan.js";

const baca = (nama) => readFileSync(new URL(nama, import.meta.url), "utf8");

test("setiap slide punya bab di dock dan urutannya sama dengan nomor slide", () => {
  assert.equal(SLIDE.length, 11);
  assert.deepEqual(BAB.flatMap((b) => slideBab(b.id).map((s) => s.nomor)), SLIDE.map((_, i) => i));
});

test("judul slide pertama menyebut kelas yang dipilih", () => {
  assert.equal(judulSlide(SLIDE[0], "7A"), "Ringkasan Kondisi Kelas 7A");
  assert.equal(judulSlide(SLIDE[1], "7A"), "Hal yang Perlu Segera Ditindaklanjuti");
});

test("warna batang mengikuti panduan rumus", () => {
  assert.equal(nadaAman({ label: "Di sekolah", p: 24 }), "merah");
  assert.equal(nadaAman({ label: "Di sekolah", p: 25 }), "ungu");
  assert.equal(nadaAman({ label: "Di rumah", p: 4 }), "ungu");
  assert.equal(nadaCerita({ label: "Tidak cerita ke siapa pun", n: 2 }), "merah");
  assert.equal(nadaCerita({ label: "Guru BK", n: 0 }), "merah");
  assert.equal(nadaCerita({ label: "Guru BK", n: 1 }), "ungu");
  assert.equal(nadaMarah({ label: "Menghindar" }), "merah");
  assert.equal(nadaMarah({ label: "Tidak tahu" }), "ungu");
  assert.equal(nadaGagal({ label: "Butuh waktu untuk tenang" }), "hijau");
  assert.equal(nadaGagal({ label: "Menyalahkan orang lain" }), "merah");
});

test("jumlah siswa selalu ditulis dengan persennya", () => {
  assert.equal(siswa({ n: 8, p: 67, dari: 12 }), "8 siswa (67%)");
});

test("lencana sekolah memakai dua huruf tanpa jenis sekolah", () => {
  assert.equal(inisialSekolah("SMA Islam Cahaya Pagi Bukit"), "CB");
  assert.equal(inisialSekolah("SMP Harapan"), "HA");
  assert.equal(inisialSekolah("SMA Negeri"), "SN");
  assert.equal(inisialSekolah(""), "?");
});

test("nama berkas PPT aman untuk Windows", () => {
  assert.equal(
    namaBerkas("SMA Cahaya", "X.1", "Semester 1 · 2026/2027"),
    "Laporan SMA Cahaya Kelas X.1 Semester 1 2026-2027.pptx",
  );
});

test("semua ikon yang dipakai slide dan dock tersedia", () => {
  const kode = ["Slide.jsx", "LaporanYayasan.jsx"].map(baca).join("\n");
  const dipakai = [...kode.matchAll(/(?:ikon|nama)="([a-z_]+)"/g)].map((m) => m[1]);
  assert.ok(dipakai.length > 15);
  for (const ikon of [...dipakai, ...BAB.map((b) => b.ikon)]) assert.ok(IKON_YAYASAN[ikon], ikon);
});
