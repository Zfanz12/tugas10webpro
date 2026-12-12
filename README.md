# SiMaha — Integrasi AI (Pekan 13)

Kelanjutan proyek **SiMaha (Sistem Manajemen Data Mahasiswa)** pada branch **`tugas-13`** dengan integrasi layanan **Gemini AI** melalui backend NestJS, validasi DTO, autentikasi token, normalisasi output (`normalize()`), dan pola *human-in-the-loop* di frontend.

- **Nama**: Zulfan Falah Permana
- **NIM**: 103022400076
- **Mata Kuliah**: Pemrograman Web — Pekan 13 (Integrasi Layanan AI Berbasis API)

---

## 1. Rancangan Arsitektur & Trust Boundary

Dokumentasi rancangan lengkap tersedia di [docs/RANCANGAN_TUGAS_13.md](docs/RANCANGAN_TUGAS_13.md) dan laporan PDF di [LAPORAN_TUGAS_13.pdf](LAPORAN_TUGAS_13.pdf).

```mermaid
flowchart LR
    FE["Frontend (Browser)<br/>Input Teks Bebas + Draft Form"]
    GUARD["Backend NestJS<br/>ApiTokenGuard + ParseStudentDto"]
    SVC["AiService<br/>Baca GEMINI_API_KEY (.env) + normalize()"]
    LLM["Google Gemini API<br/>(gemini-3.5-flash-lite)"]

    FE -- "1. POST /ai/parse-student (x-app-token)" --> GUARD
    GUARD --> SVC
    SVC -- "2. Prompt + Data User (API Key di .env)" --> LLM
    LLM -- "3. Raw Output" --> SVC
    SVC -- "4. Draft JSON Tervalidasi" --> FE
```

- **Input → Output Terstruktur**: Teks bebas pendaftaran mahasiswa diubah menjadi draf JSON `{ nim, nama, email, jurusan, angkatan, ipk, status, warnings }`.
- **Penyimpanan API Key**: `GEMINI_API_KEY` hanya disimpan di `.env` backend (`src/ai/ai.service.ts`), tidak pernah muncul di kode frontend.

---

## 2. Implementasi & Keamanan

- **Endpoint**: `POST /ai/parse-student` ([src/ai/ai.controller.ts](src/ai/ai.controller.ts))
- **Guard Autentikasi**: `ApiTokenGuard` ([src/ai/guards/api-token.guard.ts](src/ai/guards/api-token.guard.ts)) memeriksa header `x-app-token`.
- **Validasi Input**: `ParseStudentDto` ([src/ai/dto/parse-student.dto.ts](src/ai/dto/parse-student.dto.ts)) membatasi teks minimal 10 dan maksimal 1500 karakter.
- **Normalisasi Output**: `AiService.normalize()` ([src/ai/ai.service.ts](src/ai/ai.service.ts)) memvalidasi ulang setiap field hasil model dan menerapkan nilai *fallback* aman jika format rusak atau terjadi *prompt injection*.
- **Human-in-the-Loop**: Frontend ([public/index.html](public/index.html)) hanya mengisi form sebagai draf. Data baru masuk PostgreSQL setelah pengguna menekan **Konfirmasi & Simpan**.

---

## 3. Cara Menjalankan

```bash
npm install
cp .env.example .env
# Isi DATABASE_URL, GEMINI_API_KEY, dan APP_API_TOKEN di .env
npm run build
npm test
npm run start:prod
```

---

## 4. Screenshot Pengujian

### 1. Antarmuka AI Smart Fill (Human-in-the-Loop)
![AI Smart Fill Draft](docs/screenshots/tugas-13/01-ai-happy-path-draft.png)

### 2. Uji Kegagalan: API Key Dimatikan / Dirusak
![Error API Key Invalid](docs/screenshots/tugas-13/02-ai-error-invalid-api-key.png)

### 3. Uji Keamanan: Prompt Injection + `normalize()`
![Prompt Injection Normalize](docs/screenshots/tugas-13/03-ai-prompt-injection-normalize.png)

### 4. Uji Auth Guard (401) & Jest Unit Test (14/14 Passed)
![Guard dan Unit Test](docs/screenshots/tugas-13/04-ai-guard-dan-unit-test.png)
