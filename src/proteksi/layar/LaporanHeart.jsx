import { useId, useState } from "react";
import { Ikon, KepalaKartu, KepalaLaci, Laci } from "../komponen";
import { PetaHati, PilStatus, SkalaSkor } from "../bersama/HeartKecil";
import { HEART, LAPORAN_RAKA, STATUS, cariAspek, metaStatus } from "../bersama/heart";
import { statusAspekDariLaporan } from "../api/mapData";
import { barisAksiIndikator } from "../bersama/tahapHeart";
import { useProteksi } from "../konteks";
import css from "./LaporanHeart.module.css";

/**
 * Bagian Hasil HEART di Laporan anak, mengikuti laporan contoh pemilik produk ("Deteksi Dini
 * Tantangan Perilaku dan Mental Anak"). Halaman hanya memuat yang ringkas: kalimat ringkasan, peta
 * hati lima keping, dan lima aspek dengan skor dan statusnya. Rincian satu aspek (artinya, batang
 * skor dengan ambang, lima indikator, faktor pendukung, saran) terbuka di laci saat aspek dipilih
 * dari hati atau daftar; di dalam laci huruf H E A R T memindah aspek. `aspek` dipegang layar supaya
 * laci Catat pengamatan ikut memakai aspek yang terakhir dibuka.
 *
 * `laporan` boleh dari API (`mapLaporanDariApi`); default tetap LAPORAN_RAKA.
 */
export default function LaporanHeart({ aspek, onPilih, laporan = LAPORAN_RAKA }) {
  const [penjelas, setPenjelas] = useState(false);
  const [rincian, setRincian] = useState(false);
  const idPenjelas = `${useId()}-penjelas`;
  const LAPORAN = laporan || LAPORAN_RAKA;
  const HASIL = statusAspekDariLaporan(LAPORAN);
  const DISUSUN = String(LAPORAN.disusun || "").replace(/\s*Hasil screening bukan diagnosis\.?\s*$/, "");

  function buka(idAspek) {
    onPilih(idAspek);
    setRincian(true);
  }

  return (
    <section className={`card ${css.lh} ${css.laporan}`} data-bagian="hasil" aria-label="Hasil screening HEART">
      <div className="lhkepala">
        <KepalaKartu ikon="hati" judul="Hasil screening HEART" />
        <span className="lhtanggal">Tes {LAPORAN.tanggal}</span>
        <button
          type="button"
          className="ghost sm lhbukapj"
          aria-expanded={penjelas}
          aria-controls={idPenjelas}
          onClick={() => setPenjelas((b) => !b)}
        >
          <Ikon nama="info" size={16} />
          Apa yang dinilai HEART
          <Ikon nama="turun" size={18} className={penjelas ? "lhputar" : undefined} />
        </button>
      </div>

      <div id={idPenjelas} className="lhpj" hidden={!penjelas}>
        <p className="lhpjket">Skor 0 sampai 10: makin tinggi, makin perlu diperhatikan, termasuk Tolong Menolong.</p>
        <dl className="lhpjgrid">
          {HEART.map((a) => (
            <div key={a.id} className="lhpjitem">
              <dt>
                <span className={`lhkode st-${HASIL[a.id]}`} aria-hidden="true">
                  {a.kode}
                </span>
                {a.nama}
              </dt>
              <dd>
                <b>Yang dinilai.</b> {a.dinilai}
              </dd>
              <dd>
                <b>Gunanya.</b> {a.penting}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <p className="lhringkas">{LAPORAN.ringkas}</p>

      <div className="lhpeta">
        <div className="lhhati">
          <PetaHati hasil={HASIL} onPilih={buka} berlabel lebar={196} label="Peta HEART Raka, pilih aspek untuk melihat rinciannya" />
        </div>
        <div className="lhdaftar">
          <div className="lhdaftarkepala" aria-hidden="true">
            <span>Aspek</span>
            <span>Skor</span>
            <span>Status</span>
          </div>
          <ul aria-label="Lima aspek HEART, pilih untuk melihat rinciannya">
            {HEART.map((a) => {
              const h = LAPORAN.aspek?.[a.id] || { skor: 0, status: "baik" };
              return (
                <li key={a.id}>
                  <button
                    type="button"
                    className="lhbaris"
                    aria-haspopup="dialog"
                    aria-label={`${a.nama}, skor ${h.skor ?? 0} dari 10, ${metaStatus(h.status).label}. Lihat rincian`}
                    onClick={() => buka(a.id)}
                  >
                    <span className={`lhkode st-${h.status || "baik"}`}>{a.kode}</span>
                    <span className="lhnama">{a.nama}</span>
                    <span className="lhskor">
                      {h.skor ?? 0}
                      <small>/10</small>
                    </span>
                    <PilStatus status={h.status || "baik"} kecil />
                    <Ikon nama="kanan" size={18} className="lhpanah" />
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="lhpetunjuk">Pilih aspek untuk melihat indikator, faktor pendukung, dan saran.</p>
        </div>
      </div>

      <p className="lhkaki">
        <Ikon nama="skrining" size={14} />
        Sumber: {LAPORAN.sumber}. {DISUSUN}
      </p>

      {rincian && <LaciRincian aspek={aspek} onPilih={onPilih} onTutup={() => setRincian(false)} laporan={LAPORAN} />}
    </section>
  );
}

/** Laci rincian satu aspek: pindah aspek lewat huruf H E A R T, lalu isi laporan contoh per aspek. */
function LaciRincian({ aspek, onPilih, onTutup, laporan = LAPORAN_RAKA }) {
  const [umumkan, setUmumkan] = useState("");
  const LAPORAN = laporan || LAPORAN_RAKA;
  const HASIL = statusAspekDariLaporan(LAPORAN);
  const def = cariAspek(aspek) || HEART[0];
  const hasil = LAPORAN.aspek?.[aspek] || LAPORAN.aspek?.[def.id] || { skor: 0, status: "baik", indikator: [], pendukung: [], saran: [] };
  const indikator = Array.isArray(hasil.indikator) ? hasil.indikator : [];
  const DISUSUN = String(LAPORAN.disusun || "").replace(/\s*Hasil screening bukan diagnosis\.?\s*$/, "");
  const { checklistLive, checklistLoading, centang } = useProteksi();
  const aksiAspek = barisAksiIndikator({
    aspekId: def.id,
    hasil,
    checklist: checklistLive,
    studentId: LAPORAN.studentId ?? null,
    centang,
  });

  function pilih(idAspek) {
    onPilih(idAspek);
    const a = cariAspek(idAspek);
    const h = LAPORAN.aspek?.[idAspek] || { skor: 0, status: "baik" };
    if (a) setUmumkan(`Menampilkan ${a.nama}: ${metaStatus(h.status).label}, skor ${h.skor ?? 0} dari 10.`);
  }

  return (
    <Laci label={`Rincian HEART ${def.nama}`} labelTutup="Tutup rincian" lebar={640} className={`${css.lh} ${css.rincian}`} onTutup={onTutup}>
      <KepalaLaci
        awal={
          <span className={`lhkode besar st-${hasil.status || "baik"}`} aria-hidden="true">
            {def.kode}
          </span>
        }
        judul={def.nama}
        sub={`Skor ${hasil.skor ?? 0} dari 10 · Tes ${LAPORAN.tanggal || "-"}`}
        onTutup={onTutup}
      />

      <div className="lhsegmen" role="group" aria-label="Pindah aspek">
        {HEART.map((a) => {
          const aktif = a.id === aspek;
          return (
            <button
              key={a.id}
              type="button"
              className={`lhhuruf${aktif ? " on" : ""}`}
              aria-pressed={aktif}
              aria-label={`${a.nama}, ${metaStatus(HASIL[a.id]).label}`}
              title={a.nama}
              onClick={() => pilih(a.id)}
            >
              <span className={`lhtitik st-${HASIL[a.id]}`} aria-hidden="true" />
              {a.kode}
            </button>
          );
        })}
      </div>

      <div className="lhstatus">
        <p className={`lharti st-${hasil.status || "baik"}`}>
          <PilStatus status={hasil.status || "baik"} kecil />
          <span>{(STATUS[hasil.status] || STATUS.baik).arti}</span>
        </p>
        <div className="lhskala">
          <SkalaSkor aspek={def} skor={hasil.skor ?? 0} />
        </div>
      </div>

      <div className="lhblok">
        <div className="lhsubbaris">
          <h3 className="lhsub">Indikator dan tindak lanjut</h3>
          {aksiAspek.total > 0 && (
            <span className="lhjumlah" aria-live="polite">
              {checklistLoading ? "Memuat centang orang tua..." : `${aksiAspek.selesai} dari ${aksiAspek.total} aksi dilakukan`}
            </span>
          )}
        </div>
        <ol className="lhindlist" aria-label={`Indikator ${def.nama} dan aksinya`}>
          {(indikator.length ? indikator : def.indikator || []).map((row, i) => {
            const ind =
              typeof row === "string"
                ? indikator[i] || { status: hasil.status || "baik", deskripsi: "Belum ada rincian dari server." }
                : row || { status: hasil.status || "baik", deskripsi: "Belum ada rincian dari server." };
            const nama = ind.nama || (typeof row === "string" ? row : null) || def.indikator?.[i] || `Indikator ${i + 1}`;
            const baris = aksiAspek.baris[i];
            const aksi = baris?.aksi || [];
            const selesai = aksi.filter((a) => a.selesai).length;
            const aman = (ind.status || "baik") === "baik";
            return (
              <li key={`${nama}-${i}`} className="lhindkartu">
                <div className="lhindkepala">
                  <span className="lhno" aria-hidden="true">
                    {i + 1}
                  </span>
                  <b className="lhindnama">{nama}</b>
                  <PilStatus status={ind.status || "baik"} kecil />
                </div>
                <p className="lhindket">{ind.deskripsi || "Belum ada rincian dari server."}</p>
                {aman ? (
                  <p className="lhaksikosong">Tidak perlu tindak lanjut.</p>
                ) : aksi.length ? (
                  <div className="lhaksi">
                    <div className="lhaksikepala">
                      <span>Aksi</span>
                      {!checklistLoading && (
                        <span className={selesai === aksi.length ? "lhaksiberes" : undefined}>
                          {selesai} dari {aksi.length}
                        </span>
                      )}
                    </div>
                    <ul aria-label={`Aksi untuk indikator ${i + 1}, ${selesai} dari ${aksi.length} dilakukan`}>
                      {aksi.map((a) => (
                        <li key={a.kode} className={a.selesai ? "lhaksisudah" : undefined}>
                          <span className="lhcek" aria-hidden="true">
                            {a.selesai && <Ikon nama="centang" size={14} />}
                          </span>
                          <span className="lhaksiteks">
                            <span className="sr">{a.selesai ? "Sudah dilakukan: " : "Belum dilakukan: "}</span>
                            {a.teks}
                            {a.selesai && a.oleh && <small className="lhaksioleh">Dicentang {a.oleh}</small>}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <p className="lhaksikosong">Belum ada aksi dari Fammi untuk indikator ini.</p>
                )}
              </li>
            );
          })}
        </ol>
        {aksiAspek.total > 0 && (
          <p className="lhpetunjuk">Orang tua mencentang aksi di menu Checklist aplikasinya.</p>
        )}
      </div>

      <div className="lhblok">
        <h3 className="lhsub">Faktor pendukung</h3>
        {Array.isArray(hasil.pendukung) && hasil.pendukung.length ? (
          <div className="tbox">
            <table className="tbl lhpend">
              <caption className="sr">Faktor pendukung {def.nama}: kebiasaan sehari-hari</caption>
              <thead>
                <tr>
                  <th scope="col">Aspek</th>
                  <th scope="col">Kebiasaan</th>
                </tr>
              </thead>
              <tbody>
                {hasil.pendukung.map((row, i) => {
                  const hal = Array.isArray(row) ? row[0] : row?.hal || row?.aspek || "Pendukung";
                  const kebiasaan = Array.isArray(row)
                    ? row[1]
                    : row?.kebiasaan || row?.teks || row?.pembuka || "";
                  return (
                    <tr key={`${hal}-${i}`}>
                      <th scope="row">{hal}</th>
                      <td>{kebiasaan || "-"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="lhpetunjuk">Belum ada faktor pendukung dari server.</p>
        )}
      </div>

      {/* Hanya saran yang belum tampil sebagai aksi indikator (laporan contoh menyusunnya per aspek). */}
      {aksiAspek.sisaSaran.length > 0 && (
      <div className="lhblok">
        <h3 className="lhsub">Saran untuk orang tua dan sekolah</h3>
        {aksiAspek.sisaSaran.length ? (
          <ol className="lhsaran">
            {aksiAspek.sisaSaran.map((s, i) => (
              <li key={s.lakukan || i} className="lhsarankartu">
                <span className="lhno" aria-hidden="true">
                  {i + 1}
                </span>
                <dl className="lhsaranisi">
                  <dt>Lakukan</dt>
                  <dd>
                    <b>{s.lakukan}</b>
                  </dd>
                  <dt>Caranya</dt>
                  <dd>
                    <ul>
                      {(s.caranya || []).map((c) => (
                        <li key={c}>{c}</li>
                      ))}
                    </ul>
                  </dd>
                </dl>
              </li>
            ))}
          </ol>
        ) : (
          <p className="lhpetunjuk">Belum ada saran rinci dari server.</p>
        )}
      </div>
      )}

      <p className="lhkaki">
        <Ikon nama="skrining" size={14} />
        Sumber: {LAPORAN.sumber}. {DISUSUN}
      </p>

      <p className="sr" aria-live="polite">
        {umumkan}
      </p>
    </Laci>
  );
}
