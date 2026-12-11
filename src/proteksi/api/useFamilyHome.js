import { useCallback, useEffect, useState } from "react";
import { apiAktif, apiFamilyHome } from "./client";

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

  const muatUlang = useCallback(() => {
    if (!enabled || !apiAktif()) {
      setState((s) => ({ ...s, loading: false, sumber: "mock" }));
      return Promise.resolve(null);
    }
    setState((s) => ({ ...s, loading: true, error: null }));
    return apiFamilyHome()
      .then((data) => {
        setState({ loading: false, error: null, data, sumber: "api" });
        return data;
      })
      .catch((err) => {
        setState({
          loading: false,
          error: err.message || "Gagal memuat data keluarga",
          data: null,
          sumber: "mock",
        });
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
          error: err.message || "Gagal memuat data keluarga",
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
