import { useEffect, useState } from "react";
import { apiAktif, apiHeartResults, apiHeartSummary } from "./client";
import { mapHeartAnakDariApi, mapHeartRingkasDariApi } from "./mapData";

/**
 * Ringkasan + daftar anak HEART sekolah.
 * Saat enabled: tidak pernah mengisi data contoh; loading sampai API selesai.
 */
export function useHeartSchoolApi({ enabled = true } = {}) {
  const [state, setState] = useState({
    loading: Boolean(enabled && apiAktif()),
    error: null,
    ringkas: null,
    anak: [],
    perKelas: [],
    sumber: enabled && apiAktif() ? "api" : "mock",
  });

  useEffect(() => {
    if (!enabled || !apiAktif()) {
      setState({
        loading: false,
        error: null,
        ringkas: null,
        anak: [],
        perKelas: [],
        sumber: "mock",
      });
      return undefined;
    }

    let hidup = true;
    setState((s) => ({ ...s, loading: true, error: null }));

    Promise.all([apiHeartSummary(), apiHeartResults({ per_page: 100 })])
      .then(([sum, list]) => {
        if (!hidup) return;
        setState({
          loading: false,
          error: null,
          ringkas: mapHeartRingkasDariApi(sum),
          anak: (list?.data || []).map(mapHeartAnakDariApi),
          perKelas: Array.isArray(sum?.per_kelas) ? sum.per_kelas : [],
          sumber: "api",
        });
      })
      .catch((err) => {
        if (!hidup) return;
        setState({
          loading: false,
          error: err.message || "Gagal memuat hasil HEART",
          ringkas: null,
          anak: [],
          perKelas: [],
          sumber: "api",
        });
      });

    return () => {
      hidup = false;
    };
  }, [enabled]);

  return state;
}
