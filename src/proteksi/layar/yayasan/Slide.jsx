import s from "./slide.module.css";
import { Baris, Batang, Daftar, Ikon, Kartu, Kepala, KotakUngu, Simpul, Ubin } from "./bagianSlide.jsx";
import { SLIDE, judulSlide, nadaAman, nadaCerita, nadaGagal, nadaMarah, siswa } from "./dataSlide.js";

const NADA_STATUS = [["baik", "Aman", "hijau"], ["perhatian", "Perlu Diperhatikan", "kuning"], ["waspada", "Perlu Perhatian Lebih", "merah"]];

function Temuan({ teks, kecil = false }) {
  return (
    <>
      <div className={s.temuan}>
        <span className={kecil ? s.capKecil : s.cap}>{kecil ? "Temuan" : "Temuan Utama"}</span>
        <span className={kecil ? s.lampuKecil : s.lampu}><Ikon nama="lightbulb" ukuran={kecil ? 18 : 20} /></span>
      </div>
      <p className={s.teksTemuan}>{teks}</p>
    </>
  );
}

function AngkaBesar({ ikon, nada, angka, label, chip, warna }) {
  return (
    <div className={s.angkaBesar}>
      <div className={s.kepala}><Ubin ikon={ikon} nada={nada} ukuran={20} /><span style={{ color: warna }}>{angka}</span></div>
      <div>{label}</div>
      <span className={`${s.chip} ${s[`chip_${chip[1]}`]}`}>{chip[0]}</span>
    </div>
  );
}

function A1({ k }) {
  const { gadget: g, bahaya } = k;
  return (
    <>
      <div className={s.dua}>
        <section className={s.kartuAtas}>
          <div className={s.tiga} style={{ marginBottom: 4 }}>
            <AngkaBesar ikon="groups" nada="ungu" warna="#521FAC" angka={k.n} label="Siswa Terpetakan" chip={[`${k.perempuan} P · ${k.laki} L`, "abu"]} />
            <AngkaBesar ikon="flag" nada="merah" warna="#CB494B" angka={k.ringkas.waspada.n} label="Perlu Perhatian Lebih" chip={[`${k.ringkas.waspada.p}% kelas`, "merah"]} />
            {bahaya === 0
              ? <AngkaBesar ikon="verified_user" nada="hijau" warna="#236F1A" angka={0} label="Tanda Bahaya" chip={["Tidak ada di survey", "hijau"]} />
              : <AngkaBesar ikon="report" nada="merah" warna="#CB494B" angka={bahaya} label="Tanda Bahaya" chip={["Perlu ditinjau hari ini", "merah"]} />}
          </div>
          <div className={s.asesmen}>
            <span className={s.redup}>Hasil Asesmen Kelas</span>
            <div className={s.tigaRapat}>
              {NADA_STATUS.map(([id, nama, nada]) => (
                <div key={id} className={`${s.asesmenKotak} ${s[`chip_${nada}`]}`}>
                  <span><b>{k.ringkas[id].n}</b> ({k.ringkas[id].p}%)</span>
                  <span>{nama}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
        <section className={s.kartuAtas} style={{ gap: 10 }}><Temuan teks={k.teks.a1_temuan} /></section>
      </div>
      <div className={`${s.dua} ${s.penuh}`}>
        <Kartu className={s.rapat}>
          <Kepala ikon="smartphone" nada="merah" judul="Gadget dan Emosi">
            {g.chip ? <span className={s.chipKepala}>{g.chip}</span> : null}
          </Kepala>
          <p className={s.ket}>Persentase siswa dengan kondisi Emosional Perlu Perhatian Lebih, yang dikorelasikan dengan penggunaan gadget setiap harinya</p>
          {[["Gadget lebih dari 4 jam/hari", g.berat, "merah", true], ["Siswa lainnya (4 jam atau kurang, atau tidak pasti)", g.lain, "ungu", false]].map(([label, h, nada, sub]) => (
            <div key={label} className={s.barisKecil}>
              <span className={s.barisTeks}>
                <span>{label}{sub ? <span className={s.redup}> · {h.dari} siswa</span> : null}</span>
                <b>{siswa(h)}</b>
              </span>
              <Batang lebar={h.p} nada={nada} />
            </div>
          ))}
          <Simpul>{k.teks.a1_gadget}</Simpul>
        </Kartu>
        <Kartu className={s.rapat}>
          <Kepala ikon="shield" nada="ungu" judul="Rasa Aman Siswa" />
          <div className={s.tigaRapat}>
            {[
              [k.rumah.n, "Paling Aman di Rumah", `${k.rumah.p}% kelas`, "#F9F2FF", "#521FAC"],
              [k.sekolah.n, "Paling Aman di Sekolah", `${k.sekolah.p}% kelas`, "#FFEEC1", "#7A4600"],
              [k.bk.n, "Bercerita ke Guru BK", "saat punya masalah", "#FFDCDC", "#9E2B2E"],
            ].map(([angka, label, sub, latar, warna]) => (
              <div key={label} className={s.kotakAman} style={{ background: latar }}>
                <b style={{ color: warna }}>{angka}</b>
                <span>{label}</span>
                <small>{sub}</small>
              </div>
            ))}
          </div>
          <Simpul>{k.teks.a1_aman}</Simpul>
        </Kartu>
      </div>
    </>
  );
}

/** Jumlah siswa di kalimat ditebalkan seperti di desain; teksnya sendiri polos dari CMS. */
function tebalSiswa(teks = "") {
  const cocok = teks.match(/\d+ siswa/);
  if (!cocok) return teks;
  const akhir = cocok.index + cocok[0].length;
  return <>{teks.slice(0, cocok.index)}<b>{cocok[0]}</b>{teks.slice(akhir)}</>;
}

function KartuSegera({ ikon, nada, judul, angka, sub, warna, children }) {
  return (
    <Kartu className={s.segera}>
      <div className={s.kepala}><Ubin ikon={ikon} nada={nada} sisi={36} ukuran={20} /><h2>{judul}</h2></div>
      <div className={s.segeraAngka}><span style={{ color: warna }}>{angka}</span>{sub ? <small>{sub}</small> : null}</div>
      <p>{children}</p>
    </Kartu>
  );
}

function B1({ k }) {
  const { balik: b, suasana, bahaya, teks } = k;
  const kotak = [
    ["report", b.ganggu, "Punya Pengalaman Perundungan", teks.b1_bully, "#FFF4F4", "#CB494B"],
    ["voice_over_off", b.tak_cerita, "Tidak Bercerita ke Orang Dewasa", teks.b1_cerita, "#F9F2FF", "#521FAC"],
    ["sentiment_neutral", b.memendam, "Memendam Saat Marah atau Kecewa", teks.b1_memendam, "#FFF8E6", "#7A4600"],
  ];
  return (
    <>
      <div className={s.tigaLebar}>
        <KartuSegera ikon="flag" nada="merah" judul="Perlu Perhatian Lebih" angka={k.ringkas.waspada.n} sub={`siswa · ${k.ringkas.waspada.p}% kelas`} warna="#CB494B">{tebalSiswa(teks.b1_ppl)}</KartuSegera>
        <KartuSegera ikon="sentiment_dissatisfied" nada="kuning" judul="Suasana Hati 2 Bulan Terakhir" angka={suasana.negatif.n} sub={`siswa · ${suasana.negatif.p}% kelas`} warna="#7A4600">{teks.b1_suasana}</KartuSegera>
        {bahaya === 0
          ? <KartuSegera ikon="verified_user" nada="hijau" judul="Tanda Bahaya di Survey" angka="Tidak ada" warna="#236F1A">{teks.b1_bahaya}</KartuSegera>
          : <KartuSegera ikon="report" nada="merah" judul="Tanda Bahaya di Survey" angka={`${bahaya} siswa`} warna="#CB494B">{teks.b1_bahaya}</KartuSegera>}
      </div>
      <Kartu className={`${s.balik} ${s.penuh}`}>
        <Kepala ikon="visibility" nada="merah" judul={`Di Balik ${b.jumlah} Siswa Perlu Perhatian Lebih`} />
        {b.jumlah > 0 ? (
          <div className={`${s.tiga} ${s.penuh}`}>
            {kotak.map(([ikon, h, judul, isi, latar, warna]) => (
              <div key={judul} className={s.balikKotak} style={{ background: latar }}>
                <div className={s.balikAngka} style={{ color: warna }}>
                  <Ikon nama={ikon} ukuran={20} /><span>{h.n}</span><small>dari {h.dari} · {h.p}%</small>
                </div>
                <span className={s.balikJudul}>{judul}</span>
                <span className={s.balikIsi}>{isi}</span>
              </div>
            ))}
          </div>
        ) : null}
        <KotakUngu>{teks.b1_kotak}</KotakUngu>
      </Kartu>
    </>
  );
}

function C1({ k }) {
  const berat = k.aspek.find((a) => a.kode === k.terberat);
  return (
    <div className={s.peta}>
      <Kartu className={s.lapang}>
        <Kepala ikon="favorite" nada="ungu" judul="Sebaran Status per Aspek" />
        <table className={s.tabel}>
          <thead>
            <tr>
              <th scope="col">Aspek</th>
              <th scope="col">Rata-rata Skor (0–10)</th>
              {NADA_STATUS.map(([id, nama]) => <th key={id} scope="col">{nama}</th>)}
            </tr>
          </thead>
          <tbody>
            {k.aspek.map((a) => (
              <tr key={a.kode}>
                <th scope="row"><span className={s.aspek}><span className={s.huruf28}>{a.kode.toUpperCase()}</span><span>{a.nama}</span></span></th>
                <td><span className={s.skor}><Batang lebar={a.lebar} tinggi={8} /><b>{a.rata}</b></span></td>
                {NADA_STATUS.map(([id, , nada]) => (
                  <td key={id}>
                    <div className={`${s.sel} ${s[a[id].n ? `chip_${nada}` : "chip_kosong"]}`}>
                      <span><b>{a[id].n}</b> Siswa</span>
                      <span className={s.selPersen}>{a[id].p}%</span>
                    </div>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <Simpul>{`Angka di tiap kolom adalah jumlah siswa dengan status tersebut, dari total ${k.n} siswa kelas ${k.kode}.`}</Simpul>
      </Kartu>
      <div className={s.kolom}>
        <Kartu className={s.lapang14}><Temuan teks={k.teks.c1_temuan} kecil /></Kartu>
        <Kartu className={`${s.lapang14} ${s.penuh}`}>
          <Kepala ikon="wc" nada="merah" judul={`${berat.nama} per Jenis Kelamin`} />
          <Daftar jarak={14}>
            <span className={s.ket}>Siswa terindikasi Perlu Perhatian Lebih</span>
            {k.gender.map((g) => (
              <div key={g.label} className={s.barisKecil}>
                <span className={s.barisTeks}><span>{g.label} · {g.dari} siswa</span><b>{siswa(g)}</b></span>
                <Batang lebar={g.p} nada="merah" />
              </div>
            ))}
          </Daftar>
          <Simpul>{k.teks.c1_gender}</Simpul>
        </Kartu>
      </div>
    </div>
  );
}

function Indikator({ aspek, nama, hit, bagian }) {
  return (
    <div className={s.indikator}>
      <span className={s.huruf24}>{aspek.toUpperCase()}</span>
      <div className={s.baris}>
        <span className={s.barisTeks}><span>{nama}</span><b>{siswa(hit)}</b></span>
        <span className={s.jalur} style={{ height: 12, borderRadius: 6, gap: 2 }} aria-hidden="true">
          {bagian.map(([n, warna]) => (n ? <span key={warna} style={{ width: `${((n / hit.dari) * 100).toFixed(1)}%`, background: warna }} /> : null))}
        </span>
      </div>
    </div>
  );
}

function C2({ k }) {
  return (
    <div className={s.duaPenuh}>
      <Kartu>
        <Kepala ikon="flag" nada="merah" judul="TOP 5 Indikator Paling Banyak Perlu Perhatian" />
        <div className={s.legenda}>
          <span><i style={{ background: "#CB494B" }} /><span>Sering</span></span>
          <span><i style={{ background: "#F2B20F" }} /><span>Kadang-kadang</span></span>
        </div>
        <Daftar>
          {k.butir.kiri.map((b) => <Indikator key={b.kiri} aspek={b.aspek} nama={b.kiri} hit={b.muncul} bagian={[[b.sering.n, "#CB494B"], [b.kadang.n, "#F2B20F"]]} />)}
        </Daftar>
        <Simpul>{k.teks.c2_kiri}</Simpul>
      </Kartu>
      <Kartu>
        <Kepala ikon="thumb_up" nada="hijau" judul="TOP 5 Indikator Terbaik" />
        <span className={s.ket}>Jawaban dari siswa yang menggambarkan kondisi terbaik</span>
        <Daftar>
          {k.butir.kanan.map((b) => <Indikator key={b.kanan} aspek={b.aspek} nama={b.kanan} hit={b.baik} bagian={[[b.baik.n, "#4EB826"]]} />)}
        </Daftar>
        <Simpul>{k.teks.c2_kanan}</Simpul>
      </Kartu>
    </div>
  );
}

function D1({ k }) {
  const kartu = [
    ["home", "Tempat Paling Aman", k.aman, nadaAman],
    ["forum", "Tempat Bercerita Saat Ada Masalah", k.cerita, nadaCerita],
    ["favorite", "Orang yang Paling Dipercaya", k.percaya, () => "ungu"],
  ];
  return (
    <>
      <div className={s.tigaPenuh}>
        {kartu.map(([ikon, judul, isi, nada]) => (
          <Kartu key={judul}>
            <Kepala ikon={ikon} nada="ungu" judul={judul} />
            <Daftar jarak={isi.length > 6 ? 8 : 12}>
              {isi.map((x) => <Baris key={x.label} label={x.label} hit={x} nada={nada(x)} nadaNilai={nada(x)} />)}
            </Daftar>
          </Kartu>
        ))}
      </div>
      <KotakUngu>{k.teks.d1_kotak}</KotakUngu>
    </>
  );
}

function D2({ k }) {
  const g = k.ganggu;
  return (
    <div className={s.duaPenuh}>
      <Kartu>
        <Kepala ikon="report" nada="merah" judul="Pengalaman Perundungan di Kelas" />
        <Daftar jarak={18}>
          <Baris besar label="Sedang mengalami (kadang atau sering)" hit={g.dialami} nada="merah" nadaNilai="merah" />
          <Baris besar label="Tidak yakin apakah termasuk perundungan" hit={g.ragu} nada="kuning" nadaNilai="kuning" />
          <Baris besar label="Pernah, tapi sudah berhenti" hit={g.berhenti} nada="muda" />
          <Baris besar label="Belum pernah" hit={g.belum} nada="hijau" nadaNilai="hijau" />
        </Daftar>
        <Simpul>{k.teks.d2_kiri}</Simpul>
      </Kartu>
      <Kartu>
        <Kepala ikon="visibility" nada="kuning" judul={'Hasil Survey dari Siswa yang pernah "Diganggu Teman"'} />
        <span className={s.ket}>{'Siswa yang juga menjawab "diganggu teman" di butir screening HEART'}</span>
        <Daftar>
          <Baris label="Sedang mengalami" sub={`${g.dialami_teman.dari} siswa`} hit={g.dialami_teman} nada="merah" />
          <Baris label="Tidak yakin" sub={`${g.ragu_teman.dari} siswa`} hit={g.ragu_teman} nada="kuning" />
        </Daftar>
        {g.ragu.n > 0 ? (
          <div className={s.kotakRagu}><b>{g.ragu.n}</b><span>siswa menyatakan tidak yakin apakah hal yang dialaminya termasuk perundungan atau tidak.</span></div>
        ) : null}
        <Simpul>{k.teks.d2_kanan}</Simpul>
      </Kartu>
    </div>
  );
}

function D3({ k }) {
  const e = k.emosi;
  const penuh = e.alasan.length > 7;
  return (
    <>
      <div className={s.tigaPenuh}>
        <Kartu>
          <Kepala ikon="psychology" nada="ungu" judul="Alasan Suasana Hati Menurut Siswa" />
          <Daftar jarak={penuh ? 4 : 8}>
            {e.alasan.map((x) => <Baris key={x.label} label={x.label} hit={x} tinggi={penuh ? 9 : 12} />)}
          </Daftar>
          <Simpul redup>Satu siswa bisa memilih lebih dari satu jawaban</Simpul>
        </Kartu>
        <Kartu>
          <Kepala ikon="sentiment_dissatisfied" nada="merah" judul="Saat Marah atau Kecewa" />
          <Daftar jarak={10}>{e.marah.map((x) => <Baris key={x.label} label={x.label} hit={x} nada={nadaMarah(x)} />)}</Daftar>
        </Kartu>
        <Kartu>
          <Kepala ikon="replay" nada="hijau" judul="Saat Gagal atau Dimarahi" />
          <Daftar jarak={10}>{e.gagal.map((x) => <Baris key={x.label} label={x.label} hit={x} nada={nadaGagal(x)} />)}</Daftar>
        </Kartu>
      </div>
      <KotakUngu>{k.teks.d3_kotak}</KotakUngu>
    </>
  );
}

function D4({ k }) {
  return (
    <div className={s.duaPenuh} style={{ gridTemplateColumns: "minmax(0, 1.1fr) minmax(0, 1fr)" }}>
      <Kartu>
        <Kepala ikon="volunteer_activism" nada="hijau" judul="Perilaku Peduli" />
        <Daftar jarak={10}>{k.peduli.perilaku.map((x) => <Baris key={x.label} label={x.label} hit={x} nada="hijau" />)}</Daftar>
        <Simpul>{k.teks.d4_kiri}</Simpul>
      </Kartu>
      <Kartu>
        <Kepala ikon="help" nada="ungu" judul="Hasil Survey terkait Alasan Siswa Menolong Teman" />
        <Daftar jarak={10}>{k.peduli.alasan.map((x) => <Baris key={x.label} label={x.label} hit={x} />)}</Daftar>
        <Simpul>{k.teks.d4_kanan}</Simpul>
      </Kartu>
    </div>
  );
}

function D5({ k }) {
  const berat = (x) => (x.label === "Lebih dari 4 jam" ? "merah" : "ungu");
  return (
    <div className={s.duaPenuh}>
      <Kartu>
        <Kepala ikon="smartphone" nada="ungu" judul="Gadget untuk Hiburan per Hari" />
        <Daftar>{k.gadget.nilai.map((x) => <Baris key={x.label} label={x.label} hit={x} nada={berat(x)} nadaNilai={berat(x)} />)}</Daftar>
        <Simpul>{k.teks.d5_kiri}</Simpul>
      </Kartu>
      <Kartu>
        <Kepala ikon="mood_bad" nada="merah" judul="Emosional Perlu Perhatian Lebih per Kelompok" />
        <span className={s.ket}>Persentase dihitung dari jumlah siswa di tiap kelompok</span>
        <Daftar>{k.gadget.kelompok.map((x) => <Baris key={x.label} label={x.label} sub={`${x.dari} siswa`} hit={x} nada={berat(x)} nadaNilai={berat(x)} />)}</Daftar>
        <Simpul>{k.teks.d5_kanan}</Simpul>
      </Kartu>
    </div>
  );
}

const LAPIS = [
  ["Hasil survey yang terindikasi memiliki tanda bahaya", "Guru BK meninjau di hari yang sama, PDF orang tua ditahan", "#FFDCDC", "#9E2B2E"],
  ["Perlu Perhatian Lebih di 2 aspek atau lebih", "Guru BK mendampingi dan mengajak orang tua bicara", "#FFDCDC", "#9E2B2E"],
  ["Perlu Perhatian Lebih di 1 aspek, ditambah perundungan, tidak bercerita, atau mudah menyerah", "Wali kelas menyapa lebih dulu, Guru BK memantau", "#FFEEC1", "#7A4600"],
  ["Perlu Perhatian Lebih di 1 aspek saja", "Dipantau wali kelas", "#FFF8E6", "#7A4600"],
];

function E1({ k }) {
  return (
    <Kartu className={s.penuh}>
      <Kepala ikon="stairs" nada="ungu" judul="Urutan Siswa yang Perlu Segera Ditindaklanjuti" />
      <Daftar jarak={8}>
        {LAPIS.map(([kondisi, usulan, latar, warna], i) => (
          <div key={kondisi} className={s.lapis} style={{ background: latar }}>
            <span className={s.lapisNomor} style={{ color: warna }}>{i + 1}</span>
            <span className={s.lapisKondisi}>{kondisi}</span>
            <span className={s.lapisAngka} style={{ color: warna }}><span>{k.lapis[i]}</span><small>siswa</small></span>
            <span className={s.lapisUsulan}>{usulan}</span>
          </div>
        ))}
      </Daftar>
      <Simpul>{k.teks.e1}</Simpul>
    </Kartu>
  );
}

function F1({ k }) {
  return (
    <div className={s.tigaPenuh}>
      {k.rekomendasi.map((r, i) => {
        const nada = r.hijau ? ["#DCF4CA", "#236F1A", "#DCF4CA", "#236F1A"] : ["#FFF4F4", "#CB494B", "#FFDCDC", "#9E2B2E"];
        return (
          <Kartu key={r.id}>
            <div className={s.kepala}><span className={s.nomor}>{i + 1}</span><h2>{k.teks[`f1_${i + 1}_judul`]}</h2></div>
            <Daftar jarak={8}>
              <div className={s.utama} style={{ background: nada[0] }}><b style={{ color: nada[1] }}>{r.utama.angka}</b><span>{r.utama.teks}</span></div>
              <div className={s.dukung} style={{ borderColor: nada[2] }}>
                {r.dukung.map((d) => (
                  <div key={d.teks}>
                    <b style={d.banding ? { background: "#EEEAFF", color: "#521FAC" } : { background: nada[2], color: nada[3] }}>{d.angka}</b>
                    <span>{d.teks}</span>
                  </div>
                ))}
              </div>
            </Daftar>
            <div className={s.usulan}>
              <span className={s.tanda}><Ikon nama="lightbulb" ukuran={16} /><span>Usulan</span></span>
              <span className={s.usulanIsi}>{k.teks[`f1_${i + 1}_usulan`]}</span>
            </div>
            <div className={s.pj}>
              <small>Penanggung Jawab</small>
              <span className={s.tanda}><Ikon nama="person" ukuran={16} /><span>{r.pj}</span></span>
            </div>
          </Kartu>
        );
      })}
    </div>
  );
}

const ISI_SLIDE = { A1, B1, C1, C2, D1, D2, D3, D4, D5, E1, F1 };

/**
 * Satu slide 16:9 berukuran tetap 1060 x 596; layar dan ekspor PPT memakai komponen yang sama.
 * `asal` mengganti tombol panah saat diekspor, supaya tiap slide tetap tahu sekolah dan kelasnya.
 */
export default function Slide({ kelas, nomor, asal, onPindah }) {
  const slide = SLIDE[nomor];
  const Isi = ISI_SLIDE[slide.id];
  const tombol = (arah, ikon, label) => {
    const mati = nomor + arah < 0 || nomor + arah >= SLIDE.length;
    return (
      <button type="button" className={s.panah} disabled={mati} aria-label={label} onClick={() => onPindah(nomor + arah)}>
        <Ikon nama={ikon} ukuran={20} />
      </button>
    );
  };
  return (
    <article className={s.slide} data-slide={slide.id} aria-roledescription="slide" aria-label={`${nomor + 1} dari ${SLIDE.length}`}>
      <div className={s.atas}>
        <h1>{judulSlide(slide, kelas.kode)}</h1>
        {asal ? <span className={s.asal}>{asal}</span> : null}
        <span className={s.hitungan}>{nomor + 1} / {SLIDE.length}</span>
        {asal ? null : <>{tombol(-1, "west", "Slide sebelumnya")}{tombol(1, "east", "Slide berikutnya")}</>}
      </div>
      <Isi k={kelas} />
    </article>
  );
}
