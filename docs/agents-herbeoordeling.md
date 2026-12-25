# Herbeoordeling van de AI-organisatie op twee cijfers

24 december 2026. Vervolg op [agents-audit.md](agents-audit.md), met een strengere schaal en twee losse cijfers: hoe goed is de organisatie, en brengt ze geld op? Een hoog cijfer voor techniek telt nooit mee voor commercie.

**Kort gezegd:** de organisatie krijgt een **7,8**, de commercie een **5,3**. Dat hebben de agents zelf gemeten op de echte database (24 december, 21:41 UTC). De 5,3 betekent: gebouwd en getest, maar nog zonder resultaat. De techniek werkt. Er is nog geen klant, geen aanvraag en nog geen € 1 goedgekeurde omzet. € 20.000 in 2027 is onwaarschijnlijk zolang er niets verkocht mag worden.

**Schaal:** 1 niet aanwezig · 2 idee · 3 ontworpen · 4 deels gebouwd · 5 gebouwd · 6 getest · 7 gekoppeld · 8 in gebruik · 9 bewezen in de praktijk · 10 langdurig bewezen en effectief. Zonder echt resultaat komt een commercieel thema niet boven een 6. Wat korter dan drie dagen draait, komt niet boven een 8.

## A. Wat bestaat er, en werkt het echt?

| Onderdeel | Stand | Bewijs |
|---|---|---|
| Eén orkestrator, negen agents, één takenlijst | in gebruik | hartslag van GitHub (20:35 UTC) en database (21:07 UTC) op 24 december |
| Starten zonder mens | in gebruik | klok in Supabase elk uur, GitHub drie keer per dag, Claude één keer per dag |
| Leads zoeken en onderzoeken | werkt, nog smal | veel organisaties gevonden, een klein deel onderzocht; alleen kinderopvang (aantallen staan in /beheer/) |
| Aanvraag verwerken en mailen | getest, nog niet gebruikt | 0 aanvragen, 0 mails |
| Experimenten | loopt, nog geen uitslag | te weinig bezoek |
| Partnerinkomsten ophalen | in gebruik | Daisycon en TradeTracker, elke dag |
| Weekrapport en overzicht in `/beheer/` | in gebruik | rapport 2026-W52 verstuurd |
| Betalingsbereidheid, kanalen, kosten en opbrengst | ontbrak | nu toegevoegd, zie G |

## B. Scorekaart

### De zes verplichte thema's

| Thema | Was | Nu | Doel | Bewijs | Wat ontbreekt |
|---|---|---|---|---|---|
| 1. Omzetmachine | 4 | 6 | 9 | trechter met negen stappen, conversie en zwakste stap; kosten en opbrengst per stap | een klant die er helemaal doorheen gaat |
| 2. Betalingsbereidheid | 2 | 5 | 9 | ladder van vermoeden tot omzet per doelgroep; eerlijke prijsvraag in het formulier | nog niemand heeft een bedrag genoemd |
| 3. Legale acquisitie | 5 | 6 | 9 | twaalf kanalen met wat er mag, tijd en bezoek; plugin getest in WordPress 6.5 | bezoek |
| 4. Kosten en opbrengst | 3 | 6 | 9 | drie scenario's; een aanname wijkt pas bij genoeg tellingen | alle opbrengstcijfers zijn nog aannames |
| 5. Autonomie | 8 | 8 | 10 | zie hieronder | 14 dagen op rij |
| 6. Sturen op rendement | 5 | 6 | 9 | werk voor de zwakste stap gaat voor, ook bij opdrachten; kanaal zonder resultaat krijgt één kans | bewijs dat bijsturen helpt |

**Autonomie, per vaardigheid:** zelf starten ✓ · kansen vinden ✓ · onderzoeken ✓ · prioriteit kiezen ✓ · werk doorgeven ✓ · fouten herstellen ✓ (nagebootst in tests) · resultaat meten ✓ · leren van resultaat: gebouwd, nog niet bewezen. "Dag en nacht" kan ik nog niet claimen: de organisatie draait één dag.

### Dertig kwaliteitsthema's

| Thema | Nu | Thema | Nu | Thema | Nu |
|---|---|---|---|---|---|
| Architectuur | 8 | CRM | 8 | Efficiëntie | 8 |
| Orkestratie | 8 | Data en geheugen | 5 (kopie van vannacht ontbreekt nog) | Back-ups | 6 (herstel getest, eerste nacht volgt) |
| Communicatie tussen agents | 8 | Kwaliteitscontrole | 8 | Testautomatisering | 9 |
| Leren | 5 | Beveiliging | 8 | Versiebeheer van opdrachten | 8 |
| Marktintelligentie | 6 | Tekst van buiten als opdracht | 8 | Los van één AI-model | 8 |
| Leads beoordelen | 4 | AVG | 8 (geen jurist) | Documentatie | 8 |
| Marketing | 6 | Betrouwbaarheid | 8 | Incidenten | 7 |
| Sales | 5 | Monitoring | 8 | Continuïteit | 7 |
| Partnerships | 3 | Schaalbaarheid | 7 | Feedback van klanten | 4 |
| Productontwikkeling | 6 | Goedkeuring en escalatie | 8 | Financiële rapportage | 6 |

De zwakste punten: partners (3), leads (4) en feedback van klanten (4). De agents meten 22 van deze thema's elke dag zelf opnieuw (`techniek.kwaliteit`) en zetten ze in `/beheer/`; de overige cijfers zijn een handmatige beoordeling.

## C. Commerciële analyse

### Wie wil betalen?

| Doelgroep | Zekerheid | Aanname per jaar | Opmerking |
|---|---|---|---|
| Woningcorporaties | behoefte onderbouwd, en de markt betaalt | € 1.200 | vergelijkbare hulp kost ongeveer € 3.500 licentie per jaar (Aedes) |
| Kinderopvang | behoefte onderbouwd | € 300 | best bereikbaar; grote ketens hebben al een eigen tool |
| Gemeenten | behoefte onderbouwd | € 1.500 | kopen traag en vragen een KvK-nummer |
| Kredietbanken, sociale diensten | behoefte onderbouwd | € 948 | klein aantal, lange aanloop |
| Werkgevers | behoefte onderbouwd | € 600 | komen alleen als ze ons zelf vinden |
| Bewindvoerders | behoefte onderbouwd | € 948 | zeggen zelf dat hun vergoeding te laag is |
| Onderwijs, software | vermoeden | € 500 / € 3.000 | nog geen bron |
| Bezoekers | betalen niet zelf | via partners | zie de scenario's |

Niemand heeft nog laten zien dat hij óns wil betalen. Dat is de belangrijkste open vraag.

### Wat is er nodig voor € 20.000 per jaar?

| | Voorzichtig | Realistisch | Ambitieus |
|---|---|---|---|
| Partnerinkomsten per 1.000 bezoeken | € 1,44 | € 15 | € 73 |
| Alleen bezoekers, per maand | 1.157.000 | 111.000 | 23.000 |
| Of alleen betalende organisaties | 112 | 67 | 34 |
| Of samen | 5 en 1.105.000 | 20 en 78.000 | 35 en 0 |
| Waarde van één organisatie (LTV) | € 450 | € 1.200 | € 3.000 |
| Werving per organisatie (CAC) | € 0 en 10 uur | € 0 en 2 uur | € 0 en 1 uur |

De rekensom staat in `data/agents/economie.json`, met bij elk getal de bron of het woord aanname. Nieuw: Daisycon houdt 20% in en een deel van de verkopen wordt afgekeurd. Dat stond niet in de oude schatting, en die was dus te hoog. Vaste kosten: ongeveer € 15 per jaar voor de domeinnaam.

### Kanalen

| Kanaal | Mag het? | Jouw tijd per maand | Stand |
|---|---|---|---|
| Google, Bing en AI-zoekmachines | ja | geen | aan |
| Rekenhulp op andere websites | ja, zij kiezen | geen | aan |
| WordPress-plugin | ja, zij kiezen | geen | aan (nieuw) |
| Doorgeven via WhatsApp, herinneringen, social | ja | geen | aan |
| Links van gemeenten en wijkteams, brancheverenigingen | ja, persoonlijk vragen | 1 uur | wacht op jou |
| Bellen | alleen rechtspersonen, nooit automatisch | 4 uur | wacht op jou |
| Forums | volgens de regels van het forum | 2 uur | wacht op jou |
| Advertenties | mag, maar kost geld | – | uit |
| E-mail zonder toestemming | nee (Telecommunicatiewet 11.7) | – | uit |

**Risico's:** te weinig bezoek · een zoekmachine die het antwoord zelf geeft · een partner die stopt · geen KvK, dus geen verkoop · één persoon achter de site.

## D. Techniek

Twee startpunten (Supabase voor klantwerk, GitHub voor zwaar werk), één database met afgeschermde tabellen, vaste regels in plaats van een taalmodel voor het dagelijkse werk. Alles binnen gratis limieten: GitHub Actions (openbare repository), Supabase Free, Brevo Free, Cloudflare (nog niet gekoppeld). Claude draait binnen het bestaande abonnement. Er is geen betaalde API en geen pay-as-you-go. Zwakke plek: valt Supabase uit, dan stopt het klantwerk tot het terug is.

## E. Plan

| Wanneer | Wat | Wie |
|---|---|---|
| Nu | alles onder G | klaar |
| Elke dag | leads uit meer registers dan kinderopvang | agents |
| 8 januari | 14 dagen praktijk: technische cijfers opnieuw | agents en Claude |
| Half februari | acht weken kanalen: wat werkt, wat stopt | agents |
| 28 februari | drie organisaties met interesse? Dan het KvK-besluit | jij |

## F. Testen en accepteren

`test/agents-commercieel.test.js` (scenario's, kanalen, ladder, plugin), `test/db/agents-zelfstandig.test.js` (hele keten in Postgres), `test/e2e/beheer.e2e.js` (overzicht). Per taak staat in `agents/register.js` wanneer hij klaar is. De plugin is met de hand door het hele proces gehaald in WordPress 6.5.5: uploaden, activeren, blok plaatsen, pagina bekijken.

## G. Wat is er verbeterd?

| Verbetering | Gebouwd | Getest | Brengt geld op |
|---|---|---|---|
| Twee losse cijfers in plaats van één gemiddelde | ✓ | ✓ | – |
| Drie scenario's naar € 20.000, met metingen boven aannames | ✓ | ✓ | – |
| Betaalladder per doelgroep, en prijspagina's van concurrenten lezen | ✓ | ✓ | – |
| Twaalf kanalen met oordeel na acht weken | ✓ | ✓ | – |
| Tellen wat bezoekers per kanaal doen (niets over personen) | ✓ | ✓ | – |
| Vrijwillige prijsvraag in beide aanvraagformulieren; er wordt niets verkocht | ✓ | ✓ | nog niet |
| WordPress-plugin | ✓ | ✓ | nog niet |
| Link "Ook op jouw website?" onder de rekenhulp | ✓ | ✓ | nog niet |
| Partnerkaart op zes extra pagina's waar hij past; niet bij schulden of zorg voor een ouder | ✓ | ✓ | nog niet |

Er is geen agent bijgekomen en niets verwijderd.

## H. Wat vraagt een mens?

1. KvK-inschrijving, prijzen en contracten.
2. De plugin aanmelden bij de WordPress-winkel: één keer, ongeveer 15 minuten. De vraag staat in `/beheer/`.
3. Persoonlijk contact met gemeenten, brancheverenigingen en partners.
4. De gratis sleutel van Cloudflare voor BriefBuddy.

## I. Is € 20.000 haalbaar?

Dit is een inschatting, geen meting.

| Doel | Kans |
|---|---|
| € 20.000 in 2027 zonder iets te verkopen (alleen partners en advertenties) | onder 2% |
| € 20.000 in 2027 mét KvK en betalende organisaties | 5 tot 10% |
| € 20.000 per jaar bereikt in de loop van 2028, mét verkoop | 15 tot 20% |

Het grootste verschil maakt niet nog meer techniek. Het zijn de eerste drie organisaties die de rekenhulp gebruiken en een bedrag noemen.

## J. Hoeveel tijd kost het jou?

Weekrapport lezen en vragen beantwoorden: 15 tot 30 minuten per week. Wil je ook zelf contact leggen, dan 30 tot 60 minuten. De agents tellen hoe vaak ze je nodig hebben; de echte tijd weten we na vier weken.
