# De AI-agentorganisatie van ToeslagBuddy

Doel: € 20.000 omzet per jaar, met hoogstens 30 tot 60 minuten werk per week voor de eigenaar en € 0 aan vaste kosten.

## In het kort

Drie keer per dag (07:07, 11:07 en 15:07 UTC) start GitHub `.github/workflows/agents.yml`. De orkestrator kijkt wat aan de beurt is, verdeelt het werk over acht agents, keurt wat zij opleveren en geeft vervolgwerk door. Op maandag gaat er één weekrapport naar info@toeslagbuddy.nl. Alles staat ook in /beheer/.

| Laag | Wat | Tokens |
|---|---|---|
| Vast werk | Acht agents met vaste regels in GitHub Actions | 0 |
| Denkwerk | De dagelijkse werksessie van Claude: pagina's schrijven, storingen herstellen, kansen beoordelen | ja, alleen als er opdrachten op het bord staan |
| Beslissen | De eigenaar: contracten, geld, betaalde diensten. Bellen mag, hoeft niet | – |

## Wie doet wat

De volledige lijst met ritme, waarde en acceptatiecriterium per taak staat in `agents/register.js`. Elke taaksoort hoort bij precies één agent.

| Agent | Werk |
|---|---|
| Chief AI Orchestrator | prioriteit, verdeling, kwaliteit, deadlines, leren, rapport |
| Market Intelligence | doelgroepen wegen en bronnen controleren, concurrenten volgen |
| Lead Generation | organisaties uit openbare registers, website bekijken, scoren |
| Growth & Marketing | zoekkansen, landingspagina's, experimenten |
| Sales | aanvragen automatisch beantwoorden per e-mail (hoogstens drie), opvolging, belbriefjes voor wie wil bellen |
| Partnership | onderwerpen zonder partner, partnerkansen |
| Revenue & Analytics | eigen bezoekersteller lezen, verbeterkansen vinden, het effect van elke verbetering meten, prognose met bandbreedte |
| Automation & Technical | automatiseringen, gratis limieten, gegevenskwaliteit, vastgelopen taken |

## Hoe de orkestrator kiest

- **Prioriteit** = waarde × kans × (1 − risico) × geleerd gewicht ÷ √minuten. Werk dat te laat is schuift omhoog.
- **Ritme:** levert een taak niets nieuws op, dan komt hij minder vaak terug (tot een maximum). Bij nieuws gaat hij terug naar het normale ritme.
- **Fouten:** na 1 uur en na 6 uur opnieuw. Na drie keer wordt het een opdracht op het bord.
- **Leren:** een doelgroep heet pas een *meting* vanaf tien contacten. Daarvoor is het een *hypothese*.
- **Kwaliteitspoort:** geen lead zonder bron, geen getal zonder herkomst, geen persoonsgegevens.

## Wat agents mogen

| Zelf | Alleen na een ja van de eigenaar | Nooit |
|---|---|---|
| onderzoeken, meten, voorstellen en inhoud voorbereiden, experimenten voorstellen, bewaken, mailen aan wie zelf contact zocht of ja zei | contract, aanbod, betaling, pilot tegen betaling, nieuwe betaalde dienst, campagne | bulkberichten, automatisch bellen, iets betaalds activeren |

Reclame per e-mail mag alleen met toestemming vooraf (Telecommunicatiewet, artikel 11.7). Daarom mailt Sales alleen organisaties die zelf iets aanvroegen of ja hebben gezegd: hoogstens drie mails (meteen, na 4 en na 10 dagen), elk met een afmeldlink naar `/afmelden/`. De database bewaakt dat zelf (`agents.mails_klaarzetten`), dus een fout in de code kan geen mail zonder toestemming opleveren. Voor andere organisaties ligt er een belbriefje klaar.

## Hoe klanten binnenkomen zonder werk voor de eigenaar

1. Google: `/voor-organisaties/`, `/voor-organisaties/kinderopvang/`, `/widget/` en `/hulpverleners/`.
2. De rekenhulpen op andere websites hebben onderaan een link naar ToeslagBuddy.
3. Wie het formulier invult, krijgt meteen de code en de stappen per mail.

## Meten en verbeteren

De eigen teller (`public/js/teller.js` → `agents.teller`) bewaart dagtotalen: pagina, herkomst (alleen de domeinnaam), telefoon of computer, rekenhulp begonnen en afgerond, partnerklik, fouten, laadsnelheid. Geen cookies, geen IP-adres, nooit wat iemand invult. Totalen blijven 400 dagen staan.

`cijfers.inzichten` kijkt elke week waar bezoekers afhaken, welke pagina's fouten geven of traag zijn en welke adressen niet bestaan. Wat daarmee gebeurt, regelt de verbeterlus.

## De zelfverbeterende lus

De productagent (`agents/taken/product.js`, rekenkern `agents/lus.js`) beheert alle functies in `data/agents/functies.json`. Hij werkt in een kring:

1. **Meten.** Elke functie krijgt elke week een oordeel: groeit, houden, verbeteren, krimpt, sluimert of te vroeg. Een doel is wat onze eigen betere pagina's halen, zodra er vijf gemeten zijn.
2. **Kiezen.** De beste kansen worden opdrachten, elk met één aanpak uit `data/agents/aanpakken.json`. De aanpak die het vaakst hielp gaat voor; af en toe probeert hij een andere.
3. **Bouwen en testen.** De dagelijkse werksessie van Claude voert de opdracht uit, één commit per verbetering. Publiceren kan alleen als alle tests groen zijn.
4. **Effect meten.** Na 14 dagen (bij weinig bezoek na 28 of 42) vergelijkt hij voor en na, gecorrigeerd voor wat de rest van de site deed. Hij kijkt ook of iets anders op die pagina slechter werd.
5. **Houden of terugdraaien.** Slechter? Dan haalt GitHub de wijziging er zelf weer uit (`agents/terugdraaien.js`): `git revert`, alle tests, publiceren. Zonder AI. Botst het met later werk, dan komt het op het bord.
6. **Leren.** Elke uitslag telt mee voor de volgende keuze.
7. **Zichzelf bijstellen.** Elke week kijkt de lus naar zijn eigen resultaten: gaat er veel mis, dan rustiger; helpt er veel, dan sneller (0 tot 3 per week). Werkt voor een maat geen enkele aanpak, dan vraagt hij om nieuwe ideeën, en die komen in de lijst.

**Grenzen.** De lus verandert nooit rekenregels, officiële bedragen, privacy, veiligheid, geld, de database, automatiseringen, de tests die dat bewaken of zijn eigen regels. Dat staat vast in `buitenGrens()` en wordt getest. Controleren kan met `node agents/terugdraaien.js --controleer <commit>`.

**Eerlijk.** Zonder genoeg bezoek zegt de lus 'te vroeg' en verandert hij niets. Bij ongeveer 100 weergaven van een pagina in vier weken komt de eerste opdracht.

## Waar staat wat

- **Openbaar (deze repository):** de code, `data/agents/*.json` (doelgroepen, concurrenten, partnerkansen, experimenten) en het issue *Agents: opdrachtenbord*. Daar staan geen namen van leads en geen omzet.
- **Afgeschermd (Supabase, schema `agents`):** taken, leads, metingen, logboek, rapporten en besluiten. De site kan er niet bij. /beheer/ wel, met inlogcode én authenticator-app.
- **Bewaren:** bezoekerstotalen 400 dagen, logboek 60 dagen, taken 180 dagen, leads waar nooit iets mee is gedaan 1 jaar.

## Voor de dagelijkse werksessie

1. Lees het issue *Agents: opdrachtenbord*. Staat er niets, dan is er geen werk.
2. Voer de opdrachten uit, hoogste eerst.
3. Een verbetering (`verbeter:…`) is precies één commit, met alleen de genoemde aanpak op de genoemde pagina, binnen de grenzen van de lus.
4. Zet in `data/agents/klaar.json` de sleutel, bij een verbetering als `{ "sleutel": "…", "commit": "…", "wat": "…" }`. De volgende run vinkt hem af. Zonder commit kan een verbetering niet vanzelf worden teruggedraaid.

## Tokens en kosten

- De drie runs per dag gebruiken geen taalmodel: 0 tokens, € 0.
- De werksessie van Claude valt binnen het bestaande abonnement. Schatting per dag met werk op het bord: 30.000 tot 60.000 tokens uitvoer en 200.000 tot 400.000 nieuwe tokens invoer. Zonder opdrachten: vrijwel niets.

## Fasen

| Fase | Wat | Status |
|---|---|---|
| 1 | Kern, takenlijst, agents, database, weekrapport, tests | gebouwd |
| 2 | Pagina's en rekenhulp voor organisaties, mailreeks met toestemming, afmelden | gebouwd |
| 3 | Eigen teller, inzichten en effectmeting | gebouwd |
| 4 | Eerste echte runs: registers en bronnen controleren, drempels bijstellen | loopt |
| 5 | Besluit over een betaalde versie (KvK) | pas bij drie organisaties die meedoen |

## Grenzen

- Agents volgen vaste regels. Ze begrijpen geen gesprek en bedenken geen nieuwe strategie.
- Bedragen per klant zijn aannames tot er klanten zijn.
- Betaald aanbieden vraagt een KvK-inschrijving. Dat besluit komt pas bij de eigenaar als drie organisaties meedoen.
- GitHub Actions is gratis zolang deze repository openbaar is.

## Testen

`node --test test/agents.test.js test/db/agents.test.js` test de regels en de hele keten in een echte Postgres-database.

## Inkomsten

| Bron | Hoe | Waar |
|---|---|---|
| TradeTracker | de cijferagent leest elke dag de transacties van de laatste 45 dagen | `agents.metingen` (privé) |
| Daisycon | de dagelijkse partnerrun leest ze, omdat de sleutel van Daisycon maar één keer per dag ververst mag worden | `agents.metingen` (privé) |

Alleen een dagtotaal (commissie en aantal). Afgekeurde transacties tellen als 0. Bedragen staan nooit in de
logs of in de repository, want die zijn openbaar; je ziet ze in het weekrapport in `/beheer/`.
