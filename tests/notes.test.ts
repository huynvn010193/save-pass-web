import { test } from 'node:test';
import assert from 'node:assert/strict';
import { noteSchema } from '../src/lib/notes';

test('standalone notes need only a title and content and preserve multiline text', () => {
  const content = 'Dòng đầu\n\nDòng thứ hai có dấu.  \n';
  assert.deepEqual(noteSchema.parse({ title: '  Thông tin cá nhân  ', content }), {
    title: 'Thông tin cá nhân',
    account: '',
    content,
  });
  assert.ok(noteSchema.safeParse({ title: 'x'.repeat(120), content: 'x'.repeat(10000) }).success);
});
test('notes reject missing fields, whitespace-only values and excessive lengths', () => {
  for (const input of [
    null,
    {},
    { title: '', content: 'text' },
    { title: '  ', content: 'text' },
    { title: 'Title', content: ' \n\t ' },
    { title: 'x'.repeat(121), content: 'text' },
    { title: 'Title', content: 'x'.repeat(10001) },
    { title: 'Title', content: 'text', account: 'x'.repeat(255) },
  ])
    assert.equal(noteSchema.safeParse(input).success, false);
});

test('optional note accounts accept text, preserve leading zeros, and trim outer spaces', () => {
  const note = { title: 'Demo', content: 'Text' };
  for (const account of ['', '00123456789', 'demo@example.com', 'user-name'])
    assert.equal(noteSchema.parse({ ...note, account: `  ${account}  ` }).account, account);
  assert.equal(noteSchema.parse(note).account, '');
});
