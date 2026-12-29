# Overzicht van alle beelden, video's, geluiden en lettertypen

Dit bestand maakt `scripts/inventaris.js`. Pas het niet met de hand aan: bouw de site (`npm run build:test`) en draai het script opnieuw.
De exacte lijst met een vingerafdruk per bestand staat in [optimalisatie/nulmeting.json](optimalisatie/nulmeting.json); `test/behoud.test.js` bewaakt dat er niets verdwijnt.
Waarom een beeld er is, staat in [beeldstrategie.md](beeldstrategie.md).

## In het kort

| Groep | Bestanden | Samen | Herkomst en licentie |
|---|---|---|---|
| Foto's van mensen (`public/foto/`) | 212 | 15,3 MB | 42 foto's in meerdere uitsneden, zelf gemaakt met een open AI-model (Z-Image-Turbo, Apache 2.0). Deze mensen bestaan niet. Opdracht per foto: `data/foto-opdrachten.json` |
| Plaatjes met bedragen (`public/beeld/`) | 20 | 1,7 MB | Zelf getekend uit de rekenregels (`src/site/beelden.js`). Overnemen mag met link, zie colofon |
| Merk, iconen en deelplaatjes | 7 | 1,1 MB | Zelf gemaakt |
| Uitlegvideo's (`public/video/uitleg/`) | 36 | 23,8 MB | Zelf gemaakt, met gratis beelden van Pixabay en een computerstem (VoxCPM2, Apache 2.0) |
| Clips van fictieve personen (`public/video/`) | 28 | 4,6 MB | Zelf gemaakt met open AI-modellen. Staan uit: de stem klonk als een robot ([ai-video.md](ai-video.md)) |
| Ingesproken zinnen (`public/stem/`) | 147 | 6,1 MB | Computerstem `voxcpm2-man-vlot` (VoxCPM2, Apache 2.0) |
| Lettertypen (`public/fonts/`) | 7 | 241 kB | SIL Open Font License, tekst in dezelfde map |
| Grondstof voor video (`data/video/beelden/`) | 22 | 29,9 MB | Pixabay, maker per clip in `index.json` en in het colofon |
| Grondstof voor geluid (`data/video/stem/`) | 143 | 5,9 MB | Losse opnames van dezelfde computerstem, om niet alles opnieuw in te spreken |
| Schermafbeeldingen (`docs/screenshots/`) | 20 | 6,7 MB | Van onze eigen site, oude versies |
| Videoproef (`docs/video-proef/`) | 20 | 1,6 MB | Vergelijking van open modellen, september 2026 |
| Voor de tests (`test/fixtures/`) | 4 | 2,6 MB | Zelf gemaakt, verzonnen brieven |
| **Totaal** | **666** | **99,7 MB** |  |

Niet in deze lijst, want ze worden bij elke publicatie gemaakt en staan niet in de repository: een deelplaatje per pagina (`dist/og/`, `scripts/og-paginas.js`),
de beelden bij berichten (`dist/social/`, `social/render.js`) en de foto-lezer van BriefBuddy (`dist/lezer/`, Tesseract, Apache 2.0).
Getekende figuren zonder eigen bestand staan in de code: de Radar (`src/site/radar-pages.js`), de illustraties bij Ouders en zorg (`ILLU` in `src/site/familie-pages.js`) en de getekende persona's (`public/js/persona.js`).

## Wordt nergens gebruikt (melden, niet verwijderen)

| Bestand | Maat | Grootte | Opmerking |
|---|---|---|---|
| `public/beeld/een-op-de-acht-mist-zorgtoeslag-staand.webp` | 1080×1350 | 52 kB |  |
| `public/beeld/een-op-de-acht-mist-zorgtoeslag.jpg` | 1200×675 | 85 kB |  |
| `public/beeld/een-op-de-acht-mist-zorgtoeslag.webp` | 1200×675 | 35 kB |  |
| `public/beeld/toeslagen-gezin-voorbeelden.jpg` | 1200×675 | 98 kB |  |
| `public/beeld/wie-mist-het-vaakst-zorgtoeslag.jpg` | 1200×675 | 87 kB |  |
| `public/foto/gezin-aan-tafel-startpagina-delen.jpg` | 1200×675 | 117 kB |  |
| `public/foto/gezin-aan-tafel-startpagina-klein.webp` | 330×220 | 8 kB |  |
| `public/foto/gezin-aan-tafel-startpagina-midden.webp` | 720×480 | 21 kB |  |
| `public/foto/gezin-aan-tafel-startpagina.webp` | 960×640 | 37 kB |  |

Alleen nodig om andere beelden te maken, niet op de site zelf: `public/fonts/fraunces-latin-soft-normal.woff2` (`social/render.js`, `scripts/beelden.js`).

- **Clips van Henk en Sanne** (28 bestanden, 4,6 MB): ze gaan wel mee naar de site en `public/js/persona.js` leest de lijst, maar er speelt niets af zolang er geen goedgekeurde stem in zit.
- **Ingesproken zinnen zonder tekst die erbij hoort:** geen; alle 147 geluiden horen bij een zin in `public/stem/opnames.json`.
- **Iconen zonder plek:** `bel`, `chevron`, `hart`, `instellingen`, `koffer`, `krant`, `kruis`, `menu`, `oog`, `plus`, `potlood`, `prullenbak`, `uitnodigen`, `uitroep`, `vliegtuig` (alleen op de pagina `/stijl/` of nergens).
- **Schermafbeeldingen in `docs/screenshots/`** (20): geen enkel document verwijst ernaar. Ze horen bij oudere versies van de site.

## Foto's van mensen (42)

"pagina", "midden" en "klein" zijn dezelfde foto voor verschillende schermen. "delen" is het plaatje voor WhatsApp, Facebook en Google. "staand" is voor berichten op Facebook en Instagram.
Bij elke foto staat in `data/foto-opdrachten.json` ook de doelgroep, de vraag en de knop. De alt-tekst hieronder is de tekst voor schermlezers.

| Bestand (`public/foto/`) | Wat je ziet (alt-tekst) | Uitsneden | Pagina's |
|---|---|---|---|
| `gezin-bekijkt-toeslagen-aan-keukentafel` | Een vader en moeder kijken aan de keukentafel samen op een laptop, tussen open brieven. Hun dochter zit erbij te tekenen. | pagina 960×640 (46 kB)<br>midden 720×480 (32 kB)<br>klein 330×220 (11 kB)<br>delen 1200×675 (137 kB)<br>staand 1080×1350 (181 kB) | `/`, `/toeslagen-met-kinderen/` |
| `vader-brengt-kind-naar-opvang` | Een vader helpt zijn zoontje bij de voordeur in zijn jas, met een rugzakje klaar voor de opvang. | pagina 960×640 (42 kB)<br>midden 720×480 (28 kB)<br>klein 330×220 (10 kB)<br>delen 1200×675 (137 kB)<br>staand 1080×1350 (207 kB) | `/kinderopvangtoeslag-berekenen/` |
| `alleenstaande-moeder-checkt-toeslagen` | Een moeder leest aan tafel iets op haar telefoon. Haar zoontje leunt tegen haar schouder. | pagina 960×640 (39 kB)<br>midden 720×480 (26 kB)<br>klein 330×220 (10 kB)<br>delen 1200×675 (127 kB)<br>staand 1080×1350 (192 kB) | `/`, `/toeslagen-alleenstaande-ouder/` |
| `vader-en-dochter-na-uit-elkaar-gaan` | Een vader bakt pannenkoeken met zijn dochter in de keuken van zijn nieuwe woning. Achter hen staan verhuisdozen. | pagina 960×640 (38 kB)<br>midden 720×480 (25 kB)<br>klein 330×220 (9 kB)<br>delen 1200×675 (126 kB)<br>staand 1080×1350 (182 kB) | `/uit-elkaar-toeslagen/` |
| `stel-gaat-samenwonen-toeslagen` | Een jong stel zit tussen de verhuisdozen op de vloer en kijkt samen op een laptop. | pagina 960×640 (33 kB)<br>midden 720×480 (23 kB)<br>klein 330×220 (8 kB)<br>delen 1200×675 (121 kB)<br>staand 1080×1350 (183 kB) | `/`, `/samenwonen-toeslagen/` |
| `student-regelt-zorgtoeslag` | Een studente zit op haar kamer aan een bureau met een laptop en kijkt op haar telefoon. | pagina 960×640 (35 kB)<br>midden 720×480 (23 kB)<br>klein 330×220 (8 kB)<br>delen 1200×675 (123 kB)<br>staand 1080×1350 (181 kB) | `/toeslagen-student/` |
| `man-leest-brief-van-toeslagen` | Een man met een leesbril leest thuis bij het raam aandachtig een brief. | pagina 960×640 (38 kB)<br>midden 720×480 (27 kB)<br>klein 330×220 (10 kB)<br>delen 1200×675 (131 kB)<br>staand 1080×1350 (183 kB) | `/brief-uitleggen/`, `/` |
| `huurder-zoekt-huurtoeslag-op` | Een vrouw zit thuis op de bank en typt op haar laptop. | pagina 960×640 (26 kB)<br>midden 720×480 (18 kB)<br>klein 330×220 (7 kB)<br>delen 1200×675 (99 kB)<br>staand 1080×1350 (132 kB) | `/huurtoeslag-berekenen/` |
| `hulp-bij-hoge-energierekening` | Een vrouw draait thuis aan de knop van de verwarming, met een warme trui aan. | pagina 960×640 (52 kB)<br>midden 720×480 (35 kB)<br>klein 330×220 (11 kB)<br>delen 1200×675 (149 kB)<br>staand 1080×1350 (223 kB) | `/noodfonds-energie/` |
| `werkende-ouder-bekijkt-loonstrook` | Een werkende vader bekijkt na zijn dienst aan het aanrecht een vel papier. Zijn werkjas ligt naast hem. | pagina 960×640 (30 kB)<br>midden 720×480 (21 kB)<br>klein 330×220 (8 kB)<br>delen 1200×675 (108 kB)<br>staand 1080×1350 (155 kB) | `/hoger-inkomen-toeslag/` |
| `wisselende-uren-toeslag-checken` | Een vrouw in werkkleding kijkt in de kantine op haar telefoon, met haar lunch voor zich. | pagina 960×640 (24 kB)<br>midden 720×480 (16 kB)<br>klein 330×220 (6 kB)<br>delen 1200×675 (93 kB)<br>staand 1080×1350 (144 kB) | `/`, `/toetsingsinkomen/` |
| `zzp-er-doet-administratie` | Een zelfstandige timmervrouw zit in haar werkplaats met een schrift en een laptop. | pagina 960×640 (41 kB)<br>midden 720×480 (26 kB)<br>klein 330×220 (10 kB)<br>delen 1200×675 (132 kB)<br>staand 1080×1350 (196 kB) | `/zzp-toeslagen/` |
| `aow-stel-checkt-toeslagen` | Een ouder echtpaar zit aan tafel en kijkt samen op een tablet. | pagina 960×640 (65 kB)<br>midden 720×480 (42 kB)<br>klein 330×220 (12 kB)<br>delen 1200×675 (171 kB)<br>staand 1080×1350 (254 kB) | `/toeslagen-aow/` |
| `vrouw-bekijkt-post-toeslagen-mislopen` | Een vrouw komt thuis van haar werk en bekijkt in de gang de post. | pagina 960×640 (21 kB)<br>midden 720×480 (14 kB)<br>klein 330×220 (5 kB)<br>delen 1200×675 (95 kB)<br>staand 1080×1350 (150 kB) | `/toeslagen-mislopen/` |
| `stel-vergelijkt-vaste-lasten` | Een man en vrouw vergelijken thuis aan de eettafel hun vaste lasten op een laptop. | pagina 960×640 (25 kB)<br>midden 720×480 (17 kB)<br>klein 330×220 (7 kB)<br>delen 1200×675 (90 kB)<br>staand 1080×1350 (125 kB) | `/besparen/` |
| `man-berekent-zorgtoeslag-aan-ontbijt` | Een man zit aan het ontbijt en kijkt iets na op zijn telefoon. | pagina 960×640 (21 kB)<br>midden 720×480 (15 kB)<br>klein 330×220 (6 kB)<br>delen 1200×675 (88 kB)<br>staand 1080×1350 (121 kB) | `/zorgtoeslag-berekenen/` |
| `moeder-berekent-kindgebonden-budget` | Een moeder met een slapende baby in een draagdoek werkt in de keuken op een laptop. Haar peuter speelt naast haar met blokken. | pagina 960×640 (45 kB)<br>midden 720×480 (31 kB)<br>klein 330×220 (11 kB)<br>delen 1200×675 (136 kB)<br>staand 1080×1350 (186 kB) | `/kindgebonden-budget-berekenen/` |
| `ouders-met-baby-kinderbijslag` | Een vader en moeder zitten op de bank met hun pasgeboren baby. | pagina 960×640 (43 kB)<br>midden 720×480 (28 kB)<br>klein 330×220 (9 kB)<br>delen 1200×675 (140 kB)<br>staand 1080×1350 (182 kB) | `/kinderbijslag-berekenen/` |
| `vrouw-voorkomt-toeslag-terugbetalen` | Een vrouw belt thuis aan tafel en schrijft iets op. | pagina 960×640 (25 kB)<br>midden 720×480 (16 kB)<br>klein 330×220 (7 kB)<br>delen 1200×675 (94 kB)<br>staand 1080×1350 (133 kB) | `/toeslag-terugbetalen/` |
| `zoon-helpt-moeder-met-brief-toeslagen` | Een volwassen zoon en zijn moeder lezen samen een brief aan de keukentafel, met thee en koekjes erbij. | pagina 960×640 (25 kB)<br>midden 720×480 (16 kB)<br>klein 330×220 (7 kB)<br>delen 1200×675 (92 kB)<br>staand 1080×1350 (128 kB) | `/brief-van-toeslagen/` |
| `stel-controleert-warmterekening` | Een man en een vrouw zitten thuis op de bank. Hij kijkt op een laptop, zij schrijft mee. | pagina 960×640 (28 kB)<br>midden 720×480 (19 kB)<br>klein 330×220 (6 kB)<br>delen 1200×675 (103 kB)<br>staand 1080×1350 (119 kB) | `/warmterekening-niet-betalen/` |
| `vrouw-plakt-tochtstrip-energie-besparen` | Een vrouw plakt tochtstrip langs een raam in haar woonkamer. | pagina 960×640 (43 kB)<br>midden 720×480 (29 kB)<br>klein 330×220 (10 kB)<br>delen 1200×675 (133 kB)<br>staand 1080×1350 (193 kB) | `/energie-besparen/`, `/` |
| `man-vergelijkt-zorgverzekering` | Een man zit 's avonds met een laptop en een notitieblok aan tafel. | pagina 960×640 (31 kB)<br>midden 720×480 (21 kB)<br>klein 330×220 (8 kB)<br>delen 1200×675 (103 kB)<br>staand 1080×1350 (147 kB) | `/zorgverzekering-overstappen/` |
| `gezin-online-internet-besparen` | Een vader zit met een laptop op de bank, tussen zijn twee tieners. | pagina 960×640 (48 kB)<br>midden 720×480 (31 kB)<br>klein 330×220 (10 kB)<br>delen 1200×675 (141 kB)<br>staand 1080×1350 (204 kB) | `/internet-en-mobiel-besparen/` |
| `stel-met-zonnepanelen-einde-salderen` | Een man en een vrouw staan in hun tuin. Hij wijst naar de zonnepanelen op het dak. | pagina 960×640 (74 kB)<br>midden 720×480 (49 kB)<br>klein 330×220 (14 kB)<br>delen 1200×675 (178 kB)<br>staand 1080×1350 (240 kB) | `/einde-salderen-thuisbatterij/` |
| `vrouw-laadt-auto-thuis-vergoeding` | Een vrouw sluit voor haar huis een elektrische auto aan op de laadpaal. | pagina 960×640 (60 kB)<br>midden 720×480 (39 kB)<br>klein 330×220 (11 kB)<br>delen 1200×675 (163 kB)<br>staand 1080×1350 (205 kB) | `/laadpaal-vergoeding/` |
| `isolatie-zolder-subsidie-aanvragen` | Een vrouw bekijkt met een vakman de isolatie onder haar schuine dak. | pagina 960×640 (53 kB)<br>midden 720×480 (36 kB)<br>klein 330×220 (12 kB)<br>delen 1200×675 (143 kB)<br>staand 1080×1350 (204 kB) | `/energiesubsidie/` |
| `vrienden-dragen-verhuisdoos` | Twee vrienden dragen een verhuisdoos een smalle trap op. | pagina 960×640 (16 kB)<br>midden 720×480 (11 kB)<br>klein 330×220 (4 kB)<br>delen 1200×675 (69 kB)<br>staand 1080×1350 (100 kB) | `/verhuizen-checklist/` |
| `hulpverlener-controleert-toeslagen-client` | Een hulpverlener legt aan tafel iets uit aan een cliënt, met een laptop en papieren erbij. | pagina 960×640 (17 kB)<br>midden 720×480 (12 kB)<br>klein 330×220 (5 kB)<br>delen 1200×675 (71 kB)<br>staand 1080×1350 (109 kB) | `/hulpverleners/`, `/` |
| `bibliotheek-helpt-bezoeker-met-toeslagen` | Een medewerker van de bibliotheek helpt een vrouw achter de computer. | pagina 960×640 (29 kB)<br>midden 720×480 (20 kB)<br>klein 330×220 (8 kB)<br>delen 1200×675 (95 kB)<br>staand 1080×1350 (126 kB) | `/voor-organisaties/` |
| `moeder-en-dochter-voetbal-gemeente-regeling` | Een moeder strikt op het voetbalveld de schoen van haar kind. | pagina 960×640 (74 kB)<br>midden 720×480 (49 kB)<br>klein 330×220 (15 kB)<br>delen 1200×675 (168 kB)<br>staand 1080×1350 (228 kB) | `/regelingen-gemeente/` |
| `jongeman-vraagt-belasting-terug` | Een jonge man zit op de vloer van zijn kamer en maakt aantekeningen naast zijn laptop. | pagina 960×640 (35 kB)<br>midden 720×480 (23 kB)<br>klein 330×220 (8 kB)<br>delen 1200×675 (118 kB)<br>staand 1080×1350 (179 kB) | `/belasting-terugvragen/` |
| `werkende-moeder-fiets-combinatiekorting` | Een moeder fietst door een straat met oude huizen, met haar zoontje in het kinderzitje achterop. | pagina 960×640 (76 kB)<br>midden 720×480 (51 kB)<br>klein 330×220 (15 kB)<br>delen 1200×675 (182 kB)<br>staand 1080×1350 (248 kB) | `/combinatiekorting-berekenen/` |
| `broers-delen-huis-toeslagpartner` | Twee mannen koken samen in hun keuken. | pagina 960×640 (37 kB)<br>midden 720×480 (25 kB)<br>klein 330×220 (9 kB)<br>delen 1200×675 (113 kB)<br>staand 1080×1350 (150 kB) | `/toeslagpartner/` |
| `kleindochter-helpt-opa-toeslag-aanvragen` | Een opa typt aan tafel op de laptop. Zijn kleindochter kijkt mee. | pagina 960×640 (38 kB)<br>midden 720×480 (25 kB)<br>klein 330×220 (9 kB)<br>delen 1200×675 (124 kB)<br>staand 1080×1350 (180 kB) | `/toeslagen-aanvragen/` |
| `dochter-helpt-vader-ouders-en-zorg` | Een dochter zit naast haar oude vader aan tafel. Ze praten samen. | pagina 960×640 (30 kB)<br>midden 720×480 (20 kB)<br>klein 330×220 (8 kB)<br>delen 1200×675 (109 kB)<br>staand 1080×1350 (149 kB) | `/familie/`, `/` |
| `zoon-regelt-administratie-van-moeder` | Een zoon legt aan tafel de post van zijn moeder op stapels. Zij geeft hem een envelop. | pagina 960×640 (45 kB)<br>midden 720×480 (30 kB)<br>klein 330×220 (10 kB)<br>delen 1200×675 (139 kB)<br>staand 1080×1350 (185 kB) | `/familie/gids/administratie-ouders-regelen/` |
| `dochter-op-bezoek-verpleeghuis` | Een dochter bekijkt met haar oude moeder een fotoalbum. | pagina 960×640 (35 kB)<br>midden 720×480 (23 kB)<br>klein 330×220 (8 kB)<br>delen 1200×675 (116 kB)<br>staand 1080×1350 (160 kB) | `/familie/gids/wat-kost-een-verpleeghuis/` |
| `thuishulp-wmo-eigen-bijdrage` | Een thuishulp vouwt de was op en praat met een oudere man met een rollator. | pagina 960×640 (30 kB)<br>midden 720×480 (20 kB)<br>klein 330×220 (8 kB)<br>delen 1200×675 (103 kB)<br>staand 1080×1350 (149 kB) | `/familie/rekenhulp/wmo/` |
| `moeder-en-dochter-na-overlijden-partner` | Een oudere vrouw en haar dochter zitten samen aan tafel met thee. | pagina 960×640 (26 kB)<br>midden 720×480 (18 kB)<br>klein 330×220 (7 kB)<br>delen 1200×675 (100 kB)<br>staand 1080×1350 (139 kB) | `/familie/gids/toeslagen-na-overlijden-partner/` |
| `vrouw-ontdekt-toeslagen-op-telefoon` | Een vrouw staat in haar keuken en kijkt verrast en blij op haar telefoon. | pagina 960×640 (27 kB)<br>midden 720×480 (19 kB)<br>klein 330×220 (8 kB)<br>delen 1200×675 (95 kB)<br>staand 1080×1350 (135 kB) | `/toeslagenradar/` |
| `gezin-aan-tafel-startpagina` | Een moeder, een vader en hun twee kinderen zitten op een lichte ochtend samen aan de keukentafel met een laptop en een open brief. | pagina 960×640 (37 kB)<br>midden 720×480 (21 kB)<br>klein 330×220 (8 kB)<br>breed 1536×640 (52 kB)<br>breed klein 720×352 (17 kB)<br>delen 1200×675 (117 kB)<br>staand 1080×1350 (146 kB) | `/en/`, `/` |

## Plaatjes met bedragen

| Bestand (`public/beeld/`) | Maat | Grootte | Waar |
|---|---|---|---|
| `betaaldagen-toeslagen-staand.jpg` | 1080×1350 | 168 kB | Berichten en Pinterest (`social/render.js`, `social/pinterest.js`) |
| `betaaldagen-toeslagen-staand.webp` | 1080×1350 | 80 kB | `/uitbetaaldatum-toeslagen/` |
| `betaaldagen-toeslagen.jpg` | 1200×675 | 106 kB | deelplaatje of zoekgegevens: `/uitbetaaldatum-toeslagen/` |
| `betaaldagen-toeslagen.webp` | 1200×675 | 56 kB | `/uitbetaaldatum-toeslagen/`; via `/sitemap.xml` |
| `een-op-de-acht-mist-zorgtoeslag-staand.jpg` | 1080×1350 | 137 kB | Berichten en Pinterest (`social/render.js`, `social/pinterest.js`) |
| `een-op-de-acht-mist-zorgtoeslag-staand.webp` | 1080×1350 | 52 kB | **nergens** |
| `een-op-de-acht-mist-zorgtoeslag.jpg` | 1200×675 | 85 kB | **nergens** |
| `een-op-de-acht-mist-zorgtoeslag.webp` | 1200×675 | 35 kB | **nergens** |
| `hoeveel-toeslag-per-inkomen-staand.jpg` | 1080×1350 | 134 kB | Berichten en Pinterest (`social/render.js`, `social/pinterest.js`) |
| `hoeveel-toeslag-per-inkomen-staand.webp` | 1080×1350 | 68 kB | `/toeslagen-per-inkomen/` |
| `hoeveel-toeslag-per-inkomen.jpg` | 1200×675 | 95 kB | deelplaatje of zoekgegevens: `/toeslagen-per-inkomen/` |
| `hoeveel-toeslag-per-inkomen.webp` | 1200×675 | 49 kB | `/toeslagen-per-inkomen/`; via `/sitemap.xml` |
| `toeslagen-gezin-voorbeelden-staand.jpg` | 1080×1350 | 131 kB | Berichten en Pinterest (`social/render.js`, `social/pinterest.js`) |
| `toeslagen-gezin-voorbeelden-staand.webp` | 1080×1350 | 65 kB | `/toeslagen-met-kinderen/` |
| `toeslagen-gezin-voorbeelden.jpg` | 1200×675 | 98 kB | **nergens** |
| `toeslagen-gezin-voorbeelden.webp` | 1200×675 | 52 kB | `/toeslagen-met-kinderen/` |
| `wie-mist-het-vaakst-zorgtoeslag-staand.jpg` | 1080×1350 | 129 kB | Berichten en Pinterest (`social/render.js`, `social/pinterest.js`) |
| `wie-mist-het-vaakst-zorgtoeslag-staand.webp` | 1080×1350 | 63 kB | `/toeslagen-mislopen/` |
| `wie-mist-het-vaakst-zorgtoeslag.jpg` | 1200×675 | 87 kB | **nergens** |
| `wie-mist-het-vaakst-zorgtoeslag.webp` | 1200×675 | 46 kB | `/toeslagen-mislopen/` |

## Merk, iconen en deelplaatjes

| Bestand | Maat | Grootte | Waar |
|---|---|---|---|
| `public/favicon.svg` | 64×64 | 1 kB | 153 pagina's, o.a. `/404.html`, `/abonnementen-overzicht/`, `/achterstand-zorgverzekering/`; via `/manifest.webmanifest` |
| `public/img/helder.svg` | 64×64 | 1 kB | 127 pagina's, o.a. `/abonnementen-overzicht/`, `/achterstand-zorgverzekering/`, `/alle-regelingen/`; via `/css/site.css`, `/js/app.js`, `/js/chat.js` |
| `public/img/iconen.svg` | 54 iconen | 8 kB | 85 pagina's, o.a. `/abonnementen-overzicht/`, `/besparen/`, `/brief-uitleggen/`; via `/js/app.js`, `/js/familie-ui.js`, `/js/gids-ui.js` |
| `public/og-besparen.png` | 1200×630 | 251 kB | deelplaatje of zoekgegevens: `/abonnementen-overzicht/`, `/eigen-risico-berekenen/` |
| `public/og-familie.png` | 1200×630 | 260 kB | deelplaatje of zoekgegevens: 6 pagina's, o.a. `/familie/bronnen/`, `/familie/checklist/na-overlijden/`, `/familie/gids/geld-van-je-ouders-verantwoorden/` |
| `public/og-pro.png` | 1200×630 | 272 kB | deelplaatje of zoekgegevens: 4 pagina's, o.a. `/afmelden/`, `/beheer/`, `/voor-organisaties/kinderopvang/` |
| `public/og.png` | 1200×630 | 272 kB | deelplaatje of zoekgegevens: 98 pagina's, o.a. `/404.html`, `/achterstand-zorgverzekering/`, `/alle-regelingen/` |

Het logo in de kop is tekst: een euroteken en de naam in Fraunces (`src/site/layout.js`). Er is dus geen logobestand.

### Iconen in `iconen.svg` (54)

Lijniconen, 24 punten groot, zelf getekend. Het getal is het aantal pagina's; "script" betekent dat code in de browser het icoon plaatst.

`bank` 1 · `bel` 1 · `bliksem` 2 · `brief` 4 · `bron` 8 · `camera` 2 · `chevron` 1 · `contract` 1 · `deel` 1 · `document` 3 · `download` 2 · `euro` 3 · `familie` 1 · `gebruiker` 62 · `geld` 1 · `grafiek` 2 · `hand` 3 · `hart` 1 · `huis` 5 · `info` 1 · `instellingen` 1 · `kaars` 2 · `kalender` 12 · `klok` 4 · `koffer` 1 · `krant` 1 · `kruis` 1 · `label` 1 · `logboek` 3 · `menu` 1 · `oog` 1 · `pijl` 6 · `pijl-terug` 2 · `plus` 1 · `potlood` 1 · `prullenbak` 1 · `rekenmachine` 2 · `schild` 2 · `sleutel` 1 · `slot` 2 · `ster` 1 · `taak` 2 · `telefoon` 2 · `uitnodigen` 1 · `uitroep` 1 · `upload` 2 · `video` 1 · `vink` 3 · `vliegtuig` 1 · `waarschuwing` 2 · `weegschaal` 2 · `zoek` 1 · `zon` 1 · `zorg` 4

## Uitlegvideo's

| Bestand (`public/video/uitleg/`) | Maat | Duur | Grootte | Waar |
|---|---|---|---|---|
| `na-overlijden-verticaal.jpg` | 1080×1920 | – | 108 kB | via `/video/uitleg/verticaal.json`; Video voor Instagram, Facebook en TikTok (`social/content.js`) |
| `na-overlijden-verticaal.mp4` | 1080×1920 | 20 s | 1,1 MB | via `/video/uitleg/verticaal.json`; Video voor Instagram, Facebook en TikTok (`social/content.js`) |
| `na-overlijden.jpg` | 1280×720 | – | 56 kB | deelplaatje of zoekgegevens: `/familie/checklist/na-overlijden/`; via `/video/uitleg/manifest.json` |
| `na-overlijden.mp4` | 1280×720 | 20 s | 1,1 MB | `/familie/checklist/na-overlijden/`; deelplaatje of zoekgegevens: `/familie/checklist/na-overlijden/`; via `/video/uitleg/manifest.json` |
| `na-overlijden.vtt` | – | – | 1 kB | `/familie/checklist/na-overlijden/`; via `/video/uitleg/manifest.json` |
| `na-overlijden.webp` | 960×540 | – | 15 kB | `/familie/checklist/na-overlijden/` |
| `pro-verticaal.jpg` | 1080×1920 | – | 137 kB | via `/video/uitleg/verticaal.json`; Video voor Instagram, Facebook en TikTok (`social/content.js`) |
| `pro-verticaal.mp4` | 1080×1920 | 30 s | 3,3 MB | via `/video/uitleg/verticaal.json`; Video voor Instagram, Facebook en TikTok (`social/content.js`) |
| `pro.jpg` | 1280×720 | – | 76 kB | deelplaatje of zoekgegevens: `/hulpverleners/`; via `/video/uitleg/manifest.json` |
| `pro.mp4` | 1280×720 | 30 s | 3,0 MB | `/hulpverleners/`; deelplaatje of zoekgegevens: `/hulpverleners/`; via `/video/uitleg/manifest.json` |
| `pro.vtt` | – | – | 1 kB | `/hulpverleners/`; via `/video/uitleg/manifest.json` |
| `pro.webp` | 960×540 | – | 24 kB | `/hulpverleners/` |
| `toeslagen-verticaal.jpg` | 1080×1920 | – | 149 kB | via `/video/uitleg/verticaal.json`; Video voor Instagram, Facebook en TikTok (`social/content.js`) |
| `toeslagen-verticaal.mp4` | 1080×1920 | 25 s | 1,9 MB | via `/video/uitleg/verticaal.json`; Video voor Instagram, Facebook en TikTok (`social/content.js`) |
| `toeslagen.jpg` | 1280×720 | – | 88 kB | deelplaatje of zoekgegevens: `/`; via `/video/uitleg/manifest.json` |
| `toeslagen.mp4` | 1280×720 | 25 s | 1,8 MB | `/`; deelplaatje of zoekgegevens: `/`; via `/video/uitleg/manifest.json` |
| `toeslagen.vtt` | – | – | 1 kB | `/`; via `/video/uitleg/manifest.json` |
| `toeslagen.webp` | 960×540 | – | 28 kB | `/` |
| `verpleeghuis-verticaal.jpg` | 1080×1920 | – | 109 kB | via `/video/uitleg/verticaal.json`; Video voor Instagram, Facebook en TikTok (`social/content.js`) |
| `verpleeghuis-verticaal.mp4` | 1080×1920 | 30 s | 2,4 MB | via `/video/uitleg/verticaal.json`; Video voor Instagram, Facebook en TikTok (`social/content.js`) |
| `verpleeghuis.jpg` | 1280×720 | – | 58 kB | deelplaatje of zoekgegevens: `/familie/rekenhulp/verpleeghuis/`; via `/video/uitleg/manifest.json` |
| `verpleeghuis.mp4` | 1280×720 | 30 s | 2,2 MB | `/familie/rekenhulp/verpleeghuis/`; deelplaatje of zoekgegevens: `/familie/rekenhulp/verpleeghuis/`; via `/video/uitleg/manifest.json` |
| `verpleeghuis.vtt` | – | – | 1 kB | `/familie/rekenhulp/verpleeghuis/`; via `/video/uitleg/manifest.json` |
| `verpleeghuis.webp` | 960×540 | – | 17 kB | `/familie/rekenhulp/verpleeghuis/` |
| `zorgtoeslag-verticaal.jpg` | 1080×1920 | – | 108 kB | via `/video/uitleg/verticaal.json`; Video voor Instagram, Facebook en TikTok (`social/content.js`) |
| `zorgtoeslag-verticaal.mp4` | 1080×1920 | 18 s | 1,3 MB | via `/video/uitleg/verticaal.json`; Video voor Instagram, Facebook en TikTok (`social/content.js`) |
| `zorgtoeslag.jpg` | 1280×720 | – | 62 kB | deelplaatje of zoekgegevens: `/zorgtoeslag-berekenen/`; via `/video/uitleg/manifest.json` |
| `zorgtoeslag.mp4` | 1280×720 | 18 s | 1,3 MB | `/zorgtoeslag-berekenen/`; deelplaatje of zoekgegevens: `/zorgtoeslag-berekenen/`; via `/video/uitleg/manifest.json` |
| `zorgtoeslag.vtt` | – | – | 1 kB | `/zorgtoeslag-berekenen/`; via `/video/uitleg/manifest.json` |
| `zorgtoeslag.webp` | 960×540 | – | 18 kB | `/zorgtoeslag-berekenen/` |
| `zzp-verticaal.jpg` | 1080×1920 | – | 132 kB | via `/video/uitleg/verticaal.json`; Video voor Instagram, Facebook en TikTok (`social/content.js`) |
| `zzp-verticaal.mp4` | 1080×1920 | 22 s | 1,6 MB | via `/video/uitleg/verticaal.json`; Video voor Instagram, Facebook en TikTok (`social/content.js`) |
| `zzp.jpg` | 1280×720 | – | 73 kB | deelplaatje of zoekgegevens: `/zzp-toeslagen/`; via `/video/uitleg/manifest.json` |
| `zzp.mp4` | 1280×720 | 22 s | 1,5 MB | `/zzp-toeslagen/`; deelplaatje of zoekgegevens: `/zzp-toeslagen/`; via `/video/uitleg/manifest.json` |
| `zzp.vtt` | – | – | 1 kB | `/zzp-toeslagen/`; via `/video/uitleg/manifest.json` |
| `zzp.webp` | 960×540 | – | 21 kB | `/zzp-toeslagen/` |

Titel per video: toeslagen = "Mis je toeslag?" · pro = "Mist je cliënt geld, of dreigt een terugbetaling?" · zzp = "Toeslagbewaker voor zzp’ers" · zorgtoeslag = "Zorgtoeslag in 1 minuut" · verpleeghuis = "Wat kost het verpleeghuis?" · na-overlijden = "Na een overlijden: wat moet er geregeld?".

Makers van de beelden (Pixabay, gratis licentie; ze staan ook in het [colofon](https://www.toeslagbuddy.nl/colofon/)): [Matthias_Groeneveld](https://pixabay.com/users/Matthias_Groeneveld-4535957/), [elchao](https://pixabay.com/users/elchao-230475/), [conte_public](https://pixabay.com/users/conte_public-41658361/), [Coverr-Free-Footage](https://pixabay.com/users/Coverr-Free-Footage-1281706/), [Amorn_mimi](https://pixabay.com/users/Amorn_mimi-27759397/), [chayka1270](https://pixabay.com/users/chayka1270-5469348/), [RainMeditateHub](https://pixabay.com/users/RainMeditateHub-51172146/), [tolomedia43](https://pixabay.com/users/tolomedia43-22510349/), [chuduyen215](https://pixabay.com/users/chuduyen215-13161249/), [MuhammadAhmad10](https://pixabay.com/users/MuhammadAhmad10-46165548/), [Josh_Malic](https://pixabay.com/users/Josh_Malic-16268690/), [Life-Of-Vids](https://pixabay.com/users/Life-Of-Vids-1282862/), [adege](https://pixabay.com/users/adege-4994132/), [Sidibe_KaGaks](https://pixabay.com/users/Sidibe_KaGaks-7142499/), [Yulia_Repnikova](https://pixabay.com/users/Yulia_Repnikova-13742627/), [SYG_Anime](https://pixabay.com/users/SYG_Anime-7158719/), [Suraajm20](https://pixabay.com/users/Suraajm20-48017103/), [rec_muns](https://pixabay.com/users/rec_muns-15787888/).

## Clips van fictieve personen (staan uit)

| Map | Bestanden | Maat | Samen |
|---|---|---|---|
| `public/video/gezichten/` | 2 | 512×768 | 270 kB |
| `public/video/henk/` | 13: aanvragen, huurtoeslag, intro, ja, kinderbijslag, kinderopvangtoeslag, kindgebondenBudget, nee, tip, zorgtoeslag, zzpBij, zzpGoed, zzpTerug | 432×768 | 2,1 MB |
| `public/video/sanne/` | 13: aanvragen, huurtoeslag, intro, ja, kinderbijslag, kinderopvangtoeslag, kindgebondenBudget, nee, tip, zorgtoeslag, zzpBij, zzpGoed, zzpTerug | 432×768 | 2,3 MB |

## Ingesproken zinnen

147 geluiden (mp3, samen 6,1 MB) in `public/stem/`. Elke zin en zijn bestand staan in `public/stem/opnames.json`; de naam is een vingerafdruk van de zin. Verandert de zin, dan blijft het daar stil tot hij opnieuw is ingesproken (`scripts/video/stem_vox.py`).
Ze klinken bij de knop "Lees voor" van BriefBuddy, de uitleg van een brief en de introductie van Buddy (`public/js/stem.js`).

## Lettertypen

| Bestand (`public/fonts/`) | Grootte | Waar |
|---|---|---|
| `figtree-latin-ext-wght-normal.woff2` | 10 kB | via `/css/site.css` |
| `figtree-latin-wght-normal.woff2` | 20 kB | 153 pagina's, o.a. `/404.html`, `/abonnementen-overzicht/`, `/achterstand-zorgverzekering/`; via `/css/site.css` |
| `fraunces-latin-ext-soft-normal.woff2` | 56 kB | via `/css/site.css` |
| `fraunces-latin-kop.woff2` | 18 kB | 153 pagina's, o.a. `/404.html`, `/abonnementen-overzicht/`, `/achterstand-zorgverzekering/`; via `/css/site.css` |
| `fraunces-latin-soft-normal.woff2` | 62 kB | alleen bij het maken: `social/render.js`, `scripts/beelden.js`, `scripts/og-paginas.js` |
| `nunito-latin-ext-wght-normal.woff2` | 36 kB | via `/css/site.css` |
| `nunito-latin-wght-normal.woff2` | 39 kB | via `/css/site.css` |

De browser haalt een lettertype pas op als een pagina het gebruikt. Nunito staat nog in `src/site/styles.css` (de basis van vóór het huidige ontwerp); `src/site/ontwerp.css` zet Fraunces en Figtree ervoor in de plaats.

## Alleen in de repository, niet op de site

| Map | Bestanden | Samen | Waarvoor |
|---|---|---|---|
| `data/video/beelden/` | 22 | 29,9 MB | Korte clips die in de uitlegvideo's zitten (`scripts/video/uitleg.js`) |
| `data/video/stem/` | 143 | 5,9 MB | Opnames voor video's en ingesproken zinnen |
| `docs/screenshots/` | 20 | 6,7 MB | Oude schermafbeeldingen |
| `docs/video-proef/` | 20 | 1,6 MB | Proef met pratende gezichten |
| `test/fixtures/` | 4 | 2,6 MB | Voor de tests: `foto-cjib-gewoon.jpg`, `foto-cjib-slecht.jpg`, `foto-gemeente-gewoon.jpg`, `clip.webm` |
