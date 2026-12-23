import { useCallback, useEffect, useState } from "react";
import { apiAktif, apiFamilyHome } from "./client";
import { tr } from "../i18n/bahasa.js";

/**
 * Ringkasan aplikasi keluarga dari Laravel.
 * Hanya aktif bila VITE_API_BASE ada dan bukan mode demo.
 */
export function useFamilyHome({ enabled = true } = {}) {
  const [state, setState] = useState({
    loading: Boolean(enabled && apiAktif()),
    error: null,
    data: null,
    sumber: "mock",
  });

  /** `diam: true` = refresh tanpa skeleton (setelah submit Lapor, dll). */
  const muatUlang = useCallback((opsi = {}) => {
    const diam = Boolean(opsi?.diam);
    if (!enabled || !apiAktif()) {
      setState((s) => ({ ...s, loading: false, sumber: "mock" }));
      return Promise.resolve(null);
    }
    if (!diam) setState((s) => ({ ...s, loading: true, error: null }));
    return apiFamilyHome()
      .then((data) => {
        setState({ loading: false, error: null, data, sumber: "api" });
        return data;
      })
      .catch((err) => {
        setState((s) => ({
          loading: false,
          error: err.message || tr("Gagal memuat data keluarga"),
          data: diam ? s.data : null,
          sumber: diam && s.data ? "api" : "mock",
        }));
        return null;
      });
  }, [enabled]);

  useEffect(() => {
    if (!enabled || !apiAktif()) {
      setState((s) => ({ ...s, loading: false, sumber: "mock" }));
      return undefined;
    }
    let hidup = true;
    setState((s) => ({ ...s, loading: true, error: null }));
    apiFamilyHome()
      .then((data) => {
        if (!hidup) return;
        setState({ loading: false, error: null, data, sumber: "api" });
      })
      .catch((err) => {
        if (!hidup) return;
        setState({
          loading: false,
          error: err.message || tr("Gagal memuat data keluarga"),
          data: null,
          sumber: "mock",
        });
      });
    return () => {
      hidup = false;
    };
  }, [enabled]);

  return { ...state, muatUlang };
}
