# Wegwijs

Eén plek waar een nieuwe collega alles vindt om te beginnen.

- **Vandaag**: wat er op je wacht, en hoe het team ervoor staat.
- **Ik ga op pad**: kies een locatie en zie wie je ontvangt, wat er staat en wat je nog moet regelen. Een ervaren
  collega belooft de telefoon op te nemen. Na afloop vraagt Wegwijs of de locatiekaart klopte.
- **Startplan**: wat je doet op je eerste dag, in je eerste week en in je eerste maand.
- **Uitleg**: korte pagina's met stappen. Elke pagina heeft iemand die hem bijhoudt. Na drie maanden vraagt
  Wegwijs of alles nog klopt. Wijzigt iemand anders de pagina, dan leest die persoon het eerst na.
- **Wie doet wat**: bij wie je moet zijn, en wie het weet als die collega er niet is.
- **Vragen**: wat nog nergens is uitgelegd. Van een vraag maak je met een paar klikken een pagina.

## Starten

Dubbelklik op `Start Wegwijs.cmd`. Je browser opent vanzelf op <http://localhost:4300>.
Wegwijs draait zolang het zwarte venster open blijft. Je hebt [Node.js](https://nodejs.org) 24 of nieuwer nodig.

## Zo laat je het zien, in vijf minuten

Vertel eerst in één minuut hoe een eerste werkdag of een eerste bezoek aan een locatie nu gaat.

1. Kijk als **Noor**, die vier dagen geleden begon en voor het eerst naar een locatie gaat. Klik op **Ik ga op
   pad**, kies vestiging Noord en zet het bezoek klaar. Kijk even als **Samir** en klik op **Ja, ik neem op**.
2. Kijk weer als **Noor**: er is iemand die opneemt, en de locatiekaart staat klaar. Zoek daarna op
   `parkeerplaats`. Daar is niets over geschreven, dus je maakt er een vraag van.
3. Kijk als **Samir** en maak uitleg van de vraag "Wie beslist of een systeem overdag uit mag?". Kies Willem om
   die bij te houden.
4. Kijk als **Willem**. De pagina wacht op controle. Klik op **Ja, dit klopt**.
5. Kijk weer als **Noor**. Bij Vragen staat nu waar het antwoord te vinden is.

Klik daarna linksonder op **Demo opnieuw beginnen**. Dan staat alles weer zoals het was.

## AI

Wegwijs stuurt niets naar een AI-dienst. Bij het schrijven van een pagina maakt het van losse notities een
opdracht die je kopieert naar het hulpmiddel dat je op je werk mag gebruiken. Die opdracht vraagt om niets te
verzinnen: wat ontbreekt, wordt gemarkeerd als "nog navragen".

## Voordat er echte gegevens in gaan

Dit is een eerste versie met een verzonnen team. Je kiest zelf wie je bent, dus iedereen kan zich voordoen als
een ander. Voor echt gebruik zijn nog nodig:

- inloggen, het liefst met het account van het werk
- collega's toevoegen en aanpassen, met een telefoonnummer om je achterwacht te bellen
- een afspraak over wie mag zien waar collega's zijn. Een afgerond bezoek wordt meteen verwijderd
- een plek om te draaien die het bedrijf goedkeurt, met back-ups
- afspraken over wat er op een locatiekaart mag staan. Wachtwoorden en toegangscodes horen er nooit op
- de knop **Demo opnieuw beginnen** weghalen

## De demo delen

Standaard is Wegwijs alleen te openen op de computer waarop het draait. Wil je anderen laten rondklikken, dan
is een wachtwoord verplicht: zonder start Wegwijs niet op een adres waar anderen bij kunnen.

| Instelling      | Standaard   | Waarvoor                                                              |
|-----------------|-------------|-----------------------------------------------------------------------|
| `DEMO_PASSWORD` | geen        | Het wachtwoord dat iedereen met de link nodig heeft, minstens 8 tekens |
| `HOST`          | `127.0.0.1` | `0.0.0.0` om anderen toe te laten                                     |
| `PORT`          | `4300`      | De poort                                                              |
| `DATA_DIR`      | `data`      | De map met de database                                                |
| `TRUST_PROXY`   | privénetwerk | Servers die het adres van de bezoeker mogen doorgeven                 |

Iedereen werkt in dezelfde demo en ziet elkaars wijzigingen. Zet er HTTPS voor. Een ander wachtwoord instellen
meldt iedereen af.

## Techniek

Vue 3 en Vite, Express en de SQLite die in Node.js zit. Alles staat in `data/wegwijs.db`.
`npm test` draait de tests, `npm run build` bouwt de schermen opnieuw na een wijziging.
