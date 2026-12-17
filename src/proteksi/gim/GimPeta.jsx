import { Ikon } from "../komponen";
import { Bayangan, GambarTempat, GedungKecil, Kabut, Penjaga, Perisai, PerisaiSekolah } from "./GambarGim";
import { JALUR, SEKOLAH_SEKITAR, UJUNG } from "./gimData";
import {
  dunia,
  kemajuan,
  namaTingkat,
  profilDari,
  ringkasKarakter,
  ringkasKawasan,
  ringkasSekolah,
  tempatBerikutnya,
  tempatUntuk,
  tingkatTempat,
  urutanTempat,
} from "./gimAturan";
import { tr } from "../i18n/bahasa.js";

/**
 * Peta satu sekolah dari atas (kanvas 360 x 640): delapan tempat rawan perundungan dihubungkan jalan
 * berkelok dari gerbang di bawah sampai Sekolah PROTEKSI di atas. Tempat yang belum berperisai
 * berkabut dan dihuni bayangan. Karakter pemain berdiri di tempat berkabut berikutnya, tujuan
 * kepingnya. Ruas jalan yang sudah dilewati berwarna emas.
 */
const L = 360;
const T = 640;

/** Jalan berkelok: kurva dengan garis singgung tegak di tiap titik. */
function jalan(titik) {
  return titik
    .map((b, i) => {
      if (i === 0) return `M${b.x} ${b.y}`;
      const a = titik[i - 1];
      const tengah = (a.y + b.y) / 2;
      return `C${a.x} ${tengah} ${b.x} ${tengah} ${b.x} ${b.y}`;
    })
    .join(" ");
}

const persenX = (x) => `${(x / L) * 100}%`;
const persenY = (y) => `${(y / T) * 100}%`;

export default function GimPeta({ state, pasangan, namaPasangan: namaPasanganProp, onTempat, onUjung }) {
  const urut = urutanTempat(state);
  const depan = tempatBerikutnya(state);
  const iDepan = depan ? urut.indexOf(depan) : urut.length;
  const r = ringkasSekolah(state);
  const k = ringkasKarakter(state);
  const semua = [...JALUR, UJUNG];
  const sudah = semua.slice(0, iDepan + 1);
  // Pasangan keluarga main di peta yang sama: avatarnya berdiri di sisi lain tempat tujuan.
  const kp = pasangan && pasangan.fase === "main" && pasangan.aktif === state.aktif ? ringkasKarakter(pasangan) : null;
  const namaPasangan =
    namaPasanganProp ||
    (pasangan?.profil === "ortu" ? tr("Ibu") : pasangan ? tr("Kirana") : "");

  return (
    <div className="gp-petasekolah" style={{ aspectRatio: `${L} / ${T}` }}>
      <svg viewBox={`0 0 ${L} ${T}`} className="gp-petadasar" aria-hidden="true">
        <rect width={L} height={T} fill="url(#gpr-rumput)" />
        <rect x="12" y="12" width={L - 24} height={T - 24} rx="16" fill="url(#gpr-tanah)" />
        {/* gedung beratap dan pohon dengan bayangan jatuh, supaya halaman terasa nyata dari atas */}
        {[
          [20, 24, 64, 40], [284, 236, 56, 36], [20, 296, 48, 36], [292, 520, 48, 64], [20, 540, 48, 64], [140, 340, 80, 28],
        ].map(([x, y, w, h], i) => (
          <g key={i}>
            <rect x={x + 5} y={y + 6} width={w} height={h} rx="6" fill="#000000" opacity="0.18" filter="url(#gpr-blur-lembut)" />
            <rect x={x} y={y} width={w} height={h} rx="6" fill="#efe6d6" />
            <rect x={x} y={y} width={w} height={h * 0.55} rx="6" fill="url(#gpr-atap)" />
            <rect x={x} y={y + h * 0.5} width={w} height="3" fill="#000000" opacity="0.12" />
          </g>
        ))}
        {[
          [316, 60], [330, 128], [24, 176], [40, 440], [326, 380], [160, 260], [190, 500], [300, 610],
        ].map(([x, y], i) => (
          <g key={i}>
            <ellipse cx={x + 4} cy={y + 6} rx="12" ry="8" fill="#000000" opacity="0.2" filter="url(#gpr-blur-lembut)" />
            <circle cx={x} cy={y} r="12" fill="url(#gpr-pohon)" />
          </g>
        ))}
        <path d={jalan(semua)} fill="none" stroke="#000000" strokeOpacity="0.12" strokeWidth="26" strokeLinecap="round" filter="url(#gpr-blur-lembut)" />
        <path d={jalan(semua)} fill="none" stroke="#d9cdb5" strokeWidth="22" strokeLinecap="round" />
        <path d={jalan(semua)} fill="none" stroke="#efe7d6" strokeWidth="16" strokeLinecap="round" />
        <path d={jalan(semua)} fill="none" stroke="var(--gp-kabut-tua)" strokeWidth="3" strokeDasharray="2 10" strokeLinecap="round" />
        {sudah.length > 1 && <path d={jalan(sudah)} fill="none" stroke="var(--gp-emas)" strokeWidth="6" strokeLinecap="round" className="gp-jalanemas" />}
        {/* pagar sekolah dan gerbang */}
        <rect x="12" y="620" width="152" height="8" rx="4" fill="#d9d2c4" />
        <rect x="236" y="620" width="112" height="8" rx="4" fill="#d9d2c4" />
      </svg>

      {urut.map((id, i) => {
        const p = JALUR[i];
        const t = tingkatTempat(state, id);
        const def = tempatUntuk(state, id);
        const kini = id === depan;
        const kiri = p.x < L / 2;
        return (
          <button
            key={id}
            type="button"
            className={`gp-simpul${t ? " terang" : ""}${kini ? " kini" : ""}${p.x < 150 ? " rapatkiri" : p.x > 210 ? " rapatkanan" : ""}`}
            style={{ left: persenX(p.x), top: persenY(p.y) }}
            onClick={() => onTempat(id)}
            aria-label={tr("{nama}, {tingkat}{kini}", { nama: tr(def.nama), tingkat: tr(namaTingkat(t)), kini: kini ? tr(", tujuan kepingmu") : "" })}
          >
            <span className="gp-simpulgambar">
              <GambarTempat id={id} terang={t >= 1} lebar={48} />
              {t === 0 && <Kabut tebal={0.85} />}
              {t === 0 && (
                <span className="gp-simpulbayangan">
                  <Bayangan id={def.bayangan} ukuran={18} kecil />
                </span>
              )}
              {t >= 1 && (
                <span className="gp-simpulperisai">
                  <Perisai tingkat={t} penjaga={def.penjaga} ukuran={20} />
                </span>
              )}
            </span>
            <span className="gp-simpullabel">
              <b>{tr(def.nama)}</b>
              <span>{kini ? tr("Kurang {n} keping", { n: kemajuan(state, id).sisa }) : t ? tr(namaTingkat(t).replace("Perisai ", "")) : tr("Berkabut")}</span>
            </span>
            {kini && k.penjaga && (
              <span className={`gp-pahlawan${kiri ? " kanan" : " kiri"}`} aria-hidden="true">
                <Penjaga id={k.penjaga.id} tingkat={k.wujud} ukuran={40} />
              </span>
            )}
            {kini && kp?.penjaga && (
              <span className={`gp-pahlawan pasangan${kiri ? " kanan" : " kiri"}`} aria-hidden="true">
                <Penjaga id={kp.penjaga.id} tingkat={kp.wujud} ukuran={34} />
                <i>{namaPasangan}</i>
              </span>
            )}
          </button>
        );
      })}

      <button
        type="button"
        className={`gp-simpul ujung${r.proteksi ? " terang" : ""}`}
        style={{ left: persenX(UJUNG.x), top: persenY(UJUNG.y) }}
        onClick={onUjung}
        aria-label={r.proteksi ? tr("Sekolah PROTEKSI sudah menyala. Lihat syaratnya") : tr("Sekolah PROTEKSI, {n} dari {m} tempat aman. Lihat syaratnya", { n: r.terang, m: r.total })}
      >
        <span className="gp-simpulgambar">
          <PerisaiSekolah skin={r.skin} bintang={r.bintang} ukuran={60} />
        </span>
        <span className="gp-simpullabel">
          <b>{tr("Sekolah PROTEKSI")}</b>
          <span>{r.skin === "keluarga" ? tr("Skin keluarga") : r.proteksi ? tr("Sudah menyala") : r.semuaTerang ? tr("Siswa {n}% dari 80%", { n: Math.floor((r.warga?.siswa || 0) * 100) }) : tr("{n} dari {m} aman", { n: r.terang, m: r.total })}</span>
        </span>
      </button>
    </div>
  );
}

/** Daftar sekolah di kawasan pemain. Sekolah sekitar bisa dibantu setelah sekolah sendiri menyala. */
export function GimKawasan({ state, kata, onBantu, onPulang }) {
  const d = dunia(state);
  const p = profilDari(state);
  const kita = ringkasSekolah(state, "kita");
  const kw = ringkasKawasan(state);
  const ortu = p.id === "ortu";
  const daftar = [{ id: "kita" }, ...SEKOLAH_SEKITAR];
  const tagKita = kata?.tagSekolah || (ortu ? tr("Sekolah Kirana") : tr("Sekolahmu"));
  const kunci = kata?.kawasanKunci || (ortu ? tr("Terbuka setelah sekolah Kirana jadi Sekolah PROTEKSI.") : tr("Terbuka setelah sekolahmu jadi Sekolah PROTEKSI."));
  const pulang = kata?.pulangSekolah || (ortu ? tr("Kembali ke sekolah Kirana") : tr("Kembali ke sekolahmu"));

  return (
    <div className="gp-isi">
      <section className="gp-hero kecil" aria-label={tr("Kawasan")}>
        <span className="gp-ikonpeta" aria-hidden="true">
          <Ikon nama="peta" size={22} />
        </span>
        <div className="gp-heroteks">
          <b className="gp-herojudul">{d.kawasan}</b>
          <span>{tr("{n} dari {m} sekolah jadi Sekolah PROTEKSI", { n: kw.proteksi, m: kw.total })}</span>
          <span className="gp-bar kecil" aria-hidden="true">
            <span style={{ width: `${(kw.proteksi / kw.total) * 100}%` }} />
          </span>
        </div>
      </section>
      {!kita.proteksi && (
        <p className="gp-kunciinfo">
          <Ikon nama="gembok" size={16} />
          {kunci}
        </p>
      )}
      <ul className="gp-sekolahlist">
        {daftar.map((s) => {
          const rs = ringkasSekolah(state, s.id);
          const aktif = state.aktif === s.id;
          const bisa = s.id !== "kita" && kita.proteksi && !rs.proteksi && !aktif;
          return (
            <li key={s.id} className={`gp-sekolah${rs.proteksi ? " terang" : ""}${aktif ? " aktif" : ""}`}>
              <span className="gp-sekolahgambar">
                <GedungKecil id={s.id} tingkat={rs.proteksi ? 1 : 0} lebar={56} />
                {!rs.proteksi && <Kabut tebal={0.85} />}
                {rs.proteksi && (
                  <span className="gp-simpulperisai">
                    <Perisai tingkat={2} bintang={rs.bintang} ukuran={20} />
                  </span>
                )}
              </span>
              <span className="gp-teks">
                <b>{d.sekolah[s.id]}</b>
                <span>{rs.proteksi ? tr("Sekolah PROTEKSI") : tr("{n} dari {m} tempat aman", { n: rs.terang, m: rs.total })}</span>
                <span className="gp-bar kecil" aria-hidden="true">
                  <span style={{ width: `${(rs.terang / rs.total) * 100}%` }} />
                </span>
              </span>
              {s.id === "kita" && <span className="gp-tag">{tagKita}</span>}
              {s.id !== "kita" && aktif && <span className="gp-tag ungu">{tr("Dibantu")}</span>}
              {bisa && (
                <button type="button" className="gp-tombol kecil" onClick={() => onBantu(s.id)}>
                  {tr("Bantu")}
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {state.aktif !== "kita" && (
        <button type="button" className="gp-tombol lembut" onClick={onPulang}>
          {pulang}
        </button>
      )}
      <p className="gp-ket">{ortu ? tr("Nama sekolah di gim ini fiksi, dibuat dari daerah yang Ibu pilih.") : tr("Nama sekolah di gim ini fiksi, dibuat dari daerah yang kamu pilih.")}</p>
    </div>
  );
}
