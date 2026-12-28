// A made up team, so there is something to show. Nobody here exists.

const PEOPLE = [
  // id, name, role, started this many days ago, buddy
  [1, 'Samir', 'Klantenservice', 1400, null],
  [2, 'Lotte', 'Planning', 2100, null],
  [3, 'Daan', 'Systemen', 900, null],
  [4, 'Priya', 'Administratie', 1700, null],
  [5, 'Willem', 'Teamleider', 3200, null],
  [6, 'Noor', 'Klantenservice', 4, 1],
  [7, 'Jesse', 'Planning', 25, 2]
];

const PAGES = [
  // id, title, category, owner, last checked this many days ago (null: never), last changed by, body
  [1, 'Een klantvraag aannemen en doorzetten', 'Klanten', 1, 20, 1, `Gebruik dit als een klant belt of mailt en jij het antwoord niet meteen weet.

## Stappen
1. Zoek de klant op en controleer of naam en adres nog kloppen.
2. Vat de vraag samen in één zin en lees die terug aan de klant.
3. Kies een onderwerp in het systeem. Twijfel je, kies dan **Overig**.
4. Zet de vraag door naar de collega die erover gaat. Kijk bij **Wie doet wat** als je dat niet weet.
5. Vertel de klant wanneer er antwoord komt. Dat is binnen twee werkdagen.

## Let op
- Beloof nooit een prijs of korting aan de telefoon.
- Is er haast bij? Volg dan de pagina over spoedmeldingen.`],
  [2, 'Zo schrijven we een klantmail', 'Klanten', 1, 71, 1, `Voor elke mail die naar een klant gaat, ook als het een kort antwoord is.

## Stappen
1. Begin met het antwoord en geef daarna pas de uitleg.
2. Schrijf zoals je praat. Lees de mail één keer hardop.
3. Eindig met wat er nu gebeurt en wanneer.

## Let op
- Gebruik geen afkortingen die alleen wij kennen.
- Bij een klacht leest een collega mee voordat je de mail verstuurt.`],
  [3, 'De weekplanning maken', 'Planning', 2, 128, 2, `De planning voor volgende week staat elke donderdag om 15.00 uur klaar.

## Stappen
1. Haal op donderdagochtend de openstaande aanvragen op.
2. Zet eerst de afspraken met een vaste datum in de planning.
3. Verdeel de rest. Houd per dag één uur vrij voor spoed.
4. Laat een collega van planning meekijken.
5. Zet de planning op **Definitief** en laat het team weten dat die klaarstaat.

## Let op
- Na donderdag 15.00 uur wijzig je alleen nog in overleg.`],
  [4, 'Wat doe je bij een spoedmelding?', 'Planning', 5, 33, 5, `Een melding is spoed als een klant vandaag niet verder kan. Al het andere kan in de gewone planning.

## Stappen
1. Vraag door: wat werkt er niet, en sinds wanneer?
2. Bel meteen de collega die spoed heeft. Mail niet.
3. Zet de melding op **Spoed** en schrijf erbij wie je hebt gesproken.
4. Bel de klant binnen een half uur terug.`],
  [5, 'Je laptop en accounts op orde', 'Beginnen', 3, 12, 3, `Dit doe je op je eerste ochtend. Het duurt ongeveer een uur.

## Stappen
1. Log in met de gegevens uit je welkomstbrief en kies een eigen wachtwoord.
2. Zet de extra beveiliging op je telefoon aan.
3. Open het klantsysteem en de planning. Werkt er iets niet, stuur dan een bericht aan Systemen.
4. Zet je naam en foto in je profiel, dan weten collega's wie je bent.`],
  [6, 'Onze vaste overleggen', 'Beginnen', 2, 58, 2, `## Elke week
- **Maandag 9.00 uur:** weekstart, een kwartier. Wat is er druk en wie heeft hulp nodig?
- **Donderdag 15.00 uur:** planning voor volgende week.

## Elke maand
- **Eerste dinsdag:** teamoverleg van een uur. Zet je punten vooraf op de lijst.`],
  [7, 'Verlof aanvragen', 'Regelen', 4, 41, 4, `## Stappen
1. Kijk in de planning of er die dag genoeg collega's zijn.
2. Vraag je verlof aan in het personeelssysteem.
3. Je krijgt binnen drie werkdagen antwoord.

## Let op
- Wil je langer dan twee weken weg? Bespreek het dan minstens twee maanden vooraf.`],
  [8, 'Een onkostendeclaratie indienen', 'Regelen', 4, 203, 4, `## Stappen
1. Maak een foto van het bonnetje.
2. Vul het declaratieformulier in en voeg de foto toe.
3. Dien het in vóór de laatste werkdag van de maand.

## Let op
- Alles boven de 50 euro overleg je vooraf.`],
  [9, 'Een afspraak verzetten', 'Planning', 2, null, 7, `Voor als een klant of collega niet kan op het afgesproken moment.

## Stappen
1. Zoek de afspraak op en klik op **Verzetten**.
2. Kies samen met de klant een nieuw moment.
3. Schrijf erbij waarom de afspraak is verzet.

## Let op
- [NAVRAGEN: hoe vaak mag een klant een afspraak verzetten?]`]
];

const TOPICS = [
  // name, note, contact, backup
  ['Planning en afspraken', 'Weekplanning, wijzigingen en vrije plekken', 2, 5],
  ['Spoedmeldingen', 'Altijd bellen, niet mailen', 5, 2],
  ['Klachten', 'Leest ook mee met lastige mails', 1, null],
  ['Laptop, accounts en toegang', 'Alles waar je niet in kunt', 3, null],
  ['Verlof en ziekte', '', 4, 5],
  ['Declaraties en facturen', '', 4, null],
  ['Offertes en kortingen', '', null, null]
];

const TASKS = [
  // phase, title, detail, page, helper (null: the buddy)
  ['dag', 'Maak kennis met je begeleider', 'Spreek ook af wanneer jullie elkaar deze week zien.', null, null],
  ['dag', 'Zet je laptop en accounts klaar', '', 5, 3],
  ['dag', 'Loop een rondje langs het team', 'Vraag iedereen waarvoor je bij diegene moet zijn.', null, null],
  ['dag', 'Zet de vaste overleggen in je agenda', '', 6, null],
  ['week', 'Luister een ochtend mee met klantgesprekken', 'Schrijf op wat je niet begrijpt en zet het bij Vragen.', null, null],
  ['week', 'Neem zelf je eerste klantvraag aan', 'Je begeleider luistert mee.', 1, null],
  ['week', 'Schrijf een klantmail en laat iemand meelezen', '', 2, null],
  ['week', 'Bekijk hoe de weekplanning wordt gemaakt', 'Schuif donderdag aan bij planning.', 3, 2],
  ['week', 'Lees wat je doet bij spoed', '', 4, 5],
  ['maand', 'Werk een hele dag zelfstandig', '', null, null],
  ['maand', 'Verbeter één pagina die niet duidelijk was', 'Jij ziet nu nog wat wij niet meer zien.', null, null],
  ['maand', 'Schrijf één nieuwe pagina', 'Kies een vraag die nog openstaat.', null, null],
  ['maand', 'Bespreek je eerste maand', 'Wat ging goed, wat miste je?', null, 5]
];

const DONE = { 6: 5, 7: 11 }; // person: how many tasks

const QUESTIONS = [
  // text, asked by, days ago, about page, also wondered by, answer, answered by page, answered by
  ['Wie mag een korting goedkeuren?', 6, 1, null, [7, 1], null, null, null],
  ['Wat betekent de status "Geparkeerd" in de planning?', 7, 9, null, [6], null, null, null],
  ['Geldt de grens van 50 euro ook voor treinkaartjes?', 7, 6, 8, [], null, null, null],
  ['Hoe vraag ik een vrije dag aan?', 6, 3, null, [], null, 7, 4],
  ['Waar staan de oude offertes?', 7, 15, null, [], 'In de map Archief, per jaar. Vraag Systemen om toegang als je de map niet ziet.', null, 3]
];

export function seed(db) {
  const ago = (days) => new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
  const insert = (table, columns) => {
    const statement = db.prepare(`INSERT INTO ${table} (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`);
    return (...values) => Number(statement.run(...values).lastInsertRowid);
  };

  const person = insert('people', ['id', 'name', 'role', 'started_at', 'buddy_id']);
  for (const [id, name, role, days, buddy] of PEOPLE) person(id, name, role, ago(days), buddy);

  const page = insert('pages', ['id', 'title', 'category', 'body', 'owner_id', 'updated_by', 'updated_at', 'checked_at']);
  for (const [id, title, category, owner, checked, author, body] of PAGES) {
    page(id, title, category, body, owner, author, ago(checked ?? 2), checked === null ? null : ago(checked));
  }

  const topic = insert('topics', ['name', 'note', 'person_id', 'backup_id']);
  for (const row of TOPICS) topic(...row);

  const task = insert('tasks', ['phase', 'title', 'detail', 'page_id', 'helper_id']);
  const tasks = TASKS.map((row) => task(...row));
  const done = insert('task_done', ['task_id', 'person_id', 'done_at']);
  for (const [id, count] of Object.entries(DONE)) for (const taskId of tasks.slice(0, count)) done(taskId, Number(id), ago(1));

  const question = insert('questions', ['text', 'asked_by', 'asked_at', 'about_page_id', 'answer', 'answer_page_id', 'answered_by', 'answered_at']);
  const same = insert('same_question', ['question_id', 'person_id']);
  for (const [text, askedBy, days, about, others, answer, answerPage, answeredBy] of QUESTIONS) {
    const id = question(text, askedBy, ago(days), about, answer, answerPage, answeredBy, answeredBy && ago(days - 1));
    for (const other of others) same(id, other);
  }
}
