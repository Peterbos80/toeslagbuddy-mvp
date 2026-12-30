# Technische audit

Stand 30 december 2026. Feiten, tenzij anders vermeld. Meer over de opbouw: [architectuur](../TOESLAGBUDDY_ARCHITECTURE.md) en [agents](../agents.md).

| Onderdeel | Hoe het werkt | Bewijs |
|---|---|---|
| Website | 149 pagina's in de sitemap, vooraf gebouwd, op GitHub Pages, zonder server | elke publicatie eerst door alle tests |
| Rekenmotor | JavaScript in de browser, dezelfde code voor bezoekers en hulpverleners | getoetst aan officiële tabellen van 2026 en 2027 |
| Database | Supabase in Frankfurt, elke tabel afgeschermd | 84 databasetests |
| Serverfuncties | zes: agents, beoordeling, bericht doorsturen, BriefBuddy-model, aanbiedingen zoeken, herinneringen | uitrol en rooktest op 30 december geslaagd |
| Automatisering | 25 werkstromen in GitHub Actions; de klok van de database start de agents elk uur | 65 van 66 runs van de agents geslaagd in 7 dagen |
| AI-model | Cloudflare Workers AI, gratis pakket, alleen in BriefBuddy | proef van 30 december geslaagd |
| Inloggen | code per e-mail, tweede stap verplicht voor beheer | databasetests |
| Betalen | niet aanwezig | – |
| Meten | eigen teller zonder personen, plus GoatCounter | komt elke dag binnen |
| Bewaken | dagelijkse controle van alle pagina's, uitvalmelding, kwaliteitscontrole | `techniek.*`-taken |
| Reservekopie | elke nacht, 14 dagen bewaard, herstel getest | `test/db/agents-zelfstandig.test.js` |
| Tests | 774 gewone, 84 database en 206 browser, allemaal geslaagd | 30 december |

## Gegevensstromen

| Van | Naar | Wat | Wat niet |
|---|---|---|---|
| bezoeker | eigen teller | pagina en vaste woorden | geen invoer, geen IP-adres bewaard |
| bezoeker | BriefBuddy-model | eigen toelichting, na toestemming, afgeschermd | geen brief, naam of BSN |
| bezoeker | Brevo | e-mailadres voor herinneringen, na bevestiging | geen situatie |
| hulpverlener | niemand | – | de cliëntenlijst blijft op de computer |
| organisatie | database | aanvraag via een formulier | geen gegevens van cliënten |
| redactie | postvak en database | bericht, antwoord en de openbare uitnodiging | geen namen van personen |

## Oordeel

De basis is goed genoeg om op te bouwen. Een nieuw raamwerk voor agents voegt niets toe: er is geen taak die nu mislukt door gebrek aan techniek. Zwakste plek: alles hangt aan twee gratis diensten, GitHub en Supabase. Daarvoor zijn er twee startpunten en een nachtelijke kopie.
