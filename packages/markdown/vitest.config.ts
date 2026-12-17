import { defineConfig } from 'vitest/config';

// Lần render đầu phải khởi tạo Shiki nên có thể mất vài giây.
export default defineConfig({ test: { testTimeout: 60_000, hookTimeout: 60_000 } });
