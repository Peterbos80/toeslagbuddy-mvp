# Backlog

Legenda: ✅ live en getest · ◐ gedeeltelijk · 🔜 volgende · 💡 later · ⛔ geblokkeerd (staat erbij waardoor)

Bijgewerkt op 24 december 2026. Het **strategisch businessplan** (23-12-2026) is hierin verwerkt.
Elk punt uit het plan staat hieronder bij een pijler, met de status en de plek in de volgorde.

## Uitgangspunten (vast)

- **Geen KvK.** ToeslagBuddy is een particulier initiatief. Alles wat een onderneming vereist
  (abonnementen, licenties, facturen, betaalprovider, zichtbaar vestigingsadres) staat op ⛔.
- **Alles gratis** voor bezoekers en zonder betaalde diensten voor de beheerder.
- **Geld komt van** partnerlinks (Daisycon, TradeTracker, later bol en Awin) en AdSense, altijd
  zichtbaar als "Partnerlink" (Reclamecode). Commissie bepaalt nooit welk advies we geven.
- **Privacy by design:** berekeningen, brieven en Mijn Buddy draaien op het apparaat; er is geen
  account. Statistieken (GoatCounter) zonder cookies en zonder vraagteksten.
- **Geen generatieve AI** die geld-advies verzint. Helder en de brievenhulp werken met vaste,
  gecontroleerde teksten en officiële bronnen.
- **Besluiten uit hoofdstuk 15 van het plan:** doel = € 5.000 **omzet** per maand (scenario, niet
  beloofd); tijd beheerder ≈ 1 uur per week; doelgroepen voor validatie: (1) consumenten met een
  brief- of regelvraag, (2) hulpverleners. Validatie zonder persoonsgegevens: anonieme interessevragen
  op de site en de onbeantwoorde onderwerpen van Helder (behoeftescan).

## CRM voor kantoren (besluit eigenaar, 30 december 2026)

- ◐ **Demo op `/crm/`**: het bestaande, gratis Atomic CRM met onze laag erover. Inloggen met `test` en `test`, 14 verzonnen
  cliënten, controle per cliënt, bord met acties, taken en notities. Niets wordt bewaard. Uitleg: `crm/README.md`.
- ◐ **Versie met eigen inlog per kantoor** (`/crm/kantoor/`): elk kantoor in een eigen afgeschermde omgeving, tweede stap bij
  inloggen, alles versleuteld in de browser, logboek, wissen en downloaden.
- ◐ **Aanmelden zonder tussenkomst** (30 december 2026): account, overeenkomst online tekenen, collega's uitnodigen per mail,
  een herinnering als iemand halverwege stopt, en vier mails door de gratis maand. De eigenaar tekent de standaardovereenkomst
  één keer in `/beheer/`; tot die tijd wachten kantoren. Zie `docs/verwerkersovereenkomst-model.md`.
- ◐ **Prijsvechter:** € 9 of € 19 per maand voor het hele kantoor, eerst één maand gratis (`agents/prijzen.js`, `docs/pro-verdienmodel.md`).
- 🔜 **Dossier per cliënt**: budgetplan, schulden, termijnen van de rechtbank, brieven, stukken, regelingen van de gemeente, en
  bankafschriften omzetten naar de rekening en verantwoording. Het rekendeel is klaar (`src/calc/dossier.js`, `afschrift.js`, `stukken.js`).

## 30-dagenplan (vanaf 23 december 2026): commerciëler, niet groter

**Doel:** eerst bewijzen dat de basis **€ 1.000–1.500 per maand** oplevert. Bovengrens voorlopig
**€ 18.000–19.000 omzet per jaar** (onder de KOR-grens van € 20.000).
**Bijgesteld door de eigenaar (26 december 2026):** het doel is **€ 3.000 per maand**. Het pad in
`data/agents/economie.json` komt in heel 2027 uit op ongeveer € 8.600; pas daarna komt de KOR-grens in zicht.
**Besluit van de eigenaar (23 december 2026): het hele businessplan wordt uitgevoerd, ook met een chatfunctie.**
De dagelijkse werksessie werkt de volgorde B8–B14 hieronder af, naast het 30-dagenplan. Wat geld kost of
een KvK nodig heeft (betaalde abonnementen, facturen) blijft ⛔.

| Week | Wat | Wie | Status |
|---|---|---|---|
| 1 | Homepage aanscherpen (BriefBuddy op de homepage, menu op behoefte) | Claude | ✅ |
| 1 | Prijzen consistent: alles gratis, geen oude proefperiodes of abonnementen meer zichtbaar; transparantiepagina `/over/` | Claude | ✅ |
| 1 | Actualiteit: 2027 op alle pagina's met officiële bedragen, automatische controle elke 6 uur | Claude | ✅ |
| 1 | Analytics: stappen in de klantreis (`funnel-…`), partnerklik per partner en plek, BriefBuddy per soort brief | Claude | ✅ (cijfers uit de eigen teller, B29) |
| 2 | BriefBuddy testen: live op `/brief-uitleggen/` met prijsproef "€ 2,99 per maand?" | Claude | ✅ |
| 2 | Familie testen: prijsproef op `/familie/` (gedeelde administratie voor familie) | Claude | ✅ |
| 2 | **Chat met Helder op elke pagina:** vragen, berekenen en geplakte brieven uitleggen, zonder server en zonder taalmodel | Claude | ✅ |
| 2 | Betaalde interesse meten: knoppen `interesse-…` in GoatCounter | Claude | ✅ |
| 3 | Bewindvoerders en budgetcoaches bereiken: aanvragen via `/hulpverleners/` en `/voor-organisaties/`, opvolging door de agents (koud mailen mag niet, zie [outreach.md](outreach.md)) | **jij** (mails staan klaar in [outreach.md](outreach.md) en [validatie-bewindvoerders.md](validatie-bewindvoerders.md)) | ⛔ |
| 3 | Pilotaanmelding op `/hulpverleners/#pilot` (gratis pilot, met peiling "wat is het je waard?") | Claude | ✅ |
| 3 | Betaalde pilots | ⛔ vereist facturen, dus KvK (zie hieronder) |
| 4 | Beslissen: welke dienst krijgt belangstelling, waarvoor willen mensen betalen, wat levert de meeste omzet per uur? | jij + Claude (rapport uit GoatCounter en pilotaanmeldingen) | 🔜 29 januari 2027 |

**KOR en KvK, om mee te wegen.** De kleineondernemersregeling (KOR) is een btw-regeling voor ondernemers.
Om haar te gebruiken meld je je aan bij de Belastingdienst als btw-ondernemer; abonnementen en betaalde pilots
verkopen betekent in de praktijk ook inschrijven bij de KvK. Zolang er geen KvK is, blijven abonnementen en
betaalde pilots uit en komt omzet alleen uit partnerlinks en advertenties. Of die inkomsten zelf al btw-plichtig
zijn, hangt af van hoe structureel ze zijn: laat dat bij de Belastingdienst of een adviseur nagaan.

## Inventaris per pijler (plan hoofdstuk 5)

### Mijn Buddy (consumenten)

| Functie uit het plan | Status | Waar |
|---|---|---|
| Persoonlijk overzicht | ✅ | `/mijn-buddy/`: momenten van de komende 12 maanden, naar je agenda |
| Toeslagen- en regelingencheck | ✅ | check op `/`, 2027 en 2026, 34 regelingen op `/alle-regelingen/` |
| BriefBuddy: brief begrijpen, antwoord maken, op tijd versturen | ✅ | `/brief-uitleggen/` (13 afzenders), `/brief-maken/` (15 ontvangers), AI-model voor je eigen verhaal → B34 |
| Herinneringen en deadlines | ◐ | agenda-bestand en Google Agenda; **geen e-mail** → B11 |
| Documentenkluis | 💡 | alleen lokaal op het apparaat, na prijsproef → B14 |
| Abonnementen en contracten | ◐ | vaste lasten: energie, internet, zorgverzekering; opzegtermijnen volgen → B13 |
| Subsidies en gemeentelijke regelingen | ◐ | landelijke regelingen live; verduurzaming en gemeenten → B8 |
| Gezinsdeling | ◐ | Ouders en zorg (`/familie/`), zonder gedeelde accounts |

### Buddy Zakelijk (hulpverleners)

| Functie uit het plan | Status | Waar |
|---|---|---|
| Smalle workflow: lijst controleren en signaleren | ✅ | `/hulpverleners/`: gratis lijstcontrole in de browser, geen cliëntgegevens naar ons |
| Zakelijke pagina: voor wie, probleem, privacy, pilot | ◐ | pagina bestaat; pilotaanmelding en werkwijze scherper → B6 |
| Cliëntoverzicht, rollen, audittrail, export | ⛔ | vereist accounts, verwerkersovereenkomst en licenties → KvK |
| Licenties Zakelijk Start/Pro (€ 99–299) | ⛔ | KvK |

### Buddy Besparen (partners)

| Functie uit het plan | Status | Waar |
|---|---|---|
| Partnerpagina's energie, internet, mobiel, verzekeringen | ✅ | `/besparen/`, `/energie-besparen/`, `/internet-en-mobiel-besparen/`, `/zorgverzekering-overstappen/` |
| Tonen op behoefte, niet op hoogste commissie | ✅ | partnerkaart per onderwerp, alleen NL-campagnes, automatisch gekozen |
| Transparant over vergoeding | ✅ | label "Partnerlink" en uitleg; aparte pagina "zo verdienen we geld" → B7 |
| Klikken meten per partner | ◐ | event `Partnerklik`; per partner en goedgekeurde conversies → B4 |
| Alternatieve partner als aanbod wegvalt | ✅ | partneragent controleert dagelijks en vervangt |

### Verdienmodel (plan hoofdstuk 6)

| Aanbod uit het plan | Status |
|---|---|
| Gratis | ✅ |
| Partnerinkomsten | ✅ Daisycon en TradeTracker goedgekeurd; bol wacht op goedkeuring; Awin ⛔ aanmelden |
| AdSense | ◐ script en ads.txt live; wacht op goedkeuring door Google |
| Buddy Plus / Buddy Familie (abonnement) | ⛔ KvK, vestigingsadres op de site (art. 3:15d BW), voorwaarden, herroepingsrecht, betaalprovider |
| Zakelijk Start / Pro, gemeente, werkgever | ⛔ KvK |
| **Prijsproef zonder betaling** (interesse meten) | ✅ B5: anoniem, zonder te verkopen |

## Plan 'Samenvatting' (24 december 2026): 90 dagen en beslismomenten

| Onderdeel uit het plan | Stand |
|---|---|
| Eén route naar de live site, oude code en workflows weg | ✅ B30; op 24-12 ook 25 ongebruikte scripts verwijderd (terug te halen uit git) |
| Overal 2027 waar de bedragen officieel zijn, ook in het Engels | ✅ Kindgebonden budget 2027 staat er sinds 25-12 in, automatisch uit de Staatscourant. Op 1 januari 2027 ook kinderbijslag en erfbelasting (Staatscourant), aftrek zorgkosten (Staatscourant, Belastingdienst) en de volledige rekenregels voor het verpleeghuis (CAK). `jaarcheck.yml`: alles klaar voor 2027 |
| Snelheid met een grens in de tests | ✅ B17 |
| Dependabot, CodeQL, geheimen alleen in GitHub en Supabase | ✅ B30 |
| Storingsmelding buiten GitHub | ✅ `20261228_storingswacht.sql`: elke 10 minuten, mail na twee fouten |
| Cijfers per week (bezoek, gebruik, partnerkliks, aanvragen) | ✅ weekrapport van de agents in `/beheer/`, elke maandag |
| Pull requests met handmatige controle | ⛔ bewust anders: jij wilt geen handwerk. Vóór elke publicatie draaien alle tests; een fout blokkeert |

| Moment | Beslissing | Grens |
|---|---|---|
| 29 januari 2027 | Welke functie krijgt aandacht, welke gaat weg? | minstens 300 bezoeken per functie, anders langer meten |
| 28 februari 2027 | Is er zakelijke vraag? | minstens 3 organisaties die een pilot willen; anders stoppen we met zakelijk |
| 31 maart 2027 | KvK ja of nee | alleen bij 3 of meer pilots die willen betalen. Zonder KvK blijven partnerlinks en advertenties |

## Volgorde (wat ik nu bouw)

| # | Wat | Uit het plan | Status |
|---|---|---|---|
| B0 | Titels en bedragen naar 2027 (huurtoeslag, kinderopvangtoeslag, vermogens- en inkomensgrenzen) | 7 Resultaat: bron en datum | ✅ |
| B1 | **BriefBuddy voor alle afzenders:** plak de tekst van een brief (of kopieer hem met de camera van je telefoon) → afzender, soort brief, bedragen, data, uiterste datum, wat je moet doen, en direct door naar bezwaarbrief, agenda of rekenhulp. Alles op het apparaat. | 3 Kans 1 (zeer hoog), 5.1 | ✅ (`/brief-uitleggen/`) |
| B2 | Navigatie op behoefte: Toeslagen · BriefBuddy · Vaste lasten · Mijn Buddy · Hulpverleners | 7 Navigatie | ✅ |
| B3 | Homepage: één belofte, één primaire knop ("Start gratis check"), voorbeeldresultaat met bron | 7.1 | ✅ |
| B4 | Meetplan: events voor check gestart/voltooid, brief uitgelegd/gemaakt, partnerklik per partner; wekelijks KPI-overzicht in het behoeftescan-issue | 10 KPI-dashboard | ✅ (cijfers uit de eigen teller, B29) |
| B5 | Prijsproef zonder betaling: "Zou je hiervoor betalen?" bij herinneringen per mail, documentenkluis en gezinsdeling (anoniem geteld) | 4, 6, 9 week 3–4 | ✅ |
| B6 | Hulpverleners: voor wie, welk probleem, gratis lijstcontrole, privacy, pilot aanmelden | 5.2, 7 Zakelijke pagina | ✅ |
| B7 | Pagina "Wat kost het? Niets. Zo verdienen we geld" (de prijzenpagina uit het plan) | 7 Prijzen, 11 Affiliate | ✅ |
| B8 | SubsidieBuddy, één categorie: verduurzaming (thuisbatterij en einde salderen, ISDE): `/einde-salderen-thuisbatterij/` met rekenhulp | 3, 4 | ✅ |
| B9 | Vermogensgrens-check 2027 en het voorstel voor 2028: vermogenscheck op `/vermogensgrens-toeslagen/` (2027 en 2026, met herinnering eind november). Voor 2028 is nog niets officieel; de dagelijkse controle zet nieuwe grenzen er vanzelf in | marktonderzoek | ✅ |
| B10 | VerhuisBuddy: checklist bij verhuizen (gemeente, toeslagen, energie, internet): `/verhuizen-checklist/` met data, agendalinks en afvinklijst | 3 | ✅ |
| B11 | Herinneringen per e-mail: `/herinneringen/` (toeslagen, zorgverzekering, vaste lasten), dubbele opt-in via Brevo, adres alleen bij Brevo, limiet tegen misbruik (hash per uur), dagelijkse workflow verstuurt de mails op de vaste momenten | 5.1 | ✅ |
| B12 | Exposure: widget voor andere sites (`/widget/`, iframe zonder cookies of tracking), WhatsApp-delen (na elke uitkomst), outreach (`docs/outreach.md` met widgetcode). Mails versturen doet de eigenaar | 8.2 | ✅ |
| B13 | AbonnementenBuddy (lokaal): `/abonnementen-overzicht/` met totaal per maand en jaar, uiterste opzegdatum, herinnering en bespaartips | 3 | ✅ |
| B14 | Documentenkluis: `/documentenkluis/`, AES-256 met sleutel uit je wachtwoord, alleen op het apparaat, vergrendelt vanzelf, versleutelde kopie, bewaartermijn uit Belastingdienst-bronnen, prijsproef 'op al je apparaten' | 5.1 | ✅ |
| B15 | Onderscheid van rekensites (zoals RekenBuddy): slogan 'Van check tot geregeld', op de startpagina meteen wat er ná het bedrag komt (aanvragen, brief, bezwaar, herinnering) met een voorbeeldbrief, vervolgstappen na elke berekening, uitleg op `/over/`, menu past op elke breedte | 1 | ✅ |
| B16 | Beoordelingen: 'Hielp dit je?' na een berekening of brief, `/beoordelingen/`, sterren voor Google vanaf 5 echte scores (`aggregateRating`), filter tegen persoonsgegevens, beheer in `/beheer/`. Trustpilot-link: vul `reviews.trustpilot` in `site.config.js` in | 5 | ✅ (Trustpilot-account: jij) |
| B17 | Pagina's lichter: startpagina van 327 naar 182 kB, zorgtoeslag van 245 naar 165 kB (telefoonformaat, zonder derden). Engelse teksten alleen op Engelse pagina's, Helder pas als hij in beeld komt. Budget per pagina in `test/e2e/gewicht.e2e.js`; te zwaar = niet publiceren | 1 | ✅ |
| B18 | Lichte huisstijl (wit, lichtblauw, groen, geel), donker alleen als bezoeker dat kiest; onderzoek in `docs/huisstijl.md` | 7 | ✅ |
| B19 | Kansencheck `/kansen/`: 'toeslag' = alles waar je recht op hebt of kans op maakt; missie en visie op `/over/` | 3, 7 | ✅ |
| B20 | Hulp per gemeente op postcode `/regelingen-gemeente/`, ook in Helder. Regels: `scripts/lokaal.js` (elke dinsdag automatisch). Postcodes: CBS-tabel (`data/postcodes.json`), één keer per jaar vernieuwen na gemeentelijke herindelingen | 3 | ✅ |
| B21 | Energie: `/warmterekening-niet-betalen/`, `/noodfonds-energie/`, `/energiesubsidie/`, `/laadpaal-vergoeding/`. Controleren: 4 januari (Noodfonds open), 5 januari (ISDE open), 8 mei (Noodfonds dicht) | 3, 4 | ✅ |
| B22 | Nieuws → thema → 'Geldt dit voor mij?' (`src/calc/nieuwsthemas.js`), op gewicht gesorteerd. Een bericht zonder thema of een nieuw officieel bericht komt elke dag in het behoeftescan-issue; de werksessie past de pagina aan met de officiële bron | 7, 10 | ✅ |
| B23 | Campagnes voor verduurzamen (isolatie, warmtepomp): partnerblok staat klaar, de agent meldt aan zodra er een passende campagne is | 6 | ◐ |

| B24 | **Alle apparaten.** Doel: minstens 90% van de toestellen, streven 100%. Elke pagina op 15 schermmaten (280 tot 1920 px, ook telefoon op zijn kant), 14 nagebootste telefoons en tablets, ondergrens iPhone met iOS 15 (`test/apparaten.test.js`, `test/e2e/apparaten.e2e.js`, vóór elke publicatie). Elke woensdag alle browsertests in Safari en Firefox (`apparaten.yml`). Browserversies die alles kunnen: ±98% van het Nederlandse gebruik (caniuse, december 2026) | 1 | ✅ Chrome, Firefox en Safari (alle tests geslaagd op 24-12-2026; elke woensdag opnieuw) |
| B25 | **Helder op elke logische plek:** knop op elke Nederlandse pagina, en een link onder de veelgestelde vragen, bij elke uitkomst, op de contactpagina en op de 404-pagina | 3 | ✅ |
| B26 | Helder in het Engels, voor de Engelse pagina's (daar staat de knop nu niet, omdat Helder alleen Nederlands kent) | 3 | 💡 |
| B27 | **AI-agentorganisatie** ([agents.md](agents.md)): acht agents en een orkestrator, drie runs per dag, weekrapport op maandag | agentplan | ✅ draait sinds 24-12-2026 |
| B28 | Rekenhulpen voor organisaties: `/voor-organisaties/`, kinderopvang met eigen uurtarief, mail met de code na een aanvraag, `/afmelden/` | agentplan | ✅ |
| B29 | Eigen bezoekersteller zonder cookies, met wekelijkse verbeteropdrachten en effectmeting | agentplan | ✅ (telt vanaf de eerste publicatie) |
| B30 | Eén route naar de live site (GitHub Pages); de oude TransIP-route is weg. Maandelijkse updates (Dependabot) en wekelijkse veiligheidscontrole (CodeQL) | Samenvatting h. 3, 7 | ✅ |
| B31 | **Pagina voor hulpverleners opnieuw**, vanuit de vraag van de markt: 'mist je cliënt geld, of dreigt een terugbetaling?' Eerst de uitkomst, dan het formulier, per cliënt of als lijst, met notitie voor het dossier. Onderbouwing: [validatie-bewindvoerders.md](validatie-bewindvoerders.md) | 4 | ✅ |
| B32 | **Menselijke stem in de uitlegvideo's:** open spraakmodel met één vaste stem (eerst Parkiet, sinds 27-12-2026 VoxCPM2 `man-vlot`), elk fragment teruggeluisterd en gemeten (`.github/workflows/stem.yml`). Bij elke video staat 'computerstem' | 7 | ✅ zes video's gemaakt op 24-12-2026; publicatie via `pages.yml` |
| B33 | **Zelfverbeterende lus:** agents meten elke functie, kiezen een verbetering, laten bouwen en testen, meten het effect, draaien terug als het slechter is en leren welke aanpak werkt | agentplan | ✅ draait sinds 24-12-2026; eerste oordeel na 14 dagen cijfers |
| B34 | **BriefBuddy van begin tot eind** ([briefbuddy.md](briefbuddy.md)): onderzoek hoe het was en hoe het moet, één naam op de hele site, drie stappen, antwoord maken voor alle afzenders, gegevens uit je brief overnemen, AI-model dat je verhaal netjes opschrijft, test die naam en links bewaakt | vraag eigenaar | ✅ gebouwd; AI-knop verschijnt zodra de gratis sleutel van Cloudflare er is (eigenaar, 5 minuten) |
| B35 | Inkomsten van Daisycon en TradeTracker samen in het weekrapport, alleen in de privé-database | agentplan | ✅ |
| B36 | **Agentorganisatie naar een hoger niveau** ([audit](agents-audit.md)): start vanuit de database, elk uur en bij elke aanvraag; uitvalmelding; nachtelijke kopie; kansenlijst met aanbestedingen; koopintentie; trechter van negen fasen; vier soorten omzet; koers per vier weken; kwaliteit per thema; één overzicht in `/beheer/` | agentdocumenten eigenaar | ✅ live op 24-12-2026; scores opnieuw op 8 januari |
| B37 | Gebruik van de rekenhulp op andere websites tellen (alleen de domeinnaam, uit te zetten met `?tellen=nee`), en de code direct op `/voor-organisaties/` | agentdocumenten eigenaar | ✅ |
| B38 | **Sturen op geld, met twee losse cijfers** ([herbeoordeling](agents-herbeoordeling.md)): organisatie en commercie apart, drie scenario's naar € 20.000, betaalladder per doelgroep, twaalf kanalen met oordeel na acht weken, prijsvraag in het aanvraagformulier | opdracht eigenaar 24-12 | ✅ |
| B39 | **WordPress-plugin** met de rekenhulp als blok ([bron](../wordpress/toeslagbuddy-rekenhulp)), getest in WordPress 6.5; aanmelden bij de WordPress-winkel vraagt één keer een account van de eigenaar | B38 | ✅ |
| B40 | **Vindbaarheid en bereik** ([controle, plan en oplevering](vindbaarheid-audit.md)): foute aanvraagdatum en partnerregels hersteld, eerlijke wijzigingsdatum, interne links, dagelijkse controle van de live site, zoekcijfers van Google en Bing, groeioverzicht en negen vragen in het weekrapport | opdracht eigenaar 25-12 | ✅ gebouwd; cijfers wachten op twee sleutels |
| B41 | Betaaldata met agenda-abonnement, samenwonen, uit elkaar en *payment dates* | zoekvraag | ✅ |
| B42 | Https afdwingen, sleutel van Bing, serviceaccount voor Search Console ([stappen](vindbaarheid-doe-dit-zelf.md)) | opdracht eigenaar 25-12 | ✅ gedaan op 27 december: https, Bing en Search Console gekoppeld |
| B43 | **Verwacht en werkelijk per maand**, op weg naar € 3.000 per maand: omzet en bezoeken naast het pad, in /beheer/ en het weekrapport | opdracht eigenaar 26-12 | ✅ |
| B44 | Inkomsten van AdSense in de vergelijking zodra Google de site goedkeurt (tot dan is dit € 0) | volgt uit B43 | wacht op Google |
| B45 | **ToeslagenRadar** als kern van 2027: één check, zekerheid per uitkomst, volgende stap en terugkomen ([controle en plan](toeslagenradar.md)) | opdracht eigenaar 27-12 | ✅ |
| B46 | Oude adressen uit Google hersteld, combinatiekorting en belasting terugvragen (einddatum 31 december) | opdracht eigenaar 27-12 | ✅ |
| B47 | **Pagina per gemeente** met bedrag en grens van de inkomenstoeslag uit de officiële regel, plus overzicht en databestand | opdracht eigenaar 27-12 | ✅ gemeten tot 27 april |
| B48 | Pagina's per zoekvraag: welke toeslagen mis ik, met kinderen, per inkomen | opdracht eigenaar 27-12 | ✅ |
| B49 | **Bezoekers werven** ([kanalen, experimenten en checklist](bezoekerswerving.md)): Radar per vraag gemeten in /beheer/ en het weekrapport | opdracht eigenaar 27-12 | ✅ |
| B50 | Kwijtschelding en bijzondere bijstand per gemeente op dezelfde manier | volgt uit B47 | wacht op de cijfers van B47 |
| B51 | Radar in de huisstijl van een organisatie | volgt uit B45 | wacht op drie serieuze aanvragen |
| B52 | Radar als kern, deel 2: blok met ingevulde situatie op 24 pagina's, hercontrole van alleen wat verandert, eerste knop na de snelle check, meten per kanaal en per pagina | opdracht eigenaar 27-12 | ✅ |
| B53 | **Beeld als groeimotor** ([strategie](beeldstrategie.md)): plaatjes met bedragen, foto's per doelgroep, meten per beeld, foto's in berichten voor sociale kanalen | opdracht eigenaar 27-12 | plaatjes ✅ live, foto's ✅ alle 41 gekozen; Facebook plaatst ze automatisch |
| B54 | **Ontwerp van de hele site** beoordeeld en verbeterd ([oordeel en vaste regels](ontwerp.md)): één kolom op de startpagina, vaste lettermaten en hoeken, één accentkleur, gelijke keuzetegels, rustige Helder-knop; bewaakt door `test/ontwerp.test.js` | opdracht eigenaar 27-12 | ✅ |
| B55 | **Beeld in plaats van losse getallen** (wens van de eigenaar, 27-12): inkomensschuif op vijf pagina's en drie keer op de Engelse pagina's, balken bij de inkomensgrenzen en de individuele inkomenstoeslag, icoon en balk per toeslag in de uitslag van de volledige check. Alle tabellen zijn gebleven, ingeklapt | Rustiger pagina's; of het meer rekenhulpen oplevert, meten we met `schuif-*` | ✅ Oordeel na vier weken cijfers |
| B56 | **Site blijft werken als een script van buiten hapert**: AdSense en adblockers legden `site.js` stil (lege foto's, geen menu, geen Helder). Opgelost bij de bron, met tests die beide nabootsen | melding eigenaar 27-12 | ✅ |
| B57 | **Integraties en groei 2027** ([controle, matrix en meetplan](integratie-audit-2027.md)): Pinterest-feed, bezoek per bericht, Pinterest, YouTube en TikTok als eigen herkomst, en een fout van een browseruitbreiding telt niet meer als onze fout | document van de eigenaar, 27-12 | ✅ gebouwd; wacht op accounts voor Pinterest en Instagram |
| B58 | **Startpagina, tweede ronde** ([wat en waarom](ontwerp.md)): brede foto met de Snelcheck erop, staande foto's, één verhaal in drie stappen met per stap één knop, minder kaders, kopletter half zo zwaar op de hele site | vraag eigenaar 27-12 | ✅ gebouwd en getest; effect meten met echte bezoekers |
| B59 | **Voorlezen alleen in het Nederlands**: Helder (chat, `/vraag/`, BriefBuddy) koos zonder Nederlandse stem de standaardstem van het apparaat, vaak Engels. Alle voorlezen loopt nu via `public/js/stem.js`; zonder Nederlandse stem op het apparaat geen knop en geen geluid | melding eigenaar 27-12 | ✅ gebouwd en getest |
| B60 | **Altijd een echte stem** ([ontwerp.md](ontwerp.md), regel 13): robotstemmen van apparaten lezen niet meer voor, een uitkomst met bedragen blijft tekst, video’s zonder goedgekeurde stem worden niet gemaakt. De zes video’s hebben een nieuwe stem met VoxCPM2 (`man-vlot`, gemiddeld 3,82 van 5 op natuurlijkheid, was ongeveer 3,2) | vaste wens eigenaar 27-12 | ✅ alle video’s, staand en liggend, opnieuw gemaakt op 27-12 |
| B61 | **BriefBuddy 1:** beginnen vanuit je situatie met vijf keuzes, en kortere pagina’s op de telefoon met de betaalvraag onderaan ([plan](briefbuddy-plan.md), nr. 1 en 4) | opdracht eigenaar 27-12 | klaar 27-12: `DOELEN` en `stapVoor` in `src/calc/briefbuddy.js`; invulscherm direct onder de kop (`<!--na-hulp-->`) |
| B99 | **Koppelingen voor kantoren:** cliënt vult zelf in, foto of pdf van een brief, lijst uit een ander pakket, agenda en mail ([ontwerp en meting](koppelingen.md)) | opdracht eigenaar 30-12 | gebouwd 30-12. Eigen telling: 37 → 11 handelingen per nieuwe cliënt. Open: meten bij het eerste echte kantoor |
| B100 | **Overeenkomst voor kantoren tekenen** (`/beheer/`) | besluit eigenaar 31-12: overslaan | ⏸ niet opnieuw vragen. Kantoren kunnen een account maken en zien dat tekenen nog niet kan; het CRM blijft voor hen dicht. Meldt een kantoor zich, dan krijgt de eigenaar daarover vanzelf bericht. De demo en de gratis controle werken gewoon |
| B101 | **Eén verhaal voor bezoekers en hulpverleners** (`/samen-regelen/`): dezelfde vier stappen, verbonden door één link ([visie](visie.md#samen-regelen-b2c-en-b2b-in-één-verhaal)) | vraag eigenaar 31-12: centraler, B2B en B2C samen, niet samengeraapt | gebouwd 31-12. Werkt zonder account en zonder overeenkomst. Beoordelen op 15 februari: hoe vaak wordt gedeeld (`delen-link`), en hoe vaak opent een hulpverlener de link (`delen-geopend`)? |
| B102 | **Propositie getoetst aan het doel** ([propositie](propositie.md)) | vraag eigenaar 31-12 | gedaan 31-12: volgende stap na één cliënt, eerlijke start van het CRM, bewijs per datum. Beoordelen op 15 februari, 31 maart en 30 juni |
| B103 | **Alle bedragen op 2027** en een bronpagina die verandert houdt de site niet meer tegen | werksessie 1-1 | gedaan 1-1: kinderbijslag, verpleeghuis (rekent weer met de regels van dit jaar), zorgkosten (2026 en 2027 te kiezen), erfbelasting. De wekelijkse controle slaat verlopen regels over en meldt een wijziging, in plaats van de tests te laten falen |
| B104 | **Controleur zag een datum aan voor een telefoonnummer** | open bevinding sinds 30-12 | gedaan 1-1: regel kijkt naar een volledig nummer; open bevindingen zijn nu versleuteld te lezen in de werksessie |
| B105 | **Gedrag van bezoekers stuurt de verbeteringen** | vraag van de eigenaar (1-1): 'bepaal op basis van gedrag wat er moet gebeuren' | gedaan 1-1: meting per route (`data/agents/reizen.json`), zwakste stap wordt opdracht, oud en nieuw gedrag naast elkaar. Eerste aanpassingen: voorbeeldbrief in BriefBuddy, eerste vraag hoger op startpagina en Radar, eerste stap als groene knop na de uitslag. Nakijken zodra er per stap 20 tellingen zijn |
| B106 | **Eigen apparaten tellen niet mee** | vraag van de eigenaar (1-1) | gedaan 1-1: /privacy/#niet-meetellen, en vanzelf na inloggen in /beheer/. Ook voor bezoekers die dat willen |
| B107 | **Minstens 5 mails per dag tot en met 2028** | vraag van de eigenaar (1-1); alleen adressen met een uitnodiging of eigen aanmelding | loopt: elke dag versturen vanaf 2-1. Het aanbod is te klein. Volgende stap: meer bronnen met redacties, een tweede persthema, en meer bezoekers die zich aanmelden voor herinneringen |
| B108 | **AdSense: 'Content van weinig waarde'** | afwijzing van Google (1-1) | gedaan 1-1: advertentiecode alleen op pagina's met minstens 400 eigen woorden (`src/site/eigen-tekst.js`), rekenvoorbeelden uit de eigen rekenmotor op 13 pagina's, plaatselijke voorwaarden met bewijs per gemeente (`data/gemeente-details.json`), maker en controledatum onder elke pagina. Tweede ronde (1-1): eigen onderzoek in de regels over kwijtschelding (248 gemeenten) en bijzondere bijstand (108), met de pagina's `/kwijtschelding-gemeentebelasting/` en `/gemeenten-vergelijken/`, en per gemeente een plaatselijk deel met bewijs (`scripts/gemeente-hulp.js`, elke week). Ook: `/verhalen/` met twaalf gesprekken en dagboeken met huishoudboekje, en elke week twee nieuwe (`docs/verhalen.md`). Bij elk verhaal staat 'Fictie'. Vaste proefkeuring: `npm run keuring`. Volgende stap: eigenaar vraagt op 22 januari opnieuw aan |
| B109 | Wetsvoorstel 37 102 volgen: lagere vermogensgrens zorgtoeslag vanaf 2028. Wordt het wet of vervalt het, dan `PLAN_2028` in `src/site/pages.js` en het thema `zorgtoeslag-plan` in `src/calc/nieuwsthemas.js` aanpassen | dagelijkse controle 2-1-2027 | 🔨 uitleg staat op `/vermogensgrens-toeslagen/#plan-2028`; wacht op de Tweede en Eerste Kamer |
| B62 | **BriefBuddy 2:** foto van een brief lezen op je eigen telefoon; eerst een proef met echte foto’s ([plan](briefbuddy-plan.md), nr. 2) | opdracht eigenaar 27-12 | gebouwd 27-12: Tesseract op eigen site (`public/js/brief-foto.js`, `dist/lezer/`). Proef met 15 nagemaakte foto’s: 10 van 10 goede en gewone juist, 5 slechte geweigerd. **Nog te doen:** proef met echte brieven op een echte telefoon |
| B63 | **BriefBuddy 3:** "ik wil meer tijd" en "ik wil mijn situatie uitleggen" voor alle ontvangers ([plan](briefbuddy-plan.md), nr. 3) | opdracht eigenaar 27-12 | klaar 27-12: overheid = voorlopig bezwaar, bedrijf = vraag om uitstel, CJIB en Dienst Toeslagen = uitleg van de juiste weg |
| B64 | **BriefBuddy 4:** vaste uitleg van alle soorten brieven beluisteren met de vaste stem ([plan](briefbuddy-plan.md), nr. 5). Alleen onze eigen tekst, nooit iets uit de brief; de knop verschijnt pas als alle zinnen van die brief zijn ingesproken | opdracht eigenaar 27-12 | ✅ 23 soorten brieven en 8 brieven van Dienst Toeslagen ingesproken en gemeten (gemiddeld 3,83 van 5) |
| B65 | **BriefBuddy 5:** blad voor hulpverleners, vijf pagina’s voor vaak gezochte brieven, tegenstrijdige bedragen melden ([plan](briefbuddy-plan.md), nr. 6 tot en met 8) | opdracht eigenaar 27-12 | 🔨 blad op één A4 gebouwd (‘Druk deze uitleg af’, 27-12); vier zoekpagina’s met officiële bronnen gebouwd (incassobureau met rekenhulp, deurwaarder, WOZ-bezwaar, achterstand zorgverzekering); nog: boete van het CJIB (bron cjib.nl nodig). Tegenstrijdige bedragen en datums in een verhaal: gebouwd |

Wat het plan uitdrukkelijk **niet** in de eerste 90 dagen wil, doen we ook niet: geen superapp,
geen bankkoppelingen, geen advertentiebudget, geen gemeentelijke aanbestedingen.

## Wacht op jou (⛔)

- **KvK-inschrijving** als je abonnementen of zakelijke licenties wilt (plan hoofdstuk 6). Zonder KvK blijven die uit.
- **Interviews** (plan bijlage B): 10 korte gesprekken met hulpverleners; de vragen en mails staan in [validatie-bewindvoerders.md](validatie-bewindvoerders.md) en [outreach.md](outreach.md).
- bol: API-sleutels zodra de site is goedgekeurd. Awin: aanmelden.

## Checklist website-audit (plan bijlage A)

- ✅ Navigatie en oude URL's (28 doorverwijzingen, sitemap, test op kapotte links)
- ✅ Geen betaalde prijzen of proefperiodes meer op de site (alles gratis)
- ✅ Productclaims kloppen met werkende functies (e2e-tests bij elke publicatie)
- ✅ Bronnen en datum van controle bij berekeningen en regelingen
- ✅ Mobiel: hoofdtaken getest op 390 px, toegankelijkheid (axe, WCAG 2.1 AA)
- ✅ Privacyverklaring, contact (info@), particulier initiatief zonder KvK
- ✅ Partnerrelaties zichtbaar ("Partnerlink")
- ◐ Analytics-events voor start, voltooiing, CTA en lead → B4
- — Betaalproces: niet van toepassing (alles gratis)
- ✅ Back-ups (Git), toegang (MFA), datalekprocedure ([datalekprocedure.md](datalekprocedure.md))

## Archief: backlog september 2026

Legenda: ✅ klaar en getest · 🔜 volgende · 💡 idee · ⛔ wacht op jou (account of keuze nodig)

## Klaar in deze ronde (29 september 2026)

| # | Feature | Getest met |
|---|---|---|
| ✅ 1 | Ontwerp voor de doelgroep: grotere tekst (18px), grotere invoervelden, vertrouwensbalk, grote startknop, snelkeuze per doelgroep | axe (WCAG 2 AA), schermafbeeldingen op mobiel |
| ✅ 2 | Stappenplan: de complete check toont één stap tegelijk, met voortgangsbalk en controle van verplichte velden | e2e `home: stappenplan` |
| ✅ 3 | **Voorleesknop** op elke pagina (Web Speech API), voor wie moeite heeft met lezen | handmatig; verschijnt alleen als de browser voorlezen ondersteunt |
| ✅ 4 | Menuknop op mobiel, blok "Hulp nodig?" (BelastingTelefoon, Informatiepunt Digitale Overheid, schuldhulp) | e2e `mobiel` |
| ✅ 5 | Browsertests en toegankelijkheidstests in GitHub Actions; **publiceren alleen als alles slaagt** | CI |
| ✅ 6 | Test op kapotte interne links en ongeldige gestructureerde gegevens | `test/links.test.js` |
| ✅ 7 | **Dagelijkse nieuwsverzamelaar** (RSS van Rijksoverheid, filter op toeslagen en inkomen), nieuwspagina, nieuwsblok op de homepage, eigen RSS-feed | `test/nieuws.test.js` |
| ✅ 8 | AdSense: verificatie-meta, script, advertentieblokken en `ads.txt` automatisch zodra het ID is ingevuld | `test/monetization.test.js` |
| ✅ 9 | Partnerblokken ook op de pagina zelf, klikken meten (event `Partnerklik`) | `test/monetization.test.js` |
| ✅ 10 | Pagina **Zorgverzekering 2027 overstappen**, voor het overstapseizoen | axe, links |
| ✅ 11 | **Video's (9:16, MP4)** voor Reels en TikTok, automatisch gemaakt uit de carrousels | lokaal gerenderd en gecontroleerd |
| ✅ 12 | Instagram Reels plaatsen (`IG_FORMAT=reel`) en TikTok-concept in de inbox | `test/social.test.js` |
| ✅ 13 | **Mijn toeslagbewaker** (zzp): checks bewaren, geschiedenis, exporteren en importeren, zonder account | e2e `zzp-dashboard` |

## Klaar in ronde 3 (29 september 2026, middag)

| # | Feature | Getest met |
|---|---|---|
| ✅ 23 | Levendiger ontwerp: Nunito, kleurverlopen, zwevende munten, iconen, glans, oplopende bedragen, geanimeerde balken, onthullen bij scrollen | axe, e2e, schermafbeeldingen |
| ✅ 24 | **Persoonlijke uitleg-video's**: geanimeerde persona (op leeftijd en situatie gekozen, anders Buddy), met stem, ondertitels en bediening | `test/uitleg.test.js`, e2e |
| ✅ 25 | **Alle regelingen van Nederland** (34, van Dienst Toeslagen, SVB, UWV, DUO, Belastingdienst, gemeenten en fondsen), met filter en zoeken | e2e |
| ✅ 26 | **Wijzigingsmonitor**: dagelijkse controle van de officiële bronpagina's, met een GitHub-issue bij gewijzigde bedragen | `test/monitor.test.js` |
| ✅ 27 | **Pro met inloggen**: aanmelden, inloglink per e-mail, afgeschermde omgeving, proef van 7 dagen, vergrendeld na afloop, abonnement aanvragen | `test/proef.test.js`, e2e (demo) |
| ✅ 28 | **Formulieren naar je privé-e-mail** via Supabase (tabel berichten) en Brevo (EU); Web3Forms vervalt; alleen info@ op de site | e2e, `test/db/` |
| ✅ 29 | **Grappige persona-updates** voor X en TikTok, met spelregeltest | `test/social.test.js` |
| ✅ 30 | **Realistische AI-presentatoren** (HeyGen): pijplijn, speler met echte clips, persoonlijke ondertitels, AI-label (AI-verordening), terugval op de getekende persona | `test/videoplan.test.js`, e2e |

## Volgende (in volgorde van opbrengst)

| # | Feature | Waarom | Status |
|---|---|---|---|
| 14 | Automatisch betalen voor Pro (Mollie → abonnement op 'actief') | Van proef naar abonnement zonder handwerk | ⛔ Mollie-account nodig |
| 14b | Uitkomst delen als afbeelding (WhatsApp, stories) | Viraal bereik | 🔜 |
| 14c | Pagina 'Wie zit erachter' en een deskundige die de rekenregels controleert | Vertrouwen (voor Google) | ⛔ jouw naam en foto |
| 15 | Kolommen van de meestgebruikte exports van bewindvoeringssoftware automatisch herkennen | Minder werk bij het inladen | 🔜 voorbeeldexport nodig uit de pilotgesprekken |
| 16 | Kinderopvangtoeslag met de volledige officiële tabel (69 inkomensklassen) | Exact in plaats van ±1 procentpunt | 🔜 |
| 17 | Bedragen 2027 overal bijwerken zodra ze definitief zijn (eind november) | Piek in zoekverkeer in december en januari | 🔜 zodra ze gepubliceerd zijn |
| 18 | Pagina's per gemeente voor de grootste 20 gemeenten (kwijtschelding, individuele inkomenstoeslag) | Veel lokale zoekvragen, en bruikbaar voor Pro | 💡 |
| 19 | Rekenhulp die andere sites kunnen insluiten (huurdersverenigingen, bibliotheken) | Verwijzende links en bereik | 💡 |
| 20 | Accounts voor zzp'ers en de Moneybird-koppeling | Betaalde versie van de zzp-bewaker | ⛔ na de wachtlijst, zie [accounts-zzp.md](accounts-zzp.md) |
| 21 | Engelstalige versie ("Dutch benefits calculator") onder `/en/`; volgende taal Pools. Zie [i18n.md](i18n.md) | Expats, internationale studenten en arbeidsmigranten | ✅ gebouwd; ⛔ Engels laten nakijken door een moedertaalspreker |
| 22 | Samenwerking met een leverancier van bewindvoeringssoftware | Pro als knop in hun pakket | 💡 na 5 klanten |

## Wacht op jou (⛔)

- AdSense, Daisycon, TradeTracker en Awin aanvragen: [geld-verdienen-instellen.md](geld-verdienen-instellen.md)
- E-mail instellen: [email.md](email.md)
- Instagram, Meta-app en TikTok-app aanmaken: [instagram.md](instagram.md)
- In GitHub: standaardbranch op `main` zetten en `main` toestaan in de omgeving github-pages
- Supabase (Pro, formulieren en beheer), Brevo en DNS: [pro-accounts.md](pro-accounts.md) en [email.md](email.md)
- HeyGen-sleutel en avatars voor de realistische video's: [ai-video.md](ai-video.md)
- Bedrijfsgegevens invullen in `site.config.js → bedrijf` (naam, vestigingsplaats, KvK, btw-id); verplicht (art. 3:15d BW)
- Doorsturen instellen voor info@, privacy@ en security@; altijd antwoorden **als info@**
- MFA op alle accounts, verwerkersovereenkomsten vastleggen: [compliance-checklist.md](compliance-checklist.md)
- Vóór de eerste betalende klant: jurist (voorwaarden, privacy), beroepsaansprakelijkheidsverzekering, Supabase Pro + hersteltest
- Engelse teksten laten nalezen door een moedertaalspreker: [i18n.md](i18n.md)
