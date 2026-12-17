import { AuthProvider, useAuth } from "./proteksi/api/AuthContext";
import AjakanPwa from "./proteksi/bersama/AjakanPwa";
import DialogGantiSandi from "./proteksi/bersama/DialogGantiSandi";
import Login from "./proteksi/layar/Login";
import SekolahProteksi from "./proteksi/SekolahProteksi";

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
        <p style={{ color: "#6e6b78", fontSize: 14 }}>Memuat sesi...</p>
      </div>
    );
  }

  if (!user) {
    return <Login />;
  }

  if (user.ui_peran === "admin") {
    return (
      <div className="penampil" style={{ display: "grid", placeItems: "center", padding: 24 }}>
        <div style={{ maxWidth: 420, textAlign: "center" }}>
          <h1 style={{ fontSize: 18, marginBottom: 8 }}>Admin Fammi</h1>
          <p style={{ color: "#55525f", marginBottom: 16 }}>
            Akun ini untuk CMS Laravel (<code>backend/</code>), bukan aplikasi sekolah.
          </p>
          <LogoutButton />
        </div>
      </div>
    );
  }

  if (!layarRumah || !peran) {
    return (
      <div className="penampil" style={{ display: "grid", placeItems: "center", padding: 24 }}>
        <p style={{ color: "#b71c1c" }}>Peran tidak dikenali: {user.role}</p>
        <LogoutButton />
      </div>
    );
  }

  return (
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
      Keluar
    </button>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Gerbang />
      {/* Di luar Gerbang supaya tetap tampil apa pun cabang layar. */}
      <DialogGantiSandi />
    </AuthProvider>
  );
}
