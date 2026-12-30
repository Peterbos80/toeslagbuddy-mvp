# Verwerkersrol: verklaring (nu) en model-verwerkersovereenkomst (later)

*Versie 29-09-2026. Geen juridisch advies: laat deel B door een jurist opstellen of toetsen voordat je het gebruikt.*

## Deel A — Verklaring: ToeslagBuddy is geen verwerker voor cliëntgegevens (huidige situatie)

Te sturen aan een kantoor dat om een verwerkersovereenkomst vraagt (op briefpapier, ondertekend, als PDF).

> **Verklaring over de verwerking van cliëntgegevens in ToeslagBuddy Pro**
>
> [Naam onderneming], handelend onder de naam ToeslagBuddy, gevestigd in [plaats], KvK [nummer] ("ToeslagBuddy"), verklaart het volgende over de dienst ToeslagBuddy Pro, versie van [datum]:
>
> 1. De controle van cliëntgegevens vindt volledig plaats in de browser op de computer van de gebruiker. Het cliëntbestand (CSV) en de uitkomsten per cliënt worden niet naar ToeslagBuddy of naar derden verstuurd, en niet door ToeslagBuddy opgeslagen.
> 2. ToeslagBuddy ontvangt per controle uitsluitend geaggregeerde tellingen op organisatieniveau: een bandbreedte voor het aantal cliënten (1–9, 10–49, 50–199, 200+), het aantal signalen per soort (waarbij aantallen onder de 5 niet exact worden opgeslagen), bedragen alleen bij 10 of meer cliënten en afgerond op € 500, de versie van de rekenregels en de datum. Deze tellingen bevatten geen cliëntnummers, namen, BSN's of bedragen per cliënt.
> 3. ToeslagBuddy verwerkt daarom geen persoonsgegevens van cliënten ten behoeve van [kantoor] en is voor die gegevens geen verwerker in de zin van art. 4 lid 8 en art. 28 AVG. Voor de accountgegevens van medewerkers van [kantoor] is ToeslagBuddy zelf verwerkingsverantwoordelijke (zie de privacyverklaring).
> 4. Wijzigt ToeslagBuddy de dienst zodanig dat cliëntgegevens op de server worden verwerkt, dan gebeurt dat pas nadat met [kantoor] een verwerkersovereenkomst is gesloten.
>
> [Plaats, datum, handtekening]

### Technische onderbouwing (bijlage bij de verklaring)

| Bewering | Hoe het technisch is geborgd | Controleerbaar via |
|---|---|---|
| CSV verlaat de browser niet | De rekenmotor (`src/calc/pro.js`) draait als JavaScript-module in de browser; het bestand wordt met de File API gelezen, niet geüpload | Netwerktabblad van de browser (F12): tijdens de controle geen verzoek met cliëntgegevens |
| Geen scripts van derden die kunnen meelezen | Strikte Content-Security-Policy op `/pro/*`: `script-src 'self'`, `connect-src 'self'` + het Supabase-project; geen advertenties/statistieken | Paginabron (meta-tag), automatische test `test/veiligheid.test.js` en `test/e2e/rainy.e2e.js` |
| Server accepteert geen cliëntgegevens | `controle_opslaan()` accepteert alleen een vast schema met getallen (geen vrije tekst), grenzen en bekende signaalsoorten | Migratie en databasetests (agent A, `supabase/`) |
| Geen BSN in de import | Kolommen `bsn`, `burgerservicenummer`, `naam`, `geboortedatum`, `adres`, `iban`, `email`, `telefoon` (ook deelnamen) worden weggelaten; cliëntnummers die de elfproef doorstaan worden geweigerd | `test/csv-privacy.test.js` |
| Export veilig in Excel | Formule-injectie geneutraliseerd | `test/csv-privacy.test.js` (R6) |

## Deel B — De overeenkomst voor het CRM (geldt sinds januari 2027)

In het CRM (`/crm/kantoor/`) bewaart een kantoor wél gegevens van cliënten. Daarom hoort er een verwerkersovereenkomst bij.

- **De tekst** staat op één plek: `src/calc/overeenkomst.js`. Dezelfde tekst staat op [/hulpverleners/overeenkomst/](https://www.toeslagbuddy.nl/hulpverleners/overeenkomst/), in het CRM en in het beheer. `test/overeenkomst.test.js` loopt alle verplichte punten van artikel 28 AVG na en bewaakt dat de tekst niet ongemerkt verandert.
- **De eigenaar tekent één keer** in [/beheer/](https://www.toeslagbuddy.nl/beheer/), bij 'Overeenkomst voor kantoren'. Hij kan het altijd intrekken; dan komen er geen nieuwe kantoren bij.
- **Elk kantoor tekent zelf, online.** De database bewaart welke tekst, wie, welke functie, welk e-mailadres en wanneer (`private.overeenkomsten`), en laat dat niet meer wijzigen. Artikel 28 lid 9 staat een elektronische overeenkomst toe.
- **Tekst wijzigen?** Verhoog `VERSIE` en zet de nieuwe afdruk in de test. Nieuwe kantoren wachten tot de eigenaar de nieuwe versie tekent. Bestaande kantoren houden hun eigen versie.

De tekst is geschreven langs artikel 28 AVG en is niet door een jurist nagekeken. De standaardbepalingen van de Europese Commissie (besluit 2021/915) zijn een alternatief; EUR-Lex was vanuit deze omgeving niet te lezen.
