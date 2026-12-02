import { randomBytes, scryptSync } from 'node:crypto';
import { writeFileSync, existsSync } from 'node:fs';
if (existsSync('.env.local')) throw new Error('.env.local đã tồn tại; không ghi đè.');
const password = randomBytes(15).toString('base64url');
const salt = randomBytes(16).toString('hex');
const hash = `${salt}:${scryptSync(password, salt, 64).toString('hex')}`;
writeFileSync(
  '.env.local',
  `# Mật khẩu mở két ban đầu: ${password}\n# Đổi mật khẩu bằng: npm exec tsx scripts/hash-password.ts\nMONGODB_URI=mongodb://127.0.0.1:27017\nMONGODB_DB=save-pass\nMONGODB_COLLECTION=save-pass-table\nENCRYPTION_KEY=${randomBytes(32).toString('hex')}\nSESSION_SECRET=${randomBytes(32).toString('hex')}\nVAULT_PASSWORD_HASH=${hash}\n`,
  { mode: 0o600 },
);
console.log('Đã tạo .env.local với khóa ngẫu nhiên. Mật khẩu mở két nằm ở dòng đầu file.');
