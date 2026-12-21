import { useState } from "react";
import { Ikon } from "../komponen";
import { PetaHati, PilStatus, SkalaSkor } from "../bersama/HeartKecil";
import { HEART, LAPORAN_RAKA, MANFAAT, STATUS, cariAspek } from "../bersama/heart";
import { statusAspekDariLaporan } from "../api/mapData";
import { KartuPantau } from "../bersama/KartuPantau";
import { PANTAU_RAKA } from "../bersama/pantau";
import { DUKUNGAN_RAKA } from "../bersama/dukungan";
import { BarisTugas, Catatan, Lipat, MenuBaris } from "./OrangTuaBagian";
import { awalKecil, gabungNama, kelas } from "./OrangTuaAlat";
import {
  ARTI_SINGKAT,
  CATATAN_STATUS,
  HASIL_RAKA,
  PENDAMPING_LAIN,
  PENDAMPING_UTAMA,
  RINGKAS_ORTU,
  TUGAS_RUMAH,
  TUGAS_SEKOLAH,
} from "./orangTuaData";
import { pesanGagalUnduh, unduhLaporanHeart } from "../pdf/unduhLaporan";
import { tr } from "../i18n/bahasa.js";

/**
 * Hasil HEART versi orang tua, mengikuti laporan contoh "Deteksi Dini Tantangan Perilaku dan Mental
 * Anak" yang dipadatkan untuk ponsel: kepala laporan, peta hati lima keping yang bisa diketuk, dan
 * daftar lima aspek. Mengetuk aspek membuka DetailAspek; siapa yang mendampingi Raka cukup satu
 * baris menu ke halamannya sendiri. Selama Ibu Dewi belum mengisi screening (`heartSelesai` false),
 * hasil yang tampil adalah hasil sementara dari isian wali kelas, dengan ajakan mengisi di atasnya.
 *
 * `laporan` boleh overlay API; default LAPORAN_RAKA.
 */
export function HasilHeart({
  onBukaAspek,
  onBukaPendamping,
  onInfoSkrining,
  onScreening,
  onKabar,
  heartSelesai = true,
  laporan = LAPORAN_RAKA,
  live = false,
}) {
  const L = laporan || LAPORAN_RAKA;
  const namaPendek = L.anak.nama.split(/\s+/)[0] || "Anak";
  const hasilStatus = statusAspekDariLaporan(L);
  const ringkas = L.dariApi ? L.ringkas : RINGKAS_ORTU;
  const [mengunduh, setMengunduh] = useState(false);

  async function unduh() {
    if (mengunduh) return;
    setMengunduh(true);
    try {
      await unduhLaporanHeart(L.apiId);
      onKabar?.(tr("PDF hasil {nama} terunduh.", { nama: namaPendek }));
    } catch (err) {
      onKabar?.(pesanGagalUnduh(err));
    } finally {
      setMengunduh(false);
    }
  }

  const tanggalTampil = live ? L.tanggal || "—" : L.tanggal;

  return (
    <div className="hp-pad">
      {!heartSelesai && (
        <section className="hp-card hp-ajak" aria-labelledby="ortu-h-ajak">
          <h3 id="ortu-h-ajak" className="hp-ct">
            {tr("Hasil sementara dari wali kelas")}
          </h3>
          <p className="hp-cd">{tr("Isi screening Ibu agar hasil {nama} lengkap.", { nama: namaPendek })}</p>
          <button type="button" className="hp-btnp" onClick={onScreening}>
            {tr("Isi Screening HEART")}
          </button>
        </section>
      )}
      <section className="hp-card hp-sorot" aria-labelledby="ortu-h-judul">
        <div className="hp-row">
          <span className="hp-avatar" aria-hidden="true">
            {L.anak.inisial}
          </span>
          <div className="hp-fleks">
            <h3 id="ortu-h-judul" className="hp-ct">
              {tr("Hasil Screening HEART {nama}", { nama: namaPendek })}
            </h3>
            <p className="hp-cm">{heartSelesai ? tr("{tanggal} · bukan diagnosis", { tanggal: tr(tanggalTampil) }) : tr("Isian wali kelas · bukan diagnosis")}</p>
          </div>
        </div>
        <p className="hp-cd">{tr(ringkas)}</p>
      </section>

      <section className="hp-card" aria-labelledby="ortu-h-aspek">
        <div>
          <h3 id="ortu-h-aspek" className="hp-ct">
            {tr("Lima aspek HEART")}
          </h3>
          <p className="hp-cm">{tr("Ketuk aspek untuk melihat arti dan sarannya.")}</p>
        </div>
        <div className="hp-petahati">
          <PetaHati hasil={hasilStatus} onPilih={onBukaAspek} lebar={208} label={tr("Peta HEART {nama}, pilih aspek", { nama: namaPendek })} />
        </div>
        <ul className="hp-aspeklist">
          {HEART.map((a) => {
            const st = hasilStatus[a.id] || HASIL_RAKA[a.id];
            return (
              <li key={a.id}>
                <button type="button" className="hp-aspek" onClick={() => onBukaAspek(a.id)}>
                  <span className={`hp-huruf hp-${st}`} aria-hidden="true">
                    {a.kode}
                  </span>
                  <span className="hp-aspeknama">{tr(a.nama)}</span>
                  <PilStatus status={st} kecil />
                  <Ikon nama="kanan" size={18} className="hp-chev" />
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <ul className="hp-menu">
        {live && L.apiId ? (
          <MenuBaris ikon="unduh" nada="p" judul={tr("Unduh hasil (PDF)")} ket={mengunduh ? tr("Menyiapkan...") : tr("Satu halaman, bisa dicetak")} onClick={unduh} />
        ) : null}
        {heartSelesai && (
          <MenuBaris ikon="gembok" nada="p" judul={tr("Screening sudah diisi")} ket={tr("Tonton video Fammi")} onClick={onInfoSkrining} />
        )}
        {live ? (
          <MenuBaris
            ikon="kelompok"
            nada="g"
            judul={tr("Yang mendampingi {nama}", { nama: namaPendek })}
            ket={tr("Belum diisi sekolah")}
            onClick={onBukaPendamping}
          />
        ) : (
          <MenuBaris
            ikon="kelompok"
            nada="g"
            judul={tr("Yang mendampingi {nama}", { nama: namaPendek })}
            ket={gabungNama(PENDAMPING_UTAMA.map((o) => (o.buddy ? tr("{nama} (teman)", { nama: o.nama.split(" ")[0] }) : o.nama.split(" ").slice(0, 2).join(" "))))}
            onClick={onBukaPendamping}
          />
        )}
      </ul>

    </div>
  );
}

/**
 * Halaman siapa yang mendampingi anak selain orang tua. Demo: peta dukungan Raka. Live: nama anak
 * dinamis; isi peta masih contoh sampai API dukungan siap.
 */
export function PendampingRaka({ namaAnak = "Raka" }) {
  const namaPendek = (namaAnak || "Anak").split(/\s+/).filter(Boolean)[0] || "Anak";
  return (
    <div className="hp-pad">
        <section className="hp-card" aria-label={tr("Yang mendampingi {nama}", { nama: namaPendek })}>
        <p className="hp-cm">{tr("Selain Ayah dan Ibu. Disusun wali kelas dan Guru BK.")}</p>
        <ul className="hp-orang">
          {PENDAMPING_UTAMA.map((o) => (
            <li key={o.nama} className={kelas("hp-org", o.buddy && "hp-buddy")}>
              <span className="hp-av" aria-hidden="true">
                {o.inisial}
              </span>
              <div className="hp-fleks">
                <p className="hp-orgnama">
                  <b>{o.nama}</b>
                  <span className="hp-lbl">{o.buddy ? tr("Teman pendamping") : tr(o.peran)}</span>
                </p>
                <p className="hp-cm">{tr(o.ket)}</p>
              </div>
            </li>
          ))}
        </ul>
        <div className="hp-blok">
          <p className="hp-fl">{tr("Tempat aman di sekolah")}</p>
          <ul className="hp-tempat">
            {DUKUNGAN_RAKA.tempatAman.map((t) => (
              <li key={t}>
                <Ikon nama="lokasi" size={14} />
                {tr(t)}
              </li>
            ))}
          </ul>
        </div>
        <p className="hp-cd">
          <b>{tr("Juga dekat dengan {nama}:", { nama: namaPendek })}</b> {gabungNama(PENDAMPING_LAIN.map((o) => `${o.nama} (${awalKecil(tr(o.peran))})`))}.
        </p>
        <p className="hp-cd">
          <b>{tr("Titik rawan yang diawasi:")}</b> {gabungNama(DUKUNGAN_RAKA.titikRawan.map((t) => awalKecil(tr(t))))}.
        </p>
      </section>
    </div>
  );
}

/**
 * Detail satu aspek: status dan artinya dengan batang skor 0-10, perkembangan sesudah skrining
 * (aspek yang belum Baik), lima indikator aspek itu beserta yang terlihat pada anak, manfaat bila
 * dipertahankan (aspek Baik), saran untuk Ayah/Bunda, checklist aspek itu, lalu faktor pendukung
 * yang dilipat. Deret huruf di atas memindah aspek tanpa kembali ke daftar.
 */
export function DetailAspek({
  aspekId,
  onPilihAspek,
  centang,
  onCentang,
  pantau,
  sudahCek,
  onJawabPantau,
  tugasRumah = TUGAS_RUMAH,
  tugasSekolah = TUGAS_SEKOLAH,
  laporan = LAPORAN_RAKA,
  saranInstrumen = null,
}) {
  const L = laporan || LAPORAN_RAKA;
  const namaPendek = (L.anak?.nama || "Anak").split(/\s+/).filter(Boolean)[0] || "Anak";
  const hasilStatus = statusAspekDariLaporan(L);
  const aspek = cariAspek(aspekId) || HEART[0];
  const hasil = L.aspek[aspek.id] || { skor: 0, status: "baik", indikator: [], pendukung: [], saran: [] };
  const catatan = CATATAN_STATUS[hasil.status] || CATATAN_STATUS.baik;
  const urutan = HEART.findIndex((a) => a.id === aspek.id);
  const berikutnya = HEART[(urutan + 1) % HEART.length];
  const rumahAspek = tugasRumah.filter((c) => c.aspek === aspek.id);
  const sekolahAspek = tugasSekolah.filter((c) => c.aspek === aspek.id); const nSekolahAspek = sekolahAspek.filter((c) => centang[c.id]).length; return (
    <div className="hp-pad">
      <div className="hp-hurufpilih" role="group" aria-label={tr("Pilih aspek HEART")}>
        {HEART.map((a) => {
          const st = hasilStatus[a.id] || HASIL_RAKA[a.id];
          const aktif = a.id === aspek.id;
          return (
            <button
              key={a.id}
              type="button"
              className={kelas("hp-hpb", `hp-${st}`, aktif && "hp-on")}
              aria-pressed={aktif}
              aria-label={`${tr(a.nama)}: ${tr(STATUS[st].label)}`}
              onClick={() => onPilihAspek(a.id)}
            >
              {a.kode}
            </button>
          );
        })}
      </div>

      <section className="hp-card" aria-labelledby="ortu-a-skor">
        <div className="hp-row">
          <span className={`hp-huruf hp-besar hp-${hasil.status}`} aria-hidden="true">
            {aspek.kode}
          </span>
          <div className="hp-fleks">
            <h3 id="ortu-a-skor" className="hp-ct">
              {tr("Skor")} {hasil.skor} {tr("dari 10")}
            </h3>
            <p className="hp-cm">{tr(aspek.dinilai)}</p>
          </div>
          <PilStatus status={hasil.status} kecil />
        </div>
        <Catatan nada={catatan.nada} ikon={catatan.ikon}>
          {tr(ARTI_SINGKAT[hasil.status])}
        </Catatan>
        <SkalaSkor aspek={aspek} skor={hasil.skor} />
      </section>

      {pantau?.[aspek.id]?.length > 0 && (
        <KartuPantau
          idAspek={aspek.id}
          tanya={tr(PANTAU_RAKA[aspek.id]?.tanya) || tr("Bagaimana {aspek} minggu ini?", { aspek: tr(aspek.nama).toLowerCase() })}
          riwayat={pantau[aspek.id]}
          sudahCek={sudahCek?.[aspek.id]}
          onJawab={(j) => onJawabPantau(aspek.id, j)} /> )}

      <section className="hp-card" aria-labelledby="ortu-a-ind">
        <h3 id="ortu-a-ind" className="hp-ct">
          {tr("Indikator")} {tr(aspek.nama)}
        </h3>
        <ul className="hp-indikator">
          {aspek.indikator.map((namaIndikator, i) => {
            const ind = hasil.indikator[i];
            return (
              <li key={namaIndikator}>
                <div className="hp-row hp-antara">
                  <b className="hp-indnama">{tr(namaIndikator)}</b>
                  <PilStatus status={ind.status} kecil />
                </div>
                <p className="hp-cd">{tr(ind.deskripsi)}</p>
              </li>
            );
          })}
        </ul>
      </section>

      {hasil.status === "baik" && (
        <section className="hp-card hp-manfaat" aria-labelledby="ortu-a-manfaat">
          <h3 id="ortu-a-manfaat" className="hp-ct">
            {tr("Kalau dipertahankan")}
          </h3>
          <p className="hp-cd">{tr(MANFAAT[aspek.id])}</p>
        </section>
      )}

      <section className="hp-card" aria-labelledby="ortu-a-saran">
        <h3 id="ortu-a-saran" className="hp-ct">
          {tr("Yang bisa Ayah/Bunda lakukan")}
        </h3>
        {saranInstrumen?.pembuka ? <p className="hp-cd">{tr(saranInstrumen.pembuka)}</p> : null}
        {saranInstrumen?.tindak_lanjut?.length ? (
          <ol className="hp-saran">
            {saranInstrumen.tindak_lanjut.map((teks, i) => (
              <li key={`tl-${i}`}>
                <span className="hp-num" aria-hidden="true">
                  {i + 1}
                </span>
                <p className="hp-saranjudul" style={{ margin: 0 }}>
                  {tr(teks.replace(/^Tahap\s*\d+\s*:\s*/i, ""))}
                </p>
              </li>
            ))}
          </ol>
        ) : (
          <ol className="hp-saran">
            {(hasil.saran || []).map((s, i) => (
              <li key={s.lakukan}>
                <span className="hp-num" aria-hidden="true">
                  {i + 1}
                </span>
                <details className="hp-saranlipat">
                  <summary className="hp-saranjudul">{tr(s.lakukan)}</summary>
                  <ul>
                    {s.caranya.map((c) => (
                      <li key={c}>{tr(c)}</li>
                    ))}
                  </ul>
                </details>
              </li>
            ))}
          </ol>
        )}
      </section>

      {rumahAspek.length + sekolahAspek.length > 0 && (
        <section className="hp-card" aria-labelledby="ortu-a-tindak">
          <h3 id="ortu-a-tindak" className="hp-ct">
            {tr("Checklist untuk")} {tr(aspek.nama)}
          </h3>
          {rumahAspek.length > 0 && (
            <ul className="hp-tugaslist">
              {rumahAspek.map((c) => (
                <BarisTugas key={c.id} butir={c} selesai={Boolean(centang[c.id])} bisaCentang onCentang={onCentang} />
              ))}
            </ul>
          )}
          {sekolahAspek.length > 0 && (
            <Lipat dalam judul={tr("Di sekolah: {n} dari {m} selesai", { n: nSekolahAspek, m: sekolahAspek.length })}>
              <ul className="hp-tugaslist">
                {sekolahAspek.map((c) => (
                  <BarisTugas key={c.id} butir={c} selesai={Boolean(centang[c.id])} />
                ))}
              </ul>
            </Lipat>
          )}
        </section>
      )}

      <Lipat judul={tr("Kebiasaan sehari-hari {nama}", { nama: namaPendek })}>
        <dl className="hp-faktor">
          {(hasil.pendukung || []).map(([label, nilai]) => (
            <div key={label}>
              <dt>{tr(label)}</dt>
              <dd>{tr(nilai)}</dd>
            </div>
          ))}
        </dl>
      </Lipat>

      <button type="button" className="hp-ghost" onClick={() => onPilihAspek(berikutnya.id)}>
        {tr("Aspek berikutnya:")} {tr(berikutnya.nama)}
        <Ikon nama="kanan" size={18} />
      </button>
    </div>
  );
}
