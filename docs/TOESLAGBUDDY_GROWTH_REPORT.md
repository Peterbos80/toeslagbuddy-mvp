# Eindrapport commerciële groei

> **Bijgewerkt op 30 december 2026:** de eigenaar heeft de publicatie goedgekeurd. Alles staat live; 13 van 13 controles op de echte site slagen.
> Er is nog geen deelnemer, klant of omzet.

30 december 2026. Hoort bij de [commerciële backlog](TOESLAGBUDDY_COMMERCIAL_BACKLOG.md), de
[groeistrategie](TOESLAGBUDDY_GROWTH_STRATEGY.md) en het [risicoregister](TOESLAGBUDDY_COMMERCIAL_RISK_REGISTER.md).

**In het kort.** Er is nu een duidelijk aanbod voor hulpverleners dat ze zelf kunnen proberen, met een pilot die een conclusie oplevert. De
startpagina heeft één belofte en twee ingangen. **Er is nog geen betalende klant, geen pilot en geen bewijs dat iemand wil betalen.** De fase is
‘commercieel voorbereid’.

## 1. Uitgangssituatie

De site werkte goed voor consumenten. Voor organisaties was er een controle per cliënt, een aanmeldformulier en een prijsaanname van € 79 per
maand zonder onderbouwing. Vier partnerlinks waren actief. Per product staat het niveau in de [groeistrategie](TOESLAGBUDDY_GROWTH_STRATEGY.md).

## 2. Belangrijkste inzichten uit de markt

1. Toeslagen aanvragen hoort bij de taak van een bewindvoerder, en een rechter kan een gemiste toeslag laten vergoeden.
2. Complete software kost € 25 tot € 100 per maand. Een losse controle kan dus maar weinig kosten.
3. Met alleen kleine kantoren zijn 167 klanten nodig voor € 20.000 per jaar. Een licentie voor een leverancier is kansrijker, maar onbewezen.

## 3. Concurrentie

Zie het [marktonderzoek](TOESLAGBUDDY_MARKET_RESEARCH.md), met prijzen en links. Op de gelezen pagina's van WARDN, Aigor en Fineaid staat niets over
toeslagen. Dat bewijst niet dat hun software er niets mee doet. Fiscale software kan toeslaggegevens wel ophalen.

## 4. Gekozen doelgroepen

Bewindvoerders en budgetcoaches voor terugkerend geld. Consumenten met toeslagen of een moeilijke brief voor bereik en vertrouwen. Eén gesprek
met een softwareleverancier als toets.

## 5 en 6. Verdienmodel en prijs

Pilot gratis. Daarna als hypothese € 10 per maand voor een kantoor en € 25 voor een team. Betaald aanbieden kan pas na inschrijving bij de KvK;
dat besluit is aan de eigenaar. Twaalf ideeën zijn beoordeeld: twee toetsen, één loopt, drie niet doen, de rest wacht op vraag. Zie het
[verdienmodel](TOESLAGBUDDY_REVENUE_MODEL.md).

## 7. Uitgevoerde batches

| Batch | Onderwerp | Klaar | Wacht |
|---|---|---|---|
| 0 | Commerciële nulmeting | 1 van 1 | – |
| 1 | Markt- en concurrentieonderzoek | 1 van 1 | – |
| 2 | Verdienmodel en prijzen | 1 van 2 | GRO-04 |
| 3 | Propositie hulpverleners | 4 van 4 | – |
| 4 | Landingspagina en pilot | 3 van 4 | GRO-12 |
| 5 | ToeslagenRadar | 2 van 2 | – |
| 6 | BriefBuddy | 1 van 2 | GRO-16 |
| 7 | Startpagina en navigatie | 2 van 2 | – |
| 8 | Partnerlinks en vervolgstappen | 1 van 3 | GRO-20, GRO-21 |
| 9 | Vindbaarheid | 2 van 3 | GRO-24 |
| 10 | Meten | 3 van 4 | GRO-28 |
| 11 | Agents | 2 van 2 | – |
| 12 | Andere verdienmodellen | 1 van 2 | GRO-32 |
| 13 | Eindcontrole | 4 van 4 | – |

## 8. Aangepaste bestanden

| Bestand | Wat |
|---|---|
| `agents/rapport.js` | gewijzigd |
| `agents/taken/verkoop.js` | gewijzigd |
| `build.js` | gewijzigd |
| `data/agents/concurrenten.json` | gewijzigd |
| `data/agents/experimenten.json` | gewijzigd |
| `data/agents/functies.json` | gewijzigd |
| `data/agents/segmenten.json` | gewijzigd |
| `data/foto-opdrachten.json` | gewijzigd |
| `data/monitor.json` | gewijzigd |
| `public/js/beeld.js` | gewijzigd |
| `public/js/mijn-buddy.js` | gewijzigd |
| `public/js/pro-app.js` | gewijzigd |
| `public/js/site.js` | gewijzigd |
| `public/js/snelcheck.js` | gewijzigd |
| `scripts/backlog-groei.js` | nieuw |
| `scripts/seo-controle.js` | gewijzigd |
| `src/calc/pro.js` | gewijzigd |
| `src/calc/xlsx.js` | nieuw |
| `src/i18n/en.js` | gewijzigd |
| `src/i18n/nl.js` | gewijzigd |
| `src/site/css/hulpverleners.css` | gewijzigd |
| `src/site/css/thuis.css` | gewijzigd |
| `src/site/hulpmiddelen.js` | gewijzigd |
| `src/site/hulpverleners.js` | gewijzigd |
| `src/site/juridisch-en.js` | gewijzigd |
| `src/site/juridisch.js` | gewijzigd |
| `src/site/ontwerp.css` | gewijzigd |
| `src/site/pages.js` | gewijzigd |
| `src/site/radar-pages.js` | gewijzigd |
| `src/site/stappen.js` | gewijzigd |
| `src/site/thuis.js` | gewijzigd |
| `test/agents-commercieel.test.js` | gewijzigd |
| `test/backlog.test.js` | gewijzigd |
| `test/csv-privacy.test.js` | gewijzigd |
| `test/e2e/brief-soorten.e2e.js` | gewijzigd |
| `test/e2e/helpers.js` | gewijzigd |
| `test/e2e/radar.e2e.js` | gewijzigd |
| `test/e2e/site.e2e.js` | gewijzigd |
| `test/fixtures/lijst/export.xlsx` | nieuw |
| `test/fixtures/lijst/zonder-inkomen.xlsx` | nieuw |
| `test/lijst-excel.test.js` | nieuw |
| `test/meetplan.test.js` | gewijzigd |
| `test/seo-regels.test.js` | gewijzigd |

Er is geen pagina, functie of afbeelding verdwenen: alle 864 bestanden van de vorige versie zitten in de nieuwe.

## 9. Nieuwe routes

| Voor wie | Route |
|---|---|
| Hulpverlener | startpagina of menu, hele lijst kiezen (Excel), actielijst, pilot, evaluatie |
| Hulpverlener die eerst wil kijken | één klik naar een voorbeeld met zes verzonnen cliënten |
| Bewindvoerder via Google | uitleg over de taak, controle, hulp van de gemeente |
| Consument | drie vragen op de startpagina, verder in de ToeslagenRadar, officiële aanvraag, Mijn Buddy |
| Brief gekregen | BriefBuddy, wat moet je doen, antwoord maken |

## 10. Testresultaten

| Test | Uitslag |
|---|---|
| Gewone tests (`node --test test/*.test.js`) | 734 geslaagd, 0 fout |
| Database en agents op een nagebootste database (`test/db`) | 77 geslaagd, 0 fout |
| Browsertests, alle 37 bestanden (Chromium) | 194 geslaagd, 0 fout |
| Safari en Firefox (WebKit en Firefox op GitHub) | alle 8 delen geslaagd; één keer haperde een klik van de testrobot in een net gestarte Firefox, daarna niet meer |
| Gewone tests met de datum op 2 januari 2027 | 734 geslaagd, 0 fout |
| Verdwenen pagina's, bestanden of afbeeldingen | geen: 864 bestanden vergeleken |
| Vorige opdracht op de echte site | live, 8 van 8 controles goed |


**Bij het testen gevonden en hersteld:**

- Zonder inkomen in de lijst leek elke cliënt geld te missen.
- Excel maakte van de leeftijden 4/9 een datum.
- De startknop had de Radar kunnen laten denken dat iemand geen kinderen heeft.
- Een klik op de foto bij hulpverleners werd geteld, terwijl de privacyverklaring zei van niet.
- Een toevallige lettercode in een nieuwslink hield de publicatie van de hele site tegen.
- Een klik op Gedaan in Mijn Buddy ging verloren als je net een naam had getypt.
- Wie in een veld tikte en meteen doorscrolde, sprong terug.

**Niet getest:** een echte export uit software voor bewindvoerders, echte deelnemers, en de nieuwe agents op de server.

## 11. Openstaande risico's

Tien risico's staan in het [register](TOESLAGBUDDY_COMMERCIAL_RISK_REGISTER.md). De grootste: niemand wil betalen, leveranciers bouwen het zelf in, en
er is nog geen organisatie die meedoet. De bezoekcijfers komen sinds 30 december 2026 weer binnen.

## 12. KPI's

Zie het [meetplan](TOESLAGBUDDY_GROWTH_METRICS.md). Nieuw is dat we zien of een hulpverlener de controle, het voorbeeld of de actielijst gebruikt.

## 13 en 14. Werkelijke validatie en omzet

| Stap | Stand |
|---|---|
| Commercieel voorbereid | ja |
| Marktinteresse aangetoond | nee |
| Pilotgebruik gerealiseerd | nee |
| Betalingsbereidheid aangetoond | nee |
| Eerste omzet | niet aangetoond |
| Terugkerende omzet | nee |
| Schaalbaarheid aangetoond | nee |

## 15. Aannames die nog niet bewezen zijn

- Een kantoor vindt met de controle iets wat het nog niet wist.
- Een kantoor wil er € 10 per maand voor betalen.
- Een leverancier wil de controle inbouwen.
- De nieuwe startpagina laat meer mensen beginnen.
- De pagina over bewindvoerders wordt gevonden.

## 16. Volgende acties

1. Gedaan op 30 december 2026: nieuwe sleutel van Supabase; nieuwste versie staat op de server.
2. Eigenaar: tien kantoren bellen; lijst, script en mail zijn klaar.
3. Automatisch: na zes weken de startpagina en de pagina voor hulpverleners beoordelen (twee experimenten staan klaar bij de agents).
4. Bij drie deelnemers die een bedrag noemen: besluit over de KvK.

## Scores

Van 1 tot 10. Een 10 vraagt om bewijs van echte klanten. Dat is er niet.

| Onderdeel | Score | Waarom |
|---|---|---|
| Propositie voor organisaties | 7 | duidelijk, met bron en voorbeeld; nog door niemand bevestigd |
| Verkoopbaarheid aan organisaties | 3 | geen deelnemer, geen referentie, geen KvK, lage prijs |
| Propositie voor consumenten | 8 | één belofte, twee ingangen, gratis |
| ToeslagenRadar | 8 | getest tegen officiële bedragen; effect van de nieuwe start nog niet gemeten |
| BriefBuddy | 7 | werkt; nieuwste afscherming nog niet op de server, gratis concurrent aanwezig |
| Kans op inkomsten uit partnerlinks | 4 | vier actief, geen verkoop aangetoond, belangrijke partners ontbreken |
| Kans om gevonden te worden | 7 | technisch op orde en brede inhoud; jonge site met weinig verwijzingen |
| Conversie | 5 | routes kloppen, maar er is nog geen meting die het bewijst |
| Verdienmodel | 4 | keuze is helder, geen enkel onderdeel bewezen |
| Schaalbaarheid | 6 | draait vrijwel zonder kosten; verkoop aan organisaties vraagt nog mensenwerk |
