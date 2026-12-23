import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { apiAktif, apiGantiPassword, apiLogin, apiLogout, apiMe, bacaToken, simpanToken } from "./client";
import { terapkanBahasaAkun } from "../i18n/bahasa.js";
import { muatTeks } from "../i18n/teksServer.js";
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

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(apiAktif());
  const [error, setError] = useState(null);
  /** Form ganti password dari menu akun. Yang masuk dengan passcode ditangani layar BuatPassword. */
  const [gantiSandiTerbuka, setGantiSandiTerbuka] = useState(false);

  const terapkanUser = useCallback((u) => {
    setUser(u);
    if (u) terapkanBahasaAkun(u.bahasa);
    if (!u) setGantiSandiTerbuka(false);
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

  // Sesudah masuk, teks HEART dan misi ikut dimuat.
  useEffect(() => {
    if (!loading) muatTeks({ paksa: true });
  }, [loading, user?.id]);

  const login = useCallback(
    async (username, password) => {
      setError(null);
      if (!apiAktif()) {
        const msg = "Set VITE_API_BASE di app/.env.local (mis. http://127.0.0.1:8000).";
        setError(msg);
        throw new Error(msg);
      }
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

  const bukaGantiSandi = useCallback(() => setGantiSandiTerbuka(true), []);
  const tutupGantiSandi = useCallback(() => setGantiSandiTerbuka(false), []);

  const gantiPassword = useCallback(
    async ({ password_lama, password, password_confirmation }) => {
      const data = await apiGantiPassword({
        password_lama,
        password,
        password_confirmation,
      });
      setGantiSandiTerbuka(false);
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
      gantiSandiTerbuka,
      bukaGantiSandi,
      tutupGantiSandi,
      gantiPassword,
    }),
    [
      user,
      loading,
      error,
      login,
      logout,
      gantiSandiTerbuka,
      bukaGantiSandi,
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
