import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { MongoClient } from 'mongodb';
import { hashPassword } from '../src/lib/crypto';

test('API: authorization, CRUD, encrypted storage, origin checks and rate limiting', { timeout: 240000 }, async () => {
  const mongo = await MongoMemoryServer.create();
  const port = 3219;
  const base = `http://127.0.0.1:${port}`;
  const child = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'dev', '--hostname', '127.0.0.1', '--port', String(port)], { env: { ...process.env, MONGODB_URI: mongo.getUri(), MONGODB_DB: 'save-pass-test', MONGODB_COLLECTION: 'save-pass-table', ENCRYPTION_KEY: 'ab'.repeat(32), SESSION_SECRET: 'cd'.repeat(32), VAULT_PASSWORD_HASH: hashPassword('test-master-password') }, stdio: 'pipe' });
  let output = ''; child.stdout.on('data', d => { output = (output + d).slice(-4000); }); child.stderr.on('data', d => { output = (output + d).slice(-4000); });
  const client = new MongoClient(mongo.getUri());
  try {
    let ready = false;
    for (let i = 0; i < 100; i++) { try { await fetch(`${base}/api/auth`); ready = true; break; } catch { await new Promise(r => setTimeout(r, 500)); } }
    assert.ok(ready, output);
    assert.equal((await fetch(`${base}/api/passwords`)).status, 401);
    const request = (path: string, method = 'GET', body?: unknown, cookie = '', origin = base) => fetch(`${base}/api${path}`, { method, headers: { origin, cookie, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    assert.equal((await request('/auth', 'POST', { password: 'wrong' })).status, 401);
    const login = await request('/auth', 'POST', { password: 'test-master-password' });
    assert.equal(login.status, 200, await login.text());
    const cookie = login.headers.get('set-cookie')!.split(';')[0];
    assert.ok(login.headers.get('set-cookie')!.includes('HttpOnly'));
    assert.equal((await request('/health', 'GET', undefined, cookie)).status, 200);
    const entry = { title: 'Integration test', username: '', website: 'https://example.com', password: 'VeryStrongSecret123!', notes: 'secret note', category: 'Cá nhân', favorite: false };
    assert.equal((await request('/passwords', 'POST', entry, cookie, 'https://evil.example')).status, 403);
    const created = await request('/passwords', 'POST', entry, cookie); assert.equal(created.status, 201); const { id } = await created.json();
    const listing = await request('/passwords', 'GET', undefined, cookie); const raw = await listing.text(); assert.ok(!raw.includes(entry.password)); assert.ok(!raw.includes(entry.notes)); assert.ok(!raw.includes('secret"'));
    await client.connect(); const stored = await client.db('save-pass-test').collection('save-pass-table').findOne({ title: entry.title });
    assert.ok(stored?.secret); assert.ok(!JSON.stringify(stored).includes(entry.password)); assert.ok(!JSON.stringify(stored).includes(entry.notes));
    const revealed = await request(`/passwords/${id}/reveal`, 'POST', undefined, cookie); assert.deepEqual(await revealed.json(), { password: entry.password, notes: entry.notes });
    assert.equal(revealed.headers.get('cache-control'), 'no-store');
    assert.equal((await request(`/passwords/${id}`, 'PUT', { ...entry, password: 'Changed123!long', title: 'Updated' }, cookie)).status, 200);
    assert.equal((await request(`/passwords/${id}`, 'PATCH', { favorite: true }, cookie)).status, 200);
    const updated = await (await request('/passwords', 'GET', undefined, cookie)).json(); assert.equal(updated.entries[0].favorite, true); assert.equal(updated.entries[0].title, 'Updated');
    assert.equal((await request('/passwords/not-an-id', 'DELETE', undefined, cookie)).status, 400);
    assert.equal((await request(`/passwords/${id}`, 'DELETE', undefined, cookie)).status, 200);
    assert.equal((await request(`/passwords/${id}/reveal`, 'POST', undefined, cookie)).status, 404);
    assert.equal((await request('/auth', 'DELETE', undefined, cookie)).status, 200);
    for (let i = 0; i < 8; i++) assert.equal((await request('/auth', 'POST', { password: 'wrong' })).status, 401);
    assert.equal((await request('/auth', 'POST', { password: 'test-master-password' })).status, 429);
  } finally {
    child.kill('SIGTERM'); await new Promise<void>(resolve => { if (child.exitCode !== null) resolve(); else child.once('exit', () => resolve()); });
    await client.close(); await mongo.stop();
  }
});
