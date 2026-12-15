import { useEffect, useMemo, useRef, useState } from "react";
import { useProteksi } from "../konteks";
import { Ikon, KepalaLaci, Laci, MuatLayar, Segmen } from "../komponen";
import { HurufHeart, PilStatus } from "../bersama/HeartKecil";
import {
  apiAktif,
  apiHapusTemplateWa,
  apiKirimWa,
  apiPesanWaSiswa,
  apiPesanWaTemplate,
  apiSimpanTemplateWa,
} from "../api/client";
import {
  DEMO_SISWA,
  FILTER_STATUS,
  KODE_WA,
  TEMPLATE_BAWAAN,
  isiDemo,
  kodeAsing,
  ringkasSiswa,
  saringSiswa,
  statusSiswa,
} from "./siswaWaData";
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

  const daftar = useMemo(() => data?.data || [], [data]);
  const n = useMemo(() => ringkasSiswa(daftar), [daftar]);
  const tampil = useMemo(() => saringSiswa(daftar, { status, cari }), [daftar, status, cari]);
  const kelas = [...new Set(daftar.map((s) => s.kelas).filter(Boolean))].join(", ");
  const bolehSiswa = Boolean(data?.boleh_siswa);

  if (muat) return <MuatLayar eyebrow="Siswa" judul="Mengambil daftar siswa" baris={6} />;

  return (
    <div className={`isi ${css.layar}`}>
      <section className="titlerow">
        <div>
          <p className="eyebrow">{kelas ? `Wali kelas ${kelas}` : "Wali kelas"}</p>
          <h1 className="h1" data-judul-layar="">
            Siswa
          </h1>
          <p className="lead">
            {bolehSiswa
              ? "Kirim kabar hasil screening dan akun aplikasi ke orang tua atau siswa lewat WhatsApp."
              : "Kirim kabar hasil screening dan akun aplikasi ke orang tua lewat WhatsApp."}
          </p>
        </div>
      </section>

      {gagal ? (
        <p className="reco bad" role="alert">
          Daftar siswa gagal dimuat. Muat ulang halaman.
        </p>
      ) : (
        <>
          <section className="swAngka" aria-label="Ringkasan kelas">
            <Angka label="Perlu Perhatian Lebih" nilai={n.waspada} nada="bad" />
            <Angka label="Perlu Diperhatikan" nilai={n.perhatian} nada="warn" />
            <Angka label="Belum ikut screening" nilai={n.belum} nada="gray" />
            <Angka label="Total siswa" nilai={n.total} />
          </section>

          <section className="card tcard" aria-labelledby="sw-daftar">
            <div className="swAlat">
              <h2 id="sw-daftar" className="swJudul">
                Daftar siswa
              </h2>
              <label className="swCari">
                <Ikon nama="cari" size={16} />
                <span className="sr">Cari nama siswa atau orang tua</span>
                <input
                  type="search"
                  className="inp"
                  placeholder="Cari nama siswa atau orang tua"
                  value={cari}
                  onChange={(e) => setCari(e.target.value)}
                />
              </label>
            </div>
            <Segmen label="Saring status" pilihan={FILTER_STATUS} nilai={status} onPilih={setStatus} className="swSeg" />

            {daftar.length === 0 ? (
              <p className="swKosong">Belum ada siswa di kelas Anda. Data siswa masuk lewat import sekolah.</p>
            ) : tampil.length === 0 ? (
              <p className="swKosong">Tidak ada siswa yang cocok. Ganti saringan atau kata pencarian.</p>
            ) : (
              <div className="tbox">
                <table className="tbl swTabel">
                  <thead>
                    <tr>
                      <th scope="col">No</th>
                      <th scope="col">Nama siswa</th>
                      <th scope="col">Kondisi HEART</th>
                      <th scope="col">Kirim via WhatsApp</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tampil.map((s, i) => (
                      <tr key={s.id}>
                        <td className="swNo">{i + 1}</td>
                        <td>
                          <span className="swNama">{s.nama}</span>
                          <span className="swOrtu">{s.ortu?.nama ? `Orang tua: ${s.ortu.nama}` : "Orang tua belum terhubung"}</span>
                        </td>
                        <td>
                          <span className="swHeart">
                            <PilStatus status={statusSiswa(s)} kecil />
                            {s.heart ? <HurufHeart heart={s.heart.aspek} /> : null}
                          </span>
                        </td>
                        <td>
                          <span className="swAksi">
                            <button type="button" className="ghost sm" onClick={() => setLaci({ siswa: s, tujuan: "ortu" })}>
                              <Ikon nama="obrolan" size={16} />
                              Orang tua
                            </button>
                            {bolehSiswa ? (
                              <button type="button" className="ghost sm" onClick={() => setLaci({ siswa: s, tujuan: "siswa" })}>
                                <Ikon nama="obrolan" size={16} />
                                Siswa
                              </button>
                            ) : null}
                          </span>
                        </td>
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

function LaciPesan({ siswa, tujuanAwal, bolehSiswa, template, setTemplate, live, namaWalas, toast, onTutup }) {
  const [tujuan, setTujuan] = useState(tujuanAwal);
  const [isi, setIsi] = useState(() => ({ ortu: template.ortu.isi, siswa: template.siswa.isi }));
  const [kirim, setKirim] = useState(false);
  const [simpan, setSimpan] = useState(false);
  const [hasil, setHasil] = useState(null);
  const areaRef = useRef(null);
  const teks = isi[tujuan];
  const asing = kodeAsing(teks);
  const berubah = teks !== template[tujuan].isi;
  const penerima = tujuan === "siswa" ? siswa.nama : siswa.ortu?.nama || `orang tua ${siswa.nama}`;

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
      toast("Pesan tersimpan untuk siswa lain juga.");
      return;
    }
    setSimpan(true);
    try {
      const res = await apiSimpanTemplateWa(tujuan, teks);
      setTemplate((t) => ({ ...t, [tujuan]: { ...t[tujuan], isi: res.isi, bawaan: false } }));
      toast("Pesan tersimpan untuk siswa lain juga.");
    } catch (err) {
      toast(err.message || "Pesan belum tersimpan. Coba lagi.");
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
        toast(err.message || "Pesan bawaan belum bisa dipulihkan. Coba lagi.");
        return;
      }
    }
    setTemplate((t) => ({ ...t, [tujuan]: { ...t[tujuan], isi: bawaan, bawaan: true } }));
    ubah(bawaan);
    toast("Pesan dikembalikan ke bawaan Fammi.");
  }

  async function kirimPesan() {
    if (asing.length) return;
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
      if (res.sandi_baru) toast("Sandi baru dibuat dan ikut di pesan. Sandi lama tidak berlaku lagi.");
    } catch (err) {
      jendela?.close();
      toast(err.message || "Pesan belum bisa dibuat. Coba lagi.");
    } finally {
      setKirim(false);
    }
  }

  return (
    <Laci label="Kirim via WhatsApp" labelTutup="Tutup pesan" onTutup={onTutup} lebar={560}>
      <KepalaLaci
        awal={
          <span className="tile ok hdr" aria-hidden="true">
            <Ikon nama="obrolan" size={16} />
          </span>
        }
        judul="Kirim via WhatsApp"
        sub={`Untuk ${penerima}. Pilih kontaknya di WhatsApp, teks sudah terisi.`}
        onTutup={onTutup}
      />
      <div className={`${css.layar} swLaci`}>
        {bolehSiswa ? (
          <Segmen
            label="Kirim ke"
            pilihan={[
              { id: "ortu", label: LABEL_TUJUAN.ortu },
              { id: "siswa", label: LABEL_TUJUAN.siswa },
            ]}
            nilai={tujuan}
            onPilih={(id) => {
              setTujuan(id);
              setHasil(null);
            }}
          />
        ) : null}

        <div className="fld">
          <label className="flabel" htmlFor="sw-isi">
            {`Pesan untuk ${LABEL_TUJUAN[tujuan].toLowerCase()}`}
          </label>
          <textarea
            id="sw-isi"
            ref={areaRef}
            className="inp swIsi"
            rows={14}
            value={teks}
            onChange={(e) => ubah(e.target.value)}
            aria-describedby="sw-aturan"
          />
          <p id="sw-aturan" className="reco info swAturan">
            <Ikon nama="peringatan" size={16} />
            Jangan ubah kata di dalam kurung siku [ ]. Kata itu diisi otomatis untuk tiap siswa.
          </p>
          {asing.length ? (
            <p className="reco bad" role="alert">
              {`Kode [${asing.join("], [")}] tidak dikenal. Kembalikan kode yang di dalam kurung siku.`}
            </p>
          ) : null}
        </div>

        <div className="swKode" role="group" aria-label="Sisipkan kode isian">
          {Object.entries(KODE_WA).map(([kode, arti]) => (
            <button key={kode} type="button" className="swChip" title={arti} onClick={() => sisipkan(kode)}>
              {`[${kode}]`}
            </button>
          ))}
        </div>

        {teks.includes("[PASSWORD]") ? (
          <p className="swKet">
            Bila akun penerima belum pernah mengganti sandi, sandi baru dibuat saat pesan dibuat dan sandi lama tidak berlaku. Akun yang sudah
            mengganti sandi tidak diubah.
          </p>
        ) : null}

        {hasil ? (
          <p className="reco ok swHasil">
            {hasil.sandi_baru ? "Pesan siap dengan sandi baru. " : "Pesan siap. "}
            WhatsApp tidak terbuka?{" "}
            <a href={hasil.url} target="_blank" rel="noreferrer">
              Buka WhatsApp
            </a>
          </p>
        ) : null}

        <div className="swTombol">
          {!template[tujuan].bawaan ? (
            <button type="button" className="ghost sm" onClick={kembalikan}>
              Kembalikan bawaan
            </button>
          ) : null}
          <span className="swSela" />
          <button type="button" className="ghost" onClick={simpanPesan} disabled={simpan || !berubah || asing.length > 0}>
            <Ikon nama="unduh" size={16} />
            {simpan ? "Menyimpan..." : "Simpan pesan"}
          </button>
          <button type="button" className={`btnp${asing.length ? " off" : ""}`} onClick={kirimPesan} disabled={kirim || asing.length > 0}>
            <Ikon nama="kirim" size={16} />
            {kirim ? "Menyiapkan..." : "Kirim via WhatsApp"}
          </button>
        </div>
      </div>
    </Laci>
  );
}
