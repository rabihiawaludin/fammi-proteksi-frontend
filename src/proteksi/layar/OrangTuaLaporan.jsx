import { useRef, useState } from "react";
import { Ikon } from "../komponen";
import { BilahKembali, Catatan, LangkahLaporan, Lipat, MiniLangkah } from "./OrangTuaBagian";
import { isoHariIni, kelas, useFokusBerganti } from "./OrangTuaAlat";
import Kalender from "../bersama/Kalender";
import {
  ISIAN_AWAL,
  JANJI_RESPON,
  JENIS_KEJADIAN,
  KS015,
  LANGKAH_KEJADIAN,
  NAMA_LANGKAH,
  PILIHAN_ANAK,
  PILIHAN_BAHAYA,
  PILIHAN_KAPAN,
  PILIHAN_TEMPAT,
  RIWAYAT_LAPORAN,
  STATUS_TAHAP,
} from "./orangTuaData";
import { localeTanggal, tr } from "../i18n/bahasa.js";

const JUMLAH_LANGKAH = NAMA_LANGKAH.length;

/**
 * Lapor Aman: tiga langkah (apa yang terjadi, cerita singkat, identitas), lalu layar terima kasih
 * dengan kode lacak dan lima langkah alur kejadian. Selalu dibuka dari langkah 1 dengan isian
 * kosong. `onKirim(data)` dijalankan induk (menambah laporan dan memberi tahu Guru BK) dan
 * mengembalikan laporan yang dibuat.
 */
export function LaporAman({
  onKeluar,
  onKirim,
  onBukaTab,
  tampilkanToast,
  keAtas,
  namaOrtu = "Ibu Dewi",
  sebut = "Ibu",
  pilihanAnak,
  anakAwal,
}) {
  const daftarAnak = pilihanAnak?.length ? pilihanAnak : PILIHAN_ANAK;
  const [langkah, setLangkah] = useState(1);
  const [isian, setIsian] = useState(() => ({
    ...ISIAN_AWAL,
    anak: anakAwal && daftarAnak.includes(anakAwal) ? anakAwal : daftarAnak[0] || ISIAN_AWAL.anak,
  }));
  const [terkirim, setTerkirim] = useState(null);
  const [kirimSedang, setKirimSedang] = useState(false);
  const akarRef = useRef(null);
  useFokusBerganti(akarRef, terkirim ? "terkirim" : langkah, "[data-fokus-langkah]");

  const jenisTerpilih = JENIS_KEJADIAN.find((j) => j.label === isian.jenis);
  // Id tingkat tetap Indonesia supaya API dan janji tanggapan tidak rusak saat bahasa Inggris.
  const tingkat = isian.bahaya === 2 ? "Darurat" : jenisTerpilih ? jenisTerpilih.tingkat : "Sedang";
  const bisaLanjut = langkah === 1 ? Boolean(isian.jenis) : true;
  const ceritaRingkas = isian.cerita.trim();
  // "Pilih tanggal" tampil sebagai tanggalnya, mis. "12 Nov"; tanpa tanggal dianggap hari ini.
  const kapanTampil =
    isian.kapan !== "Pilih tanggal"
      ? tr(isian.kapan)
      : isian.tanggal
        ? new Date(`${isian.tanggal}T00:00:00`).toLocaleDateString(localeTanggal(), { day: "numeric", month: "short" })
        : tr("Hari ini");
  const kapan =
    isian.kapan !== "Pilih tanggal"
      ? isian.kapan || "Hari ini"
      : isian.tanggal
        ? new Date(`${isian.tanggal}T00:00:00`).toLocaleDateString(localeTanggal(), { day: "numeric", month: "short" })
        : "Hari ini";
  const ringkasan =
    `${tr(isian.jenis || "Kejadian")} · ${tr(isian.anak)} · ${tr(isian.tempat).toLowerCase()}, ${tr(String(kapanTampil)).toLowerCase()}. ` +
    (ceritaRingkas ? `"${ceritaRingkas}"` : tr("Tanpa cerita tambahan.")) +
    (isian.tanpaNama ? tr(" Dikirim tanpa nama.") : tr(" Atas nama {nama}.", { nama: namaOrtu }));

  function ubahIsian(perubahan) {
    setIsian((lama) => ({ ...lama, ...perubahan }));
  }

  async function lanjut() {
    if (kirimSedang) return;
    if (langkah === 1 && !isian.jenis) {
      tampilkanToast(tr("Pilih dulu apa yang terjadi"));
      return;
    }
    if (langkah < JUMLAH_LANGKAH) {
      setLangkah(langkah + 1);
      keAtas();
      return;
    }
    setKirimSedang(true);
    try {
      const laporan = await onKirim({
        judul: `${isian.jenis} · ${isian.anak}`,
        jenis: isian.jenis,
        anak: isian.anak,
        tingkat,
        tanpaNama: isian.tanpaNama,
        sumber: "Lapor Aman",
        cerita: isian.cerita,
        tempat: isian.tempat,
        kapan,
        tanggal: isian.tanggal || null,
      });
      if (laporan) {
        setTerkirim(laporan);
        keAtas();
      }
    } catch {
      /* toast sudah dari induk */
    } finally {
      setKirimSedang(false);
    }
  }

  function kembali() {
    if (!terkirim && langkah > 1) {
      setLangkah(langkah - 1);
      keAtas();
      return;
    }
    onKeluar();
  }

  return (
    <div ref={akarRef}>
      <BilahKembali judul={tr("Lapor Aman")} onKembali={kembali} />
      {terkirim ? (
        <div className="hp-pad hp-alur">
          <div className="hp-big">
            <span className="hp-ic hp-g hp-icbesar">
              <Ikon nama="centang" size={36} />
            </span>
            <h3 className="hp-h" tabIndex={-1} data-fokus-langkah>
              {tr("Laporan diterima")}
            </h3>
            <p className="hp-cd">{tr("Terima kasih. {sebut} sudah melakukan hal yang benar.", { sebut })}</p>
          </div>
          <section className="hp-card hp-tengah">
            <p className="hp-cm">{tr("Kode lacak")}</p>
            <p className="hp-code">{terkirim.kode}</p>
            <p className="hp-cm">{tr("Simpan kode ini bila {sebut} melapor tanpa nama.", { sebut })}</p>
          </section>
          <section className="hp-card hp-rekognisi" aria-label={tr("Lencana Orang Tua yang Bersuara")}>
            <p className="hp-cm">{tr("Lencana Orang Tua yang Bersuara")}</p>
            <p className="hp-cd">{tr("Hanya {sebut} yang bisa melihat lencana ini. Setelah Guru BK membaca laporan, {sebut} mendapat keping dan XP untuk karakter {sebut} di Sekolah Proteksi.", { sebut })}</p>
          </section>
          <section className="hp-card" aria-labelledby="ortu-l-lanjut">
            <h3 id="ortu-l-lanjut" className="hp-ct">
              {tr("Selanjutnya")}
            </h3>
            <p className="hp-cd">{tr("Sekolah menanggapi")} {tr(JANJI_RESPON[terkirim.tingkat])}{tr(". Pantau di Laporanku.")}</p>
            <MiniLangkah tahap={terkirim.tahap} />
          </section>
          <button type="button" className="hp-btnp" onClick={() => onBukaTab("laporanku")}>
            {tr("Lihat di Laporanku")}
          </button>
          <button type="button" className="hp-ghost" onClick={() => onBukaTab("beranda")}>
            {tr("Kembali ke Beranda")}
          </button>
        </div>
      ) : (
        <div className="hp-pad hp-alur">
          <div className="hp-qhead">
            <span>
              {tr("Langkah")} {langkah} {tr("dari")} {JUMLAH_LANGKAH}
            </span>
            <span>{tr(NAMA_LANGKAH[langkah - 1])}</span>
          </div>
          <div className="hp-prog" aria-hidden="true">
            <span style={{ width: `${Math.round((langkah / JUMLAH_LANGKAH) * 100)}%` }} />
          </div>

          {langkah === 1 && (
            <>
              <h3 className="hp-qtext" tabIndex={-1} data-fokus-langkah>
                {tr("Apa yang terjadi?")}
              </h3>
              <div className="hp-cats" role="group" aria-label={tr("Jenis kejadian")}>
                {JENIS_KEJADIAN.map((j) => {
                  const dipilih = isian.jenis === j.label;
                  return (
                    <button
                      key={j.label}
                      type="button"
                      className={kelas("hp-catb", dipilih && "hp-on")}
                      aria-pressed={dipilih}
                      onClick={() => ubahIsian({ jenis: j.label })}
                    >
                      <span className={kelas("hp-ic", dipilih ? "hp-p" : "hp-r")}>
                        <Ikon nama={j.nama} d={j.d} size={22} />
                      </span>
                      {tr(j.label)}
                    </button>
                  );
                })}
              </div>
              <p className="hp-fl">{tr("Apakah anak dalam bahaya sekarang?")}</p>
              <GrupChip
                label={tr("Anak dalam bahaya sekarang")}
                tataLetak="hp-seg3"
                pilihan={PILIHAN_BAHAYA}
                terpilih={isian.bahaya}
                indeksMerah={2}
                onPilih={(i) => ubahIsian({ bahaya: i })}
              />
              {isian.bahaya === 2 && (
                <Catatan nada="bad" ikon="peringatan">
                  {tr("Amankan anak dulu dan minta bantuan guru piket atau orang dewasa terdekat. Laporan ini langsung diterima Kepala Sekolah.")}
                </Catatan>
              )}
            </>
          )}

          {langkah === 2 && (
            <>
              <h3 className="hp-qtext" tabIndex={-1} data-fokus-langkah>
                {tr("Ceritakan yang {sebut} ketahui", { sebut })}
              </h3>
              <p className="hp-fl">{tr("Anak yang mengalami")}</p>
              <GrupChip
                label={tr("Anak yang mengalami")}
                tataLetak={daftarAnak.length > 2 ? "hp-chips" : "hp-seg2"}
                pilihan={daftarAnak}
                terpilih={Math.max(0, daftarAnak.indexOf(isian.anak))}
                onPilih={(i) => ubahIsian({ anak: daftarAnak[i] })}
              />
              <p className="hp-fl">{tr("Kapan")}</p>
              <GrupChip
                label={tr("Kapan terjadi")}
                tataLetak="hp-chips"
                pilihan={PILIHAN_KAPAN}
                terpilih={PILIHAN_KAPAN.indexOf(isian.kapan)}
                onPilih={(i) => ubahIsian({ kapan: PILIHAN_KAPAN[i] })}
              />
              {isian.kapan === "Pilih tanggal" && (
                <Kalender
                  nilai={isian.tanggal}
                  onPilih={(t) => ubahIsian({ tanggal: t })}
                  maks={isoHariIni()}
                  label={tr("Tanggal kejadian")}
                />
              )}
              <p className="hp-fl">{tr("Di mana")}</p>
              <GrupChip
                label={tr("Tempat kejadian")}
                tataLetak="hp-chips"
                pilihan={PILIHAN_TEMPAT}
                terpilih={PILIHAN_TEMPAT.indexOf(isian.tempat)}
                onPilih={(i) => ubahIsian({ tempat: PILIHAN_TEMPAT[i] })}
              />
              <label className="hp-fl" htmlFor="ortu-cerita">
                {tr("Cerita singkat")}
              </label>
              <textarea
                id="ortu-cerita"
                className="hp-inp"
                rows={4}
                placeholder={tr("Tulis kata-kata anak apa adanya. Contoh: Aku didorong kakak kelas pas antre jajan.")}
                value={isian.cerita}
                onChange={(e) => ubahIsian({ cerita: e.target.value })}
              />
              <button
                type="button"
                className="hp-ghost"
                onClick={() => tampilkanToast(tr("Rekaman suara atau foto bisa dilampirkan. Berkas hanya dibuka tim penanganan."))} >
                <Ikon nama="mik" size={20} />
                {tr("Tambah rekaman suara atau foto")}
              </button>
            </>
          )}

          {langkah === 3 && (
            <>
              <h3 className="hp-qtext" tabIndex={-1} data-fokus-langkah>
                {tr("Kirim dengan nama atau tanpa nama?")}
              </h3>
              <button
                type="button"
                className={kelas("hp-radio", !isian.tanpaNama && "hp-on")}
                aria-pressed={!isian.tanpaNama}
                onClick={() => ubahIsian({ tanpaNama: false })}
              >
                <span className="hp-rdot" />
                <span>
                  <b>{tr("Tampilkan nama saya ke tim penanganan")}</b>
                  <span className="hp-t">{tr("Disarankan. Sekolah bisa langsung mengabari perkembangan.")}</span>
                </span>
              </button>
              <button
                type="button"
                className={kelas("hp-radio", isian.tanpaNama && "hp-on")}
                aria-pressed={isian.tanpaNama}
                onClick={() => ubahIsian({ tanpaNama: true })}
              >
                <span className="hp-rdot" />
                <span>
                  <b>{tr("Kirim tanpa nama")}</b>
                  <span className="hp-t">{tr("{sebut} tetap bisa memantau lewat kode lacak.", { sebut })}</span>
                </span>
              </button>
              <section className="hp-card">
                <h4 className="hp-ct">{tr("Ringkasan laporan")}</h4>
                <p className="hp-cd">{ringkasan}</p>
                <p className="hp-cm">{tr("Sekolah menanggapi")} {tr(JANJI_RESPON[tingkat])}.</p>
              </section>
              <Catatan nada="info" ikon="gembok">
                {tr("Laporan hanya dibaca tim penanganan sekolah. Pihak yang dilaporkan tidak diberi tahu siapa pelapornya.")}
              </Catatan>
            </>
          )}

          <button
            type="button"
            className={kelas("hp-btnp", (!bisaLanjut || kirimSedang) && "hp-off")}
            aria-disabled={!bisaLanjut || kirimSedang || undefined}
            aria-busy={kirimSedang || undefined}
            disabled={kirimSedang}
            onClick={lanjut}
          >
            {kirimSedang ? (
              <>
                <span className="hp-spin" aria-hidden="true" />
                {tr("Mengirim…")}
              </>
            ) : langkah === JUMLAH_LANGKAH ? ( tr("Kirim laporan") ) : ( tr("Lanjut") )}
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * Laporanku: tombol laporan baru paling atas, laporan aktif (live = family/kasus saja; demo
 * menyertakan KS-015), pesan dari sekolah, dan riwayat yang dilipat (demo).
 */
export function Laporanku({
  laporanBaru,
  pesan,
  onBalas,
  onLapor,
  tampilkanToast,
  live = false,
  memuat = false,
  namaAnak = "Raka",
  bisaPesan = false,
  kodePesan = null,
}) {
  const [balasan, setBalasan] = useState("");
  const namaPendek = (namaAnak || "Anak").split(/\s+/).filter(Boolean)[0] || "Anak";
  const aktif = live ? laporanBaru.filter((l) => l.tahap !== "selesai") : laporanBaru;
  const selesaiLive = live ? laporanBaru.filter((l) => l.tahap === "selesai") : [];
  const tampilPesan = !live || bisaPesan;
  const judulPesan = live
    ? tr("Pesan dari sekolah{kode}", { kode: kodePesan ? ` · ${kodePesan}` : "" })
    : tr("Pesan dari sekolah · {kode}", { kode: KS015.kode });
  const tampilSkeleton = live && memuat && aktif.length === 0;

  function kirimBalasan() {
    const teks = balasan.trim();
    if (!teks) {
      tampilkanToast(tr("Tulis balasannya dulu"));
      return;
    }
    onBalas(teks);
    setBalasan("");
  }

  return (
    <div className="hp-pad">
      <button type="button" className="hp-ghost hp-merah" onClick={onLapor}>
        <Ikon nama="perisaiCentang" size={20} />
        {tr("Buat laporan baru")}
      </button>

      {tampilSkeleton ? (
        <div className="hp-skeldaftar" aria-busy="true" aria-label={tr("Memuat laporan")}>
          {[0, 1, 2].map((i) => (
            <div key={i} className="hp-card hp-skel" aria-hidden="true">
              <span className="hp-skelbatang" />
              <span className="hp-skelbatang pendek" />
            </div>
          ))}
        </div>
      ) : (
        <>
          {aktif.map((l) => (
            <KartuLaporan key={l.kode || l.id} laporan={l} />
          ))}
          {!live && <KartuLaporan laporan={KS015} />}
          {live && aktif.length === 0 && (
            <p className="hp-cd">{tr("Belum ada laporan aktif. Buat laporan baru bila anak tidak aman.")}</p>
          )}
        </>
      )}

      {tampilPesan && (
        <section className="hp-card" aria-labelledby="ortu-l-pesan">
          <h3 id="ortu-l-pesan" className="hp-ct">
            {judulPesan}
          </h3>
          <div className="hp-msgs">
            {pesan.length === 0 ? (
              <p className="hp-cd">{tr("Belum ada pesan. Tulis bila ingin menyapa sekolah.")}</p>
            ) : ( pesan.map((m, i) => (
                <div key={m.id || i} className={kelas("hp-msg", m.saya ? "hp-out" : "hp-in")}>
                  <b>{m.dari}</b>
                  {m.teks}
                </div>
              ))
            )}
          </div>
          <div className="hp-reply">
            <label htmlFor="ortu-balasan" className="sr">
              {tr("Balas pesan")}
            </label>
            <input
              id="ortu-balasan"
              className="hp-inp"
              placeholder={tr("Balas pesan")}
              value={balasan}
              onChange={(e) => setBalasan(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") kirimBalasan();
              }}
            />
            <button type="button" className="hp-send" aria-label={tr("Kirim balasan")} onClick={kirimBalasan}>
              <Ikon nama="kirim" size={22} />
            </button>
          </div>
        </section>
      )}

      {!live && (
        <Lipat judul={tr("Riwayat kejadian {nama}", { nama: namaPendek })} ket={tr("{n} laporan sudah selesai", { n: RIWAYAT_LAPORAN.length })}>
          <ul className="hp-riwayat">
            {RIWAYAT_LAPORAN.map((r) => (
              <li key={r.kode}>
                <div className="hp-fleks">
                  <p className="hp-rwjudul">{tr(r.judul)}</p>
                  <p className="hp-cm">
                    {r.kode} · {tr(r.tanggal)}, {tr(r.oleh)}
                  </p>
                </div>
                <span className="pill sm ok">{tr("Selesai")} {tr(r.selesai)}</span>
              </li>
            ))}
          </ul>
        </Lipat>
      )}

      {live && selesaiLive.length > 0 && (
        <Lipat judul={tr("Riwayat kejadian {nama}", { nama: namaPendek })} ket={tr("{n} laporan sudah selesai", { n: selesaiLive.length })}>
          <ul className="hp-riwayat">
            {selesaiLive.map((r) => (
              <li key={r.kode || r.id}>
                <div className="hp-fleks">
                  <p className="hp-rwjudul">{tr(r.judul || r.topik || r.kode)}</p>
                  <p className="hp-cm">{r.kode}</p>
                </div>
                <span className="pill sm ok">{tr("Selesai")}</span>
              </li>
            ))}
          </ul>
        </Lipat>
      )}
    </div>
  );
}

/**
 * Kartu satu laporan: judul, tahap sekarang, janji waktu, ruas kemajuan, dan penanggung jawab. Lima
 * langkah lengkap dengan jam dan keterangannya dilipat.
 */
function KartuLaporan({ laporan }) {
  const tahap = LANGKAH_KEJADIAN.find((l) => l.id === laporan.tahap);
  const idJudul = `ortu-lap-${laporan.kode}`;
  return (
    <section className="hp-card" aria-labelledby={idJudul}>
      <div className="hp-row hp-atas">
        <div className="hp-fleks">
          <h3 id={idJudul} className="hp-ct">
            {tr(laporan.judul)}
          </h3>
          <p className="hp-cm">
            {laporan.kode} · {tr(laporan.dikirim)}
          </p>
        </div>
        <span className={`pill sm ${laporan.tahap === "triage" ? "warn" : "mid"}`}>{tr(STATUS_TAHAP[laporan.tahap] || tahap?.label)}</span>
      </div>
      {laporan.sla?.judul ? (
        <div className="hp-sla">
          <Ikon nama="jam" size={18} />
          <b>{tr(laporan.sla.judul)}</b>
        </div>
      ) : null}
      <MiniLangkah tahap={laporan.tahap || "triage"} />
      {laporan.penangan?.length ? (
        <p className="hp-cd">
          {tr("Ditangani")} {laporan.penangan.map((p) => `${p.nama} (${tr(p.peran)})`).join(tr(" dan "))}.
        </p>
      ) : null}
      <Lipat dalam judul={tr("Lihat semua langkah")}>
        <LangkahLaporan tahap={laporan.tahap || "triage"} langkah={laporan.langkah || {}} />
      </Lipat>
    </section>
  );
}

/**
 * Deret tombol pilihan tunggal (Lapor Aman). `terpilih` dan `onPilih` memakai indeks pilihan;
 * `indeksMerah` diberi warna merah saat terpilih (jawaban Ya untuk anak dalam bahaya).
 */
function GrupChip({ label, tataLetak, pilihan, terpilih, onPilih, indeksMerah = -1 }) {
  return (
    <div className={tataLetak} role="group" aria-label={label}>
      {pilihan.map((teks, i) => {
        const dipilih = i === terpilih;
        return (
          <button
            key={teks}
            type="button"
            className={kelas("hp-chipb", dipilih && "hp-on", dipilih && i === indeksMerah && "hp-y")}
            aria-pressed={dipilih}
            onClick={() => onPilih(i)}
          >
            {tr(teks)}
          </button>
        );
      })}
    </div>
  );
}
