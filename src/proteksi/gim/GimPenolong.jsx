import { useRef, useState } from "react";
import { Ikon } from "../komponen";
import { AdeganKantin, AdeganRumah, AdeganSesudah } from "./AdeganGim";
import { Penjaga } from "./GambarGim";
import { BUKTI_MIN, PENJAGA } from "./gimData";
import { kerumunanSesudah, penolongTuntas } from "./gimAturan";
import { tr } from "../i18n/bahasa.js";

/**
 * Misi Penolong, satu skenario dari SKENARIO (kantin untuk remaja, rumah untuk orang tua). Pemain
 * selalu jadi penolong: bukan korban, bukan pelaku. Langkahnya: catatan isi, kejadian tiga panel,
 * pilih langkah dengan dua syarat yang terlihat, suara korban dan pemulihan, lalu refleksi pribadi.
 * Pilihan tidak aman tetap tampil dan hanya dijelaskan, tidak menghanguskan apa pun. Tombol aksi
 * tiap langkah menempel di bawah layar supaya selalu terlihat tanpa menggulir.
 */
export default function GimPenolong({ skenario: sk, hadiah, onTutup, onSelesai, onLapor, guruBk }) {
  const [langkah, setLangkah] = useState("catatan");
  const [panel, setPanel] = useState(0);
  const [pilihan, setPilihan] = useState({});
  const [terakhir, setTerakhir] = useState(null);
  const [pesan, setPesan] = useState({ dari: "teduh", teks: sk.cekAman });
  const [refleksi, setRefleksi] = useState("");
  const panggung = useRef(null);

  /** Pilihan tidak aman: panggung bergoyang pendek, tanpa mengulang animasi tokoh. */
  function goyang() {
    panggung.current?.animate?.(
      [{ transform: "translateX(0)" }, { transform: "translateX(-6px)" }, { transform: "translateX(6px)" }, { transform: "translateX(-3px)" }, { transform: "translateX(0)" }],
      { duration: 320, easing: "cubic-bezier(.22, 1, .36, 1)" },
    );
  }
  const tuntas = penolongTuntas(pilihan, sk.aturan);
  const rumah = sk.adegan === "rumah";
  const nPilih = Object.keys(pilihan).length;

  function pilih(l) {
    const baru = { ...pilihan, [l.id]: true };
    setPilihan(baru);
    setTerakhir(l);
    let teks = tr(sk.akibat[l.id]);
    if (penolongTuntas(baru, sk.aturan)) teks += rumah ? tr(" Ibu sudah membantu Kirana dengan tepat.") : tr(" Kamu udah nolong Nia dengan aman.");
    else if (!sk.aturan.wajib.every((j) => baru[j])) teks += ` ${tr(sk.petunjuk.kurangWajib)}`;
    else teks += ` ${tr(sk.petunjuk.kurangSalahSatu)}`;
    setPesan({ dari: l.penjaga, teks });
  }

  const adegan = (p, t) =>
    rumah ? (
      <AdeganRumah pilihan={p} terakhir={t} contoh={t?.contoh} />
    ) : (
      <AdeganKantin pilihan={p} kerumunan={kerumunanSesudah(p)} terakhir={t} contoh={t?.contoh} />
    );
  const akhirKejadian = panel >= sk.kejadian.length - 1;
  return (
    <div className="gp-penolong" role="dialog" aria-modal="true" aria-label={tr(sk.judul)}>
      <header className="gp-kepala">
        <button type="button" className="gp-ikonb" onClick={onTutup} aria-label={tr("Tutup Misi Penolong")}>
          <Ikon nama="tutup" size={20} />
        </button>
        <b className="gp-judul">{tr(sk.judul)}</b>
      </header>

      <div className="gp-gulir">
        {langkah === "catatan" && (
          <div className="gp-isi gp-tengah">
            <Penjaga id="teduh" tingkat={3} ukuran={80} label={tr("Teduh")} />
            <h2 className="gp-judulbesar">{rumah ? tr("Ibu jadi penolong pertama Kirana") : tr("Kamu jadi penolong")}</h2>
            <p className="gp-paragraf">{rumah ? tr("Bukan menghakimi, bukan memarahi. Pilih langkah yang membuat Kirana berani cerita lagi.") : tr("Kamu nggak perlu jadi pahlawan. Pilih cara nolong yang aman.")}</p>
            <p className="gp-catatanisi">{tr(sk.catatanIsi)}</p>
          </div>
        )}

        {langkah === "kejadian" && (
          <div className="gp-isi">
            <div className="gp-panggungadegan">{adegan({}, null)}</div>
            <div className="gp-titikbaris kiri" aria-label={tr("Bagian {n} dari {m}", { n: panel + 1, m: sk.kejadian.length })}>
              {sk.kejadian.map((k, i) => (
                <i key={k} className={i === panel ? "on" : ""} />
              ))}
            </div>
            <p className="gp-proloteks kiri" key={panel}>
              {tr(sk.kejadian[panel])}
            </p>
          </div>
        )}

        {langkah === "pilih" && (
          <div className="gp-isi">
            {/* Panggung menempel di atas saat daftar jurus digulir, jadi reaksi tiap jurus selalu terlihat. */}
            <div className="gp-panggunglekat">
            <div className="gp-panggungadegan" ref={panggung}>{adegan(pilihan, terakhir)}</div>
            <ul className="gp-syaratmisi" aria-label={tr("Syarat misi")}>
              {sk.syarat.map((s) => {
                const beres = s.ids.some((id) => pilihan[id]);
                return (
                  <li key={s.label} className={beres ? "beres" : ""}>
                    <Ikon nama={beres ? "centang" : "jam"} size={16} />
                    {tr(s.label)}
                  </li>
                );
              })}
            </ul>
            <div className={`gp-pesan${pesan.peringatan ? " peringatan" : ""}`} aria-live="polite" key={pesan.teks}>
              <Penjaga id={pesan.dari} tingkat={3} ukuran={36} />
              <span className="gp-teks">
                <b>{tr(PENJAGA[pesan.dari].nama)}</b>
                <span>{tr(pesan.teks)}</span>
              </span>
            </div>
            </div>
            <div className="gp-judulbaris">
              <h3 className="gp-bagian">{tr(sk.judulLangkah)}</h3>
              <span className="gp-ket">{tr("{n} dipilih", { n: nPilih })}</span>
            </div>
            <p className="gp-petunjukketuk">
              <Ikon nama="ceklis" size={16} />
              {tr(sk.petunjukPilih)}
            </p>
            <div className="gp-jurus">
              {sk.langkah.map((l) => {
                const on = Boolean(pilihan[l.id]);
                return (
                  <button key={l.id} type="button" className={on ? "on" : ""} aria-pressed={on} onClick={() => pilih(l)}>
                    <Penjaga id={l.penjaga} tingkat={3} ukuran={32} />
                    <span className="gp-teks">
                      <b>{tr(l.nama)}</b>
                      <span>{tr(l.contoh)}</span>
                    </span>
                    <span className="gp-pakai" aria-hidden="true">
                      {on ? <Ikon nama="centang" size={16} /> : <Ikon nama="tambah" size={16} />}
                      {on ? tr("Dipakai") : tr("Pakai")}
                    </span>
                  </button>
                );
              })}
            </div>
            <h3 className="gp-bagian">{tr("Pilihan lain")}</h3>
            <div className="gp-jurus lain">
              {sk.tidakAman.map((p) => (
                <button key={p.id} type="button" onClick={() => {
                    setPesan({ dari: "teduh", teks: tr("{alasan} Coba langkah lain.", { alasan: tr(p.alasan) }), peringatan: true });
                    goyang();
                  }}>
                  <span className="gp-teks">
                    <b>{tr(p.label)}</b>
                  </span>
                  <Ikon nama="info" size={16} />
                </button>
              ))}
            </div>
          </div>
        )}

        {langkah === "suara" && (
          <div className="gp-isi">
            <div className="gp-panggungadegan">
              <AdeganSesudah adegan={sk.adegan} />
            </div>
            <div className="gp-kutipan besar">
              <span className="gp-label">{sk.korban}</span>
              <q>{tr(sk.suaraKorban)}</q>
            </div>
            <div className="gp-kartuputih">
              <span className="gp-label">{tr("Belakangan")}</span>
              <p className="gp-paragraf kiri">{tr(sk.pemulihan)}</p>
            </div>
          </div>
        )}

        {langkah === "refleksi" && (
          <div className="gp-isi">
            <label className="gp-judulkartu" htmlFor="gp-refleksi">
              {tr(sk.refleksi)}
            </label>
            <textarea
              id="gp-refleksi"
              className="gp-input"
              rows={3}
              value={refleksi}
              onChange={(e) => setRefleksi(e.target.value)}
              placeholder={rumah ? tr("Hanya Ibu yang bisa membaca ini.") : tr("Cuma kamu yang bisa baca.")}
            />
          </div>
        )}

        <button type="button" className="gp-kalauterjadi" onClick={onLapor}>
          <Ikon nama="perisaiCentang" size={18} />
          {rumah ? tr("Kalau ini terjadi pada {anak}, kabari {guru} lewat Lapor Aman", { anak: "Kirana", guru: guruBk }) : tr("Kalau ini terjadi padamu, cerita ke {guru} lewat Lapor Aman", { guru: guruBk })}
        </button>
      </div>

      <footer className="gp-kaki">
        {langkah === "catatan" && (
          <div className="gp-duatombol">
            <button type="button" className="gp-tombol lembut" onClick={onTutup}>
              {tr("Lewati")}
            </button>
            <button type="button" className="gp-tombol" onClick={() => setLangkah("kejadian")}>
              {tr("Mulai adegan")}
            </button>
          </div>
        )}
        {langkah === "kejadian" && (
          <button type="button" className="gp-tombol" onClick={() => (akhirKejadian ? setLangkah("pilih") : setPanel(panel + 1))}>
            {akhirKejadian ? (rumah ? tr("Apa yang Ibu lakukan?") : tr("Kamu lihat ini. Terus?")) : tr("Lanjut")}
          </button>
        )}
        {langkah === "pilih" && (
          <button type="button" className="gp-tombol" disabled={!tuntas} onClick={() => setLangkah("suara")}>
            {tuntas ? tr("Lihat hasilnya") : tr(sk.tombolLanjut)}
          </button>
        )}
        {langkah === "suara" && (
          <button type="button" className="gp-tombol" onClick={() => setLangkah("refleksi")}>
            {tr("Lanjut")}
          </button>
        )}
        {langkah === "refleksi" && (
          <button type="button" className="gp-tombol" disabled={refleksi.trim().length < BUKTI_MIN} onClick={onSelesai}>
            {tr("Selesai · {hadiah}", { hadiah })}
          </button>
        )}
      </footer>
    </div>
  );
}
