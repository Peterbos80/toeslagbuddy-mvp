# Centrale backlog van ToeslagBuddy

_Gemaakt met `node scripts/backlog.js` uit `docs/optimalisatie/*.json`. Pas de lijsten aan, niet dit bestand._

Deze lijst is leidend. Oudere besluiten en geschiedenis staan in [backlog.md](backlog.md).

## Stand

| Prioriteit | Totaal | IN_PROGRESS | TESTING | OPEN | BLOCKED | DEFERRED | DONE |
|---|---|---|---|---|---|---|---|
| P0 | 5 | 1 | 1 | 1 | 0 | 0 | 2 |
| P1 | 27 | 0 | 2 | 13 | 3 | 0 | 9 |
| P2 | 8 | 0 | 0 | 4 | 3 | 1 | 0 |
| P3 | 5 | 0 | 0 | 0 | 1 | 4 | 0 |
| **Totaal** | 45 | 1 | 3 | 18 | 7 | 5 | 11 |

## Waar elk hoofdstuk van de opdracht is gepland

| Hoofdstuk | Onderwerp | Punten |
|---|---|---|
| 1, 2, 4 en 20 | Opdracht, richting en inventarisatie | PLAN-00a, PLAN-00b, PLAN-02, PLAN-03 |
| 3 | Randvoorwaarden: behoud, huisstijl, adressen, koppelingen, kosten, privacy, geen acties naar buiten | Geldt voor elk punt; bewaakt door test/behoud.test.js en PLAN-12a |
| 5 en 13 | Centrale backlog en documenten | Dit bestand, plus changelog, testrapport, risicoregister, PLAN-00a en PLAN-00b |
| 6 | Batch 0 tot en met 12 | PLAN-00a tot en met PLAN-12c |
| 7 | Detailopdrachten per product | PLAN-04, PLAN-05, PLAN-06a, PLAN-06b, PLAN-07a, PLAN-07c |
| 8 | Inhoudelijke betrouwbaarheid | PLAN-01a, PLAN-01b |
| 9 | SEO en organische groei | PLAN-08 |
| 10 | Conversie en analytics | PLAN-09 |
| 11 | Toegankelijkheid | PLAN-10 |
| 12 | Techniek en beveiliging | PLAN-11 |
| 14 en 17 | Uitvoering en rapport per batch | Na elk punt: test, bijwerken van deze lijst en een kort verslag aan de eigenaar |
| 15 en 18 | Acceptatie en voltooiing | PLAN-12a |
| 16 | Regels voor zelfstandig beslissen | Geldt voor elk punt; publiceren vraagt toestemming (PLAN-12c) |
| 19 | Eindrapport | PLAN-12b |

## Nog niet klaar

| ID | Prio | Batch | Onderdeel | Probleem | Oplossing | Status | Reden |
|---|---|---|---|---|---|---|---|
| PLAN-01b | P0 | 1 | Juridische juistheid | Uitleg over bezwaar, voorlopige aanslag, herziening, betalingsregeling en energieafsluiting moet kloppen | Elke bewering nakijken bij wet of officiële bron en per soort markeren | IN_PROGRESS | Loopt nu |
| PLAN-01a | P0 | 1 | Bedragen, grenzen en jaarovergang | Fouten in inkomens- of vermogensgrenzen, toeslagpartner, huishouden of de overgang van 2026 naar 2027 kosten mensen geld | Elk kritiek bedrag en elke grens nakijken bij de officiële bron, met controledatum, en narekenen | TESTING | Nagekeken en verbeterd (zie INH-punten); wat nog wacht op een bron staat daar apart. Volledige browsertest volgt |
| PLAN-12a | P0 | 12 | Integrale eindcontrole | Losse delen kunnen elkaar beïnvloeden | Alle unit-, database- en browsertests, vergelijking met de nulmeting, en de hoofdroutes van begin tot eind | OPEN | Gepland; er loopt één onderdeel tegelijk omdat de credits te snel opgingen. Volgorde: 12 |
| PLAN-02 | P1 | 2 | Navigatie | Het menu gebruikte namen die een nieuwe bezoeker niet kent (BriefBuddy, Helder), en professionals stonden tussen bezoekers | Menu zegt wat je er doet, uitleg per onderdeel op de telefoon, hulpverleners apart | TESTING | Gebouwd in f66058e; de volledige browsertest volgt bij het samenvoegen |
| PLAN-03 | P1 | 3 | Startpagina | De briefroute stond pas halverwege, en nergens was te zien hoe het werkt; de drie stappen waren geen stappen | Twee ingangen in het eerste scherm, zo werkt het in drie plaatjes, en drie soorten hulp zonder nummers | TESTING | Gebouwd in f66058e; de volledige browsertest volgt bij het samenvoegen |
| INH-11 | P1 | 1 | combinatiekorting en AOW-bedragen | Tabellen 2027 konden niet opnieuw worden gelezen (404). | Opnieuw vergelijken als de pagina er weer is. | OPEN | Bron niet te openen; laatste controle volgens de code op 27 december 2026. |
| INH-12 | P1 | 1 | zzp | Mkb-winstvrijstelling 2027 heeft nog geen officiële bron; we rekenen door met 12,7%. | Nakijken zodra de pagina 2027 van de Belastingdienst er is. | OPEN | Pagina 2027 bestond nog niet op 29 december 2026. |
| INH-13 | P1 | 1 | buddy | herkenSituatie zet ‘samenwonen’ en ‘wij’ om in toeslagpartner = ja. Dat klopt niet zonder samenlevingscontract, kind, koopwoning of partnerpensioen. | Alleen bij getrouwd, geregistreerd partner of toeslagpartner op ja; anders ernaar vragen of beide uitkomsten noemen. | OPEN | Bestand van een andere agent. Het antwoord noemt de aanname wel (‘met toeslagpartner’). |
| INH-15 | P1 | 1 | terugbetalen | Invorderingsrente 4,3% staat er met ‘sinds 1 januari 2026’. Niet gecontroleerd of die in 2027 gelijk blijft. | Controleren bij de Belastingdienst. | OPEN | Onderdeel van een andere agent. |
| PLAN-00a | P1 | 0 | Inventaris van functies en architectuur | Er is geen volledig overzicht van alle functies, koppelingen en tests | Functie-overzicht en architectuur maken, met per functie de zes statusniveaus uit de opdracht | OPEN | Gepland; er loopt één onderdeel tegelijk omdat de credits te snel opgingen. Volgorde: 11 |
| PLAN-04 | P1 | 4 | ToeslagenRadar | De Radar, Snelcheck, Kansencheck en volledige check lijken voor een bezoeker op elkaar | Vragen, uitslag en volgende stap nalopen; verschil duidelijk maken; matrix van minstens 25 situaties | OPEN | Gepland; er loopt één onderdeel tegelijk omdat de credits te snel opgingen. Volgorde: 4 |
| PLAN-05 | P1 | 5 | BriefBuddy | De zes stappen uit de opdracht zijn nog niet als geheel getoetst met onbekende, tegenstrijdige en misleidende brieven | Doorlopen met minstens 15 soorten verzonnen brieven, plus misbruik, persoonsgegevens en uitval van het AI-model | OPEN | Gepland; er loopt één onderdeel tegelijk omdat de credits te snel opgingen. Volgorde: 3 |
| PLAN-06a | P1 | 6 | Mijn Buddy | Niet getoetst of bezoekers snappen wat het is, en wat er gebeurt bij volle of geblokkeerde opslag | Aanbieden op het juiste moment, lege toestand, bewaren, overzetten en wissen nalopen | OPEN | Gepland; er loopt één onderdeel tegelijk omdat de credits te snel opgingen. Volgorde: 5 |
| PLAN-06b | P1 | 6 | Helder | Helder moet eerlijk zijn als hij iets niet weet, en bij nood naar de juiste hulp verwijzen | Toetsen met minstens 120 echte vragen, ook met typefouten, buiten het onderwerp en in noodsituaties | OPEN | Gepland; er loopt één onderdeel tegelijk omdat de credits te snel opgingen. Volgorde: 5 |
| PLAN-08 | P1 | 8 | SEO en content | Overlap tussen pagina’s, links en gegevens nog niet volledig nagelopen | Alle vindbare pagina’s controleren; per zoekvraag één hoofdpagina; links herstellen | OPEN | Gepland; er loopt één onderdeel tegelijk omdat de credits te snel opgingen. Volgorde: 6 |
| PLAN-10 | P1 | 10 | Toegankelijkheid en vormgeving | Automatische controle dekt toetsenbord, schermlezer, zoom en doelgrootte niet | Hoofdroutes met toetsenbord, 320 pixels, 200% zoom en schermlezerboom nalopen; vormgeving gelijk trekken | OPEN | Gepland; er loopt één onderdeel tegelijk omdat de credits te snel opgingen. Volgorde: 7 |
| PLAN-11 | P1 | 11 | Techniek en beveiliging | Lint en typecontrole ontbreken; rechten, invoer en limieten zijn niet in één keer nagelopen | Lint en typecontrole toevoegen, afhankelijkheden, database-rechten, invoer, limieten en workflows nalopen | OPEN | Gepland; er loopt één onderdeel tegelijk omdat de credits te snel opgingen. Volgorde: 8 |
| PLAN-12b | P1 | 12 | Eindrapport | De opdracht vraagt aantallen, voor en na, risico’s en scores | Rapport met de vijftien onderdelen en dertien onderbouwde scores van hoofdstuk 19 | OPEN | Gepland; er loopt één onderdeel tegelijk omdat de credits te snel opgingen. Volgorde: 13 |
| EER-03 | P1 | 5 | BriefBuddy, foto | De fotolezer is alleen getest met nagemaakte foto's, niet met echte brieven op een echte telefoon | Proef met echte brieven door de eigenaar; de foto zelf wordt nergens heen gestuurd | BLOCKED | Kan alleen met een echte telefoon |
| INH-10 | P1 | 1 | kinderbijslag 2027 | Bedragen voor 2027 zijn nog niet gepubliceerd. | Overnemen zodra de SVB ze publiceert. | BLOCKED | Wacht op publicatie. svb.nl weigerde onze lezer (403), niet omzeild. De site zegt dat er met juli 2026 wordt gerekend. |
| PLAN-12c | P1 | 12 | Publicatie | De opdracht zegt: publiceer niet automatisch naar productie | Na het eindrapport beslist de eigenaar of het live gaat | BLOCKED | Wacht op het eindrapport en toestemming van de eigenaar |
| PLAN-07a | P2 | 7 | Vaste lasten | Duidelijk moet zijn wat er wordt vergeleken, door wie en wanneer wij een vergoeding krijgen | Pagina’s nalopen en verbeteren, met label Partnerlink | OPEN | Gepland; er loopt één onderdeel tegelijk omdat de credits te snel opgingen. Volgorde: 9 |
| PLAN-07b | P2 | 7 | Gemeente, zzp, ouders en zorg | Nieuwe bezoekers zien niet altijd waarom dit op een toeslagensite staat | Doel, bron en datum per pagina nalopen | OPEN | Gepland; er loopt één onderdeel tegelijk omdat de credits te snel opgingen. Volgorde: 9 |
| PLAN-07c | P2 | 7 | Hulpverleners en organisaties | Claims moeten precies kloppen met wat de functie doet | Eigen route, privacy en pilotstatus nalopen | OPEN | Gepland; er loopt één onderdeel tegelijk omdat de credits te snel opgingen. Volgorde: 9 |
| PLAN-09 | P2 | 9 | Conversie en meten | Niet elke stap uit de opdracht wordt gemeten | Meetplan met vaste lijst van gebeurtenissen, nooit persoonlijke inhoud | OPEN | Gepland; er loopt één onderdeel tegelijk omdat de credits te snel opgingen. Volgorde: 10 |
| EER-01 | P2 | 7 | Partners | Voor zorgverzekeringen, verzekeringen, laadpaal, verduurzamen en verhuizen is nog geen goedgekeurde partner | De dagelijkse partneragent meldt aan en zet een link live zodra een adverteerder goedkeurt | BLOCKED | Wacht op goedkeuring van adverteerders |
| EER-02 | P2 | 9 | AdSense | Advertenties staan technisch klaar maar leveren niets op zolang Google de site niet heeft goedgekeurd | Wachten op Google; daarna inkomsten meenemen in de vergelijking per maand | BLOCKED | Wacht op Google |
| EER-08 | P2 | 1 | Bedragen 2027 | Kinderbijslag, aftrek zorgkosten, erfbelasting en enkele CAK-bedragen voor 2027 zijn nog niet officieel gepubliceerd | De dagelijkse controle zet ze live zodra ze officieel zijn; tot die tijd staat het jaar 2026 erbij | BLOCKED | Wacht op officiële publicatie |
| INH-16 | P2 | 1 | formulieren | P2 en P3 zijn overgeslagen, zoals een vraag naar de toeslagpartner in het losse huurtoeslagformulier. | Later bekijken. | DEFERRED | Opdracht: alleen P0 en P1. |
| EER-09 | P3 | 8 | Engelse teksten | De Engelse pagina's zijn niet nagelezen door een moedertaalspreker | Laten nalezen door iemand die het Engels als moedertaal heeft | BLOCKED | Vraagt een persoon |
| EER-04 | P3 | 6 | Helder in het Engels | Helder kent alleen Nederlands; Engelse pagina's hebben daarom geen knop | Eerst gebruik van de Engelse pagina's meten, dan pas vertalen | DEFERRED | Geen bewezen behoefte |
| EER-05 | P3 | 7 | Gemeentepagina's | Kwijtschelding en bijzondere bijstand staan nog niet per gemeente op een eigen pagina | Zelfde aanpak als de inkomenstoeslag, als die pagina's bezoek trekken | DEFERRED | Wacht op de meting van de huidige gemeentepagina's |
| EER-06 | P3 | 7 | Radar voor organisaties | Organisaties kunnen de Radar niet in hun eigen huisstijl gebruiken | Pas bouwen na drie serieuze aanvragen | DEFERRED | Nog geen aanvragen |
| EER-07 | P3 | 7 | Abonnementen en licenties | Betaalde diensten vereisen een inschrijving bij de KvK, die de eigenaar bewust niet wil | Uit laten; besluit opnieuw op 31 maart 2027 | DEFERRED | Besluit van de eigenaar: geen KvK |

## Batch 0: Inventarisatie en nulmeting

| ID | Prio | Onderdeel | Probleem | Oplossing | Bestanden | Afhankelijk van | Risico | Goed als | Tests | Status | Commit |
|---|---|---|---|---|---|---|---|---|---|---|---|
| PLAN-00a | P1 | Inventaris van functies en architectuur | Er is geen volledig overzicht van alle functies, koppelingen en tests | Functie-overzicht en architectuur maken, met per functie de zes statusniveaus uit de opdracht | – | – | laag | docs/TOESLAGBUDDY_FUNCTIONALITY_INVENTORY.md en _ARCHITECTURE.md bestaan en zijn nagelopen; functies zonder test staan als punt in deze lijst | – | OPEN | – |
| PLAN-00b | P1 | Inventaris van beeld en adressen | Zonder nulmeting kan er ongemerkt iets verdwijnen | Alle adressen en beelden vastleggen en bij elke publicatie vergelijken | scripts/nulmeting.js, scripts/inventaris.js, docs/TOESLAGBUDDY_ASSET_INVENTORY.md | – | laag | Test faalt zodra een adres, foto, video of gestructureerd gegeven verdwijnt | test/behoud.test.js | DONE | c9a500a |

## Batch 1: Inhoudelijke betrouwbaarheid

| ID | Prio | Onderdeel | Probleem | Oplossing | Bestanden | Afhankelijk van | Risico | Goed als | Tests | Status | Commit |
|---|---|---|---|---|---|---|---|---|---|---|---|
| PLAN-01b | P0 | Juridische juistheid | Uitleg over bezwaar, voorlopige aanslag, herziening, betalingsregeling en energieafsluiting moet kloppen | Elke bewering nakijken bij wet of officiële bron en per soort markeren | – | – | hoog | Tabel met bewering, soort, bron en datum; wat te stellig is, is aangepast | – | IN_PROGRESS | – |
| PLAN-01a | P0 | Bedragen, grenzen en jaarovergang | Fouten in inkomens- of vermogensgrenzen, toeslagpartner, huishouden of de overgang van 2026 naar 2027 kosten mensen geld | Elk kritiek bedrag en elke grens nakijken bij de officiële bron, met controledatum, en narekenen | – | – | hoog | Tabel met bron en datum per bedrag; rekenhulpen kloppen met de officiële tabellen; de site klopt ook op 1 januari 2027 | test/feiten-toeslagen.test.js, test/e2e/huurtoeslag-vermogen.e2e.js | TESTING | ca928e1 |
| INH-01 | P0 | huurtoeslag | De vermogensgrens werd met het aantal volwassenen vermenigvuldigd. Met € 60.000 en een huisgenoot zei de rekenhulp ten onrechte dat je huurtoeslag krijgt. | Grens per persoon; alleen toeslagpartners tellen op. Waarschuwing bij een huisgenoot. Weten we niet of er een toeslagpartner is, dan staat bij de uitkomst wanneer die anders is. | src/calc/toeslagen.js, public/js/app.js, src/calc/pro.js, src/calc/radar.js, src/calc/samen.js, src/calc/vraagbaak.js, src/i18n/nl.js, src/i18n/en.js | – | middel | Alleen met huisgenoot en € 60.000 geeft geen recht; partners samen tot het dubbele wel. | test/feiten-toeslagen.test.js, test/e2e/huurtoeslag-vermogen.e2e.js | DONE | ca928e1 |
| INH-02 | P0 | toeslagpartner | Twee formulieren zeiden dat samenwonen op een adres genoeg is om toeslagpartner te zijn. Dat klopt niet en sprak /toeslagpartner/ tegen. | Hint noemt nu wat er bij moet komen: samenlevingscontract, kind of koopwoning samen, of partnerpensioen. | src/i18n/nl.js, src/i18n/en.js | – | laag | Hints in beide talen gelijk aan de officiële regel. | test/feiten-toeslagen.test.js | DONE | ca928e1 |
| INH-11 | P1 | combinatiekorting en AOW-bedragen | Tabellen 2027 konden niet opnieuw worden gelezen (404). | Opnieuw vergelijken als de pagina er weer is. | src/calc/iack.js | – | laag | Tabel gelijk aan de bron. | – | OPEN | – |
| INH-12 | P1 | zzp | Mkb-winstvrijstelling 2027 heeft nog geen officiële bron; we rekenen door met 12,7%. | Nakijken zodra de pagina 2027 van de Belastingdienst er is. | src/calc/params.js, src/calc/zzp.js | – | laag | Percentage met bron. | – | OPEN | – |
| INH-13 | P1 | buddy | herkenSituatie zet ‘samenwonen’ en ‘wij’ om in toeslagpartner = ja. Dat klopt niet zonder samenlevingscontract, kind, koopwoning of partnerpensioen. | Alleen bij getrouwd, geregistreerd partner of toeslagpartner op ja; anders ernaar vragen of beide uitkomsten noemen. | src/calc/vraagbaak.js | – | laag | ‘Ik woon samen’ geeft geen stille aanname. | – | OPEN | – |
| INH-15 | P1 | terugbetalen | Invorderingsrente 4,3% staat er met ‘sinds 1 januari 2026’. Niet gecontroleerd of die in 2027 gelijk blijft. | Controleren bij de Belastingdienst. | src/site/pages.js | – | laag | Percentage 2027 met bron. | – | OPEN | – |
| INH-10 | P1 | kinderbijslag 2027 | Bedragen voor 2027 zijn nog niet gepubliceerd. | Overnemen zodra de SVB ze publiceert. | src/calc/params.js | – | laag | Officieel bedrag met bron. | – | BLOCKED | – |
| INH-03 | P1 | kinderopvangtoeslag | 2026 werd benaderd met 5 punten uit de tabel. | Volledige officiële tabel van 69 klassen. | src/calc/params.js, src/calc/toeslagen.js, src/site/pages.js | – | laag | Percentages gelijk aan de tabel. | test/feiten-toeslagen.test.js | DONE | ca928e1 |
| INH-04 | P1 | zzp en snelcheck | Toeslagbewaker en snelcheck rekenden altijd met 2026, ook in 2027. | Toeslagbewaker rekent met het lopende jaar en de zelfstandigenaftrek van dat jaar; snelcheck met het nieuwste jaar. | src/calc/zzp.js, src/calc/snelcheck-motor.js, src/calc/params.js, src/site/pages.js | – | laag | Uitkomst volgt het jaar. | test/feiten-toeslagen.test.js, test/pro-zzp.test.js, test/snelcheck.test.js | DONE | ca928e1 |
| INH-05 | P1 | zorgtoeslag | Hoogste inkomen 2027 stond op drie manieren op de site (€ 43.000, € 54.000, € 54.300). | Overal het officiële bedrag: € 43.017 en € 54.290. | src/calc/params.js, src/site/tabellen.js, src/site/pages.js, src/site/pages-en.js | – | laag | Een bedrag op alle pagina's. | test/feiten-toeslagen.test.js | DONE | ca928e1 |
| INH-06 | P1 | huurtoeslag | Site zei dat jouw leeftijd (onder 21) telt; officieel telt de oudste bewoner. Ook ontbraken de eis van een eigen douche of bad en de regel voor vluchtelingen uit Oekraïne vanaf 2027. | Teksten aangepast; melding bij de uitkomst als er meer volwassenen zijn. | src/site/pages.js, src/site/pages-en.js, src/i18n/nl.js, src/i18n/en.js, src/calc/toeslagen.js | – | laag | Teksten volgen de bron. | test/feiten-toeslagen.test.js | DONE | ca928e1 |
| INH-07 | P1 | vermogensgrenzen | /vermogensgrens-toeslagen/ zei ‘plus € 39.480 per medebewoner’, alsof je mag optellen. | Aparte uitleg: elke medebewoner heeft een eigen grens; vermogen van kinderen onder 18 telt bij jou. | src/site/pages.js | – | laag | Pagina spreekt de rekenhulp niet tegen. | gebouwde pagina gelezen | DONE | ca928e1 |
| INH-08 | P1 | kindgebonden budget en kinderbijslag | Automatisch zou alleen met zorgtoeslag gelden; het extra bedrag bij 12 en 16 had geen ingangsdatum; een kind van 16 of 17 zou niet te veel mogen verdienen. | Teksten verbeterd in Nederlands en Engels (ingangsdatum bij 12 en 16 alleen in het Nederlands). | src/site/pages.js, src/site/pages-en.js | – | laag | Teksten volgen de bron. | gebouwde pagina gelezen | DONE | ca928e1 |
| INH-09 | P1 | jaarovergang | Zinnen die op 1 januari 2027 niet meer klopten: ‘geef dat vóór 1 januari door’, ‘gaat omlaag’, vaste controledatum, Engelse termijn over 2025, disclaimer met alleen 2026. | Teksten die ook in 2027 kloppen; de Engelse zin over 2025 verdwijnt vanzelf. | src/site/pages.js, src/site/pages-en.js, src/site/juridisch.js | – | laag | Site gebouwd met klok op 1 januari 2027 klopt voor de toeslagpagina's. | bouw en 665 tests met de klok op 2027-01-01 | DONE | ca928e1 |
| INH-14 | P1 | overstappen | /zorgverzekering-overstappen/ en /besparen/ zeggen na 1 januari 2027 nog ‘Overstappen kan tot en met 31 december 2026’. | Het jaartal komt uit de datum van de dagelijkse bouw | src/site/pages.js, src/site/stappen.js | – | laag | Klopt met de klok op 1 januari 2027. | Site gebouwd met de klok op 2 januari 2027: overal 31 december 2027 | DONE | – |
| EER-08 | P2 | Bedragen 2027 | Kinderbijslag, aftrek zorgkosten, erfbelasting en enkele CAK-bedragen voor 2027 zijn nog niet officieel gepubliceerd | De dagelijkse controle zet ze live zodra ze officieel zijn; tot die tijd staat het jaar 2026 erbij | src/calc/officieel-data.js | publicatie door SVB, Belastingdienst en CAK | middel | Elk bedrag voor 2027 heeft een officiële bron | test/jaar-2027.test.js | BLOCKED | – |
| INH-16 | P2 | formulieren | P2 en P3 zijn overgeslagen, zoals een vraag naar de toeslagpartner in het losse huurtoeslagformulier. | Later bekijken. | src/site/forms.js | – | laag | Vraag naar de toeslagpartner staat in het losse formulier, of een bewuste keuze om dat niet te doen | – | DEFERRED | – |

## Batch 2: Navigatie

| ID | Prio | Onderdeel | Probleem | Oplossing | Bestanden | Afhankelijk van | Risico | Goed als | Tests | Status | Commit |
|---|---|---|---|---|---|---|---|---|---|---|---|
| PLAN-02 | P1 | Navigatie | Het menu gebruikte namen die een nieuwe bezoeker niet kent (BriefBuddy, Helder), en professionals stonden tussen bezoekers | Menu zegt wat je er doet, uitleg per onderdeel op de telefoon, hulpverleners apart | src/i18n/nl.js, src/site/layout.js | – | laag | Alle menulinks bestaan nog; elke naam is te begrijpen zonder uitleg; test op telefoon en laptop | test/e2e/site.e2e.js | TESTING | f66058e |

## Batch 3: Startpagina

| ID | Prio | Onderdeel | Probleem | Oplossing | Bestanden | Afhankelijk van | Risico | Goed als | Tests | Status | Commit |
|---|---|---|---|---|---|---|---|---|---|---|---|
| PLAN-03 | P1 | Startpagina | De briefroute stond pas halverwege, en nergens was te zien hoe het werkt; de drie stappen waren geen stappen | Twee ingangen in het eerste scherm, zo werkt het in drie plaatjes, en drie soorten hulp zonder nummers | build.js, src/site/thuis.js, src/site/stappen.js, src/site/ontwerp.css | – | laag | Beide ingangen staan in het eerste scherm op vier maten; de Snelcheck begint daar ook; alle bestaande blokken en foto’s staan er nog | test/e2e/site.e2e.js | TESTING | f66058e |

## Batch 4: ToeslagenRadar

| ID | Prio | Onderdeel | Probleem | Oplossing | Bestanden | Afhankelijk van | Risico | Goed als | Tests | Status | Commit |
|---|---|---|---|---|---|---|---|---|---|---|---|
| PLAN-04 | P1 | ToeslagenRadar | De Radar, Snelcheck, Kansencheck en volledige check lijken voor een bezoeker op elkaar | Vragen, uitslag en volgende stap nalopen; verschil duidelijk maken; matrix van minstens 25 situaties | – | PLAN-01a | middel | De Radar spreekt de rekenhulpen nergens tegen; elke uitslag toont waarom, wat ontbreekt, de volgende stap en de officiële aanvraag | – | OPEN | – |

## Batch 5: BriefBuddy

| ID | Prio | Onderdeel | Probleem | Oplossing | Bestanden | Afhankelijk van | Risico | Goed als | Tests | Status | Commit |
|---|---|---|---|---|---|---|---|---|---|---|---|
| PLAN-05 | P1 | BriefBuddy | De zes stappen uit de opdracht zijn nog niet als geheel getoetst met onbekende, tegenstrijdige en misleidende brieven | Doorlopen met minstens 15 soorten verzonnen brieven, plus misbruik, persoonsgegevens en uitval van het AI-model | – | PLAN-01b | middel | Onzekerheid is zichtbaar, een antwoord is altijd een concept, persoonsgegevens gaan niet mee, uitval geeft een bruikbare melding | – | OPEN | – |
| EER-03 | P1 | BriefBuddy, foto | De fotolezer is alleen getest met nagemaakte foto's, niet met echte brieven op een echte telefoon | Proef met echte brieven door de eigenaar; de foto zelf wordt nergens heen gestuurd | public/js/brief-foto.js | eigenaar met een telefoon en een echte brief | middel | Vijf echte brieven op twee telefoons: goede foto's juist gelezen, slechte geweigerd | test/e2e/brief-foto.e2e.js (nagemaakte foto's) | BLOCKED | – |

## Batch 6: Mijn Buddy en Helder

| ID | Prio | Onderdeel | Probleem | Oplossing | Bestanden | Afhankelijk van | Risico | Goed als | Tests | Status | Commit |
|---|---|---|---|---|---|---|---|---|---|---|---|
| PLAN-06a | P1 | Mijn Buddy | Niet getoetst of bezoekers snappen wat het is, en wat er gebeurt bij volle of geblokkeerde opslag | Aanbieden op het juiste moment, lege toestand, bewaren, overzetten en wissen nalopen | – | – | laag | Werkt zonder account; niets raakt stil kwijt; duidelijk wat waar bewaard wordt | – | OPEN | – |
| PLAN-06b | P1 | Helder | Helder moet eerlijk zijn als hij iets niet weet, en bij nood naar de juiste hulp verwijzen | Toetsen met minstens 120 echte vragen, ook met typefouten, buiten het onderwerp en in noodsituaties | – | – | laag | Bestaande lat van 156 van 160 blijft gehaald; geen verzonnen antwoorden; nood leidt naar de juiste hulp | – | OPEN | – |
| EER-04 | P3 | Helder in het Engels | Helder kent alleen Nederlands; Engelse pagina's hebben daarom geen knop | Eerst gebruik van de Engelse pagina's meten, dan pas vertalen | src/calc/vraagbaak.js | genoeg bezoek op /en/ | middel | Besluit op grond van gemeten gebruik | – | DEFERRED | – |

## Batch 7: Aanvullende producten en doelgroepen

| ID | Prio | Onderdeel | Probleem | Oplossing | Bestanden | Afhankelijk van | Risico | Goed als | Tests | Status | Commit |
|---|---|---|---|---|---|---|---|---|---|---|---|
| PLAN-07a | P2 | Vaste lasten | Duidelijk moet zijn wat er wordt vergeleken, door wie en wanneer wij een vergoeding krijgen | Pagina’s nalopen en verbeteren, met label Partnerlink | – | – | laag | Vergoeding en voorwaarden staan bij elke vergelijking; teksten kloppen ook op 1 januari | – | OPEN | – |
| PLAN-07b | P2 | Gemeente, zzp, ouders en zorg | Nieuwe bezoekers zien niet altijd waarom dit op een toeslagensite staat | Doel, bron en datum per pagina nalopen | – | – | laag | Elke pagina zegt in het eerste scherm wat je eraan hebt | – | OPEN | – |
| PLAN-07c | P2 | Hulpverleners en organisaties | Claims moeten precies kloppen met wat de functie doet | Eigen route, privacy en pilotstatus nalopen | – | – | laag | Geen claim zonder werkende functie; volgende stap is duidelijk | – | OPEN | – |
| EER-01 | P2 | Partners | Voor zorgverzekeringen, verzekeringen, laadpaal, verduurzamen en verhuizen is nog geen goedgekeurde partner | De dagelijkse partneragent meldt aan en zet een link live zodra een adverteerder goedkeurt | scripts/partners, data/partners | goedkeuring door adverteerders bij Daisycon, TradeTracker en Awin | laag | Elk onderwerp heeft een goedgekeurde partner of een bewuste keuze om er geen te hebben | test/partners.test.js | BLOCKED | – |
| EER-05 | P3 | Gemeentepagina's | Kwijtschelding en bijzondere bijstand staan nog niet per gemeente op een eigen pagina | Zelfde aanpak als de inkomenstoeslag, als die pagina's bezoek trekken | src/site/gemeente-pages.js | meting tot 27 april 2027 | laag | Besluit op grond van gemeten bezoek | – | DEFERRED | – |
| EER-06 | P3 | Radar voor organisaties | Organisaties kunnen de Radar niet in hun eigen huisstijl gebruiken | Pas bouwen na drie serieuze aanvragen | – | drie serieuze aanvragen | laag | Drie organisaties vroegen erom | – | DEFERRED | – |
| EER-07 | P3 | Abonnementen en licenties | Betaalde diensten vereisen een inschrijving bij de KvK, die de eigenaar bewust niet wil | Uit laten; besluit opnieuw op 31 maart 2027 | – | besluit eigenaar | laag | Besluit van de eigenaar | – | DEFERRED | – |

## Batch 8: SEO en content

| ID | Prio | Onderdeel | Probleem | Oplossing | Bestanden | Afhankelijk van | Risico | Goed als | Tests | Status | Commit |
|---|---|---|---|---|---|---|---|---|---|---|---|
| PLAN-08 | P1 | SEO en content | Overlap tussen pagina’s, links en gegevens nog niet volledig nagelopen | Alle vindbare pagina’s controleren; per zoekvraag één hoofdpagina; links herstellen | scripts/seo-controle.js, scripts/seo-extern.js | – | laag | Regels voor titel, omschrijving, h1, canonical, taal, sitemap en links worden bij elke publicatie getest | – | OPEN | – |
| EER-09 | P3 | Engelse teksten | De Engelse pagina's zijn niet nagelezen door een moedertaalspreker | Laten nalezen door iemand die het Engels als moedertaal heeft | src/site/pages-en.js, src/i18n/en.js | een persoon die dit wil doen | laag | Nagelezen en verwerkt | – | BLOCKED | – |

## Batch 9: Conversie en meten

| ID | Prio | Onderdeel | Probleem | Oplossing | Bestanden | Afhankelijk van | Risico | Goed als | Tests | Status | Commit |
|---|---|---|---|---|---|---|---|---|---|---|---|
| PLAN-09 | P2 | Conversie en meten | Niet elke stap uit de opdracht wordt gemeten | Meetplan met vaste lijst van gebeurtenissen, nooit persoonlijke inhoud | – | – | laag | docs/TOESLAGBUDDY_MEETPLAN.md bestaat; een test houdt vrije tekst tegen | – | OPEN | – |
| EER-02 | P2 | AdSense | Advertenties staan technisch klaar maar leveren niets op zolang Google de site niet heeft goedgekeurd | Wachten op Google; daarna inkomsten meenemen in de vergelijking per maand | src/site/layout.js | goedkeuring Google | laag | Google heeft de site goedgekeurd en de inkomsten staan in het beheer | test/monetization.test.js | BLOCKED | – |

## Batch 10: Toegankelijkheid en vormgeving

| ID | Prio | Onderdeel | Probleem | Oplossing | Bestanden | Afhankelijk van | Risico | Goed als | Tests | Status | Commit |
|---|---|---|---|---|---|---|---|---|---|---|---|
| PLAN-10 | P1 | Toegankelijkheid en vormgeving | Automatische controle dekt toetsenbord, schermlezer, zoom en doelgrootte niet | Hoofdroutes met toetsenbord, 320 pixels, 200% zoom en schermlezerboom nalopen; vormgeving gelijk trekken | – | – | laag | Hoofdroutes zijn zonder muis te doen; wat niet met echte hulpmiddelen is getest, staat erbij | – | OPEN | – |

## Batch 11: Techniek en beveiliging

| ID | Prio | Onderdeel | Probleem | Oplossing | Bestanden | Afhankelijk van | Risico | Goed als | Tests | Status | Commit |
|---|---|---|---|---|---|---|---|---|---|---|---|
| PLAN-11 | P1 | Techniek en beveiliging | Lint en typecontrole ontbreken; rechten, invoer en limieten zijn niet in één keer nagelopen | Lint en typecontrole toevoegen, afhankelijkheden, database-rechten, invoer, limieten en workflows nalopen | – | – | middel | Build, lint, typecontrole en alle tests slagen; geen open kritieke bevinding | – | OPEN | – |

## Batch 12: Integrale eindcontrole

| ID | Prio | Onderdeel | Probleem | Oplossing | Bestanden | Afhankelijk van | Risico | Goed als | Tests | Status | Commit |
|---|---|---|---|---|---|---|---|---|---|---|---|
| PLAN-12a | P0 | Integrale eindcontrole | Losse delen kunnen elkaar beïnvloeden | Alle unit-, database- en browsertests, vergelijking met de nulmeting, en de hoofdroutes van begin tot eind | – | alle andere punten | laag | Alle tests slagen; niets van functies, adressen of beeld is verdwenen | – | OPEN | – |
| PLAN-12b | P1 | Eindrapport | De opdracht vraagt aantallen, voor en na, risico’s en scores | Rapport met de vijftien onderdelen en dertien onderbouwde scores van hoofdstuk 19 | – | PLAN-12a | laag | Elk cijfer is terug te vinden in deze lijst of het testrapport; geen verzonnen resultaten | – | OPEN | – |
| PLAN-12c | P1 | Publicatie | De opdracht zegt: publiceer niet automatisch naar productie | Na het eindrapport beslist de eigenaar of het live gaat | – | PLAN-12b | laag | Toestemming van de eigenaar | – | BLOCKED | – |

