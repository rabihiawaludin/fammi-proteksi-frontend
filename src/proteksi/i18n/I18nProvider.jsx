import { useBahasa } from "./useBahasa.js";

/**
 * Bahasa disimpan di modul, bukan di state React. Anak yang sama tidak ikut merender ulang
 * hanya karena induk ini merender, jadi akar aplikasi wajib memanggil useBahasa().
 */
export default function I18nProvider({ children }) {
  useBahasa();
  return children;
}
