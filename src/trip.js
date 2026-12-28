// What someone has arranged before a visit. The server only knows the ids.
export const CHECKS = [
  { id: 'kaart', title: 'Ik heb de locatiekaart gelezen', detail: 'Hij staat op deze pagina.' },
  { id: 'probleem', title: 'Ik weet wat er speelt en wat al is geprobeerd', detail: 'Vraag het na bij planning.' },
  { id: 'toegang', title: 'Ik kan inloggen op de systemen die ik nodig heb', detail: 'Probeer het op kantoor, niet pas als je er bent.' },
  { id: 'contact', title: 'De contactpersoon weet dat ik kom', detail: '' }
];

// The standby counts as well: without a yes nobody is ready to go.
export const leftToDo = (trip) => CHECKS.length - trip.ready.length + (trip.standbySays === 'ja' ? 0 : 1);

export const placeOf = (page) => page?.title.replace(/^Locatiekaart:\s*/i, '') ?? 'een locatie';

// The start of a new card. What is still unknown is marked, so the page asks for it until someone fills it in.
export const EMPTY_CARD = `## Ontvangst
- **Contactpersoon:** [NAVRAGEN: wie ontvangt je?]
- **Binnenkomen:** [NAVRAGEN: waar meld je je?]

## Wat er staat
- [NAVRAGEN: welke systemen staan hier, en waar?]

## Let op
- Wachtwoorden en codes staan nooit op een locatiekaart.`;
