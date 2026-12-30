# Groeistrategie

Stand 30 december 2026. Hoort bij de [commerciële backlog](TOESLAGBUDDY_COMMERCIAL_BACKLOG.md).

## 1. Waar staan we echt?

Zes niveaus: **1** code aanwezig, **2** getest, **3** gekoppeld, **4** draait, **5** gebruik in het echt gezien, **6** levert geld op.

| Product | Niveau | Waarom niet hoger? |
|---|---|---|
| ToeslagenRadar en rekenhulpen | 4 | gebruik telt, maar de cijfers zijn nu niet uit te lezen |
| BriefBuddy | 4 | idem; nieuwste afscherming nog niet op de server |
| Mijn Buddy, kluis, herinneringen | 4 | idem |
| Helder | 4 | idem |
| Controle voor hulpverleners | 2 | nieuwe versie wacht op publicatie; geen bekende gebruiker |
| Pilot en evaluatie | 2 | nog geen deelnemer |
| Rekenhulp op andere websites | 4 | nog geen organisatie die hem gebruikt |
| Partnerlinks: energie, internet, sim only, boekhouden | 4 | nog geen verkoop aangetoond |
| Partnerlinks: zorgverzekering, verhuizen, laadpaal | 3 | wacht op adverteerders |
| Advertenties | 3 | wacht op Google |
| Agents | 4 | nieuwste versie nog niet op de server |

**Fase van het bedrijf: commercieel voorbereid.** Marktinteresse, pilotgebruik, betalingsbereidheid en omzet zijn nog niet aangetoond.

## 2. Voor wie kiezen we?

Score van 1 tot 5. Hoger is beter; bij risico betekent 5 weinig risico. Dit zijn oordelen, geen metingen.

| Groep | Behoefte | Betaalt | Snel | Bereik | Past | Risico | Totaal |
|---|---|---|---|---|---|---|---|
| Bewindvoerders en budgetcoaches | 5 | 2 | 4 | 3 | 5 | 4 | **23** |
| Softwareleveranciers | 3 | 4 | 2 | 4 | 4 | 3 | **20** |
| Consumenten met toeslagen | 5 | 1 | 5 | 2 | 5 | 4 | **22** |
| Mensen met een moeilijke brief | 5 | 1 | 5 | 2 | 5 | 3 | **21** |
| Kinderopvangorganisaties | 3 | 3 | 3 | 3 | 4 | 4 | **20** |
| Corporaties en gemeenten | 4 | 4 | 1 | 2 | 3 | 3 | **17** |

Keuze: **organisaties voor terugkerend geld, consumenten voor bereik en vertrouwen.**

## 3. Eén verhaal per groep

| Groep | Belofte | Eerste stap |
|---|---|---|
| Consument | Laat geen geld liggen | Start de gratis ToeslagenRadar |
| Brief gekregen | Begrijp wat erin staat en wat je moet doen | Kies een foto van je brief |
| Hulpverlener | Controleer al je cliënten op gemiste toeslagen | Controleer je hele lijst |

Mijn Buddy en Helder zijn hulp onderweg, geen eigen hoofdroute. Vaste lasten komen na het antwoord, niet ervoor.

## 4. Gevonden worden: vier groepen zonder overlap

| Groep | Hoofdpagina | Ondersteunend | Wat ontbrak |
|---|---|---|---|
| Toeslagen | `/toeslagenradar/` | rekenhulp per toeslag, `/toeslagen-mislopen/`, `/toeslagen-aanvragen/` | niets |
| Brieven | `/brief-uitleggen/` | `/brief-maken/`, `/brief-deurwaarder/`, `/brief-incassobureau/`, `/toeslag-terugbetalen/` | niets |
| Professionals | `/hulpverleners/` | `/bewindvoerder-toeslagen/`, `/hulpverleners/pilot/`, `/voor-organisaties/` | de tweede en derde, nu gemaakt |
| Besparen | `/besparen/` | energie, internet, zorgverzekering, `/regelingen-gemeente/` | niets |

Zoekvolumes zijn niet openbaar te vinden zonder betaald hulpmiddel. We gebruiken onze eigen zoekcijfers uit Google en Bing zodra er genoeg zijn.
De paginatitel van de startpagina is niet veranderd, alleen de grote kop.

## 5. Wat doen de agents?

| Gevraagde rol | Bestaande agent | Wat hij doet |
|---|---|---|
| Vindbaarheid | vindbaar, groei | zoekvragen, gaten, links |
| Markt | markt | elf concurrenten, prijzen, nieuwe kansen |
| Organisaties | leads, verkoop | openbare gegevens, score, voorstel klaarzetten; geen contact zonder toestemming |
| Groei | gebruik, inzichten, product | uitval en verbeteringen |
| Inhoud | groei, wekelijkse sessie | voorstellen en berichten |
| Rapport | weekrapport | resultaten, backlog, achterblijvers |

Er zijn geen nieuwe agents gebouwd.

## 6. De drie acties met het meeste effect

1. **Sleutel van Supabase vernieuwen.** Zonder cijfers en zonder de nieuwste agents sturen we blind.
2. **Tien organisaties persoonlijk vragen voor de pilot.** De teksten liggen klaar in het [plan](TOESLAGBUDDY_B2B_PLAN.md).
3. **Eén softwareleverancier spreken.** Dat is de enige zakelijke route die het jaardoel met weinig klanten kan halen.
