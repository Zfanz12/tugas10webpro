// Default konfigurasi lokal (tanpa secret hard-coded).
// Saat build frontend di Vercel, file ini digenerate otomatis oleh scripts/build-frontend.mjs
// dari environment variables: PUBLIC_API_BASE_URL dan PUBLIC_APP_API_TOKEN.
export const APP_CONFIG = {
  apiBaseUrl: '',
  appApiToken: '',
};
