import { useEffect, useState } from "react";
import { apiAktif, apiKasusList } from "./client";
import { mapKasusDariApi } from "./mapData";

/**
 * Daftar kasus sekolah dari API.
 * Saat enabled: daftar kosong + loading, tanpa data contoh.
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
        if (!hidup) return;
        setState({
          loading: false,
          error: err.message || "Gagal memuat kasus",
          daftar: [],
          sumber: "api",
        });
      });

    return () => {
      hidup = false;
    };
  }, [enabled, perPage]);

  return state;
}
