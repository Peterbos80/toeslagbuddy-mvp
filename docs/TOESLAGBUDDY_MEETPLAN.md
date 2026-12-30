# Meetplan ToeslagBuddy

Wat we meten om de site te verbeteren, en wat we nooit meten. De cijfers zelf staan alleen in de afgeschermde
database, nooit in deze openbare repository. Bewaakt door `test/meetplan.test.js`.

| Vraag | Meting | Waar in de code |
|---|---|---|
| 1. Hoeveel mensen komen op de startpagina? | bekeken pagina `/` | `teller.js` |
| 2. Hoeveel beginnen de ToeslagenRadar? | `start-radar` | `radar-app.js` |
| 3. Hoeveel maken hem af, en zien ze iets nieuws? | `radar-klaar`, `radar-kans`; per stap `radar-stap-…` | `radar-app.js` |
| 4. Hoeveel gaan door naar de officiële aanvraag? | `naar-toeslagen`, `naar-belastingdienst`, `naar-svb`, `naar-duo`, `naar-uwv`, `naar-cak`, `naar-noodfonds`, `naar-rvo` | `teller.js` |
| 5. Hoeveel beginnen met BriefBuddy? | `briefbuddy-stap-begonnen`, `briefbuddy-foto-…` | `brief-uitleggen.js` |
| 6. Hoeveel brieven zijn uitgelegd of gemaakt? | `briefbuddy-<afzender>-<soort>`, `brief-gemaakt` | `brief-uitleggen.js`, `brief-maken.js` |
| 7. Wordt Mijn Buddy gebruikt? | `buddy-begonnen`, `buddy-afgevinkt`, `buddy-agenda` | `mijn-buddy.js` |
| 8. Komen mensen terug? | `buddy-terug`, `radar-terug`: alleen dat er al iets bewaard stond, niet wie. `radar-aangevuld`: iemand zette een andere check in het overzicht | `mijn-buddy.js`, `radar-app.js` |
| 9. Welke bespaarmogelijkheden werken? | `vergelijker-…`, `partner-…` | `site.js` |
| 10. Hoeveel organisaties melden zich? | `formulier-<soort>`, `code-gekopieerd`, `plugin-gedownload` | `formulier.js`, `site.js` |

Uitval zie je door de stappen naast elkaar te leggen (2 → 3 → 4 en 5 → 6). Fouten tellen als `fout-in-<bestand>`,
snelheid als `snelheid-goed`, `-matig` of `-slecht`.

## Wat we nooit meten

- Wat iemand typt, plakt, fotografeert of uitspreekt: geen inkomen, huur, BSN, naam, adres, gemeente of postcode.
- Wie iemand is: geen cookies, geen IP-adres, geen herkenning over dagen heen. ‘Terugkerende bezoekers’ is daarom
  een ondergrens: alleen wie zelf iets bewaarde, telt mee.
- Niets gaat naar advertentieplatforms.

De naam van een meting komt altijd uit een vaste lijst in de code. De test keurt elke naam af waarin invoer van een
bezoeker kan staan.

## Zo gebruiken we het

De agents lezen de cijfers elke dag en vergelijken weken (`agents/taken/inzichten.js`, `vindbaar.js`). Bij minder dan
ongeveer 30 begonnen bezoeken per week is een verschil toeval; dan trekken we geen conclusie. Een experiment loopt tot
de datum die vooraf is vastgelegd.
