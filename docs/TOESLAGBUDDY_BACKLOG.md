# Centrale backlog van ToeslagBuddy

_Gemaakt met `node scripts/backlog.js` uit `docs/optimalisatie/*.json`. Pas de lijsten aan, niet dit bestand._

Deze lijst is leidend. Oudere besluiten en geschiedenis staan in [backlog.md](backlog.md).

## Stand

| Prioriteit | Totaal | IN_PROGRESS | TESTING | OPEN | BLOCKED | DEFERRED | DONE |
|---|---|---|---|---|---|---|---|
| P0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| P1 | 1 | 0 | 0 | 0 | 1 | 0 | 0 |
| P2 | 3 | 0 | 0 | 0 | 3 | 0 | 0 |
| P3 | 5 | 0 | 0 | 0 | 1 | 4 | 0 |
| **Totaal** | 9 | 0 | 0 | 0 | 5 | 4 | 0 |

## Nog niet klaar

| ID | Prio | Batch | Onderdeel | Probleem | Oplossing | Status | Reden |
|---|---|---|---|---|---|---|---|
| EER-03 | P1 | 5 | BriefBuddy, foto | De fotolezer is alleen getest met nagemaakte foto's, niet met echte brieven op een echte telefoon | Proef met echte brieven door de eigenaar; de foto zelf wordt nergens heen gestuurd | BLOCKED | Kan alleen met een echte telefoon |
| EER-01 | P2 | 7 | Partners | Voor zorgverzekeringen, verzekeringen, laadpaal, verduurzamen en verhuizen is nog geen goedgekeurde partner | De dagelijkse partneragent meldt aan en zet een link live zodra een adverteerder goedkeurt | BLOCKED | Wacht op goedkeuring van adverteerders |
| EER-02 | P2 | 9 | AdSense | Advertenties staan technisch klaar maar leveren niets op zolang Google de site niet heeft goedgekeurd | Wachten op Google; daarna inkomsten meenemen in de vergelijking per maand | BLOCKED | Wacht op Google |
| EER-08 | P2 | 1 | Bedragen 2027 | Kinderbijslag, aftrek zorgkosten, erfbelasting en enkele CAK-bedragen voor 2027 zijn nog niet officieel gepubliceerd | De dagelijkse controle zet ze live zodra ze officieel zijn; tot die tijd staat het jaar 2026 erbij | BLOCKED | Wacht op officiële publicatie |
| EER-09 | P3 | 8 | Engelse teksten | De Engelse pagina's zijn niet nagelezen door een moedertaalspreker | Laten nalezen door iemand die het Engels als moedertaal heeft | BLOCKED | Vraagt een persoon |
| EER-04 | P3 | 6 | Helder in het Engels | Helder kent alleen Nederlands; Engelse pagina's hebben daarom geen knop | Eerst gebruik van de Engelse pagina's meten, dan pas vertalen | DEFERRED | Geen bewezen behoefte |
| EER-05 | P3 | 7 | Gemeentepagina's | Kwijtschelding en bijzondere bijstand staan nog niet per gemeente op een eigen pagina | Zelfde aanpak als de inkomenstoeslag, als die pagina's bezoek trekken | DEFERRED | Wacht op de meting van de huidige gemeentepagina's |
| EER-06 | P3 | 7 | Radar voor organisaties | Organisaties kunnen de Radar niet in hun eigen huisstijl gebruiken | Pas bouwen na drie serieuze aanvragen | DEFERRED | Nog geen aanvragen |
| EER-07 | P3 | 7 | Abonnementen en licenties | Betaalde diensten vereisen een inschrijving bij de KvK, die de eigenaar bewust niet wil | Uit laten; besluit opnieuw op 31 maart 2027 | DEFERRED | Besluit van de eigenaar: geen KvK |

## Batch 1: Inhoudelijke betrouwbaarheid

| ID | Prio | Onderdeel | Probleem | Oplossing | Bestanden | Afhankelijk van | Risico | Goed als | Tests | Status | Commit |
|---|---|---|---|---|---|---|---|---|---|---|---|
| EER-08 | P2 | Bedragen 2027 | Kinderbijslag, aftrek zorgkosten, erfbelasting en enkele CAK-bedragen voor 2027 zijn nog niet officieel gepubliceerd | De dagelijkse controle zet ze live zodra ze officieel zijn; tot die tijd staat het jaar 2026 erbij | src/calc/officieel-data.js | publicatie door SVB, Belastingdienst en CAK | middel | Elk bedrag voor 2027 heeft een officiële bron | test/jaar-2027.test.js | BLOCKED | – |

## Batch 5: BriefBuddy

| ID | Prio | Onderdeel | Probleem | Oplossing | Bestanden | Afhankelijk van | Risico | Goed als | Tests | Status | Commit |
|---|---|---|---|---|---|---|---|---|---|---|---|
| EER-03 | P1 | BriefBuddy, foto | De fotolezer is alleen getest met nagemaakte foto's, niet met echte brieven op een echte telefoon | Proef met echte brieven door de eigenaar; de foto zelf wordt nergens heen gestuurd | public/js/brief-foto.js | eigenaar met een telefoon en een echte brief | middel | Vijf echte brieven op twee telefoons: goede foto's juist gelezen, slechte geweigerd | test/e2e/brief-foto.e2e.js (nagemaakte foto's) | BLOCKED | – |

## Batch 6: Mijn Buddy en Helder

| ID | Prio | Onderdeel | Probleem | Oplossing | Bestanden | Afhankelijk van | Risico | Goed als | Tests | Status | Commit |
|---|---|---|---|---|---|---|---|---|---|---|---|
| EER-04 | P3 | Helder in het Engels | Helder kent alleen Nederlands; Engelse pagina's hebben daarom geen knop | Eerst gebruik van de Engelse pagina's meten, dan pas vertalen | src/calc/vraagbaak.js | genoeg bezoek op /en/ | middel | Besluit op grond van gemeten gebruik | – | DEFERRED | – |

## Batch 7: Aanvullende producten en doelgroepen

| ID | Prio | Onderdeel | Probleem | Oplossing | Bestanden | Afhankelijk van | Risico | Goed als | Tests | Status | Commit |
|---|---|---|---|---|---|---|---|---|---|---|---|
| EER-01 | P2 | Partners | Voor zorgverzekeringen, verzekeringen, laadpaal, verduurzamen en verhuizen is nog geen goedgekeurde partner | De dagelijkse partneragent meldt aan en zet een link live zodra een adverteerder goedkeurt | scripts/partners, data/partners | goedkeuring door adverteerders bij Daisycon, TradeTracker en Awin | laag | Elk onderwerp heeft een goedgekeurde partner of een bewuste keuze om er geen te hebben | test/partners.test.js | BLOCKED | – |
| EER-05 | P3 | Gemeentepagina's | Kwijtschelding en bijzondere bijstand staan nog niet per gemeente op een eigen pagina | Zelfde aanpak als de inkomenstoeslag, als die pagina's bezoek trekken | src/site/gemeente-pages.js | meting tot 27 april 2027 | laag | Besluit op grond van gemeten bezoek | – | DEFERRED | – |
| EER-06 | P3 | Radar voor organisaties | Organisaties kunnen de Radar niet in hun eigen huisstijl gebruiken | Pas bouwen na drie serieuze aanvragen | – | drie serieuze aanvragen | laag | Drie organisaties vroegen erom | – | DEFERRED | – |
| EER-07 | P3 | Abonnementen en licenties | Betaalde diensten vereisen een inschrijving bij de KvK, die de eigenaar bewust niet wil | Uit laten; besluit opnieuw op 31 maart 2027 | – | besluit eigenaar | laag | Besluit van de eigenaar | – | DEFERRED | – |

## Batch 8: SEO en content

| ID | Prio | Onderdeel | Probleem | Oplossing | Bestanden | Afhankelijk van | Risico | Goed als | Tests | Status | Commit |
|---|---|---|---|---|---|---|---|---|---|---|---|
| EER-09 | P3 | Engelse teksten | De Engelse pagina's zijn niet nagelezen door een moedertaalspreker | Laten nalezen door iemand die het Engels als moedertaal heeft | src/site/pages-en.js, src/i18n/en.js | een persoon die dit wil doen | laag | Nagelezen en verwerkt | – | BLOCKED | – |

## Batch 9: Conversie en meten

| ID | Prio | Onderdeel | Probleem | Oplossing | Bestanden | Afhankelijk van | Risico | Goed als | Tests | Status | Commit |
|---|---|---|---|---|---|---|---|---|---|---|---|
| EER-02 | P2 | AdSense | Advertenties staan technisch klaar maar leveren niets op zolang Google de site niet heeft goedgekeurd | Wachten op Google; daarna inkomsten meenemen in de vergelijking per maand | src/site/layout.js | goedkeuring Google | laag | Google heeft de site goedgekeurd en de inkomsten staan in het beheer | test/monetization.test.js | BLOCKED | – |

