# Testrapport van de optimalisatie van 2027

_Gemaakt met `node scripts/backlog.js` uit `docs/optimalisatie/*.json`. Pas de lijsten aan, niet dit bestand._

Soorten: **automatisch** (draait bij elke publicatie), **lokaal** (met de hand of met een los script), **productie (alleen lezen)** en **extern** (bij een officiële bron of dienst nagekeken).

## Planning van de masterprompt

| Wat | Soort | Opdracht | Uitkomst | Toelichting |
|---|---|---|---|---|
| Gewone tests na de nieuwe startpagina en het menu | automatisch | `npm test (zonder test/db)` | geslaagd | 652 van 652 |
| Browsertests startpagina, menu en drie manieren | automatisch | `node --test test/e2e/site.e2e.js (gefilterd)` | geslaagd | 7 van 7, op 360 tot 1366 pixels breed |
| Volledige browsertest en databasetests op deze branch | automatisch | `npm run test:e2e` | niet uitgevoerd | Volgt bij PLAN-12a |

