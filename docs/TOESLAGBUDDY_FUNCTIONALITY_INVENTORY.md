# Overzicht van alle functies

Gemaakt door `scripts/functies.js`; niet met de hand aanpassen. 29 functies.

Hoe zeker is het dat een functie werkt?

1. code aanwezig · 2. lokaal getest · 3. automatisch getest · 4. extern gekoppeld · 5. in productie actief · 6. in productie nagekeken

Alles met een automatische test staat vanzelf ook in productie: publiceren kan alleen als alle tests slagen. Niveau 6
geven we alleen als het op de echte site is bekeken, met datum. Een extern onderdeel kan ook met geslaagde tests haperen.

| Functie | Pagina’s | Eigen scripts | Automatische tests | Externe koppeling | Niveau | Op de echte site bekeken |
|---|---|---|---|---|---|---|
| Startpagina met Snelcheck | / | thema, app, snelcheck en 1 meer | 10: beelden, chat, en en 7 meer | – | 6 | twee ingangen en ‘Zo werkt het’ (30-12-2026) |
| Toeslagen berekenen | 9 pagina’s, o.a. /, /zorgtoeslag-berekenen/ | thema, app, snelcheck en 4 meer | 33: apparaten, beelden, belasting en 30 meer | – | 6 | huurtoeslag met huisgenoot en partner (29-12-2026) |
| ToeslagenRadar | /toeslagenradar/ | thema, radar-app | 11: beelden, gemeente-feiten, invoer-veilig en 8 meer | – | 6 | eerste vraag in beeld (30-12-2026) |
| Combinatiekorting en belasting terug | /combinatiekorting-berekenen/, /belasting-terugvragen/ | thema, iack-app | 1: belasting | – | 5 | nog niet |
| Betaaldata, samenwonen en uit elkaar | 5 pagina’s, o.a. /uitbetaaldatum-toeslagen/, /samenwonen-toeslagen/ | thema, betaaldata-app, samen-app en 1 meer | 9: beelden, gids, invoer-veilig en 6 meer | – | 5 | nog niet |
| BriefBuddy: brief begrijpen | /brief-uitleggen/, /brief-van-toeslagen/ | thema, brief-uitleggen, interesse en 1 meer | 16: beoordelen, brief-foto, brief-uitleggen en 13 meer | – | 6 | strafbeschikking met juiste termijn (29-12-2026) |
| BriefBuddy: brief maken | /brief-maken/, /toeslag-terugbetalen/ | thema, brief-maken | 14: brief-maken, gewicht, helder en 11 meer | Cloudflare Workers AI via Supabase, alleen na toestemming | 5 | nog niet |
| Vraag het Helder | /vraag/ | thema, helder | 9: brief-maken, chat, gewicht en 6 meer | – | 6 | noodhulp met 113 (30-12-2026) |
| Kansencheck | /kansen/, /alle-regelingen/, /regelingen-laag-inkomen/ | thema, kansen-app | 6: gewicht, invoer-veilig, kansen en 3 meer | – | 5 | nog niet |
| Hulp van je gemeente | /regelingen-gemeente/ | thema, gemeente-app | 4: gewicht, invoer-veilig, kansen en 1 meer | overheid.nl (verordeningen), automatisch bijgewerkt | 5 | nog niet |
| Welke toeslagen krijg of mis ik? | /toeslagen-mislopen/, /toeslagen-met-kinderen/, /toeslagen-per-inkomen/ | thema | 4: beelden, inkomensschuif, recht-vinden en 1 meer | – | 5 | nog niet |
| Inkomenstoeslag per gemeente | /individuele-inkomenstoeslag/ | thema, iit-app | 3: gemeente-feiten, invoer-veilig, gemeente-feiten | – | 5 | nog niet |
| Pagina per gemeente | 58 pagina’s, o.a. /gemeente/, /gemeente/alkmaar/ | thema | 4: gemeente-feiten, kansen, gemeente-feiten en 1 meer | overheid.nl (verordeningen) | 5 | nog niet |
| Energie en warmte | 6 pagina’s, o.a. /energie-besparen/, /warmterekening-niet-betalen/ | thema, vergelijker, warmte-app en 4 meer | 11: gids, invoer-veilig, kansen en 8 meer | Daisycon (vergelijker) | 5 | nog niet |
| Vaste lasten verlagen | 5 pagina’s, o.a. /besparen/, /internet-en-mobiel-besparen/ | thema, vergelijker, abonnementen-app en 1 meer | 12: abonnementen, familie, gewicht en 9 meer | Daisycon (vergelijkers en partnerlinks) | 5 | nog niet |
| Ouders en zorg | 8 pagina’s, o.a. /familie/, /familie/app/ | thema, interesse | 8: familie, site, familie-checklist en 5 meer | – | 5 | nog niet |
| Mijn Buddy | /mijn-buddy/, /documentenkluis/, /herinneringen/ | thema, mijn-buddy, kluis-app en 2 meer | 12: familie, herinneringen, invoer-veilig en 9 meer | – | 6 | eerste datum en stappen (30-12-2026) |
| Nieuws: geldt dit voor mij? | /nieuws/, /toeslagen-2027/, /hoger-inkomen-toeslag/ | thema, impact-app | 5: gewicht, gids, kansen en 2 meer | nieuwsfeeds, elke dag opgehaald | 5 | nog niet |
| Voor hulpverleners | /hulpverleners/ | framebuster, thema, pro-app | 6: familie, invoer-veilig, rainy en 3 meer | – | 5 | nog niet |
| Voor organisaties | /voor-organisaties/, /voor-organisaties/kinderopvang/, /widget/ | thema, organisaties-app | 6: apparaten, invoer-veilig, organisaties en 3 meer | – | 5 | nog niet |
| Documentenkluis | /documentenkluis/ | thema, kluis-app, interesse | 2: invoer-veilig, kluis | – | 5 | nog niet |
| Herinneringen per e-mail | /herinneringen/, /afmelden/ | thema, herinneringen-app, afmelden-app | 7: apparaten, herinneringen, invoer-veilig en 4 meer | Brevo (e-mail) | 5 | nog niet |
| Abonnementenoverzicht | /abonnementen-overzicht/ | thema, abonnementen-app | 2: abonnementen, invoer-veilig | – | 5 | nog niet |
| Zzp-check | /zzp-toeslagen/ | thema, app, zzp-dashboard en 1 meer | 5: invoer-veilig, rainy, site en 2 meer | – | 5 | nog niet |
| Verhuischecklist | /verhuizen-checklist/ | thema, verhuizen-app, familie-checklist | 3: invoer-veilig, verhuizen, vindbaar-kwaliteit | – | 5 | nog niet |
| Beoordeling geven | /beoordelingen/ | thema, beoordelen | 1: beoordelen | Supabase | 5 | nog niet |
| Contactformulier | /contact/ | thema | 6: apparaten, en, rainy en 3 meer | Supabase en Brevo | 5 | nog niet |
| Engelse pagina’s | 13 pagina’s, o.a. /en/, /en/assessment-income/ | thema, en-laden, app en 2 meer | 10: beoordelen, en, gewicht en 7 meer | – | 5 | nog niet |
| Beheeroverzicht voor de eigenaar | /beheer/ | framebuster, thema, beheer | 9: beheer, beoordelen, helpers.js en 6 meer | Supabase | 5 | nog niet |

Zonder eigen test: geen. Alle genoemde pagina’s bestaan.
