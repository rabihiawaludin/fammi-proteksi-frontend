/**
 * Client API Sekolah Proteksi → Laravel `backend/`.
 * Default: mock lokal (tanpa API). Aktifkan dengan VITE_API_BASE.
 *
 * Same-origin (disarankan untuk HP/PWA):
 *   VITE_API_BASE=   (kosong) → fetch ke `/api/...` lewat proxy Vite
 * Laptop langsung ke Laravel:
 *   VITE_API_BASE=http://127.0.0.1:8000
 * Dari HP tanpa proxy (jarang):
 *   VITE_API_BASE=http://IP-LAPTOP:8000
 */

const RAW = import.meta.env.VITE_API_BASE;
const SAME_ORIGIN = RAW === "" || RAW === "/";
const BASE = SAME_ORIGIN ? "" : String(RAW || "").replace(/\/$/, "");
const TOKEN_KEY = "sp_api_token";

export function apiAktif() {
  // Kosong = same-origin (proxy). "off" / belum di-set = mock.
  if (SAME_ORIGIN) return true;
  if (RAW === undefined || RAW === null || RAW === "off") return false;
  return Boolean(BASE);
}

export function simpanToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

/** Hanya token login. Tanpa fallback demo supaya data tidak terbuka tanpa login. */
export function bacaToken() {
  return localStorage.getItem(TOKEN_KEY) || "";
}

/**
 * @param {string} path
 * @param {RequestInit & { json?: unknown }} [opts]
 */
export async function apiFetch(path, opts = {}) {
  if (!apiAktif()) {
    throw new Error("VITE_API_BASE belum di-set");
  }

  const headers = new Headers(opts.headers || {});
  headers.set("Accept", "application/json");
  const token = bacaToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);

  let body = opts.body;
  if (opts.json !== undefined) {
    headers.set("Content-Type", "application/json");
    body = JSON.stringify(opts.json);
  }

  const res = await fetch(`${BASE}${path.startsWith("/") ? path : `/${path}`}`, {
    ...opts,
    headers,
    body,
  });

  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { message: text };
  }

  if (!res.ok) {
    const err = new Error(data?.message || `HTTP ${res.status}`);
    err.status = res.status;
    err.data = data;
    throw err;
  }

  return data;
}

export async function apiLogin(username, password) {
  // Login tanpa Authorization dulu.
  if (!apiAktif()) throw new Error("VITE_API_BASE belum di-set");
  const res = await fetch(`${BASE}/api/v1/auth/login`, {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data?.message || "Login gagal");
    err.status = res.status;
    err.data = data;
    throw err;
  }
  if (data?.token) simpanToken(data.token);
  return data;
}

export async function apiMe() {
  return apiFetch("/api/v1/auth/me");
}

export async function apiLogout() {
  try {
    await apiFetch("/api/v1/auth/logout", { method: "POST" });
  } finally {
    simpanToken(null);
  }
}

/** Ganti sandi akun yang sedang login. */
export async function apiGantiPassword({ password_lama, password, password_confirmation }) {
  return apiFetch("/api/v1/auth/password", {
    method: "POST",
    json: { password_lama, password, password_confirmation },
  });
}

/** Simpan preferensi bahasa UI ke akun yang sedang login. */
export async function apiSimpanBahasa(bahasa) {
  return apiFetch("/api/v1/auth/bahasa", {
    method: "PATCH",
    json: { bahasa },
  });
}

export async function apiDashboardSummary(schoolId) {
  const q = schoolId ? `?school_id=${schoolId}` : "";
  return apiFetch(`/api/v1/dashboard/summary${q}`);
}

export async function apiGerakanSummary(schoolId) {
  const q = schoolId ? `?school_id=${schoolId}` : "";
  return apiFetch(`/api/v1/gerakan/summary${q}`);
}

export async function apiFamilyHome() {
  return apiFetch("/api/v1/family/home");
}

export async function apiHeartSummary(schoolId) {
  const q = schoolId ? `?school_id=${schoolId}` : "";
  return apiFetch(`/api/v1/heart/summary${q}`);
}

export async function apiHeartResults(params = {}) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v != null && v !== "") sp.set(k, String(v));
  });
  const q = sp.toString() ? `?${sp}` : "";
  return apiFetch(`/api/v1/heart/results${q}`);
}

export async function apiHeartShow(id) {
  return apiFetch(`/api/v1/heart/results/${id}`);
}

/** Master pernyataan + rubrik + tindak lanjut asesmen. */
export async function apiHeartInstruments(params = {}) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v != null && v !== "") sp.set(k, String(v));
  });
  const q = sp.toString() ? `?${sp}` : "";
  return apiFetch(`/api/v1/heart/instruments${q}`);
}

/** Alias singkat parameter usia. */
export async function apiInstrumenScreening({ versi, usia, aspek } = {}) {
  return apiHeartInstruments({
    versi,
    kelompok_usia: usia,
    aspek,
  });
}

export async function apiUbahKasus(id, payload) {
  return apiFetch(`/api/v1/kasus/${id}`, { method: "PATCH", json: payload });
}

export async function apiKasusList(params = {}) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v != null && v !== "") sp.set(k, String(v));
  });
  const q = sp.toString() ? `?${sp}` : "";
  return apiFetch(`/api/v1/kasus${q}`);
}

export async function apiKasusShow(id) {
  return apiFetch(`/api/v1/kasus/${id}`);
}

/** Rata-rata tanggapan pertama dan ketepatan waktu satu sekolah. */
export async function apiKasusKinerja() {
  return apiFetch("/api/v1/kasus/kinerja");
}

export async function apiBuatKasus(payload) {
  return apiFetch("/api/v1/kasus", { method: "POST", json: payload });
}

export async function apiChecklist(params = {}) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v != null && v !== "") sp.set(k, String(v));
  });
  const q = sp.toString() ? `?${sp}` : "";
  return apiFetch(`/api/v1/checklist${q}`);
}

export async function apiCentangChecklist(id, selesai) {
  return apiFetch(`/api/v1/checklist/${id}`, {
    method: "PATCH",
    json: selesai === undefined ? {} : { selesai },
  });
}

/** Tambah butir tindak lanjut / checklist dari sekolah. */
export async function apiBuatChecklist(payload) {
  return apiFetch("/api/v1/checklist", { method: "POST", json: payload });
}

export async function apiPengamatan(params = {}) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v != null && v !== "") sp.set(k, String(v));
  });
  const q = sp.toString() ? `?${sp}` : "";
  return apiFetch(`/api/v1/pengamatan${q}`);
}

export async function apiBuatPengamatan(payload) {
  return apiFetch("/api/v1/pengamatan", { method: "POST", json: payload });
}

/** Simpan jawaban screening HEART (ortu/remaja). Skor dihitung di server. */
export async function apiKirimScreening(payload) {
  return apiFetch("/api/v1/heart/screening", { method: "POST", json: payload });
}

/** Screening observasi wali kelas (formulir Ruang kelas). */
export async function apiKirimScreeningWalas(payload) {
  return apiFetch("/api/v1/heart/screening-walas", { method: "POST", json: payload });
}

/** Daftar screening observasi yang sudah diisi (hydrate Ruang kelas). */
export async function apiScreeningWalas(params = {}) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v != null && v !== "") sp.set(k, String(v));
  });
  const q = sp.toString() ? `?${sp}` : "";
  return apiFetch(`/api/v1/heart/screening-walas${q}`);
}

/** Simpan rencana tindak lanjut satu hasil HEART: butir dan jadwal evaluasi. */
export async function apiSimpanRencana(heartId, payload) {
  return apiFetch(`/api/v1/heart/results/${heartId}/tindak-lanjut`, { method: "POST", json: payload });
}

export async function apiSiswa(params = {}) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v != null && v !== "") sp.set(k, String(v));
  });
  const q = sp.toString() ? `?${sp}` : "";
  return apiFetch(`/api/v1/siswa${q}`);
}

export async function apiRiwayatSiswa(studentId) {
  return apiFetch(`/api/v1/siswa/${studentId}/riwayat`);
}

export async function apiPendamping() {
  return apiFetch("/api/v1/pendamping");
}

export async function apiBuatPendamping(payload) {
  return apiFetch("/api/v1/pendamping", { method: "POST", json: payload });
}

export async function apiNotifikasi(sejak) {
  const q = sejak ? `?sejak=${encodeURIComponent(sejak)}` : "";
  return apiFetch(`/api/v1/notifikasi${q}`);
}

export async function apiBacaNotifikasi(id) {
  return apiFetch(`/api/v1/notifikasi/${id}/baca`, { method: "PATCH" });
}

export async function apiBacaSemuaNotifikasi() {
  return apiFetch("/api/v1/notifikasi/baca-semua", { method: "POST" });
}

/** Cek mingguan pantau (ortu/remaja → sekolah). */
export async function apiPantau(params = {}) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v != null && v !== "") sp.set(k, String(v));
  });
  const q = sp.toString() ? `?${sp}` : "";
  return apiFetch(`/api/v1/pantau${q}`);
}

export async function apiSimpanPantau(payload) {
  return apiFetch("/api/v1/pantau", { method: "POST", json: payload });
}

/** Mood harian remaja (pribadi). */
export async function apiMood() {
  return apiFetch("/api/v1/mood");
}

export async function apiSimpanMood(payload) {
  return apiFetch("/api/v1/mood", { method: "POST", json: payload });
}

/** Pesan sekolah ↔ pelapor di satu kasus. */
export async function apiKasusPesan(kasusId) {
  return apiFetch(`/api/v1/kasus/${kasusId}/pesan`);
}

export async function apiKirimKasusPesan(kasusId, teks) {
  return apiFetch(`/api/v1/kasus/${kasusId}/pesan`, {
    method: "POST",
    json: { teks },
  });
}

/** Keadaan gim satu keluarga (remaja + ortu berpasangan). */
export async function apiGimState() {
  return apiFetch("/api/v1/gim/state");
}

export async function apiSimpanGimState(state) {
  return apiFetch("/api/v1/gim/state", { method: "PUT", json: { state } });
}

/** Misi aktif dari CMS (judul/keping/xp menimpa misi bawaan di klien). */
export async function apiGimMissions() {
  return apiFetch("/api/v1/gim/missions");
}

/** Master sekolah (kota / kecamatan / nama) untuk onboarding daerah gim. */
export async function apiGimDaerahSekolah() {
  return apiFetch("/api/v1/gim/daerah-sekolah");
}

export async function apiPesanWaSiswa() {
  return apiFetch("/api/v1/pesan-wa/siswa");
}

export async function apiPesanWaTemplate() {
  return apiFetch("/api/v1/pesan-wa/template");
}

export async function apiSimpanTemplateWa(tujuan, isi) {
  return apiFetch(`/api/v1/pesan-wa/template/${tujuan}`, { method: "PUT", json: { isi } });
}

export async function apiHapusTemplateWa(tujuan) {
  return apiFetch(`/api/v1/pesan-wa/template/${tujuan}`, { method: "DELETE" });
}

/** Isi pesan untuk satu siswa. [PASSCODE] memakai passcode yang masih berlaku. */
export async function apiKirimWa({ student_id, tujuan, isi }) {
  return apiFetch("/api/v1/pesan-wa/kirim", { method: "POST", json: { student_id, tujuan, isi } });
}

/** Pemilik akun lupa password: passcode baru, password lamanya tidak berlaku. */
export async function apiPasscodeBaru({ student_id, tujuan }) {
  return apiFetch("/api/v1/pesan-wa/passcode-baru", { method: "POST", json: { student_id, tujuan } });
}

/** Isi PDF hasil HEART untuk orang tua. POST karena bisa membuat passcode pertama. */
export async function apiLaporanPdf(heartId) {
  return apiFetch(`/api/v1/heart/results/${heartId}/pdf`, { method: "POST" });
}

/** Sekolah di bawah yayasan, masing-masing dengan laporan terbarunya yang sudah terbit. */
export async function apiYayasanLaporan() {
  return apiFetch("/api/v1/yayasan/laporan");
}

/** Isi 11 slide untuk semua kelas di satu laporan. */
export async function apiYayasanLaporanShow(id) {
  return apiFetch(`/api/v1/yayasan/laporan/${id}`);
}
