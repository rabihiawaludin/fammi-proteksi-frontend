import { useEffect, useState } from "react";
import { RINGKAS_SEKOLAH } from "../bersama/heart";
import { apiAktif, apiDashboardSummary } from "./client";
import { tr } from "../i18n/bahasa.js";

const KOSONG = {
  loading: false,
  error: null,
  heart: null,
  kasus: null,
  checklist: null,
  tindak_lanjut: null,
  staff: null,
  sumber: "mock",
};

/**
 * Ringkasan dasbor dari Laravel bila VITE_API_BASE aktif dan `enabled`.
 * Mode live: heart/kasus null saat loading; tidak mengisi data contoh.
 * Mode demo / tanpa API: bentuk dari RINGKAS_SEKOLAH.
 *
 * @param {{ schoolId?: number|string, enabled?: boolean }|number|string} [opts]
 */
export function useDashboardApi(opts) {
  const schoolId = typeof opts === "object" && opts !== null ? opts.schoolId : opts;
  const enabled = typeof opts === "object" && opts !== null ? opts.enabled !== false : true;
  const live = Boolean(enabled && apiAktif());

  const [state, setState] = useState(() =>
    live
      ? { ...KOSONG, loading: true, sumber: "api" }
      : {
          ...KOSONG,
          heart: RINGKAS_SEKOLAH,
          sumber: "mock",
        },
  );

  useEffect(() => {
    if (!enabled || !apiAktif()) {
      setState({
        ...KOSONG,
        heart: RINGKAS_SEKOLAH,
        sumber: "mock",
      });
      return undefined;
    }

    let hidup = true;
    setState((s) => ({ ...s, loading: true, error: null, sumber: "api" }));

    apiDashboardSummary(schoolId)
      .then((data) => {
        if (!hidup) return;
        const h = data?.heart || {};
        setState({
          loading: false,
          error: null,
          heart: {
            total: h.total ?? 0,
            terpetakan: h.terpetakan ?? 0,
            baik: h.baik ?? 0,
            perhatian: h.perhatian ?? 0,
            waspada: h.waspada ?? 0,
            tandaBahaya: h.tandaBahaya ?? 0,
            perAspek: h.perAspek ?? {},
          },
          kasus: data?.kasus ?? null,
          checklist: data?.checklist ?? null,
          tindak_lanjut: data?.tindak_lanjut ?? null,
          staff: Array.isArray(data?.staff) ? data.staff : null,
          sumber: "api",
        });
      })
      .catch((err) => {
        if (!hidup) return;
        setState({
          ...KOSONG,
          loading: false,
          error: err.message || tr("Gagal memuat API"),
          sumber: "api",
        });
      });

    return () => {
      hidup = false;
    };
  }, [schoolId, enabled]);

  return state;
}
