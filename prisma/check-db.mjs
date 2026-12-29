import { PrismaClient } from '@prisma/client';

try {
  process.loadEnvFile?.();
} catch {
  // Abaikan jika file .env tidak ada (mis. memakai environment platform)
}

const prisma = new PrismaClient();

function parseDatabaseTarget(connectionString) {
  if (!connectionString) return { host: '(tidak disetel)', dbName: '(tidak disetel)' };
  try {
    const parsed = new URL(connectionString);
    return {
      host: parsed.hostname || '(unknown)',
      dbName: parsed.pathname.replace(/^\//, '') || '(unknown)',
    };
  } catch {
    return { host: '(format tidak valid)', dbName: '(format tidak valid)' };
  }
}

async function check() {
  const { host, dbName } = parseDatabaseTarget(process.env.DATABASE_URL);
  console.log('\n=================================================');
  console.log('MENGECEK DATABASE POSTGRESQL (SIMAHA - PRISMA)');
  console.log('=================================================');

  try {
    await prisma.$connect();
    console.log('Status Koneksi : TERHUBUNG KE POSTGRESQL');
    console.log(`Host           : ${host}`);
    console.log(`Database       : ${dbName}`);
    console.log('Tabel          : students\n');

    const students = await prisma.student.findMany({
      orderBy: { id: 'asc' },
    });

    console.log(`Total Data Tersimpan: ${students.length} Mahasiswa\n`);
    console.table(
      students.map((s) => ({
        ID: s.id,
        NIM: s.nim,
        Nama: s.nama,
        Jurusan: s.jurusan,
        Angkatan: s.angkatan,
        IPK: s.ipk,
        Status: s.status,
      })),
    );
    console.log('=================================================\n');
  } catch (error) {
    console.error('Gagal terhubung ke database:', error.message);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

check();
