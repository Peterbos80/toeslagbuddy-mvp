# Beveiliging en privacy

Stand 30 december 2026. Deze map is openbaar. Een open zwakke plek beschrijven we hier daarom nooit; die herstellen we eerst en melden we aan de eigenaar.

| Onderwerp | Hoe geregeld | Bewijs |
|---|---|---|
| Geheimen | alleen in GitHub en Supabase | controle bij elke wijziging |
| Rechten | elke tabel afgeschermd, beheer met tweede stap | `test/db/rechten.test.js` |
| Tekst van buiten | telt als informatie, nooit als opdracht aan een agent | `test/agents*.test.js` |
| Openbare logs | geen adressen, aantallen of inhoud; cijfers alleen versleuteld | `test/bezoek-ophalen.test.js` |
| Mail | alleen met toestemming of uitnodiging, opbouwend van 5 naar 30 per dag, terug naar 5 als meer dan 1 op de 20 niet aankomt | `test/db/post.test.js` |
| Noodstop | de eigenaar stopt alles of alleen de mail; agents kunnen hem niet openen | zelfde test |
| Cliëntgegevens | blijven op de computer van het kantoor | browsertest controleert elk verzoek |
| Taalmodel | alleen de eigen toelichting, na toestemming en afgeschermd | `test/briefbuddy*.test.js` |
| Code | wekelijks en bij elke wijziging gescand | CodeQL |
| Datalek | stappenplan klaar | [procedure](../datalekprocedure.md) |

## Wat een buitenstaander nog moet doen

- Een onafhankelijke beveiligingstest, vóór er betaald wordt.
- Een jurist die voorwaarden, privacytekst en mailbeleid leest, vóór er betaald wordt.

Beide kosten geld en vragen dus eerst een ja van de eigenaar.
