import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { apiAktif, apiGantiPassword, apiLogin, apiLogout, apiMe, bacaToken, simpanToken } from "./client";
import { resetHeartSchoolCache } from "./useHeartSchoolApi";

const AuthCtx = createContext(null);

/** Layar rumah per ui_peran dari API. */
export const LAYAR_RUMAH = {
  kepsek: "ringkasan",
  bk: "kasus",
  walas: "kelas",
  ortu: "orangtua",
  remaja: "remaja",
};

/** Tab sekolah yang boleh dilihat per peran (bukan mode demo). */
export const TAB_PERAN = {
  kepsek: ["ringkasan", "cegah", "kejadian", "gerakan", "panduan"],
  bk: ["cegah", "kejadian", "gerakan", "panduan"],
  walas: ["cegah", "kejadian", "siswa", "gerakan", "panduan"],
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(apiAktif());
  const [error, setError] = useState(null);
  /** null | "tanya" | "form" */
  const [gantiSandiMode, setGantiSandiMode] = useState(null);
  const [gantiSandiDariMenu, setGantiSandiDariMenu] = useState(false);
  /** "Nanti" hanya untuk sesi halaman ini; login ulang muncul lagi. */
  const tundaGantiRef = useRef(false);

  const terapkanUser = useCallback((u) => {
    setUser(u);
    if (!u) {
      tundaGantiRef.current = false;
      setGantiSandiMode(null);
      setGantiSandiDariMenu(false);
      return;
    }
    if (u.must_change_password && !tundaGantiRef.current) {
      setGantiSandiDariMenu(false);
      setGantiSandiMode("tanya");
    } else if (!u.must_change_password) {
      tundaGantiRef.current = false;
      setGantiSandiMode(null);
      setGantiSandiDariMenu(false);
    }
  }, []);

  useEffect(() => {
    if (!apiAktif()) {
      setLoading(false);
      return undefined;
    }
    let hidup = true;
    const token = bacaToken();
    if (!token) {
      setLoading(false);
      return undefined;
    }
    apiMe()
      .then((data) => {
        if (hidup) terapkanUser(data.user);
      })
      .catch(() => {
        if (hidup) {
          simpanToken(null);
          terapkanUser(null);
        }
      })
      .finally(() => {
        if (hidup) setLoading(false);
      });
    return () => {
      hidup = false;
    };
  }, [terapkanUser]);

  const login = useCallback(
    async (username, password) => {
      setError(null);
      if (!apiAktif()) {
        const msg = "Set VITE_API_BASE di app/.env.local (mis. http://127.0.0.1:8000).";
        setError(msg);
        throw new Error(msg);
      }
      tundaGantiRef.current = false;
      resetHeartSchoolCache();
      const data = await apiLogin(username, password);
      terapkanUser(data.user);
      return data.user;
    },
    [terapkanUser],
  );

  const logout = useCallback(async () => {
    try {
      if (apiAktif() && bacaToken()) await apiLogout();
    } catch {
      /* abaikan */
    }
    simpanToken(null);
    resetHeartSchoolCache();
    terapkanUser(null);
  }, [terapkanUser]);

  const bukaGantiSandi = useCallback(() => {
    setGantiSandiDariMenu(true);
    setGantiSandiMode("form");
  }, []);

  const lanjutGantiSandi = useCallback(() => {
    setGantiSandiDariMenu(false);
    setGantiSandiMode("form");
  }, []);

  const tundaGantiSandi = useCallback(() => {
    tundaGantiRef.current = true;
    setGantiSandiMode(null);
    setGantiSandiDariMenu(false);
  }, []);

  const tutupGantiSandi = useCallback(() => {
    if (gantiSandiDariMenu) {
      setGantiSandiMode(null);
      setGantiSandiDariMenu(false);
      return;
    }
    // Dari alur wajib: batal = tunda sesi.
    tundaGantiRef.current = true;
    setGantiSandiMode(null);
  }, [gantiSandiDariMenu]);

  const gantiPassword = useCallback(
    async ({ password_lama, password, password_confirmation }) => {
      const data = await apiGantiPassword({
        password_lama,
        password,
        password_confirmation,
      });
      tundaGantiRef.current = false;
      setGantiSandiMode(null);
      setGantiSandiDariMenu(false);
      setUser(data.user);
      return data.user;
    },
    [],
  );

  const nilai = useMemo(
    () => ({
      user,
      loading,
      error,
      setError,
      login,
      logout,
      apiSiap: apiAktif(),
      peran: user?.ui_peran || null,
      layarRumah: user ? LAYAR_RUMAH[user.ui_peran] || null : null,
      gantiSandiMode,
      bukaGantiSandi,
      lanjutGantiSandi,
      tundaGantiSandi,
      tutupGantiSandi,
      gantiPassword,
    }),
    [
      user,
      loading,
      error,
      login,
      logout,
      gantiSandiMode,
      bukaGantiSandi,
      lanjutGantiSandi,
      tundaGantiSandi,
      tutupGantiSandi,
      gantiPassword,
    ],
  );

  return <AuthCtx.Provider value={nilai}>{children}</AuthCtx.Provider>;
}

export function useAuth() {
  const v = useContext(AuthCtx);
  if (!v) throw new Error("useAuth di luar AuthProvider");
  return v;
}
