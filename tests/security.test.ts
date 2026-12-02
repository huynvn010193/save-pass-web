import { test } from 'node:test';
import assert from 'node:assert/strict';
import { encrypt, decrypt, hashPassword, verifyPassword } from '../src/lib/crypto';
import { entrySchema } from '../src/lib/validation';
process.env.ENCRYPTION_KEY = 'ab'.repeat(32);
test('encryption round trip, randomized IV, and tamper rejection', () => {
  const value = JSON.stringify({ password: 'Mật-khẩu-123!', notes: 'Bí mật' });
  const encrypted = encrypt(value);
  assert.equal(decrypt(encrypted), value);
  assert.notEqual(encrypt(value), encrypted);
  assert.ok(!encrypted.includes('Mật-khẩu'));
  const parts = encrypted.split('.');
  const tag = Buffer.from(parts[1], 'base64');
  tag[0] ^= 1;
  parts[1] = tag.toString('base64');
  assert.throws(() => decrypt(parts.join('.')));
});
test('vault passwords are salted and verified', () => {
  const hashed = hashPassword('A-strong-vault-password');
  assert.ok(verifyPassword('A-strong-vault-password', hashed));
  assert.equal(verifyPassword('incorrect', hashed), false);
  assert.equal(verifyPassword('incorrect', 'invalid'), false);
  assert.notEqual(hashPassword('A-strong-vault-password'), hashed);
});
test('rejects script URLs, blank entries, invalid categories and long payloads', () => {
  const valid = {
    title: 'Google',
    username: 'me@example.com',
    website: 'https://example.com',
    password: 'test',
    category: 'Cá nhân',
    notes: '',
  };
  assert.ok(entrySchema.safeParse(valid).success);
  for (const username of ['', '   ', undefined]) {
    assert.equal(entrySchema.parse({ ...valid, username }).username, '');
  }
  for (const change of [
    { website: 'javascript:alert(1)' },
    { website: 'file:///etc/passwd' },
    { title: '  ' },
    { username: 'a'.repeat(255) },
    { password: '' },
    { category: 'invalid' },
    { notes: 'a'.repeat(5001) },
  ])
    assert.equal(entrySchema.safeParse({ ...valid, ...change }).success, false);
});
