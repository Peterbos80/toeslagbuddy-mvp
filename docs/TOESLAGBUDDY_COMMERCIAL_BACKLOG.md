# Commerciële backlog van ToeslagBuddy

_Gemaakt met `node scripts/backlog-groei.js` uit `docs/groei/backlog.json`. Pas de lijst aan, niet dit bestand._

Hoort bij de [groeistrategie](TOESLAGBUDDY_GROWTH_STRATEGY.md). De technische backlog staat in [TOESLAGBUDDY_BACKLOG.md](TOESLAGBUDDY_BACKLOG.md).

## Stand per batch

| Batch | Onderwerp | Punten | TESTING | OPEN | BLOCKED | DEFERRED | DONE |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 0 | Commerciële nulmeting | 1 | – | – | – | – | 1 |
| 1 | Markt- en concurrentieonderzoek | 1 | – | – | – | – | 1 |
| 2 | Verdienmodel en prijzen | 2 | – | – | 1 | – | 1 |
| 3 | Propositie hulpverleners | 4 | – | – | – | – | 4 |
| 4 | Landingspagina en pilot | 4 | – | – | 1 | – | 3 |
| 5 | ToeslagenRadar | 2 | – | – | – | – | 2 |
| 6 | BriefBuddy | 2 | – | – | 1 | – | 1 |
| 7 | Startpagina en navigatie | 2 | – | – | – | – | 2 |
| 8 | Partnerlinks en vervolgstappen | 3 | – | – | 1 | 1 | 1 |
| 9 | Vindbaarheid | 3 | – | – | – | 1 | 2 |
| 10 | Meten | 4 | – | – | 1 | – | 3 |
| 11 | Agents | 2 | – | – | – | – | 2 |
| 12 | Andere verdienmodellen | 2 | – | – | 1 | – | 1 |
| 13 | Eindcontrole | 4 | – | – | – | – | 4 |

## Nog niet klaar

| ID | Prioriteit | Onderwerp | Status | Reden |
| --- | --- | --- | --- | --- |
| GRO-04 | P1 | Betaald aanbieden | BLOCKED | De eigenaar koos op 30 december: eerst gratis pilots, daarna opnieuw beslissen |
| GRO-12 | P1 | Organisaties benaderen | BLOCKED | Lijst en script zijn klaar en goedgekeurd; wacht op de telefoontjes van de eigenaar |
| GRO-16 | P1 | Nieuwste afscherming op de server | BLOCKED | Wacht op een nieuwe toegangssleutel van Supabase |
| GRO-20 | P1 | Ontbrekende partners | BLOCKED | Wacht op Awin, bol, AdSense en adverteerders bij Daisycon en TradeTracker |
| GRO-21 | P2 | Verdiensten per partner | DEFERRED | Pas zinvol als er klikken zijn; weer bekijken op 28 maart 2027 |
| GRO-24 | P3 | Meer pagina’s voor professionals | DEFERRED | Anders ontstaan dunne pagina’s; beslissen op 15 februari 2027 |
| GRO-28 | P1 | Cijfers en agents op de server | BLOCKED | Wacht op een nieuwe toegangssleutel van Supabase |
| GRO-32 | P1 | Licentie voor softwareleveranciers | BLOCKED | Wacht op één gesprek door de eigenaar; betaald leveren vraagt een KvK-inschrijving |

## Alle punten

### GRO-01 · Commerciële nulmeting

| Veld | Inhoud |
| --- | --- |
| Prioriteit, batch, status | P1, batch 0, DONE |
| Probleem | Niet op één plek te zien wat er commercieel klaar is en wat bewezen is |
| Oplossing | Nulmeting met per product het niveau: van code aanwezig tot commercieel resultaat bewezen |
| Verwachte commerciële waarde | Voorkomt bouwen aan iets waar niemand om vraagt |
| Bewijs of hypothese | bewijs: inspectie van de code en de instellingen |
| Bestanden | docs/TOESLAGBUDDY_GROWTH_STRATEGY.md |
| Afhankelijk van | – |
| Risico | laag |
| Acceptatie | Elk product heeft een niveau met onderbouwing |
| Tests | nagelopen in code, instellingen en workflows |
| Bewijs | Tabel in de groeistrategie |

### GRO-02 · Marktonderzoek hulpverleners

| Veld | Inhoud |
| --- | --- |
| Prioriteit, batch, status | P1, batch 1, DONE |
| Probleem | Onze prijs en propositie rustten op aannames |
| Oplossing | Prijzen, taken en uitspraken bij de bron gelezen: software voor bewindvoerders, beloning 2026, Rechtspraak, Belastingdienst |
| Verwachte commerciële waarde | Een aanbod dat past bij wat kantoren nu al betalen |
| Bewijs of hypothese | bewijs: openbare bronnen, met link |
| Bestanden | docs/TOESLAGBUDDY_MARKET_RESEARCH.md |
| Afhankelijk van | – |
| Risico | laag |
| Acceptatie | Elke bewering heeft een bron en een datum |
| Tests | bronnen gelezen op 30 december 2026 |
| Bewijs | Bronnenlijst in het marktonderzoek; 1.308 kantoren geteld op de ledenlijst van Aegis |

### GRO-03 · Prijsaanname bewindvoerders

| Veld | Inhoud |
| --- | --- |
| Prioriteit, batch, status | P0, batch 2, DONE |
| Probleem | De agents rekenden met € 948 per kantoor per jaar, terwijl complete software € 25 tot € 100 per maand kost |
| Oplossing | Aanname verlaagd naar € 120 per jaar per kantoor, met de bron erbij |
| Verwachte commerciële waarde | Een eerlijke rekensom: kleine kantoren alleen brengen het doel niet dichtbij |
| Bewijs of hypothese | bewijs voor de markt, aanname voor onze prijs |
| Bestanden | data/agents/segmenten.json |
| Afhankelijk van | – |
| Risico | laag |
| Acceptatie | De agents rekenen met de nieuwe aanname |
| Tests | test/agents*.test.js (60 geslaagd) |
| Bewijs | Waarde en bron in data/agents/segmenten.json |

### GRO-04 · Betaald aanbieden

| Veld | Inhoud |
| --- | --- |
| Prioriteit, batch, status | P1, batch 2, BLOCKED |
| Probleem | Een abonnement verkopen kan niet zonder inschrijving bij de KvK, en die wil de eigenaar nu niet |
| Oplossing | Eerst gratis pilots. Pas als drie organisaties meedoen en een bedrag noemen, beslist de eigenaar over de KvK |
| Verwachte commerciële waarde | Zonder dit besluit is er geen omzet van organisaties mogelijk |
| Bewijs of hypothese | hypothese |
| Bestanden | agents/taken/verkoop.js |
| Afhankelijk van | – |
| Risico | middel |
| Acceptatie | De eigenaar krijgt de vraag vanzelf bij drie pilots |
| Tests | test/db/agents*.test.js |
| Reden | De eigenaar koos op 30 december: eerst gratis pilots, daarna opnieuw beslissen |

### GRO-05 · Propositie hulpverleners

| Veld | Inhoud |
| --- | --- |
| Prioriteit, batch, status | P1, batch 3, DONE |
| Probleem | De pagina ging over één cliënt; de waarde zit in de hele lijst |
| Oplossing | Nieuwe belofte: controleer al je cliënten op gemiste toeslagen. Met een plek voor het kantoor zelf: naast je eigen software, vier vaste momenten per jaar |
| Verwachte commerciële waarde | Reden om elk kwartaal terug te komen |
| Bewijs of hypothese | hypothese, te toetsen in de pilot |
| Bestanden | src/site/hulpverleners.js, src/site/thuis.js, data/foto-opdrachten.json |
| Afhankelijk van | – |
| Risico | laag |
| Acceptatie | Bezoeker ziet voor wie, wat het oplevert, wat het kost en hoe te beginnen |
| Tests | test/e2e/site.e2e.js, test/seo-regels.test.js |
| Bewijs | Browsertests geslaagd op 30 december |

### GRO-06 · Excel-bestand inlezen

| Veld | Inhoud |
| --- | --- |
| Prioriteit, batch, status | P1, batch 3, DONE |
| Probleem | Een kantoor moest rijen kopiëren of zelf een CSV maken |
| Oplossing | Je kiest gewoon je .xlsx-bestand. De browser leest het zelf, zonder extra pakket en zonder iets te versturen |
| Verwachte commerciële waarde | Minder drempel om de eigen lijst te proberen |
| Bewijs of hypothese | hypothese |
| Bestanden | src/calc/xlsx.js, public/js/pro-app.js, src/calc/pro.js |
| Afhankelijk van | – |
| Risico | laag |
| Acceptatie | Een export uit Excel en LibreOffice wordt goed gelezen; er gaat niets naar buiten |
| Tests | test/lijst-excel.test.js, test/e2e/site.e2e.js |
| Bewijs | Twee echte .xlsx-bestanden als test; netwerkverkeer in de browsertest is leeg |

### GRO-07 · Cliënten zonder inkomen

| Veld | Inhoud |
| --- | --- |
| Prioriteit, batch, status | P0, batch 3, DONE |
| Probleem | Ontbrak het inkomen in de lijst, dan leek elke cliënt geld te missen |
| Oplossing | Rijen zonder inkomen worden niet beoordeeld en apart gemeld |
| Verwachte commerciële waarde | Eén onterechte melding kost het vertrouwen van een kantoor |
| Bewijs of hypothese | bewijs: gevonden bij het testen |
| Bestanden | src/calc/pro.js |
| Afhankelijk van | – |
| Risico | laag |
| Acceptatie | Geen oordeel zonder inkomen |
| Tests | test/lijst-excel.test.js, test/csv-privacy.test.js |
| Bewijs | Test met een lijst zonder inkomen |

### GRO-08 · Leeftijden die Excel in een datum verandert

| Veld | Inhoud |
| --- | --- |
| Prioriteit, batch, status | P0, batch 3, DONE |
| Probleem | Excel maakt van 4/9 een datum; de kinderen werden dan verkeerd gelezen |
| Oplossing | De datum wordt herkend en teruggezet naar de leeftijden, met een melding |
| Verwachte commerciële waarde | Juiste bedragen voor gezinnen |
| Bewijs of hypothese | bewijs: nagespeeld met een echt bestand |
| Bestanden | src/calc/pro.js |
| Afhankelijk van | – |
| Risico | laag |
| Acceptatie | 4/9 blijft 4 en 9, in elke schrijfwijze van Excel |
| Tests | test/lijst-excel.test.js |
| Bewijs | Test met vier schrijfwijzen |

### GRO-09 · Landingspagina hulpverleners

| Veld | Inhoud |
| --- | --- |
| Prioriteit, batch, status | P1, batch 4, DONE |
| Probleem | Kosten, verschil met software en de eerste stap stonden er niet |
| Oplossing | Secties: naast je eigen software, wat kost het, zo begin je, waarom dit bij je taak hoort |
| Verwachte commerciële waarde | Een kantoor kan zelf beslissen zonder te bellen |
| Bewijs of hypothese | hypothese |
| Bestanden | src/site/hulpverleners.js, src/site/css/hulpverleners.css |
| Afhankelijk van | – |
| Risico | laag |
| Acceptatie | Alle negen vragen uit de opdracht worden beantwoord |
| Tests | test/seo-regels.test.js, test/e2e/site.e2e.js |
| Bewijs | Pagina nagekeken op telefoon en laptop |

### GRO-10 · Pilotpagina en evaluatie

| Veld | Inhoud |
| --- | --- |
| Prioriteit, batch, status | P1, batch 4, DONE |
| Probleem | Een pilot was alleen een formulier; niemand wist wat er gebeurde |
| Oplossing | Pagina met vier weken, wat je krijgt, wat we vragen, wanneer het geslaagd is en een kort evaluatieformulier |
| Verwachte commerciële waarde | Pilots die een conclusie opleveren |
| Bewijs of hypothese | hypothese |
| Bestanden | src/site/hulpverleners.js |
| Afhankelijk van | – |
| Risico | laag |
| Acceptatie | Pilotaanbod, testscenario, feedback en evaluatie staan op één pagina |
| Tests | test/agents-commercieel.test.js |
| Bewijs | Formulier en telling horen bij dezelfde test |

### GRO-11 · Antwoorden van pilots tellen

| Veld | Inhoud |
| --- | --- |
| Prioriteit, batch, status | P1, batch 4, DONE |
| Probleem | Evaluaties zouden in de mailbox blijven liggen |
| Oplossing | De verkoopagent telt alleen de vaste antwoorden en zet ze in het weekrapport |
| Verwachte commerciële waarde | Besluiten op bewijs in plaats van gevoel |
| Bewijs of hypothese | bewijs: werkt op een nagebootste database |
| Bestanden | agents/taken/verkoop.js, agents/rapport.js |
| Afhankelijk van | – |
| Risico | laag |
| Acceptatie | Vrije tekst of namen worden nooit geteld |
| Tests | test/agents-commercieel.test.js, test/db |
| Bewijs | Tests geslaagd; op de server pas actief na GRO-28 |

### GRO-12 · Organisaties benaderen

| Veld | Inhoud |
| --- | --- |
| Prioriteit, batch, status | P1, batch 4, BLOCKED |
| Probleem | Zonder contact komen er geen pilots; de site heeft nog weinig bezoekers |
| Oplossing | Tien kantoren (bv of stichting) met telefoonnummer, belscript en een mail voor na een ja. De eigenaar belt zelf |
| Verwachte commerciële waarde | De snelste weg naar bewijs |
| Bewijs of hypothese | hypothese |
| Bestanden | docs/TOESLAGBUDDY_B2B_PLAN.md |
| Afhankelijk van | – |
| Risico | middel |
| Acceptatie | Tien gesprekken gevoerd; geen mail zonder toestemming |
| Tests | niet van toepassing |
| Reden | Lijst en script zijn klaar en goedgekeurd; wacht op de telefoontjes van de eigenaar |

### GRO-13 · Radar: wat heb je nodig?

| Veld | Inhoud |
| --- | --- |
| Prioriteit, batch, status | P2, batch 5, DONE |
| Probleem | Je wist vooraf niet hoeveel vragen je krijgt en wat je bij de hand moet hebben |
| Oplossing | Kort blok met het echte aantal vragen en de vier gegevens die helpen |
| Verwachte commerciële waarde | Minder afhakers halverwege |
| Bewijs of hypothese | hypothese |
| Bestanden | src/site/radar-pages.js |
| Afhankelijk van | – |
| Risico | laag |
| Acceptatie | Het aantal vragen komt uit de code zelf |
| Tests | test/seo-regels.test.js |
| Bewijs | Aantal wordt berekend uit VRAGEN |

### GRO-14 · Startknop zonder aannames

| Veld | Inhoud |
| --- | --- |
| Prioriteit, batch, status | P1, batch 5, DONE |
| Probleem | Een startknop zonder antwoorden zou de Radar laten denken dat je geen kinderen hebt |
| Oplossing | De Radar krijgt alleen iets mee als de eerste twee vragen zijn beantwoord |
| Verwachte commerciële waarde | Juiste uitslag |
| Bewijs of hypothese | bewijs: gevonden bij het bouwen |
| Bestanden | public/js/snelcheck.js |
| Afhankelijk van | – |
| Risico | laag |
| Acceptatie | Zonder antwoorden vraagt de Radar alles zelf |
| Tests | test/e2e/radar.e2e.js |
| Bewijs | Eigen browsertest |

### GRO-15 · Belofte BriefBuddy

| Veld | Inhoud |
| --- | --- |
| Prioriteit, batch, status | P2, batch 6, DONE |
| Probleem | De eerste zin ging over hoe het werkt, niet over wat je eraan hebt |
| Oplossing | Eerste zin: begrijp wat erin staat en wat je moet doen |
| Verwachte commerciële waarde | Sneller begrijpen waarvoor je er bent |
| Bewijs of hypothese | hypothese |
| Bestanden | src/site/hulpmiddelen.js |
| Afhankelijk van | – |
| Risico | laag |
| Acceptatie | De belofte staat in het eerste scherm op de telefoon |
| Tests | test/seo-regels.test.js |
| Bewijs | Schermafdruk op 390 pixels |

### GRO-16 · Nieuwste afscherming op de server

| Veld | Inhoud |
| --- | --- |
| Prioriteit, batch, status | P1, batch 6, BLOCKED |
| Probleem | De ruimere afscherming van persoonsgegevens draait in de browser, maar nog niet op de server |
| Oplossing | Installeren zodra de sleutel van Supabase werkt, daarna de proef draaien |
| Verwachte commerciële waarde | Voorwaarde om BriefBuddy breder aan te bieden |
| Bewijs of hypothese | bewijs: de sleutel wordt geweigerd |
| Bestanden | supabase/functions/brief-ai |
| Afhankelijk van | – |
| Risico | laag |
| Acceptatie | De proef slaagt op de server |
| Tests | briefbuddy-proef.yml |
| Reden | Wacht op een nieuwe toegangssleutel van Supabase |

### GRO-17 · Startpagina: één belofte, twee ingangen

| Veld | Inhoud |
| --- | --- |
| Prioriteit, batch, status | P1, batch 7, DONE |
| Probleem | De startpagina had een vraag als titel en een extra productnaam |
| Oplossing | Titel “Laat geen geld liggen”, twee ingangen (ToeslagenRadar en BriefBuddy) en één groene startknop. De drie vragen zijn nu het begin van de Radar |
| Verwachte commerciële waarde | Meer bezoekers die de Radar beginnen |
| Bewijs of hypothese | hypothese, meetbaar met start-radar |
| Bestanden | src/site/thuis.js, src/site/pages.js, build.js, src/i18n/nl.js, src/site/css/thuis.css |
| Afhankelijk van | – |
| Risico | laag |
| Acceptatie | Beide ingangen in het eerste scherm; niets verdwenen |
| Tests | test/e2e/site.e2e.js, test/e2e/gewicht.e2e.js |
| Bewijs | Browsertests op vijf schermmaten |

### GRO-18 · Eigen route voor hulpverleners

| Veld | Inhoud |
| --- | --- |
| Prioriteit, batch, status | P2, batch 7, DONE |
| Probleem | Hulpverleners stonden als kaart onderaan |
| Oplossing | Eigen plek in het menu, gescheiden van de consumentenroute, met nieuwe tekst op de kaart |
| Verwachte commerciële waarde | Zakelijke bezoekers vinden hun pagina direct |
| Bewijs of hypothese | bewijs: menu gecontroleerd |
| Bestanden | src/i18n/nl.js, src/site/thuis.js |
| Afhankelijk van | – |
| Risico | laag |
| Acceptatie | De route is in één klik bereikbaar op elke pagina |
| Tests | test/e2e/site.e2e.js |
| Bewijs | Menutest geslaagd |

### GRO-19 · Actieve partnerlinks

| Veld | Inhoud |
| --- | --- |
| Prioriteit, batch, status | P2, batch 8, DONE |
| Probleem | Onduidelijk welke links echt werken |
| Oplossing | Vastgelegd: vier vergelijkers van Daisycon zijn actief (energie, internet, sim only, boekhouden) |
| Verwachte commerciële waarde | Inkomsten per afgesloten contract |
| Bewijs of hypothese | bewijs: goedgekeurd door het netwerk en eerder geladen in een echte browser |
| Bestanden | data/partners/daisycon.json |
| Afhankelijk van | – |
| Risico | laag |
| Acceptatie | Elke actieve link hoort bij een goedgekeurde campagne |
| Tests | test/partners*.test.js, test/e2e/vergelijker*.e2e.js |
| Bewijs | Vier van vier vergelijkers laadden op 30 december op de echte site |

### GRO-20 · Ontbrekende partners

| Veld | Inhoud |
| --- | --- |
| Prioriteit, batch, status | P1, batch 8, BLOCKED |
| Probleem | Geen partner voor zorgverzekering, verhuizen, isolatie en laadpaal |
| Oplossing | Aanmeldingen lopen; de agent zet links vanzelf aan na goedkeuring |
| Verwachte commerciële waarde | Meer onderwerpen met koopintentie |
| Bewijs of hypothese | bewijs: status bij de netwerken |
| Bestanden | scripts/partners |
| Afhankelijk van | – |
| Risico | laag |
| Acceptatie | Een goedgekeurde partner staat dezelfde dag op de juiste pagina |
| Tests | partners.yml, dagelijks |
| Reden | Wacht op Awin, bol, AdSense en adverteerders bij Daisycon en TradeTracker |

### GRO-21 · Verdiensten per partner

| Veld | Inhoud |
| --- | --- |
| Prioriteit, batch, status | P2, batch 8, DEFERRED |
| Probleem | Welke pagina levert echt iets op? |
| Oplossing | Klikken tellen we zelf; verkopen leest de agent bij het netwerk |
| Verwachte commerciële waarde | Alleen verder met wat werkt |
| Bewijs of hypothese | bewijs nog leeg: te weinig klikken |
| Bestanden | agents/taken/cijfers.js |
| Afhankelijk van | – |
| Risico | laag |
| Acceptatie | Klik en verkoop zijn per onderwerp te zien |
| Tests | test/db |
| Reden | Pas zinvol als er klikken zijn; weer bekijken op 28 maart 2027 |

### GRO-22 · Pagina bewindvoerder en toeslagen

| Veld | Inhoud |
| --- | --- |
| Prioriteit, batch, status | P1, batch 9, DONE |
| Probleem | Geen pagina over de vraag of een bewindvoerder toeslagen moet aanvragen |
| Oplossing | Nieuwe pagina op basis van de Rechtspraak, de Belastingdienst en twee uitspraken |
| Verwachte commerciële waarde | Gevonden worden door familie en kantoren met dit probleem |
| Bewijs of hypothese | bewijs voor de inhoud, hypothese voor het bezoek |
| Bestanden | src/site/hulpverleners.js, src/site/stappen.js, build.js |
| Afhankelijk van | – |
| Risico | laag |
| Acceptatie | Elke bewering heeft een officiële bron; minstens drie links naar de pagina |
| Tests | test/seo-regels.test.js |
| Bewijs | Uitspraak ECLI:NL:RBLIM:2026:11699 zelf gelezen |

### GRO-23 · Zoekgroepen zonder overlap

| Veld | Inhoud |
| --- | --- |
| Prioriteit, batch, status | P2, batch 9, DONE |
| Probleem | Vier groepen gevraagd: toeslagen, brieven, professionals, besparen |
| Oplossing | Bestaande pagina’s verdeeld over de groepen; alleen het gat bij professionals gevuld |
| Verwachte commerciële waarde | Pagina’s concurreren niet met elkaar |
| Bewijs of hypothese | bewijs: controle op dubbele titels |
| Bestanden | docs/TOESLAGBUDDY_GROWTH_STRATEGY.md |
| Afhankelijk van | – |
| Risico | laag |
| Acceptatie | Geen twee pagina’s voor dezelfde zoekvraag |
| Tests | test/seo-regels.test.js (één hoofdpagina per zoekvraag) |
| Bewijs | Test geslaagd |

### GRO-24 · Meer pagina’s voor professionals

| Veld | Inhoud |
| --- | --- |
| Prioriteit, batch, status | P3, batch 9, DEFERRED |
| Probleem | Losse pagina’s voor budgetcoaches en schuldhulp zijn denkbaar |
| Oplossing | Pas maken als zoekcijfers laten zien dat er vraag is |
| Verwachte commerciële waarde | Mogelijk meer bezoek |
| Bewijs of hypothese | hypothese |
| Bestanden | – |
| Afhankelijk van | – |
| Risico | laag |
| Acceptatie | Er is aantoonbaar zoekvraag |
| Tests | zoekcijfers |
| Reden | Anders ontstaan dunne pagina’s; beslissen op 15 februari 2027 |

### GRO-25 · Gebruik van de controle meten

| Veld | Inhoud |
| --- | --- |
| Prioriteit, batch, status | P1, batch 10, DONE |
| Probleem | We zagen alleen bezoek, niet of iemand de controle gebruikte |
| Oplossing | Vier vaste tellingen: één cliënt, lijst, voorbeeld en actielijst. Nooit aantallen cliënten of iets uit de lijst |
| Verwachte commerciële waarde | Weten waar kantoren afhaken |
| Bewijs of hypothese | bewijs: browsertest |
| Bestanden | public/js/pro-app.js, src/site/juridisch.js, src/site/juridisch-en.js |
| Afhankelijk van | – |
| Risico | laag |
| Acceptatie | De privacyverklaring zegt precies wat we tellen |
| Tests | test/meetplan.test.js, test/e2e/site.e2e.js |
| Bewijs | Browsertest vergelijkt de telling met de vaste namen |

### GRO-26 · Beeldteller op de pagina voor hulpverleners

| Veld | Inhoud |
| --- | --- |
| Prioriteit, batch, status | P0, batch 10, DONE |
| Probleem | Een klik op de foto werd geteld, terwijl de privacyverklaring zei van niet |
| Oplossing | De beeldteller staat op die pagina uit |
| Verwachte commerciële waarde | Privacybelofte klopt |
| Bewijs of hypothese | bewijs: gevonden bij het testen |
| Bestanden | public/js/beeld.js |
| Afhankelijk van | – |
| Risico | laag |
| Acceptatie | Geen telling van beelden op deze pagina |
| Tests | test/e2e/site.e2e.js |
| Bewijs | Browsertest geslaagd |

### GRO-27 · Meetplan

| Veld | Inhoud |
| --- | --- |
| Prioriteit, batch, status | P1, batch 10, DONE |
| Probleem | KPI’s stonden verspreid |
| Oplossing | Eén overzicht: wat we meten, waar het staat en wat nog ontbreekt |
| Verwachte commerciële waarde | Sturen op gebruik en omzet |
| Bewijs of hypothese | bewijs: per KPI nagekeken in de code |
| Bestanden | docs/TOESLAGBUDDY_GROWTH_METRICS.md |
| Afhankelijk van | – |
| Risico | laag |
| Acceptatie | Elke KPI uit de opdracht heeft een meting of een reden waarom niet |
| Tests | test/meetplan.test.js |
| Bewijs | Tabel in het meetplan |

### GRO-28 · Cijfers en agents op de server

| Veld | Inhoud |
| --- | --- |
| Prioriteit, batch, status | P1, batch 10, BLOCKED |
| Probleem | Nieuwe versie van de agents en de bezoekcijfers per mail liggen stil |
| Oplossing | Nieuwe sleutel in GitHub zetten; daarna installeren en controleren |
| Verwachte commerciële waarde | Zonder cijfers geen beslissingen |
| Bewijs of hypothese | bewijs: sleutel geweigerd (401) |
| Bestanden | .github/workflows/supabase-installeren.yml |
| Afhankelijk van | – |
| Risico | laag |
| Acceptatie | Installatie en controle zijn groen |
| Tests | supabase-installeren.yml |
| Reden | Wacht op een nieuwe toegangssleutel van Supabase |

### GRO-29 · Concurrenten volgen

| Veld | Inhoud |
| --- | --- |
| Prioriteit, batch, status | P2, batch 11, DONE |
| Probleem | Software voor bewindvoerders werd niet gevolgd |
| Oplossing | WARDN, Aigor en Fineaid toegevoegd aan de wekelijkse controle op prijzen |
| Verwachte commerciële waarde | Op tijd zien als iemand hetzelfde aanbiedt |
| Bewijs of hypothese | bewijs: openbare prijspagina’s |
| Bestanden | data/agents/concurrenten.json |
| Afhankelijk van | – |
| Risico | laag |
| Acceptatie | De marktagent bekijkt ze elke week |
| Tests | test/agents*.test.js |
| Bewijs | Drie namen in de lijst |

### GRO-30 · Zes agentrollen uit de opdracht

| Veld | Inhoud |
| --- | --- |
| Prioriteit, batch, status | P2, batch 11, DONE |
| Probleem | Bestaan ze al? |
| Oplossing | Ja: vindbaarheid, markt, leads en verkoop, groei, product en rapport. Geen nieuwe agents gebouwd |
| Verwachte commerciële waarde | Geen dubbel werk |
| Bewijs of hypothese | bewijs: register van taken |
| Bestanden | agents/register.js |
| Afhankelijk van | – |
| Risico | laag |
| Acceptatie | Elke gevraagde rol is aan een bestaande agent gekoppeld |
| Tests | test/agents*.test.js |
| Bewijs | Tabel in de groeistrategie |

### GRO-31 · Andere verdienmodellen

| Veld | Inhoud |
| --- | --- |
| Prioriteit, batch, status | P2, batch 12, DONE |
| Probleem | Twaalf ideeën om te beoordelen |
| Oplossing | Elk idee langs tien vragen gelegd; niets gebouwd zonder bewijs dat iemand betaalt |
| Verwachte commerciële waarde | Focus |
| Bewijs of hypothese | aannames, per idee vermeld |
| Bestanden | docs/TOESLAGBUDDY_REVENUE_MODEL.md |
| Afhankelijk van | – |
| Risico | laag |
| Acceptatie | Per idee een besluit met reden |
| Tests | niet van toepassing |
| Bewijs | Tabel in het verdienmodel |

### GRO-32 · Licentie voor softwareleveranciers

| Veld | Inhoud |
| --- | --- |
| Prioriteit, batch, status | P1, batch 12, BLOCKED |
| Probleem | Kleine kantoren betalen weinig; een leverancier bereikt er veel tegelijk |
| Oplossing | Eén gesprek met een leverancier: zou je deze controle inbouwen, en wat is dat waard? |
| Verwachte commerciële waarde | De enige zakelijke route die het jaardoel met weinig klanten kan halen |
| Bewijs of hypothese | hypothese |
| Bestanden | docs/TOESLAGBUDDY_REVENUE_MODEL.md |
| Afhankelijk van | GRO-04 |
| Risico | middel |
| Acceptatie | Eén leverancier geeft antwoord op prijs en vorm |
| Tests | niet van toepassing |
| Reden | Wacht op één gesprek door de eigenaar; betaald leveren vraagt een KvK-inschrijving |

### GRO-33 · Publiceren hing van toeval af

| Veld | Inhoud |
| --- | --- |
| Prioriteit, batch, status | P0, batch 13, DONE |
| Probleem | De nieuwsfeed werd afgekeurd als een link toevallig de letters NaN bevatte. Dan ging de hele dagelijkse publicatie niet door |
| Oplossing | De controle kijkt niet meer in de links zelf |
| Verwachte commerciële waarde | De site blijft elke dag bijgewerkt |
| Bewijs of hypothese | bewijs: gebeurde op 30 december |
| Bestanden | scripts/seo-controle.js |
| Afhankelijk van | – |
| Risico | laag |
| Acceptatie | Een toevallige code houdt niets tegen, een echte fout wel |
| Tests | test/seo-regels.test.js |
| Bewijs | Zes gevallen in de test |

### GRO-34 · Eindcontrole

| Veld | Inhoud |
| --- | --- |
| Prioriteit, batch, status | P1, batch 13, DONE |
| Probleem | Is er niets verdwenen of kapot gegaan? |
| Oplossing | Alle tests, alle adressen en alle afbeeldingen vergeleken met het begin |
| Verwachte commerciële waarde | Vertrouwen in de publicatie |
| Bewijs of hypothese | bewijs: testuitslag |
| Bestanden | docs/TOESLAGBUDDY_GROWTH_REPORT.md |
| Afhankelijk van | – |
| Risico | laag |
| Acceptatie | Geen adres of afbeelding verdwenen; alle tests groen |
| Tests | test/, test/db, test/e2e, apparaten.yml |
| Bewijs | Alle testreeksen geslaagd; uitslagen in het groeirapport, hoofdstuk 10 |

### GRO-35 · Verloren klik in Mijn Buddy

| Veld | Inhoud |
| --- | --- |
| Prioriteit, batch, status | P1, batch 13, DONE |
| Probleem | Wie de naam van een kind typte en daarna meteen op Gedaan klikte, raakte die klik altijd kwijt |
| Oplossing | De datums worden pas opnieuw getekend als je de muis of je vinger loslaat |
| Verwachte commerciële waarde | Afvinken en terugkomen werken zoals je verwacht |
| Bewijs of hypothese | bewijs: 4 van 4 keer nagespeeld, daarna 0 van 4 |
| Bestanden | public/js/mijn-buddy.js |
| Afhankelijk van | – |
| Risico | laag |
| Acceptatie | De klik telt, de naam staat bij de datums en je blijft op het vinkje staan, met muis en met vinger |
| Tests | test/e2e/site.e2e.js |
| Bewijs | Nieuwe browsertest met muis en met aanraakscherm |

### GRO-36 · Pagina sprong terug

| Veld | Inhoud |
| --- | --- |
| Prioriteit, batch, status | P2, batch 13, DONE |
| Probleem | Wie in een veld tikte en binnen 0,3 seconde doorscrolde, sprong terug naar dat veld |
| Oplossing | Met het toetsenbord schuift een veld altijd in beeld (nodig voor Safari); na een tik of muisklik springt de pagina niet terug |
| Verwachte commerciële waarde | Rustiger gebruik op de telefoon |
| Bewijs of hypothese | bewijs: gemeten in de browser |
| Bestanden | public/js/site.js |
| Afhankelijk van | – |
| Risico | laag |
| Acceptatie | De pagina blijft staan waar je bent |
| Tests | test/e2e/site.e2e.js, test/e2e/toegankelijk.e2e.js |
| Bewijs | Nieuwe browsertest |
