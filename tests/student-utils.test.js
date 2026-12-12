import {
  validateStudentInput,
  filterStudents,
  paginateStudents,
} from '../public/js/student-utils.js';

describe('validateStudentInput', () => {
  test('mengembalikan valid=true untuk data mahasiswa yang lengkap dan benar (happy path)', () => {
    // Arrange
    const input = {
      nim: '103022400076',
      nama: 'Zulfan Falah Permana',
      email: 'zulfan@student.telkomuniversity.ac.id',
      jurusan: 'S1 Rekayasa Perangkat Lunak',
      angkatan: 2024,
      ipk: 3.85,
      status: 'AKTIF',
    };

    // Act
    const result = validateStudentInput(input);

    // Assert
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
  });

  test('menerima nilai batas IPK 0 dan 4 serta angkatan 2000 dan 2100 (edge case)', () => {
    // Arrange
    const inputMin = {
      nim: '12345678',
      nama: 'Al',
      email: 'al@mail.id',
      jurusan: 'S1 Informatika',
      angkatan: 2000,
      ipk: 0,
      status: 'CUTI',
    };
    const inputMax = {
      ...inputMin,
      angkatan: 2100,
      ipk: 4,
      status: 'LULUS',
    };

    // Act
    const resMin = validateStudentInput(inputMin);
    const resMax = validateStudentInput(inputMax);

    // Assert
    expect(resMin.valid).toBe(true);
    expect(resMax.valid).toBe(true);
  });

  test('menolak NIM non-digit, email invalid, dan IPK di luar rentang 0-4 (invalid input)', () => {
    // Arrange
    const invalidInput = {
      nim: 'ABC123',
      nama: 'A',
      email: 'bukan-email',
      jurusan: '',
      angkatan: 1995,
      ipk: 4.5,
      status: 'DROPOUT',
    };

    // Act
    const result = validateStudentInput(invalidInput);

    // Assert
    expect(result.valid).toBe(false);
    expect(result.errors.length).toBe(7);
  });

  test('menangani input null atau bukan object tanpa melempar error (edge case)', () => {
    // Arrange
    const input = null;

    // Act
    const result = validateStudentInput(input);

    // Assert
    expect(result.valid).toBe(false);
    expect(result.errors).toContain('Data mahasiswa tidak valid');
  });
});

describe('filterStudents', () => {
  const sampleStudents = [
    {
      id: 1,
      nim: '103022400076',
      nama: 'Zulfan Falah Permana',
      email: 'zulfan@student.telkomuniversity.ac.id',
      jurusan: 'S1 Rekayasa Perangkat Lunak',
      angkatan: 2024,
      ipk: 3.85,
      status: 'AKTIF',
    },
    {
      id: 2,
      nim: '103022300035',
      nama: 'Budi Santoso',
      email: 'budi@student.telkomuniversity.ac.id',
      jurusan: 'S1 Informatika',
      angkatan: 2023,
      ipk: 3.55,
      status: 'CUTI',
    },
    {
      id: 3,
      nim: '103022200054',
      nama: 'Siti Nurhaliza',
      email: 'siti@student.telkomuniversity.ac.id',
      jurusan: 'S1 Sistem Informasi',
      angkatan: 2022,
      ipk: 3.68,
      status: 'LULUS',
    },
  ];

  test('memfilter mahasiswa berdasarkan kombinasi search, status, dan minIpk (happy path)', () => {
    // Arrange
    const criteria = { search: 'zulfan', status: 'AKTIF', minIpk: 3.8 };

    // Act
    const result = filterStudents(sampleStudents, criteria);

    // Assert
    expect(result).toHaveLength(1);
    expect(result[0].nim).toBe('103022400076');
  });

  test('mengembalikan seluruh data tanpa memutasi array asli saat kriteria kosong (edge case)', () => {
    // Arrange
    const originalCopy = [...sampleStudents];

    // Act
    const result = filterStudents(sampleStudents, {});

    // Assert
    expect(result).toHaveLength(3);
    expect(result).not.toBe(sampleStudents);
    expect(sampleStudents).toEqual(originalCopy);
  });

  test('mengembalikan array kosong jika tidak ada mahasiswa yang memenuhi minIpk (edge case)', () => {
    // Arrange
    const criteria = { minIpk: 3.99 };

    // Act
    const result = filterStudents(sampleStudents, criteria);

    // Assert
    expect(result).toEqual([]);
  });

  test('mengembalikan array kosong jika input students bukan array (invalid input)', () => {
    // Arrange
    const invalidStudents = null;

    // Act
    const result = filterStudents(invalidStudents, { search: 'budi' });

    // Assert
    expect(result).toEqual([]);
  });
});

describe('paginateStudents', () => {
  const manyStudents = Array.from({ length: 12 }, (_, idx) => ({
    id: idx + 1,
    nim: `1030224000${String(idx + 1).padStart(2, '0')}`,
    nama: `Mahasiswa ${idx + 1}`,
  }));

  test('mengambil potongan data halaman ke-2 dengan metadata pagination yang benar (happy path)', () => {
    // Arrange
    const page = 2;
    const pageSize = 5;

    // Act
    const result = paginateStudents(manyStudents, page, pageSize);

    // Assert
    expect(result.items).toHaveLength(5);
    expect(result.items[0].id).toBe(6);
    expect(result.page).toBe(2);
    expect(result.totalPages).toBe(3);
    expect(result.hasPrev).toBe(true);
    expect(result.hasNext).toBe(true);
  });

  test('melakukan clamp halaman jika page melebihi totalPages atau kurang dari 1 (edge case)', () => {
    // Arrange
    const tooHighPage = 99;
    const tooLowPage = -3;

    // Act
    const resHigh = paginateStudents(manyStudents, tooHighPage, 5);
    const resLow = paginateStudents(manyStudents, tooLowPage, 5);

    // Assert
    expect(resHigh.page).toBe(3);
    expect(resHigh.items).toHaveLength(2);
    expect(resHigh.hasNext).toBe(false);
    expect(resLow.page).toBe(1);
    expect(resLow.hasPrev).toBe(false);
  });

  test('menangani array mahasiswa kosong dan pageSize tidak valid tanpa error (invalid input)', () => {
    // Arrange
    const emptyList = [];
    const invalidPageSize = 0;

    // Act
    const result = paginateStudents(emptyList, 1, invalidPageSize);

    // Assert
    expect(result.items).toEqual([]);
    expect(result.totalItems).toBe(0);
    expect(result.totalPages).toBe(1);
    expect(result.page).toBe(1);
    expect(result.pageSize).toBe(5);
    expect(result.hasPrev).toBe(false);
    expect(result.hasNext).toBe(false);
  });
});
