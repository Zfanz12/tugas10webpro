import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

try {
  process.loadEnvFile?.();
} catch {
  // Abaikan jika file .env tidak ada (environment disediakan oleh platform seperti Vercel)
}

const rootDir = process.cwd();
const publicDir = join(rootDir, 'public');
const outDir = join(rootDir, 'dist-frontend');

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });
cpSync(publicDir, outDir, { recursive: true });

const apiBaseUrl = (process.env.PUBLIC_API_BASE_URL || '')
  .trim()
  .replace(/\/+$/, '');
const appApiToken = (process.env.PUBLIC_APP_API_TOKEN || '').trim();

const runtimeConfigContent = `// Generated at build time by scripts/build-frontend.mjs
export const APP_CONFIG = Object.freeze({
  apiBaseUrl: ${JSON.stringify(apiBaseUrl)},
  appApiToken: ${JSON.stringify(appApiToken)},
});
`;

writeFileSync(join(outDir, 'js', 'runtime-config.js'), runtimeConfigContent, 'utf8');

console.log('[build-frontend] Output directory:', outDir);
console.log(
  '[build-frontend] PUBLIC_API_BASE_URL:',
  apiBaseUrl || '(same-origin / belum disetel)',
);
console.log(
  '[build-frontend] PUBLIC_APP_API_TOKEN:',
  appApiToken ? '(terkonfigurasi)' : '(belum disetel)',
);
