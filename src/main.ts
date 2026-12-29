import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'node:path';
import { AppModule } from './app.module.js';

try {
  process.loadEnvFile?.();
} catch {
  // Abaikan jika file .env tidak ada (mis. memakai env sistem)
}

function parseAllowedOrigins(): string[] {
  const raw = (process.env.CORS_ORIGINS || '').trim();
  if (raw) {
    return raw
      .split(',')
      .map((origin) => origin.trim().replace(/\/+$/, ''))
      .filter(Boolean);
  }
  if (process.env.NODE_ENV !== 'production') {
    return ['http://localhost:3000', 'http://127.0.0.1:3000'];
  }
  return [];
}

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  const allowedOrigins = parseAllowedOrigins();
  app.enableCors({
    origin: (origin, callback) => {
      // Izinkan request non-browser (health check, curl, server-to-server) tanpa header Origin
      if (!origin) {
        return callback(null, true);
      }
      const normalizedOrigin = origin.replace(/\/+$/, '');
      if (allowedOrigins.includes(normalizedOrigin)) {
        return callback(null, true);
      }
      return callback(
        new Error(`Origin ${origin} tidak diizinkan oleh kebijakan CORS`),
        false,
      );
    },
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'x-app-token'],
    optionsSuccessStatus: 204,
  });

  app.useStaticAssets(join(process.cwd(), 'public'));
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const host = (process.env.HOST || '0.0.0.0').trim();
  const port = Number(process.env.PORT) || 3000;
  await app.listen(port, host);
  console.log(`Server berjalan di: http://${host}:${port}`);
  console.log(`Health Check    : /health`);
  console.log(`Endpoint Student: /students`);
  console.log(
    `CORS Origins    : ${allowedOrigins.length ? allowedOrigins.join(', ') : '(belum dikonfigurasi)'}`,
  );
}

await bootstrap();
