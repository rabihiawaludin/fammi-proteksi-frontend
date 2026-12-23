import { useEffect, useState } from "react";
import { apiAktif, apiKasusList } from "./client";
import { mapKasusDariApi } from "./mapData";
import { tr } from "../i18n/bahasa.js";

/**
 * Daftar kasus sekolah dari API.
 * Saat enabled: daftar kosong + loading, tanpa data contoh. Sesudah itu dimuat ulang diam-diam
 * tiap 30 detik dan saat tab kembali dibuka, supaya laporan baru ikut masuk.
 */
export function useKasusListApi({ enabled = true, perPage = 100 } = {}) {
  const [state, setState] = useState({
    loading: Boolean(enabled && apiAktif()),
    error: null,
    daftar: [],
    sumber: enabled && apiAktif() ? "api" : "mock",
  });

  useEffect(() => {
    if (!enabled || !apiAktif()) {
      setState({ loading: false, error: null, daftar: [], sumber: "mock" });
      return undefined;
    }

    let hidup = true;
    setState((s) => ({ ...s, loading: true, error: null }));

    const muat = (diam) =>
      apiKasusList({ per_page: perPage })
        .then((res) => {
          if (!hidup) return;
          setState({
            loading: false,
            error: null,
            daftar: (res?.data || []).map(mapKasusDariApi),
            sumber: "api",
          });
        })
        .catch((err) => {
          if (!hidup || diam) return;
          setState({
            loading: false,
            error: err.message || tr("Gagal memuat kasus"),
            daftar: [],
            sumber: "api",
          });
        });
    muat(false);
    const timer = window.setInterval(() => muat(true), 30000);
    const onVis = () => {
      if (document.visibilityState === "visible") muat(true);
    };
    document.addEventListener("visibilitychange", onVis);

    return () => {
      hidup = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [enabled, perPage]);

  return state;
}
