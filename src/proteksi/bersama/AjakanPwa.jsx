import { useEffect, useState } from "react";
import { tr } from "../i18n/bahasa.js";
import { pernahDitolak, peranPwa, sudahTerpasang, tandaiDitolak } from "./pwa";
import css from "./AjakanPwa.module.css";

/**
 * Ajakan pasang ke layar utama. Hanya untuk orang tua dan siswa (remaja).
 * Muncul bila browser mendukung beforeinstallprompt dan app belum standalone.
 */
export default function AjakanPwa({ uiPeran }) {
  const [eventPasang, setEventPasang] = useState(null);
  const [terlihat, setTerlihat] = useState(false);

  useEffect(() => {
    if (!peranPwa(uiPeran) || sudahTerpasang() || pernahDitolak()) return undefined;

    function onBeforeInstall(e) {
      e.preventDefault();
      setEventPasang(e);
      setTerlihat(true);
    }

    function onInstalled() {
      setEventPasang(null);
      setTerlihat(false);
    }

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, [uiPeran]);

  if (!terlihat || !eventPasang) return null;

  async function pasang() {
    try {
      await eventPasang.prompt();
      await eventPasang.userChoice;
    } catch {
      /* user batalkan */
    } finally {
      setEventPasang(null);
      setTerlihat(false);
    }
  }

  function nanti() {
    tandaiDitolak();
    setTerlihat(false);
    setEventPasang(null);
  }

  const untukSiswa = uiPeran === "remaja";

  return (
    <div className={css.bar} role="dialog" aria-labelledby="pwa-judul">
      <div className={css.isi}>
        <p id="pwa-judul" className={css.judul}>
          {untukSiswa ? tr("Pasang di HP-mu") : tr("Pasang di HP")}
        </p>
        <p className={css.ket}>
          {untukSiswa
            ? tr("Buka Sekolah Proteksi seperti aplikasi, tanpa bilah browser.")
            : tr("Buka Sekolah Proteksi seperti aplikasi di layar utama.")}
        </p>
      </div>
      <div className={css.aksi}>
        <button type="button" className={css.nanti} onClick={nanti}>
          {tr("Nanti")}
        </button>
        <button type="button" className={css.pasang} onClick={pasang}>
          {tr("Pasang")}
        </button>
      </div>
    </div>
  );
}
