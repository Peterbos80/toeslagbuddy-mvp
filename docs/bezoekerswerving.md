# Bezoekers werven: keuze, experimenten en checklist

27 december 2026. Aanvulling op [vindbaarheid-audit.md](vindbaarheid-audit.md); wat daar staat, staat hier niet opnieuw.
Doel van de site: € 20.000 per jaar. Doel van dit plan: meer mensen die iets aan de site hebben. Alleen gratis middelen, geen spam, geen nepverkeer.

## 1. Kanalen gewogen

Score 1 (laag) tot 5 (hoog). Bij concurrentie en jouw tijd is 5 gunstig. **Dit zijn inschattingen**; half februari vervangen echte cijfers ze.

| Kanaal | Bereik | Past | Groei | Concurrentie | Snel | Gratis | Automatisch | Jouw tijd | Geld | Som |
|---|---|---|---|---|---|---|---|---|---|---|
| **Pagina's per gemeente** | 3 | 5 | 5 | 4 | 3 | 5 | 5 | 5 | 3 | **38** |
| **Zoekvragen rond de Radar** | 5 | 5 | 4 | 2 | 2 | 5 | 5 | 5 | 4 | **37** |
| **Oude adressen en vaste momenten** | 2 | 5 | 2 | 4 | 5 | 5 | 5 | 5 | 3 | **36** |
| **Rekenhulp op andere sites** | 3 | 5 | 5 | 4 | 2 | 5 | 4 | 4 | 4 | **36** |
| **AI-zoekmachines** | 3 | 4 | 5 | 3 | 2 | 5 | 5 | 5 | 3 | **35** |
| Mail en agenda | 1 | 5 | 3 | 5 | 2 | 5 | 5 | 5 | 4 | 35 |
| Links van andere sites | 3 | 5 | 4 | 3 | 2 | 5 | 1 | 2 | 4 | 29 |
| YouTube | 3 | 3 | 3 | 2 | 2 | 5 | 1 | 3 | 2 | 24 |
| Instagram en Facebook | 2 | 3 | 2 | 2 | 2 | 5 | 3 | 3 | 2 | 24 |

De vijf vetgedrukte kanalen krijgen nu alle aandacht. Mail en agenda blijven aan, maar groeien pas mee als er bezoek is.

**Waarom gemeenten bovenaan staan:** elke gemeente heeft een eigen bedrag voor de individuele inkomenstoeslag. Dat staat verstopt in juridische teksten.
Wij lazen alle 361 regels en zetten bedrag en grens naast elkaar. We maken alleen een pagina als bedrag én grens duidelijk in de regel staan.
Zo ontstaan er geen lege of bijna gelijke pagina's.

## 2. Experimenten

| Experiment | Verwacht | Werkelijk | Oordeel op |
|---|---|---|---|
| 10% van het bezoek komt binnen op gemeentepagina's | 10% van de bekeken pagina's | telt de agent | 27 april 2027 |
| Radar wordt afgemaakt | 60% van wie begint | telt de agent | 28 maart 2027 |
| Radar laat een nieuwe kans zien | 70% van de uitslagen | telt de agent | 28 maart 2027 |

Bezoek per kanaal staat met verwachting en werkelijkheid in `/beheer/`. Cijfers komen nooit in deze openbare map.
Werkt het gemeente-experiment, dan volgen kwijtschelding en bijzondere bijstand op dezelfde manier. Werkt het niet, dan komen er geen pagina's bij.

## 3. Checklist

| Taak | Status | Wie | Integratie | Wat precies | Test | Resultaat |
|---|---|---|---|---|---|---|
| Oude adressen herstellen | ✅ | Claude | geen | de adressen van de vorige site die nog in Google stonden, sturen door | live nagekeken 27-12 | bezoekers uit Google komen weer goed uit |
| Combinatiekorting en belasting terug | ✅ | Claude | geen | twee pagina's, met einddatum 31 december | `belasting.e2e.js`, live | live |
| Radar als kern | ✅ | Claude | geen | zie [toeslagenradar.md](toeslagenradar.md) | `radar.e2e.js`, live | live |
| Pagina's per gemeente | ✅ gebouwd | Claude, daarna elke dinsdag automatisch | officiële regelingenbank | bedrag en grens lezen, twijfel weglaten | `gemeente-feiten.test.js` | wacht op bezoek |
| Drie pagina's per zoekvraag | ✅ gebouwd | Claude | geen | mislopen, met kinderen, per inkomen | `recht-vinden.e2e.js` | wacht op bezoek |
| Radar meten per vraag | ✅ gebouwd | agent cijfers | eigen teller | trechter in `/beheer/` en weekrapport | `zoekdata.test.js` | telt vanaf publicatie |
| Aanmelden bij Bing en andere | ✅ | dagelijkse publicatie | IndexNow | nieuwe pagina's worden vanzelf gemeld | logboek van de publicatie | werkt |
| Zoekcijfers Google | ⛔ | **jij**, 10 min | Search Console | [stap 3](vindbaarheid-doe-dit-zelf.md) | agent meldt “gekoppeld” | tot dan sturen we op bezoek, niet op zoekvragen |
| Zoekcijfers Bing | ⛔ | **jij**, 2 min | Bing Webmaster | [stap 2](vindbaarheid-doe-dit-zelf.md) | idem | idem |
| Https afdwingen | ⛔ | **jij**, 1 min | GitHub Pages | [stap 1](vindbaarheid-doe-dit-zelf.md) | agent controleert elke dag | open |
| Rekenhulp in de WordPress-winkel | ⛔ | **jij**, 15 min | wordpress.org | besluit staat in `/beheer/` | pluginpagina bestaat | open |
| Tip aan lokale media | klaar om te sturen | **jij**, als je wilt | geen | tekst E in [outreach.md](outreach.md) | – | hoogstens één per week |

## 4. Elke week

Dit doen de bestaande agents al; er is geen nieuwe agent bij gekomen. Meten (dagelijks) → uitval en groei zoeken → hoogstens drie verbeteringen kiezen → bouwen en testen →
na vier weken vergelijken → terugdraaien als het slechter is. Zie [agents.md](agents.md).
