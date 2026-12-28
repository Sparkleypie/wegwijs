import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { seed } from './seed.js';

// Each entry upgrades the schema by one version. Append only, never edit an old one.
const MIGRATIONS = [
  `
  CREATE TABLE people (
    id         INTEGER PRIMARY KEY,
    name       TEXT NOT NULL,
    role       TEXT NOT NULL,
    started_at TEXT NOT NULL,
    buddy_id   INTEGER REFERENCES people(id) -- only someone who is new has one
  ) STRICT;

  CREATE TABLE pages (
    id         INTEGER PRIMARY KEY,
    title      TEXT NOT NULL,
    category   TEXT NOT NULL,
    body       TEXT NOT NULL,
    owner_id   INTEGER NOT NULL REFERENCES people(id),
    updated_by INTEGER NOT NULL REFERENCES people(id),
    updated_at TEXT NOT NULL,
    checked_at TEXT -- empty until the owner has seen the latest version
  ) STRICT;

  CREATE TABLE questions (
    id             INTEGER PRIMARY KEY,
    text           TEXT NOT NULL,
    asked_by       INTEGER NOT NULL REFERENCES people(id),
    asked_at       TEXT NOT NULL,
    about_page_id  INTEGER REFERENCES pages(id),
    answer         TEXT,
    answer_page_id INTEGER REFERENCES pages(id),
    answered_by    INTEGER REFERENCES people(id),
    answered_at    TEXT
  ) STRICT;
  CREATE TABLE same_question (
    question_id INTEGER NOT NULL REFERENCES questions(id),
    person_id   INTEGER NOT NULL REFERENCES people(id),
    PRIMARY KEY (question_id, person_id)
  ) STRICT;

  CREATE TABLE topics (
    id        INTEGER PRIMARY KEY,
    name      TEXT NOT NULL,
    note      TEXT NOT NULL,
    person_id INTEGER REFERENCES people(id),
    backup_id INTEGER REFERENCES people(id)
  ) STRICT;

  CREATE TABLE tasks (
    id        INTEGER PRIMARY KEY,
    phase     TEXT NOT NULL CHECK (phase IN ('dag', 'week', 'maand')),
    title     TEXT NOT NULL,
    detail    TEXT NOT NULL,
    page_id   INTEGER REFERENCES pages(id),
    helper_id INTEGER REFERENCES people(id) -- empty: the buddy helps
  ) STRICT;
  CREATE TABLE task_done (
    task_id   INTEGER NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    person_id INTEGER NOT NULL REFERENCES people(id),
    done_at   TEXT NOT NULL,
    PRIMARY KEY (task_id, person_id)
  ) STRICT;
  `,
  `
  ALTER TABLE pages ADD COLUMN is_location INTEGER NOT NULL DEFAULT 0; -- the card of a place colleagues visit
  UPDATE pages SET is_location = 1 WHERE title LIKE 'Locatiekaart:%';

  -- Someone who is about to visit a location. Gone when the visit is over: nobody needs to know who was where.
  CREATE TABLE trips (
    id           INTEGER PRIMARY KEY,
    person_id    INTEGER NOT NULL UNIQUE REFERENCES people(id),
    page_id      INTEGER NOT NULL REFERENCES pages(id),
    day          TEXT NOT NULL, -- 2027-01-04
    standby_id   INTEGER NOT NULL REFERENCES people(id), -- picks up the phone
    standby_says TEXT CHECK (standby_says IN ('ja', 'nee')) -- empty until they answer
  ) STRICT;
  CREATE TABLE trip_ready (
    trip_id INTEGER NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
    item    TEXT NOT NULL,
    PRIMARY KEY (trip_id, item)
  ) STRICT;
  `
];

export function openDatabase(file) {
  if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec('PRAGMA busy_timeout = 5000; PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;');
  const { user_version: current } = db.prepare('PRAGMA user_version').get();
  for (let version = current; version < MIGRATIONS.length; version++) {
    transaction(db, () => {
      db.exec(MIGRATIONS[version]);
      db.exec(`PRAGMA user_version = ${version + 1}`);
    });
  }
  if (!db.prepare('SELECT 1 FROM people').get()) reset(db);
  return db;
}

// Puts the made up team back as it was.
export function reset(db) {
  transaction(db, () => {
    for (const table of ['trip_ready', 'trips', 'task_done', 'tasks', 'topics', 'same_question', 'questions', 'pages', 'people']) db.exec(`DELETE FROM ${table}`);
    seed(db);
  });
}

// `work` must be synchronous: everything on this connection then runs inside the transaction.
export function transaction(db, work) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = work();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}
