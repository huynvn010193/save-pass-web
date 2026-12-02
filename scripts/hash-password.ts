import { createInterface } from 'node:readline/promises';
import { hashPassword } from '../src/lib/crypto';
const cli = createInterface({ input: process.stdin, output: process.stdout });
console.log('Chạy trên máy cá nhân; ký tự nhập sẽ hiển thị trong terminal.');
const password = await cli.question('Mật khẩu mở két mới (ít nhất 12 ký tự): ');
cli.close();
if (password.length < 12) {
  console.error('Cần ít nhất 12 ký tự.');
  process.exit(1);
}
console.log(`VAULT_PASSWORD_HASH=${hashPassword(password)}`);
