import { useEffect, useMemo, useRef, useState } from "react";
import { tr } from "../i18n/bahasa.js";
import { useProteksi } from "../konteks";
import { Ikon, KepalaLaci, Laci, MuatLayar, Segmen } from "../komponen";
import { HurufHeart, PilStatus } from "../bersama/HeartKecil";
import {
  apiAktif,
  apiHapusTemplateWa,
  apiKirimWa,
  apiPasscodeBaru,
  apiPesanWaSiswa,
  apiPesanWaTemplate,
  apiSimpanTemplateWa,
} from "../api/client";
import {
  DEMO_SISWA,
  FILTER_STATUS,
  KODE_WA,
  TEMPLATE_BAWAAN,
  akunAktif,
  isiDemo,
  kodeAsing,
  pakaiPasscode,
  ringkasSiswa,
  saringSiswa,
  statusSiswa,
} from "./siswaWaData";
import { pesanGagalUnduh, unduhLaporanHeart } from "../pdf/unduhLaporan";
import css from "./SiswaWali.module.css";

const LABEL_TUJUAN = { ortu: "Orang tua", siswa: "Siswa" };

/**
 * Menu Siswa wali kelas: siswa binaan dengan kondisi HEART, lalu pesan WhatsApp ke orang tua
 * (semua jenjang) atau ke siswa (SMP ke atas). WhatsApp dibuka tanpa nomor; wali kelas memilih
 * kontaknya sendiri, teks sudah terisi. Template disimpan per wali kelas.
 */
export default function SiswaWali() {
  const { modeDemo, user, toast } = useProteksi();
  const live = !modeDemo && apiAktif();
  const [muat, setMuat] = useState(live);
  const [gagal, setGagal] = useState(false);
  const [data, setData] = useState(live ? null : DEMO_SISWA);
  const [template, setTemplate] = useState({
    ortu: { isi: TEMPLATE_BAWAAN.ortu, bawaan: true },
    siswa: { isi: TEMPLATE_BAWAAN.siswa, bawaan: true },
  });
  const [status, setStatus] = useState("semua");
  const [cari, setCari] = useState("");
  const [laci, setLaci] = useState(null);
  const [mengunduh, setMengunduh] = useState(null);

  useEffect(() => {
    if (!live) return undefined;
    let hidup = true;
    Promise.all([apiPesanWaSiswa(), apiPesanWaTemplate()])
      .then(([siswa, tpl]) => {
        if (!hidup) return;
        setData(siswa);
        if (tpl?.data) setTemplate(tpl.data);
      })
      .catch(() => hidup && setGagal(true))
      .finally(() => hidup && setMuat(false));
    return () => {
      hidup = false;
    };
  }, [live]);

  async function unduh(s) {
    setMengunduh(s.id);
    try {
      await unduhLaporanHeart(s.heart.id);
      toast(tr("PDF hasil {nama} terunduh.", { nama: s.nama }));
    } catch (err) {
      toast(pesanGagalUnduh(err));
    } finally {
      setMengunduh(null);
    }
  }

  /** Akun kembali memakai passcode sesudah wali kelas membuatkan yang baru. */
  function tandaiPasscodeBaru(id, tujuan) {
    const ubah = (s) =>
      s.id !== id ? s : tujuan === "siswa" ? { ...s, siswa_akun_aktif: false } : { ...s, ortu: { ...s.ortu, akun_aktif: false } };
    setData((d) => ({ ...d, data: d.data.map(ubah) }));
    setLaci((l) => l && { ...l, siswa: ubah(l.siswa) });
  }

  const daftar = useMemo(() => data?.data || [], [data]);
  const n = useMemo(() => ringkasSiswa(daftar), [daftar]);
  const tampil = useMemo(() => saringSiswa(daftar, { status, cari }), [daftar, status, cari]);
  const kelas = [...new Set(daftar.map((s) => s.kelas).filter(Boolean))].join(", "); const bolehSiswa = Boolean(data?.boleh_siswa); if (muat) return <MuatLayar eyebrow={tr("Siswa")} judul={tr("Mengambil daftar siswa")} baris={6} />; return (
    <div className={`isi ${css.layar}`}>
      <section className="titlerow">
        <div>
          <p className="eyebrow">{kelas ? tr("Wali kelas {kelas}", { kelas }) : tr("Wali kelas")}</p>
          <h1 className="h1" data-judul-layar="">
            {tr("Siswa")}
          </h1>
          <p className="lead">
            {bolehSiswa
              ? tr("Kirim kabar hasil screening dan akun aplikasi ke orang tua atau siswa lewat WhatsApp.")
              : tr("Kirim kabar hasil screening dan akun aplikasi ke orang tua lewat WhatsApp.")}
          </p>
        </div>
      </section>

      {gagal ? (
        <p className="reco bad" role="alert">
          {tr("Daftar siswa gagal dimuat. Muat ulang halaman.")}
        </p>
      ) : (
        <>
          <section className="swAngka" aria-label={tr("Ringkasan kelas")}>
            <Angka label={tr("Perlu Perhatian Lebih")} nilai={n.waspada} nada="bad" />
            <Angka label={tr("Perlu Diperhatikan")} nilai={n.perhatian} nada="warn" />
            <Angka label={tr("Belum ikut screening")} nilai={n.belum} nada="gray" />
            <Angka label={tr("Total siswa")} nilai={n.total} />
          </section>

          <section className="card tcard" aria-labelledby="sw-daftar">
            <div className="swAlat">
              <h2 id="sw-daftar" className="swJudul">
                {tr("Daftar siswa")}
              </h2>
              <label className="swCari">
                <Ikon nama="cari" size={16} />
                <span className="sr">{tr("Cari nama siswa atau orang tua")}</span>
                <input
                  type="search"
                  className="inp"
                  placeholder={tr("Cari nama siswa atau orang tua")}
                  value={cari}
                  onChange={(e) => setCari(e.target.value)} />
              </label>
            </div>
            <Segmen label={tr("Saring status")} pilihan={FILTER_STATUS} nilai={status} onPilih={setStatus} className="swSeg" />

            {daftar.length === 0 ? (
              <p className="swKosong">{tr("Belum ada siswa di kelas Anda. Data siswa masuk lewat import sekolah.")}</p>
            ) : tampil.length === 0 ? (
              <p className="swKosong">{tr("Tidak ada siswa yang cocok. Ganti saringan atau kata pencarian.")}</p>
            ) : (
              <div className="tbox">
                <table className="tbl swTabel">
                  <thead>
                    <tr>
                      <th scope="col">{tr("No")}</th>
                      <th scope="col">{tr("Nama siswa")}</th>
                      <th scope="col">{tr("Kondisi HEART")}</th>
                      <th scope="col">{tr("Kirim via WhatsApp")}</th>
                      {live ? <th scope="col">{tr("PDF hasil")}</th> : null}
                    </tr>
                  </thead>
                  <tbody>
                    {tampil.map((s, i) => (
                      <tr key={s.id}>
                        <td className="swNo">{i + 1}</td>
                        <td>
                          <span className="swNama">{s.nama}</span>
                          <span className="swOrtu">{s.ortu?.nama ? tr("Orang tua: {nama}", { nama: s.ortu.nama }) : tr("Orang tua belum terhubung")}</span>
                        </td>
                        <td>
                          <span className="swHeart">
                            <PilStatus status={statusSiswa(s)} kecil />
                            {s.heart ? <HurufHeart heart={s.heart.aspek} /> : null}
                          </span>
                        </td>
                        <td>
                          <span className="swAksi">
                            <button type="button" className="ghost sm" disabled={s.tertahan} onClick={() => setLaci({ siswa: s, tujuan: "ortu" })}>
                              <Ikon nama="obrolan" size={16} />
                              {tr("Orang tua")}
                            </button>
                            {bolehSiswa ? (
                              <button type="button" className="ghost sm" onClick={() => setLaci({ siswa: s, tujuan: "siswa" })}>
                                <Ikon nama="obrolan" size={16} />
                                {tr("Siswa")}
                              </button>
                            ) : null}
                          </span>
                          {s.tertahan ? <span className="swTahan">{tr("Ada tanda bahaya, menunggu dicek Guru BK")}</span> : null}
                        </td>
                        {live ? (
                          <td>
                            {s.heart?.id ? (
                              <button
                                type="button"
                                className="ghost sm"
                                disabled={s.tertahan || mengunduh !== null}
                                aria-label={tr("Unduh PDF hasil {nama}", { nama: s.nama })}
                                onClick={() => unduh(s)}
                              >
                                <Ikon nama="unduh" size={16} />
                                {mengunduh === s.id ? tr("Menyiapkan...") : tr("Unduh")}
                              </button>
                            ) : null}
                          </td>
                        ) : null}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      {laci ? (
        <LaciPesan
          key={laci.siswa.id}
          siswa={laci.siswa}
          tujuanAwal={laci.tujuan}
          bolehSiswa={bolehSiswa}
          template={template}
          setTemplate={setTemplate}
          live={live}
          namaWalas={user?.name}
          toast={toast}
          onPasscodeBaru={tandaiPasscodeBaru}
          onTutup={() => setLaci(null)}
        />
      ) : null}
    </div>
  );
}

function Angka({ label, nilai, nada }) {
  return (
    <div className="swKotak">
      <span className={`swTitik ${nada || ""}`} aria-hidden="true" />
      <span className="swKotakLabel">{label}</span>
      <b className="swKotakNilai">{nilai}</b>
    </div>
  );
}

function LaciPesan({ siswa, tujuanAwal, bolehSiswa, template, setTemplate, live, namaWalas, toast, onPasscodeBaru, onTutup }) {
  const [tujuan, setTujuan] = useState(tujuanAwal);
  const [isi, setIsi] = useState(() => ({ ortu: template.ortu.isi, siswa: template.siswa.isi }));
  const [kirim, setKirim] = useState(false);
  const [simpan, setSimpan] = useState(false);
  const [hasil, setHasil] = useState(null);
  const [passcode, setPasscode] = useState(null);
  const areaRef = useRef(null);
  const teks = isi[tujuan];
  const asing = kodeAsing(teks);
  const aktif = akunAktif(siswa, tujuan);
  const tertahan = tujuan === "ortu" && Boolean(siswa.tertahan);
  const berubah = teks !== template[tujuan].isi;
  const penerima = tujuan === "siswa" ? siswa.nama : siswa.ortu?.nama || tr("orang tua {nama}", { nama: siswa.nama });

  function ubah(nilai) {
    setIsi((x) => ({ ...x, [tujuan]: nilai }));
    setHasil(null);
  }

  function sisipkan(kode) {
    const el = areaRef.current;
    const awal = el?.selectionStart ?? teks.length;
    const akhir = el?.selectionEnd ?? teks.length;
    ubah(`${teks.slice(0, awal)}[${kode}]${teks.slice(akhir)}`);
    requestAnimationFrame(() => {
      el?.focus();
      const pos = awal + kode.length + 2;
      el?.setSelectionRange(pos, pos);
    });
  }

  async function simpanPesan() {
    if (asing.length) return;
    if (!live) {
      setTemplate((t) => ({ ...t, [tujuan]: { isi: teks, bawaan: false } }));
      toast(tr("Pesan tersimpan untuk siswa lain juga."));
      return;
    }
    setSimpan(true);
    try {
      const res = await apiSimpanTemplateWa(tujuan, teks);
      setTemplate((t) => ({ ...t, [tujuan]: { ...t[tujuan], isi: res.isi, bawaan: false } }));
      toast(tr("Pesan tersimpan untuk siswa lain juga."));
    } catch (err) {
      toast(err.message || tr("Pesan belum tersimpan. Coba lagi."));
    } finally {
      setSimpan(false);
    }
  }

  async function kembalikan() {
    const bawaan = template[tujuan].bawaan_isi || TEMPLATE_BAWAAN[tujuan];
    if (live) {
      try {
        await apiHapusTemplateWa(tujuan);
      } catch (err) {
        toast(err.message || tr("Pesan bawaan belum bisa dipulihkan. Coba lagi."));
        return;
      }
    }
    setTemplate((t) => ({ ...t, [tujuan]: { ...t[tujuan], isi: bawaan, bawaan: true } }));
    ubah(bawaan);
    toast(tr("Pesan dikembalikan ke bawaan Fammi."));
  }

  async function buatPasscode() {
    setPasscode("simpan");
    try {
      await apiPasscodeBaru({ student_id: siswa.id, tujuan });
      onPasscodeBaru(siswa.id, tujuan);
      setHasil(null);
      toast(tr("Passcode baru siap. Kirim pesan untuk membagikannya."));
    } catch (err) {
      toast(err.message || tr("Passcode baru belum bisa dibuat. Coba lagi."));
    } finally {
      setPasscode(null);
    }
  }

  async function kirimPesan() {
    if (asing.length || tertahan) return;
    if (!live) {
      const teksJadi = isiDemo(teks, siswa, tujuan, namaWalas || undefined);
      const url = `https://wa.me/?text=${encodeURIComponent(teksJadi)}`;
      setHasil({ url, sandi_baru: false });
      window.open(url, "_blank", "noopener");
      return;
    }
    // Jendela dibuka sebelum menunggu jawaban supaya tidak diblokir peramban.
    const jendela = window.open("", "_blank");
    setKirim(true);
    try {
      const res = await apiKirimWa({ student_id: siswa.id, tujuan, isi: teks });
      setHasil(res);
      if (jendela) {
        jendela.opener = null;
        jendela.location.href = res.url;
      }
      if (res.sandi_baru) toast(tr("Passcode baru ikut di pesan. Passcode yang dibagikan sebelumnya tidak berlaku."));
    } catch (err) {
      jendela?.close();
      toast(err.message || tr("Pesan belum bisa dibuat. Coba lagi."));
    } finally {
      setKirim(false);
    }
  }

  return (
    <Laci label={tr("Kirim via WhatsApp")} labelTutup={tr("Tutup pesan")} onTutup={onTutup} lebar={560}>
      <KepalaLaci
        awal={
          <span className="tile ok hdr" aria-hidden="true">
            <Ikon nama="obrolan" size={16} />
          </span>
        }
        judul={tr("Kirim via WhatsApp")}
        sub={tr("Untuk {nama}. Pilih kontaknya di WhatsApp, teks sudah terisi.", { nama: penerima })}
        onTutup={onTutup}
      />
      <div className={`${css.layar} swLaci`}>
        {bolehSiswa ? (
          <Segmen
            label={tr("Kirim ke")}
            pilihan={[
              { id: "ortu", label: LABEL_TUJUAN.ortu },
              { id: "siswa", label: LABEL_TUJUAN.siswa },
            ]}
            nilai={tujuan}
            onPilih={(id) => {
              setTujuan(id);
              setHasil(null);
              setPasscode(null);
            }}
          />
        ) : null}

        {tertahan ? (
          <p className="reco bad">{tr("Ada tanda bahaya yang belum dicek Guru BK. Pesan ke orang tua bisa dikirim sesudah dicek.")}</p>
        ) : tujuan === "ortu" && statusSiswa(siswa) === "waspada" ? (
          <p className="reco info">{tr("Hasilnya Perlu Perhatian Lebih. Bicarakan dulu dengan orang tua sebelum mengirim pesan ini.")}</p>
        ) : null}

        <div className="fld">
          <label className="flabel" htmlFor="sw-isi">
            {tujuan === "siswa" ? tr("Pesan untuk siswa") : tr("Pesan untuk orang tua")}
          </label>
          <textarea
            id="sw-isi"
            ref={areaRef}
            className="inp swIsi"
            rows={14}
            value={teks}
            onChange={(e) => ubah(e.target.value)} aria-describedby="sw-aturan" />
          <p id="sw-aturan" className="reco info swAturan">
            <Ikon nama="peringatan" size={16} />
            {tr("Jangan ubah kata di dalam kurung siku [ ]. Kata itu diisi otomatis untuk tiap siswa.")}
          </p>
          {asing.length ? (
            <p className="reco bad" role="alert">
              {tr("Kode [{kode}] tidak dikenal. Kembalikan kode yang di dalam kurung siku.", { kode: asing.join("], [") })}
            </p>
          ) : null}
        </div>

        <div className="swKode" role="group" aria-label={tr("Sisipkan kode isian")}>
          {Object.entries(KODE_WA).map(([kode, arti]) => (
            <button key={kode} type="button" className="swChip" title={tr(arti)} onClick={() => sisipkan(kode)}>
              {`[${kode}]`}
            </button>
          ))}
        </div>

        {live && aktif ? (
          <div className="swPasscode">
            <p className="swKet">
              {passcode
                ? tr("Password lamanya tidak berlaku lagi dan pemilik akun membuat password baru. Lanjut?")
                : tr("Akun sudah aktif dan memakai password sendiri. Lupa password? Buatkan passcode baru.")}
            </p>
            {passcode ? (
              <button type="button" className="ghost sm" onClick={() => setPasscode(null)} disabled={passcode === "simpan"}>
                {tr("Batal")}
              </button>
            ) : null}
            <button type="button" className="ghost sm" onClick={() => (passcode ? buatPasscode() : setPasscode("tanya"))} disabled={passcode === "simpan"}>
              {passcode ? tr("Ya, buat") : tr("Buat passcode baru")}
            </button>
          </div>
        ) : pakaiPasscode(teks) ? (
          <p className="swKet">{tr("Passcode hanya untuk masuk pertama kali. Sesudah itu penerima membuat password sendiri.")}</p>
        ) : null}

        {hasil ? (
          <p className="reco ok swHasil">
            {tr("Pesan siap. ")}
            {tr("WhatsApp tidak terbuka?")}{" "}
            <a href={hasil.url} target="_blank" rel="noreferrer">
              {tr("Buka WhatsApp")}
            </a>
          </p>
        ) : null}

        <div className="swTombol">
          {!template[tujuan].bawaan ? (
            <button type="button" className="ghost sm" onClick={kembalikan}>
              {tr("Kembalikan bawaan")}
            </button>
          ) : null}
          <span className="swSela" />
          <button type="button" className="ghost" onClick={simpanPesan} disabled={simpan || !berubah || asing.length > 0}>
            <Ikon nama="unduh" size={16} />
            {simpan ? tr("Menyimpan...") : tr("Simpan pesan")}
          </button>
          <button type="button" className={`btnp${asing.length || tertahan ? " off" : ""}`} onClick={kirimPesan} disabled={kirim || tertahan || asing.length > 0}>
            <Ikon nama="kirim" size={16} />
            {kirim ? tr("Menyiapkan...") : tr("Kirim via WhatsApp")}
          </button>
        </div>
      </div>
    </Laci>
  );
}
