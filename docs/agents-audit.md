# 360°-audit van de AI-agentorganisatie

> Er is een nieuwere beoordeling op twee losse cijfers: [agents-herbeoordeling.md](agents-herbeoordeling.md).

Datum: 24 december 2026. Uitgangspunt: de bestaande organisatie verbeteren, niet opnieuw bouwen. Uitleg van de organisatie zelf staat in `docs/agents.md`.

**Hoe is dit gemeten?** Niet uit documentatie, maar uit de runs van GitHub Actions, de echte database (`node agents/controle.js`, alleen lezen) en de tests. Bezoekcijfers en omzet staan hier niet, want deze repository is openbaar. Die staan in `/beheer/`.

## 1. De belangrijkste bevindingen

1. **De techniek werkt, het resultaat is er nog niet.** Alle 26 taaksoorten hebben echt gedraaid, geen enkele is mislukt. Maar de organisatie bestaat één dag: 0 contacten, 0 aanvragen, 0 klanten.
2. **Het rooster van GitHub is onbetrouwbaar.** Geplande taken startten op 22, 23 en 24 december 5 tot 9 uur te laat. De agent-run van 15:07 was om 19:25 nog niet gestart. Alle drie de runs tot nu toe zijn met de hand gestart. Een aanvraag kon daardoor een dag blijven liggen.
3. **We zien niet wie de rekenhulp gebruikt.** De rekenhulp op websites van anderen telt niets. Een organisatie kan hem al maanden gebruiken zonder dat Sales het weet.
4. **Een ja van de eigenaar deed niets.** Het besluit werd afgevinkt, maar er volgde geen taak.
5. **Bellen mag niet bij iedereen.** De ACM eist toestemming voor bellen naar een eenmanszaak, vof of maatschap. De belbriefjes maakten dat onderscheid niet.
6. **Er is geen reservekopie.** Het gratis pakket van Supabase maakt er geen.
7. **Leads komen uit één doelgroep.** Alleen kinderopvang, en daarvan is nog maar een klein deel onderzocht (aantallen staan in /beheer/). Koopintentie werd niet gemeten.

## 2. Wat bestaat al

| Status | Onderdelen |
|---|---|
| **Compleet en bewezen werkend** | Eén orkestrator met één register van taken; taakadministratie zonder dubbel werk; slot tegen dubbele runs; herhalen na een fout met wachttijd en maximum; kwaliteitspoort (bron, label, geen persoonsgegevens); rechten in drie niveaus; toestemming en afmelden, bewaakt door de database; weekrapport per mail; opdrachtenbord; eigen bezoekersteller; partnerinkomsten lezen; zelfverbeterende lus met terugdraaien; storingswacht voor de site |
| **Gedeeltelijk** | Prioriteit (4 van de 8 factoren); trechter (6 van de 9 fasen, geen conversie); omzet (geen onderscheid tussen verwacht en mogelijk); experimenten (vraag en grens, geen doelgroep, looptijd of conclusie); geheugen (geen versies); partnerkansen (lijst, geen voortgang); overzicht in /beheer/ |
| **Aanwezig maar niet effectief genoeg** | Rooster via GitHub; marktagent (weegt een vaste lijst, ontdekt niets nieuws); leadagent (één register, 24 websites per dag); besluiten van de eigenaar; belbriefjes |
| **Ontbreekt** | Gebruik van de rekenhulp meten; behoud en uitbreiding; koopintentie; doorlopende kansenlijst; uitval van de agents melden; reservekopie en hersteltest; onafhankelijke kwaliteitscontrole; strategische evaluatie; commerciële risico's in het rapport |
| **Ontworpen, nog niet gebouwd** | Betaalde versie (bewust: pas bij drie organisaties die meedoen, want dan is een KvK-inschrijving nodig) |

## 3. Technische haalbaarheid binnen € 0

| Voorziening | Soort | Grens | Gebruik nu |
|---|---|---|---|
| GitHub Actions | gratis binnen voorwaarden | onbeperkt voor een openbare repository; bedoeld voor werk aan dit project | zwaar werk: registers, websites, bouwen, testen |
| Supabase database | gratis binnen een limiet | 500 MB | 14 MB |
| Supabase Edge Functions | gratis binnen een limiet | 500.000 aanroepen per maand, 150 seconden per keer | licht werk, elk uur en meteen bij een aanvraag |
| pg_cron en pg_net | gratis software | – | betrouwbare klok; 24 december getest: elke 10 minuten op tijd |
| Brevo | gratis binnen een limiet | 300 mails per dag; de agents stoppen bij 240 | berichten en mails met toestemming |
| Cloudflare Workers AI | gratis binnen een limiet | 10.000 neurons per dag, daarna stopt het | nog niet gekoppeld (sleutel van de eigenaar) |
| Open model in GitHub Actions | gratis software | ±20 seconden per opdracht, getest met Gemma | alleen voor kwaliteitsproeven |
| Claude | zit in het bestaande abonnement | gebruikslimiet van het abonnement | dagelijkse werksessie |
| GitHub Models | gratis binnen een limiet | berichten dat de dienst is gestopt; niet bevestigd | bewust niet gebruikt |
| TenderNed | open data (CC0), zonder account | kan zonder aankondiging veranderen | nieuwe bron voor kansen en koopintentie |

**Wat niet kan voor € 0:** agents die de hele dag zelf nadenken met een groot taalmodel. Daarom blijft de verdeling: vaste regels voor het dagelijkse werk, Claude voor het denkwerk. Brieven op papier kosten geld en gaan dus niet automatisch.

## 4. Wat mag wettelijk bij zakelijke acquisitie?

Bron: ACM, toezichthouder op de Telecommunicatiewet (artikel 11.7). Dit is geen juridisch advies.

| Kanaal | Mag het? | Automatisch? |
|---|---|---|
| Gevonden worden (Google, rekenhulp met link, kennisplatforms) | ja | ja |
| Mail aan wie er zelf om vroeg of ja zei | ja, met afmeldlink en bewijs van toestemming | ja, hoogstens drie |
| Mail aan een algemeen adres op een website | nee, tenzij het adres is bekendgemaakt om reclame te ontvangen. In een steekproef van de toezichthouder was dat bij geen van 50 adressen zo | nee |
| Bellen naar bv, stichting, vereniging of gemeente | ja, tenzij ze dat niet willen | nee, de eigenaar belt |
| Bellen naar eenmanszaak, vof of maatschap | alleen met toestemming | nee |
| Brief op papier | ja, tot ze bezwaar maken | nee, kost geld |
| Inschrijven op een aanbesteding | ja, met KvK | nee, besluit van de eigenaar |

Bronnen: [ACM, verkoop via telemarketing](https://www.acm.nl/nl/telemarketing), [ACM, spam](https://www.acm.nl/nl/onderwerpen/telecommunicatie/internet/spam), [boetebesluit e-mailspam, artikel 11.7 tweede lid](https://www.acm.nl/sites/default/files/old_publication/publicaties/10416_Boetebesluit%20e-mailspam%20Companeo.pdf).

## 5. Gap-analyse

| Onderdeel | Nu | Gewenst | Status | Commerciële impact | Prioriteit | Verbetering |
|---|---|---|---|---|---|---|
| Rooster en gebeurtenissen | GitHub, uren te laat | binnen een uur, aanvragen meteen | WERKT NIET GOED | hoog | 1 | zelfde orkestrator ook laten starten door de database |
| Gebruik van de rekenhulp | niet gemeten | per website, zonder bezoekers te volgen | ONTBREEKT | hoog | 1 | tellen op domeinnaam; gebruiker wordt vanzelf lead |
| Bellen volgens de wet | geen onderscheid | alleen rechtspersonen | WERKT NIET GOED | risico | 1 | rechtsvorm herkennen, anders geen belbriefje |
| Besluiten uitvoeren | alleen afgevinkt | ja wordt een taak | WERKT NIET GOED | middel | 1 | vervolgtaak bij elk besluit |
| Uitval van agents | niemand merkt het | melding | ONTBREEKT | middel | 1 | hartslag in de database |
| Reservekopie | geen | dagelijks, herstel getest | ONTBREEKT | risico | 1 | 14 dagelijkse kopieën en een hersteltest |
| Markt ontdekken | vaste lijst van 8 | zelf nieuwe kansen vinden | GEDEELTELIJK | hoog | 2 | kansenlijst, gevoed door TenderNed, zoekgedrag en doelgroepen |
| Koopintentie en nieuwe zoekrichtingen | geen | gemeten | ONTBREEKT | hoog | 2 | aanbesteders, aanvragers en gebruikers krijgen voorrang |
| Trechter met negen fasen | zes statussen | conversie per fase, lek herkennen | GEDEELTELIJK | hoog | 2 | trechter met geschiedenis en zwakste stap |
| Behoud en uitbreiding | niets | meten | ONTBREEKT | middel | 2 | actief gebruik per organisatie |
| Omzet in vier soorten | één getal | gerealiseerd, verwacht, mogelijk, hypothese | GEDEELTELIJK | middel | 2 | scheiden in meting en rapport |
| Prioriteit | vier factoren | acht, uitlegbaar | GEDEELTELIJK | middel | 2 | formule uitbreiden |
| Experimenten | twee, kort beschreven | negen velden, ook zakelijk | GEDEELTELIJK | middel | 2 | vaste opzet en conclusie |
| Strategische sturing | geen | periodiek, stuurt prioriteiten | ONTBREEKT | hoog | 2 | elke vier weken evaluatie die de focus verlegt |
| Geheugen | laatste stand | versies en herkomst | GEDEELTELIJK | laag | 3 | versies bewaren |
| Tegenstrijdige opdrachten | niet herkend | herkend en uitgesteld | ONTBREEKT | laag | 3 | één opdracht per pagina tegelijk |
| Tijdslimiet per taak | alleen per run | per taak | GEDEELTELIJK | laag | 3 | elke taak stopt vanzelf |
| Misleidende tekst van buiten | tekens gefilterd | instructies onschadelijk | GEDEELTELIJK | risico | 3 | filter op tekst die naar het bord gaat |
| Weekrapport | 14 punten | 16 punten | GEDEELTELIJK | laag | 3 | gerealiseerd, verwacht en risico's apart |
| Centraal overzicht | lijsten | alles in één scherm | GEDEELTELIJK | middel | 3 | trechter, omzet, storingen, limieten, kwaliteit |
| Kwaliteitscontrole | tests in GitHub | ook op de echte organisatie | ONTBREEKT | middel | 3 | wekelijkse controles met bewijs per thema |
| Betaalde klanten en contracten | – | – | NADER ONDERZOEK NODIG | hoog | – | besluit van de eigenaar, bij drie deelnemers |

## 6. Beginscores (24 december, vóór de verbeteringen)

Een 10 mag alleen als iets werkt, getest is, gemeten wordt en in de praktijk betrouwbaar bleek.

| # | Thema | Begin | Bewijs | Wat ontbreekt |
|---|---|---|---|---|
| 1 | Architectuur | 8 | één register, elke taak één eigenaar, database weigert dubbel werk | één startpunt, en dat is te laat |
| 2 | Autonomie | 5 | taken starten, hervatten en geven elkaar werk | geen enkele run startte nog uit zichzelf |
| 3 | Marktintelligentie | 5 | acht doelgroepen met bron, vijf concurrenten gevolgd | ontdekt niets buiten de lijst |
| 4 | Leadgeneratie | 5 | elke lead heeft een bron, geen dubbele | één doelgroep, klein deel onderzocht, geen koopintentie |
| 5 | Marketing en SEO | 7 | pagina's per doelgroep, dagelijkse behoeftescan, technische SEO getest | geen zakelijke zoekcijfers |
| 6 | Sales en conversie | 4 | aanvraag → mail → opvolging getest | nog nooit een echte aanvraag; geen conversie per fase |
| 7 | Partnerships | 4 | 12 partnerkansen, 5 goedgekeurde campagnes | geen voortgang, contact vraagt een mens |
| 8 | Product-market fit | 3 | marktonderzoek, interesseknoppen | geen gebruikers die het bevestigen |
| 9 | Verdienmodel | 5 | partnerinkomsten worden gelezen | gerealiseerd, verwacht en mogelijk lopen door elkaar |
| 10 | CRM | 7 | één administratie met toestemming en afmelden | overgangen door agents niet vastgelegd |
| 11 | Data en geheugen | 6 | bronnen verplicht, bewaartermijnen, afgeschermd | geen versies, geen kopie |
| 12 | AI-kwaliteit | 7 | 696 gecontroleerde antwoorden van Helder, AI-proef 10 van 12 goed | geen doorlopende controle van de agents zelf |
| 13 | Experimenten | 4 | twee vragen met statistische grens | geen doelgroep, looptijd of conclusie |
| 14 | Beveiliging | 8 | rechten getest, MFA, geheimen buiten de code | tekst van buiten kan een instructie bevatten |
| 15 | Privacy en wet | 7 | toestemming in de database, geen persoonsgegevens in leads | belbriefjes zonder onderscheid in rechtsvorm |
| 16 | Foutbestendigheid | 7 | herhalen met maximum, slot, vrijgeven | geen tijdslimiet per taak, uitval onzichtbaar |
| 17 | Monitoring | 6 | logboek, bord, storingswacht | geen centraal overzicht |
| 18 | Efficiëntie | 8 | 0 tokens, 14 van 500 MB | site wordt drie keer per dag gebouwd voor licht werk |
| 19 | Operationele autonomie | 6 | rapport vraagt hoogstens een halfuur | besluiten werden niet uitgevoerd |
| 20 | Strategische sturing | 4 | wekelijks rapport | geen evaluatie die de koers verlegt |

**Gemiddeld: 5,8.**

Aanvullende thema's: reservekopie en herstel 2 · testautomatisering 9 · acceptatietests per agent 8 · versiebeheer van prompts 5 (de opdracht van de dagelijkse werksessie staat niet in de code) · versiebeheer van instellingen 9 · onafhankelijk van één AI-model 8 · afhankelijk van één leverancier 6 · toegankelijkheid 9 · documentatie 8 · incidenten en continuïteit 5 · gebruikersfeedback 5 · financiële rapportage 5 · onafhankelijke kwaliteitscontrole 3.

## 7. Verbeterplan

Volgorde: eerst wat klanten kost of risico geeft, dan wat de organisatie zelfstandiger maakt, dan de rest. Elke stap breidt een bestaand onderdeel uit. Er komt geen tweede orkestrator, geen tweede administratie en geen extra agent.

| Stap | Wat | Breidt uit | Klaar als |
|---|---|---|---|
| **1. Kritiek** | Zelfde orkestrator start ook elk uur en bij elke aanvraag vanuit de database | `agents/orkestrator.js` | een aanvraag krijgt binnen enkele minuten antwoord |
| | Uitval melden, tijdslimiet per taak, besluiten uitvoeren | orkestrator, storingswacht | tests bootsen uitval, een hangende taak en een ja na |
| | Dagelijkse kopie en hersteltest | database | gewiste leads komen terug in de test |
| | Gebruik van de rekenhulp tellen; belbriefje alleen voor rechtspersonen | teller, Sales | gebruiker wordt vanzelf lead; vof krijgt geen belbriefje |
| **2. Belangrijk** | Kansenlijst, TenderNed en koopintentie | Market Intelligence, Lead Generation | nieuwe kans zonder handwerk, met bron |
| | Trechter met negen fasen, vier soorten omzet, experimenten met negen velden | Revenue & Analytics, Growth | zwakste stap staat in het rapport |
| | Prioriteit met acht factoren en vierwekelijkse strategie | orkestrator | focus verschuift aantoonbaar de volgorde |
| **3. Optimalisatie** | Versies van het geheugen, tegenstrijdige opdrachten, filter op misleidende tekst | geheugen, bord | getest |
| | Rapport met 16 punten, één overzicht in /beheer/, wekelijkse kwaliteitscontrole per thema | rapport, beheer, Techniek | elk thema heeft controles met bewijs |

**Terugdraaien:** elke stap is een eigen commit; de database krijgt alleen toevoegingen, dus de vorige versie van de code blijft werken.

## 8. Eindscores (24 december 2026, na de verbeteringen)

De techniek is gebouwd, getest en live. Een 10 staat er nergens. Dat is met opzet: een 10 vraagt minstens 14 dagen in de praktijk, en voor de commerciële thema's echte klanten. De dagelijkse controle (`techniek.kwaliteit`) meet dit zelf en geeft vóór die tijd ook nooit een 10.

| # | Thema | Begin | Nu | Wat is er gedaan, met bewijs | Waarom nog geen 10 |
|---|---|---|---|---|---|
| 1 | Architectuur | 8 | 9 | één orkestrator met twee startpunten; een slot voorkomt dubbel werk (`test/db/agents-zelfstandig.test.js`) | 14 dagen praktijk |
| 2 | Autonomie | 5 | 8 | de klok in de database startte de agents om 20:07 UTC zelf, zonder mens en zonder GitHub; ook bij elke aanvraag | 14 dagen op rij |
| 3 | Marktintelligentie | 5 | 7 | doorlopende kansenlijst: 48 kansen op de eerste dag (8 doelgroepen, 40 aanbestedingen waarvan 8 nog open); eigen zoekgedrag telt mee zodra er genoeg bezoek is | nog geen kans die een klant werd |
| 4 | Leadgeneratie | 5 | 5 | koopintentie, 60 websites per dag, alle registers achter elkaar | nog één klantdoelgroep gelezen; de rest volgt vanzelf |
| 5 | Marketing en SEO | 7 | 7 | de code van de rekenhulp staat nu direct op `/voor-organisaties/`; experimenten voor organisaties | te weinig bezoek om iets te bewijzen |
| 6 | Sales en conversie | 4 | 6 | aanvraag wordt meteen verwerkt; negen fasen met conversie en zwakste stap | 0 echte aanvragen |
| 7 | Partnerships | 4 | 4 | partners tellen mee in kansen, prioriteit en controle | contact leggen vraagt een mens |
| 8 | Product-market fit | 3 | 3 | alleen meetbaar gemaakt: welke website gebruikt de rekenhulp, en blijft dat zo | 0 organisaties die hem gebruiken |
| 9 | Verdienmodel | 5 | 7 | gerealiseerd, in afwachting, verwacht en mogelijk staan apart; een aanname heet overal aanname | geen bewezen betalende klant |
| 10 | CRM | 7 | 8 | elke stap met datum en wie hem zette; alles wissen met één knop | weinig stappen om te toetsen |
| 11 | Data en geheugen | 6 | 7 | versies met herkomst; elke nacht een kopie, herstel getest | eerste nachtelijke kopie op de echte database moet nog bewezen worden |
| 12 | AI-kwaliteit | 7 | 8 | dagelijkse controle op persoonsgegevens en getallen zonder bron | AI-model van BriefBuddy nog niet gekoppeld |
| 13 | Experimenten | 4 | 6 | vijf experimenten met hypothese, doelgroep, looptijd, grens en conclusie | nog geen uitslag |
| 14 | Beveiliging | 8 | 9 | tekst van buiten kan geen opdracht zijn; rechten van elke tabel getest | 14 dagen praktijk; geen test door een buitenstaander |
| 15 | Privacy en wet | 7 | 8 | geen belbriefje voor eenmanszaak, vof of maatschap; de telling van de rekenhulp staat in de privacytekst en is uit te zetten | geen jurist heeft meegekeken |
| 16 | Foutbestendigheid | 7 | 8 | tijdslimiet per taak, melding bij uitval, vastgelopen werk komt vrij | uitval alleen nagebootst in tests |
| 17 | Monitoring | 6 | 7 | één overzicht in `/beheer/`: agents, werk, limieten, trechter, omzet, kwaliteit | 14 dagen praktijk |
| 18 | Efficiëntie | 8 | 9 | licht werk zonder de site te bouwen; 0 tokens; 15 van 500 MB | 14 dagen praktijk |
| 19 | Operationele autonomie | 6 | 8 | een ja of nee van de eigenaar wordt meteen een taak | werkelijke tijd per week nog meten |
| 20 | Strategische sturing | 4 | 7 | elke vier weken een koers die de prioriteiten verschuift | nog niet bewezen dat bijsturen helpt |

**Gemiddeld: van 5,8 naar 7,1.** De automatische meting op de echte database kwam op 24 december om 20:12 UTC ook op 7,1 uit. Per thema wijkt die soms af, omdat hij alleen telt wat hij zelf kan nagaan. Zo keurt hij de kopie en de uitvalcontrole pas goed als die 's nachts en elk uur echt hebben gelopen.

Aanvullende thema's: reservekopie en herstel 2 → 8 · testautomatisering 9 · acceptatietests per agent 8 → 9 · versiebeheer van prompts 5 → 9 ([werksessie.md](werksessie.md)) · versiebeheer van instellingen 9 · onafhankelijk van één AI-model 8 · afhankelijk van één leverancier 6 → 7 (twee startpunten) · toegankelijkheid 9 · documentatie 8 → 9 · incidenten 5 → 8 (herstelstappen) · gebruikersfeedback 5 → 6 · financiële rapportage 5 → 7 · onafhankelijke kwaliteitscontrole 3 → 7.

**Eerste bijsturing door de agents zelf (24 december, 19:54 UTC).** De cijferagent vond de zwakste stap: van 24 onderzochte organisaties bleven er 3 over (13%, streven 30%). Oorzaak: de grootste ketens gingen voor, en die hebben vaak al een eigen rekentool. Nu gaan organisaties met een passende omvang voor. Het effect is te zien zodra er 100 zijn onderzocht.

## 9. Wat bewust hetzelfde bleef

Eén orkestrator, negen agents, één klantadministratie, één takenlijst en één weekrapport. Ook de verbeterlus, de mailregels (hoogstens drie, alleen met toestemming) en de kwaliteitspoort bleven. Nieuw zijn vijf taaksoorten binnen bestaande agents: kansenlijst, gebruik van de rekenhulp, trechter, koers en kwaliteit.

## 10. Planning

| Wanneer | Wat | Wie |
|---|---|---|
| Elke dag | klantwerk elk uur, zwaar werk drie keer, werksessie om 10:37 | agents en Claude |
| 25 tot 28 december | registers van gemeenten, sociale diensten en onderwijs lezen; eerste nachtelijke kopie controleren | agents |
| 7 januari | eerste oordeel per functie (14 dagen cijfers) | agents |
| 8 januari | scores van de technische thema's opnieuw, met 14 dagen bewijs | Claude |
| 21 januari | tweede koers | agents |
| 29 januari | beslisrapport: wat krijgt aandacht, wat gaat weg | agents, eigenaar leest |
| 28 februari | is er zakelijke vraag? Minstens drie organisaties | eigenaar beslist |

## 11. Testen en accepteren

| Onderdeel | Test |
|---|---|
| Regels van elke agent | `test/agents.test.js`, `test/agents-zelfstandig.test.js` |
| Hele keten in een echte Postgres: aanvraag, mail, besluit, uitval, kopie en herstel, wissen, rechten | `test/db/agents.test.js`, `test/db/agents-zelfstandig.test.js` |
| Overzicht, wissen en toegankelijkheid in `/beheer/` | `test/e2e/beheer.e2e.js` |
| Tellen op een andere website, en uitzetten | `test/e2e/organisaties.e2e.js` |
| Live: antwoord van de functie in Supabase, weigeren zonder geheim | rooktest in `supabase-installeren.yml` |
| Live: hartslag, uitval, kopie, kansen, kwaliteit | `agents.yml` met `controle` |

Per taaksoort staat het acceptatiecriterium in `agents/register.js` (veld `klaar`).

## 12. Verwachte commerciële impact

Dit zijn verwachtingen, geen resultaten.

| Verbetering | Waarom het helpt | Zekerheid |
|---|---|---|
| Aanvraag binnen minuten beantwoord in plaats van uren | wie snel antwoord krijgt, plaatst de rekenhulp eerder | redelijk |
| Zien wie de rekenhulp gebruikt | dit zijn de warmste leads: ze doen al mee | redelijk, zodra er gebruikers zijn |
| Code direct op de pagina | één stap minder | redelijk |
| Kansenlijst en aanbestedingen | laat zien wie nu al betaalt | onzeker: gemeenten kopen traag en vragen een KvK |
| Koers op de zwakste stap | tijd gaat naar wat klanten kost | onzeker tot er bezoek is |

De agents kunnen zelf geen vraag maken. € 20.000 per jaar vraagt betalende organisaties, en dus een KvK-inschrijving. Zonder die stap blijven partnerlinks en advertenties over; de schatting daarvan staat in `/beheer/`.

## 13. Wat een mens moet beslissen

1. KvK-inschrijving en een betaald aanbod (pas bij drie organisaties die meedoen).
2. Contracten, prijzen, aanbestedingen en betaalde diensten.
3. Bellen of niet; de belbriefjes liggen klaar, het hoeft niet.
4. Partnerorganisaties persoonlijk benaderen.
5. Accounts op eigen naam, zoals Cloudflare en de WordPress-pluginlijst.

## 14. Wat niet kan voor € 0

- Agents die de hele dag met een groot taalmodel nadenken. Vaste regels doen het dagelijkse werk, Claude denkt één keer per dag mee.
- Een gegarandeerd starttijdstip bij GitHub. Daarom doet Supabase het klantwerk.
- Automatisch bellen, brieven op papier en mail zonder toestemming: dat kost geld of mag niet.
- Een externe beveiligingstest of een jurist.

## 15. Eindoordeel

De organisatie werkt technisch zelfstandig en is eerlijk over wat ze niet weet. Commercieel is ze nog onbewezen: er zijn geen klanten en te weinig bezoek om van te leren. De volgende winst komt daarom niet uit nog meer agents, maar uit de eerste organisaties die de rekenhulp plaatsen.
