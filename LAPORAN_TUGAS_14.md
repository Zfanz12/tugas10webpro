# Laporan Pekan 14 — Deployment Aplikasi Web Full-Stack

- **Nama**: Zulfan Falah Permana
- **NIM**: 103022400076
- **Mata Kuliah**: Pemrograman Web
- **Proyek**: SiMaha (Sistem Manajemen Data Mahasiswa — NestJS + PostgreSQL + Prisma ORM + Gemini AI)
- **URL Frontend (Vercel)**: https://tugas10webpro.vercel.app
- **URL Backend (Render)**: https://simaha-backend.onrender.com (Health Check: https://simaha-backend.onrender.com/health)
- **Repository GitHub**: https://github.com/Zfanz12/tugas10webpro/tree/tugas-14

---

## 1. Deploy Proyek (Arsitektur Production Lintas Origin)

Aplikasi **SiMaha** dari Pekan 10–13 (REST API NestJS, PostgreSQL + Prisma ORM, optimisasi debouncing & pagination, unit testing Jest, serta fitur **AI Smart Fill** berbasis Google Gemini dengan pola *human-in-the-loop*) telah dideploy penuh ke lingkungan *production* dengan pemisahan *origin* antara frontend dan backend:

| Komponen | Layanan Hosting | Domain / Target Aktif | Konfigurasi Build & Start |
| :--- | :--- | :--- | :--- |
| **Frontend (SPA/Statis)** | **Vercel** | `https://tugas10webpro.vercel.app` | `node scripts/build-frontend.mjs` → `dist-frontend` (`vercel.json`, branch `tugas-14`) |
| **Backend (NestJS API)** | **Render Web Service** | `https://simaha-backend.onrender.com` | Build: `npm install --include=dev && npm run build:prod`<br>Start: `npm run start:deploy` (`prisma migrate deploy && node dist/main`) |
| **Database (PostgreSQL)** | **Render Managed PostgreSQL** | `simaha-db` (Region Singapore) | Terhubung via *Internal Database URL* di jaringan privat Render; migrasi via `prisma migrate deploy` |

### Bukti Aplikasi Berjalan di Domain Publik (Termasuk Fitur AI)

Aplikasi dapat diakses secara publik pada `https://tugas10webpro.vercel.app`. Indikator header menampilkan **Production API & DB Connected**, statistik & 5 data mahasiswa berhasil dimuat dari `simaha-db`, serta fitur **AI Smart Fill (Gemini)** berhasil mengekstrak teks bebas menjadi draf form terstruktur (`Nabila Putri`, NIM `103022400250`, IPK `3.92`) dalam mode *human-in-the-loop* (`DRAFT · Belum Disimpan`) tanpa langsung menyimpannya ke database sebelum dikonfirmasi pengguna.

![Aplikasi SiMaha Production dan Fitur AI Smart Fill](docs/screenshots/tugas-14/01-aplikasi-production-dan-ai.png)

![Dashboard Render Backend Live](docs/screenshots/tugas-14/02-render-backend-live.jpg)

---

## 2. Audit Konfigurasi (Sebelum vs Sesudah & Analisis Risiko)

Sebelum deployment dilakukan, seluruh repositori branch `tugas-13` diaudit untuk mengidentifikasi nilai *hard-coded* dan memindahkannya ke *environment variable*.

### 2.1 Daftar Nilai Hard-Coded yang Ditemukan & Dimigrasi

| Lokasi File | Nilai Hard-Coded (Sebelum) | Penggantian Environment Variable (Sesudah) |
| :--- | :--- | :--- |
| `src/ai/guards/api-token.guard.ts` | Fallback `'simaha-tugas13-secret'` | Wajib membaca `APP_API_TOKEN` (*fail-closed* HTTP 503 bila kosong) |
| `public/index.html` | `const API = '/students'`, `'/ai/parse-student'`, header `'x-app-token': 'simaha-tugas13-secret'` | Membaca `APP_CONFIG` (`runtime-config.js`) yang dibangkitkan saat build dari `PUBLIC_API_BASE_URL` & `PUBLIC_APP_API_TOKEN` |
| `src/main.ts` | `app.enableCors()` (terbuka `*`), `app.listen(port)` tanpa host `0.0.0.0` | Whitelist origin dari `CORS_ORIGINS`; bind ke `HOST` (`0.0.0.0`) & `PORT` dari platform |
| `src/ai/ai.service.ts` | Base URL Gemini hard-coded & API key di query string `?key=...` | `GEMINI_API_BASE_URL`, `GEMINI_MODEL`, dan `GEMINI_API_KEY` dikirim via header `x-goog-api-key` |
| `prisma/check-db.mjs` & `.env.example` | Nama DB `'tugas10_students_103022400076'` & token asli di `.env.example` | Parsing dinamis host/DB dari `DATABASE_URL`; `.env.example` hanya berisi placeholder aman |

### 2.2 Perbandingan Kode (Sebelum vs Sesudah)

**1) `src/ai/guards/api-token.guard.ts` — Menghapus Fallback Secret Hard-Coded (*Fail-Closed*)**
```ts
// SEBELUM (berisiko: jatuh ke secret publik bila env kosong)
const expectedToken = process.env.APP_API_TOKEN || 'simaha-tugas13-secret';

// SESUDAH (fail-closed: menolak layanan bila APP_API_TOKEN belum disetel)
const expectedToken = (process.env.APP_API_TOKEN || '').trim();
if (!expectedToken) {
  throw new ServiceUnavailableException(
    'Konfigurasi keamanan APP_API_TOKEN belum disetel pada environment server.',
  );
}
```

**2) `public/index.html` + `scripts/build-frontend.mjs` — Memisahkan Endpoint & Token ke Build-Time Env**
```js
// SEBELUM (public/index.html — path same-origin & secret hard-coded)
const API = '/students';
const res = await fetch('/ai/parse-student', {
  headers: { 'Content-Type': 'application/json', 'x-app-token': 'simaha-tugas13-secret' },
  body: JSON.stringify({ text }),
});

// SESUDAH (public/index.html — membaca runtime-config.js hasil build Vercel)
import { APP_CONFIG } from './js/runtime-config.js';
const API_BASE = (APP_CONFIG.apiBaseUrl || '').trim().replace(/\/+$/, '');
const API = `${API_BASE}/students`;
const AI_API = `${API_BASE}/ai/parse-student`;
const APP_API_TOKEN = (APP_CONFIG.appApiToken || '').trim();
```

**3) `src/ai/ai.service.ts` — API Key via Header (Bukan Query String URL)**
```ts
// SEBELUM
const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

// SESUDAH
const apiBaseUrl = (process.env.GEMINI_API_BASE_URL || 'https://generativelanguage.googleapis.com/v1beta').replace(/\/+$/, '');
const endpoint = `${apiBaseUrl}/models/${encodeURIComponent(model)}:generateContent`;
response = await fetch(endpoint, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
  ...
});
```

### 2.3 Risiko Jika Nilai Sensitif Tertinggal di Repositori Publik
1. **Kebocoran `GEMINI_API_KEY`**: Bot pemindai otomatis (*secret scanners*) di GitHub mampu memanen API key dalam hitungan menit, mengakibatkan penyalahgunaan kuota/pembengkakan tagihan (*OWASP LLM10 Unbounded Consumption*) hingga pencabutan kunci oleh Google.
2. **Kebocoran `DATABASE_URL` (kredensial PostgreSQL)**: Memberi penyerang akses baca, ubah, atau hapus langsung ke tabel `students` di database production (*data breach* & perusakan integritas data akademik).
3. **Fallback Secret Hard-Coded (`APP_API_TOKEN`)**: Jika variabel environment lupa disetel di server, mekanisme *fallback* diam-diam mengaktifkan rahasia yang sudah diketahui publik sehingga siapa pun dapat melewati `ApiTokenGuard` dan membanjiri endpoint AI.

---

## 3. Database Production & Perbedaan Perlakuan Migrasi

### 3.1 Managed Database yang Digunakan
Aplikasi menggunakan **Render Managed PostgreSQL** (`simaha-db`, Region **Singapore** — satu region dengan `simaha-backend` untuk meminimalkan latensi jaringan). Koneksi backend menggunakan **Internal Database URL** di jaringan privat Render, sedangkan akses administratif/seeding dari luar dilakukan melalui **External Database URL** dengan enkripsi TLS wajib (`?sslmode=require`).

### 3.2 Perbedaan Migrasi Lokal vs Production

| Aspek | Pengembangan Lokal (`prisma migrate dev`) | Production (`prisma migrate deploy`) |
| :--- | :--- | :--- |
| **Tujuan** | Membuat file migrasi baru dari perubahan `schema.prisma` dan menerapkannya ke DB lokal. | Menerapkan file migrasi SQL yang sudah teruji & di-commit (`prisma/migrations/20261125163535_init`). |
| **Shadow Database & Drift** | Memakai *shadow database*; bila terdeteksi *schema drift*, dapat meminta **reset database** (menghapus seluruh data). | Tidak memakai *shadow database* dan **tidak pernah me-reset data**; aman untuk data production yang sudah ada. |
| **Interaktivitas** | Interaktif (meminta nama migrasi / konfirmasi CLI). | Non-interaktif, cocok dijalankan otomatis di *start command* CI/CD (`npm run start:deploy`). |
| **Seeding Data** | Dapat diulang bebas saat reset DB lokal. | Menggunakan skrip `prisma/seed.mjs` yang **idempoten** (`prisma.student.upsert`) agar aman dijalankan tanpa duplikasi. |

---

## 4. Konfigurasi & Verifikasi CORS Lintas Origin

### 4.1 Konfigurasi Spesifik pada Backend (`src/main.ts`)
Karena frontend (`https://tugas10webpro.vercel.app`) dan backend (`https://simaha-backend.onrender.com`) berada di *origin* berbeda, konfigurasi *wildcard* `app.enableCors()` diganti dengan *origin allowlist* berbasis environment variable `CORS_ORIGINS`:

```ts
app.enableCors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true); // health check / non-browser
    const normalizedOrigin = origin.replace(/\/+$/, '');
    if (allowedOrigins.includes(normalizedOrigin)) return callback(null, true);
    return callback(null, false); // tolak bersih tanpa HTTP 500
  },
  methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'x-app-token'],
  optionsSuccessStatus: 204,
});
```

Pada dashboard Render, disetel:
`CORS_ORIGINS=https://tugas10webpro.vercel.app,http://localhost:3000`

### 4.2 Mengapa Konfigurasi Ini Berhasil
1. **Simple Request (`GET /students`, `GET /students/stats`)**: Browser mengirim header `Origin: https://tugas10webpro.vercel.app`. Backend mencocokkannya dengan daftar `CORS_ORIGINS` lalu membalas `200 OK` disertai header `access-control-allow-origin: https://tugas10webpro.vercel.app` dan `vary: Origin`.
2. **Preflight Request (`OPTIONS /ai/parse-student`)**: Karena fitur AI mengirim header kustom `x-app-token` dan `Content-Type: application/json`, browser otomatis mengirim request *preflight* `OPTIONS`. Karena `allowedHeaders` secara eksplisit mengizinkan `Content-Type` dan `x-app-token`, backend membalas `204 No Content` dengan izin eksplisit, lalu browser melanjutkan request `POST /ai/parse-student` hingga sukses (`201 Created`).
3. **Proteksi Origin Tak Dikenal**: Saat diuji dengan `Origin: https://evil-attacker.example`, backend **tidak menyertakan** header `access-control-allow-origin` sehingga browser otomatis memblokir pembacaan respons.

### 4.3 Bukti Komunikasi Lintas Origin Tanpa CORS Error (Live Production Headers)

```http
# 1. Preflight Request: OPTIONS https://simaha-backend.onrender.com/ai/parse-student
#    Origin: https://tugas10webpro.vercel.app
HTTP/1.1 204 No Content
access-control-allow-origin: https://tugas10webpro.vercel.app
access-control-allow-methods: GET,POST,PATCH,PUT,DELETE,OPTIONS
access-control-allow-headers: Content-Type,x-app-token
vary: Origin
x-render-origin-server: Render

# 2. Data Request: GET https://simaha-backend.onrender.com/students
#    Origin: https://tugas10webpro.vercel.app
HTTP/1.1 200 OK
Content-Type: application/json; charset=utf-8
access-control-allow-origin: https://tugas10webpro.vercel.app
vary: Origin, Accept-Encoding
x-render-origin-server: Render

# 3. Negative Test: GET https://simaha-backend.onrender.com/students
#    Origin: https://evil-attacker.example
HTTP/1.1 200 OK
# (Header access-control-allow-origin TIDAK dikirim -> diblokir oleh kebijakan CORS browser)
```

---

## 5. Laporan Akhir — Kendala Nyata Saat Deployment & Analisis Akar Penyebab

Selama proses deployment proyek **SiMaha** ke Render dan Vercel, ditemui tiga kendala nyata berikut:

| No | Kendala Nyata yang Ditemui | Cara Diagnosis | Kategori Akar Penyebab | Solusi yang Diterapkan |
| :--- | :--- | :--- | :--- | :--- |
| **1** | **Vercel otomatis mendeteksi preset `NestJS` & menarik branch `main` (404 pada `/js/runtime-config.js`)** | Memeriksa halaman import Vercel (`?b=main&framework=nestjs`) dan menguji `GET https://tugas10webpro.vercel.app/js/runtime-config.js` yang mengembalikan **HTTP 404 Not Found** karena branch `main` belum memiliki `vercel.json` dan `scripts/build-frontend.mjs`. | **Karakteristik Platform & Konfigurasi Build** | Mengubah *Application Preset* Vercel menjadi **`Other`**, memindahkan *Production Branch Tracking* ke **`tugas-14`**, dan memicu rebuild sehingga `vercel.json` mengeksekusi `node scripts/build-frontend.mjs` (hasil: HTTP 200). |
| **2** | **Backend mengembalikan HTTP 500 saat diakses dari origin Vercel sebelum `CORS_ORIGINS` disetel** | Menguji `GET /health` dengan header `Origin: https://tugas10webpro.vercel.app` sebelum env diperbarui; server membalas **500 Internal Server Error** karena `origin` callback di `src/main.ts` memanggil `callback(new Error(...), false)` sehingga melempar exception tak tertangani. | **Config (Kebijakan CORS & Error Handling)** | Memperbarui `CORS_ORIGINS` di Render dengan domain Vercel dan mengganti callback penolakan menjadi `callback(null, false)` agar origin ilegal ditolak bersih tanpa mencemari log server dengan HTTP 500. |
| **3** | **Potensi kegagalan build `devDependencies` saat `NODE_ENV=production` & *cold start* / HTTP 503 Gemini** | Meninjau skrip build (`prisma generate && nest build`) dengan `prisma` dan `@nestjs/cli` di `devDependencies`, serta menemui galat sementara **HTTP 503** (*high demand*) saat pengujian ke Gemini API dan peringatan *spin-down* ~50 detik pada Render Free Tier. | **Build & Karakteristik Platform** | Menyetel *Build Command* `npm install --include=dev && npm run build:prod`, menambahkan endpoint `/health` dan penanganan error UI ramah *cold start*, serta menjaga respons error AI non-fatal (HTTP 502/503) tanpa membuat server *crash*. |

### Ringkasan Verifikasi Akhir
- **Unit Test Jest**: **17/17 lulus** (termasuk 3 skenario pengujian baru untuk `ApiTokenGuard` *fail-closed*).
- **Production End-to-End**: Frontend Vercel (`200 OK`) ↔ Backend Render (`200/204/201`) ↔ Managed PostgreSQL `simaha-db` (5 data mahasiswa tersimpan permanen) ↔ Google Gemini AI (`gemini-3.5-flash-lite`) seluruhnya aktif dan berfungsi normal.
