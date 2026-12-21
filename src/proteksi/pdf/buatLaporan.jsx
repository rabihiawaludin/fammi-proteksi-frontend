import { pdf } from "@react-pdf/renderer";
import LaporanHeartPdf from "./LaporanHeartPdf.jsx";

export function buatBlobLaporan(isi) {
  return pdf(<LaporanHeartPdf isi={isi} />).toBlob();
}
