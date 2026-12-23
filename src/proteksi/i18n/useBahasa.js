import { useSyncExternalStore } from "react";
import { bacaBahasa, bacaVersiTeks, langganBahasa } from "./bahasa.js";

/** Bahasa aktif. Komponen yang memanggil ini merender ulang saat switch diganti atau teks dari CMS masuk. */
export function useBahasa() {
  useSyncExternalStore(langganBahasa, bacaVersiTeks, () => 0);
  return useSyncExternalStore(langganBahasa, bacaBahasa, () => "id");
}
