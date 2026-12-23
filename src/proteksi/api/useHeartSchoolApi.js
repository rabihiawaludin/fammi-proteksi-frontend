import { useEffect, useState } from "react";
import { apiAktif, apiHeartResults, apiHeartSummary } from "./client";
import { mapHeartAnakDariApi, mapHeartRingkasDariApi } from "./mapData";
import { tr } from "../i18n/bahasa.js";

/**
 * Satu fetch bersama untuk Ringkasan / Skrining / Hasil HEART.
 * Tanpa ini tiap layar memanggil summary+results sendiri (dan Strict Mode menggandakan),
 * request mengantre di PHP dan UI tampak blank "Memuat…" lama.
 */
let cache = null;
let inflight = null;

function muatHeartSekolah() {
  if (cache) return Promise.resolve(cache);
  if (inflight) return inflight;

  inflight = Promise.all([
    apiHeartSummary(),
    // Sekolah bisa >100 anak; ambil sampai 500 biar daftar lengkap di dasbor.
    apiHeartResults({ per_page: 500 }),
  ])
    .then(([sum, list]) => {
      cache = { sum, list };
      return cache;
    })
    .finally(() => {
      inflight = null;
    });

  return inflight;
}

/** Dipanggil saat logout supaya login berikutnya tidak pakai cache lama. */
export function resetHeartSchoolCache() {
  cache = null;
  inflight = null;
}

/** Rencana yang baru disimpan ikut masuk cache, jadi layar lain tidak menampilkan "belum ada". */
export function catatRencanaHeart(heartId, rencana) {
  if (!cache?.list?.data) return;
  cache = {
    ...cache,
    list: { ...cache.list, data: cache.list.data.map((r) => (r.id === heartId ? { ...r, rencana } : r)) },
  };
}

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

    muatHeartSekolah()
      .then(({ sum, list }) => {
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
          error: err.message || tr("Gagal memuat hasil HEART"),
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
