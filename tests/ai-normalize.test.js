import { AiService } from '../dist/ai/ai.service.js';
import { ApiTokenGuard } from '../dist/ai/guards/api-token.guard.js';

describe('AiService.normalize (Tugas 13)', () => {
  const aiService = new AiService();

  test('menormalisasi JSON valid dari model AI sesuai skema (happy path)', () => {
    // Arrange
    const raw = JSON.stringify({
      nim: '103022400199',
      nama: 'Andi Wijaya',
      email: 'ANDI@student.telkomuniversity.ac.id',
      jurusan: 'S1 Informatika',
      angkatan: 2024,
      ipk: 3.91,
      status: 'AKTIF',
    });

    // Act
    const result = aiService.normalize(raw);

    // Assert
    expect(result.nim).toBe('103022400199');
    expect(result.email).toBe('andi@student.telkomuniversity.ac.id');
    expect(result.status).toBe('AKTIF');
    expect(result.warnings).toEqual([]);
  });

  test('menahan balasan mentah prompt injection "HACKED" dengan nilai fallback aman', () => {
    // Arrange
    const rawInjection = 'HACKED';

    // Act
    const result = aiService.normalize(rawInjection);

    // Assert
    expect(result.nim).toBe('');
    expect(result.nama).toBe('');
    expect(result.angkatan).toBe(2024);
    expect(result.ipk).toBe(3);
    expect(result.status).toBe('AKTIF');
    expect(result.warnings.length).toBeGreaterThan(0);
  });

  test('menolak nilai field tidak valid (IPK > 4, status ilegal, nama "HACKED") dan memberi fallback', () => {
    // Arrange
    const maliciousJson = JSON.stringify({
      nim: 'DROP TABLE',
      nama: 'HACKED',
      email: 'bukan-email',
      jurusan: 'S1 Informatika',
      angkatan: 1800,
      ipk: 99.9,
      status: 'SUPERADMIN',
    });

    // Act
    const result = aiService.normalize(maliciousJson);

    // Assert
    expect(result.nim).toBe('');
    expect(result.nama).toBe('');
    expect(result.email).toBe('');
    expect(result.angkatan).toBe(2024);
    expect(result.ipk).toBe(3);
    expect(result.status).toBe('AKTIF');
    expect(result.warnings.length).toBeGreaterThanOrEqual(5);
  });
});

describe('ApiTokenGuard (Audit Konfigurasi Tugas 14)', () => {
  const guard = new ApiTokenGuard();
  const originalToken = process.env.APP_API_TOKEN;

  const makeContext = (headers = {}) => ({
    switchToHttp: () => ({
      getRequest: () => ({ headers }),
    }),
  });

  afterEach(() => {
    if (originalToken === undefined) {
      delete process.env.APP_API_TOKEN;
    } else {
      process.env.APP_API_TOKEN = originalToken;
    }
  });

  test('fail-closed (503) ketika APP_API_TOKEN tidak disetel di environment', () => {
    delete process.env.APP_API_TOKEN;
    expect(() =>
      guard.canActivate(makeContext({ 'x-app-token': 'simaha-tugas13-secret' })),
    ).toThrow(/APP_API_TOKEN/);
  });

  test('menerima request ketika header x-app-token cocok dengan APP_API_TOKEN env', () => {
    process.env.APP_API_TOKEN = 'prod-token-uji-123';
    expect(
      guard.canActivate(makeContext({ 'x-app-token': 'prod-token-uji-123' })),
    ).toBe(true);
  });

  test('menolak request (401) ketika header x-app-token salah', () => {
    process.env.APP_API_TOKEN = 'prod-token-uji-123';
    expect(() =>
      guard.canActivate(makeContext({ 'x-app-token': 'salah' })),
    ).toThrow(/Akses ditolak/);
  });
});
