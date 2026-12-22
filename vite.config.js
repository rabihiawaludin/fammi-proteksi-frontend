import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

/**
 * PWA ditujukan untuk aplikasi keluarga (orang tua + siswa/remaja).
 * Dasbor sekolah tetap dipakai di browser; banner pasang hanya muncul di peran ortu/remaja.
 */
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.svg", "icons/apple-touch-icon.png", "img/fammi-logo.png"],
      manifest: {
        id: "/",
        name: "Sekolah Proteksi",
        short_name: "Proteksi",
        description: "Aplikasi keluarga Sekolah Proteksi: Screening HEART, Lapor Aman, dan checklist.",
        lang: "id",
        dir: "ltr",
        start_url: "/",
        scope: "/",
        display: "standalone",
        orientation: "portrait-primary",
        background_color: "#F6F1FD",
        theme_color: "#4F1DB8",
        categories: ["education", "lifestyle"],
        icons: [
          {
            src: "/icons/icon-192.png",
            sizes: "192x192",
            type: "image/png",
            purpose: "any",
          },
          {
            src: "/icons/icon-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any",
          },
          {
            src: "/icons/maskable-192.png",
            sizes: "192x192",
            type: "image/png",
            purpose: "maskable",
          },
          {
            src: "/icons/maskable-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
      workbox: {
        navigateFallback: "/index.html",
        // Pembuat PDF dan PPT besar dan jarang dipakai; diambil saat tombolnya ditekan.
        globIgnores: ["**/buatLaporan-*.js", "**/buatPptx-*.js", "**/LaporanYayasan-*"],
        globPatterns: ["**/*.{js,css,html,svg,png,woff2}"],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.startsWith("/api/"),
            handler: "NetworkOnly",
          },
        ],
      },
      devOptions: {
        // Di dev, PWA off supaya tidak mengganggu HMR. Uji di `npm run build && npm run preview`.
        enabled: false,
      },
    }),
  ],
  server: {
    host: true,
    port: parseInt(process.env.PORT || "5173", 10),
    strictPort: false,
    proxy: {
      "/api": {
        target: process.env.VITE_PROXY_TARGET || "http://127.0.0.1:8000",
        changeOrigin: true,
      },
    },
  },
  // Preview (setelah build) juga proxy /api, supaya HP cukup buka IP:5173.
  preview: {
    host: true,
    port: parseInt(process.env.PORT || "5173", 10),
    strictPort: false,
    proxy: {
      "/api": {
        target: process.env.VITE_PROXY_TARGET || "http://127.0.0.1:8000",
        changeOrigin: true,
      },
    },
  },
});

