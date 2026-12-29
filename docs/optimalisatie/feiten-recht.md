# Feiten over recht: termijnen, bezwaar, betalen en incasso

Controle van batch 1, alleen wat iemand geld, een termijn of een recht kan kosten (P0 en P1). Controledatum van alles hieronder: **29 december 2026**.

**Soort:** W = wettelijke regel, O = officiële uitvoering, U = algemene uitleg, E = eigen interpretatie, I = indicatie.
**Oordeel:** klopt = stond al goed, aangepast = in deze ronde verbeterd, onzeker = niet (volledig) te bevestigen.
**Bron met (z):** alleen gelezen via een zoekresultaat van de officiële site. De pagina zelf was niet te openen.

Afkortingen: BD = `https://www.belastingdienst.nl/wps/wcm/connect/nl`, RO = `https://www.rijksoverheid.nl`, CAK = `https://www.hetcak.nl`, ACM = `https://consument.acm.nl`, TK = `https://www.tweedekamer.nl/downloads/document`.

Niet te openen vanaf deze werkplek: wetten.overheid.nl, cjib.nl, om.nl, uwv.nl, duo.nl, juridischloket.nl. Wetsartikelen zijn daarom gelezen via Kamerstukken, Rijksoverheid of een zoekresultaat.

## Bezwaar en beroep

| Bewering | Plek | Soort | Bron | Geldig | Oordeel |
|---|---|---|---|---|---|
| Bezwaar: 6 weken na de datum op de brief (2 juli wordt 13 augustus) | `BEZWAAR_DAGEN`, alle soorten met `termijn: 'bezwaar'` | W | BD/bezwaar-en-beroep/content/wanneer-bericht-over-bezwaar | doorlopend | klopt |
| Per post is op tijd: binnen 6 weken verstuurd en hoogstens een week later binnen | `/brief-maken/` | O | zelfde bron | doorlopend | aangepast: er stond ‘moet uiterlijk X binnen zijn’ |
| Laatste dag in het weekend of op een feestdag: de eerstvolgende werkdag telt nog | `eersteWerkdag`, `laatsteDag` | W | Algemene termijnenwet art. 1 en 3 (z), RO vraag over feestdagen en termijnen (z) | doorlopend | aangepast: de site zei te vroeg ‘voorbij’. We tonen eerst de strengste datum |
| Noemt de brief zelf een kortere termijn, dan geldt die | `kortereBezwaartermijn` | E | eigen voorzichtigheid: nooit een latere datum tonen dan de brief | doorlopend | aangepast |
| Voorlopig bezwaar: op tijd sturen, redenen later | `/brief-maken/`, doel ‘meer tijd’ | O | BD/bezwaar-en-beroep/content/eisen-bezwaar | doorlopend | klopt |
| Te laat door iets waar je niets aan kon doen: toch sturen en uitleggen | `teLaatVoor` | U | RO/documenten/vraag-en-antwoord/bezwaar-en-beroep/bezwaar-tegen-beslissing-overheid | doorlopend | aangepast, met sociaal raadslieden en Het Juridisch Loket |
| Overheid beslist in 6 of 12 weken, mag 6 weken langer; daarna ingebrekestelling, 2 weken, dwangsom | `/brief-maken/`, wachten op antwoord | W | RO/documenten/vraag-en-antwoord/bezwaar-en-beroep/beslissing-aanvraag-bezwaar-te-laat | doorlopend | klopt |
| UWV: stopt je Ziektewet omdat je weer kunt werken, dan vaak 2 weken | `uwv-besluit`, `/brief-maken/` | W | uwv.nl over de bezwaartermijn (z), art. 75k Ziektewet (z) | doorlopend | aangepast: er stond alleen 6 weken |
| Besluiten van SVB, DUO en UWV: 6 weken | `svb-*`, `duo-aflossen`, `uwv-besluit` | W | algemene regel, RO bezwaar | doorlopend | klopt als algemene regel; per organisatie niet te openen |

## Toeslagen

| Bewering | Plek | Soort | Bron | Geldig | Oordeel |
|---|---|---|---|---|---|
| Bezwaar tegen terugvordering, voorschot en definitieve berekening; adres; 12 + 6 weken beslistermijn | `brieven.js`, `/brief-maken/` | O | BD, bezwaarpagina's toeslagen | doorlopend | klopt |
| Herziening tot 5 jaar na het toeslagjaar, en minstens 1 jaar na een late berekening; moet binnen zijn; 8 + 6 weken | `termijn('herziening')` | O | BD, herziening toeslagen | doorlopend | klopt |
| Uitstel van betaling bij bezwaar, meestal; niet bij zelf doorgegeven fouten of een boete | `/brief-maken/` | O | BD, bezwaar tegen terugbetalen | doorlopend | klopt |
| Betalingsregeling: hoogstens 24 maanden, start met de eerste betaling | `terugbetalen.js` | O | BD/toeslag-terugbetalen/content/kan-ik-een-betalingsregeling-krijgen | doorlopend | klopt |
| Persoonlijke regeling als dat te veel is; antwoord binnen 8 weken | `terugbetalen.js` | O | BD/toeslag-terugbetalen/content/persoonlijke-betalingsregeling-toeslagen | doorlopend | klopt |
| Herinnering 10 werkdagen, aanmaning 14 dagen, dwangbevel 2 dagen | `terugbetalen.js` | O | BD/toeslag-terugbetalen/content/ik-heb-niet-op-tijd-betaald-wat-nu | doorlopend | klopt |
| Verrekenen: je betaalt niets, het wordt ingehouden | `verrekenen` | O | BD, minder toeslag door verrekenen | doorlopend | klopt; niet compleet, zie REC-16 |
| Matiging en hardheid bij terugvordering | staat niet op de site | – | niet onderzocht | – | onzeker, zie REC-18 |

## Belastingdienst

| Bewering | Plek | Soort | Bron | Geldig | Oordeel |
|---|---|---|---|---|---|
| Tegen een voorlopige aanslag kan geen bezwaar; je wijzigt hem | `ib-voorlopig`, `/brief-maken/` | W | BD/bezwaar-en-beroep/content/eisen-bezwaar | doorlopend | aangepast: de brieflezer had dit goed, de briefmaker waarschuwde niet |
| Te laat: verzoek om (ambtshalve) vermindering, binnen 5 jaar ontvangen | `teLaatVoor`, `maakAntwoord` | W | BD/bezwaar-en-beroep/content/te-laat-voor-bezwaar-wat-nu | aanslag 2021: tot en met 31 december 2026 | aangepast: er kwam een bezwaarbrief die niet meer kon werken |
| Betalingsregeling meestal in hoogstens 12 maanden; kort uitstel hoogstens 4 maanden | `routeVoor('belastingdienst', 'betalen')` | O | BD/betalenenontvangen/content/betalingsregeling-aanvragen-particulier | doorlopend | aangepast: ontbrak |
| Geen betalingsregeling voor een voorlopige aanslag van dit jaar | idem, `ib-voorlopig/betalen` | O | BD/betalenenontvangen/content/ik-kan-mijn-belasting-nu-niet-betalen-kan-ik-uitstel-krijgen | doorlopend | aangepast: ontbrak |
| Invorderingsrente 4,3% sinds 1 januari 2026 | `RENTE`, `terugbetalen.js` | O | BD/betalenenontvangen/content/betalingsregeling-bijzonder-uitstel-en-invorderingsrente | het voorbeeld op die pagina rekent met 4,3% tot en met 30 september 2027 | klopt, ook voor 2027 zoals nu bekend |

## CJIB en Openbaar Ministerie

| Bewering | Plek | Soort | Bron | Geldig | Oordeel |
|---|---|---|---|---|---|
| Verkeersboete: eerste aanmaning 50% erbij, tweede aanmaning verdubbelt het verhoogde bedrag (€ 100, € 150, € 300) | `cjib-aanmaning` | W | TK?id=2026D27730 en TK?id=2026D16597 (art. 23 en 25 Wahv) | stand 2026 | aangepast: er stond ‘100% van het oorspronkelijke bedrag’ |
| Beroep tegen een verkeersboete: 6 weken, bij de officier van justitie | `cjib-boete`, `/brief-maken/` | W | RO, boete en beroep | doorlopend | klopt |
| Strafbeschikking: geen beroep maar verzet bij het OM, meestal 14 dagen; betalen is akkoord gaan | nieuw: `cjib-strafbeschikking` | W | om.nl en rijksoverheid.nl over verzet (z), art. 257e Sv (z) | doorlopend | aangepast: BriefBuddy gaf 6 weken en een beroepschrift. ‘Meestal’, want bij kleine boetes per post kan het langer |
| Betalen in termijnen bij het CJIB vragen | `cjib-*` | O | RO en TK?id=2026D16597 | doorlopend | klopt |

## CAK en zorgverzekeraar

| Bewering | Plek | Soort | Bron | Geldig | Oordeel |
|---|---|---|---|---|---|
| Tegen je aanmelding als wanbetaler kun je bij het CAK geen bezwaar maken; de zorgverzekeraar moet je afmelden | `cak-wanbetaler`, `/achterstand-zorgverzekering/`, `/brief-maken/` | O | CAK/zelf-regelen/bezwaar-maken/ | doorlopend | aangepast: er stond ‘maak binnen 6 weken bezwaar’ |
| De betalingsregeling loopt via de zorgverzekeraar, niet via het CAK | idem | O | CAK/betalingsachterstand-zorgpremie/afmelden/betalingsregeling-krijgen/ | doorlopend | aangepast: de knop maakte een brief aan het CAK |
| Eigen bijdrage Wmo: meestal een vast bedrag per maand | `cak-eigen-bijdrage` | O | CAK/zorg-vanuit-de-wmo/ en CAK/over-cak/nieuws/2026/tweede-kamer-stemt-aanpassen-eigen/ | 2027; plan voor inkomensafhankelijk op zijn vroegst 2028 | aangepast: er stond ‘op basis van je inkomen en vermogen’ |
| Eigen bijdrage Wlz: inkomen en vermogen van twee jaar terug, aanpassen kan | `cak-eigen-bijdrage` | O | CAK/zorg-vanuit-de-wlz/ | doorlopend | klopt, nu alleen voor de Wlz |
| 6 maanden achterstand: aanmelding bij het CAK, zorgtoeslag gaat naar het CAK | `/achterstand-zorgverzekering/` | W | RO/documenten/vraag-en-antwoord/zorgverzekering/wat-gebeurt-er-als-ik-de-premie-van-mijn-zorgverzekering-niet-betaal | doorlopend | klopt |
| Bij 2 maanden achterstand biedt de verzekeraar een regeling aan | `zorg-achterstand`, pagina | W | art. 18a Zorgverzekeringswet, niet te openen; RO zegt ‘kan’ | – | onzeker, niet gewijzigd |

## Energie en warmte

| Bewering | Plek | Soort | Bron | Geldig | Oordeel |
|---|---|---|---|---|---|
| Niet afsluiten bij overleg over een regeling, schuldhulp, schriftelijke klacht over de rekening of ernstig gezondheidsrisico | `/warmterekening-niet-betalen/`, `energie-*` | W | ACM/elektriciteit-en-gas/ik-heb-een-probleem/afgesloten-van-energie | Energieregeling, sinds 1 januari 2026 | aangepast: erbij gezet dat je de afspraken moet nakomen |
| Bewijs van je aanvraag voor schuldhulp binnen 4 weken | `/warmterekening-niet-betalen/` | O | ACM, handreiking eindeleveringsprocedure 16 februari 2026 | sinds 2026 | aangepast: ontbrak |
| Drie herinneringen | `/warmterekening-niet-betalen/` | W | zelfde bronnen, en ACM/stadsverwarming-en-blokverwarming/problemen-bij-de-betaling-van-de-warmterekening | doorlopend | klopt |
| Naheffing warmte tot 2 jaar terug | `/warmterekening-niet-betalen/` | W | ACM warmte | doorlopend | klopt |
| Aparte winterregel voor afsluiten | staat niet stellig op de site | – | Energieregeling, niet te openen | – | onzeker; niets toegevoegd, zie REC-17 |

## Incasso, deurwaarder en verjaring

| Bewering | Plek | Soort | Bron | Geldig | Oordeel |
|---|---|---|---|---|---|
| Eerst een brief met 14 dagen; daarna 15%, 10%, 5% en 1%, minstens € 40 | `incassokosten.js`, `/brief-incassobureau/` | W | RO/documenten/vraag-en-antwoord/schulden/hoogte-incassokosten | doorlopend | klopt |
| Incassobureau moet in het register staan | `/brief-incassobureau/` | W | RO/documenten/vraag-en-antwoord/schulden/wanneer-incassobureau | sinds 1 oktober 2026 | klopt |
| Verjaring: product, gas, stroom en warmte 2 jaar, dienst 5 jaar; een aanmaning kan de termijn opnieuw laten lopen | `/brief-incassobureau/` | W | ACM/rekeningen-en-incassoprocedures/niet-eens-met-de-rekening-wat-nu | doorlopend | aangepast: ontbrak; met verwijzing naar Het Juridisch Loket |
| Deurwaarder mag pas beslag leggen met een vonnis of dwangbevel; beslagvrije voet | `deurwaarder`, `/brief-deurwaarder/` | W | RO/documenten/vraag-en-antwoord/schulden/wanneer-gerechtsdeurwaarder en RO/documenten/vraag-en-antwoord/schulden/beslagvrijevoet-controleren | doorlopend | klopt |

## Gemeente

| Bewering | Plek | Soort | Bron | Geldig | Oordeel |
|---|---|---|---|---|---|
| Bezwaar tegen de gemeentelijke aanslag of WOZ-waarde: 6 weken | `gemeente-aanslag`, `/bezwaar-woz-waarde/` | W | RO/documenten/vraag-en-antwoord/waardering-onroerende-zaken-woz/bezwaar-woz-beschikking | doorlopend | klopt |
| De gemeente beslist in hetzelfde kalenderjaar; bij bezwaar in de laatste 6 weken van het jaar mag het langer duren | `/bezwaar-woz-waarde/` | W | RO/documenten/vraag-en-antwoord/gemeenten/kan-ik-bezwaar-maken-tegen-de-gemeentelijke-belastingaanslag | doorlopend | aangepast: de uitzondering ontbrak |
| Tot wanneer je kwijtschelding kunt vragen | `/regelingen-laag-inkomen/` | O | RO/documenten/vraag-en-antwoord/gemeenten/wanneer-kom-ik-in-aanmerking-voor-kwijtschelding-van-gemeentelijke-belastingen: de gemeente bepaalt het | per gemeente | aangepast: ‘meestal binnen 3 maanden’ was niet te bevestigen |
| Naheffingsaanslag parkeren: bezwaar bij de gemeente, 6 weken | nieuw: `gemeente-parkeren` | W | RO, gemeentelijke belastingaanslag | doorlopend | aangepast: viel onder de gewone aanslag |
| Besluit over bijstand: bezwaar, 6 weken, gratis hulp bij sociaal raadslieden | nieuw: `gemeente-besluit` | W | RO bezwaar | doorlopend | aangepast: werd niet herkend |

## Kiest BriefBuddy het juiste middel?

| Situatie | Middel | Oordeel |
|---|---|---|
| Besluit van de overheid klopt niet | bezwaar (CJIB-verkeersboete: beroep) | klopt |
| Meer tijd nodig bij een besluit | voorlopig bezwaar, geen uitstelbrief | klopt |
| Toeslagen, na 6 weken | herziening | klopt |
| Belastingdienst, na 6 weken | verzoek om vermindering | aangepast |
| Voorlopige aanslag | wijzigen in Mijn Belastingdienst, geen brief | aangepast |
| Voorschot toeslagen klopt niet | wijziging doorgeven | klopt |
| Strafbeschikking | verzet bij het OM, eerst advies; geen brief van ons | aangepast |
| Hogere zorgpremie aan het CAK | regeling of vraag bij de zorgverzekeraar | aangepast |
| Rekening van een bedrijf klopt niet | betwisten en het juiste deel betalen | klopt |
| Rekening klopt, geld ontbreekt | betalingsregeling | klopt |
| Vraag om gegevens | gegevens aanvullen vóór de datum in de brief | klopt |
