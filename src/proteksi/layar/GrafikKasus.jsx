import { ALUR } from "../bersama/alur";
import { BatangTumpuk, Donat, Legenda } from "../bersama/Grafik";
import { WARNA_TINGKAT } from "../bersama/grafikAlat";
import { tr } from "../i18n/bahasa.js";

const URUT_TINGKAT = ["Darurat", "Tinggi", "Sedang", "Rendah"];
const TAHAP_AKTIF = ALUR.kejadian.langkah.filter((l) => l.id !== "lapor");

/**
 * Dua grafik kasus aktif: donat per tingkat dan batang per langkah alur kejadian (panjang sebanding
 * antarlangkah, warna menurut tingkat). `daftar` = kasus (bentuk KASUS_AWAL di kasusData.js); kasus
 * selesai tidak dihitung. `onTahap(id)` opsional membuat baris bisa diklik (layar Kasus menyaring).
 */
function tingkatHitung(c) {
  return c.tingkat || c.tingkatUsulan || null;
}

export default function GrafikKasus({ daftar, onTahap, terpilih }) {
  const aktif = daftar.filter((c) => c.tahap !== "selesai");
  const dataTingkat = URUT_TINGKAT.map((t) => ({
    id: t,
    label: tr(t),
    nilai: aktif.filter((c) => tingkatHitung(c) === t).length,
    warna: WARNA_TINGKAT[t],
  }));
  const baris = TAHAP_AKTIF.map((l) => {
    const bagian = URUT_TINGKAT.map((t) => ({
      id: t,
      label: tr(t),
      nilai: aktif.filter((c) => c.tahap === l.id && tingkatHitung(c) === t).length,
      warna: WARNA_TINGKAT[t],
    }));
    return { id: l.id, label: tr(l.label), kanan: tr("{n} kasus", { n: bagian.reduce((n, x) => n + x.nilai, 0) }), bagian };
  });
  const maks = Math.max(1, ...baris.map((b) => b.bagian.reduce((n, x) => n + x.nilai, 0)));
  return (
    <div className="gkasusbungkus">
      <div className="gkasus">
        <div className="gkasusdonat">
          <Donat
            data={dataTingkat}
            sub={tr("kasus aktif")}
            ukuran={124}
            tebal={15}
            label={tr("{n} kasus aktif per tingkat", { n: aktif.length })}
          />
          <Legenda data={dataTingkat} kolom />
        </div>
        <div className="gkasuskolom">
          <BatangTumpuk baris={baris} ringkas maks={maks} onPilih={onTahap} terpilih={terpilih} />
        </div>
      </div>
    </div>
  );
}
