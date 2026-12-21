import { ClipPath, Defs, Document, Font, Image, Page, Path, Rect, StyleSheet, Svg, Text, View } from "@react-pdf/renderer";
import qrcode from "qrcode-generator";
import fontBiasa from "./font/GoogleSansFlex-400.woff?url";
import fontTebal from "./font/GoogleSansFlex-700.woff?url";

/**
 * PDF satu halaman A4 "Hasil Screening HEART" untuk orang tua, mengikuti desain pemilik produk.
 * Isinya sudah final dari server (LaporanHeartPdf.php); berkas ini hanya menggambar.
 * Teksnya selalu Bahasa Indonesia, sama seperti isi instrumen.
 */
Font.register({ family: "GSF", fonts: [{ src: fontBiasa }, { src: fontTebal, fontWeight: 700 }] });
Font.registerHyphenationCallback((kata) => [kata]);

// Ukuran desain memakai piksel layar (794 x 1123), kertas A4 memakai poin.
const p = (px) => px * 0.75;

const UNGU = "#521FAC";
const UNGU_TUA = "#2B0572";
const UNGU_MUDA = "#EEEAFF";
const ABU = "#4A4A4A";
const WARNA = {
  baik: { bg: "#DCF4CA", fg: "#236F1A", kuat: "#4EB826" },
  perhatian: { bg: "#FFEEC1", fg: "#7A4600", kuat: "#FB8603" },
  waspada: { bg: "#FFDCDC", fg: "#9E2B2E", kuat: "#CB494B" },
};
const WARNA_SKOR = [WARNA.baik, WARNA.perhatian, WARNA.waspada];

const IKON = {
  orang: "M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z",
  hati: "M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z",
  gembok: "M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z",
  jempol: "M1 21h4V9H1v12zm22-11c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.59 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-2z",
  bendera: "M14.4 6L14 4H5v17h2v-7h5.6l.4 2h7V6z",
  rumah: "M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z",
  ponsel: "M17 1.01L7 1c-1.1 0-2 .9-2 2v18c0 1.1.9 2 2 2h10c1.1 0 2-.9 2-2V3c0-1.1-.9-1.99-2-1.99zM17 19H7V5h10v14z",
  cari: "M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z",
  centang: "M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z",
  gedung: "M12 7V3H2v18h20V7H12zM6 19H4v-2h2v2zm0-4H4v-2h2v2zm0-4H4V9h2v2zm0-4H4V5h2v2zm4 12H8v-2h2v2zm0-4H8v-2h2v2zm0-4H8V9h2v2zm0-4H8V5h2v2zm10 12h-8v-2h2v-2h-2v-2h2v-2h-2V9h8v10z",
};

const g = StyleSheet.create({
  halaman: { fontFamily: "GSF", fontSize: p(12), lineHeight: 1.4, color: "#000000", paddingVertical: p(32), paddingHorizontal: p(40) },
  // Tinggi dikunci supaya selalu satu lembar A4; sisa ruang dibagi rata antarbagian.
  isi: { height: 841 - p(64), justifyContent: "space-between" },
  baris: { flexDirection: "row", alignItems: "center" },
  kartu: { borderWidth: 0.75, borderColor: "#EAEAEA", borderRadius: p(16), paddingVertical: p(12), paddingHorizontal: p(16) },
  tebal: { fontWeight: 700 },
  judul: { fontSize: p(13), fontWeight: 700 },
  kecil: { fontSize: p(11), color: ABU, lineHeight: 1.35 },
  mono: { fontFamily: "Courier-Bold", fontSize: p(12.5), lineHeight: 1.4 },
  tengah: { alignItems: "center", justifyContent: "center" },
});

function Gambar({ d, warna, ukuran }) {
  return (
    <Svg viewBox="0 0 24 24" width={p(ukuran)} height={p(ukuran)} style={{ flexShrink: 0 }}>
      <Path d={d} fill={warna} />
    </Svg>
  );
}

function KotakIkon({ d, warna = UNGU, bg = UNGU_MUDA }) {
  return (
    <View style={[g.tengah, { width: p(28), height: p(28), borderRadius: p(6), backgroundColor: bg, flexShrink: 0 }]}>
      <Gambar d={d} warna={warna} ukuran={18} />
    </View>
  );
}

function BulatIkon({ d, warna }) {
  return (
    <View style={[g.tengah, { width: p(40), height: p(40), borderRadius: p(20), borderWidth: 1.5, borderColor: warna, flexShrink: 0 }]}>
      <Gambar d={d} warna={warna} ukuran={22} />
    </View>
  );
}

function Nomor({ n, ukuran = 20, putus = false }) {
  const rupa = putus ? { borderWidth: 1, borderStyle: "dashed", borderColor: UNGU } : { backgroundColor: UNGU };
  return (
    <View style={[g.tengah, rupa, { width: p(ukuran), height: p(ukuran), borderRadius: p(ukuran / 2), flexShrink: 0 }]}>
      <Text style={{ fontSize: p(ukuran > 16 ? 11 : 10), fontWeight: 700, lineHeight: 1, color: putus ? UNGU : "#FFFFFF" }}>{n}</Text>
    </View>
  );
}

function Huruf({ kode, warna, ukuran = 28 }) {
  return (
    <View style={[g.tengah, { width: p(ukuran), height: p(ukuran), borderRadius: p(6), backgroundColor: warna.bg, flexShrink: 0 }]}>
      <Text style={{ fontSize: p(12), fontWeight: 700, lineHeight: 1, color: warna.fg }}>{kode}</Text>
    </View>
  );
}

function KodeQr({ alamat, ukuran }) {
  const qr = qrcode(0, "M");
  qr.addData(alamat);
  qr.make();
  const n = qr.getModuleCount();
  let d = "";
  for (let y = 0; y < n; y += 1) {
    for (let x = 0; x < n; x += 1) if (qr.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
  }
  return (
    <Svg viewBox={`0 0 ${n} ${n}`} width={p(ukuran)} height={p(ukuran)} style={{ flexShrink: 0 }}>
      <Path d={d} fill="#000000" />
    </Svg>
  );
}

const HATI = "M100 174 C 62 146 10 112 10 62 C 10 30 34 10 62 10 C 80 10 93 20 100 33 C 107 20 120 10 138 10 C 166 10 190 30 190 62 C 190 112 138 146 100 174 Z";
const KEPING = {
  H: { x: 0, y: 0, w: 97.5, h: 69, tx: 56, ty: 51 },
  E: { x: 102.5, y: 0, w: 97.5, h: 69, tx: 144, ty: 51 },
  A: { x: 0, y: 74, w: 97.5, h: 46, tx: 62, ty: 105 },
  R: { x: 102.5, y: 74, w: 97.5, h: 46, tx: 138, ty: 105 },
  T: { x: 0, y: 125, w: 200, h: 55, tx: 100, ty: 151 },
};

function PetaHati({ aspek }) {
  return (
    <Svg viewBox="0 0 200 180" width={p(176)} height={p(158)} style={{ flexShrink: 0 }}>
      <Defs>
        <ClipPath id="hati">
          <Path d={HATI} />
        </ClipPath>
      </Defs>
      {aspek.map((a) => {
        const k = KEPING[a.kode];
        return <Rect key={a.kode} x={k.x} y={k.y} width={k.w} height={k.h} fill={WARNA[a.status].bg} clipPath="url(#hati)" />;
      })}
      {aspek.map((a) => {
        const k = KEPING[a.kode];
        return (
          <Text key={a.kode} x={k.tx} y={k.ty} textAnchor="middle" fill={WARNA[a.status].fg} style={{ fontFamily: "GSF", fontSize: 18, fontWeight: 700 }}>
            {a.kode}
          </Text>
        );
      })}
    </Svg>
  );
}

function DaftarButir({ judul, ikon, warna, butir, kosongIkon, kosongJudul, kosongIsi }) {
  return (
    <View style={[g.kartu, { flex: 1 }]}>
      <View style={[g.baris, { gap: p(10), marginBottom: p(4) }]}>
        <KotakIkon d={ikon} warna={warna.fg} bg={warna.bg} />
        <Text style={g.judul}>{judul}</Text>
      </View>
      {butir.map((b) => (
        <View key={b.id} style={{ flexDirection: "row", gap: p(10), paddingTop: p(9) }}>
          <Huruf kode={b.kode} warna={WARNA_SKOR[b.skor]} />
          <View style={{ flex: 1 }}>
            <Text style={g.tebal}>{b.indikator}</Text>
            <Text style={{ fontSize: p(12), color: "#333333", lineHeight: 1.35 }}>{b.teks}</Text>
          </View>
        </View>
      ))}
      {butir.length === 0 ? (
        <View style={[g.tengah, { flex: 1, gap: p(6), marginTop: p(6), padding: p(12), minHeight: p(120), borderRadius: p(12), backgroundColor: "#F9F9F9" }]}>
          <Gambar d={kosongIkon} warna="#6B6B6B" ukuran={22} />
          <Text style={[g.tebal, { textAlign: "center" }]}>{kosongJudul}</Text>
          <Text style={[g.kecil, { textAlign: "center" }]}>{kosongIsi}</Text>
        </View>
      ) : null}
    </View>
  );
}

function BarisAkun({ label, children }) {
  return (
    <View style={{ flexDirection: "row", gap: p(6) }}>
      <Text style={{ width: p(64), color: ABU }}>{label}</Text>
      <View style={{ flex: 1 }}>{children}</View>
    </View>
  );
}

/** Username panjang dikecilkan dulu, lalu dipecah dua baris; tanda hubung tidak boleh muncul di tengahnya. */
function Username({ nama }) {
  const LEBAR = 160;
  const MUAT = 29;
  const baris = nama.length > MUAT ? nama.match(new RegExp(`.{1,${MUAT}}`, "g")) : [nama];
  const ukuran = Math.min(12.5, LEBAR / (Math.min(nama.length, MUAT) * 0.6));
  return baris.map((b) => (
    <Text key={b} style={[g.mono, { fontSize: p(ukuran) }]}>
      {b}
    </Text>
  ));
}

export default function LaporanHeartPdf({ isi }) {
  const { sekolah, siswa, akun, aspek, langkah } = isi;
  const situs = akun.url.replace(/^https?:\/\//, "").replace(/\/$/, "");
  const status = WARNA[isi.status] || WARNA.baik;
  // Hasil lama tanpa rincian jawaban: daftar kosong tidak boleh terbaca sebagai "aman".
  const tanpaRincian =
    isi.rinci === false
      ? { kosongIkon: IKON.cari, kosongJudul: "Rincian jawaban belum tersedia", kosongIsi: "Tanyakan ke wali kelas untuk penjelasan hasil ini." }
      : null;

  return (
    <Document title={`Hasil Screening HEART ${siswa.nama}`} author="Sekolah Proteksi" language="id">
      <Page size="A4" style={g.halaman}>
        <View style={g.isi}>
        <View style={[g.baris, { gap: p(14) }]}>
          {sekolah.logo ? (
            <Image src={sekolah.logo} style={{ height: p(40), maxWidth: p(120), objectFit: "contain" }} />
          ) : (
            <View style={[g.tengah, { width: p(46), height: p(36), borderRadius: p(6), backgroundColor: "#F3F3F3" }]}>
              <Gambar d={IKON.gedung} warna="#6B6B6B" ukuran={20} />
            </View>
          )}
          <View style={{ width: 0.75, height: p(32), backgroundColor: "#EAEAEA" }} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: p(14), fontWeight: 700, color: UNGU_TUA }}>Hasil Screening HEART</Text>
            <Text>{sekolah.nama}</Text>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            {sekolah.kota ? <Text style={g.tebal}>{sekolah.kota}</Text> : null}
            {isi.tanggal ? <Text>{isi.tanggal}</Text> : null}
          </View>
        </View>

        <View style={{ flexDirection: "row", gap: p(12) }}>
          <View style={[g.kartu, { flex: 1, justifyContent: "center", gap: p(12) }]}>
            <View style={[g.baris, { gap: p(12) }]}>
              <BulatIkon d={IKON.orang} warna={UNGU} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: p(15), fontWeight: 700, lineHeight: 1.2 }}>{siswa.nama}</Text>
                <Text style={{ color: ABU, marginTop: p(3) }}>
                  {siswa.kelas ? <Text style={{ color: UNGU, fontWeight: 700 }}>Kelas {siswa.kelas}</Text> : null}
                  {siswa.wali ? `${siswa.kelas ? "  ·  " : ""}Wali kelas ${siswa.wali}` : ""}
                </Text>
              </View>
            </View>
            <View style={[g.baris, { gap: p(12), borderTopWidth: 0.75, borderTopColor: "#EAEAEA", paddingTop: p(12) }]}>
              <BulatIkon d={IKON.hati} warna={status.kuat} />
              <View>
                <Text style={g.kecil}>Hasil Asesmen</Text>
                <Text style={{ fontSize: p(15), fontWeight: 700, lineHeight: 1.2, color: status.fg }}>{isi.label}</Text>
              </View>
            </View>
          </View>

          <View style={[g.kartu, g.baris, { width: p(370), gap: p(12) }]}>
            <View style={{ flex: 1, gap: p(5) }}>
              <View style={[g.baris, { gap: p(10) }]}>
                <KotakIkon d={IKON.gembok} />
                <Text style={g.judul}>Akun Ayah Bunda</Text>
              </View>
              <BarisAkun label="Username">
                <Username nama={akun.username || "-"} />
              </BarisAkun>
              {akun.passcode ? (
                <BarisAkun label="Passcode">
                  <Text style={g.mono}>{akun.passcode}</Text>
                </BarisAkun>
              ) : (
                <BarisAkun label="Password">
                  <Text>{akun.aktif ? "Akun sudah aktif, pakai password Anda" : "Tanyakan ke wali kelas"}</Text>
                </BarisAkun>
              )}
              <Text style={g.kecil}>
                Scan QR atau buka <Text style={{ color: UNGU, fontWeight: 700 }}>{`${situs}. `}</Text>
                {akun.passcode ? "Passcode hanya untuk masuk pertama kali. " : ""}Mohon jaga kerahasiaan akun.
              </Text>
            </View>
            <KodeQr alamat={akun.url} ukuran={88} />
          </View>
        </View>

        <View style={{ flexDirection: "row", gap: p(12), alignItems: "flex-start", backgroundColor: "#DFD8FF", borderRadius: p(16), paddingVertical: p(12), paddingHorizontal: p(16) }}>
          <View style={[g.tengah, { height: p(24), paddingHorizontal: p(12), borderRadius: p(12), backgroundColor: UNGU }]}>
            <Text style={{ fontSize: p(12), color: "#DFD8FF", lineHeight: 1 }}>Ringkasan</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: p(13), lineHeight: 1.5, color: UNGU_TUA }}>{isi.ringkasan}</Text>
            <Text style={{ fontSize: p(11), color: UNGU_TUA }}>Hasil ini gambaran awal, bukan diagnosis.</Text>
          </View>
        </View>

        <View style={[g.kartu, { gap: p(6) }]}>
          <View style={[g.baris, { gap: p(12) }]}>
            <KotakIkon d={IKON.hati} />
            <Text style={g.judul}>Peta HEART Ananda</Text>
            <Text style={[g.kecil, { marginLeft: "auto" }]}>Makin kecil skornya, makin baik</Text>
          </View>
          <View style={[g.baris, { gap: p(22) }]}>
            <PetaHati aspek={aspek} />
            <View style={{ flex: 1, gap: p(9) }}>
              {aspek.map((a) => (
                <View key={a.kode} style={[g.baris, { gap: p(12) }]}>
                  <Huruf kode={a.kode} warna={WARNA[a.status]} ukuran={26} />
                  <View style={{ flex: 1, gap: p(3) }}>
                    <View style={[g.baris, { justifyContent: "space-between" }]}>
                      <Text>{a.nama}</Text>
                      <Text>
                        <Text style={g.tebal}>{a.skor}</Text>
                        <Text style={{ color: "#6B6B6B" }}>/10</Text>
                      </Text>
                    </View>
                    <View style={{ height: p(6), borderRadius: p(3), backgroundColor: "#F3F3F3" }}>
                      {a.skor > 0 ? <View style={{ height: p(6), width: `${a.skor * 10}%`, borderRadius: p(3), backgroundColor: WARNA[a.status].kuat }} /> : null}
                    </View>
                  </View>
                  <View style={[g.tengah, { width: p(140), height: p(22), borderRadius: p(11), backgroundColor: WARNA[a.status].bg }]}>
                    <Text style={{ fontSize: p(11), fontWeight: 700, lineHeight: 1, color: WARNA[a.status].fg }}>{a.label}</Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        </View>

        <View style={{ flexDirection: "row", gap: p(12) }}>
          <DaftarButir
            judul={isi.positif.length ? `${isi.positif.length} Hal Positif yang Perlu Dipertahankan` : "Hal Positif yang Perlu Dipertahankan"}
            ikon={IKON.jempol}
            warna={WARNA.baik}
            butir={isi.positif}
            kosongIkon={IKON.cari}
            kosongJudul="Belum ada hal positif yang menonjol"
            kosongIsi="Perhatikan hal baik kecil yang Ananda lakukan sehari-hari, lalu sampaikan apresiasi."
            {...tanpaRincian}
          />
          <DaftarButir
            judul={isi.perhatian.length ? `${isi.perhatian.length} Indikator yang Perlu Perhatian` : "Indikator yang Perlu Perhatian"}
            ikon={IKON.bendera}
            warna={WARNA.waspada}
            butir={isi.perhatian}
            kosongIkon={IKON.centang}
            kosongJudul="Tidak ada indikator yang perlu perhatian"
            kosongIsi="Tetap jaga kebiasaan baik Ananda di rumah."
            {...tanpaRincian}
          />
        </View>

        <View style={[g.kartu, { flexDirection: "row", gap: p(14) }]}>
          <View style={{ flex: 1, gap: p(8) }}>
            <View style={[g.baris, { gap: p(10) }]}>
              <KotakIkon d={IKON.rumah} />
              <Text style={[g.judul, { flex: 1, lineHeight: 1.3 }]}>
                Tindak lanjut di rumah{langkah ? " untuk " : ""}
                {langkah ? <Text style={{ color: UNGU }}>{langkah.indikator}</Text> : null}
              </Text>
            </View>
            <View style={{ flexDirection: "row", gap: p(10) }}>
              <Nomor n={1} />
              <View style={{ flex: 1, gap: p(2) }}>
                <Text>
                  <Text style={{ fontWeight: 700, color: UNGU_TUA }}>Tahap 1</Text>
                  <Text style={{ fontSize: p(11), color: "#6B6B6B" }}>{"  "}Mulai dari langkah ini</Text>
                </Text>
                <Text style={{ fontSize: p(12), lineHeight: 1.45 }}>{langkah?.teks || "Buka aplikasi untuk melihat langkah yang disarankan."}</Text>
              </View>
            </View>
            <View style={[g.baris, { gap: p(8) }]}>
              <Nomor n={2} putus />
              <Text style={{ color: ABU }}>Tahap 2</Text>
              <Nomor n={3} putus />
              <Text style={{ color: ABU }}>Tahap 3</Text>
              <Text style={[g.kecil, { marginLeft: "auto" }]}>Selengkapnya di aplikasi</Text>
            </View>
          </View>
          <View style={{ width: p(250), gap: p(6), padding: p(12), borderRadius: p(12), backgroundColor: UNGU_MUDA }}>
            <View style={[g.baris, { gap: p(8) }]}>
              <Gambar d={IKON.ponsel} warna={UNGU} ukuran={16} />
              <Text style={{ flex: 1, fontWeight: 700, color: UNGU_TUA }}>Cek tindak lanjut di aplikasi</Text>
            </View>
            {["Scan QR di kanan atas laporan ini", `Masukkan username dan ${akun.passcode ? "passcode" : "password"}`, "Buka menu Checklist untuk tindak lanjut lengkap"].map((t, i) => (
              <View key={t} style={{ flexDirection: "row", gap: p(6) }}>
                <Nomor n={i + 1} ukuran={16} />
                <Text style={{ flex: 1, fontSize: p(11), color: UNGU_TUA }}>{t}</Text>
              </View>
            ))}
          </View>
        </View>
        </View>
      </Page>
    </Document>
  );
}
