// Chạy Python của services/api (venv nếu có, không thì python trong PATH).
//   node scripts/run-api.mjs -m pytest -q
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const apiDir = join(root, 'services', 'api');

export function pythonPath() {
  const candidates = [
    join(apiDir, '.venv', 'Scripts', 'python.exe'),
    join(apiDir, '.venv', 'bin', 'python'),
  ];
  return candidates.find(existsSync) ?? (process.platform === 'win32' ? 'python' : 'python3');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const r = spawnSync(pythonPath(), process.argv.slice(2), { cwd: apiDir, stdio: 'inherit' });
  process.exit(r.status ?? 1);
}
