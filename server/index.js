import { exec } from 'node:child_process';
import { join, resolve } from 'node:path';
import { createApp } from './app.js';
import { openDatabase } from './db.js';
import { MIN_PASSWORD } from './gate.js';

const root = resolve(import.meta.dirname, '..');
const port = Number(process.env.PORT ?? 4300);
const host = process.env.HOST ?? '127.0.0.1';
const password = process.env.DEMO_PASSWORD || undefined;

if (password ? password.length < MIN_PASSWORD : !['127.0.0.1', 'localhost', '::1'].includes(host)) {
  console.error(password ? `DEMO_PASSWORD moet minstens ${MIN_PASSWORD} tekens zijn.`
    : 'Anderen kunnen hier straks bij. Stel eerst een wachtwoord in met DEMO_PASSWORD.');
  process.exit(1);
}

const db = openDatabase(join(resolve(root, process.env.DATA_DIR ?? 'data'), 'wegwijs.db'));

const app = createApp({ db, staticDir: join(root, 'dist'), password, version: process.env.APP_VERSION, trustProxy: process.env.TRUST_PROXY || undefined });
const server = app.listen(port, host, (error) => {
  const address = `http://localhost:${port}`;
  if (error?.code === 'EADDRINUSE') console.log(`Wegwijs draait al: ${address}`);
  else if (error) throw error;
  else console.log(`Wegwijs draait op ${address}`);
  if (process.argv.includes('--open') && process.platform === 'win32') exec(`start "" ${address}`);
  if (error) db.close();
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.closeAllConnections();
    server.close(() => { db.close(); process.exit(0); });
  });
}
