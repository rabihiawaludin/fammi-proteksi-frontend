import { useMemo, useState } from "react";
import { PEMILIK } from "../bersama/tindakLanjut";
import { Ikon } from "../komponen";
import { Perisai } from "../gim/GambarGim";
import { misiProfil } from "../gim/gimAturan";
import { HEART, MANFAAT, STATUS, URUTAN_STATUS } from "../bersama/heart";
import { KartuPantau } from "../bersama/KartuPantau";
import { PANTAU_RAKA } from "../bersama/pantau";
import { PilStatus } from "../bersama/HeartKecil";
import { BarisTugas, Kemajuan, Lipat } from "./OrangTuaBagian";
import { gabungNama, hitungSelesai } from "./OrangTuaAlat";
import { EVALUASI, TUGAS_SEKOLAH, rutinOrtu } from "./orangTuaData";

const PENGERJA_SEKOLAH = gabungNama([...new Set(TUGAS_SEKOLAH.map((c) => PEMILIK[c.oleh].orang))]);

/** Label baku jawaban 0/1/2; keterangan (rubrik) dinamis dari sheet. */
const PENILAIAN_BAKU = [
  { id: 0, label: "Tidak pernah" },
  { id: 1, label: "Kadang-kadang" },
  { id: 2, label: "Sering" },
];

function opsiPenilaian(rubrikList) {
  const peta = {};
  (Array.isArray(rubrikList) ? rubrikList : []).forEach((r) => {
    const skor = Number(r.skor);
    if (Number.isNaN(skor)) return;
    peta[skor] = String(r.rubrik || r.teks || r.keterangan || "").trim() || null;
  });
  return PENILAIAN_BAKU.map((o) => ({
    ...o,
    keterangan: peta[o.id] || null,
  }));
}

/**
 * Mapping master sheet → checklist (FYI client):
 * Indikator = pernyataan; Pendampingan = pembuka; Tahap = tindak lanjut (caranya).
 */
function teksPernyataan(ind) {
  if (!ind) return "";
  if (typeof ind === "string") return ind;
  return String(ind.pernyataan || ind.nama || "").trim();
}

function teksPembuka(ind, saranRow) {
  if (saranRow?.pembuka) return String(saranRow.pembuka).trim();
  if (ind && typeof ind === "object") {
    const dariInd = String(ind.pembuka || ind.deskripsi || "").trim();
    if (dariInd) return dariInd;
  }
  return "";
}

function tanyaPantau(aspekId, aspekNama, namaPendek) {
  const mentah = PANTAU_RAKA[aspekId]?.tanya;
  if (mentah) return String(mentah).replace(/\bRaka\b/g, namaPendek);
  return `Bagaimana kondisi indikator di atas setelah Anda melakukan pendampingan ${namaPendek} di rumah?`;
}

function statusIndikator(ind, statusAspek) {
  if (ind && typeof ind === "object" && ind.status) return ind.status;
  return statusAspek || "perhatian";
}

/** Cocokkan saran lewat heart_item_id dulu; teks hanya cadangan. Tanpa cocokan → null. */
function saranUntukPernyataan(saran, pernyataan, fallbackIdx, heartItemId = null) {
  const daftar = Array.isArray(saran) ? saran : [];
  if (heartItemId != null) {
    const byId = daftar.find((s) => Number(s.heart_item_id) === Number(heartItemId));
    if (byId) return byId;
  }
  if (pernyataan) {
    const cocok = daftar.find((s) => String(s.pernyataan || "").trim() === String(pernyataan).trim());
    if (cocok) return cocok;
  }
  return null;
}

/**
 * Tahap = tindak lanjut master (caranya). Selalu bisa dicentang; kode stabil ke API.
 */
function bangunTahapCentang({ aspekId, indIdx, saranRow, tugasAspek, pakaiChecklistAspek }) {
  let teksList = [];
  if (saranRow?.caranya?.length) teksList = saranRow.caranya.map((t) => String(t));

  if (!teksList.length && pakaiChecklistAspek && tugasAspek?.length) {
    return tugasAspek
      .filter((c) => !String(c.id).startsWith("ortu-tahap-"))
      .slice(0, 5)
      .map((c) => ({ id: c.id, teks: c.judul, butir: c }));
  }

  return teksList.slice(0, 5).map((teks, j) => {
    const id = `ortu-tahap-${aspekId}-${indIdx}-${j}`;
    const dariApi = (tugasAspek || []).find((c) => c.id === id);
    if (dariApi) return { id: dariApi.id, teks: dariApi.judul || teks, butir: dariApi };
    return {
      id,
      teks,
      butir: { id, judul: teks, aspek: aspekId, oleh: "ortu", ritme: "mingguan", alur: "cegah" },
    };
  });
}

/**
 * Checklist orang tua = Figma node 2-571 / versi asli:
 * Misi Dunia → kartu Indikator + Pendampingan (tahap centang) → tombol Tandai Selesai /
 * Selesai Isi Catatan → lembar penilaian → grafik pantau → Kenapa Aman.
 * Data live HEART + checklist API.
 */
export default function OrangTuaChecklist({
  gim,
  onDunia,
  centang,
  onCentang,
  pantau,
  sudahCek,
  onJawabPantau,
  rutin,
  tugasSekolah = TUGAS_SEKOLAH,
  namaAnak = "Anak",
  laporan = null,
}) {
  const semua = rutin || rutinOrtu();
  const namaPendek = (namaAnak || "Anak").split(/\s+/).filter(Boolean)[0] || "Anak";
  const nSekolah = hitungSelesai(tugasSekolah, centang);
  const sekolah = [...tugasSekolah].sort((a, b) => Number(Boolean(centang[a.id])) - Number(Boolean(centang[b.id])));
  const sisaDunia = gim && gim.fase === "main" ? misiProfil(gim).filter((m) => !gim.misiSelesai[m.id]).length : 4;
  const [catatanKartu, setCatatanKartu] = useState(null);

  const kartuIndikator = useMemo(() => {
    const aspekLaporan = laporan?.aspek || {};
    const out = [];
    const urut = [...HEART].sort(
      (a, b) =>
        URUTAN_STATUS.indexOf(aspekLaporan[b.id]?.status || "baik") -
        URUTAN_STATUS.indexOf(aspekLaporan[a.id]?.status || "baik"),
    );

    for (const a of urut) {
      const row = aspekLaporan[a.id];
      if (!row || row.status === "baik") continue;

      const indikator = Array.isArray(row.indikator) ? row.indikator : [];
      const saran = Array.isArray(row.saran) ? row.saran : [];
      const tugasAspek = semua.filter((c) => c.aspek === a.id);
      const butuh = indikator.filter((ind) => statusIndikator(ind, row.status) !== "baik");
      const daftar = butuh.length
        ? butuh
        : [{ nama: a.nama, deskripsi: STATUS[row.status]?.arti || a.nama, status: row.status }];

      daftar.forEach((ind, i) => {
        const st = statusIndikator(ind, row.status);
        if (st === "baik") return;
        const pernyataan = teksPernyataan(ind);
        const saranRow = saranUntukPernyataan(saran, pernyataan, i, ind?.heart_item_id ?? ind?.id);
        const tahap = bangunTahapCentang({
          aspekId: a.id,
          indIdx: i,
          saranRow,
          tugasAspek,
          pakaiChecklistAspek: i === 0,
        });
        const pembuka = teksPembuka(ind, saranRow);
        out.push({
          key: `${a.id}-${i}-${pernyataan.slice(0, 24)}`,
          aspekId: a.id,
          aspekNama: a.nama,
          status: st,
          // Indikator = pernyataan master.
          teks: pernyataan || a.nama,
          // Pendampingan di rumah = pembuka master.
          intro: pembuka || `Langkah berikut membantu dampingan ${a.nama.toLowerCase()} di rumah.`,
          tahap: tahap.slice(0, 5),
          // Rubrik 0/1/2 dari sheet untuk opsi penilaian kembali.
          rubrik: Array.isArray(ind.rubrik) ? ind.rubrik : [],
          tugasAspek,
        });
      });
    }
    return out;
  }, [laporan, semua]);

  const aspekAman = HEART.filter((a) => (laporan?.aspek?.[a.id]?.status || "baik") === "baik");
  const aspekDijaga = HEART.filter((a) => {
    const st = laporan?.aspek?.[a.id]?.status;
    return st && st !== "baik";
  });

  const lembar = catatanKartu ? kartuIndikator.find((k) => k.key === catatanKartu) : null;

  if (lembar) {
    return (
      <LembarPenilaian
        kartu={lembar}
        namaPendek={namaPendek}
        tanya={tanyaPantau(lembar.aspekId, lembar.aspekNama, namaPendek)}
        sudahCek={sudahCek?.[lembar.aspekId]}
        onKembali={() => setCatatanKartu(null)}
        onKirim={(j, catatan) => {
          onJawabPantau?.(lembar.aspekId, j, catatan);
          setCatatanKartu(null);
        }}
      />
    );
  }

  return (
    <div className="hp-pad">
      {gim && (
        <button type="button" className="hp-card hp-misidunia" onClick={onDunia}>
          <span className="hp-misiduniaikon" aria-hidden="true">
            <Perisai tingkat={2} ukuran={28} />
          </span>
          <span className="hp-fleks">
            <span className="hp-tagmisi">Misi Dunia Proteksi</span>
            <b>{sisaDunia ? `${sisaDunia} misi sekolah minggu ini` : "Misi Dunia Proteksi minggu ini selesai"}</b>
            <span className="hp-cd">
              +2 keping per butir, bonus +5 bila semua selesai. Checklist di bawah untuk dampingan {namaPendek} di rumah.
            </span>
          </span>
          <Ikon nama="kanan" size={20} />
        </button>
      )}

      {kartuIndikator.length === 0 ? (
        <section className="hp-card" aria-label="Checklist rumah">
          <p className="hp-cd">
            Belum ada indikator yang perlu dampingan di rumah
            {laporan?.dariApi ? " dari hasil screening." : ". Hasil screening anak belum tersedia."}
          </p>
        </section>
      ) : (
        kartuIndikator.map((k) => (
          <KartuIndikatorRumah
            key={k.key}
            kartu={k}
            centang={centang}
            onCentang={onCentang}
            sudahCek={sudahCek?.[k.aspekId]}
            onCatatan={() => setCatatanKartu(k.key)}
          />
        ))
      )}

      {aspekDijaga.some((a) => pantau?.[a.id]?.length) ? (
        <>
          {aspekDijaga
            .filter((a) => pantau?.[a.id]?.length)
            .map((a) => (
              <KartuPantau
                key={a.id}
                idAspek={a.id}
                tanya={tanyaPantau(a.id, a.nama, namaPendek)}
                riwayat={pantau[a.id]}
                sudahCek={sudahCek[a.id]}
                onJawab={(j) => onJawabPantau(a.id, j)}
              />
            ))}
        </>
      ) : null}

      <Lipat judul={`Tugas sekolah: ${nSekolah} dari ${tugasSekolah.length} selesai`} ket={`Oleh ${PENGERJA_SEKOLAH}. Dievaluasi ${EVALUASI}.`}>
        <Kemajuan n={nSekolah} m={tugasSekolah.length} label="Kemajuan tugas sekolah" />
        <ul className="hp-tugaslist">
          {sekolah.map((c) => (
            <BarisTugas key={c.id} butir={c} selesai={Boolean(centang[c.id])} />
          ))}
        </ul>
      </Lipat>

      {aspekAman.length > 0 && (
        <Lipat judul="Kenapa yang Aman tetap dijaga" ket={aspekAman.map((a) => a.nama).join(", ")}>
          <ul className="hp-pertahankan">
            {aspekAman.map((a) => (
              <li key={a.id}>
                <span className="hp-huruf hp-baik" aria-hidden="true">
                  {a.kode}
                </span>
                <span className="hp-fleks">
                  <b>{a.nama}</b>
                  <span>{MANFAAT[a.id]}</span>
                </span>
              </li>
            ))}
          </ul>
        </Lipat>
      )}
    </div>
  );
}

/** Kartu Indikator + Pendampingan di Rumah (Figma). */
function KartuIndikatorRumah({ kartu, centang, onCentang, sudahCek, onCatatan }) {
  const n = kartu.tahap.length;
  const nSelesai = kartu.tahap.filter((t) => centang[t.id]).length;
  const semuaSelesai = n > 0 && nSelesai === n;
  const bisaCatatan = semuaSelesai && !sudahCek;

  return (
    <section className="hp-card hp-kartuind" aria-label={`Indikator ${kartu.aspekNama}`}>
      <div className="hp-indkepala">
        <span className="hp-indikon" aria-hidden="true">
          <Ikon nama="puzzle" size={18} />
        </span>
        <h3 className="hp-indjudul">Indikator</h3>
      </div>
      <p className="hp-indteks">{kartu.teks}</p>
      <div className="hp-indpill">
        <span className="hp-pill aspek">{kartu.aspekNama}</span>
        <PilStatus status={kartu.status} kecil />
      </div>

      <div className="hp-pendamping">
        <div className="hp-indkepala">
          <span className="hp-indikon" aria-hidden="true">
            <Ikon nama="rumah" size={18} />
          </span>
          <h3 className="hp-indjudul">Pendampingan di Rumah</h3>
        </div>
        <p className="hp-cd">{kartu.intro}</p>

        {kartu.tahap.length > 0 ? (
          <ul className="hp-tahap">
            {kartu.tahap.map((t, i) => {
              const selesai = Boolean(centang[t.id]);
              const deskripsi = String(t.teks || "")
                .replace(/^Tahap\s*\d+\s*[:.\-–]?\s*/i, "")
                .trim();
              return (
                <li key={t.id} className={selesai ? "beres" : ""}>
                  <label className="hp-tahapisi">
                    <input
                      type="checkbox"
                      className="hp-tahapcek"
                      checked={selesai}
                      onChange={() => onCentang(t.butir || { id: t.id, judul: t.teks }, !selesai)}
                    />
                    <span className="hp-tahapteks">
                      <b>{`Tahap ${i + 1}`}</b>
                      {deskripsi ? ` ${deskripsi}` : ""}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="hp-cd">Belum ada langkah rumah dari sekolah untuk indikator ini.</p>
        )}

        {sudahCek ? (
          <p className="hp-tahaptercatat">Cek minggu ini sudah tercatat.</p>
        ) : bisaCatatan ? (
          <button type="button" className="hp-btn-hijau" onClick={onCatatan}>
            <Ikon nama="orang" size={18} />
            Selesai, Isi Catatan Lagi
          </button>
        ) : (
          <button type="button" className="hp-btn-tandai" disabled title="Centang semua tahap dulu">
            Tandai Selesai
          </button>
        )}
      </div>
    </section>
  );
}

/**
 * Lembar Figma "Penilaian Kembali Indikator":
 * ringkas indikator → pilihan Tidak pernah / Kadang-kadang / Sering → catatan → kirim.
 */
function LembarPenilaian({ kartu, namaPendek, tanya, sudahCek, onKembali, onKirim }) {
  const [nilai, setNilai] = useState(null);
  const [catatan, setCatatan] = useState("");
  const opsi = opsiPenilaian(kartu.rubrik);

  return (
    <div className="hp-pad hp-lembarnilai">
      <button type="button" className="hp-back" onClick={onKembali}>
        <Ikon nama="kembali" size={20} />
        <span>Yang mendampingi {namaPendek}</span>
      </button>

      <section className="hp-card hp-kartuind" aria-label="Ringkas indikator">
        <div className="hp-indkepala">
          <span className="hp-indikon" aria-hidden="true">
            <Ikon nama="puzzle" size={18} />
          </span>
          <h3 className="hp-indjudul">Indikator</h3>
        </div>
        <p className="hp-indteks">{kartu.teks}</p>
        <div className="hp-indpill">
          <span className="hp-pill aspek">{kartu.aspekNama}</span>
          <PilStatus status={kartu.status} kecil />
        </div>
      </section>

      <section className="hp-card" aria-labelledby="ortu-nilai-judul">
        <h3 id="ortu-nilai-judul" className="hp-ct">
          Penilaian kembali indikator
        </h3>
        <p className="hp-cd">{tanya}</p>
        <div className="hp-nilaiopsi" role="radiogroup" aria-label={tanya}>
          {opsi.map((o) => (
            <button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={nilai === o.id}
              className={`hp-nilaibtn${nilai === o.id ? " on" : ""}`}
              onClick={() => setNilai(o.id)}
              disabled={sudahCek}
            >
              <span className="hp-nilaidot" aria-hidden="true" />
              <span className="hp-nilaiisi">
                <b>{o.label}</b>
                {o.keterangan ? <span className="hp-nilaiket">{o.keterangan}</span> : null}
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="hp-card" aria-labelledby="ortu-catatan-judul">
        <h3 id="ortu-catatan-judul" className="hp-ct">
          Catatan orang tua
        </h3>
        <p className="hp-cd">Catatan lain yang perlu diketahui sekolah selama mendampingi Ananda di rumah.</p>
        <textarea
          className="hp-catatanteks"
          rows={4}
          value={catatan}
          onChange={(e) => setCatatan(e.target.value)}
          placeholder="Tulis singkat di sini"
          disabled={sudahCek}
        />
      </section>

      <button
        type="button"
        className="hp-btnp"
        disabled={sudahCek || nilai == null}
        onClick={() => onKirim(nilai, catatan.trim())}
      >
        Kirim Laporan Pendampingan
      </button>
    </div>
  );
}
