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

## 2b. Eén route langs vier checks (29 december 2026)

| Check | Wat vul je in | Wat krijg je | Daarna |
|---|---|---|---|
| Snelcheck (startpagina) | drie vragen, niets typen | of je kans maakt op een toeslag | de Radar gaat verder met je antwoorden |
| **ToeslagenRadar** | zes korte stappen, wat al bekend is wordt overgeslagen | alles wat bij je past, met bedrag, uitleg en waar je aanvraagt | aanvragen, of precies narekenen |
| Toeslagen narekenen (`/#check` en de losse rekenhulpen) | precieze bedragen | het bedrag per toeslag, ook voor vorig jaar | aanvragen, of verder in de Radar |
| Kansencheck (`/kansen/`) | alleen aanvinken | een lijst zonder bedragen | de Radar neemt je keuzes over |

- Wat er meegaat, staat op één plek: `src/calc/radar-route.js`. Alleen in dit tabblad, alleen na een klik, nooit in het adres.
- Wat een rekenhulp niet vroeg, vult de Radar niet stil in. Zo is het inkomen bij de huurtoeslag van het hele huishouden; met twee volwassenen vraagt de Radar dan opnieuw naar partner en inkomen.
- `test/radar-matrix.test.js` legt 34 situaties vast waarin Radar, Snelcheck, Kansencheck en rekenhulpen hetzelfde moeten zeggen.
- Elke regel zegt: waarom jij, wat we nog niet weten of de voorwaarde, hoe je het regelt, wat je nodig hebt, wanneer je opnieuw kijkt en de officiële aanvraagpagina.

## 3. Uitvoeringsplan

| Fase | Wat | Klaar als | Stand |
|---|---|---|---|
| 1 | Controle van alles wat er al is | geen dubbele functie | ✅ |
| 2 | Eén intake in zes korte stappen, zelfde rekenmotor | uitkomst gelijk aan de losse rekenhulpen (`test/radar.test.js`) | ✅ live |
| 3 | Uitslag met bedrag, zekerheid, volgende stap en officiële link | elke regel heeft een volgende stap | ✅ live |
| 3b | Bedrag en inkomensgrens van je gemeente | uit de officiële regel gelezen, twijfel wordt weggelaten | ✅ live |
| 4 | Pagina's per zoekvraag die naar de Radar leiden | zie hieronder | ✅ live |
| 4b | Een passend blok naar de Radar op 24 pagina's over geld, met de situatie alvast ingevuld | elke pagina uit de lijst heeft er precies één (`test/radar.test.js`) | ✅ live |
| 4c | De Radar als eerste knop na de snelle check, ook in de rekenhulp op andere sites; alleen rekenen blijft ernaast | antwoorden gaan mee | ✅ live |
| 5 | Terugkomen: bewaren, agenda, melding als er iets nieuws is | alleen na eigen keuze | ✅ live |
| 5b | Jaarlijkse Geldcheck: elk jaar op 5 januari een herinnering in de agenda en per mail, met de Radar als knop | dubbele aanmelding, afmeldlink | ✅ eerste keer 5 januari 2027 |
| 5c | Is er iets veranderd? Alleen inkomen, huishouden, woning of kinderen opnieuw, met het verschil per maand en de tip om het binnen 4 weken door te geven | bewaarde lijst gaat mee | ✅ live |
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

Per kanaal tellen we wie op de Radar zelf binnenkwam, de uitslag zag en een nieuwe kans vond. Ook tellen we vanaf welke pagina mensen doorklikken naar de Radar.

**Wat we bewust niet meten:** omzet per persoon of per Radar-gebruiker. Daarvoor zou je iemand moeten volgen tot bij de partner.
Wel zichtbaar: hoeveel mensen vanuit de Radar doorgaan naar vaste lasten, en hoeveel er daar op een partner klikken.

## 5. Omzet: wat is er nodig voor € 20.000 per jaar?

De Radar is gratis en er staan geen partners in. Hij verdient indirect: meer bezoek, en een deel gaat door naar vaste lasten.
**Alle getallen zijn aannames** uit `data/agents/economie.json`. De agent vervangt ze door metingen zodra er genoeg geteld is.

| | Voorzichtig | Realistisch | Gunstig |
|---|---|---|---|
| Klikt op een partner | 1% | 2% | 4% |
| Sluit daarna iets af | 2% | 4% | 6% |
| Commissie per contract | € 15 | € 25 | € 40 |
| Opbrengst per 1.000 bezoeken | € 1,44 | € 15 | € 73 |
| **Bezoeken per maand, alleen met partners en advertenties** | 1,2 miljoen | 111.000 | 23.000 |
| **Met betalende organisaties erbij** | – | 20 organisaties en 78.000 bezoeken | 35 organisaties, geen extra bezoek nodig |

**Conclusie:** alleen partnerlinks vraagt heel veel bezoek. De kortste weg is bezoek via de Radar én organisaties die hem voor hun cliënten of klanten willen (fase 6b).
Nog niemand heeft daarvoor betaald; dat blijft een aanname tot de eerste klant.

## 6. Grenzen

- Kinderbijslag 2027 is nog niet gepubliceerd; tot die tijd staat erbij dat het bedrag van 2026 is.
- Niet elke gemeente schrijft het bedrag duidelijk op. Dan zegt de Radar dat, en verwijst naar de regel.
