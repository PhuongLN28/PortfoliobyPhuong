import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // tsconfig dùng jsx: "preserve" cho Next, nên Vitest cần tự biên dịch JSX của packages/ui.
  oxc: { jsx: { runtime: 'automatic' } },
  resolve: { alias: { '@': fileURLToPath(new URL('./', import.meta.url)) } },
  test: { environment: 'node', testTimeout: 20_000 },
});
