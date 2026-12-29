# Feiten over toeslagen: bedragen, grenzen en rekenregels

Controle van batch 1. Alles hieronder is op **29 december 2026** gelezen bij de genoemde bron, tenzij er iets anders staat.

**Soort bewering:** W = wettelijke regel, O = officiële uitvoering (Dienst Toeslagen, Rijksoverheid), U = algemene uitleg, E = eigen interpretatie, I = indicatie.
**Oordeel:** goed = klopte al, verbeterd = aangepast in deze ronde, wachtend = nog niet officieel gepubliceerd, niet opnieuw gecontroleerd = de bron was niet te openen.

BD = `https://www.belastingdienst.nl/wps/wcm/connect/nl`

## Zorgtoeslag

| Feit | 2026 | 2027 | Soort | Bron | Waar op de site | Oordeel |
|---|---|---|---|---|---|---|
| Hoogste bedrag per maand, alleen / samen | € 129 / € 246 | € 140 / € 270 | O | BD/zorgtoeslag/content/hoeveel-zorgtoeslag | `params.js`, `officieel-data.js` | goed |
| Hoogste inkomen, alleen / samen | € 40.857 / € 51.142 | € 43.017 / € 54.290 | O | BD/zorgtoeslag/content/maximaal-inkomen-voor-zorgtoeslag | `MAX_INKOMEN_ZORGTOESLAG` | verbeterd: site noemde € 43.000 met € 54.300 of € 54.000 |
| Hoogste vermogen, alleen / samen, op 1 januari | € 146.011 / € 184.633 | € 119.122 / € 158.748 | W | BD/zorgtoeslag/content/maximaal-vermogen-zorgtoeslag | `params.js`, `officieel-data.js` | goed |
| Leeftijd | 18+ | 18+ | W | zelfde bron | rekenhulp | goed |
| Vermogen van een partner die maar een deel van het jaar meetelt | telt niet | telt niet | O | zelfde bron | /toeslagpartner/ | goed |

## Huurtoeslag

Parameters: volkshuisvestingnederland.nl, huurtoeslagparameters (Ministerie van VRO). De regeling met de grenzen voor 2027 zou volgens die pagina voor het einde van 2026 in de Staatscourant staan; de bedragen zelf staan er al.

| Feit | 2026 | 2027 | Soort | Bron | Waar op de site | Oordeel |
|---|---|---|---|---|---|---|
| Huur die hoogstens meetelt | € 932,93 | € 959,71 | W | VRO | `params.js`, `officieel-data.js` | goed |
| Idem, iedereen in huis jonger dan 21 | € 498,20 | € 517,14 | W | VRO | idem | goed |
| Geen maximale huur meer, servicekosten tellen niet mee | ja | ja | W | BD/huurtoeslag | /huurtoeslag-berekenen/ | goed |
| Leeftijd 21 (was 23): de **oudste bewoner** telt | ja | ja | O | BD/huurtoeslag | pagina's en rekenhulp | verbeterd: site zei ‘als je jonger bent dan 21’ |
| Basishuur, een / meer personen | € 202,52 / € 200,71 | € 212,70 / € 210,89 | W | VRO | `params.js`, `officieel-data.js` | goed |
| Inkomensijkpunt, een / meer personen | € 23.425 / € 31.500 | € 24.150 / € 32.475 | W | VRO | idem | goed |
| Aftoppingsgrens, 1-2 / 3+ personen | € 713,02 / € 764,14 | € 740,12 / € 793,18 | W | VRO | idem | goed |
| Hoogste vermogen **per persoon** | € 38.479 | € 39.480 | W | BD/huurtoeslag/content/maximaal-vermogen-huurtoeslag | rekenmotor | **verbeterd (P0)** |
| Toeslagpartners samen | € 76.958 | € 78.960 | W | zelfde bron | rekenmotor | verbeterd |
| Elke medebewoner heeft een eigen grens; niet optellen | ja | ja | W | zelfde bron, met voorbeelden | rekenmotor, /vermogensgrens-toeslagen/ | **verbeterd (P0)** |
| Vermogen van kinderen onder de 18 telt bij jou | ja | ja | O | zelfde bron | formulier, /vermogensgrens-toeslagen/ | verbeterd |
| Medebewoner telt vanaf de 1e van de maand na inschrijving; onderhuurder niet | ja | ja | O | BD/huurtoeslag/content/wie-telt-als-medebewoner | staat niet op de site | niets aan te passen |
| Vluchteling uit Oekraïne telt mee als medebewoner | nee | ja, vanaf 1 januari | O | BD/toeslagen-2027/topics/veranderingen-toeslagen-2027 | /huurtoeslag-berekenen/, Engels | verbeterd (ontbrak) |
| Vrijstelling inkomen kind tot 23 jaar | niet nagezocht | € 6.380 | O | BD, thuiswonende kinderen met inkomen | /huurtoeslag-berekenen/ (zonder bedrag) | goed |
| Zelfstandige woning: eigen voordeur, keuken, wc **en douche of bad** | ja | ja | O | BD/huurtoeslag | alle pagina's en formulieren | verbeterd (douche ontbrak) |

## Kindgebonden budget

| Feit | 2026 | 2027 | Soort | Bron | Oordeel |
|---|---|---|---|---|---|
| Per kind per jaar | € 2.580 | € 2.716 | W | Staatscourant 2025, 43553 en 2026, 43045 | goed |
| Extra 12 tot en met 15 / 16 en 17 | € 724 / € 964 | € 743 / € 990 | W | idem | goed |
| Extra voor alleenstaande ouders | € 3.416 | € 3.505 | W | idem | goed |
| Extra drempel met partner | € 9.405 | € 9.650 | W | idem | goed |
| Afbouw boven de drempel | 7,60% | 8,05% | W | Staatsblad 2024, 433 | goed |
| Hoogste vermogen, alleen / samen | € 146.011 / € 184.633 | € 119.122 / € 158.748 | W | BD/kindgebonden-budget | goed |
| Extra voor 12 en 16 gaat in de maand **na** de verjaardag in | ja | ja | O | BD/kindgebonden-budget | verbeterd (ontbrak) |
| Automatisch bij kinderbijslag plus zorg-, huur- **of** kinderopvangtoeslag | ja | ja | O | BD/kindgebonden-budget | verbeterd: site noemde alleen zorgtoeslag |

## Kinderopvangtoeslag

| Feit | 2026 | 2027 | Soort | Bron | Oordeel |
|---|---|---|---|---|---|
| Hoogste uurprijs dagopvang / bso / gastouder | € 11,23 / € 9,98 / € 8,49 | € 11,60 / € 10,31 / € 8,77 | W | rijksoverheid.nl, bedragen kinderopvangtoeslag 2026 en 2027 | goed |
| Uren per kind | 230 per maand | 230 per maand | W | idem | goed |
| 96% vergoed tot een inkomen van | € 56.412 | € 71.903 | W | idem | goed |
| Tabel met 69 inkomensklassen | volledige tabel | volledige tabel | W | idem | verbeterd: 2026 was een benadering met 5 punten |
| Vermogensgrens | geen | geen | W | BD/kinderopvangtoeslag | goed |
| Aanvragen binnen 3 maanden | ja | ja | W | BD/toeslagen/content/tot-wanneer-kan-ik-toeslag-aanvragen | goed |

## Toeslagpartner

| Regel | Geldig | Soort | Bron | Oordeel |
|---|---|---|---|---|
| Getrouwd of geregistreerd partner: altijd | 2026 en 2027 | W | BD/toeslagen/content/toeslagpartner | goed |
| Zelfde adres, beide 18+, en een samenlevingscontract bij de notaris, samen een kind, samen een koopwoning of een partnerpensioen | 2026 en 2027 | W | idem | **verbeterd (P0)**: twee formulieren zeiden dat samenwonen genoeg is |
| Minderjarig kind op het adres maakt je partners | vervalt per 1 januari 2027 | W | BD/toeslagen-2027/topics/veranderingen-toeslagen-2027 | verbeterd: nu ook op /toeslagen-2027/ |
| Vanaf de 1e van de volgende maand | 2026 en 2027 | O | BD, vanaf welk moment zijn wij toeslagpartners | goed |

## Termijnen

| Regel | Waarde | Soort | Bron | Oordeel |
|---|---|---|---|---|
| Zorg-, huurtoeslag en kindgebonden budget over 2025 | tot en met 31 december 2026 | W | BD/toeslagen/content/tot-wanneer-kan-ik-toeslag-aanvragen | goed; verdwijnt vanzelf op 1 januari 2027 (ook in het Engels) |
| Idem over 2026 | tot en met 31 december 2027 | W | idem | goed |
| Wijziging doorgeven | binnen 4 weken | O | BD/toeslagen | goed |
| Bezwaar | binnen 6 weken | W | BD/toeslagen | goed |

## Overig

| Feit | Waarde | Soort | Bron | Oordeel |
|---|---|---|---|---|
| Eigen risico zorgverzekering | 2026 € 385, 2027 € 400 | W | rijksoverheid.nl | goed |
| Zelfstandigenaftrek | 2026 € 1.200, 2027 € 900 | W | Staatsblad 2022, 532 | verbeterd: de toeslagbewaker rekende altijd met 2026. De uitlegpagina 2027 van de Belastingdienst stond er nog niet; de wet wel |
| Mkb-winstvrijstelling | 2026 12,7% | W | belastingdienst.nl | voor 2027 geen bron gevonden; we rekenen door met 12,7% (E) |
| Kind van 16 of 17 mag onbeperkt verdienen naast kinderbijslag | sinds 1 januari 2020 | W | rijksoverheid.nl | verbeterd: site zei ‘of verdienen niet te veel’ |

## Wachtend: nog niet officieel gepubliceerd

| Onderwerp | Wat de site nu zegt |
|---|---|
| Kinderbijslag 2027 | Rekent met de bedragen van juli 2026 en zegt dat erbij |
| Zorgkostenaftrek 2027 | Geen bedrag voor 2027 op de site (gezocht in alle gebouwde pagina's) |
| Erfbelasting 2027 | Idem; de pagina's noemen alleen 2026 |
| Vermogensgrenzen 2028 | Site zegt dat ze nog niet bekend zijn |

## Niet opnieuw gecontroleerd in deze ronde

- **Kinderbijslag juli 2026** (€ 298,40 / € 362,35 / € 426,29): svb.nl weigerde onze lezer. We hebben dat niet omzeild. De bedragen zijn niet veranderd.
- **Combinatiekorting 2026 en 2027**: de tabelpagina was niet te openen. In de code staat controle op 27 december 2026.
- **AOW-bedragen**: alleen gecontroleerd waar ze de huurtoeslag raken (basishuur en percentages).

## Bewijs

- `test/feiten-toeslagen.test.js`: ruim honderd controles, voor 2026 en 2027: elke vermogensgrens op, net onder en net boven, met en zonder toeslagpartner en huisgenoot, inkomen 0 en heel hoog, leeftijd 20 en 21, kinderen op elke leeftijdsgrens, vijftien punten uit de kinderopvangtabel.
- `test/jaar-2027.test.js` en `test/toeslagen.test.js`: bestonden al en slagen.
- `test/e2e/huurtoeslag-vermogen.e2e.js`: het formulier op een telefoon.
