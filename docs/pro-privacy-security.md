# Pro: privacy en beveiliging

Stand 30 december 2026. Geen juridisch advies. Laat dit nakijken voordat er iets betaald start. Technische zwakke plekken staan niet hier, omdat deze map openbaar is.

## Hoofdkeuze

**Cliëntgegevens blijven op de computer van het kantoor, ook bij de kwartaalronde.** Zolang dat zo is, hoeft een kantoor ons niet als verwerker te contracteren, en kan er bij ons niets lekken over een cliënt. Dit is ook de sterkste reden om ons te vertrouwen.

## Gecontroleerde feiten

| Onderwerp | Hoe het nu is | Bewijs |
|---|---|---|
| Dataminimalisatie | 16 velden, geen naam, BSN, adres of geboortedatum; zulke kolommen vallen weg | `src/calc/pro.js`, `test/csv-privacy.test.js` |
| Versturen | niets. De pagina mag alleen met de eigen site en onze database praten | Content-Security-Policy, `test/veiligheid.test.js` |
| Advertenties en meting | geen reclame; alleen tellen dát de controle is gebruikt | `test/monetization.test.js` |
| Organisaties gescheiden | elke tabel heeft Row Level Security; een lid ziet niets van een ander | `test/db/rechten.test.js`, `test/db/pro.test.js` |
| Beheer | lijst van beheerders, tweede stap verplicht | dezelfde tests |
| Logboek | niet te wijzigen, 365 dagen bewaard | dezelfde tests |
| Pseudoniem werken | ja: een eigen cliëntnummer is genoeg voor alle functies | in gebruik |

## Wat verandert er per stap?

| Stap | Gegevens bij ons | Verwerkersovereenkomst | DPIA |
|---|---|---|---|
| Kwartaalronde met een eigen bestand | geen | nee | het kantoor weegt dit zelf; [model](dpia-model.md) |
| OnView uitlezen via Excel op hun computer | geen | nee | idem |
| Account met team en betaling | gegevens van medewerkers | nee, wij zijn dan zelf verantwoordelijk | waarschijnlijk niet |
| Koppeling via onze server | inkomen en gezin van cliënten | **ja** | **ja** |

De toezichthouder noemt “grootschalige verwerkingen en/of stelselmatige monitoring van financiële gegevens” een geval waarin een DPIA verplicht is ([Staatscourant 2019, 64418](https://zoek.officielebekendmakingen.nl/stcrt-2019-64418.html)). Elk kwartaal de inkomens van duizenden mensen op een server controleren, past in die beschrijving. Daarom bouwen we dat niet.

## Regels voor de kwartaalronde

- Het rondebestand bevat cliëntnummer, uitkomst en de paar gegevens die nodig zijn om te vergelijken. Geen namen.
- Het kantoor kiest zelf waar het staat en hoe lang. Wij bewaren niets, ook niet in de browser.
- Doel: alleen vergelijken met de volgende ronde.
- Verwijderen: het bestand weggooien is genoeg.
- Een cliëntnummer blijft voor het kantoor een persoonsgegeven. We noemen het dus nooit “anoniem”.

## AI

Een taalmodel krijgt nooit een cliëntenlijst, een uitkomst of een rondebestand. In BriefBuddy gaat alleen de eigen toelichting naar het model, na toestemming en zonder naam of BSN.

## Hypotheses

Kantoren vinden “niets opslaan” belangrijker dan gemak. Toets dit in de pilot.

## Risico's

- Een kantoor zet het rondebestand op een gedeelde schijf. We zeggen in de uitleg waar het hoort: bij het dossier.
- Iemand stuurt ons per mail toch een lijst. Dan verwijderen we die en melden dat.
- `docs/dpia-model.md` noemt pagina's die niet meer bestaan. Bijwerken vóór de eerste pilot.

## Aanbevelingen

Test elke wijziging met verzonnen cliënten. Doe geen uitspraak over certificaten of “100% veilig”.

## Openstaande vragen

Welke vragen stelt een accountant of privacyfunctionaris van een kantoor in de praktijk?
