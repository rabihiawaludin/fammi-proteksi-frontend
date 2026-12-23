import { Suspense, lazy } from "react";
import { AuthProvider, useAuth } from "./proteksi/api/AuthContext";
import { tr } from "./proteksi/i18n/bahasa.js";
import { useBahasa } from "./proteksi/i18n/useBahasa.js";
import SwitchBahasa from "./proteksi/i18n/SwitchBahasa.jsx";
import AjakanPwa from "./proteksi/bersama/AjakanPwa";
import DialogGantiSandi from "./proteksi/bersama/DialogGantiSandi";
import BuatPassword from "./proteksi/layar/BuatPassword";
import Login from "./proteksi/layar/Login";
import SekolahProteksi from "./proteksi/SekolahProteksi";

// Hanya akun yayasan yang memuat layar ini, jadi tidak ikut diunduh keluarga dan sekolah.
const LaporanYayasan = lazy(() => import("./proteksi/layar/yayasan/LaporanYayasan"));

/** Tautan "Lihat slide" dari CMS: Admin Fammi meninjau tampilan sebelum laporan terbit. */
const TINJAU = Number(new URLSearchParams(window.location.search).get("laporan-yayasan")) || null;

/**
 * Aplikasi Sekolah Proteksi (frontend terpisah).
 * Wajib login ke API Laravel; layar rumah mengikuti peran user.
 * Mode demo bilah peran sudah dicabut.
 */
function Gerbang() {
  const { user, loading, layarRumah, peran } = useAuth();

  if (loading) {
    return (
      <div className="penampil" style={{ display: "grid", placeItems: "center" }}>
        <div style={{ position: "fixed", top: 12, right: 12 }}>
          <SwitchBahasa />
        </div>
        <p style={{ color: "#6e6b78", fontSize: 14 }}>{tr("Memuat sesi...")}</p>
      </div>
    );
  }

  if (!user) {
    return <Login />;
  }

  if (user.must_change_password) {
    return <BuatPassword />;
  }

  if (user.ui_peran === "yayasan" || (user.ui_peran === "admin" && TINJAU)) {
    return (
      <Suspense fallback={<div className="penampil" />}>
        <LaporanYayasan tinjau={user.ui_peran === "admin" ? TINJAU : null} />
      </Suspense>
    );
  }

  if (user.ui_peran === "admin") {
    return (
      <div className="penampil" style={{ display: "grid", placeItems: "center", padding: 24 }}>
        <div style={{ position: "fixed", top: 12, right: 12 }}>
          <SwitchBahasa />
        </div>
        <div style={{ maxWidth: 420, textAlign: "center" }}>
          <h1 style={{ fontSize: 18, marginBottom: 8 }}>{tr("Admin Fammi")}</h1>
          <p style={{ color: "#55525f", marginBottom: 16 }}>
            {tr("Akun ini untuk CMS Laravel (backend/), bukan aplikasi sekolah.")}
          </p>
          <LogoutButton />
        </div>
      </div>
    );
  }

  if (!layarRumah || !peran) {
    return (
      <div className="penampil" style={{ display: "grid", placeItems: "center", padding: 24 }}>
        <div style={{ position: "fixed", top: 12, right: 12 }}>
          <SwitchBahasa />
        </div>
        <p style={{ color: "#b71c1c" }}>{tr("Peran tidak dikenali: {role}", { role: user.role })}</p>
        <LogoutButton />
      </div>
    ); } return (
    <div className="penampil">
      <main className="bingkai">
        <div className="gulir">
          <SekolahProteksi
            key={`${user.id}-${layarRumah}`}
            layarAwal={layarRumah}
            peranAwal={peran}
            modeDemo={false}
            user={user}
          />
        </div>
      </main>
      {/* Banner pasang PWA hanya untuk orang tua dan siswa. */}
      <AjakanPwa uiPeran={user.ui_peran} />
    </div>
  );
}

function LogoutButton() {
  const { logout } = useAuth();
  return (
    <button
      type="button"
      onClick={() => logout()}
      style={{
        marginTop: 12,
        background: "#4f1db8",
        color: "#fff",
        padding: "10px 16px",
        borderRadius: 999,
        fontWeight: 600,
        fontSize: 14,
      }}
    >
      {tr("Keluar")}
    </button>
  );
}

export default function App() {
  useBahasa();
  return (
    <AuthProvider>
      <Gerbang />
      {/* Di luar Gerbang supaya tetap tampil apa pun cabang layar. */}
      <DialogGantiSandi />
    </AuthProvider>
  );
}
