import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { MotionConfig } from "motion/react";
import { registerSW } from "virtual:pwa-register";
import App from "./App";
import "./dasar.css";

// Service worker PWA (aktif di build/preview). Cache aset; API tetap network-only.
registerSW({ immediate: true });

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <App />
    </MotionConfig>
  </StrictMode>,
);
