# Testrapport van de optimalisatie van 2027

_Gemaakt met `node scripts/backlog.js` uit `docs/optimalisatie/*.json`. Pas de lijsten aan, niet dit bestand._

Soorten: **automatisch** (draait bij elke publicatie), **lokaal** (met de hand of met een los script), **productie (alleen lezen)** en **extern** (bij een officiële bron of dienst nagekeken).

## Aanvullende producten en doelgroepen (batch 7)

| Wat | Soort | Opdracht | Uitkomst | Toelichting |
|---|---|---|---|---|
| Alle unittests | automatisch | `TB_ZONDER_SUPABASE=1 node --test --test-concurrency=2 test/*.test.js` | geslaagd | 716 geslaagd, 0 mislukt |
| Browsertests familie, vergelijkers, organisaties, salderen, gewicht, widget, gemeente-feiten, belasting, verhuizen, vermogenscheck en beelden | automatisch | `node --test --test-concurrency=1 test/e2e/<bestand>.e2e.js` | geslaagd | 30 geslaagd, 0 mislukt |
| Bouw en unittests met de klok op 2 januari 2027 | automatisch | `TB_KLOK=2027-01-02T10:00:00Z met scripts/klok.mjs` | geslaagd | 712 geslaagd zonder behoud.test.js: die heeft git nodig en de kopie had dat niet |
| Bouw en unittests met de klok op 20 januari 2027 | automatisch | `TB_KLOK=2027-01-20T10:00:00Z met scripts/klok.mjs` | geslaagd | 712 geslaagd; behoud.test.js mislukte alleen omdat de kopie geen git had. Gedaan vóór de laatste kleine tekstwijziging |
| Browsertests familie, vergelijkers en organisaties met de klok op 2 januari 2027 | automatisch | `zie hierboven` | geslaagd | 13 geslaagd |
| De echte vergelijkers van Daisycon | productie (alleen lezen) | `eenmalig script op telefoonformaat` | geslaagd | 30-12-2026: energie, internet, mobiel en boekhouden laadden binnen 1,5 seconde |
| Aankomst van de mail aan organisaties | extern | – | niet uitgevoerd | Er is niets verstuurd |

## briefbuddy

| Wat | Soort | Opdracht | Uitkomst | Toelichting |
|---|---|---|---|---|
| Alle unittests | automatisch | `TB_ZONDER_SUPABASE=1 node --test test/*.test.js` | geslaagd | 680 geslaagd; daarna alleen kleur en een woord in een knop gewijzigd en de brieftests opnieuw gedraaid (73 geslaagd) |
| Browsertests BriefBuddy: uitleggen, maken, foto | automatisch | `node --test test/e2e/brief-{uitleggen,maken,foto}.e2e.js` | geslaagd | 17 geslaagd, met toegankelijkheid licht en donker |
| Browsertests briefsoorten, rainy, gewicht, Helder, kansen | automatisch | `node --test test/e2e/{brief-soorten,rainy,gewicht,helder,kansen}.e2e.js` | geslaagd | geslaagd vóór de laatste kleurcorrectie |
| 46 verzonnen teksten door de herkenning: 27 gewone brieven van ruim 20 afzenders en 19 lastige gevallen | lokaal | `eenmalig script, niet bewaard` | geslaagd | de gevonden fouten staan als vaste test in test/brieflezer.test.js |
| AI-model en server in productie | extern | `-` | niet uitgevoerd | er is niets naar buiten gestuurd; antwoorden zijn nagebootst |

## Mijn Buddy en Helder

| Wat | Soort | Opdracht | Uitkomst | Toelichting |
|---|---|---|---|---|
| Alle unittests | automatisch | `node --test --test-concurrency=2 test/*.test.js` | geslaagd | 700 geslaagd op de eindstand |
| Helder: ruim 120 vragen over nood, BSN, onbekend en spreektaal | automatisch | `node --test test/helder-nood.test.js` | geslaagd | zonder browser |
| Vraagbaak: 160 veelgestelde vragen | automatisch | `node --test test/vraagbaak.test.js` | geslaagd | 157 van 160, lat is 156. Eén rekenvoorbeeld is aangepast van samenwonen naar getrouwd (INH-13) |
| Browser: mijn-buddy, helder, brief-uitleggen, gewicht | lokaal | `node --test --test-concurrency=1 test/e2e/<bestand>.e2e.js` | geslaagd | 22 geslaagd op de eindstand |
| Browser: gids, chat, site, rainy, radar | lokaal | `idem` | geslaagd | gids en chat na de Helder-wijziging; site, rainy en radar vlak voor de laatste kleine wijziging in brief-uitleggen.js |
| Browser: kluis, abonnementen, herinneringen, momenten-toeslag | lokaal | `idem` | niet uitgevoerd | bestanden niet geraakt, behalve gedeelde stijl en buddy.js |
| Echte telefoon, Safari en schermlezer | lokaal | – | niet uitgevoerd | alleen Chromium |

## inhoud: bedragen, grenzen en rekenregels

| Wat | Soort | Opdracht | Uitkomst | Toelichting |
|---|---|---|---|---|
| Alle unittests, inclusief behoud | automatisch | `node --test --test-concurrency=2 test/*.test.js` | geslaagd | 665 van 665 |
| Alle unittests met de klok op 1 januari 2027 | automatisch | `TB_KLOK=2027-01-01T08:00:00Z node --import ./scripts/klok.mjs --test test/*.test.js` | geslaagd | 665 van 665, op de gewone bouw |
| Bouwen met de klok op 1 januari 2027 en zoeken naar verouderde zinnen | lokaal | `TB_KLOK=2027-01-01T08:00:00Z node --import ./scripts/klok.mjs build.js` | geslaagd | Toeslagpagina's kloppen; zie INH-14 voor overstappen |
| Browsertests huurtoeslag, vermogenscheck, Engels, Radar en site | automatisch | `node --test --test-concurrency=1 test/e2e/{huurtoeslag-vermogen,vermogenscheck,en,radar,site}.e2e.js` | geslaagd | 49 van 49 |
| Browsertests inkomensschuif en momenten | automatisch | `node --test test/e2e/{inkomensschuif,momenten-toeslag}.e2e.js` | geslaagd | 5 van 5, gedraaid voor de laatste kleine wijziging in app.js |
| Overige browsertests en de live site | automatisch | – | niet uitgevoerd | Buiten dit onderdeel |

## Planning van de masterprompt

| Wat | Soort | Opdracht | Uitkomst | Toelichting |
|---|---|---|---|---|
| Gewone tests na de nieuwe startpagina en het menu | automatisch | `npm test (zonder test/db)` | geslaagd | 652 van 652 |
| Browsertests startpagina, menu en drie manieren | automatisch | `node --test test/e2e/site.e2e.js (gefilterd)` | geslaagd | 7 van 7, op 360 tot 1366 pixels breed |
| Volledige browsertest en databasetests op deze branch | automatisch | `npm run test:e2e` | niet uitgevoerd | Volgt bij PLAN-12a |

## ToeslagenRadar, Snelcheck, Kansencheck en uitslagen van de rekenhulpen

| Wat | Soort | Opdracht | Uitkomst | Toelichting |
|---|---|---|---|---|
| Alle unittests | automatisch | `TB_ZONDER_SUPABASE=1 node --test test/*.test.js` | geslaagd | UNIT |
| Radar, van begin tot uitslag, op 360, 390 en 1366 breed, met toegankelijkheidsmeting | automatisch | `CHROMIUM_PATH=… TB_ZONDER_SUPABASE=1 node --test --test-concurrency=1 test/e2e/radar.e2e.js` | geslaagd | 13 van 13 |
| Startpagina, menu en rekenhulpen | automatisch | `CHROMIUM_PATH=… TB_ZONDER_SUPABASE=1 node --test --test-concurrency=1 test/e2e/site.e2e.js` | geslaagd | 30 van 30 |
| Kansencheck en energiepagina’s | automatisch | `CHROMIUM_PATH=… TB_ZONDER_SUPABASE=1 node --test --test-concurrency=1 test/e2e/kansen.e2e.js` | geslaagd | 8 van 8 |
| recht-vinden, gids, inkomensschuif, momenten-toeslag, widget, en, gewicht | automatisch | `CHROMIUM_PATH=… TB_ZONDER_SUPABASE=1 node --test --test-concurrency=1 test/e2e/<naam>.e2e.js` | geslaagd | 23 van 23 |
| Officiële aanvraagpagina’s openen | extern | `curl` | geslaagd | Dienst Toeslagen (4), Overheid.nl, RVO en Noodfonds; niet SVB, UWV en toeslagen.nl |
| Safari en Firefox | automatisch | `apparaten-workflow` | niet uitgevoerd | Alleen Chromium lokaal |

## recht

| Wat | Soort | Opdracht | Uitkomst | Toelichting |
|---|---|---|---|---|
| Alle unittests, met negen nieuwe over middel en termijn | automatisch | `TB_ZONDER_SUPABASE=1 node --test --test-concurrency=2 test/*.test.js` | geslaagd | 674 geslaagd, 0 mislukt |
| Browsertests brief maken, uitleggen, soorten en kansen | lokaal | `CHROMIUM_PATH=/opt/pw-browsers/chromium TB_ZONDER_SUPABASE=1 node --test --test-concurrency=1 test/e2e/{brief-maken,brief-uitleggen,brief-soorten,kansen}.e2e.js` | geslaagd | 24 geslaagd, 0 mislukt |
| Browsertest gewicht van de pagina’s | lokaal | `CHROMIUM_PATH=/opt/pw-browsers/chromium TB_ZONDER_SUPABASE=1 node --test --test-concurrency=1 test/e2e/gewicht.e2e.js` | geslaagd | gedraaid na de eerste commit, niet opnieuw na de tweede |
| Briefmaker op 390 pixels breed bekeken: beroep en te laat bij de Belastingdienst | lokaal | `los script met een schermafbeelding` | geslaagd | geen fouten, niets buiten beeld; vóór de tweede commit |
| Overige browsertests, Safari en Firefox | lokaal | – | niet uitgevoerd | zuinige ronde |

## Vindbaarheid

| Wat | Soort | Opdracht | Uitkomst | Toelichting |
|---|---|---|---|---|
| Alle unittests | automatisch | `TB_ZONDER_SUPABASE=1 node --test --test-concurrency=2 test/*.test.js` | geslaagd | 714 van 714 |
| Alle unittests met de klok twee weken vooruit | automatisch | `TB_KLOK=… NODE_OPTIONS=--import=scripts/klok.mjs` | geslaagd | 714 van 714, ook de lat van Helder |
| Browser: site, Engels en paginagewicht | automatisch | `test/e2e/{site,en,gewicht}.e2e.js` | geslaagd | 30, 9 en 1 |
| Site gebouwd op 2 januari 2027 | lokaal | `TB_KLOK=2027-01-02T10:00:00Z node --import ./scripts/klok.mjs build.js` | geslaagd | 0 bevindingen |
| Links naar andere websites | extern | `node scripts/seo-extern.js` | geslaagd | 802 adressen: 771 goed, 1 stuk (hersteld op de site, zie SEO-10 en SEO-13), 0 na te kijken, 29 niet bereikbaar vanaf de testcomputer en dus niet beoordeeld, 1 overgeslagen om robots.txt |
| Hoe Google en Bing het oppakken | extern | – | niet uitgevoerd | kan pas na publicatie; zichtbaar in Search Console |

## Techniek en veiligheid

| Wat | Soort | Opdracht | Uitkomst | Toelichting |
|---|---|---|---|---|
| Alle unittests en databasetests | automatisch | `npm test` | geslaagd | 780 van 781; de ene fout (stijl van de avatar) is hersteld en opnieuw getest |
| Browsertests van geraakte delen | lokaal | `node --test test/e2e/{helder,familie,brief-maken,kansen,kluis,en,widget,gewicht,invoer-veilig}.e2e.js` | geslaagd | 48 van 48 |
| Alle pagina’s, toegankelijkheid en fouten | lokaal | `node --test test/e2e/site.e2e.js test/e2e/rainy.e2e.js` | geslaagd | 47 van 47 |
| Jaarcheck: alles met de klok op 12 januari 2027 | lokaal | `TB_KLOK=2027-01-12T20:00:00Z, zoals jaarcheck.yml` | KLOKUIT | KLOKTOE |
| npm audit | extern | `npm audit` | geslaagd | 0 kwetsbaarheden |
| Edge Functions en database in productie | productie (alleen lezen) | `–` | niet uitgevoerd | Alleen de code en de nagebootste database zijn getest |

## Toegankelijkheid en bediening op de telefoon (doel WCAG 2.2 AA, geen claim van volledige conformiteit)

| Wat | Soort | Opdracht | Uitkomst | Toelichting |
|---|---|---|---|---|
| Hoofdroutes met toetsenbord, focus, knop van Helder, raakvlakken, 320 px, hoog contrast, koppen, axe licht en donker (11 tests) | automatisch | `CHROMIUM_PATH=… TB_ZONDER_SUPABASE=1 node --test test/e2e/toegankelijk.e2e.js` | geslaagd | – |
| Bestaande routes: site, radar, brief-maken, brief-soorten, en, gewicht | automatisch | `CHROMIUM_PATH=… TB_ZONDER_SUPABASE=1 node --test test/e2e/<bestand>.e2e.js` | geslaagd | – |
| Bestaande routes: chat, helder, brief-uitleggen, verhuizen, mijn-buddy, gids, inkomensschuif, apparaten, familie | automatisch | `CHROMIUM_PATH=… TB_ZONDER_SUPABASE=1 node --test test/e2e/<bestand>.e2e.js` | geslaagd | Gedraaid voor de laatste kleine wijziging aan de koppen. |
| Alle unittests (705) | automatisch | `TB_ZONDER_SUPABASE=1 node --test --test-concurrency=2 test/*.test.js` | geslaagd | – |
| Schermlezer, spraakbediening, zoom in een echte browser, contrastthema van Windows, Safari en Firefox | extern | `met de hand` | niet uitgevoerd | Zie TOE-14. |

