import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { MotionConfig } from "motion/react";
import { registerSW } from "virtual:pwa-register";
import App from "./App";
import I18nProvider from "./proteksi/i18n/I18nProvider.jsx";
import { initBahasa } from "./proteksi/i18n/bahasa.js";
import { muatTeks, pasangTeksTersimpan } from "./proteksi/i18n/teksServer.js";
import "./dasar.css";

initBahasa();
pasangTeksTersimpan();
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") muatTeks();
});

// Service worker PWA (aktif di build/preview). Cache aset; API tetap network-only.
registerSW({ immediate: true });

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <I18nProvider>
        <App />
      </I18nProvider>
    </MotionConfig>
  </StrictMode>,
);
