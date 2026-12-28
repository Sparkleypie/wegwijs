import { CHECKS } from '../src/trip.js';

// A made up team, so there is something to show. Nobody here exists, and neither do the locations.

const PEOPLE = [
  // id, name, role, started this many days ago, buddy
  [1, 'Samir', 'Op locatie', 1400, null],
  [2, 'Lotte', 'Planning', 2100, null],
  [3, 'Daan', 'Netwerk', 900, null],
  [4, 'Priya', 'Toegang', 1700, null],
  [5, 'Willem', 'Teamleider', 3200, null],
  [6, 'Noor', 'Op locatie', 4, 1],
  [7, 'Jesse', 'Netwerk', 25, 3]
];

const PAGES = [
  // id, title, category, owner, last checked this many days ago (null: never), last changed by, body
  [1, 'Voor het eerst naar een locatie', 'Op locatie', 1, 20, 1, `Lees dit voordat je op pad gaat. Je gaat nooit onvoorbereid, en nooit zonder iemand die je kunt bellen.

## Voordat je gaat
1. Klik bij Vandaag op **Ik ga op pad** en kies de locatie en de dag.
2. Kies wie je **achterwacht** is. Die collega neemt de telefoon op zolang jij er bent.
3. Lees de locatiekaart. Daar staat wie je ontvangt, hoe je binnenkomt en welke systemen er staan.
4. Vraag bij planning wat er speelt en wat er al is geprobeerd.
5. Controleer op kantoor of je kunt inloggen op de systemen die je nodig hebt.

## Als je er bent
1. Meld je bij de contactpersoon en vraag wat er misgaat.
2. Kijk eerst en verander nog niets. Maak een foto van hoe je het aantreft.
3. Kom je er na een half uur niet uit? Bel je achterwacht.

## Let op
- Bellen hoort erbij, ook als je denkt dat je er bijna bent.
- Zet nooit iets uit zonder overleg.`],
  [2, 'Locatiekaart: vestiging Noord', 'Op locatie', 1, 71, 1, `Deze vestiging is verzonnen. Zo kan de kaart van een echte locatie eruitzien.

## Ontvangst
- **Contactpersoon:** de receptie. Bel een dag van tevoren dat je komt.
- **Binnenkomen:** aan de voorkant. Iemand van de receptie loopt mee naar de technische ruimte.

## Wat er staat
- Twee servers en de netwerkkast, in de technische ruimte op de begane grond.
- Twaalf werkplekken en twee printers, op de eerste verdieping.

## Let op
- In de technische ruimte heb je geen bereik. Bel je achterwacht vanaf de gang.
- Op vrijdagmiddag is de receptie dicht.
- Wachtwoorden en codes staan nooit op een locatiekaart. Die vraag je aan Priya.`],
  [3, 'Een wijziging aan een systeem voorbereiden', 'Systemen', 3, 128, 3, `Voor alles wat je aan een werkend systeem verandert, ook als het klein lijkt.

## Stappen
1. Schrijf op wat je gaat veranderen en waarom.
2. Bedenk wat er mis kan gaan en hoe je alles terugzet.
3. Laat een collega meelezen.
4. Spreek met planning een rustig moment af en vertel de gebruikers wanneer het is.
5. Test na afloop of alles werkt en schrijf op wat je hebt gedaan.

## Let op
- Controleer voordat je begint of er een back-up van vandaag is.
- Op vrijdag veranderen we alleen iets als het niet kan wachten.`],
  [4, 'Wat doe je bij een storing?', 'Systemen', 5, 33, 5, `Het is een storing als iemand nu niet verder kan werken. Al het andere kan in de gewone planning.

## Stappen
1. Vraag door: wat werkt er niet, sinds wanneer, en bij hoeveel mensen?
2. Kunnen meer mensen niet werken? Bel meteen de collega die over storingen gaat. Mail niet.
3. Kijk wat er als laatste is veranderd. Daar zit vaak de oorzaak.
4. Schrijf op wat je probeert, ook als het niet helpt.
5. Laat binnen een half uur weten hoe het ervoor staat, ook als het nog niet is opgelost.`],
  [5, 'Je laptop en accounts op orde', 'Beginnen', 4, 12, 4, `Dit doe je op je eerste ochtend. Het duurt ongeveer een uur.

## Stappen
1. Log in met de gegevens uit je welkomstbrief en kies een eigen wachtwoord.
2. Zet de extra beveiliging op je telefoon aan.
3. Open je mail, SharePoint en de planning. Werkt er iets niet, stuur dan een bericht aan Priya.
4. Zet het nummer van je begeleider in je telefoon.`],
  [6, 'Wat staat waar op SharePoint?', 'Beginnen', 2, 58, 2, `Op SharePoint staat veel, maar niet alles is nog actueel. Begin daarom bij deze lijst.

## Waar je wat vindt
- **Handleidingen:** in de map Systemen, met een eigen map per systeem.
- **Wie gaat waarheen:** in de map Planning.
- **Formulieren:** in de map Regelen.
- **Oude documenten:** in de map Archief. Gebruik die alleen om iets terug te zoeken.

## Let op
- Vind je twee versies? Kijk bij **Wie doet wat** wie erover gaat en vraag welke klopt.
- Bewaar niets alleen op je eigen laptop. Dan kan niemand anders het vinden.`],
  [7, 'Verlof aanvragen', 'Regelen', 2, 41, 2, `## Stappen
1. Kijk in de planning of er die dag genoeg collega's zijn.
2. Vraag je verlof aan in het personeelssysteem.
3. Je krijgt binnen drie werkdagen antwoord.

## Let op
- Wil je langer dan twee weken weg? Bespreek het dan minstens twee maanden vooraf.`],
  [8, 'Toegang tot een systeem aanvragen', 'Regelen', 4, 203, 4, `Doe dit op tijd, zodat je niet op locatie staat en nergens in kunt.

## Stappen
1. Schrijf op voor welk systeem het is en wat je er moet kunnen doen.
2. Vraag de teamleider om akkoord.
3. Stuur je aanvraag naar Priya. Reken op twee werkdagen.
4. Log in en kijk of alles het doet.

## Let op
- Gebruik nooit het account van een collega, ook niet voor even.`],
  [9, 'Een bezoek afronden', 'Op locatie', 2, null, 7, `Neem hier een kwartier voor. Dan weet de volgende collega wat jij hebt gedaan.

## Stappen
1. Laat de contactpersoon zelf proberen of alles werkt.
2. Schrijf op wat je aantrof, wat je hebt gedaan en wat er nog moet gebeuren.
3. Werk de locatiekaart bij als er iets is veranderd.
4. Laat planning weten dat je klaar bent.

## Let op
- [NAVRAGEN: waar bewaren we de foto's van een locatie?]`],
  [10, 'Locatiekaart: magazijn Oost', 'Op locatie', 3, 140, 3, `Dit magazijn is verzonnen. Zo kan de kaart van een echte locatie eruitzien.

## Ontvangst
- **Contactpersoon:** de teamleider van het magazijn. Vraag ernaar bij de balie.
- **Binnenkomen:** via de personeelsingang aan de achterkant. Neem je pas mee.

## Wat er staat
- De netwerkkast, in het kantoor boven de laadruimte.
- Acht scanners en een labelprinter, op de werkvloer.

## Let op
- Draag op de werkvloer een hesje en veiligheidsschoenen.
- Tussen 6.00 en 9.00 uur wordt er geladen. Zet het netwerk dan nooit uit.`]
];

const TOPICS = [
  // name, note, contact, backup
  ['Werken op locatie', 'Sta je ergens vast? Bel gerust', 1, 3],
  ['Planning van bezoeken', 'Wie gaat waarheen, en wanneer', 2, 5],
  ['Storingen', 'Altijd bellen, niet mailen', 5, 3],
  ['Servers en netwerk', '', 3, null],
  ['Laptop, accounts en toegang', 'Alles waar je niet in kunt', 4, null],
  ['Verlof en ziekte', '', 2, 5],
  ['De mappen op SharePoint', 'Wat waar hoort en wat weg mag', null, null]
];

const TASKS = [
  // phase, title, detail, page, helper (null: the buddy)
  ['dag', 'Maak kennis met je begeleider', 'Spreek ook af wanneer jullie elkaar deze week zien.', null, null],
  ['dag', 'Zet je laptop en accounts klaar', '', 5, 4],
  ['dag', 'Loop een rondje langs het team', 'Vraag iedereen waarvoor je bij diegene moet zijn.', null, null],
  ['dag', 'Ontdek wat waar staat op SharePoint', '', 6, 2],
  ['week', 'Loop een dag mee op locatie', 'Kijk alleen mee. Schrijf op wat je niet begrijpt en zet het bij Vragen.', null, null],
  ['week', 'Bereid je eerste eigen bezoek voor', 'Klik op "Ik ga op pad" en loop het lijstje samen met je begeleider door.', 1, null],
  ['week', 'Vraag toegang aan tot de systemen die je nodig hebt', '', 8, 4],
  ['week', 'Lees wat je doet bij een storing', '', 4, 5],
  ['week', 'Kijk mee bij een wijziging', 'Vraag vooral hoe alles terug te zetten is.', 3, 3],
  ['maand', 'Ga zelf op pad, met een achterwacht', 'Je begeleider neemt de telefoon op zolang jij er bent.', 9, null],
  ['maand', 'Verbeter één pagina die niet duidelijk was', 'Jij ziet nu nog wat wij niet meer zien.', null, null],
  ['maand', 'Schrijf één nieuwe pagina', 'Kies een vraag die nog openstaat.', null, null],
  ['maand', 'Bespreek je eerste maand', 'Wat ging goed, wat miste je?', null, 5]
];

const DONE = { 6: 5, 7: 11 }; // person: how many tasks

const QUESTIONS = [
  // text, asked by, days ago, about page, also wondered by, answer, answered by page, answered by
  ['Wie beslist of een systeem overdag uit mag?', 6, 1, null, [7, 1], null, null, null],
  ['Wat betekent de status "Geparkeerd" in de planning?', 7, 9, null, [6], null, null, null],
  ['Kan ik voor meer systemen tegelijk toegang vragen?', 7, 6, 8, [], null, null, null],
  ['Hoe kom ik binnen bij vestiging Noord?', 6, 3, null, [], null, 2, 1],
  ['Waar staan de oude handleidingen?', 7, 15, null, [], 'Op SharePoint, in de map Archief. Ze worden niet meer bijgewerkt, dus vraag mij even of het nog klopt.', null, 3]
];

// Jesse is on the road today, with everything arranged.
const TRIP = { person: 7, page: 10, standby: 3 };

export function seed(db) {
  const ago = (days) => new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
  const insert = (table, columns) => {
    const statement = db.prepare(`INSERT INTO ${table} (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`);
    return (...values) => Number(statement.run(...values).lastInsertRowid);
  };

  const person = insert('people', ['id', 'name', 'role', 'started_at', 'buddy_id']);
  for (const [id, name, role, days, buddy] of PEOPLE) person(id, name, role, ago(days), buddy);

  const page = insert('pages', ['id', 'title', 'category', 'body', 'owner_id', 'is_location', 'updated_by', 'updated_at', 'checked_at']);
  for (const [id, title, category, owner, checked, author, body] of PAGES) {
    page(id, title, category, body, owner, Number(title.startsWith('Locatiekaart:')), author, ago(checked ?? 2), checked === null ? null : ago(checked));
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

  const trip = insert('trips', ['person_id', 'page_id', 'day', 'standby_id', 'standby_says'])(TRIP.person, TRIP.page, new Date().toLocaleDateString('sv'), TRIP.standby, 'ja');
  const ready = insert('trip_ready', ['trip_id', 'item']);
  for (const { id } of CHECKS) ready(trip, id);
}
