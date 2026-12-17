// Cổng kiểm tra trước khi push (PLAN §9.2). Chạy lần lượt, dừng ngay khi có lỗi.
//   pnpm verify              chạy tất cả
//   pnpm verify --skip-e2e   bỏ bước Playwright (cần DB + API + web + studio)
//
// Tắt dev server (web/studio) trước khi chạy: `pnpm build` ghi đè thư mục .next của chúng.
import { spawnSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { apiDir, pythonPath } from './run-api.mjs';

const skipE2e = process.argv.includes('--skip-e2e');
const py = pythonPath();
const q = (s) => (/\s/.test(s) ? `"${s}"` : s);

const env = {
  ...process.env,
  E2E_API_COMMAND: process.env.E2E_API_COMMAND ?? `${q(py)} -m uvicorn app.main:app --port 8000`,
  // Playwright tự dựng S3 giả (port 9100) để test upload ảnh; cần S3_* trỏ tới nó trong services/api/.env.
  E2E_FAKE_S3: process.env.E2E_FAKE_S3 ?? '1',
};

const cmd = (name, command, args, cwd) => ({
  name,
  run: () =>
    spawnSync([q(command), ...args.map(q)].join(' '), { cwd, stdio: 'inherit', shell: true, env })
      .status,
});

// Cache fetch của dev server có thể còn dữ liệu cũ, khiến build prerender bài viết rồi lỗi vì API không chạy.
const cleanNext = {
  name: 'dọn .next cũ',
  run: () => {
    for (const app of ['web', 'studio']) {
      rmSync(`apps/${app}/.next`, { recursive: true, force: true });
    }
    return 0;
  },
};

const steps = [
  cmd('lint (ESLint)', 'pnpm', ['lint']),
  cmd('format (Prettier)', 'pnpm', ['format:check']),
  cmd('typecheck', 'pnpm', ['typecheck']),
  cmd('test (Vitest)', 'pnpm', ['test']),
  cleanNext,
  cmd('build (web + studio)', 'pnpm', ['build']),
  cmd('api: ruff check', py, ['-m', 'ruff', 'check', '.'], apiDir),
  cmd('api: ruff format --check', py, ['-m', 'ruff', 'format', '--check', '.'], apiDir),
  cmd('api: pytest', py, ['-m', 'pytest', '-q'], apiDir),
  ...(skipE2e ? [] : [cmd('e2e (Playwright)', 'pnpm', ['test:e2e'])]),
];

const started = Date.now();
for (const [i, step] of steps.entries()) {
  console.log(`\n\x1b[36m[${i + 1}/${steps.length}] ${step.name}\x1b[0m`);
  const t = Date.now();
  const status = step.run();
  if (status !== 0) {
    console.error(
      `\n\x1b[31m✗ verify dừng ở bước "${step.name}" (mã ${status}). Sửa lỗi rồi chạy lại; không push khi chưa xanh.\x1b[0m`,
    );
    process.exit(status ?? 1);
  }
  console.log(`\x1b[32m✓ ${step.name}\x1b[0m (${((Date.now() - t) / 1000).toFixed(1)}s)`);
}
console.log(`\n\x1b[32mverify OK\x1b[0m trong ${((Date.now() - started) / 1000).toFixed(0)}s`);
