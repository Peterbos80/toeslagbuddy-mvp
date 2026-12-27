# ToeslagenRadar: controle en uitvoeringsplan

27 december 2026. De Radar ([/toeslagenradar/](https://www.toeslagbuddy.nl/toeslagenradar/)) is de kern van ToeslagBuddy voor 2027.

> **Laat geen geld liggen. Ontdek welke toeslagen en regelingen mogelijk bij jouw situatie passen.**

Waarom dit de kern is: in 2023 bleef er € 1,4 miljard aan toeslagen liggen. Van wie recht had op zorgtoeslag vroeg 12,7% hem niet aan.
Mist iemand er één, dan mist hij er vaak meer. De onderzoekers raden aan om mensen over alle toeslagen tegelijk te informeren
([monitor in opdracht van Dienst Toeslagen, 18 november 2026](https://www.tweedekamer.nl/downloads/document?id=2026D63250)). Dat doet de Radar.

## 1. Controle: wat was er al?

| Onderdeel | Wat het deed | Wat de Radar ermee doet |
|---|---|---|
| Rekenhulpen (`src/calc`) | elk één toeslag, met officiële bedragen | zelfde rekenmotor, alles in één keer |
| Kansencheck `/kansen/` | regelingen zonder bedrag | zelfde lijst (`kansen.js`), nu met zekerheid en volgorde |
| Hulp van je gemeente | regels per postcode | zelfde gegevens, plus het bedrag van de inkomenstoeslag |
| BriefBuddy | brieven uitleggen en maken | volgende stap na een afwijzing of terugvordering |
| Mijn Buddy | overzicht en agenda | bewaren op het apparaat, alleen als je dat kiest |
| Helder | vragen beantwoorden | verwijst naar de Radar als iemand niet weet waar hij recht op heeft |
| CSV-check voor hulpverleners | meerdere cliënten | blijft apart: ander publiek, zelfde rekenmotor |

**Conclusie:** alles bestond, maar je moest je situatie op drie plekken invullen. Er is niets vervangen of verwijderd. Alle adressen werken nog.

## 2. Hoe zeker is een uitkomst?

| Label in de Radar | Betekenis | Voorbeeld |
|---|---|---|
| Uitgerekend | met de officiële formule en bedragen | zorgtoeslag, huurtoeslag |
| Kans | je past bij de belangrijkste voorwaarde, bedrag is een schatting | kwijtschelding |
| Nog één ding nodig | hangt af van iets dat we niet vroegen; dat staat erbij | Noodfonds Energie, inkomenstoeslag |
| De instantie beslist | niet betrouwbaar automatisch vast te stellen | bijzondere bijstand |

De Radar belooft nooit dat je recht hebt. In de Radar staan geen partnerlinks; partners hebben geen invloed op de uitslag. Er is geen BSN nodig en er gaat niets naar een server.

## 3. Uitvoeringsplan

| Fase | Wat | Klaar als | Stand |
|---|---|---|---|
| 1 | Controle van alles wat er al is | geen dubbele functie | ✅ |
| 2 | Eén intake met zes vragen, zelfde rekenmotor | uitkomst gelijk aan de losse rekenhulpen (`test/radar.test.js`) | ✅ live |
| 3 | Uitslag met bedrag, zekerheid, volgende stap en officiële link | elke regel heeft een volgende stap | ✅ live |
| 3b | Bedrag en inkomensgrens van je gemeente | uit de officiële regel gelezen, twijfel wordt weggelaten | ✅ gebouwd |
| 4 | Pagina's per zoekvraag die naar de Radar leiden | zie hieronder | ✅ gebouwd |
| 5 | Terugkomen: bewaren, agenda, melding als er iets nieuws is | alleen na eigen keuze | ✅ live |
| 5b | Jaarlijkse Geldcheck: elk jaar op 5 januari een herinnering in de agenda en per mail, met de Radar als knop | dubbele aanmelding, afmeldlink | ✅ eerste keer 5 januari 2027 |
| 6 | Na de uitslag door naar `/besparen/`, waar de partners staan | geen partnerlinks in de Radar zelf, doorklik apart geteld | ✅ energie, internet en mobiel; voor zorgverzekeringen heeft geen van de twee netwerken een campagne |
| 6b | Radar voor organisaties in hun huisstijl | pas na minstens drie serieuze aanvragen | wacht op vraag |

### Zoekvragen en pagina's

| Zoekvraag | Pagina |
|---|---|
| Welke toeslagen heb ik recht op? | `/toeslagenradar/` |
| Welke toeslagen kan ik aanvragen? | `/toeslagen-aanvragen/` |
| Welke financiële regelingen mis ik? | `/toeslagen-mislopen/` (nieuw) |
| Heb ik recht op huurtoeslag? | `/huurtoeslag-berekenen/` |
| Welke toeslagen kan ik krijgen met kinderen? | `/toeslagen-met-kinderen/` (nieuw) |
| Hoeveel toeslag bij mijn inkomen? | `/toeslagen-per-inkomen/` (nieuw) |
| Welke regelingen zijn er voor mijn gemeente? | `/regelingen-gemeente/`, `/individuele-inkomenstoeslag/` en de pagina per gemeente (nieuw) |
| Hoeveel geld kan ik besparen? | `/besparen/` |

## 4. Meten

Elke dag geteld, zonder iemand te herkennen: bekeken, begonnen, door per vraag, uitslag gezien, **nieuwe kans gezien**, doorgeklikt, door naar vaste lasten en teruggekomen.
Dit staat in `/beheer/` onder *Groei* en elke maandag in het weekrapport. De agent noemt de vraag met de meeste uitval vanaf 30 mensen.
Twee experimenten lopen vanaf 28 december: 60% maakt de Radar af, en 70% ontdekt een nieuwe kans (`data/agents/experimenten.json`).

## 5. Grenzen

- Kinderbijslag 2027 is nog niet gepubliceerd; tot die tijd staat erbij dat het bedrag van 2026 is.
- Niet elke gemeente schrijft het bedrag duidelijk op. Dan zegt de Radar dat, en verwijst naar de regel.
