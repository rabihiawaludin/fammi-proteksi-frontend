/**
 * Utilitas PWA untuk aplikasi keluarga (orang tua + siswa/remaja).
 * Banner pasang hanya untuk dua peran itu; staf sekolah tidak diganggu.
 */

const PERAN_PWA = new Set(["ortu", "remaja"]);
const KEY_TOLAK = "sp_pwa_tolak";

export function peranPwa(uiPeran) {
  return PERAN_PWA.has(uiPeran);
}

export function sudahTerpasang() {
  if (typeof window === "undefined") return false;
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true;
  return Boolean(standalone);
}

export function pernahDitolak() {
  try {
    return localStorage.getItem(KEY_TOLAK) === "1";
  } catch {
    return false;
  }
}

export function tandaiDitolak() {
  try {
    localStorage.setItem(KEY_TOLAK, "1");
  } catch {
    /* abaikan */
  }
}

export function resetTolakPwa() {
  try {
    localStorage.removeItem(KEY_TOLAK);
  } catch {
    /* abaikan */
  }
}
