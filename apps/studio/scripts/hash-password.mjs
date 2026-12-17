// Tạo OWNER_PASSWORD_HASH (bcrypt). Cách dùng:  pnpm --filter studio hash-password "mật-khẩu-của-bạn"
// Dán dòng in ra vào .env.local. Dấu `$` phải được escape thành `\$` vì Next.js mở rộng biến trong .env.
import bcrypt from 'bcryptjs';

const password = process.argv[2];
if (!password || password.length < 12) {
  console.error('Cần mật khẩu từ 12 ký tự:  pnpm --filter studio hash-password "<mật khẩu>"');
  process.exit(1);
}
const hash = await bcrypt.hash(password, 12);
console.log(`OWNER_PASSWORD_HASH=${hash.replaceAll('$', '\\$')}`);
