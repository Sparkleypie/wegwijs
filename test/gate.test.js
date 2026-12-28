import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { createApp } from '../server/app.js';
import { openDatabase } from '../server/db.js';

const PASSWORD = 'samen-op-weg';

async function start(t, password = PASSWORD, trustProxy = undefined) {
  const db = openDatabase(':memory:');
  const server = await new Promise((resolve) => { const s = createApp({ db, password, trustProxy }).listen(0, '127.0.0.1', () => resolve(s)); });
  t.after(() => { server.closeAllConnections(); server.close(); db.close(); });
  const url = `http://127.0.0.1:${server.address().port}/api`;
  const call = (method, path, { body, ...headers } = {}) =>
    fetch(url + path, { method, headers: { 'Content-Type': 'application/json', 'X-Person': '6', ...headers }, body: body && JSON.stringify(body) });
  const enter = (attempt, headers) => call('POST', '/enter', { body: { password: attempt }, ...headers });
  return { call, enter };
}

test('without the password there is nothing to see or change', async (t) => {
  const { call, enter } = await start(t);
  assert.equal((await call('GET', '/health')).status, 200);
  const closed = [['GET', '/state'], ['POST', '/reset'], ['POST', '/questions'], ['PUT', '/tasks/1/done'], ['DELETE', '/tasks/1'], ['POST', '/pages'], ['GET', '/iets']];
  for (const [method, path] of closed) assert.equal((await call(method, path, method === 'GET' ? {} : { body: { text: 'Hoi' } })).status, 401, path);
  for (const wrong of ['', 'fout', PASSWORD.toUpperCase(), `${PASSWORD} `, null, 5, [PASSWORD], 'x'.repeat(500)]) {
    const response = await enter(wrong);
    assert.deepEqual([response.status, response.headers.get('set-cookie')], [403, null]);
  }
});

test('with the password you stay in, until someone picks another one', async (t) => {
  const { call, enter } = await start(t);
  const response = await enter(PASSWORD);
  assert.equal(response.status, 204);
  const header = response.headers.get('set-cookie');
  assert.match(header, /HttpOnly/);
  assert.match(header, /SameSite=Lax/);
  assert.match((await enter(PASSWORD, { 'X-Forwarded-Proto': 'https' })).headers.get('set-cookie'), /Secure/);
  const Cookie = header.split(';')[0];
  const state = await call('GET', '/state', { Cookie });
  assert.deepEqual([state.status, (await state.json()).isShared], [200, true]);
  assert.equal((await call('POST', '/questions', { Cookie, body: { text: 'Mag dit?' } })).status, 201);
  assert.equal((await call('POST', '/questions', { Cookie, body: { text: 'Mag dit?' }, 'Sec-Fetch-Site': 'cross-site' })).status, 403);

  const [name, value] = Cookie.split('=');
  const [expires, signature] = value.split('.');
  for (const forged of [`${name}=${Number(expires) + 1}.${signature}`, `${name}=1.${signature}`, `${name}=${expires}.`, `${name}=${expires}`, `${name}=.`, name]) {
    assert.equal((await call('GET', '/state', { Cookie: forged })).status, 401, forged);
  }
  const other = await start(t, 'een-ander-woord');
  assert.equal((await other.call('GET', '/state', { Cookie })).status, 401);
});

test('guessing stops working after a while, for that visitor only', async (t) => {
  const { enter } = await start(t);
  const from = (address) => ({ 'X-Forwarded-For': address });
  const tries = await Promise.all(Array.from({ length: 25 }, () => enter('gok', from('203.0.113.5'))));
  assert.deepEqual([403, 429].map((status) => tries.filter((response) => response.status === status).length), [20, 5]);
  assert.equal((await enter(PASSWORD, from('203.0.113.5'))).status, 429, 'even the right one has to wait now');
  assert.equal((await enter(PASSWORD, from('203.0.113.6'))).status, 204);
});

test('online, visitors are told apart behind the servers of Grove Apps', async (t) => {
  const { env } = JSON.parse(readFileSync(join(import.meta.dirname, '../grove-app.json'), 'utf8'));
  const { enter } = await start(t, PASSWORD, env.TRUST_PROXY);
  const from = (address) => ({ 'X-Forwarded-For': `${address}, 100.100.128.226`, 'X-Forwarded-Proto': 'https' });
  await Promise.all(Array.from({ length: 20 }, () => enter('gok', from('203.0.113.5'))));
  assert.equal((await enter(PASSWORD, from('203.0.113.5'))).status, 429);
  const other = await enter(PASSWORD, from('203.0.113.6'));
  assert.equal(other.status, 204);
  assert.match(other.headers.get('set-cookie'), /Secure/);
});

test('it does not start where others can reach it without a good password', async () => {
  const run = (env) => new Promise((resolve) => {
    const child = spawn(process.execPath, [join(import.meta.dirname, '../server/index.js')], { env: { ...process.env, DATA_DIR: 'must-not-exist', DEMO_PASSWORD: '', ...env } });
    let said = '';
    child.stderr.on('data', (data) => { said += data; });
    const timer = setTimeout(() => child.kill(), 5000);
    child.on('exit', (code) => { clearTimeout(timer); resolve([code, said.trim()]); });
  });
  const [open, short] = await Promise.all([run({ HOST: '0.0.0.0' }), run({ HOST: '0.0.0.0', DEMO_PASSWORD: 'kort' })]);
  assert.equal(open[0], 1);
  assert.match(open[1], /wachtwoord/);
  assert.equal(short[0], 1);
  assert.match(short[1], /minstens 8/);
});
