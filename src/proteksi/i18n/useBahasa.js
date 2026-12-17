import { useSyncExternalStore } from "react";
import { bacaBahasa, langganBahasa } from "./bahasa.js";

/** Bahasa aktif. Komponen yang memanggil ini merender ulang saat switch diganti. */
export function useBahasa() {
  return useSyncExternalStore(langganBahasa, bacaBahasa, () => "id");
}
