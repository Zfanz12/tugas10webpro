/**
 * Utilitas murni (pure functions) untuk manajemen data mahasiswa di sisi frontend.
 * Digunakan oleh public/index.html dan diuji dengan Jest di tests/student-utils.test.js.
 */

const VALID_STATUSES = new Set(['AKTIF', 'CUTI', 'LULUS']);

/**
 * Memvalidasi input form mahasiswa sebelum dikirim ke API.
 *
 * Kontrak:
 * - Seharusnya: Mengembalikan { valid: true, errors: [] } jika nim (8-15 digit),
 *   nama (>= 2 karakter), email (format valid), jurusan (tidak kosong),
 *   angkatan (2000-2100), ipk (0-4), dan status (AKTIF/CUTI/LULUS) valid.
 * - Tidak seharusnya: Meloloskan NIM non-digit, email invalid, IPK di luar 0-4,
 *   angkatan di luar 2000-2100, atau melempar error saat input null/undefined.
 *
 * @param {object} input
 * @returns {{ valid: boolean, errors: string[] }}
 */
export function validateStudentInput(input) {
  if (!input || typeof input !== 'object') {
    return { valid: false, errors: ['Data mahasiswa tidak valid'] };
  }

  const errors = [];
  const nim = String(input.nim ?? '').trim();
  const nama = String(input.nama ?? '').trim();
  const email = String(input.email ?? '').trim();
  const jurusan = String(input.jurusan ?? '').trim();
  const angkatan = Number(input.angkatan);
  const ipk = Number(input.ipk);
  const status = String(input.status ?? '').trim().toUpperCase();

  if (!/^\d{8,15}$/.test(nim)) {
    errors.push('NIM harus berupa 8-15 digit angka');
  }
  if (nama.length < 2) {
    errors.push('Nama lengkap minimal 2 karakter');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.push('Format email tidak valid');
  }
  if (jurusan.length === 0) {
    errors.push('Program studi wajib diisi');
  }
  if (!Number.isInteger(angkatan) || angkatan < 2000 || angkatan > 2100) {
    errors.push('Angkatan harus bilangan bulat antara 2000 dan 2100');
  }
  if (!Number.isFinite(ipk) || ipk < 0 || ipk > 4) {
    errors.push('IPK harus bernilai antara 0.00 dan 4.00');
  }
  if (!VALID_STATUSES.has(status)) {
    errors.push('Status harus AKTIF, CUTI, atau LULUS');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Memfilter array mahasiswa berdasarkan kata kunci, jurusan, status, dan IPK minimum.
 *
 * Kontrak:
 * - Seharusnya: Mengembalikan array baru berisi mahasiswa yang memenuhi semua kriteria
 *   aktif (pencarian case-insensitive pada nim/nama/email, jurusan substring,
 *   status persis, dan ipk >= minIpk).
 * - Tidak seharusnya: Memutasi array asli, crash jika input bukan array / criteria
 *   kosong, atau meloloskan data dengan IPK di bawah minIpk.
 *
 * @param {Array<object>} students
 * @param {object} [criteria]
 * @returns {Array<object>}
 */
export function filterStudents(students, criteria = {}) {
  if (!Array.isArray(students)) {
    return [];
  }

  const safeCriteria = criteria && typeof criteria === 'object' ? criteria : {};
  const search = String(safeCriteria.search ?? '').trim().toLowerCase();
  const jurusan = String(safeCriteria.jurusan ?? '').trim().toLowerCase();
  const status = String(safeCriteria.status ?? '').trim().toUpperCase();
  const rawMinIpk = safeCriteria.minIpk;
  const hasMinIpk = rawMinIpk !== '' && rawMinIpk !== null && rawMinIpk !== undefined;
  const minIpk = hasMinIpk ? Number(rawMinIpk) : null;

  return students.filter((student) => {
    if (!student || typeof student !== 'object') return false;

    if (search) {
      const nim = String(student.nim ?? '').toLowerCase();
      const nama = String(student.nama ?? '').toLowerCase();
      const email = String(student.email ?? '').toLowerCase();
      if (!nim.includes(search) && !nama.includes(search) && !email.includes(search)) {
        return false;
      }
    }

    if (jurusan) {
      const studentJurusan = String(student.jurusan ?? '').toLowerCase();
      if (!studentJurusan.includes(jurusan)) {
        return false;
      }
    }

    if (status) {
      if (String(student.status ?? '').toUpperCase() !== status) {
        return false;
      }
    }

    if (minIpk !== null && Number.isFinite(minIpk)) {
      if (Number(student.ipk) < minIpk) {
        return false;
      }
    }

    return true;
  });
}

/**
 * Membagi daftar mahasiswa ke dalam halaman (pagination) untuk membatasi jumlah DOM node.
 *
 * Kontrak:
 * - Seharusnya: Mengembalikan { items, page, pageSize, totalItems, totalPages, hasPrev, hasNext }
 *   dengan jumlah items <= pageSize dan nomor halaman ter-clamp di [1, totalPages].
 * - Tidak seharusnya: Memutasi array input, mengembalikan page < 1, atau menghasilkan
 *   NaN/error saat daftar kosong atau pageSize <= 0.
 *
 * @param {Array<object>} students
 * @param {number} [page=1]
 * @param {number} [pageSize=5]
 * @returns {{ items: Array<object>, page: number, pageSize: number, totalItems: number, totalPages: number, hasPrev: boolean, hasNext: boolean }}
 */
export function paginateStudents(students, page = 1, pageSize = 5) {
  const list = Array.isArray(students) ? students : [];
  const safePageSize = Number.isFinite(Number(pageSize)) && Number(pageSize) >= 1
    ? Math.floor(Number(pageSize))
    : 5;
  const totalItems = list.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / safePageSize));

  const parsedPage = Number.isFinite(Number(page)) ? Math.floor(Number(page)) : 1;
  const safePage = Math.min(Math.max(1, parsedPage), totalPages);

  const start = (safePage - 1) * safePageSize;
  const items = list.slice(start, start + safePageSize);

  return {
    items,
    page: safePage,
    pageSize: safePageSize,
    totalItems,
    totalPages,
    hasPrev: safePage > 1,
    hasNext: safePage < totalPages,
  };
}

/**
 * Membungkus fungsi agar hanya dieksekusi setelah jeda tertentu tanpa pemanggilan baru (debouncing).
 *
 * @param {Function} fn
 * @param {number} [delayMs=300]
 * @returns {Function}
 */
export function debounce(fn, delayMs = 300) {
  let timerId = null;
  return (...args) => {
    if (timerId !== null) {
      clearTimeout(timerId);
    }
    timerId = setTimeout(() => {
      timerId = null;
      fn(...args);
    }, delayMs);
  };
}
