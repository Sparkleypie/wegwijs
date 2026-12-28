import assert from 'node:assert/strict';
import { test } from 'node:test';
import { openDatabase } from '../server/db.js';
import { search, suggest, wordsOf } from '../src/search.js';
import { countGaps, parse, promptFor } from '../src/text.js';

test('a page is read as headings, steps, points and text', () => {
  const blocks = parse('Eerste zin\nloopt door.\n\nTweede.\n\n## Stappen\n1. Doe **dit**\n2) Dan [dat](https://voorbeeld.nl/a)\n\n- Let op\n* En dit\n[NAVRAGEN: hoe vaak?]');
  assert.deepEqual(blocks.map((block) => [block.type, block.items?.length ?? null]),
    [['text', null], ['text', null], ['heading', null], ['steps', 2], ['points', 2], ['text', null]]);
  assert.equal(blocks[0].parts.map((part) => part.text).join(''), 'Eerste zin loopt door.');
  assert.deepEqual(blocks[3].items[0].at(-1), { type: 'bold', text: 'dit' });
  assert.deepEqual(blocks[3].items[1].at(-1), { type: 'link', text: 'dat', href: 'https://voorbeeld.nl/a' });
  assert.deepEqual(blocks[5].parts, [{ type: 'ask', text: 'hoe vaak?' }]);
});

test('text can never turn into something that runs', () => {
  const [block] = parse('<img src=x onerror=alert(1)> [klik](javascript:alert(1))');
  assert.ok(block.parts.every((part) => part.type === 'plain'));
});

test('the instruction for AI holds the notes and asks for gaps instead of guesses', () => {
  const prompt = promptFor('Een sleutel', ' ligt in de la ');
  assert.match(prompt, /als titel "Een sleutel"/);
  assert.match(prompt, /Verzin niets/);
  assert.ok(prompt.endsWith('Notities:\nligt in de la'));
  assert.equal(countGaps('a [NAVRAGEN: x] b [navragen]'), 2);
});

test('searching understands the words of a question', () => {
  const db = openDatabase(':memory:');
  const data = {
    people: db.prepare('SELECT id, name FROM people').all(), pages: db.prepare('SELECT id, title, category, body FROM pages').all(),
    topics: db.prepare('SELECT name, note, person_id AS personId FROM topics').all(), questions: db.prepare('SELECT text, answer FROM questions').all()
  };
  db.close();
  assert.deepEqual(wordsOf('Hoe kan ik een declaratie indienen?'), ['declaratie', 'indienen']);
  assert.equal(search(data, 'hoe vraag ik verlof aan')?.pages[0].title, 'Verlof aanvragen');
  assert.equal(search(data, 'WIJZIGINGEN').pages[0].title, 'Een wijziging aan een systeem voorbereiden');
  assert.equal(search(data, 'laptop').topics[0].name, 'Laptop, accounts en toegang');
  assert.equal(search(data, 'storing').pages[0].title, 'Wat doe je bij een storing?');
  assert.deepEqual(search(data, 'parkeerplaats'), { pages: [], topics: [], questions: [] });
  assert.deepEqual(search(data, 'hoe kan ik'), { pages: [], topics: [], questions: [] });
  assert.deepEqual(suggest(data, 'Hoe rond ik een bezoek af?').map((page) => page.title)[0], 'Een bezoek afronden');
});
