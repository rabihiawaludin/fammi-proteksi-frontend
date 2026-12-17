import { useState } from "react";
import { Ikon, KepalaLaci, Laci, Segmen } from "../komponen";
import { HurufHeart, PilStatus } from "../bersama/HeartKecil";
import { HEART, cariAspek, metaStatus } from "../bersama/heart";
import { LABEL_ALUR } from "../bersama/tindakLanjut";
import {
  LANGKAH_SKRINING,
  adaTandaBahaya,
  cariAnak,
  jumlahButirLangkah,
  langkahBelumLengkap,
  namaDepan,
  statusAlasan,
  terjawabLangkah,
  terjawabSemua,
} from "./ruangKelasData";
import { tr } from "../i18n/bahasa.js";

/**
 * Empat laci layar Ruang wali kelas: formulir skrining HEART versi wali kelas, ringkasan satu anak,
 * pilih teman pendamping, dan catat pengamatan. Laci hanya menyimpan isian sementaranya; yang
 * berdampak ke layar (terkirim, pendamping baru, catatan baru) diserahkan ke RuangKelas lewat prop.
 */

/** Status anak untuk kelas avatar: waspada, perhatian, baik, belum. */
function kelasStatus(status) {
  return metaStatus(status).id;
}

function inisialCepat(nama) {
  return (
    String(nama || "")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || "")
      .join("") || "?"
  );
}

// ── Formulir skrining HEART versi wali kelas ───────────────────────────────────────────────────

/**
 * anakIsi: nama anak yang sedang diisi. pilihanAnak: nama anak yang belum punya hasil.
 * jawaban: isian anak ini { idLangkah: { indeks: pilihan } }. terkirim: { kasus } bila sudah
 * dikirim. onJawab(idLangkah, indeks, pilihan), onPilihAnak(nama), onKirim(nama).
 */
export function LaciSkrining({
  anakIsi,
  pilihanAnak,
  jawaban,
  terkirim,
  sudahDikirim,
  onPilihAnak,
  onJawab,
  onKirim,
  onTutup,
  toast,
  labelBk = "Guru BK",
  langkahList = LANGKAH_SKRINING,
}) {
  const daftarLangkah = langkahList?.length ? langkahList : LANGKAH_SKRINING;
  const totalButir = jumlahButirLangkah(daftarLangkah);
  // Bagian yang terbuka disimpan per anak supaya berpindah anak tidak menghapus posisi.
  const [langkahPer, setLangkahPer] = useState({});
  const idLangkah = langkahPer[anakIsi] || langkahBelumLengkap(jawaban, daftarLangkah);
  const nLangkah = daftarLangkah.findIndex((l) => l.id === idLangkah);
  const langkah = daftarLangkah[nLangkah];
  const berikut = daftarLangkah[nLangkah + 1] || null;
  const terjawab = terjawabSemua(jawaban, daftarLangkah);
  const lengkap = terjawab === totalButir;
  const tanda = adaTandaBahaya(jawaban);
  const depan = namaDepan(anakIsi);

  function keLangkah(id) {
    setLangkahPer((l) => ({ ...l, [anakIsi]: id }));
  }

  // Bagian yang sedang dijawab dikunci supaya jawaban kelima tidak membuat formulir melompat sendiri
  // ke aspek berikutnya; pindah bagian hanya lewat tombol Lanjut atau deretan bagian.
  function jawab(i, j) {
    if (!langkahPer[anakIsi]) keLangkah(idLangkah);
    onJawab(idLangkah, i, j);
  }

  function kirim() {
    if (terkirim) return;
    if (!lengkap) {
      toast(tr("Jawab {n} pernyataan lagi sebelum mengirim", { n: totalButir - terjawab }));
      keLangkah(langkahBelumLengkap(jawaban, daftarLangkah));
      return;
    }
    onKirim(anakIsi);
  }

  const pilihan = pilihanAnak.map((n) => ({ id: n, label: sudahDikirim(n) ? tr("{nama} (terkirim)", { nama: n }) : n }));

  return (
    <Laci label={tr("Screening HEART {nama}", { nama: anakIsi })} labelTutup={tr("Tutup formulir screening")} onTutup={onTutup}>
      <KepalaLaci
        awal={
          <div className="tile p">
            <Ikon nama="skrining" size={20} />
          </div>
        }
        judul={tr("Screening HEART · {nama}", { nama: anakIsi })}
        sub={tr("Yang Anda lihat di sekolah sebulan terakhir · sekitar 3 menit")}
        onTutup={onTutup}
      />
      {pilihan.length > 1 && (
        <Segmen label={tr("Pilih anak")} pilihan={pilihan} nilai={anakIsi} onPilih={onPilihAnak} style={{ alignSelf: "flex-start" }} />
      )}

      {terkirim ? (
        <p className={terkirim.kasus ? "reco bad" : "reco ok"}>
          {terkirim.kasus
            ? tr("Screening {nama} terkirim. Jawaban Ya pada pertanyaan keamanan menjadi laporan {kasus}, menunggu dicek {bk}.", { nama: depan, kasus: terkirim.kasus, bk: tr(labelBk) })
            : tr("Screening {nama} terkirim. Hasil HEART keluar setelah isian orang tua masuk dan dianalisis tim ahli Fammi.", { nama: depan })}
        </p>
      ) : (
        <>
          <div className="fslangkah" role="group" aria-label={tr("Bagian formulir")}>
            {daftarLangkah.map((l) => {
              const n = terjawabLangkah(jawaban, l.id);
              const penuh = n === l.butir.length;
              const aktif = l.id === idLangkah;
              return (
                <button
                  key={l.id}
                  type="button"
                  className={`fsstep${aktif ? " on" : ""}${penuh ? " penuh" : ""}`}
                  aria-pressed={aktif}
                  aria-label={tr("{nama}, {n} dari {m} terjawab", { nama: tr(l.nama), n, m: l.butir.length })}
                  onClick={() => keLangkah(l.id)} >
                  <span className="fskode">{l.kode || <Ikon nama="perisai" size={12} />}</span>
                  {/* Nama aspek hanya di bagian yang terbuka supaya enam bagian muat sebaris. */}
                  {(aktif || !l.kode) && <span className="fsnama">{l.kode ? tr(l.nama) : tr("Keamanan")}</span>}
                  {penuh ? <Ikon nama="centang" size={13} className="fscek" /> : <span className="fsjml">{`${n}/${l.butir.length}`}</span>}
                </button>
              );
            })}
          </div>

          <div className={`fskepala${langkah.keamanan ? " aman" : ""}`}>
            <span className="fsbadge">{langkah.kode || <Ikon nama="perisai" size={15} />}</span>
            <div>
              <h3 className="fsjudul">{tr(langkah.nama)}</h3>
              <p className="fsket">{tr(langkah.ket)}</p>
            </div>
          </div>

          <ol className="fsdaftar">
            {langkah.butir.map((teks, i) => {
              const nomor = langkah.awal + i;
              const dipilih = jawaban?.[langkah.id]?.[i];
              return (
                <li key={teks} className="fsbaris">
                  <span className="fsno" aria-hidden="true">
                    {nomor}
                  </span>
                  <span className="fsteks" id={`rk-butir-${nomor}`}>
                    {teks}
                  </span>
                  <span className="fsopsi" role="group" aria-labelledby={`rk-butir-${nomor}`}>
                    {langkah.skala.map((label, j) => {
                      const aktif = dipilih === j;
                      const bahaya = langkah.keamanan && j === 2;
                      return (
                        <button
                          key={label}
                          type="button"
                          className={`fsopt${aktif ? " on" : ""}${aktif && bahaya ? " bahaya" : ""}`}
                          aria-pressed={aktif}
                          onClick={() => jawab(i, j)}
                        >
                          {tr(label)}
                        </button>
                      );
                    })}
                  </span>
                </li>
              );
            })}
          </ol>

          {tanda && (
            <p className="reco bad">
              {tr("Jawaban Ya pada pertanyaan keamanan akan menjadi laporan kejadian yang dicek")} {labelBk}.
            </p>
          )}
        </>
      )}

      <div className="fsbar">
        <span className="fsprog">
          <span className="ckbar" aria-hidden="true">
            <span style={{ width: `${Math.round((terjawab / totalButir) * 100)}%` }} />
          </span>
          {tr("{n} dari {m} terjawab", { n: terjawab, m: totalButir })}
        </span>
        <span className="fstombol">
          {!terkirim && berikut && (
            <button type="button" className="ghost sm" onClick={() => keLangkah(berikut.id)}>
              {tr("Lanjut: {nama}", { nama: berikut.kode ? tr(berikut.nama) : tr("Keamanan") })}
              <Ikon nama="kanan" size={16} />
            </button>
          )}
          {terkirim ? (
            <button type="button" className="ghost sm" onClick={onTutup}>
              {tr("Tutup")}
            </button>
          ) : (
            // Tetap bisa ditekan saat belum lengkap: pemberitahuan menjelaskan apa yang kurang.
            <button type="button" className={lengkap ? "btnp" : "btnp off"} aria-disabled={lengkap ? undefined : "true"} onClick={kirim}>
              {tr("Kirim screening {nama}", { nama: depan })}
            </button>
          )}
        </span>
      </div>
    </Laci>
  );
}

// ── Ringkasan satu anak ────────────────────────────────────────────────────────────────────────

/**
 * nama: anak yang dibuka. buddy: pasangan teman pendamping yang memuat anak ini, atau null. butir:
 * checklist Bu Rina untuk anak ini. catatan: catatan pengamatan terakhirnya. terkirim: { kasus } bila
 * formulir wali kelasnya baru dikirim. perluBuddy: anak ini menunggu teman pendamping.
 */
export function LaciRingkasan({
  nama,
  anakData = null,
  buddy,
  butir,
  centang,
  catatan,
  terkirim,
  perluBuddy,
  onIsi,
  onObs,
  onBuddy,
  onRaka,
  onLaporan = null,
  onTutup,
  labelKelas = "Kelas 2B · wali kelas Bu Rina",
  modeDemo = true,
}) {
  const anak = anakData || cariAnak(nama);
  if (!anak) return null;
  const belum = !anak.heart;
  const sebagaiBuddy = buddy && buddy.buddy === anak.nama;
  const bukaLaporan = onLaporan || onRaka;

  return (
    <Laci label={tr("Ringkasan {nama}", { nama: anak.nama })} labelTutup={tr("Tutup ringkasan anak")} onTutup={onTutup} lebar={440}>
      <KepalaLaci
        awal={<span className={`pkav besar ${kelasStatus(anak.status)}`}>{anak.inisial}</span>}
        judul={anak.nama}
        sub={tr(labelKelas)}
        onTutup={onTutup}
      />

      <div className="rsatas">
        <PilStatus status={anak.status} />
        <HurufHeart heart={anak.heart} ukuran="md" />
      </div>

      {belum ? (
        <p className={terkirim?.kasus ? "reco bad" : "reco info"}>
          {terkirim
            ? terkirim.kasus
              ? tr("Formulir wali kelas terkirim hari ini. Jawaban Ya pada pertanyaan keamanan menjadi laporan {kasus}.", { kasus: terkirim.kasus })
              : tr("Formulir wali kelas terkirim hari ini. Hasil HEART keluar setelah isian orang tua masuk dan dianalisis tim ahli Fammi.")
            : tr("Formulir wali kelas belum diisi. Hasil HEART keluar setelah formulir Anda dan orang tua masuk.")}
        </p>
      ) : (
        <section className="rsbagian" aria-label={tr("Status per aspek")}>
          <h3 className="rslabel">{tr("Status per aspek")}</h3>
          <ul className="rsaspek">
            {HEART.map((a) => (
              <li key={a.id} className="rsbaris">
                <span className="rskode" aria-hidden="true">
                  {a.kode}
                </span>
                <span className="rsnama">{tr(a.nama)}</span>
                <PilStatus status={anak.heart[a.id]} kecil />
              </li>
            ))}
          </ul>
        </section>
      )}

      {(buddy || perluBuddy) && (
        <section className="rsbagian" aria-label={tr("Teman pendamping")}>
          <h3 className="rslabel">{tr("Teman pendamping")}</h3>
          {buddy ? (
            <p className="rsteks">
              {sebagaiBuddy ? (
                <>
                  {tr("Menjadi teman pendamping ")}
                  <b>{buddy.anak}</b>
                  {tr(" sejak {tanggal}.", { tanggal: buddy.sejak })}
                </>
              ) : (
                <>
                  <b>{buddy.buddy}</b>
                  {tr(" menemani sejak {tanggal} ({alasan}).", { tanggal: buddy.sejak, alasan: tr(buddy.alasan) })}
                </>
              )}
            </p>
          ) : (
            <p className="rsteks">{tr("Belum punya teman pendamping.")}</p>
          )}
        </section>
      )}

      {butir.length > 0 && (
        <section className="rsbagian" aria-label={tr("Checklist Anda untuk anak ini")}>
          <h3 className="rslabel">{tr("Checklist Anda")}</h3>
          <ul className="rsceklis">
            {butir.map((c) => {
              const beres = Boolean(centang[c.id]);
              return (
                <li key={c.id} className={beres ? "beres" : undefined}>
                  <Ikon nama={beres ? "sukses" : "jam"} size={15} />
                  <span>
                    {tr(c.judul)}
                    <span className="mut">{` · ${beres ? tr("selesai") : tr(c.waktu)}`}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {catatan && (
        <section className="rsbagian" aria-label={tr("Catatan pengamatan terakhir")}>
          <h3 className="rslabel">{tr("Catatan terakhir")}</h3>
          <p className="rsteks">
            <span className="mut">{`${catatan.tgl}: `}</span>
            {catatan.teks}
          </p>
        </section>
      )}

      {modeDemo ? (
        <p className="rsraka">
          <Ikon nama="info" size={15} />
          <span>
            {tr("Di demo ini, laporan HEART lengkap hanya tersedia untuk Raka Pratama.")}{" "}
            <button type="button" className="rstautan" onClick={onRaka}>
              {tr("Buka laporan Raka")}
            </button>
          </span>
        </p>
      ) : null}

      <div className="dacts">
        <button type="button" className="ghost" onClick={onObs}>
          <Ikon nama="pena" size={16} />
          {tr("Catat pengamatan")}
        </button>
        {!modeDemo && !belum && bukaLaporan && (
          <button type="button" className="btnp" onClick={bukaLaporan}>
            {tr("Buka laporan HEART")}
            <Ikon nama="kanan" size={16} />
          </button>
        )}
        {belum && !terkirim && (
          <button type="button" className="btnp" onClick={onIsi}>
            {tr("Isi screening")}
          </button>
        )}
        {perluBuddy && (
          <button type="button" className="btnp" onClick={onBuddy}>
            {tr("Pilih pendamping")}
          </button>
        )}
      </div>
    </Laci>
  );
}

// ── Pilih teman pendamping ─────────────────────────────────────────────────────────────────────────────

/** data: satu baris BELUM_BUDDY_2B ({ anak, alasan, calon }). onTetapkan(nama calon). */
export function LaciBuddy({ data, onTetapkan, onTutup, cariAnakFn }) {
  const cari = cariAnakFn || cariAnak;
  const daftarCalon = data.calon || [];
  const [pilih, setPilih] = useState(daftarCalon[0] || "");
  const anak = cari(data.anak);
  const nada = metaStatus(statusAlasan(data.alasan)).nada;

  return (
    <Laci label={tr("Pilih teman pendamping untuk {nama}", { nama: data.anak })} labelTutup={tr("Tutup pilihan pendamping")} onTutup={onTutup} lebar={440}>
      <KepalaLaci
        awal={<span className={`pkav besar ${kelasStatus(anak?.status)}`}>{anak?.inisial || "?"}</span>}
        judul={tr("Teman pendamping {nama}", { nama: namaDepan(data.anak) })}
        sub={data.anak}
        onTutup={onTutup}
      />
      <p className="bdalasan">
        <span className={`pill sm ${nada}`}>{tr(data.alasan)}</span>
      </p>
      <p className="reco info">
        {tr("Pilih teman sekelas yang duduk dekat dan sabar, untuk menemani saat kerja kelompok dan istirahat.")}
      </p>
      <fieldset className="bdpilih">
        <legend className="flabel">{tr("Calon pendamping")}</legend>
        {daftarCalon.length === 0 ? (
          <p className="mut">{tr("Belum ada calon di kelas ini.")}</p>
        ) : (
          daftarCalon.map((nama) => {
            const calon = cari(nama);
            return (
              <label key={nama} className={`bdopsi${pilih === nama ? " on" : ""}`}>
                <input type="radio" className="sr" name="rk-calon-buddy" value={nama} checked={pilih === nama} onChange={() => setPilih(nama)} />
                <span className={`pkav ${kelasStatus(calon?.status)}`} aria-hidden="true">
                  {calon?.inisial || inisialCepat(nama)}
                </span>
                <span className="bdopsinama">{nama}</span>
                <HurufHeart heart={calon?.heart || null} />
                <span className="bdtanda" aria-hidden="true">
                  {pilih === nama && <Ikon nama="centang" size={13} />}
                </span>
              </label>
            );
          })
        )}
      </fieldset>
      <div className="dacts">
        <button type="button" className="ghost" onClick={onTutup}>
          {tr("Batal")}
        </button>
        <button type="button" className="btnp" disabled={!pilih} onClick={() => onTetapkan(pilih)}>
          {pilih ? tr("Pilih {nama}", { nama: namaDepan(pilih) }) : tr("Pilih pendamping")}
        </button>
      </div>
    </Laci>
  );
}

// ── Catat pengamatan ────────────────────────────────────────────────────────────────────────────

/** anakAwal: anak yang terpilih saat laci dibuka. daftarAnak: nama seluruh kelas. tanggal: teks hari ini. onSimpan(isian). */
export function LaciObservasi({ anakAwal, daftarAnak, tanggal, onSimpan, onTutup, labelBk = "Guru BK" }) {
  const [anak, setAnak] = useState(anakAwal);
  const [aspek, setAspek] = useState({});
  const [membaik, setMembaik] = useState(false);
  const [teks, setTeks] = useState("");
  const [bk, setBk] = useState(false);

  function simpan() {
    onSimpan({
      anak,
      aspek: HEART.filter((a) => aspek[a.id]).map((a) => a.id), membaik, teks: teks.trim() || "Catatan singkat tanpa keterangan tambahan.", bk, }); } return (
    <Laci label={tr("Catat pengamatan")} labelTutup={tr("Tutup catatan")} onTutup={onTutup} lebar={520}>
      <KepalaLaci
        awal={
          <div className="tile p">
            <Ikon nama="pena" size={20} />
          </div>
        }
        judul={tr("Catat pengamatan")}
        sub={tr("{hari} 2026 · tulis yang Anda lihat, bukan dugaan", { hari: tr(HARI_DEMO.label) })}
        onTutup={onTutup}
      />
      <div className="fld">
        <label className="flabel" htmlFor="rk-obs-anak">
          {tr("Anak")}
        </label>
        <select id="rk-obs-anak" className="inp" value={anak} onChange={(e) => setAnak(e.target.value)}>
          {daftarAnak.map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </div>
      <div className="fld">
        <span className="flabel" id="rk-obs-aspek">
          {tr("Aspek HEART yang tampak")}
        </span>
        <div className="chips" role="group" aria-labelledby="rk-obs-aspek">
          {HEART.map((a) => {
            const aktif = Boolean(aspek[a.id]);
            return (
              <button
                key={a.id}
                type="button"
                className={`chip${aktif ? " on" : ""}`}
                aria-pressed={aktif}
                onClick={() => setAspek((x) => ({ ...x, [a.id]: !x[a.id] }))}
              >
                {tr(a.nama)}
              </button>
            );
          })}
          <button type="button" className={`chip${membaik ? " on" : ""}`} aria-pressed={membaik} onClick={() => setMembaik((m) => !m)}>
            {tr("Membaik")}
          </button>
        </div>
      </div>
      <div className="fld">
        <label className="flabel" htmlFor="rk-obs-teks">
          {tr("Catatan")}
        </label>
        <textarea
          id="rk-obs-teks"
          className="inp"
          rows={4}
          placeholder={tr("Contoh: saat istirahat bermain sendiri di dekat perpustakaan, menolak diajak ke kantin.")}
          value={teks}
          onChange={(e) => setTeks(e.target.value)} />
      </div>
      <label className="chk">
        <input type="checkbox" checked={bk} onChange={() => setBk((b) => !b)} />
        <span>
          {tr("Perlu dibahas dengan")} {labelBk}
          <span className="mut">{labelBk} {tr("diberi tahu dan bisa menambah tindak lanjut.")}</span>
        </span>
      </label>
      <div className="dacts">
        <button type="button" className="ghost" onClick={onTutup}>
          {tr("Batal")}
        </button>
        <button type="button" className="btnp" onClick={simpan}>
          {tr("Simpan catatan")}
        </button>
      </div>
    </Laci>
  );
}

/** Label penanda alur checklist, untuk dipakai ulang di layar. */
export function PenandaAlur({ alur }) {
  const nada = alur === "kejadian" ? "bad" : alur === "cegah" ? "mid" : "gray";
  return <span className={`pill sm ${nada}`}>{tr(LABEL_ALUR[alur])}</span>;
}

/** Huruf satu aspek HEART berwarna status anak untuk aspek itu (dipakai di daftar checklist). */
export function HurufAspek({ idAspek, status }) {
  const aspek = cariAspek(idAspek);
  if (!aspek) return null;
  const meta = metaStatus(status);
  return (
    <span className={`ckhuruf ${meta.id}`} title={`${tr(aspek.nama)}: ${tr(meta.label)}`}>
      <span aria-hidden="true">{aspek.kode}</span>
      <span className="sr">{`${tr(aspek.nama)} ${tr(meta.label)}`}</span>
    </span>
  );
}
