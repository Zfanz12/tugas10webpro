# SiMaha (Sistem Manajemen Data Mahasiswa)

Proyek aplikasi web manajemen data mahasiswa berbasis **NestJS + PostgreSQL + Prisma ORM** dengan frontend responsif (`public/index.html`). Pada branch **Tugas-12** ini, proyek dilanjutkan dengan fokus pada **Unit Testing (Jest)** menggunakan pola *Arrange-Act-Assert* serta **Optimisasi Performa Frontend** yang diukur menggunakan **Lighthouse (Chrome DevTools)**.

- **Nama**: Zulfan Falah Permana
- **NIM**: 103022400076
- **Mata Kuliah**: Pemrograman Web (Bab 12 — Testing + Optimisasi Performa)

---

## 1. Fungsi JavaScript Murni & Kontrak Fungsi

Tiga fungsi murni (*pure functions*) diekstrak ke [public/js/student-utils.js](public/js/student-utils.js) agar terpisah dari manipulasi DOM dan dapat diuji secara independen:

1. **`validateStudentInput(input)`** — Memvalidasi data form mahasiswa sebelum dikirim ke API.
   - **Seharusnya terjadi**: Mengembalikan `{ valid: true, errors: [] }` jika `nim` (8–15 digit), `nama` (>= 2 karakter), `email` (format valid), `jurusan` (tidak kosong), `angkatan` (bilangan bulat 2000–2100), `ipk` (0.00–4.00), dan `status` (`AKTIF`/`CUTI`/`LULUS`) semuanya valid.
   - **Tidak seharusnya terjadi**: Tidak boleh meloloskan NIM non-digit, email tidak valid, IPK di luar rentang 0–4, angkatan di luar 2000–2100, atau melempar *uncaught error* saat `input` bernilai `null` / bukan object.

2. **`filterStudents(students, criteria)`** — Memfilter daftar mahasiswa berdasarkan `search`, `jurusan`, `status`, dan `minIpk`.
   - **Seharusnya terjadi**: Mengembalikan array baru berisi mahasiswa yang memenuhi seluruh kriteria aktif (pencarian *case-insensitive* pada `nim`/`nama`/`email`, `jurusan` *substring*, `status` persis, serta `ipk >= minIpk`).
   - **Tidak seharusnya terjadi**: Tidak boleh memutasi array `students` asli, tidak boleh *crash* jika `students` bukan array atau `criteria` kosong, dan tidak boleh meloloskan mahasiswa dengan IPK di bawah `minIpk`.

3. **`paginateStudents(students, page, pageSize)`** — Membagi daftar mahasiswa ke dalam halaman untuk membatasi jumlah DOM node yang dirender.
   - **Seharusnya terjadi**: Mengembalikan `{ items, page, pageSize, totalItems, totalPages, hasPrev, hasNext }` dengan `items` maksimal sebanyak `pageSize` dan nomor halaman ter-*clamp* pada rentang `[1, totalPages]`.
   - **Tidak seharusnya terjadi**: Tidak boleh memutasi array input, tidak boleh mengembalikan `page < 1`, dan tidak boleh menghasilkan `NaN` atau error pembagian nol ketika daftar kosong atau `pageSize <= 0`.

---

## 2. Unit Testing dengan Jest (Arrange-Act-Assert)

Pengujian ditulis di [tests/student-utils.test.js](tests/student-utils.test.js) dengan total **11 test case** (3–4 test case per fungsi) menggunakan pola **Arrange-Act-Assert (AAA)** yang mencakup *happy path*, *edge case*, dan *invalid input*.

```bash
npm test
```

Hasil eksekusi: **1 test suite passed, 11 passed (hijau)**.

![Hasil Unit Test Jest](docs/screenshots/01-hasil-unit-test-jest.png)

---

## 3. Audit Performa Lighthouse & Optimisasi

### Audit Awal (Sebelum Optimisasi)
Saat menjalankan audit Lighthouse pada halaman utama (`http://localhost:3000/`):
- **Skor Performa**: **80** (Accessibility: **81**, Best Practices: **96**, SEO: **90**)
- **Rekomendasi Teratas**:
  1. **Avoid large layout shifts (`CLS: 0.208`)**: Elemen kartu statistik dan tabel mengalami pergeseran tata letak saat data asinkron selesai dimuat.
  2. **Max Potential First Input Delay (`420 ms`) / Total Blocking Time (`410 ms`)**: Pekerjaan *main-thread* tinggi karena rendering daftar tanpa pembatasan jumlah baris dan belum adanya *debouncing* pada input pencarian.
  3. **Aksesibilitas & SEO (`select-name`, `color-contrast`, `meta-description`, `errors-in-console`)**: Elemen `<select>` filter belum memiliki label/atribut `aria-label`, kontras teks muted kurang tinggi, belum ada `<meta name="description">`, dan `/favicon.ico` memicu 404 di console.

### Optimisasi yang Diterapkan
1. **Debouncing pada Input Pencarian & Filter (`debounce(..., 300)`)**:
   - Input `#filter-search`, `#filter-jurusan`, dan `#filter-min-ipk` memicu `filterStudents` setelah jeda 300 ms dari ketikan terakhir, menggunakan data yang sudah di-*cache* di memori (`allStudents`). Hal ini mencegah pemrosesan dan render ulang DOM di setiap ketikan.
2. **Pagination pada Daftar Mahasiswa (`paginateStudents`)**:
   - Daftar mahasiswa dibatasi menjadi 5, 10, atau 20 baris per halaman dengan tombol *Sebelumnya / Berikutnya*, alih-alih merender seluruh baris sekaligus ke DOM.
3. **Stabilisasi Layout (CLS) & Perbaikan Aksesibilitas/SEO**:
   - Menambahkan `min-height` pada `.stats-grid`, `.stat-card`, dan `.table-wrap` agar tata letak tidak bergeser saat data dimuat, menambahkan `<meta name="description">`, inline SVG favicon, `aria-label` pada elemen `<select>`, serta meningkatkan kontras warna `--muted`.

### Perbandingan Skor Sebelum vs Sesudah

| Metrik / Kategori | Sebelum Optimisasi | Sesudah Optimisasi | Perubahan |
| :--- | :---: | :---: | :---: |
| **Performance** | **80** | **91** | **+11** |
| **Accessibility** | 81 | 95 | +14 |
| **Best Practices** | 96 | 100 | +4 |
| **SEO** | 90 | 100 | +10 |
| First Contentful Paint (FCP) | 0.9 s | 0.8 s | -0.1 s |
| Largest Contentful Paint (LCP) | 0.9 s | 0.8 s | -0.1 s |
| Total Blocking Time (TBT) | 410 ms | **10 ms** | **-400 ms (-97.6%)** |
| Cumulative Layout Shift (CLS) | 0.208 | 0.188 | -0.020 |
| Speed Index | 1.8 s | 0.8 s | -1.0 s |

**Penjelasan Dampak**: Pemisahan logika filter/pagination ke fungsi murni yang di-*debounce* serta pembatasan jumlah baris DOM yang dirender menurunkan *Total Blocking Time (TBT)* secara drastis dari `410 ms` menjadi `10 ms` dan *Speed Index* dari `1.8 s` menjadi `0.8 s`. Penambahan `min-height`, `aria-label`, `<meta name="description">`, dan inline SVG favicon juga menaikkan skor Performance, Accessibility, Best Practices, dan SEO secara signifikan.

---

## 4. Cara Menjalankan Proyek

```bash
npm install
npx prisma migrate dev --name init
npm run prisma:seed
npm test
npm run build
npm run start:prod
```

Buka `http://localhost:3000/` di browser.

---

## 5. Screenshot Tahapan & Tampilan

### 1. Hasil Unit Test (Jest — 11/11 Passed)
![Hasil Unit Test Jest](docs/screenshots/01-hasil-unit-test-jest.png)

### 2. Skor Lighthouse Sebelum Optimisasi
![Lighthouse Sebelum Optimisasi](docs/screenshots/02-lighthouse-sebelum.png)

### 3. Skor Lighthouse Sesudah Optimisasi
![Lighthouse Sesudah Optimisasi](docs/screenshots/03-lighthouse-sesudah.png)

### 4. Tampilan Desktop (Setelah Optimisasi + Pagination)
![Tampilan Desktop](docs/screenshots/04-tampilan-desktop.png)

### 5. Tampilan Mobile
<img src="docs/screenshots/05-tampilan-mobile.png" alt="Tampilan Mobile" width="380" />
