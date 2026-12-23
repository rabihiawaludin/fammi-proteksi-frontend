import { useState } from "react";
import { useProteksi } from "../konteks";
import { Ikon, KepalaLaci, Laci, Segmen } from "../komponen";
import { inisial } from "../alat";
import { HurufHeart, PilStatus } from "../bersama/HeartKecil";
import { HEART, RINGKAS_SEKOLAH } from "../bersama/heart";
import { BELUM_BUDDY_2B, BUDDY_2B } from "../bersama/dukungan";
import { PEMILIK, checklistAnak } from "../bersama/tindakLanjut";
import FormTindakLanjut from "../bersama/FormTindakLanjut";
import { ORANG } from "../layarProteksi";
import {
  ASPEK_TERATAS,
  BUTIR_HEART,
  EVALUASI,
  HASIL_KELAS,
  JAWABAN_HEART,
  JAWABAN_KEAMANAN,
  KELAS,
  KELAS_WALAS_BELUM,
  PENDUKUNG,
  PERTANYAAN_KEAMANAN,
  SUB_FORMULIR,
  TOTAL,
  VERSI,
  WALI,
  aspekMenonjol,
  bacaHeart,
  usulanAnak,
} from "./skriningData";
import { tr } from "../i18n/bahasa.js";

/**
 * Laci layar Skrining HEART. Halaman utama hanya memuat yang mendesak dan ringkasan; rinciannya di
 * sini:
 *   LaciKemajuan       pengisian formulir per kelas, plus tombol pengingat
 *   LaciSebaran        hasil per aspek HEART dan per kelas
 *   LaciDaftar         daftar lengkap anak (Waspada, Perlu Perhatian, tanda bahaya)
 *   LaciFormulir       isi formulir versi orang tua dan wali kelas
 *   LaciTindakLanjut   Guru BK menyusun tindak lanjut anak Waspada
 *   LaciRingkasan      ringkasan satu anak (selain Raka, yang punya laporan lengkap)
 * BarisAnak dipakai bersama daftar di halaman utama dan di LaciDaftar.
 */

const persen = (n, dari) => `${Math.round((n / dari) * 100)}%`;

/** "Wali kelas · Pak Fajar", "Guru BK · Bu Laras", "Orang tua", "Guru piket · Pak Joko". */
function labelPemilik(oleh, wali, netral = false) {
  const p = PEMILIK[oleh] || { label: "Sekolah" };
  // Data sekolah: hanya wali kelas yang diketahui namanya, petugas lain cukup perannya.
  const orang = oleh === "walas" ? wali : oleh === "ortu" || netral ? null : p.orang;
  return orang ? `${tr(p.label)} · ${orang}` : tr(p.label);
}

/** Ubin ikon di kepala laci. */
function UbinLaci({ ikon }) {
  return (
    <div className="tile p">
      <Ikon nama={ikon} size={20} />
    </div>
  );
}

/** Avatar inisial di kepala laci anak. */
function AvatarAnak({ nama }) {
  return (
    <span className="av avbesar" aria-hidden="true">
      {inisial(nama)}
    </span>
  );
}

/** Aspek yang tidak Baik, dipisah koma; yang Waspada ditebalkan. */
export function AspekMenonjol({ kode }) {
  return aspekMenonjol(kode).map((x, i) => (
    <span key={x.aspek.id}>
      {i > 0 ? ", " : ""}
      {x.status === "waspada" ? <b>{tr(x.aspek.nama)}</b> : tr(x.aspek.nama)}
    </span>
  ));
}

/**
 * Satu baris anak: nama dan kelas, keterangan, lalu satu tombol. `r` = { nama, kelas, heart, ket,
 * status, aksi }. `ringkas` (halaman utama) tanpa huruf HEART dan baris status. Tombolnya tetap
 * elemen yang sama saat labelnya berganti, supaya laci bisa mengembalikan fokus ke baris itu.
 */
export function BarisAnak({ r, ringkas = false }) {
  return (
    <li className={`anak${ringkas ? " ringkas" : ""}`}>
      <span className="av" aria-hidden="true">
        {inisial(r.nama)}
      </span>
      <span className="anaknama">
        <b>{r.nama}</b>
        <span className="mut">{` · ${r.kelas}`}</span>
      </span>
      <span className="anakket">
        {!ringkas && r.heart ? <HurufHeart heart={bacaHeart(r.heart)} /> : null}
        <span>{tr(r.ket)}</span>
      </span>
      {!ringkas && r.status ? <span className="anakstatus">{tr(r.status)}</span> : null}
      <button
        type="button"
        className={`abtn anakaksi${r.aksi.utama ? " utama" : ""}`}
        aria-label={`${tr(r.aksi.label)} ${r.aksi.label2}`}
        aria-haspopup={r.aksi.dialog ? "dialog" : undefined}
        onClick={r.aksi.onClick}
      >
        {r.aksi.ikon ? <Ikon nama={r.aksi.ikon} size={16} /> : null}
        {tr(r.aksi.label)}
      </button>
    </li>
  );
}

// ── Kemajuan pengisian ──────────────────────────────────────────────────────────────────────────

/** Batang kecil + angka "n / dari". `label` hanya tampil di layar sempit, saat kepala tabel disembunyikan. */
function Progres({ nilai, dari, nada, label }) {
  return (
    <span className="pcell">
      <span className="hp" aria-hidden="true">
        {label}
      </span>
      <span className="prog" aria-hidden="true">
        <span className={`progf ${nada}`} style={{ width: persen(nilai, dari) }} />
      </span>
      <span className={nilai < dari && nada === "warn" ? "o" : undefined}>{`${nilai} / ${dari}`}</span>
    </span>
  );
}

/**
 * Pengisian formulir per kelas. Status pengingat dipegang layar (`diingatkan` per kelas,
 * `semuaDiingatkan`, `walasDiingatkan`), jadi tetap sama saat laci ditutup lalu dibuka lagi.
 */
export function LaciKemajuan({
  diingatkan,
  semuaDiingatkan,
  walasDiingatkan,
  onIngatkanSemua,
  onIngatkanKelas,
  onIngatkanWalas,
  onTutup,
  total = TOTAL,
  kelas = KELAS,
  bisaIngatkan = true,
}) {
  const kelasBelum = kelas.filter((k) => (k.walas ?? k.terpetakan ?? 0) < k.anak);
  return (
    <Laci label={tr("Kemajuan screening per kelas")} labelTutup={tr("Tutup kemajuan screening")} onTutup={onTutup}>
      <KepalaLaci
        awal={<UbinLaci ikon="baris" />}
        judul={tr("Kemajuan screening")}
        sub={tr("Jumlah anak yang sudah ikut screening per kelas")}
        onTutup={onTutup}
      />
      <div className="ringkas2">
        <div className="rblok">
          <span className="rtop">
            <span className="rlabel">{tr("Formulir wali kelas")}</span>
            <span className="rnilai">
              {total.walas}
              <small>{tr(" dari {n}", { n: total.anak })}</small>
            </span>
          </span>
          <span className="rbar" aria-hidden="true">
            <span className="pu" style={{ width: persen(total.walas, Math.max(1, total.anak)) }} />
          </span>
          {!bisaIngatkan ? null : walasDiingatkan ? (
            <span className="rsub">{tr("Pengingat terkirim")}</span>
          ) : (
            <button type="button" className="abtn kecil" onClick={onIngatkanWalas}>
              <Ikon nama="kirim" size={14} />
              {tr("Ingatkan {n} wali kelas", { n: kelasBelum.length || KELAS_WALAS_BELUM.length })}
            </button>
          )}
        </div>
        <div className="rblok">
          <span className="rtop">
            <span className="rlabel">{tr("Formulir orang tua")}</span>
            <span className="rnilai">
              {total.ortu}
              <small>{tr(" dari {n}", { n: total.anak })}</small>
            </span>
          </span>
          <span className="rbar" aria-hidden="true">
            <span className="or" style={{ width: persen(total.ortu, Math.max(1, total.anak)) }} />
          </span>
          {!bisaIngatkan ? null : semuaDiingatkan ? (
            <span className="rsub">{tr("Pengingat terkirim")}</span>
          ) : (
            <button type="button" className="abtn kecil" onClick={onIngatkanSemua}>
              <Ikon nama="kirim" size={14} />
              {tr("Ingatkan {n} orang tua", { n: total.belumOrtu })}
            </button>
          )}
        </div>
      </div>

      <div className="tbox">
        <table className="tbl tumpukp">
          <thead>
            <tr>
              <th>{tr("Kelas")}</th>
              <th>{tr("Wali kelas")}</th>
              <th>{tr("Orang tua")}</th>
              {bisaIngatkan && (
                <th>
                  <span className="sr">{tr("Pengingat orang tua")}</span>
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {kelas.map((k) => {
              const walas = k.walas ?? k.terpetakan ?? 0;
              const ortu = k.ortu ?? k.terpetakan ?? 0;
              const belum = Math.max(0, k.anak - ortu);
              return (
                <tr key={k.kelas}>
                  <td>
                    <span className="kls">
                      <b>{k.kelas}</b>
                      <span className="mut">{k.wali}</span>
                    </span>
                  </td>
                  <td>
                    <Progres nilai={walas} dari={k.anak} nada={walas < k.anak ? "warn" : "ok"} label={tr("Wali kelas")} />
                  </td>
                  <td>
                    <Progres nilai={ortu} dari={k.anak} nada={k.anak && ortu / k.anak < 0.85 ? "warn" : "mid"} label={tr("Orang tua")} />
                  </td>
                  {bisaIngatkan && <td>
                    {diingatkan[k.kelas] || semuaDiingatkan ? (
                      <span className="pill sm ok">{tr("Terkirim")}</span>
                    ) : (
                      <button
                        type="button"
                        className="abtn kecil"
                        aria-label={`Kirim pengingat WhatsApp ke ${belum} orang tua kelas ${k.kelas}`}
                        onClick={() => onIngatkanKelas(k)}
                      >
                        {`Ingatkan ${belum}`}
                      </button>
                    )}
                  </td>}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="dfoot">{tr("Anak terhitung sudah ikut screening begitu formulir wali kelasnya masuk.")}</p>
    </Laci>
  );
}

// ── Sebaran hasil ───────────────────────────────────────────────────────────────────────────────

const TAB_SEBARAN = [
  { id: "aspek", label: "Per aspek" },
  { id: "kelas", label: "Per kelas" },
];

/** Sebaran hasil: batang per aspek HEART, atau tabel jumlah anak per kelas dan aspek. */
export function LaciSebaran({
  onTutup,
  ringkas = RINGKAS_SEKOLAH,
  teratas = ASPEK_TERATAS,
  perKelas = HASIL_KELAS,
  belumLengkap = KELAS_WALAS_BELUM,
}) {
  const [tab, setTab] = useState("aspek");
  return (
    <Laci label={tr("Sebaran hasil screening")} labelTutup={tr("Tutup sebaran hasil")} onTutup={onTutup}>
      <KepalaLaci
        awal={<UbinLaci ikon="hati" />}
        judul={tr("Sebaran hasil")}
        sub={tr("{n} anak sudah ikut screening", { n: ringkas.terpetakan })}
        onTutup={onTutup}
      />
      <Segmen label={tr("Tampilan sebaran")} pilihan={TAB_SEBARAN} nilai={tab} onPilih={setTab} className="fseg" />

      {tab === "aspek" ? (
        <>
          <span className="legenda" aria-hidden="true">
            <span>
              <i className="lg ok" />
              {tr("Aman")}
            </span>
            <span>
              <i className="lg warn" />
              {tr("Perlu Diperhatikan")}
            </span>
            <span>
              <i className="lg bad" />
              {tr("Perlu Perhatian Lebih")}
            </span>
          </span>
          <ul className="asplist">
            {HEART.map((a) => {
              const x = ringkas.perAspek?.[a.id] || { baik: 0, perhatian: 0, waspada: 0 };
              const jumlah = x.baik + x.perhatian + x.waspada;
              return (
                <li key={a.id} className="asprow">
                  <span className="akode" aria-hidden="true">
                    {a.kode}
                  </span>
                  <span className="anama">{tr(a.nama)}</span>
                  <span
                    className="abar"
                    role="img"
                    aria-label={tr("{aspek}: {baik} Aman, {perhatian} Perlu Diperhatikan, {waspada} Perlu Perhatian Lebih", { aspek: tr(a.nama), baik: x.baik, perhatian: x.perhatian, waspada: x.waspada })}
                  >
                    {["baik", "perhatian", "waspada"].map((s, i) =>
                      x[s] > 0 ? (
                        <span key={s} className={["ok", "warn", "bad"][i]} style={{ width: persen(x[s], jumlah || 1) }} />
                      ) : null, )}
                  </span>
                  <span className="anums" aria-hidden="true">
                    <span className="anum ok">{x.baik}</span>
                    <span className="anum warn">{x.perhatian}</span>
                    <span className="anum bad">{x.waspada}</span>
                  </span>
                </li>
              );
            })}
          </ul>
          {teratas.length > 0 && (
            <p className="reco info">
              {tr("Terbanyak di {daftar}. Bisa jadi tema kelas kesadaran bulan ini.", {
                daftar: teratas.map((t) => tr("{aspek} ({n} anak)", { aspek: tr(t.aspek.nama), n: t.n })).join(tr(" dan ")),
              })}
            </p>
          )}
        </>
      ) : (
        <>
          <div className="tbox">
            <table className="tbl rapat">
              <thead>
                <tr>
                  <th>{tr("Kelas")}</th>
                  {HEART.map((a) => (
                    <th key={a.id} className="hth">
                      <span className="hk" title={tr(a.nama)}>
                        {a.kode}
                      </span>
                      <span className="sr">{tr(a.nama)}</span>
                    </th>
                  ))}
                  <th>{tr("Jumlah")}</th>
                </tr>
              </thead>
              <tbody>
                {perKelas.map((k) => (
                  <tr key={k.kelas}>
                    <td>
                      <b>{k.kelas}</b>
                    </td>
                    {k.perAspek.map((x) => (
                      <td key={x.aspek.id} className="hcel">
                        <span className={`hc l${Math.min(x.ditandai, 3)}`}>
                          {x.ditandai}
                          {x.waspada > 0 ? <span className="hcw" aria-hidden="true" /> : null}
                          <span className="sr">{tr(" anak, {a} Perlu Diperhatikan, {b} Perlu Perhatian Lebih", { a: x.ditandai - x.waspada, b: x.waspada })}</span>
                        </span>
                      </td>
                    ))}
                    <td>
                      <b>{k.jumlah}</b>
                      <span className="mut">
                        <span className="pisah"> · </span>
                        {tr("{n} Perlu Perhatian Lebih", { n: k.waspada })}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="dfoot">
            {belumLengkap.length
              ? tr("Angka: anak Perlu Diperhatikan atau Perlu Perhatian Lebih. Titik merah: ada yang Perlu Perhatian Lebih. Kelas {kelas} belum lengkap.", { kelas: belumLengkap.map((k) => k.kelas).join(", ") })
              : tr("Angka: anak Perlu Diperhatikan atau Perlu Perhatian Lebih. Titik merah: ada yang Perlu Perhatian Lebih.")}
          </p>
        </>
      )}
    </Laci>
  );
}

// ── Daftar lengkap ──────────────────────────────────────────────────────────────────────────────

const BARIS_AWAL = 8;

/**
 * Daftar lengkap anak. Kelompok yang dipilih dan "tampilkan semua" dipegang layar, jadi tetap sama
 * sesudah laci anak di atasnya ditutup. `baris` = baris kelompok terpilih (bentuk BarisAnak).
 */
export function LaciDaftar({ aman = RINGKAS_SEKOLAH.baik, pilihan, kelompok, onPilih, pengantar, baris, semua, onSemua, onTutup }) {
  const tampil = semua ? baris : baris.slice(0, BARIS_AWAL);
  return (
    <Laci label={tr("Daftar anak hasil screening")} labelTutup={tr("Tutup daftar anak")} onTutup={onTutup}>
      <KepalaLaci
        awal={<UbinLaci ikon="kelompok" />}
        judul={tr("Daftar anak")}
        sub={tr("{n} anak Aman ikut kelas kesadaran bersama wali kelasnya", { n: aman })}
        onTutup={onTutup}
      />
      <Segmen label={tr("Kelompok anak")} pilihan={pilihan} nilai={kelompok} onPilih={onPilih} className="fseg" />
      <p className="lket">{pengantar}</p>
      <ul className="anaklist">
        {tampil.map((r) => (
          <BarisAnak key={`${kelompok}:${r.kunci || r.nama}`} r={r} />
        ))}
      </ul>
      {baris.length > BARIS_AWAL ? (
        <button type="button" className="linkbtn" aria-expanded={semua} onClick={onSemua}>
          {semua ? tr("Tampilkan lebih sedikit") : tr("Tampilkan semua {n} anak", { n: baris.length })}
        </button>
      ) : null}
    </Laci>
  );
}

// ── Formulir ────────────────────────────────────────────────────────────────────────────────────

const BAGIAN_FORMULIR = [
  { id: "heart", label: "HEART" },
  { id: "pendukung", label: "Isian pendukung" },
  { id: "keamanan", label: "Keamanan" },
];

/** Isi formulir, dibagi tiga bagian. Tiap aspek HEART dilipat; buka untuk melihat lima butirnya. */
export function LaciFormulir({ onTutup }) {
  const [versi, setVersi] = useState("ot");
  const [bagian, setBagian] = useState("heart");
  const pendukung = PENDUKUNG[versi];
  const jumlahHeart = HEART.length * 5;

  return (
    <Laci label={tr("Formulir screening HEART")} labelTutup={tr("Tutup formulir")} onTutup={onTutup}>
      <KepalaLaci awal={<UbinLaci ikon="skrining" />} judul={tr("Formulir screening HEART")} sub={SUB_FORMULIR[versi]} onTutup={onTutup} />
      <div className="fbaris">
        <Segmen label={tr("Versi formulir")} pilihan={VERSI} nilai={versi} onPilih={setVersi} />
        <Segmen label={tr("Bagian formulir")} pilihan={BAGIAN_FORMULIR} nilai={bagian} onPilih={setBagian} />
      </div>

      {bagian === "heart" ? (
        <>
          <p className="skala">
            <b>{tr("Jawaban:")}</b>
            {JAWABAN_HEART.map((j) => (
              <span key={j} className="pill sm gray">
                {tr(j)}
              </span>
            ))}
            <span className="mut">{tr("Label abu-abu: indikator di laporan anak.")}</span>
          </p>
          {HEART.map((a, i) => (
            <details key={a.id} className="fgroup">
              <summary className="fgh">
                <span className="akode" aria-hidden="true">
                  {a.kode}
                </span>
                <span className="fgt">
                  <b>{tr(a.nama)}</b>
                  <span className="mut">{tr(a.dinilai)}</span>
                </span>
                <Ikon nama="turun" size={18} className="fpanah" />
              </summary>
              <ol className="items" start={i * 5 + 1}>
                {BUTIR_HEART[a.id].map((b, j) => (
                  <li key={b}>
                    <span>{tr(b)}</span>
                    <span className="indik">{tr(a.indikator[j])}</span>
                  </li>
                ))}
              </ol>
              <p className="dfoot">
                {tr("Perlu Diperhatikan mulai skor {a}, Perlu Perhatian Lebih mulai {b}.", { a: a.ambang.perhatian, b: a.ambang.waspada })}
                {a.id === "tolong" ? tr(" Butir ini kekuatan anak, jadi skornya dibalik.") : ""}
              </p>
            </details>
          ))}
        </>
      ) : null}

      {bagian === "pendukung" ? (
        <section className="fgroup buka" aria-label={pendukung.judul}>
          <div className="fgh">
            <span className="akode netral" aria-hidden="true">
              <Ikon nama="orang" size={16} />
            </span>
            <span className="fgt">
              <b>{tr(pendukung.judul)}</b>
              <span className="mut">{tr("Tidak diskor. Mengisi peta dukungan di laporan anak.")}</span>
            </span>
          </div>
          <ul className="items titik">
            {pendukung.butir.map((b) => (
              <li key={b}>{tr(b)}</li>
            ))}
          </ul>
        </section>
      ) : null}

      {bagian === "keamanan" ? (
        <section className="fgroup buka bahaya" aria-label={tr("Pertanyaan keamanan")}>
          <div className="fgh">
            <span className="akode merah" aria-hidden="true">
              <Ikon nama="peringatan" size={16} />
            </span>
            <span className="fgt">
              <b>{tr("Pertanyaan keamanan")}</b>
              <span className="mut">{tr("Jawaban: {daftar}. Di luar skor HEART.", { daftar: JAWABAN_KEAMANAN.map((j) => tr(j)).join(", ") })}</span>
            </span>
          </div>
          <ol className="items" start={jumlahHeart + 1}>
            {PERTANYAAN_KEAMANAN.map((b) => (
              <li key={b}>{tr(b)}</li>
            ))}
          </ol>
          <p className="reco bad">
            {tr("Jawaban Ya langsung jadi laporan kejadian yang menunggu cek awal. Tidak yakin ditanyakan ulang Guru BK dalam 1 hari kerja.")}
          </p>
        </section>
      ) : null}

      <p className="dfoot">{tr("Butir contoh. Isi final mengikuti instrumen tim psikolog Fammi.")}</p>
    </Laci>
  );
}

// ── Tindak lanjut ───────────────────────────────────────────────────────────────────────────────

/** Huruf HEART besar + nama aspek yang tidak Baik dengan pil statusnya. */
function HasilSingkat({ kode }) {
  return (
    <div className="hasilbaris">
      <HurufHeart heart={bacaHeart(kode)} ukuran="md" />
      <span className="hasilaspek">
        {aspekMenonjol(kode).map(({ aspek, status }) => (
          <span key={aspek.id} className="hasilitem">
            {tr(aspek.nama)}
            <PilStatus status={status} kecil />
          </span>
        ))}
      </span>
    </div>
  );
}

/**
 * Guru BK menyusun tindak lanjut satu anak Waspada. Usulan butir diambil dari aspek yang tidak Baik
 * (Waspada lebih dulu); isian mulai dari usulan setiap kali laci dibuka (komponen dipasang ulang).
 */
export function LaciTindakLanjut({ anak, calon = [], evaluasiPilihan = EVALUASI, onTutup, onSimpan }) {
  const usulan = usulanAnak(anak.heart);
  const wali = anak.wali || WALI[anak.kelas] || tr("Wali kelas");
  const pendampingTetap = anak.tindak.buddy || null;
  const [mati, setMati] = useState({});
  const [pendamping, setPendamping] = useState("");
  const [evaluasi, setEvaluasi] = useState("4");
  const [kirimOrtu, setKirimOrtu] = useState(true);
  // Tindak lanjut tambahan dari sekolah di samping rekomendasi Fammi.
  const [tambahan, setTambahan] = useState([]);
  const [formBuka, setFormBuka] = useState(false);
  const [menyimpan, setMenyimpan] = useState(false);
  const { peran, modeDemo, user } = useProteksi();
  const penambah = (!modeDemo && user?.name) || ORANG[peran]?.nama || "Guru BK";
  const label = (oleh) => labelPemilik(oleh, wali, !modeDemo);
  const dipilih = [
    ...usulan.filter((u) => !mati[u.id]),
    ...tambahan.map((t) => ({ id: t.id, aspek: t.aspek, teks: t.judul, oleh: t.oleh, sumber: t.sumber })),
  ];
  const bisaSimpan = dipilih.length > 0;

  async function simpan() {
    if (!bisaSimpan || menyimpan) return;
    setMenyimpan(true);
    await onSimpan(anak, {
      butir: dipilih.map((u) => ({ ...u, label: label(u.oleh) })),
      buddy: pendampingTetap || pendamping || null,
      evaluasi: evaluasiPilihan.find((e) => e.id === evaluasi),
      kirimOrtu,
    });
    setMenyimpan(false);
  }

  return (
    <Laci label={tr("Susun tindak lanjut {nama}", { nama: anak.nama })} labelTutup={tr("Tutup tindak lanjut")} onTutup={onTutup}>
      <KepalaLaci
        awal={<AvatarAnak nama={anak.nama} />}
        judul={tr("Susun tindak lanjut")}
        sub={tr("{nama} · Kelas {kelas} · {wali}", { nama: anak.nama, kelas: anak.kelas, wali })}
        onTutup={onTutup}
      />
      <HasilSingkat kode={anak.heart} />
      <p className="lket">{tr("Rekomendasi Fammi dari hasil screening. Hapus centang yang tidak cocok, atau tambah sendiri di bawah.")}</p>

      {aspekMenonjol(anak.heart).map(({ aspek, status }) => (
        <fieldset key={aspek.id} className="fset">
          <legend className="flegend">
            {tr(aspek.nama)}
            <PilStatus status={status} kecil />
          </legend>
          {usulan
            .filter((u) => u.aspek === aspek.id)
            .map((u) => (
              <label key={u.id} className="chk usul">
                <input type="checkbox" checked={!mati[u.id]} onChange={() => setMati((m) => ({ ...m, [u.id]: !m[u.id] }))} />
                <span className="usulteks">{tr(u.teks)}</span>
                <span className="oleh">{label(u.oleh)}</span>
              </label>
            ))}
        </fieldset>
      ))}

      {tambahan.length > 0 && (
        <fieldset className="fset">
          <legend className="flegend">{tr("Ditambah sekolah")}</legend>
          {tambahan.map((t) => (
            <div key={t.id} className="chk usul">
              <span className="usulteks">{tr(t.judul)}</span>
              <span className="oleh">{`${label(t.oleh)} · ${tr(t.waktu)}`}</span>
              <button
                type="button"
                className="abtn"
                aria-label={tr("Hapus {judul}", { judul: tr(t.judul) })}
                onClick={() => setTambahan((d) => d.filter((x) => x.id !== t.id))}
              >
                {tr("Hapus")}
              </button>
            </div>
          ))}
        </fieldset>
      )}
      {formBuka ? (
        <FormTindakLanjut
          anak={anak.nama}
          aspekAwal={aspekMenonjol(anak.heart)[0]?.aspek.id}
          oleh={penambah}
          onTambah={(b) => {
            setTambahan((d) => [...d, b]);
            setFormBuka(false);
          }}
          onBatal={() => setFormBuka(false)}
        />
      ) : (
        <button type="button" className="ghost" onClick={() => setFormBuka(true)}>
          <Ikon nama="tambah" size={16} />
          {tr("Tambah tindak lanjut sendiri")}
        </button>
      )}

      <div className="row2f">
        <div className="fld">
          {pendampingTetap ? (
            <>
              <span className="flabel">{tr("Pendamping sebaya")}</span>
              <p className="statis">{tr("{nama}, sejak {tanggal}", { nama: pendampingTetap, tanggal: anak.tindak.sejak })}</p>
            </>
          ) : (
            <>
              <label className="flabel" htmlFor="skrining-pendamping">
                {tr("Pendamping sebaya (boleh kosong)")}
              </label>
              <select id="skrining-pendamping" className="inp" value={pendamping} onChange={(e) => setPendamping(e.target.value)}>
                <option value="">{tr("Belum dipilih")}</option>
                {calon.map((n) => (
                  <option key={n} value={n}>
                    {modeDemo ? tr("{nama} (usulan wali kelas)", { nama: n }) : n}
                  </option>
                ))}
              </select>
            </>
          )}
        </div>
        <div className="fld">
          <label className="flabel" htmlFor="skrining-evaluasi">
            {tr("Evaluasi bersama orang tua")}
          </label>
          <select id="skrining-evaluasi" className="inp" value={evaluasi} onChange={(e) => setEvaluasi(e.target.value)}>
            {evaluasiPilihan.map((e) => (
              <option key={e.id} value={e.id}>
                {`${tr(e.label)}, ${tr(e.tanggal)}`}
              </option>
            ))}
          </select>
        </div>
      </div>

      <label className="chk">
        <input type="checkbox" checked={kirimOrtu} onChange={() => setKirimOrtu((v) => !v)} />
        <span>
          {tr("Kirim butir untuk rumah ke aplikasi orang tua")}
          <span className="mut">{tr("Tanpa label diagnosis.")}</span>
        </span>
      </label>

      <div className="dacts">
        <span className="dhitung" aria-live="polite">
          {dipilih.length} {tr("butir dipilih")}
        </span>
        <button type="button" className="ghost" onClick={onTutup}>
          {tr("Batal")}
        </button>
        <button type="button" className={`btnp${bisaSimpan ? "" : " off"}`} aria-disabled={bisaSimpan && !menyimpan ? undefined : "true"} onClick={simpan}>
          {menyimpan ? tr("Menyimpan...") : tr("Simpan tindak lanjut")}
        </button>
      </div>
    </Laci>
  );
}

/** Satu butir rencana: tanda selesai (bila ada), teks, pemilik dan waktu. */
function ButirRencana({ teks, ket, selesai }) {
  return (
    <li className="rbutir">
      {selesai == null ? (
        <span className="cek titik" aria-hidden="true" />
      ) : (
        <span className={`cek${selesai ? " on" : ""}`} aria-hidden="true">
          {selesai ? <Ikon nama="centang" size={12} /> : null}
        </span>
      )}
      <span>
        {teks}
        {selesai != null ? <span className="sr">{selesai ? tr(", selesai") : tr(", belum")}</span> : null}
        <span className="mut">{ket}</span>
      </span>
    </li>
  );
}

/** Daftar checklist bersama satu anak (centang hidup dari konteks). */
function DaftarChecklist({ checklist, wali, centang }) {
  return (
    <ul className="rlist">
      {checklist.map((c) => (
        <ButirRencana key={c.id} teks={tr(c.judul)} ket={`${tr(labelPemilik(c.oleh, wali))} · ${tr(c.waktu)}`} selesai={Boolean(centang[c.id])} />
      ))}
    </ul>
  );
}

/**
 * Ringkasan satu anak: hasil HEART per aspek dan tindak lanjutnya. Untuk anak kelas 2B, checklist
 * dan pendamping sebaya dibaca dari data bersama (centang hidup dari konteks), jadi sama dengan Ruang
 * wali kelas. `disusun` = tindak lanjut yang baru disimpan di layar ini, atau null. `lebar` mengikuti
 * laci di bawahnya bila dibuka dari daftar anak.
 */
export function LaciRingkasan({ anak, disusun, onTutup, lebar = 480 }) {
  const { centang, checklistLive, modeDemo } = useProteksi();
  const live = !modeDemo;
  const heart = bacaHeart(anak.heart);
  const waspada = anak.status ? anak.status === "waspada" : Boolean(anak.tindak);
  const wali = anak.wali || WALI[anak.kelas] || tr("Wali kelas");
  const pasangan = BUDDY_2B.find((b) => b.anak === anak.nama);
  const calon = BELUM_BUDDY_2B.find((b) => b.anak === anak.nama);
  const checklist = checklistAnak(anak.nama);

  let ket;
  let isi;
  if (live) {
    const t = anak.tindak;
    const tersimpan = disusun
      ? { penyusun: disusun.oleh, disusun: "hari ini", evaluasi: disusun.evaluasi.tanggal, butir: disusun.butir }
      : t.jenis === "berjalan"
        ? t
        : null;
    const milikAnak = (checklistLive || []).filter((c) => c.studentId === anak.studentId && c.alur === "cegah" && c.oleh !== "remaja");
    const sebaya = t.buddy || disusun?.buddy;
    ket = [
      tersimpan
        ? tr("Disusun {tanggal} oleh {nama}", { tanggal: tr(tersimpan.disusun), nama: tr(tersimpan.penyusun) })
        : tr("Belum ada tindak lanjut"),
      tersimpan ? tr("evaluasi {tanggal}", { tanggal: tr(tersimpan.evaluasi) }) : waspada ? null : tr("dipantau {nama}", { nama: tr(wali) }),
      sebaya ? tr("pendamping sebaya {nama}", { nama: sebaya }) : null,
    ]
      .filter(Boolean)
      .join(" · ");
    const butir = tersimpan ? tersimpan.butir : milikAnak.map((c) => ({ id: c.id, teks: c.judul, oleh: c.oleh }));
    isi = butir.length ? (
      <ul className="rlist">
        {butir.map((b) => {
          const c = milikAnak.find((x) => x.judul === b.teks);
          return (
            <ButirRencana
              key={b.id}
              teks={tr(b.teks)}
              ket={labelPemilik(b.oleh, wali, true)}
              selesai={c ? Boolean(centang[c.id] ?? c.selesai) : undefined}
            />
          );
        })}
      </ul>
    ) : null;
  } else if (disusun) {
    ket = disusun.buddy
      ? tr("Disusun hari ini oleh Bu Laras · evaluasi {tanggal} · pendamping sebaya {nama}", { tanggal: tr(disusun.evaluasi.tanggal), nama: disusun.buddy })
      : tr("Disusun hari ini oleh Bu Laras · evaluasi {tanggal}", { tanggal: tr(disusun.evaluasi.tanggal) });
    isi = (
      <ul className="rlist">
        {disusun.butir.map((b) => (
          <ButirRencana key={b.id} teks={tr(b.teks)} ket={tr(b.label)} />
        ))}
      </ul>
    );
  } else if (waspada) {
    const nama = pasangan?.buddy || anak.tindak.buddy;
    ket = nama
      ? tr("Berjalan · evaluasi {tanggal} · pendamping sebaya {nama}", { tanggal: tr(anak.tindak.evaluasi), nama })
      : tr("Berjalan · evaluasi {tanggal}", { tanggal: tr(anak.tindak.evaluasi) });
    isi = checklist.length ? (
      <DaftarChecklist checklist={checklist} wali={wali} centang={centang} />
    ) : (
      <ul className="rlist">
        {usulanAnak(anak.heart)
          .slice(0, 3)
          .map((u) => (
            <ButirRencana key={u.id} teks={u.teks} ket={labelPemilik(u.oleh, wali)} />
          ))}
      </ul>
    );
  } else {
    ket = tr("Pengamatan {wali} · minggu {n} dari 4", { wali, n: anak.minggu });
    isi = (
      <>
        <span className="rbar obs" aria-hidden="true">
          <span style={{ width: `${anak.minggu * 25}%` }} />
        </span>
        <blockquote className="kutip">
          <span className="mut">{tr("Catatan terakhir wali kelas")}</span>
          {anak.catatan}
        </blockquote>
        {pasangan ? <p className="lket">{tr("Pendamping sebaya: {nama}, sejak {tanggal}", { nama: pasangan.buddy, tanggal: pasangan.sejak })}</p> : null}
        {calon ? <p className="lket">{tr("Pendamping sebaya belum dipilih. Usulan wali kelas: {calon}.", { calon: calon.calon.join(tr(" atau ")) })}</p> : null}
        {checklist.length ? <DaftarChecklist checklist={checklist} wali={wali} centang={centang} /> : null}
        <p className="dfoot">{tr("Bila 4 minggu belum membaik, Guru BK menyusun tindak lanjut.")}</p>
      </>
    ); } return (
    <Laci label={tr("Ringkasan {nama}", { nama: anak.nama })} labelTutup={tr("Tutup ringkasan")} onTutup={onTutup} lebar={lebar}>
      <KepalaLaci awal={<AvatarAnak nama={anak.nama} />} judul={anak.nama} sub={tr("Kelas {kelas} · {wali}", { kelas: anak.kelas, wali })} onTutup={onTutup} />
      <div className="hasilbaris">
        <HurufHeart heart={heart} ukuran="md" />
        <PilStatus status={waspada ? "waspada" : "perhatian"} />
      </div>
      <ul className="asplist2" aria-label={tr("Hasil per aspek HEART")}>
        {HEART.map((a) => (
          <li key={a.id}>
            <span className="anama">{tr(a.nama)}</span>
            <PilStatus status={heart[a.id]} kecil />
          </li>
        ))}
      </ul>
      <h3 className="lsub">{tr("Tindak lanjut")}</h3>
      <p className="lket">{ket}</p>
      {isi}
    </Laci>
  );
}
