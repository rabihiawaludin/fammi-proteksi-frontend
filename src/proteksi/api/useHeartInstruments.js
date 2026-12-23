import { useEffect, useState } from "react";
import { apiAktif, apiInstrumenScreening } from "./client";
import { mapInstrumenKeScreening } from "./mapData";
import { tr } from "../i18n/bahasa.js";

/**
 * Ambil master instrumen HEART untuk form screening / saran.
 * @param {{ versi: string, usia: string, aspek?: string, enabled?: boolean }} opts
 */
export function useHeartInstruments({ versi, usia, aspek, enabled = true } = {}) {
  const [state, setState] = useState({
    loading: Boolean(enabled && apiAktif()),
    error: null,
    butir: [],
    mentah: [],
    sumber: "mock",
  });

  useEffect(() => {
    if (!enabled || !apiAktif() || !versi || !usia) {
      setState((s) => ({ ...s, loading: false, sumber: "mock", butir: [], mentah: [] }));
      return undefined;
    }
    let hidup = true;
    setState((s) => ({ ...s, loading: true, error: null }));
    apiInstrumenScreening({ versi, usia, aspek })
      .then((res) => {
        if (!hidup) return;
        const mentah = res?.data || [];
        setState({
          loading: false,
          error: null,
          mentah,
          butir: mapInstrumenKeScreening(mentah),
          sumber: mentah.length ? "api" : "mock",
        });
      })
      .catch((err) => {
        if (!hidup) return;
        setState({
          loading: false,
          error: err.message || tr("Gagal memuat instrumen"),
          butir: [],
          mentah: [],
          sumber: "mock",
        });
      });
    return () => {
      hidup = false;
    };
  }, [versi, usia, aspek, enabled]);

  return state;
}
