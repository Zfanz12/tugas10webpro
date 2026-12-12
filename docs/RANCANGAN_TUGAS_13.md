# Rancangan Arsitektur Fitur AI — SiMaha (Tugas Pekan 13)

## 1. Deskripsi Fitur AI
Fitur **"Isi Draf Mahasiswa Otomatis dari Teks Bebas (AI Smart Fill)"** pada aplikasi **SiMaha**.
Pengguna mengetik atau menempelkan teks bebas (misalnya pesan WhatsApp/catatan pendaftaran seperti: *"Tolong daftarkan Zulfan Falah Permana, NIM 103022400076, email zulfan@student.telkomuniversity.ac.id, prodi S1 Rekayasa Perangkat Lunak angkatan 2024, IPK 3.85, status aktif"*), lalu backend mengirimkannya ke model LLM untuk diekstrak menjadi **output JSON terstruktur** sesuai skema form `Student`:
- `nim` (string 8–15 digit)
- `nama` (string)
- `email` (string email)
- `jurusan` (string program studi)
- `angkatan` (number 2000–2100)
- `ipk` (number 0.00–4.00)
- `status` (`AKTIF` | `CUTI` | `LULUS`)

Hasil ekstraksi hanya mengisi form sebagai **draf (*human-in-the-loop*)**, sehingga pengguna tetap harus memeriksa dan menekan tombol **"Simpan Data"** sebelum data disimpan ke PostgreSQL.

---

## 2. Diagram Arsitektur & Trust Boundary

```mermaid
flowchart LR
    subgraph TB1["Trust Boundary 1: Client (Browser - Untrusted)"]
        FE["Frontend (public/index.html)<br/>Input Teks Bebas + Draft Form"]
    end

    subgraph TB2["Trust Boundary 2: Backend Server (NestJS - Trusted)"]
        GUARD["Auth Guard (ApiTokenGuard)<br/>Cek header x-app-token"]
        DTO["DTO Validation (ParseStudentDto)<br/>Panjang & format teks"]
        CTRL["AiController<br/>POST /ai/parse-student"]
        SVC["AiService<br/>Panggil Provider + normalize()"]
        ENV[".env Backend<br/>AI_API_KEY & APP_API_TOKEN"]
    end

    subgraph TB3["Trust Boundary 3: External AI Provider (Untrusted Output)"]
        LLM["Provider AI (Gemini / Groq / OpenRouter)"]
    end

    FE -- "1. POST /ai/parse-student<br/>(text + x-app-token)" --> GUARD
    GUARD --> DTO --> CTRL --> SVC
    ENV -. "Baca AI_API_KEY<br/>(tidak pernah ke Frontend)" .-> SVC
    SVC -- "2. Prompt + Teks User<br/>(HTTPS + API Key)" --> LLM
    LLM -- "3. Raw Model Output<br/>(JSON / teks mentah)" --> SVC
    SVC -- "4. normalize(raw)<br/>Validasi field + fallback" --> CTRL
    CTRL -- "5. Draft JSON Terstruktur<br/>(belum masuk DB)" --> FE
```

### Penjelasan Trust Boundary & Penyimpanan API Key
1. **Trust Boundary 1 (Browser ↔ Backend)**: Semua input dari browser (`text` dan header autentikasi) dianggap *untrusted*. Endpoint `POST /ai/parse-student` diproteksi oleh `ApiTokenGuard` dan divalidasi oleh `ValidationPipe` (`ParseStudentDto`).
2. **Trust Boundary 2 (Backend ↔ Provider AI)**: **API key AI (`AI_API_KEY`) hanya disimpan di file `.env` di sisi backend** dan dibaca oleh `AiService` saat memanggil API provider AI. Kode frontend (`public/index.html` dan `public/js/student-utils.js`) tidak pernah menyimpan atau menerima API key tersebut.
3. **Trust Boundary 3 (Provider AI → Backend)**: Output dari model AI diperlakukan sebagai data tidak tepercaya (*untrusted*) karena berisiko terkena *hallucination* atau *prompt injection*. Oleh karena itu, `AiService` wajib menjalankan fungsi `normalize()` sebelum mengembalikan draf ke frontend.
