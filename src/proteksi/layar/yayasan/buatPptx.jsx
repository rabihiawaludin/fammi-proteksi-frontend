import PptxGenJS from "pptxgenjs";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import Slide from "./Slide.jsx";
import { SLIDE, judulSlide } from "./dataSlide.js";

/*
 * Slide PPT disalin dari slide di layar: kotak, batang, dan teks menjadi objek PowerPoint yang bisa disunting,
 * hanya ikon yang menjadi gambar. Tampilan slide cukup diubah di Slide.jsx, hasil PPT ikut berubah.
 */
const LEBAR = 1060;
const INCI = 13.333 / LEBAR;
const POIN = INCI * 72;
// Font aplikasi tidak ada di komputer penerima; Arial ada di Windows, Mac, dan Google Slides.
const FONT = "Arial";

function warna(css, opasitas = 1) {
  const [r, g, b, a = 1] = (css.match(/[\d.]+/g) ?? [0, 0, 0, 0]).map(Number);
  return {
    color: [r, g, b].map((x) => Math.round(x).toString(16).padStart(2, "0")).join("").toUpperCase(),
    transparency: Math.round((1 - a * opasitas) * 100),
  };
}

function kotak(r) {
  return { x: r.left * INCI, y: r.top * INCI, w: r.width * INCI, h: r.height * INCI };
}

function gambarIkon(svg, css) {
  const sisi = 192;
  const kanvas = document.createElement("canvas");
  kanvas.width = sisi;
  kanvas.height = sisi;
  const c = kanvas.getContext("2d");
  c.scale(sisi / 24, sisi / 24);
  c.fillStyle = css;
  c.fill(new Path2D(svg.querySelector("path").getAttribute("d")));
  return kanvas.toDataURL("image/png");
}

const ukur = document.createElement("canvas").getContext("2d");

/** Mengelompokkan huruf per baris tampilan, supaya PowerPoint memecah baris di tempat yang sama. */
function barisTeks(el, asal) {
  const baris = [];
  const jalan = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const jarak = document.createRange();
  for (let node = jalan.nextNode(); node; node = jalan.nextNode()) {
    const cs = getComputedStyle(node.parentElement);
    const gaya = { tebal: Number(cs.fontWeight) >= 600, css: cs.color, ukuran: parseFloat(cs.fontSize) };
    for (let i = 0; i < node.length; i += 1) {
      jarak.setStart(node, i);
      jarak.setEnd(node, i + 1);
      const r = jarak.getClientRects()[0];
      if (!r || r.width === 0) continue;
      const kiri = r.left - asal.left;
      const atas = r.top - asal.top;
      let b = baris[baris.length - 1];
      if (!b || atas > b.atas + 3) {
        b = { atas, tinggi: r.height, kiri, kanan: kiri, potong: [] };
        baris.push(b);
      }
      b.kanan = kiri + r.width;
      const p = b.potong[b.potong.length - 1];
      if (p && p.tebal === gaya.tebal && p.css === gaya.css && p.ukuran === gaya.ukuran) p.teks += node.data[i];
      else b.potong.push({ ...gaya, teks: node.data[i] });
    }
  }
  return baris;
}

function perataan(el, cs) {
  const induk = getComputedStyle(el.parentElement);
  if (cs.textAlign === "right") return "right";
  if (induk.justifyContent === "space-between" && induk.display === "flex" && el === el.parentElement.lastElementChild && el.previousElementSibling) return "right";
  if (cs.textAlign === "center" || (cs.display === "flex" && cs.justifyContent === "center")) return "center";
  return "left";
}

function tulisTeks(slide, el, cs, asal, opasitas) {
  const baris = barisTeks(el, asal);
  if (!baris.length) return;
  let arial = 0;
  let asli = 0;
  let huruf = 0;
  for (const b of baris) {
    for (const p of b.potong) {
      ukur.font = `${p.tebal ? "bold " : ""}${p.ukuran}px ${FONT}`;
      arial += ukur.measureText(p.teks).width;
      huruf += p.teks.length;
    }
    asli += b.kanan - b.kiri;
  }
  const besar = Math.max(...baris[0].potong.map((p) => p.ukuran));
  // Jarak huruf menyamakan lebar Arial dengan font aplikasi, dibatasi supaya tetap enak dibaca.
  const batas = besar * 0.12;
  const pas = Math.max(-batas, Math.min(batas, (asli - arial) / huruf)) * POIN;
  const langkah = baris.length > 1 ? (baris[baris.length - 1].atas - baris[0].atas) / (baris.length - 1) : besar * 1.25;
  const kiri = Math.min(...baris.map((b) => b.kiri));
  const kanan = Math.max(...baris.map((b) => b.kanan));
  const atas = baris[0].atas + baris[0].tinggi / 2 - langkah / 2;
  const isi = baris.flatMap((b, i) => b.potong.map((p, j) => ({
    text: j === b.potong.length - 1 ? p.teks.trimEnd() : p.teks,
    options: { bold: p.tebal, ...warna(p.css, opasitas), fontSize: Math.round(p.ukuran * POIN * 10) / 10, charSpacing: pas, softBreakBefore: i > 0 && j === 0 },
  })));
  slide.addText(isi, {
    ...kotak({ left: kiri, top: atas, width: kanan - kiri, height: langkah * baris.length }),
    align: perataan(el, cs),
    valign: "middle",
    margin: 0,
    wrap: false,
    fontFace: FONT,
    lineSpacing: baris.length > 1 ? Math.round(langkah * POIN * 10) / 10 : undefined,
  });
}

function tulisKotak(slide, el, cs, r, opasitas) {
  const isi = warna(cs.backgroundColor, opasitas);
  const tepi = parseFloat(cs.borderLeftWidth) > 0;
  if (!tepi && parseFloat(cs.borderTopWidth) > 0) {
    slide.addShape("line", { ...kotak({ ...r, height: 0 }), line: { color: warna(cs.borderTopColor).color, width: 0.75 } });
  }
  if (isi.transparency === 100 && !tepi) return;
  const gaya = { fill: isi };
  if (tepi) gaya.line = { color: warna(cs.borderLeftColor).color, width: 0.75 };
  const bulat = Math.min(parseFloat(cs.borderTopLeftRadius) || 0, r.width / 2, r.height / 2);
  const tambah = (k, radius) => slide.addShape(radius > 0 ? "roundRect" : "rect", { ...kotak(k), ...gaya, ...(radius > 0 ? { rectRadius: radius * INCI } : {}) });

  // PowerPoint tidak bisa memotong isi di luar sudut bulat jalurnya, jadi ujung batang dibulatkan sendiri.
  const induk = getComputedStyle(el.parentElement);
  const ujung = induk.overflow === "hidden" ? Math.min(parseFloat(induk.borderTopLeftRadius) || 0, r.width / 2) : 0;
  if (ujung > bulat && !el.previousElementSibling) {
    tambah(r, ujung);
    tambah({ ...r, left: r.left + ujung, width: r.width - ujung }, 0);
  } else {
    tambah(r, bulat);
  }
}

function salin(slide, el, asal, opasitasInduk = 1) {
  const cs = getComputedStyle(el);
  const b = el.getBoundingClientRect();
  if (cs.display === "none") return;
  const r = { left: b.left - asal.left, top: b.top - asal.top, width: b.width, height: b.height };
  const opasitas = opasitasInduk * Number(cs.opacity);
  if (el.tagName.toLowerCase() === "svg") {
    slide.addImage({ data: gambarIkon(el, cs.color), ...kotak(r) });
    return;
  }
  if (r.width > 0) tulisKotak(slide, el, cs, r, opasitas);
  if ([...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.data.trim())) {
    tulisTeks(slide, el, cs, asal, opasitas);
    return;
  }
  for (const anak of el.children) salin(slide, anak, asal, opasitas);
}

/** Satu berkas untuk satu kelas: 11 slide 16:9. */
export async function buatPptx({ kelas, asal }) {
  const wadah = document.createElement("div");
  wadah.style.cssText = `position:fixed;left:-20000px;top:0;width:${LEBAR}px;`;
  wadah.setAttribute("aria-hidden", "true");
  document.body.append(wadah);
  const akar = createRoot(wadah);
  try {
    flushSync(() => akar.render(SLIDE.map((x, nomor) => <Slide key={x.id} kelas={kelas} nomor={nomor} asal={asal} />)));
    await Promise.all([document.fonts.load("16px 'Google Sans Flex Variable'"), document.fonts.load("bold 16px 'Google Sans Flex Variable'")]);

    const pptx = new PptxGenJS();
    pptx.defineLayout({ name: "LAPORAN", width: 13.333, height: 7.5 });
    pptx.layout = "LAPORAN";
    pptx.title = `${asal} · Kelas ${kelas.kode}`;
    pptx.company = "Fammi";
    pptx.theme = { headFontFace: FONT, bodyFontFace: FONT };
    [...wadah.children].forEach((el, i) => {
      const slide = pptx.addSlide();
      slide.background = { color: "FFFFFF" };
      const r = el.getBoundingClientRect();
      for (const anak of el.children) salin(slide, anak, r);
      slide.addNotes(judulSlide(SLIDE[i], kelas.kode));
    });
    return pptx;
  } finally {
    akar.unmount();
    wadah.remove();
  }
}

export async function unduhPptx({ nama, ...isi }) {
  const pptx = await buatPptx(isi);
  await pptx.writeFile({ fileName: nama });
}
