import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { cp, mkdtemp, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { MongoClient } from 'mongodb';
import { hashPassword, verifyPassword, encrypt } from '../src/lib/crypto';

test(
  'API: authorization, CRUD, encrypted storage, origin checks and rate limiting',
  { timeout: 240000 },
  async () => {
    const mongo = await MongoMemoryServer.create();
    const port = 3219;
    const base = `http://127.0.0.1:${port}`;
    const project = await mkdtemp(join(tmpdir(), 'save-pass-api-test-'));
    for (const file of ['src', 'tsconfig.json', 'package.json', 'next-env.d.ts'])
      await cp(resolve(file), join(project, file), { recursive: true });
    await symlink(resolve('node_modules'), join(project, 'node_modules'), 'dir');
    const child = spawn(
      process.execPath,
      [
        resolve('node_modules/next/dist/bin/next'),
        'dev',
        '--webpack',
        '--hostname',
        '127.0.0.1',
        '--port',
        String(port),
      ],
      {
        cwd: project,
        env: {
          ...process.env,
          MONGODB_URI: mongo.getUri(),
          MONGODB_DB: 'save-pass-test',
          MONGODB_COLLECTION: 'save-pass-table',
          ENCRYPTION_KEY: 'ab'.repeat(32),
          SESSION_SECRET: 'cd'.repeat(32),
          VAULT_PASSWORD_HASH: hashPassword('test-master-password'),
        },
        stdio: 'pipe',
      },
    );
    let output = '';
    child.stdout.on('data', (d) => {
      output = (output + d).slice(-4000);
    });
    child.stderr.on('data', (d) => {
      output = (output + d).slice(-4000);
    });
    const client = new MongoClient(mongo.getUri());
    try {
      let ready = false;
      for (let i = 0; i < 100; i++) {
        try {
          await fetch(`${base}/api/auth`);
          ready = true;
          break;
        } catch {
          await new Promise((r) => setTimeout(r, 500));
        }
      }
      assert.ok(ready, output);
      assert.equal((await fetch(`${base}/api/passwords`)).status, 401);
      const request = (path: string, method = 'GET', body?: unknown, cookie = '', origin = base) =>
        fetch(`${base}/api${path}`, {
          method,
          headers: { origin, cookie, 'Content-Type': 'application/json' },
          body: body ? JSON.stringify(body) : undefined,
        });
      assert.equal((await request('/auth', 'POST', { password: 'wrong' })).status, 401);
      const login = await request('/auth', 'POST', { password: 'test-master-password' });
      assert.equal(login.status, 200, await login.text());
      let cookie = login.headers.get('set-cookie')!.split(';')[0];
      assert.ok(login.headers.get('set-cookie')!.includes('HttpOnly'));
      assert.equal((await request('/health', 'GET', undefined, cookie)).status, 200);
      assert.equal((await request('/auth/password', 'PUT', {}, '')).status, 401);
      const entry = {
        title: 'Integration test',
        username: '',
        website: 'https://example.com',
        password: 'VeryStrongSecret123!',
        notes: 'secret note',
        category: 'Cá nhân',
      };
      assert.equal(
        (await request('/passwords', 'POST', entry, cookie, 'https://evil.example')).status,
        403,
      );
      const created = await request('/passwords', 'POST', entry, cookie);
      assert.equal(created.status, 201);
      const { id } = await created.json();
      const listing = await request('/passwords', 'GET', undefined, cookie);
      const raw = await listing.text();
      assert.ok(!raw.includes(entry.password));
      assert.ok(!raw.includes(entry.notes));
      assert.ok(!raw.includes('secret"'));
      await client.connect();
      const stored = await client
        .db('save-pass-test')
        .collection('save-pass-table')
        .findOne({ title: entry.title });
      assert.ok(stored?.secret);
      assert.ok(!JSON.stringify(stored).includes(entry.password));
      assert.ok(!JSON.stringify(stored).includes(entry.notes));
      const revealed = await request(`/passwords/${id}/reveal`, 'POST', undefined, cookie);
      assert.deepEqual(await revealed.json(), { password: entry.password, notes: entry.notes });
      assert.equal(revealed.headers.get('cache-control'), 'no-store');
      const noteInput = {
        title: 'Thông tin thử nghiệm',
        account: '00123456789',
        content: 'Ngân hàng: tài khoản mẫu\n\nMã tham chiếu: DEMO-123\nDòng tiếng Việt có dấu.  ',
      };
      assert.equal((await request('/notes')).status, 401);
      assert.equal((await request('/notes', 'POST', noteInput)).status, 401);
      assert.equal(
        (await request('/notes', 'POST', noteInput, cookie, 'https://evil.example')).status,
        403,
      );
      for (const invalidNote of [
        { title: '', content: 'text' },
        { title: 'Title', content: '   ' },
        { title: 'Title', content: 'x'.repeat(10001) },
      ]) {
        assert.equal((await request('/notes', 'POST', invalidNote, cookie)).status, 400);
      }
      const noteCreated = await request('/notes', 'POST', noteInput, cookie);
      assert.equal(noteCreated.status, 201);
      const { id: noteId } = await noteCreated.json();
      const notesList = await request('/notes', 'GET', undefined, cookie);
      assert.equal(notesList.headers.get('cache-control'), 'no-store');
      const { notes } = await notesList.json();
      assert.equal(notes.length, 1);
      assert.equal(notes[0].title, noteInput.title);
      assert.equal(notes[0].content, noteInput.content);
      assert.equal(notes[0].account, noteInput.account);
      assert.equal(notes[0].secret, undefined);
      const storedNote = await client
        .db('save-pass-test')
        .collection('save-pass-notes')
        .findOne({});
      assert.ok(storedNote?.secret);
      assert.ok(!JSON.stringify(storedNote).includes(noteInput.title));
      assert.ok(!JSON.stringify(storedNote).includes(noteInput.account));
      assert.ok(!JSON.stringify(storedNote).includes('DEMO-123'));
      const detail = await (await request(`/notes/${noteId}`, 'GET', undefined, cookie)).json();
      assert.equal(detail.note.content, noteInput.content);
      for (const method of ['GET', 'PUT', 'DELETE']) {
        assert.equal(
          (await request(`/notes/${noteId}`, method, method === 'PUT' ? noteInput : undefined))
            .status,
          401,
        );
      }
      assert.equal(
        (await request(`/notes/${noteId}`, 'PUT', noteInput, cookie, 'https://evil.example'))
          .status,
        403,
      );
      assert.equal(
        (await request(`/notes/${noteId}`, 'DELETE', undefined, cookie, 'https://evil.example'))
          .status,
        403,
      );
      assert.equal((await request('/notes/invalid', 'GET', undefined, cookie)).status, 400);
      assert.equal((await request(`/notes/${id}`, 'GET', undefined, cookie)).status, 404);
      assert.equal(
        (await request(`/passwords/${noteId}/reveal`, 'POST', undefined, cookie)).status,
        404,
      );

      const changeInput = {
        currentPassword: 'test-master-password',
        newPassword: 'NewVaultPassword123!',
        confirmPassword: 'NewVaultPassword123!',
      };
      assert.equal(
        (await request('/auth/password', 'PUT', changeInput, cookie, 'https://evil.example'))
          .status,
        403,
      );
      assert.equal(
        (
          await request(
            '/auth/password',
            'PUT',
            { ...changeInput, newPassword: 'weak', confirmPassword: 'weak' },
            cookie,
          )
        ).status,
        400,
      );
      assert.equal(
        (
          await request(
            '/auth/password',
            'PUT',
            { ...changeInput, confirmPassword: 'Mismatch123!' },
            cookie,
          )
        ).status,
        400,
      );
      assert.equal(
        (
          await request(
            '/auth/password',
            'PUT',
            { ...changeInput, currentPassword: 'wrong-password' },
            cookie,
          )
        ).status,
        400,
      );
      assert.equal((await request('/health', 'GET', undefined, cookie)).status, 200);
      const oldCookie = cookie;
      const changed = await request('/auth/password', 'PUT', changeInput, cookie);
      assert.equal(changed.status, 200, await changed.text());
      assert.ok(changed.headers.get('set-cookie')?.includes('savepass_session='));
      assert.equal((await request('/health', 'GET', undefined, oldCookie)).status, 401);
      assert.equal((await request('/auth/password', 'PUT', changeInput, oldCookie)).status, 401);
      const credential = await client
        .db('save-pass-test')
        .collection('save-pass-vault-settings')
        .findOne({});
      assert.ok(credential?.passwordHash);
      assert.ok(!JSON.stringify(credential).includes(changeInput.newPassword));
      assert.ok(verifyPassword(changeInput.newPassword, credential.passwordHash));
      assert.equal(
        (await request('/auth', 'POST', { password: 'test-master-password' })).status,
        401,
      );
      const newLogin = await request('/auth', 'POST', { password: changeInput.newPassword });
      assert.equal(newLogin.status, 200);
      cookie = newLogin.headers.get('set-cookie')!.split(';')[0];
      const retainedNote = await (
        await request(`/notes/${noteId}`, 'GET', undefined, cookie)
      ).json();
      assert.equal(retainedNote.note.content, noteInput.content);
      const editedNote = {
        title: 'Ghi chú đã sửa',
        account: 'demo@example.com',
        content: 'Nội dung mới\nGiữ nguyên xuống dòng.',
      };
      assert.equal(
        (await request(`/notes/${noteId}`, 'PUT', { title: 'Title', content: '' }, cookie)).status,
        400,
      );
      assert.equal((await request(`/notes/${noteId}`, 'PUT', editedNote, cookie)).status, 200);
      const noteAfterEdit = await (
        await request(`/notes/${noteId}`, 'GET', undefined, cookie)
      ).json();
      assert.equal(noteAfterEdit.note.title, editedNote.title);
      assert.equal(noteAfterEdit.note.content, editedNote.content);
      assert.equal(noteAfterEdit.note.account, editedNote.account);
      const { ObjectId } = await import('mongodb');
      process.env.ENCRYPTION_KEY = 'ab'.repeat(32);
      await client
        .db('save-pass-test')
        .collection('save-pass-notes')
        .updateOne(
          { _id: new ObjectId(noteId) },
          {
            $set: {
              secret: encrypt(
                JSON.stringify({ title: 'Ghi chú cũ', content: 'Chưa có tài khoản' }),
              ),
            },
          },
        );
      const legacyNote = await (await request(`/notes/${noteId}`, 'GET', undefined, cookie)).json();
      assert.equal(legacyNote.note.account, '');
      assert.equal((await request(`/notes/${noteId}`, 'DELETE', undefined, cookie)).status, 200);
      assert.equal((await request(`/notes/${noteId}`, 'GET', undefined, cookie)).status, 404);
      assert.equal((await request(`/notes/${noteId}`, 'PUT', editedNote, cookie)).status, 404);
      assert.equal((await request(`/notes/${noteId}`, 'DELETE', undefined, cookie)).status, 404);
      assert.equal(
        (await (await request('/notes', 'GET', undefined, cookie)).json()).notes.length,
        0,
      );

      const unchangedSecret = await request(`/passwords/${id}/reveal`, 'POST', undefined, cookie);
      assert.deepEqual(await unchangedSecret.json(), {
        password: entry.password,
        notes: entry.notes,
      });
      assert.equal(
        (
          await request(
            '/auth/password',
            'PUT',
            { ...changeInput, currentPassword: changeInput.newPassword },
            cookie,
          )
        ).status,
        400,
      );

      assert.equal(
        (
          await request(
            `/passwords/${id}`,
            'PUT',
            { ...entry, password: 'Changed123!long', title: 'Updated' },
            cookie,
          )
        ).status,
        200,
      );
      assert.equal((await request(`/passwords/${id}`, 'PATCH', {}, cookie)).status, 405);
      const updated = await (await request('/passwords', 'GET', undefined, cookie)).json();
      assert.equal(updated.entries[0].title, 'Updated');
      assert.equal(
        (await request('/passwords/not-an-id', 'DELETE', undefined, cookie)).status,
        400,
      );
      assert.equal((await request(`/passwords/${id}`, 'DELETE', undefined, cookie)).status, 200);
      assert.equal(
        (await request(`/passwords/${id}/reveal`, 'POST', undefined, cookie)).status,
        404,
      );
      assert.equal((await request('/auth', 'DELETE', undefined, cookie)).status, 200);
      await client.db('save-pass-test').collection('save-pass-auth-attempts').deleteMany({});
      for (let i = 0; i < 10; i++)
        assert.equal((await request('/auth', 'POST', { password: 'wrong' })).status, 401);
      assert.equal(
        (await request('/auth', 'POST', { password: 'test-master-password' })).status,
        429,
      );
    } finally {
      child.kill('SIGTERM');
      await new Promise<void>((resolve) => {
        if (child.exitCode !== null) resolve();
        else child.once('exit', () => resolve());
      });
      await client.close();
      await mongo.stop();
      await rm(project, { recursive: true, force: true });
    }
  },
);
