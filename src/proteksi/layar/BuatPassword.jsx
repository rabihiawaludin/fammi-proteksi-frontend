import { useEffect, useId, useRef } from "react";
import { tr } from "../i18n/bahasa.js";
import SwitchBahasa from "../i18n/SwitchBahasa.jsx";
import { useAuth } from "../api/AuthContext";
import { FormSandi } from "../bersama/DialogGantiSandi";
import dialog from "../bersama/dialogGantiSandi.module.css";
import css from "./Login.module.css";

/** Wajib sesudah masuk dengan passcode. Passcode baru hangus saat password ini tersimpan. */
export default function BuatPassword() {
  const { user, gantiPassword, logout } = useAuth();
  const judulId = useId();
  const pertamaRef = useRef(null);
  useEffect(() => pertamaRef.current?.focus(), []);

  return (
    <div className={css.page}>
      <div className={css.bahasa}>
        <SwitchBahasa />
      </div>
      <main className={css.shell}>
        <header className={css.brand}>
          <img src="/img/fammi-logo.png" alt="" width={64} height={64} className={css.logo} />
          <h1 id={judulId}>{tr("Buat password")}</h1>
          <p>{tr("Halo {nama}. Passcode hanya untuk masuk pertama kali. Berikutnya pakai password ini.", { nama: user.name })}</p>
        </header>
        <div className={dialog.dialog}>
          <FormSandi judulId={judulId} pertamaRef={pertamaRef} onBatal={logout} onSimpan={gantiPassword} wajib />
        </div>
      </main>
    </div>
  );
}
