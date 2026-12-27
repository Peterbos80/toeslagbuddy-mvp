# Vindbaarheid en bereik: controle, plan en oplevering

25 december 2026. Alles is nagekeken op de live site, in de code of in de runs, niet alleen in documentatie.
Bij elk onderdeel staat het bewijs. Alle koppelingen op een rij, met de stand van 27 december: [integratie-audit-2027.md](integratie-audit-2027.md). Wat jij zelf moet doen: [vindbaarheid-doe-dit-zelf.md](vindbaarheid-doe-dit-zelf.md) (onderdeel C).

**Betekenis:** ✅ aanwezig en werkend · 🟡 aanwezig maar niet werkend · ❌ ontbreekt · 👤 jouw actie nodig · ➖ niet nodig

## De kern

1. **De techniek is goed, de cijfers ontbraken.** Zoekmachines kunnen alles lezen. Maar niemand zag op welke zoekvragen de site verschijnt. Die koppeling staat nu klaar en wacht op twee sleutels van jou.
2. **Twee fouten zaten in de inhoud, niet in de techniek.** De site zei sinds 1 september dat je te laat was voor toeslag over 2025. Dat klopt niet: het kan tot en met 31 december 2026. Ook de regels voor de toeslagpartner waren niet bijgewerkt voor 2027. Beide zijn hersteld en worden nu elke dag vergeleken met de officiële tekst.
3. **Sociale media stond op ‘aan’, maar er is nooit iets geplaatst.** De sleutels van Meta ontbreken. Dat staat nu eerlijk in het overzicht.
4. **De grootste rem is niet technisch.** De site is nieuw en heeft weinig links van andere websites. Dat kost tijd en kan niet eerlijk worden geautomatiseerd.

## A. Checklist

### 1. Google

| Onderdeel | Stand | Bewijs of wat er mist |
|---|---|---|
| Domein geverifieerd | ✅ | Verificatiecode staat op elke pagina |
| Sitemap ingediend | 👤 | Door jou ingediend; controleer één keer of er *Geslaagd* staat (stap 4) |
| Indexering, zoekvragen, klikken, lage doorklik | 👤 | Code klaar en getest; wacht op `GSC_SERVICE_ACCOUNT` (stap 3) |
| Zoekcijfers beschikbaar voor de agents | 👤 | `cijfers.zoekdata`, elke dag; indexstatus per pagina elke week |
| Cijfers over AI-antwoorden van Google | 👤 | Sinds 9 december 2026 in de API; zit in dezelfde koppeling. Google splitst AI-overzichten en AI-modus niet |
| Bezoek, herkomst, organisch apart | ✅ | Eigen teller zonder cookies, plus GoatCounter |
| Rekenhulp, partnerkliks, conversies | ✅ | Vaste gebeurtenissen; commissie uit TradeTracker en Daisycon |
| Dubbel tellen voorkomen | ✅ | Agents gebruiken alleen de eigen teller; GoatCounter is reserve |
| Google Analytics 4, Tag Manager | ➖ | Vraagt cookies en een toestemmingsbalk; levert niets extra's |
| Google Trends | ➖ | De API is nog een besloten test. Vervangen door eigen zoekcijfers, officieel nieuws en een kalender |

### 2. Bing en andere zoekmachines

| Onderdeel | Stand | Bewijs of wat er mist |
|---|---|---|
| Bing Webmaster Tools geverifieerd | ✅ | Code op elke pagina |
| Bing-cijfers voor de agents | 👤 | Code klaar en getest; wacht op `BING_API_KEY` (stap 2) |
| IndexNow: nieuw en gewijzigd | ✅ | Bij elke publicatie; alleen wat echt veranderde |
| IndexNow: verwijderd | ✅ | Ontbrak; toegevoegd en getest |
| DuckDuckGo, Ecosia, Yandex en andere | ✅ | Lezen mee via Bing of IndexNow |

### 3. Technische SEO

| Onderdeel | Stand | Bewijs of wat er mist |
|---|---|---|
| Sitemap en robots.txt | ✅ | Alle pagina's uit de sitemap gaven status 200 en zijn indexeerbaar |
| Wijzigingsdatum in de sitemap | ✅ | Stond bij elke publicatie op vandaag; nu alleen als de tekst echt veranderde |
| http naar https | 🟡 👤 | `http://` geeft de pagina zelf in plaats van een doorverwijzing (stap 1) |
| Vaste adressen (canonical) | ✅ | Klopt op elke pagina |
| Doorverwijzingen en 404 | ✅ | Oude adressen sturen door; onbekend adres geeft een echte 404 |
| Mobiel en snelheid | ✅ | Nagebootste trage telefoon: hoofdinhoud na 1,2 tot 1,8 seconde, geen verschuivingen, 97 tot 181 kB. Zonder advertenties gemeten |
| Titels en omschrijvingen | ✅ | 17 titels en 37 omschrijvingen ingekort; allemaal uniek |
| Structured data en kruimelpad | ✅ | Geldig op elke pagina, bewaakt door tests |
| Interne links | ✅ | Pagina's met minder dan drie links bestaan niet meer; ‘Lees ook’ onder elke pagina |
| Alt-teksten | ✅ | Test op elke pagina |
| Automatische bewaking | ✅ | Nieuw: `techniek.vindbaarheid`, elke dag alle pagina's live |

### 4. AI-zoekmachines

| Onderdeel | Stand | Bewijs of wat er mist |
|---|---|---|
| Toegang voor robots van ChatGPT, Claude, Perplexity, Gemini, Copilot | ✅ | `robots.txt` noemt twaalf AI-robots en laat ze toe |
| Bron, auteur en datum op de pagina | ✅ | Naam van de maker, officiële bron en datum |
| Bezoek uit AI-zoekmachines meten | ✅ | Eigen teller; nu ook apart in het overzicht. Een AI-dienst die geen herkomst meegeeft, telt als ‘direct’ |
| `llms.txt` | ✅ | Aanwezig. Google gebruikt het niet; het kan geen kwaad |
| Garantie op vermeldingen | ➖ | Bestaat niet. Wie dat belooft, verkoopt lucht |

### 5. Sociale media en verspreiding

| Kanaal | Doelgroep past | Automatisch en gratis | Stand | Volgorde |
|---|---|---|---|---|
| Delen via WhatsApp | hoog | ja, bezoeker deelt zelf | ✅ | P1 |
| Mail en agenda | hoog | ja, na eigen aanmelding | ✅ | P1 |
| Facebook | redelijk | ja, via RSS en IFTTT | ✅ sinds 27-12 | P1 |
| Instagram | redelijk | ja, na het account | 👤 | P1 |
| YouTube | redelijk, ook via Google | nee: via de API blijven video's privé tot Google het project keurt | 👤 | P2 |
| LinkedIn | hulpverleners, gemeenten | nee, eigen profiel | 👤 | P2 |
| Reddit en Nederlandse forums | redelijk | nee, reclameregels | 👤 | P2 |
| Pinterest | onbekend | ja, uit de eigen feed | 👤 feed klaar sinds 27-12 | P2 |
| TikTok | redelijk, jong | nee, app moet gekeurd | ➖ | P3 |
| X | laag | nee, X rekent per bericht | ➖ betaald | P3 |

### 6. Zichtbaarheid op andere websites

Zie de lijst [hieronder](#links-van-andere-websites). Stand: 👤, want iemand persoonlijk benaderen mag, automatisch mailen niet.

### 7. Inhoud: weten waar mensen naar zoeken

| Onderdeel | Stand | Bewijs of wat er mist |
|---|---|---|
| Nieuwe zoekvragen, bijna bovenaan, weinig aangeklikt, dalende pagina's | 👤 | Gebouwd en getest; werkt zodra stap 2 of 3 klaar is |
| Vragen waar Helder geen antwoord op had | ✅ | Alleen vaste woorden, nooit de vraag zelf |
| Officieel nieuws en vaste momenten | ✅ | Elke dag |
| Weging op zeven punten | ✅ | Zoekvraag, relevantie, concurrentie, bereik, commercieel, betrouwbaarheid, onderhoud |
| Ontbrekende onderwerpen | ✅ | Vier nieuwe pagina's: betaaldata, samenwonen, uit elkaar, payment dates |

### 8. Meten wat het oplevert

| Onderdeel | Stand | Bewijs of wat er mist |
|---|---|---|
| UTM en `?ref=` | ✅ | Herkend door de eigen teller |
| Partnerklik en rekenhulp per herkomst | ✅ | Zonder iemand te herkennen: alleen op de pagina waar iemand binnenkomt |
| Opbrengst per onderwerp | 🟡 | Daisycon: de vergelijker geeft het onderwerp mee. Nog niet bewezen, want er is nog geen verkoop om het aan te zien |
| Opbrengst per herkomst | ➖ | Kan alleen door bezoekers te volgen. Doen we niet |
| Terugkerende bezoekers | 🟡 | Alleen via mail, agenda en delen. Mensen herkennen doen we bewust niet |

## Overzicht per integratie

| Integratie | Leverancier | Stand | Wat ontbreekt | Commerciële functie | Vindbaarheid | Kosten (klasse) | Limiet | Technisch nodig | Jouw actie | Werk | Prio | Volgende stap |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Search Console | Google | 👤 | sleutel | zien welke vraag geld waard is | groot | gratis (2) | 1.200 vragen per minuut; indexcontrole 2.000 per dag, wij 200 per week | `GSC_SERVICE_ACCOUNT` | stap 3 | klaar | P0 | sleutel invullen |
| Bing Webmaster | Microsoft | 👤 | sleutel | idem | redelijk | gratis (2) | wij doen 4 vragen per dag | `BING_API_KEY` | stap 2 | klaar | P0 | sleutel invullen |
| Https afdwingen | GitHub | 🟡 | vinkje | vertrouwen | redelijk | gratis (2) | geen | geen | stap 1 | 1 min | P0 | vinkje zetten |
| Eigen teller | Supabase | ✅ | – | bezoek, kliks, herkomst | meten | gratis (3) | database 500 MB, agent stopt bij 80% | bestaat | geen | – | P0 | – |
| GoatCounter | GoatCounter | ✅ | – | reserve | meten | gratis (3) | gratis bij redelijk gebruik | bestaat | geen | – | P3 | laten staan |
| IndexNow | Microsoft e.a. | ✅ | – | sneller vindbaar | redelijk | gratis (1) | 10.000 adressen per keer | sleutelbestand | geen | klaar | P0 | – |
| Sitemap en datums | eigen | ✅ | – | – | groot | gratis (1) | 50.000 adressen | bouwstap | geen | klaar | P0 | – |
| Dagelijkse live controle | eigen | ✅ | – | geen stille storing | groot | gratis (1) | openbare repository: GitHub Actions gratis | agent techniek | geen | klaar | P0 | – |
| AI-zoekmachines | diverse | ✅ | – | nieuw kanaal | redelijk | gratis (1) | geen | robots.txt | geen | klaar | P1 | volgen in overzicht |
| Rekenhulp en WordPress-plugin | eigen | ✅ | eerste gebruikers | links en leads | groot | gratis (1) | geen | bestaat | besluit in /beheer/ | klaar | P1 | WordPress-winkel |
| Herinneringen | Brevo | ✅ | – | terugkerend bezoek | klein | gratis (3) | 300 mails per dag | bestaat | geen | – | P1 | – |
| Agenda-abonnement | eigen | ✅ | – | elke maand terug | klein | gratis (1) | geen | `.ics` | geen | klaar | P1 | – |
| Instagram en Facebook | Meta | 🟡 | sleutels | bereik | klein | gratis (2) | ruim boven 1 bericht per dag | vier secrets | stap 5 | klaar | P2 | na P0 |
| YouTube | Google | 👤 | kanaal | bereik, video in Google | redelijk | gratis (2) | keuring nodig voor API | geen | uploaden | 1 uur | P2 | na P0 |
| Google Trends | Google | ➖ | toegang | – | klein | gratis (5) | besloten test | – | geen | – | P3 | wachten |
| GA4 en Tag Manager | Google | ➖ | – | – | geen | gratis (5) | – | cookiebalk | geen | – | P3 | niet doen |
| X | X | ➖ | – | – | klein | betaald (4) | per bericht | – | geen | – | P3 | niet doen |

## B. Plan

| Prio | Wat | Stand |
|---|---|---|
| **P0** | Foute datum en partnerregels herstellen, met dagelijkse controle | ✅ |
| **P0** | Eerlijke datums, IndexNow voor verwijderde pagina's, titels, interne links | ✅ |
| **P0** | Dagelijkse controle van de live site, zoekcijfers en groeioverzicht in de bestaande agents | ✅ |
| **P0** | Https afdwingen, sleutels van Google en Bing | 👤 stap 1 tot en met 3 |
| **P1** | Vier ontbrekende onderwerpen | ✅ |
| **P1** | Uit zoekcijfers hoogstens drie verbeteringen per week kiezen | ✅ start vanzelf na de sleutels |
| **P1** | Links van andere websites | 👤 hoogstens één per week |
| **P2** | Instagram en Facebook, YouTube, LinkedIn | 👤 |
| **P3** | Pinterest, TikTok, X, Trends | bewust later |

## Links van andere websites

Beste kansen eerst. Vraag er één tegelijk, persoonlijk. Koop nooit links en doe niet mee aan linkruil.

| Website | Relevantie | Doelgroep | Mogelijke samenwerking | Mogelijke verwijzing | Inspanning | Commerciële waarde | Contact of publicatie |
|---|---|---|---|---|---|---|---|
| wordpress.org/plugins | hoog | websites van organisaties | rekenhulp in de gratis winkel | pluginpagina, en elke site die hem plaatst | 15 min, eenmalig | hoog | account; besluit staat in /beheer/ |
| leeuwarden.nl (Geldgids voor professionals) | hoog | hulpverleners | noemen bij hulpmiddelen | digitale geldgids | 20 min | hoog | algemeen nummer, vraag naar de maker van de geldgids |
| noardeast-fryslan.nl (Geldgids, ‘Handige websites’) | hoog | inwoners met weinig geld | noemen in de volgende uitgave | geldgids | 20 min | redelijk | algemeen nummer |
| Eigen gemeente en wijkteam | hoog | inwoners | brievenhulp en rekenhulp | pagina met hulp bij geld | 20 min | redelijk | loop binnen of bel |
| Bibliotheek (Informatiepunt Digitale Overheid) | hoog | mensen die hulp zoeken | gebruiken bij het spreekuur | pagina van de bibliotheek | 30 min | redelijk | spreekuur |
| schuldhulpmaatje.nl (lokale afdeling) | hoog | vrijwilligers | BriefBuddy bij papieren | handige links | 20 min | redelijk | lokale coördinator |
| humanitas.nl (Thuisadministratie) | hoog | vrijwilligers | idem | idem | 20 min | redelijk | afdeling |
| woonbond.nl en huurdersverenigingen | hoog | huurders | huurtoeslag 2027 | nieuwsbrief of linkpagina | 20 min | redelijk | redactie |
| kbo-pcob.nl | redelijk | ouderen | hulp voor belastinginvullers | nieuwsbrief | 20 min | redelijk | afdeling |
| iamexpat.nl, dutchreview.com, inburgering.org | redelijk | nieuwkomers | Engelse rekenhulp en payment dates | bij hun artikel over allowances | 15 min | redelijk | redactie |
| weekvanhetgeld.nl | laag | scholen | deelnemen als deskundige | deelnemerslijst | 1 uur | laag | formulier; past alleen met lesmateriaal |

## Wat er elke week vanzelf gebeurt

| Vraag uit de opdracht | Wie | Wanneer |
|---|---|---|
| Nieuwe indexproblemen | `cijfers.zoekdata`, `techniek.vindbaarheid` | week, dag |
| Nieuwe zoekvragen en groeikansen | `cijfers.zoekdata`, `groei.zoekkansen` | dag, week |
| Bezoek uit zoekmachines, AI, andere sites en sociale media | `cijfers.bereik` | dag |
| Pagina's die groeien of dalen | `cijfers.bereik` (na 50 dagen tellen) | dag |
| Nieuwe websites die naar ons linken | `cijfers.bereik`, zodra er bezoek via komt | dag |
| Verkopen en commissie | `cijfers.meten` | dag |
| Storingen in koppelingen | `techniek.workflows`, `techniek.vindbaarheid` | dag |
| Prioriteren | orkestrator, hoogstens drie opdrachten per week | 3× per dag |
| Negen vragen over groei | weekrapport, blok *Gevonden worden* | maandag |

## D. Technisch rapport

**Nieuw:** `scripts/zoekdata.js` (Google en Bing lezen), `agents/taken/vindbaar.js` (vier functies), `supabase/migrations/20261231_vindbaarheid.sql`, `src/site/moment-pages.js`, `src/calc/samen.js`, `data/betaaldata.json`, `data/regels.json`.
**Uitgebreid:** `groei.zoekkansen`, `agents/rapport.js`, `agents/taken/kwaliteit.js`, `data/agents/kanalen.json`, `scripts/indexnow.js`, `scripts/monitor.js`, `build.js`, `/beheer/`.
**Geen nieuwe agent, database of dashboard.** Drie taken erbij, bij Revenue & Analytics en Automation & Technical.

| Acceptatie-eis | Bewijs |
|---|---|
| De koppeling werkt | Live controle draaide op alle pagina's van de sitemap. Google en Bing: getest met nagebootste antwoorden, **nog niet met een echte sleutel** |
| De agents doen het echt | Live run van 25 december 06:07 UTC: 78 van 78 pagina's bereikbaar en indexeerbaar, zes van zeven controles goed. Alleen `http` naar `https` niet (stap 1). Zoekcijfers: eerlijk ‘niet gekoppeld’ |
| Nieuwe pagina's worden gemeld | IndexNow bij de publicatie van 25 december: 78 pagina's, status 200 |
| Geen dubbele gegevens | Test: twee keer lezen geeft evenveel rijen |
| Fouten worden herkend | Test: valt Bing uit, dan werkt Google door en meldt de agent het |
| Geen geheimen of cijfers in logs | Foutmeldingen bevatten nooit het adres met de sleutel; het openbare bord krijgt de reden zonder getallen (getest) |
| Geen persoonsgegevens | Zoekvragen met een mailadres of lang nummer worden niet bewaard (getest) |
| Bestaande functies intact | Unit-, database- en browsertests; publiceren kan alleen als alles slaagt |
| Terug te draaien | `git revert`; de database krijgt er alleen iets bij |

**Beperkingen, eerlijk:**

- Of je hoger komt, is niet te garanderen. Nieuwe sites hebben meestal maanden nodig.
- Vergelijken met de maand ervoor kan pas na 50 dagen tellen.
- Links zien we pas als er iemand op klikt. Een volledige linklijst is alleen betaald te krijgen of staat in Search Console zelf.
- Van vier officiële pagina's kunnen we de bedragen niet automatisch lezen (twee op wetten.overheid.nl, twee bij de Belastingdienst). De bedragen voor 2027 komen uit andere officiële tabellen. De monitor meldt zo'n pagina voortaan als blinde vlek in plaats van ‘ongewijzigd’.

**Bronnen:** [Google: AI-functies en je site](https://developers.google.com/search/docs/appearance/ai-features) · [Google: sitemaps en lastmod](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap) · [Search Console API](https://developers.google.com/webmaster-tools/v1/searchanalytics/query) · [limieten](https://developers.google.com/webmaster-tools/limits) · [Bing Webmaster API](https://learn.microsoft.com/en-us/bingwebmaster/getting-access) · [IndexNow](https://www.indexnow.org/documentation) · [YouTube: videos.insert](https://developers.google.com/youtube/v3/docs/videos/insert) · [prijzen X API](https://docs.x.com/x-api/getting-started/pricing)
