import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Tài khoản test cho E2E: lấy từ biến môi trường (CI) hoặc từ apps/studio/.env.local (máy dev).
 * Chỉ đọc đúng hai khoá E2E_*; không nạp cả file để tránh ghi đè cấu hình của dev server.
 */
function fromEnvFile(key: string): string | undefined {
  const file = resolve(__dirname, '../apps/studio/.env.local');
  if (!existsSync(file)) return undefined;
  const m = readFileSync(file, 'utf8').match(new RegExp(`^${key}=(.*)$`, 'm'));
  return m?.[1]?.trim().replace(/^["']|["']$/g, '');
}

export const E2E_EMAIL = process.env.E2E_EMAIL ?? fromEnvFile('E2E_EMAIL') ?? '';
export const E2E_PASSWORD = process.env.E2E_PASSWORD ?? fromEnvFile('E2E_PASSWORD') ?? '';

export const WEB_URL = process.env.E2E_WEB_URL ?? 'http://localhost:3000';
export const STUDIO_URL = process.env.E2E_STUDIO_URL ?? 'http://localhost:3001';
export const API_URL = process.env.E2E_API_URL ?? 'http://localhost:8000';
export const ADMIN_API_TOKEN = process.env.ADMIN_API_TOKEN ?? 'dev-admin-token-change-me';
