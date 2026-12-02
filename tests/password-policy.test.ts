import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isValidCreatedPassword, passwordRequirements } from '../src/lib/password-policy';

test('manual passwords must meet every requirement, including length boundaries', () => {
  for (const value of ['Abcdefghi1!x', `Aa1!${'x'.repeat(1020)}`])
    assert.equal(isValidCreatedPassword(value), true);
  for (const value of [
    '',
    'Abcdefgh1!x',
    'abcdefghij1!',
    'ABCDEFGHIJ1!',
    'Abcdefghijk!',
    'Abcdefghijk1',
    'Abcdefghi1! ',
    'Abcdefghi1!\n',
    'Abcdefghi1!\u00a0',
    `Aa1!${'x'.repeat(1021)}`,
  ])
    assert.equal(isValidCreatedPassword(value), false);
});
test('checklist identifies the missing requirement without counting spaces as symbols', () => {
  const rules = passwordRequirements('Abcdefghijk1 ');
  assert.equal(rules.find((rule) => rule.id === 'symbol')?.met, false);
  assert.equal(rules.find((rule) => rule.id === 'whitespace')?.met, false);
  assert.ok(
    rules.filter((rule) => !['symbol', 'whitespace'].includes(rule.id)).every((rule) => rule.met),
  );
});
