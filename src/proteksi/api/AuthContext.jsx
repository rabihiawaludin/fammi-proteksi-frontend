import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { apiAktif, apiLogin, apiLogout, apiMe, bacaToken, simpanToken } from "./client";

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
  kepsek: ["ringkasan", "cegah", "kejadian", "gerakan"],
  bk: ["cegah", "kejadian", "gerakan"],
  walas: ["cegah", "kejadian", "gerakan"],
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(apiAktif());
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!apiAktif()) {
      setLoading(false);
      return undefined;
    }
    let hidup = true;
    const token = bacaToken();
    if (!token || token === (import.meta.env.VITE_API_TOKEN || "fammi-demo-heart")) {
      // Token demo generik: belum login user.
      setLoading(false);
      return undefined;
    }
    apiMe()
      .then((data) => {
        if (hidup) setUser(data.user);
      })
      .catch(() => {
        if (hidup) {
          simpanToken(null);
          setUser(null);
        }
      })
      .finally(() => {
        if (hidup) setLoading(false);
      });
    return () => {
      hidup = false;
    };
  }, []);

  const login = useCallback(async (username, password) => {
    setError(null);
    if (!apiAktif()) {
      const msg = "Set VITE_API_BASE di app/.env.local (mis. http://127.0.0.1:8000).";
      setError(msg);
      throw new Error(msg);
    }
    const data = await apiLogin(username, password);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      if (apiAktif() && bacaToken()) await apiLogout();
    } catch {
      /* abaikan */
    }
    simpanToken(null);
    setUser(null);
  }, []);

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
    }),
    [user, loading, error, login, logout],
  );

  return <AuthCtx.Provider value={nilai}>{children}</AuthCtx.Provider>;
}

export function useAuth() {
  const v = useContext(AuthCtx);
  if (!v) throw new Error("useAuth di luar AuthProvider");
  return v;
}
