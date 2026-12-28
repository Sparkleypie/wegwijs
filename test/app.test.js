import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createApp, dayKey } from '../server/app.js';
import { openDatabase } from '../server/db.js';

const [SAMIR, LOTTE, PRIYA, NOOR, JESSE] = [1, 2, 4, 6, 7];
const [FIRST_VISIT, NOORD] = [1, 2];

async function start(t) {
  const db = openDatabase(':memory:');
  const server = await new Promise((resolve) => { const s = createApp({ db }).listen(0, '127.0.0.1', () => resolve(s)); });
  t.after(() => { server.closeAllConnections(); server.close(); db.close(); });
  const as = (person) => async (method, path, body) => {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api${path}`, {
      method, headers: { 'X-Person': person ?? '', 'Content-Type': 'application/json' }, body: body && JSON.stringify(body)
    });
    const raw = await response.text();
    return { status: response.status, data: raw ? JSON.parse(raw) : null };
  };
  const state = async () => (await as()('GET', '/state')).data;
  return { db, as, state };
}

test('the made up team shows every situation', async (t) => {
  const { state } = await start(t);
  const { pages, questions, topics, tasks, done } = await state();
  assert.deepEqual(['new', 'old', null].map((kind) => pages.filter((page) => page.needsCheck === kind).length), [1, 3, 6]);
  assert.equal(questions.filter((question) => !question.answeredAt).length, 3);
  assert.equal(topics.filter((topic) => !topic.personId).length, 1);
  assert.deepEqual([NOOR, JESSE].map((id) => done.filter((entry) => entry.personId === id).length), [5, 11]);
  assert.ok(tasks.length > 11);
});

test('only the owner decides that a page is right', async (t) => {
  const { db, as, state } = await start(t);
  const find = async (id) => (await state()).pages.find((page) => page.id === id);
  assert.equal((await find(8)).needsCheck, 'old');
  assert.equal((await as(NOOR)('POST', '/pages/8/check')).status, 403);
  assert.equal((await as(PRIYA)('POST', '/pages/8/check')).status, 204);
  assert.equal((await find(8)).needsCheck, null);

  const { title, category, body, ownerId } = await find(8);
  assert.equal((await as(NOOR)('PUT', '/pages/8', { title, category, body: `${body}\nEn nog iets`, ownerId })).status, 200);
  assert.deepEqual([(await find(8)).needsCheck, (await find(8)).updatedBy], ['new', NOOR]);
  await as(PRIYA)('PUT', '/pages/8', { title, category, body, ownerId });
  assert.equal((await find(8)).needsCheck, null, 'the owner saving it counts as a check');
  db.prepare('UPDATE pages SET checked_at = ? WHERE id = 8').run(new Date(Date.now() - 91 * 86_400_000).toISOString());
  assert.equal((await find(8)).needsCheck, 'old');
});

test('a page with something left to find out is not right yet', async (t) => {
  const { as, state } = await start(t);
  const find = async () => (await state()).pages.find((page) => page.id === 9);
  const page = await find();
  assert.equal(page.needsCheck, 'new');
  await as(LOTTE)('POST', '/pages/9/check');
  assert.equal((await find()).needsCheck, 'gap');
  await as(LOTTE)('PUT', '/pages/9', { ...page, body: page.body.replace(/\[NAVRAGEN.*\]/, 'Hoogstens twee keer.') });
  assert.equal((await find()).needsCheck, null);
});

test('a question can end with a short answer or with a new page', async (t) => {
  const { as, state } = await start(t);
  const { id } = (await as(NOOR)('POST', '/questions', { text: ' Waar ligt de sleutel? ' })).data;
  const find = async () => (await state()).questions.find((question) => question.id === id);
  assert.equal((await as(NOOR)('PUT', `/questions/${id}/same`)).status, 409);
  for (let i = 0; i < 2; i++) await as(JESSE)('PUT', `/questions/${id}/same`);
  assert.deepEqual([(await find()).text, (await find()).alsoAskedBy], ['Waar ligt de sleutel?', [JESSE]]);
  await as(JESSE)('DELETE', `/questions/${id}/same`);
  assert.deepEqual((await find()).alsoAskedBy, []);

  assert.equal((await as(SAMIR)('POST', `/questions/${id}/answer`, { answer: '  ' })).status, 400);
  await as(SAMIR)('POST', `/questions/${id}/answer`, { answer: 'In de la' });
  assert.deepEqual([(await find()).answer, (await find()).answeredBy], ['In de la', SAMIR]);

  const page = { title: 'De sleutel', category: 'Beginnen', body: 'In de la.', ownerId: LOTTE };
  assert.equal((await as(SAMIR)('POST', '/pages', { ...page, questionId: 999 })).status, 400);
  const before = (await state()).pages.length;
  const made = (await as(SAMIR)('POST', '/pages', { ...page, questionId: id })).data.id;
  const after = await state();
  assert.equal(after.pages.length, before + 1);
  assert.equal(after.pages.find((entry) => entry.id === made).needsCheck, 'new');
  assert.deepEqual([(await find()).answer, (await find()).answerPageId], [null, made]);
});

test('newcomers tick off their own steps, and nobody else does', async (t) => {
  const { as, state } = await start(t);
  const task = (await state()).tasks.at(-1).id;
  const doneBy = async () => (await state()).done.filter((entry) => entry.taskId === task).map((entry) => entry.personId);
  assert.equal((await as(SAMIR)('PUT', `/tasks/${task}/done`)).status, 403);
  for (let i = 0; i < 2; i++) assert.equal((await as(NOOR)('PUT', `/tasks/${task}/done`)).status, 204);
  assert.deepEqual(await doneBy(), [NOOR]);
  await as(NOOR)('DELETE', `/tasks/${task}/done`);
  assert.deepEqual(await doneBy(), []);
});

test('the plan and the contacts can be changed, and the demo can start over', async (t) => {
  const { as, state } = await start(t);
  const before = await state();
  const samir = as(SAMIR);
  assert.equal((await samir('POST', '/tasks', { phase: 'jaar', title: 'X' })).status, 400);
  assert.equal((await samir('POST', '/tasks', { phase: 'dag', title: 'Koffie halen', helperId: LOTTE })).status, 201);
  const [first] = before.tasks;
  assert.equal((await samir('PUT', `/tasks/${first.id}`, { ...first, title: 'Anders' })).status, 204);
  assert.equal((await samir('DELETE', `/tasks/${before.tasks[1].id}`)).status, 204);
  assert.equal((await samir('POST', '/topics', { name: 'Koffie', personId: 99 })).status, 400);
  assert.equal((await samir('POST', '/topics', { name: 'Koffie', personId: SAMIR })).status, 201);
  assert.equal((await samir('PUT', `/topics/${before.topics[0].id}`, { name: 'Nieuw' })).status, 204);
  assert.equal((await samir('DELETE', `/topics/${before.topics[1].id}`)).status, 204);
  const { tasks, topics } = await state();
  assert.deepEqual([tasks.length, tasks[0].title, tasks.at(-1).title], [before.tasks.length, 'Anders', 'Koffie halen']);
  assert.deepEqual([topics.length, topics.some((topic) => topic.name === 'Nieuw')], [before.topics.length, true]);

  await samir('POST', '/reset');
  const again = await state();
  const words = ({ tasks: a, topics: b, pages: c, questions: d }) => [a, b, c, d].map((list) => list.map((item) => item.title ?? item.name ?? item.text));
  assert.deepEqual(words(again), words(before));
});

test('nobody goes on the road without someone who picks up the phone', async (t) => {
  const { as, state } = await start(t);
  const [noor, samir, lotte] = [as(NOOR), as(SAMIR), as(LOTTE)];
  const today = dayKey();
  const plan = { pageId: NOORD, day: today, standbyId: SAMIR };
  const wrong = [{ pageId: FIRST_VISIT }, { pageId: 99 }, { day: dayKey(Date.now() - 86_400_000) }, { day: '2030-02-31' }, { day: 'morgen' }, { day: null }, { standbyId: NOOR }, { standbyId: JESSE }, { standbyId: null }];
  for (const change of wrong) assert.equal((await noor('POST', '/trips', { ...plan, ...change })).status, 400, JSON.stringify(change));

  const { id } = (await noor('POST', '/trips', plan)).data;
  assert.equal((await noor('POST', '/trips', plan)).status, 409);
  const find = async () => (await state()).trips.find((trip) => trip.id === id);
  assert.deepEqual(await find(), { id, personId: NOOR, pageId: NOORD, day: today, standbyId: SAMIR, standbySays: null, ready: [] });

  for (const someone of [noor, lotte]) assert.equal((await someone('PUT', `/trips/${id}/answer`, { says: 'ja' })).status, 403, 'only Samir can promise that');
  assert.equal((await samir('PUT', `/trips/${id}/answer`, { says: 'misschien' })).status, 400);
  await samir('PUT', `/trips/${id}/answer`, { says: 'nee' });
  assert.equal((await find()).standbySays, 'nee');
  assert.equal((await samir('PUT', `/trips/${id}/standby`, { standbyId: LOTTE })).status, 403);
  await noor('PUT', `/trips/${id}/standby`, { standbyId: LOTTE });
  assert.deepEqual([(await find()).standbyId, (await find()).standbySays], [LOTTE, null], 'someone else has to answer again');
  await lotte('PUT', `/trips/${id}/answer`, { says: 'ja' });

  assert.equal((await samir('PUT', `/trips/${id}/ready/kaart`)).status, 403);
  assert.equal((await noor('PUT', `/trips/${id}/ready/koffie`)).status, 404);
  for (const item of ['kaart', 'kaart', 'contact']) assert.equal((await noor('PUT', `/trips/${id}/ready/${item}`)).status, 204);
  await noor('DELETE', `/trips/${id}/ready/contact`);
  assert.deepEqual([(await find()).standbySays, (await find()).ready], ['ja', ['kaart']]);

  assert.equal((await samir('DELETE', `/trips/${id}`)).status, 403);
  assert.equal((await noor('DELETE', `/trips/${id}`)).status, 204);
  assert.equal(await find(), undefined);
  assert.equal((await noor('POST', '/trips', plan)).status, 201, 'the next visit can be planned');
  assert.equal((await noor('POST', '/reset')).status, 204);
  assert.deepEqual((await state()).trips.map((trip) => trip.personId), [JESSE]);
});

test('a location card stays one when someone changes it', async (t) => {
  const { as, state } = await start(t);
  const find = async (id) => (await state()).pages.find((page) => page.id === id);
  const { isLocation, ...page } = await find(NOORD);
  assert.equal(isLocation, true);
  await as(NOOR)('PUT', `/pages/${NOORD}`, page);
  assert.equal((await find(NOORD)).isLocation, true);
  await as(NOOR)('PUT', `/pages/${NOORD}`, { ...page, isLocation: false });
  assert.equal((await find(NOORD)).isLocation, false);
  const { id } = (await as(NOOR)('POST', '/pages', { ...page, title: 'Locatiekaart: kantoor Zuid', isLocation: true })).data;
  assert.equal((await find(id)).isLocation, true);
});

test('bad input is refused in plain words', async (t) => {
  const { as } = await start(t);
  assert.equal((await as()('POST', '/questions', { text: 'Wie ben ik?' })).data.error, 'Kies eerst wie je bent.');
  const noor = as(NOOR);
  for (const text of ['', ' ', 'x'.repeat(301), 5, { a: 1 }, null]) assert.equal((await noor('POST', '/questions', { text })).status, 400);
  assert.equal((await noor('PUT', '/pages/999', {})).status, 404);
  assert.equal((await noor('POST', '/pages', { title: 'A', category: 'B', body: 'C', ownerId: '1' })).status, 400);
  assert.equal((await noor('DELETE', '/tasks/abc')).status, 404);
  assert.equal((await noor('GET', '/geheim')).status, 404);
});
