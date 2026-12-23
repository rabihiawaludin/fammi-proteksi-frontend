import { useEffect, useState } from "react";
import { apiAktif, apiGerakanSummary } from "./client";
import { tr } from "../i18n/bahasa.js";

/**
 * Ringkasan Gerakan Sekolah PROTEKSI dari Laravel.
 * Mode demo / tanpa API: null (pemanggil pakai gerakanData mock).
 */
export function useGerakanApi({ enabled = true, schoolId } = {}) {
  const [state, setState] = useState({
    loading: Boolean(enabled && apiAktif()),
    error: null,
    data: null,
    sumber: "mock",
  });

  useEffect(() => {
    if (!enabled || !apiAktif()) {
      setState({ loading: false, error: null, data: null, sumber: "mock" });
      return undefined;
    }
    let hidup = true;
    setState((s) => ({ ...s, loading: true, error: null }));
    apiGerakanSummary(schoolId)
      .then((data) => {
        if (!hidup) return;
        setState({ loading: false, error: null, data, sumber: "api" });
      })
      .catch((err) => {
        if (!hidup) return;
        setState({
          loading: false,
          error: err.message || tr("Gagal memuat gerakan"),
          data: null,
          sumber: "api",
        });
      });
    return () => {
      hidup = false;
    };
  }, [enabled, schoolId]);

  return state;
}

/** Bentuk sama dengan ringkasGerakan() supaya UI Gerakan/Ringkasan tidak pecah. */
export function ringkasDariGerakanApi(data) {
  if (!data) return null;
  return {
    skin: data.skin || "redup",
    status: data.status || { label: "Belum menyala", nada: "o" },
    siswa: data.siswa,
    ortu: data.ortu,
    tempat: data.tempat || [],
    terang: data.terang ?? 0,
    total: data.total ?? (data.tempat?.length || 0),
    berkabut: data.berkabut ?? data.total ?? 0,
    dariApi: true,
    catatan: data.catatan,
  };
}
