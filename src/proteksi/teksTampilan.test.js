// Teks layar tidak menyebut "server": pengguna tidak perlu tahu di mana data disimpan.
// Komentar dan nama variabel (dariServer, batasServer) tidak ikut diperiksa.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const AKAR = dirname(fileURLToPath(import.meta.url));

function berkasSumber(dir) {
  return readdirSync(dir).flatMap((nama) => {
    const p = join(dir, nama);
    if (statSync(p).isDirectory()) return berkasSumber(p);
    return /\.(jsx?|mjs)$/.test(nama) && !nama.endsWith(".test.js") ? [p] : [];
  });
}

test("teks layar tidak memakai kata server", () => {
  const temuan = [];
  for (const p of berkasSumber(AKAR)) {
    readFileSync(p, "utf8")
      .split(/\r?\n/)
      .forEach((baris, i) => {
        const isi = baris.trim();
        if (/^(\/\/|\/\*|\*|\{\/\*)/.test(isi)) return;
        if (/\bserver\b/i.test(isi)) temuan.push(`${p.slice(AKAR.length)}:${i + 1}: ${isi}`);
      });
  }
  assert.deepEqual(temuan, []);
});
