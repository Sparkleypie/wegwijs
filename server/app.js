import express from 'express';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { countGaps } from '../src/text.js';
import { CHECKS } from '../src/trip.js';
import { reset, transaction } from './db.js';
import { createGate } from './gate.js';

const DAY = 24 * 60 * 60 * 1000;
// A page nobody has looked at for this long is not to be trusted.
export const CHECK_AFTER_DAYS = 90;
const PHASES = ['dag', 'week', 'maand'];

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
const fail = (status, message) => { throw new HttpError(status, message); };
const now = () => new Date().toISOString();
export const dayKey = (time = Date.now()) => new Date(time).toLocaleDateString('sv'); // 2027-01-04, where the server is

function text(value, label, { min = 1, max }) {
  if (value !== undefined && value !== null && typeof value !== 'string') fail(400, `${label} moet tekst zijn.`);
  const clean = (value ?? '').trim();
  if (clean.length < min) fail(400, `${label} is nog leeg.`);
  if (clean.length > max) fail(400, `${label} mag hoogstens ${max} tekens zijn.`);
  return clean;
}

// Without a `password` everyone who can reach it gets in, so then it may only listen on this computer.
export function createApp({ db, staticDir, password, version = 'dev', trustProxy = 'loopback, linklocal, uniquelocal' }) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', trustProxy);
  const gate = password ? createGate(password) : null;
  app.use((req, res, next) => {
    res.set({
      'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; font-src 'self' data:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'same-origin',
      'X-Robots-Tag': 'noindex, nofollow'
    });
    next();
  });

  const api = express.Router();
  app.use('/api', api);
  api.use(express.json({ limit: '100kb' }));
  api.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    req.body ??= {};
    // Browsers say where a request comes from. Another site may not change anything here.
    const site = req.get('Sec-Fetch-Site');
    if (req.method !== 'GET' && site && site !== 'same-origin' && site !== 'none') fail(403, 'Dat kan alleen vanuit Wegwijs zelf.');
    next();
  });

  api.get('/health', (req, res) => {
    db.prepare('SELECT 1 FROM people').get();
    res.json({ status: 'ok', version });
  });

  if (gate) {
    api.post('/enter', (req, res) => {
      if (!gate.mayTry(req.ip)) fail(429, 'Te vaak geprobeerd. Wacht tien minuten.');
      if (!gate.isRight(req.body.password)) fail(403, 'Dat wachtwoord klopt niet.');
      gate.letIn(req, res);
      res.status(204).end();
    });
    api.use((req, res, next) => {
      if (!gate.isOpenFor(req)) fail(401, 'Vul eerst het wachtwoord in.');
      next();
    });
  }

  const all = (query, ...values) => db.prepare(query).all(...values);
  const get = (query, ...values) => db.prepare(query).get(...values);
  const run = (query, ...values) => db.prepare(query).run(...values);

  // `table` is always one of our own words, never something a visitor typed.
  const row = (table, id) => (Number.isInteger(id) ? get(`SELECT * FROM ${table} WHERE id = ?`, id) : undefined);
  const existing = (table, value, message) => row(table, value) ?? fail(400, message);
  const optional = (table, value, message) => (value === null || value === undefined ? null : existing(table, value, message).id);
  const fromPath = (table, req) => row(table, Number(req.params.id)) ?? fail(404, 'Dat bestaat niet meer. Ververs de pagina.');

  const isOld = (page) => Date.now() - Date.parse(page.checked_at) > CHECK_AFTER_DAYS * DAY;

  api.get('/state', (req, res) => {
    const others = Map.groupBy(all('SELECT * FROM same_question'), (entry) => entry.question_id);
    const ready = Map.groupBy(all('SELECT * FROM trip_ready'), (entry) => entry.trip_id);
    res.json({
      isShared: Boolean(gate),
      people: all('SELECT * FROM people ORDER BY name').map((p) => ({ id: p.id, name: p.name, role: p.role, startedAt: p.started_at, buddyId: p.buddy_id })),
      pages: all('SELECT * FROM pages ORDER BY title COLLATE NOCASE').map((p) => ({
        id: p.id, title: p.title, category: p.category, body: p.body, ownerId: p.owner_id,
        updatedBy: p.updated_by, updatedAt: p.updated_at, checkedAt: p.checked_at, isLocation: Boolean(p.is_location),
        // new: the owner has not seen this version yet. gap: something in it still has to be found out. old: it has been too long.
        needsCheck: p.checked_at === null ? 'new' : countGaps(p.body) ? 'gap' : isOld(p) ? 'old' : null
      })),
      questions: all('SELECT * FROM questions ORDER BY id DESC').map((q) => ({
        id: q.id, text: q.text, askedBy: q.asked_by, askedAt: q.asked_at, aboutPageId: q.about_page_id,
        alsoAskedBy: (others.get(q.id) ?? []).map((entry) => entry.person_id),
        answer: q.answer, answerPageId: q.answer_page_id, answeredBy: q.answered_by, answeredAt: q.answered_at
      })),
      topics: all('SELECT * FROM topics ORDER BY name COLLATE NOCASE').map((t) => ({ id: t.id, name: t.name, note: t.note, personId: t.person_id, backupId: t.backup_id })),
      tasks: all('SELECT * FROM tasks ORDER BY id').map((t) => ({ id: t.id, phase: t.phase, title: t.title, detail: t.detail, pageId: t.page_id, helperId: t.helper_id })),
      done: all('SELECT * FROM task_done').map((d) => ({ taskId: d.task_id, personId: d.person_id })),
      trips: all('SELECT * FROM trips ORDER BY day, id').map((t) => ({
        id: t.id, personId: t.person_id, pageId: t.page_id, day: t.day, standbyId: t.standby_id, standbySays: t.standby_says,
        ready: (ready.get(t.id) ?? []).map((entry) => entry.item)
      }))
    });
  });

  // There is no sign-in in this first version: visitors say who they are, and are believed.
  api.use((req, res, next) => {
    req.person = existing('people', Number(req.get('X-Person')), 'Kies eerst wie je bent.');
    next();
  });

  // --- pages

  const readPage = (body, isLocation = false) => ({
    title: text(body.title, 'De titel', { max: 120 }),
    category: text(body.category, 'Het onderwerp', { max: 40 }),
    body: text(body.body, 'De uitleg', { max: 20_000 }),
    owner: existing('people', body.ownerId, 'Kies wie de pagina bijhoudt.').id,
    location: Number(body.isLocation ?? isLocation)
  });
  // Only the owner's own eyes count as a check. Anyone else's version waits for them.
  const checkedBy = (person, owner) => (person.id === owner ? now() : null);

  api.post('/pages', (req, res) => {
    const page = readPage(req.body);
    const question = optional('questions', req.body.questionId, 'Die vraag bestaat niet meer.');
    const id = transaction(db, () => {
      const { lastInsertRowid } = run('INSERT INTO pages (title, category, body, owner_id, is_location, updated_by, updated_at, checked_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        page.title, page.category, page.body, page.owner, page.location, req.person.id, now(), checkedBy(req.person, page.owner));
      if (question) answer(question, { pageId: Number(lastInsertRowid) }, req.person);
      return Number(lastInsertRowid);
    });
    res.status(201).json({ id });
  });

  api.put('/pages/:id', (req, res) => {
    const { id, is_location: isLocation } = fromPath('pages', req);
    const page = readPage(req.body, isLocation);
    run('UPDATE pages SET title = ?, category = ?, body = ?, owner_id = ?, is_location = ?, updated_by = ?, updated_at = ?, checked_at = ? WHERE id = ?',
      page.title, page.category, page.body, page.owner, page.location, req.person.id, now(), checkedBy(req.person, page.owner), id);
    res.json({ id });
  });

  api.post('/pages/:id/check', (req, res) => {
    const page = fromPath('pages', req);
    if (page.owner_id !== req.person.id) fail(403, 'Alleen wie de pagina bijhoudt, kan zeggen dat die klopt.');
    run('UPDATE pages SET checked_at = ? WHERE id = ?', now(), page.id);
    res.status(204).end();
  });

  // --- questions

  const answer = (id, { pageId = null, words = null }, person) =>
    run('UPDATE questions SET answer = ?, answer_page_id = ?, answered_by = ?, answered_at = ? WHERE id = ?', words, pageId, person.id, now(), id);

  api.post('/questions', (req, res) => {
    const words = text(req.body.text, 'Je vraag', { max: 300 });
    const about = optional('pages', req.body.aboutPageId, 'Die pagina bestaat niet meer.');
    const { lastInsertRowid } = run('INSERT INTO questions (text, asked_by, asked_at, about_page_id) VALUES (?, ?, ?, ?)', words, req.person.id, now(), about);
    res.status(201).json({ id: Number(lastInsertRowid) });
  });

  api.post('/questions/:id/answer', (req, res) => {
    const { id } = fromPath('questions', req);
    const pageId = optional('pages', req.body.pageId, 'Die pagina bestaat niet meer.');
    answer(id, pageId ? { pageId } : { words: text(req.body.answer, 'Je antwoord', { max: 1000 }) }, req.person);
    res.status(204).end();
  });

  api.put('/questions/:id/same', (req, res) => {
    const question = fromPath('questions', req);
    if (question.asked_by === req.person.id) fail(409, 'Dit is je eigen vraag.');
    run('INSERT INTO same_question (question_id, person_id) VALUES (?, ?) ON CONFLICT DO NOTHING', question.id, req.person.id);
    res.status(204).end();
  });
  api.delete('/questions/:id/same', (req, res) => {
    run('DELETE FROM same_question WHERE question_id = ? AND person_id = ?', fromPath('questions', req).id, req.person.id);
    res.status(204).end();
  });

  // --- the start plan

  const readTask = (body) => [
    PHASES.includes(body.phase) ? body.phase : fail(400, 'Kies wanneer deze stap aan de beurt is.'),
    text(body.title, 'De stap', { max: 120 }),
    text(body.detail, 'De toelichting', { min: 0, max: 300 }),
    optional('pages', body.pageId, 'Die pagina bestaat niet meer.'),
    optional('people', body.helperId, 'Die collega bestaat niet.')
  ];
  api.post('/tasks', (req, res) => {
    run('INSERT INTO tasks (phase, title, detail, page_id, helper_id) VALUES (?, ?, ?, ?, ?)', ...readTask(req.body));
    res.status(201).end();
  });
  api.put('/tasks/:id', (req, res) => {
    run('UPDATE tasks SET phase = ?, title = ?, detail = ?, page_id = ?, helper_id = ? WHERE id = ?', ...readTask(req.body), fromPath('tasks', req).id);
    res.status(204).end();
  });
  api.delete('/tasks/:id', (req, res) => {
    run('DELETE FROM tasks WHERE id = ?', fromPath('tasks', req).id);
    res.status(204).end();
  });

  // Everyone can see how far someone is, but only that person says what is done.
  const newcomer = (req) => (req.person.buddy_id ? req.person.id : fail(403, 'Alleen de nieuwe collega vinkt stappen af.'));
  api.put('/tasks/:id/done', (req, res) => {
    run('INSERT INTO task_done (task_id, person_id, done_at) VALUES (?, ?, ?) ON CONFLICT DO NOTHING', fromPath('tasks', req).id, newcomer(req), now());
    res.status(204).end();
  });
  api.delete('/tasks/:id/done', (req, res) => {
    run('DELETE FROM task_done WHERE task_id = ? AND person_id = ?', fromPath('tasks', req).id, newcomer(req));
    res.status(204).end();
  });

  // --- visits to a location

  const readDay = (value) => {
    const isDay = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && new Date(`${value}T00:00Z`).toJSON()?.startsWith(value);
    if (!isDay) fail(400, 'Kies op welke dag je gaat.');
    if (value < dayKey()) fail(400, 'Die dag is al geweest.');
    return value;
  };
  const readStandby = (value, person) => {
    const standby = existing('people', value, 'Kies wie je achterwacht is.');
    if (standby.id === person.id) fail(400, 'Je kunt niet je eigen achterwacht zijn.');
    if (standby.buddy_id) fail(400, `${standby.name} is zelf nog nieuw. Kies een ervaren collega.`);
    return standby.id;
  };
  const ownTrip = (req) => {
    const trip = fromPath('trips', req);
    return trip.person_id === req.person.id ? trip : fail(403, 'Dit bezoek is van een collega.');
  };
  const readItem = (req) => CHECKS.find(({ id }) => id === req.params.item)?.id ?? fail(404, 'Dat staat niet op de lijst.');

  api.post('/trips', (req, res) => {
    const page = existing('pages', req.body.pageId, 'Kies een locatie.');
    if (!page.is_location) fail(400, 'Kies een locatie.');
    const [day, standby] = [readDay(req.body.day), readStandby(req.body.standbyId, req.person)];
    if (get('SELECT 1 FROM trips WHERE person_id = ?', req.person.id)) fail(409, 'Je hebt al een bezoek klaarstaan. Rond dat eerst af.');
    const { lastInsertRowid } = run('INSERT INTO trips (person_id, page_id, day, standby_id) VALUES (?, ?, ?, ?)', req.person.id, page.id, day, standby);
    res.status(201).json({ id: Number(lastInsertRowid) });
  });
  api.delete('/trips/:id', (req, res) => {
    run('DELETE FROM trips WHERE id = ?', ownTrip(req).id);
    res.status(204).end();
  });
  api.put('/trips/:id/standby', (req, res) => {
    const { id } = ownTrip(req);
    run('UPDATE trips SET standby_id = ?, standby_says = NULL WHERE id = ?', readStandby(req.body.standbyId, req.person), id);
    res.status(204).end();
  });
  // Only the person who is asked can promise to pick up the phone.
  api.put('/trips/:id/answer', (req, res) => {
    const trip = fromPath('trips', req);
    if (trip.standby_id !== req.person.id) fail(403, 'Deze vraag is voor een collega.');
    if (!['ja', 'nee'].includes(req.body.says)) fail(400, 'Kies ja of nee.');
    run('UPDATE trips SET standby_says = ? WHERE id = ?', req.body.says, trip.id);
    res.status(204).end();
  });
  api.put('/trips/:id/ready/:item', (req, res) => {
    run('INSERT INTO trip_ready (trip_id, item) VALUES (?, ?) ON CONFLICT DO NOTHING', ownTrip(req).id, readItem(req));
    res.status(204).end();
  });
  api.delete('/trips/:id/ready/:item', (req, res) => {
    run('DELETE FROM trip_ready WHERE trip_id = ? AND item = ?', ownTrip(req).id, readItem(req));
    res.status(204).end();
  });

  // --- who does what

  const readTopic = (body) => [
    text(body.name, 'Het onderwerp', { max: 80 }),
    text(body.note, 'De toelichting', { min: 0, max: 200 }),
    optional('people', body.personId, 'Die collega bestaat niet.'),
    optional('people', body.backupId, 'Die collega bestaat niet.')
  ];
  api.post('/topics', (req, res) => {
    run('INSERT INTO topics (name, note, person_id, backup_id) VALUES (?, ?, ?, ?)', ...readTopic(req.body));
    res.status(201).end();
  });
  api.put('/topics/:id', (req, res) => {
    run('UPDATE topics SET name = ?, note = ?, person_id = ?, backup_id = ? WHERE id = ?', ...readTopic(req.body), fromPath('topics', req).id);
    res.status(204).end();
  });
  api.delete('/topics/:id', (req, res) => {
    run('DELETE FROM topics WHERE id = ?', fromPath('topics', req).id);
    res.status(204).end();
  });

  // For demonstrations: back to the made up team. Has to go before real data comes in.
  api.post('/reset', (req, res) => {
    reset(db);
    res.status(204).end();
  });

  api.use(() => fail(404, 'Dat bestaat niet.'));

  if (staticDir && existsSync(join(staticDir, 'index.html'))) {
    app.use('/assets', express.static(join(staticDir, 'assets'), { immutable: true, maxAge: '1y', fallthrough: false }));
    app.get('/{*path}', (req, res) => {
      res.set('Cache-Control', 'no-cache').sendFile('index.html', { root: staticDir });
    });
  }

  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    const status = error.status ?? error.statusCode ?? 500;
    if (status >= 500) console.error(error);
    res.status(status).json({ error: error instanceof HttpError ? error.message : 'Dat ging mis. Probeer het nog een keer.' });
  });
  return app;
}
