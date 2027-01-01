# De AI-agentorganisatie van ToeslagBuddy

Doel: € 3.000 omzet per maand (besluit van de eigenaar, 26-12-2026), met € 20.000 per jaar als eerste mijlpaal, met hoogstens 30 tot 60 minuten werk per week voor de eigenaar en € 0 aan vaste kosten.

## In het kort

De agents starten op twee manieren:

- **De database** (Supabase) start ze elk uur, en meteen als een organisatie iets aanvraagt. Dit is het klantwerk: aanvragen, mails met toestemming, trechter, koers en controle.
- **GitHub** start ze drie keer per dag (`.github/workflows/agents.yml`, vaak uren te laat). Dit is het zware werk: registers en websites lezen, marktkansen en bezoekcijfers.

Het is één orkestrator met één takenlijst. Een slot zorgt dat ze nooit tegelijk werken. De orkestrator kijkt wat aan de beurt is, verdeelt het werk over acht agents, keurt wat zij opleveren en geeft vervolgwerk door. Op maandag gaat er één weekrapport met zestien punten naar info@toeslagbuddy.nl. Alles staat ook in /beheer/.

| Laag | Wat | Tokens |
|---|---|---|
| Vast werk | Acht agents met vaste regels in Supabase en GitHub Actions | 0 |
| Denkwerk | De dagelijkse werksessie van Claude: pagina's schrijven, storingen herstellen, kansen beoordelen | ja, alleen als er opdrachten op het bord staan |
| Beslissen | De eigenaar: contracten, geld, betaalde diensten. Bellen mag, hoeft niet | – |

## Wie doet wat

De volledige lijst met ritme, waarde en acceptatiecriterium per taak staat in `agents/register.js`. Elke taaksoort hoort bij precies één agent.

| Agent | Werk |
|---|---|
| Chief AI Orchestrator | prioriteit, verdeling, kwaliteit, deadlines, leren, rapport |
| Market Intelligence | doorlopende kansenlijst (doelgroepen, openbare aanbestedingen, eigen zoekgedrag), bronnen controleren, concurrenten volgen |
| Lead Generation | organisaties uit openbare registers, website bekijken, scoren, koopintentie bepalen |
| Growth & Marketing | zoekkansen, landingspagina's, experimenten met hypothese, looptijd en conclusie |
| Sales | aanvragen automatisch beantwoorden per e-mail (hoogstens drie), opvolging, belbriefjes voor wie wil bellen (alleen rechtspersonen), volgen welke websites de rekenhulp echt gebruiken |
| Partnership | onderwerpen zonder partner, partnerkansen |
| Revenue & Analytics | eigen bezoekersteller lezen, verbeterkansen vinden, het effect van elke verbetering meten, trechter van negen fasen, omzet in vier soorten, koers voor de komende vier weken |
| Automation & Technical | automatiseringen, gratis limieten, gegevenskwaliteit, vastgelopen taken, dagelijkse kwaliteitscontrole op twintig thema's |

## Hoe de orkestrator kiest

- **Prioriteit** weegt acht dingen: waarde, kans, bereik, risico, werk voor de eigenaar, tijd, wachttijd tot resultaat en wat eerder werkte. Bij elke taak staat waarom hij gekozen is. Werk dat te laat is schuift omhoog.
- **Koers:** elke vier weken kijkt de cijferagent waar de trechter het meest lekt en verlegt hij de aandacht, hoogstens een factor twee.
- **Ritme:** levert een taak niets nieuws op, dan komt hij minder vaak terug (tot een maximum). Bij nieuws gaat hij terug naar het normale ritme.
- **Fouten:** na 1 uur en na 6 uur opnieuw. Na drie keer wordt het een opdracht op het bord.
- **Leren:** een doelgroep heet pas een *meting* vanaf tien contacten. Daarvoor is het een *hypothese*.
- **Tijdslimiet:** een taak die blijft hangen, stopt na acht minuten (in de database na veertig seconden).
- **Besluiten:** zeg je ja of nee in /beheer/, dan wordt dat meteen een taak.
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
4. Zet een organisatie de rekenhulp op de eigen website, dan zien we dat aan de domeinnaam (nooit wie de bezoekers zijn). Bij echt gebruik wordt die organisatie vanzelf een lead.
5. Openbare aanbestedingen (TenderNed) laten zien wie nu betaalt voor hulp met geld en regelingen. Inschrijven doen we niet; het is een teken van vraag.

## Zelf berichten sturen

De eigenaar gaf hier op 30 december 2026 toestemming voor. De wet (Telecommunicatiewet 11.7) staat een bericht zonder voorafgaande toestemming alleen toe naar een adres dat iemand zélf voor zulke berichten heeft gepubliceerd. Een gewoon info@-adres is dat niet. `agents/post.js` benut precies die ruimte:

1. **Zoeken.** `data/agents/media.json` is een openbare lijst van kranten en omroepen met hun gemeenten. De agent leest hun website, volgt robots.txt, en bewaart een redactieadres alleen als er letterlijk om nieuws, tips of persberichten wordt gevraagd. Die zin en de pagina zijn het bewijs. Adressen staan alleen in de afgeschermde database. Elke maand vult `agents/media.js` de lijst aan met redacties uit Wikidata (open data).
2. **Schrijven.** `agents/nieuwsbericht.js` maakt een bericht met de cijfers van de eigen regio, uit `data/gemeente-feiten.json`. Vaste zinnen, geen AI. Zijn er geen cijfers over de eigen plaats, dan gaat er niets uit. De bron staat op [/pers/](https://www.toeslagbuddy.nl/pers/).
3. **Versturen.** Elke dag tussen 8 en 17 uur (wens van de eigenaar, 1 januari 2027: minstens 5 per dag tot en met 2028, zie `data/agents/post.json`). Zolang er weinig adressen met een uitnodiging zijn, gaan er precies 5 per dag uit, zodat de voorraad langer meegaat. Is de voorraad kleiner dan een week, dan krijgt de werksessie de opdracht nieuwe bronnen te zoeken. Nooit een adres zonder uitnodiging, ook niet om het doel te halen. Verzonden wordt vanuit een eigen Gmail-postvak (`MAIL_ADRES`, `MAIL_WACHTWOORD`). Niet via Brevo: dat staat adressen van websites niet toe.
4. **Lezen en antwoorden.** `agents/antwoord.js` herkent 'stop', een automatisch bericht, een onbestelbaar bericht en vier gewone vragen. Alleen op die vier volgt een vast antwoord. De rest is voor de werksessie: `node scripts/post.js`.

| Grens | Waar |
|---|---|
| Nieuwe berichten per 24 uur: eerst 5, dan 10, 20 en 30 (na 10, 40 en 100 verstuurd). Komt meer dan 1 op de 20 niet aan, dan weer 5 | database, `agents.post_ruimte` |
| Eén bericht per organisatie per 90 dagen | database, `agents.post_pakken` |
| Geen adres zonder bewijs van een uitnodiging van de laatste 60 dagen | database |
| Na 'stop' of onbestelbaar nooit meer iets | database |
| Hoogstens drie automatische antwoorden per organisatie per 30 dagen | database, `agents.post_reactie` |
| Minstens drie onbestelbare berichten in een week én meer dan 1 op de 10: alle mail stopt | database, `agents.post_binnen` |
| Aan of uit, en vanaf welke dag | `data/agents/post.json` |
| Past het bewaarde bewijs nog bij de regels van nu? Zo niet: adres weg | elke run, `bewijsKlopt` in `agents/post.js` |

**Noodstop.** In /beheer/ staan twee knoppen: alles stoppen, of alleen de mail. De agents mogen de noodstop zelf indrukken, maar alleen de eigenaar kan hem weer openen (trigger `schakelaar_wacht`). Hij geldt ook voor de mail via Brevo en voor alle taken.

## Meten en verbeteren

De eigen teller (`public/js/teller.js` → `agents.teller`) bewaart dagtotalen: pagina, herkomst (alleen de domeinnaam), telefoon of computer, rekenhulp begonnen en afgerond, partnerklik, fouten, laadsnelheid. Geen cookies, geen IP-adres, nooit wat iemand invult. Totalen blijven 400 dagen staan.

`cijfers.inzichten` kijkt elke week waar bezoekers afhaken, welke pagina's fouten geven of traag zijn en welke adressen niet bestaan. Wat daarmee gebeurt, regelt de verbeterlus.

**Sturen op geld.** Elke dag rekent `cijfers.economie` drie scenario's naar € 3.000 per maand uit (`data/agents/economie.json`) en zet per maand verwacht naast werkelijk: omzet en bezoeken. Het pad naar € 3.000 is een plan en geen voorspelling. Werkelijk is alleen goedgekeurde commissie; een maand zonder ingelezen partnernetwerk heet niet gemeten. AdSense zit er nog niet in. De tabel staat in /beheer/ en het weekrapport, nooit in de repository of een log. Verder kijkt `groei.kanalen` wat elk kanaal oplevert (`data/agents/kanalen.json`) en zet `markt.segmenten` per doelgroep hoe zeker het is dat iemand betaalt. Een aanname wordt pas vervangen als er genoeg geteld is. Een kanaal zonder resultaat na acht weken krijgt één verbetering en daarna geen tijd meer.

### Gevonden worden

Vier taken van bestaande agents, samen in `agents/taken/vindbaar.js` en `agents/taken/groei.js`:

| Taak | Wat | Waar |
|---|---|---|
| `techniek.vindbaarheid` | Vraagt elke dag alle pagina's uit de sitemap live op; https, robots, vaste adressen, 404 | GitHub |
| `cijfers.zoekdata` | Zoekvragen, plekken en indexstatus uit Google en Bing naar `agents.zoekvragen` (28 dagen, elke dag vervangen) | GitHub, met `GSC_SERVICE_ACCOUNT` en `BING_API_KEY` |
| `cijfers.bereik` | Bereik, vindbaarheid, betrokkenheid en opbrengst tegen de vier weken ervoor | overal |
| `groei.zoekkansen` | Weegt elke kans op zeven punten en kiest er hoogstens drie per week | GitHub |

Cijfers blijven in de database. Het openbare bord krijgt alleen de reden, zonder getallen. Zie [vindbaarheid-audit.md](vindbaarheid-audit.md).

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

## De controleur

Staat los van de agents, in de database zelf (`supabase/migrations/20270103_controleur.sql`). Hij draait elk uur op de klok van de database, ook als GitHub stilstaat.

- **Wat hij nakijkt:** mail zonder toestemming, post zonder uitnodiging, te veel of verdachte post, werken tijdens de noodstop, open tabellen, omzet zonder betaling, kosten, persoonsgegevens, tellingen die niet kloppen, vergeten besluiten, een oude reservekopie en aanvragen die blijven liggen.
- **Ernstig?** Dan zet hij eerst de mail of alle agents stil en mailt daarna de eigenaar, één keer per bevinding.
- **De agents kunnen hem niet stilzetten.** Een bevinding wijzigen, wissen of zelf op opgelost zetten wordt door de database geweigerd. Hij sluit een bevinding pas als het probleem echt weg is. De mail of de agents weer aanzetten kan alleen de eigenaar.
- **Beslislogboek** (`agents.besluitlog`): elk koersbesluit krijgt vooraf een reden, bewijs, verwachting, risico en einddatum. Dat staat daarna vast. Na de datum komt de uitkomst er één keer bij, uit getelde feiten. De doelen voor hulpverleners staan in `data/agents/doelen.json`.
- **Zien:** /beheer/, onder *Controleur*.

## Als er iets misgaat

- **Uitval:** werkt de database of GitHub te lang niet, dan krijg je één mail (en één als het weer werkt).
- **Reservekopie:** elke nacht om 02:47 UTC, 14 dagen bewaard, terugzetten met `agents.kopie_terugzetten(dag)`.
- **Geheugen:** van elke waarde blijven eerdere versies bewaard, met welke agent hem schreef.
- **Gedrag per route:** `data/agents/reizen.json` beschrijft de weg per onderdeel (bekeken → begonnen → klaar → volgende stap). `agents/gedrag.js` telt elke stap, wijst de zwakste aan (vanaf 20 tellingen een eerste aanwijzing, vanaf 100 een meting) en vergelijkt na een aanpassing oud en nieuw gedrag. Na elke aanpassing: zet bij die stap `verbeterd` met de dag en wat er veranderde. Bekijken: `node scripts/bezoek-ophalen.js gedrag`.
- **Verslag per mail:** elke ochtend vanzelf bij de eerste ronde van `agents.yml`, of met de invoer `verslag`. `agents/verslag.js` mailt dan de bezoekcijfers, wat bezoekers doen en waar ze afhaken, de verstuurde mails naast het doel, of alles werkt, verwacht naast werkelijk en wat er op de Facebook-pagina staat (`agents/facebook.js`: volgers, laatste berichten, wat ontbreekt, wat komt) naar info@toeslagbuddy.nl, hoogstens één keer per dag. Het log noemt alleen of het gelukt is.
- **Bezoekcijfers opvragen:** vraagt de eigenaar ernaar in een werksessie, dan maakt die een tijdelijk sleutelpaar en start `agents.yml` met `leessleutel` (de openbare helft). `agents/bezoek.js` zet de cijfers alleen versleuteld in het openbare log; `ontsleutel()` opent ze in de sessie. `node scripts/bezoek-ophalen.js` doet dit in één keer; de werksessie gebruikt dat elke dag voor het dagverslag. Dit leest alleen de teller, geen leads of omzet.
- **Wissen:** vraagt een organisatie om verwijdering, dan haalt 'Gegevens wissen' in /beheer/ alles weg, ook uit de kopieën.
- **Herstelstappen:** zie de tabel in [werksessie.md](werksessie.md).

## Voor de dagelijkse werksessie

De volledige opdracht staat in [werksessie.md](werksessie.md). Kort:

1. Lees het issue *Agents: opdrachtenbord*. Staat er niets, dan is er geen werk.
2. Voer de opdrachten uit, hoogste eerst.
3. Een verbetering (`verbeter:…`) is precies één commit, met alleen de genoemde aanpak op de genoemde pagina, binnen de grenzen van de lus.
4. Zet in `data/agents/klaar.json` de sleutel, bij een verbetering als `{ "sleutel": "…", "commit": "…", "wat": "…" }`. De volgende run vinkt hem af. Zonder commit kan een verbetering niet vanzelf worden teruggedraaid.

## Tokens en kosten

- De runs in GitHub en Supabase gebruiken geen taalmodel: 0 tokens, € 0. Supabase staat 500.000 starts per maand toe; wij gebruiken er ongeveer 750.
- De werksessie van Claude valt binnen het bestaande abonnement. Schatting per dag met werk op het bord: 30.000 tot 60.000 tokens uitvoer en 200.000 tot 400.000 nieuwe tokens invoer. Zonder opdrachten: vrijwel niets.

## Fasen

| Fase | Wat | Status |
|---|---|---|
| 1 | Kern, takenlijst, agents, database, weekrapport, tests | gebouwd |
| 2 | Pagina's en rekenhulp voor organisaties, mailreeks met toestemming, afmelden | gebouwd |
| 3 | Eigen teller, inzichten en effectmeting | gebouwd |
| 4 | Eerste echte runs: registers en bronnen controleren, drempels bijstellen | loopt |
| 5 | Tweede startpunt, uitvalmelding, kopie, gebruik van de rekenhulp, kansenlijst, trechter, koers en kwaliteitscontrole ([audit](agents-audit.md)) | gebouwd en live |
| 6 | Besluit over een betaalde versie (KvK) | pas bij drie organisaties die meedoen |

## Grenzen

- Agents volgen vaste regels. Ze begrijpen geen gesprek en bedenken geen nieuwe strategie.
- Bedragen per klant zijn aannames tot er klanten zijn.
- Betaald aanbieden vraagt een KvK-inschrijving. Dat besluit komt pas bij de eigenaar als drie organisaties meedoen.
- GitHub Actions is gratis zolang deze repository openbaar is. GitHub bedoelt het voor werk aan dit project; daarom draait het klantwerk in Supabase.

## Testen

`node --test test/agents*.test.js test/post*.test.js test/db/agents*.test.js test/db/post.test.js` test de regels en de hele keten in een echte Postgres-database.

## Inkomsten

| Bron | Hoe | Waar |
|---|---|---|
| TradeTracker | de cijferagent leest elke dag de transacties van de laatste 120 dagen | `agents.metingen` (privé) |
| Daisycon | de dagelijkse partnerrun leest ze, omdat de sleutel van Daisycon maar één keer per dag ververst mag worden | `agents.metingen` (privé) |

Alleen een dagtotaal (commissie en aantal). Afgekeurde transacties tellen als 0. Bedragen staan nooit in de
logs of in de repository, want die zijn openbaar; je ziet ze in het weekrapport in `/beheer/`.
