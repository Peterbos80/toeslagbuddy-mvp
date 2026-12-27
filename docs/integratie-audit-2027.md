# Integraties en groei: controle en plan voor 2027

27 december 2026. Aanvulling op [vindbaarheid-audit.md](vindbaarheid-audit.md) (techniek van de site) en [bezoekerswerving.md](bezoekerswerving.md) (keuze van kanalen). Wat daar staat, staat hier niet opnieuw.
Bezoekcijfers en opbrengst staan nooit in deze openbare map. Die staan in `/beheer/` en in de dagelijkse mail.

**Hoe ver is iets?** Vijf treden: *aanwezig* (code of account bestaat) → *ingesteld* → *verbonden* (de andere kant antwoordt) → *werkt* (gezien in het echt) → *levert op* (bezoek of geld geteld). Een trede telt alleen met bewijs.

## 1. De kern

1. **Meten, zoeken en publiceren werken.** Google en Bing lezen de sitemap, de eigen teller telt en Facebook krijgt vanzelf berichten.
2. **Er is nog nergens geld mee verdiend.** Vier partners zijn goedgekeurd. AdSense, Awin en bol beslissen nog.
3. **Het zwaarste gat is de zorgverzekering.** Bij Daisycon en TradeTracker past geen enkele partner, en Awin is nog niet goedgekeurd. Het overstapseizoen sluit op 31 december.
4. **Meer kanalen lossen dat niet op.** Met de verwachte bezoekers per kanaal is € 20.000 per jaar niet te halen (zie deel 5). Verdienen per bezoeker is even belangrijk als bereik.

## 2. Integratiematrix

Gratis: ja betekent binnen het gratis pakket, zonder betaalgegevens.

| Integratie | Aanwezig | Verbonden | Getest | Gratis | Benodigde accountactie | Commerciële waarde | Prioriteit | Status |
|---|---|---|---|---|---|---|---|---|
| **Zoeken** | | | | | | | | |
| Google Search Console | ja | ja | 27-12: sitemap gelezen, startpagina in Google | ja | geen | hoog | P1 | werkt; zoekcijfers komen nog |
| Bing Webmaster | ja | ja | 26-12: sitemap gelezen | ja | geen | middel | P2 | werkt |
| IndexNow | ja | ja | bij elke publicatie | ja | geen | middel | P2 | werkt |
| Sitemap, gegevens voor zoekmachines, deelplaatjes | ja | n.v.t. | elke dag live nagekeken | ja | geen | hoog | P1 | werkt |
| GA4 en Tag Manager | nee | nee | – | ja | geen | laag | – | bewust niet: vraagt een cookiebalk, de eigen teller meet hetzelfde |
| **Sociaal** | | | | | | | | |
| Facebook-pagina | ja | ja, via RSS en IFTTT | 27-12: eerste bericht geplaatst | ja, 16 berichten per maand | actie in IFTTT één keer omzetten naar een linkbericht | middel | P1 | werkt; levert nog niets op |
| Meta Business Suite | hoort bij de pagina | niet nodig | niet bekeken | ja | geen | laag | P3 | alleen om met de hand te plannen |
| Instagram | berichten klaar | nee | nog nooit geplaatst | ja | professioneel account maken | middel | P1 | wacht op account |
| Koppeling Facebook en Instagram | nee | nee | – | ja | na het account | laag | P2 | wacht op account |
| Pinterest | feed klaar | nee | feed getest | ja | bedrijfsaccount maken en domein claimen | onbekend | P2 | gebouwd op 27-12 |
| YouTube | video's klaar | nee | – | ja | kanaal maken en video's uploaden | middel | P2 | wacht op account |
| TikTok | video's klaar | nee | – | ja | account, en keuring van de app | laag | P3 | bewust later |
| **Verspreiding** | | | | | | | | |
| Delen via WhatsApp | ja | n.v.t. | ja | ja | geen | middel | P1 | werkt |
| Herinneringen per mail (Brevo) | ja | ja | ja, met dubbele aanmelding | ja, 300 per dag | geen | middel | P2 | werkt |
| Nieuwsbrief | nee | – | – | ja | geen | laag | P3 | pas zinvol met bezoekers |
| Rekenhulp op andere sites | ja | ja | ja | ja | geen | hoog | P1 | werkt; wacht op gebruikers |
| WordPress-winkel | plugin klaar | nee | ja | ja | besluit staat in `/beheer/` | hoog | P1 | wacht op besluit |
| Links en gastartikelen | teksten klaar | n.v.t. | – | ja | persoonlijk benaderen | hoog | P1 | alleen de eigenaar mag dit |
| **Verdienen** | | | | | | | | |
| Daisycon | ja | ja | ja, elke dag | ja | geen | hoog | P1 | 4 goedgekeurd, 12 in behandeling; 5 bewust niet aangevraagd (hoogstens een paar per onderwerp) |
| TradeTracker | ja | ja | ja, elke dag | ja | geen | hoog | P1 | 17 in behandeling, 0 goedgekeurd |
| Awin (zorgverzekering) | code klaar | nee | – | ja | na goedkeuring de sleutel in GitHub | zeer hoog | **P1** | aangevraagd |
| AdSense | ja | code staat op de site | – | ja | na goedkeuring het toestemmingsbericht aanzetten | middel | P1 | aangevraagd |
| bol | code klaar | nee | – | ja | na goedkeuring drie gegevens in GitHub | laag | P3 | aangevraagd |
| **Meten** | | | | | | | | |
| Eigen teller | ja | ja | ja | ja | geen | hoog | P1 | werkt |
| Bezoek per kanaal | ja | ja | ja | ja | geen | hoog | P1 | werkt; Pinterest, YouTube en TikTok toegevoegd |
| Bezoek per bericht | ja | ja | ja | ja | geen | middel | P1 | gebouwd op 27-12 |
| Check begonnen, afgemaakt, kans gevonden | ja | ja | ja | ja | geen | hoog | P1 | werkt |
| Partnerkliks per kanaal | ja | ja | ja | ja | geen | hoog | P1 | werkt |
| Opbrengst van Daisycon | ja | ja | dagtotaal komt binnen | ja | geen | hoog | P1 | werkt; nog geen verkoop om het aan te zien |
| Opbrengst per kanaal | nee | – | – | ja | geen | middel | P3 | bewust geschat: exact meten kan alleen door mensen te volgen |
| Nieuwe en terugkerende bezoekers | deels | – | – | ja | geen | laag | P3 | alleen via mail, agenda en de Radar; mensen herkennen doen we niet |
| **Machine** | | | | | | | | |
| GitHub Actions, Supabase, dagelijkse werksessie | ja | ja | elke dag | ja, openbare map | geen | hoog | P1 | werkt |

## 3. De vijf grootste gaten

1. **Geen partner voor de zorgverzekering**, terwijl dat onderwerp het meest betaalt. Afhankelijk van Awin.
2. **Geen enkele bewezen opbrengst.** Elke rekensom hieronder is dus een aanname.
3. **Weinig links van andere websites.** Google weegt dat zwaar en dit mag niet automatisch.
4. **Instagram, Pinterest en YouTube hebben geen account.** Het materiaal ligt klaar.
5. **Te weinig bezoekers om iets te vergelijken.** Beeld of knoppen verbeteren op cijfers kan pas vanaf een paar honderd bezoeken per variant.

## 4. De drie snelste kansen

1. **Awin zodra het is goedgekeurd.** De knoppen en pagina's voor overstappen staan er al. Voor dit seizoen is het waarschijnlijk te laat, voor november 2027 niet.
2. **Energie nu.** Dit is het enige grote onderwerp met een goedgekeurde vergelijker, en overstappen kan het hele jaar.
3. **Facebook als linkbericht.** Eén keer omzetten, daarna is de hele kaart aanklikbaar en telt elk bericht apart.

## 5. Wat is nodig voor € 20.000 per jaar?

De aannames staan in `data/agents/economie.json`. **Er is er nog niet één bewezen.** De agent vervangt ze zodra er genoeg is geteld.

| Scenario | Klikt op partner | Sluit iets af | Commissie | Per 1.000 bezoeken | Bezoeken per maand | Verkopen per jaar |
|---|---|---|---|---|---|---|
| Voorzichtig | 1% | 2% | € 15 | € 1,44 | 1.157.000 | 2.778 |
| Realistisch | 2% | 4% | € 25 | € 15,00 | 111.000 | 1.067 |
| Ambitieus | 4% | 6% | € 40 | € 73,28 | 22.700 | 655 |

Alle kanalen die aan staan, leveren na zes maanden naar schatting 2.300 tot 17.000 bezoeken per maand op. In het realistische scenario is dat € 34 tot € 255 per maand.
**€ 20.000 vraagt dus allebei: veel meer zoekverkeer én meer opbrengst per bezoeker.** Organisaties die betalen, tellen het snelst op, maar daar hoort in de regel een inschrijving bij de KvK bij, en die is er bewust niet.

| Bewezen | Nog te testen |
|---|---|
| Google stuurt bezoekers | hoeveel, en op welke vragen |
| Facebook plaatst vanzelf | of iemand doorklikt |
| Partnerkliks worden geteld | of kliks tot verkoop leiden |
| De check wordt gebruikt | of 60% hem afmaakt |

## 6. Uitvoering

Alles draait op de bestaande agents en workflows. Er komt geen nieuwe agent bij.

| Wat | Hangt af van | Klaar als | Test | Wie |
|---|---|---|---|---|
| Facebook-kaart aanklikbaar | IFTTT-actie | een klik op de kaart opent de juiste pagina | bezoek met `ref=facebook` in de teller | eigenaar, één keer |
| Pinterest aan | account en domein | pins verschijnen vanzelf | `pinterest-feed.test.js`, bezoek met `ref=pinterest` | eigenaar, daarna vanzelf |
| Instagram zonder steeds een nieuwe sleutel | account | de sleutel verlengt zichzelf en staat alleen versleuteld in de map, zoals bij Daisycon | verlengen lukt twee keer achter elkaar | Claude, na het account |
| Berichten over een ander inkomen en over huren | niets | beide onderwerpen staan in de kalender | `facebook-feed.test.js` | agent sociaal, elke maandag |
| Awin aansluiten | goedkeuring | zorgvergelijker staat op de overstappagina, met “Partnerlink” | dagelijkse partnerrun | Claude, na de sleutel |
| Slecht werkende berichten vervangen | bezoek per bericht | na acht berichten per soort vervalt de zwakste soort | dagelijkse mail | agent sociaal |

**Eerst een mens:** nieuwe accounts, koppelingen en rechten, bedragen die niet uit een officiële bron komen, en alles wat geld kost.

### Hoe Pinterest werkt

Pinterest leest zelf een RSS-feed van een geclaimde website; een sleutel of koppeldienst is niet nodig. De feed staat op `/social/pinterest.xml`.
Er komt alleen beeld in dat blijft kloppen: plaatjes met bedragen en data, en rekenvoorbeelden. Geen deadlines, geen meningen en geen video.
We kijken naar kliks naar de site, niet naar weergaven.

### Privacy en veiligheid

- Geen cookies, geen herkenning van personen, geen inkomens of toeslagen naar een ander.
- De teller neemt van een bericht alleen de vaste naam over (zoals `aow-3-2027-01-11`), nooit vrije tekst.
- Sleutels staan alleen in GitHub of Supabase. Cijfers gaan versleuteld of per mail.
- Foto's zijn zelf gemaakt met een open model; dat staat in de voorwaarden.

## 7. Meetplan voor 90 dagen

| Periode | Kijken naar | Goed | Anders |
|---|---|---|---|
| 28 dec – 26 jan | staat alles aan, eerste zoekvragen, eerste kliks | zoekcijfers zichtbaar; elk kanaal telt minstens één bezoek | kanaal nakijken, niet meer plaatsen |
| 27 jan – 25 feb | bezoek per kanaal en per bericht | Facebook 20 bezoeken in 28 dagen; Radar 60% afgemaakt | Facebook terug naar één bericht per week; Radar korter |
| 26 feb – 27 mrt | partnerkliks, eerste verkoop | 2% klikt; de eerste goedgekeurde verkoop | andere partner of plek; daarna pas meer bereik |

Vaste momenten: 15 februari oordeel per kanaal, 28 maart oordeel over de Radar en deze rekensom opnieuw met echte cijfers.
De grenzen hierboven zijn keuzes om op te sturen, geen voorspellingen.

## 8. Wat nog onzeker is

- **IFTTT.** De eigen pagina met prijzen was hier niet te lezen. Zoekresultaten spreken elkaar tegen over welke acties bij het gratis pakket horen. Vraagt IFTTT om een betaald pakket, dan stoppen we en gebruiken we dezelfde feed ergens anders.
- **YouTube.** Volgens meerdere sites mogen video's van een niet gekeurd project sinds november 2026 weer openbaar staan. In de wijzigingslijst van Google vonden we dat niet terug.
- **Pinterest.** De maat van onze plaatjes (4:5) is niet nagekeken bij Pinterest zelf.

**Bronnen:** [Pinterest: pins uit een RSS-feed](https://help.pinterest.com/en-gb/node/1616) · [Pinterest: veel pins tegelijk](https://create.pinterest.com/nl/product-features/bulk-content-creation/) · [YouTube: video's uploaden via de API](https://developers.google.com/youtube/v3/docs/videos/insert) · [YouTube: wijzigingslijst](https://developers.google.com/youtube/v3/revision_history?hl=en) · [over de wijziging bij YouTube](https://qpost.dev/guides/youtube-api-uploads-private/) · [IFTTT: gratis pakket](https://latenode.com/blog/ifttt-free-plan) · [Instagram: sleutel verlengen](https://www.tryadeli.com/blog/instagram-api-access-token)
