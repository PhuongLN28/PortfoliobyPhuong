import { defineConfig } from '@playwright/test';
import { API_URL, STUDIO_URL, WEB_URL } from './e2e/env';

const ci = !!process.env.CI;
// Máy dev dùng Edge có sẵn (không cần tải browser); CI dùng Chromium do `playwright install` cài.
const channel = process.env.PW_CHANNEL ?? (ci ? undefined : 'msedge');

export default defineConfig({
  testDir: './e2e',
  timeout: 90_000,
  expect: { timeout: 15_000 },
  workers: 1,
  fullyParallel: false,
  forbidOnly: ci,
  retries: ci ? 1 : 0,
  reporter: ci ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: STUDIO_URL,
    channel,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  // Máy dev: dùng lại server đang chạy. CI: tự dựng web + studio từ bản build và API với Postgres của job.
  webServer: [
    {
      command: 'pnpm --filter web start',
      url: WEB_URL,
      reuseExistingServer: !ci,
      timeout: 120_000,
    },
    {
      command: 'pnpm --filter studio start',
      url: `${STUDIO_URL}/login`,
      reuseExistingServer: !ci,
      timeout: 120_000,
    },
    // Kho ảnh giả (chỉ khi E2E_FAKE_S3 hoặc ở CI) để chạy được test upload mà không cần bucket thật.
    ...(process.env.E2E_FAKE_S3 || ci
      ? [
          {
            command: 'python scripts/fake_s3.py 9100',
            cwd: 'services/api',
            port: 9100,
            reuseExistingServer: !ci,
            timeout: 30_000,
          },
        ]
      : []),
    {
      command: process.env.E2E_API_COMMAND ?? 'python -m uvicorn app.main:app --port 8000',
      cwd: 'services/api',
      url: `${API_URL}/health`,
      reuseExistingServer: !ci,
      timeout: 120_000,
    },
  ],
});
