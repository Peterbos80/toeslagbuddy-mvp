# Eindrapport: optimalisatie van de hele website

29 en 30 december 2026. Hoort bij de [backlog](TOESLAGBUDDY_BACKLOG.md), het [testrapport](TOESLAGBUDDY_TESTREPORT.md),
het [risicoregister](TOESLAGBUDDY_RISKREGISTER.md) en de [wijzigingen](TOESLAGBUDDY_CHANGELOG.md).

**In het kort.** De site stelt nu twee vragen: *Waar heb ik recht op?* en *Ik heb een brief gekregen*. Fouten die iemand
geld of een termijn konden kosten, zijn hersteld en getest. Er is geen pagina, functie of foto verdwenen. Wat niet is
bewezen: of echte bezoekers dit makkelijker vinden, en of het meer oplevert. Daarvoor zijn bezoekers en tijd nodig.

## 1 tot en met 4. De aantallen

| | Aantal |
|---|---|
| Punten op de backlog | 194 |
| Klaar | 146 |
| Geblokkeerd (wacht op een ander of op een officiële bron) | 16 |
| Uitgesteld, met reden | 14 |
| Nog te doen | 18 |
| Gewijzigde bestanden | 270: 150 nieuw, 117 gewijzigd, 3 weg (opnames die opnieuw zijn ingesproken) |
| Risico's | 12 open, 11 beheerst |


## 5. Wat er nog openstaat

| Punt | Prioriteit | Status | Wat | Waarom |
|---|---|---|---|---|
| PLAN-12a | P0 | nog te doen | Integrale eindcontrole: Losse delen kunnen elkaar beïnvloeden | Gepland; er loopt één onderdeel tegelijk omdat de credits te snel opgingen. Volgorde: 12 |
| PLAN-01a | P0 | in test | Bedragen, grenzen en jaarovergang: Fouten in inkomens- of vermogensgrenzen, toeslagpartner, huishouden of de overgang van 2026 naar 2027 kosten mensen geld | Nagekeken en verbeterd (zie INH-punten); wat nog wacht op een bron staat daar apart. Volledige browsertest volgt |
| PLAN-01b | P0 | in test | Juridische juistheid: Uitleg over bezwaar, voorlopige aanslag, herziening, betalingsregeling en energieafsluiting moet kloppen | Nagekeken en verbeterd (zie REC-punten). Volledige browsertest volgt |
| AAN-03 | P1 | geblokkeerd | Eigen bijdrage verpleeghuis: Het CAK heeft de rekenregels van 2027 (aftrek Zorgverzekeringswet, zak- en kleedgeld, vrijstellingen) nog niet gepubliceerd. | De rekenpagina's van het CAK noemden op 30 december 2026 nog alleen 2026. De wekelijkse bronnencontrole ziet het als ze wijzigen. |
| BRF-16 | P1 | geblokkeerd | Nieuwe afscherming op de server: De server gebruikt de oude, smallere controle tot de functie opnieuw is geïnstalleerd. De browser schermt al wel met de nieuwe regels af. | Site staat live sinds 29-12-2026. Op de server zetten mislukte: het toegangstoken van Supabase in GitHub is niet meer geldig. De eigenaar maakt een nieuw token. |
| EER-03 | P1 | geblokkeerd | BriefBuddy, foto: De fotolezer is alleen getest met nagemaakte foto's, niet met echte brieven op een echte telefoon | Kan alleen met een echte telefoon |
| INH-10 | P1 | geblokkeerd | kinderbijslag 2027: Bedragen voor 2027 zijn nog niet gepubliceerd. | Wacht op publicatie. svb.nl weigerde onze lezer (403), niet omzeild. De site zegt dat er met juli 2026 wordt gerekend. |
| INH-12 | P1 | geblokkeerd | zzp: Mkb-winstvrijstelling 2027 heeft nog geen officiële bron; we rekenen door met 12,7%. | Nog geen officiële bron voor 2027 (gezocht op 30 december 2026). De pagina zegt nu dat 12,7% van 2026 is. |
| SEO-14 | P1 | geblokkeerd | Kinderbijslag 2027: De pagina heet "Kinderbijslag 2026". Mensen zoeken straks op 2027. | op 30 december 2026 stonden er bij de SVB alleen bedragen van 2026 |
| TOE-14 | P1 | geblokkeerd | Handmatige toetsing: Een browsertest zegt niet hoe het klinkt of voelt. Volledige WCAG-conformiteit is niet aangetoond. | Hiervoor zijn echte toestellen en een mens nodig; die zijn hier niet. |
| AAN-12 | P1 | nog te doen | Advertenties en partnerlinks bij geldzorgen: /toeslag-terugbetalen/ heeft advertenties. /regelingen-laag-inkomen/ en /noodfonds-energie/ hebben advertenties en een partnerlink. Deze pagina's gaan deels over schulden | Keuze voor de eigenaar: het kan inkomsten schelen, en het is niet zeker of hij deze pagina's tot schulden rekent. |
| PLAN-12b | P1 | nog te doen | Eindrapport: De opdracht vraagt aantallen, voor en na, risico’s en scores | Gepland; er loopt één onderdeel tegelijk omdat de credits te snel opgingen. Volgorde: 13 |
| PLAN-02 | P1 | in test | Navigatie: Het menu gebruikte namen die een nieuwe bezoeker niet kent (BriefBuddy, Helder), en professionals stonden tussen bezoekers | Gebouwd in f66058e; de volledige browsertest volgt bij het samenvoegen |
| PLAN-03 | P1 | in test | Startpagina: De briefroute stond pas halverwege, en nergens was te zien hoe het werkt; de drie stappen waren geen stappen | Gebouwd in f66058e; de volledige browsertest volgt bij het samenvoegen |
| PLAN-04 | P1 | in test | ToeslagenRadar: De Radar, Snelcheck, Kansencheck en volledige check lijken voor een bezoeker op elkaar | Gebouwd en getest (zie RAD-punten). Volledige browsertest volgt; niet met echte bezoekers getest |
| PLAN-05 | P1 | in test | BriefBuddy: De zes stappen uit de opdracht zijn nog niet als geheel getoetst met onbekende, tegenstrijdige en misleidende brieven | Gebouwd en getest (zie BRF-punten). Volledige browsertest volgt; het echte AI-model en echte foto’s zijn niet getest |
| PLAN-06a | P1 | in test | Mijn Buddy: Niet getoetst of bezoekers snappen wat het is, en wat er gebeurt bij volle of geblokkeerde opslag | Gebouwd en getest (zie BUD-punten); niet met echte bezoekers getest |
| PLAN-06b | P1 | in test | Helder: Helder moet eerlijk zijn als hij iets niet weet, en bij nood naar de juiste hulp verwijzen | Gebouwd en getest (zie BUD-punten); niet met echte bezoekers getest |
| PLAN-10 | P1 | in test | Toegankelijkheid en vormgeving: Automatische controle dekt toetsenbord, schermlezer, zoom en doelgrootte niet | Gebouwd en getest op de hoofdroutes (zie TOE-punten). Schermlezers en Safari op echte toestellen zijn niet getest |
| PLAN-11 | P1 | in test | Techniek en beveiliging: Lint en typecontrole ontbreken; rechten, invoer en limieten zijn niet in één keer nagelopen | Gebouwd en getest (zie TEC-punten). De controle op de server volgt zodra het token van Supabase is vernieuwd |
| BRF-20 | P2 | geblokkeerd | Echte foto’s: De fotolezer is getest met nagemaakte foto’s, niet met echte brieven op echte telefoons. | kan alleen met een echte telefoon |
| EER-01 | P2 | geblokkeerd | Partners: Voor zorgverzekeringen, verzekeringen, laadpaal, verduurzamen en verhuizen is nog geen goedgekeurde partner | Wacht op goedkeuring van adverteerders |
| EER-02 | P2 | geblokkeerd | AdSense: Advertenties staan technisch klaar maar leveren niets op zolang Google de site niet heeft goedgekeurd | Wacht op Google |
| EER-08 | P2 | geblokkeerd | Bedragen 2027: Kinderbijslag, aftrek zorgkosten, erfbelasting en enkele CAK-bedragen voor 2027 zijn nog niet officieel gepubliceerd | Wacht op officiële publicatie |
| RAD-23 | P2 | geblokkeerd | Officiële links SVB, UWV en Mijn toeslagen: Deze drie waren vanuit de werkomgeving niet te openen. | svb.nl gaf 403 (niet omzeild); uwv.nl en toeslagen.nl zijn hier niet toegestaan. De adressen zelf zijn niet gewijzigd. |
| REC-17 | P2 | geblokkeerd | Energie: Of er nog een aparte winterregel is, is niet bevestigd. | wetten.overheid.nl is vanaf deze werkplek niet te openen. De site beweert er niets stelligs over. |
| REC-21 | P2 | geblokkeerd | Zorgverzekeraar: ‘Bij 2 maanden achterstand biedt je verzekeraar een regeling aan’ is niet bevestigd in de wet. | wetten.overheid.nl is niet te openen; Rijksoverheid zegt ‘kan’. |
| TOE-17 | P2 | geblokkeerd | Vergelijker van Daisycon: Het venster van de vergelijker is van een ander. We zetten de focus erin en geven het een naam, maar wat erin zit kunnen we niet verbeteren en is hier niet getest. | Het venster laadt van een ander en is in tests niet beschikbaar. |
| AAN-13 | P2 | uitgesteld | Premies zorgverzekering: De gemiddelde premie (€ 173) en het verschil van ruim € 600 per jaar komen van vergelijkingssites, niet van de overheid. Dat staat er wel bij. | P2; de herkomst staat eerlijk op de pagina en nu ook op de kaart op /besparen/. |
| BUD-11 | P2 | uitgesteld | Herinneringen, abonnementen en documentenkluis: Niet opnieuw beoordeeld op doel en dubbeling. | Buiten de afgesproken volgorde P0 en P1; geen fout gezien |
| INH-16 | P2 | uitgesteld | formulieren: P2 en P3 zijn overgeslagen, zoals een vraag naar de toeslagpartner in het losse huurtoeslagformulier. | Opdracht: alleen P0 en P1. |
| RAD-24 | P2 | uitgesteld | Radar met echte mensen: Of iemand het in vijf seconden snapt, is alleen op eigen schermafbeeldingen beoordeeld. | Kan alleen de eigenaar regelen. |
| TOE-15 | P2 | uitgesteld | Overige pagina's: Toetsenbord, raakvlakken en de plek van de knop zijn alleen op de 8 hoofdroutes gemeten. | Deze ronde alleen P0 en P1 op de hoofdroutes. axe draait wel al op alle pagina's. |
| TOE-16 | P2 | uitgesteld | Visuele consistentie: Het nalopen van alle paginasoorten op drie breedtes is niet gedaan. | Buiten de ingeperkte opdracht (alleen P0 en P1 op de hoofdroutes). |
| BUD-10 | P2 | nog te doen | Abonnementen naar Mijn Buddy: Een uiterste opzegdatum uit het abonnementenoverzicht gaat alleen naar Google Agenda. | P2; deze ronde alleen P0 en P1 |
| BUD-12 | P2 | nog te doen | Mijn Buddy is lang op de telefoon: De pagina is 10.200 pixels hoog op 390 px (was 11.400), vooral door de gewone blokken onder de tool. | raakt de opbouw van alle pagina’s |
| REC-16 | P2 | nog te doen | Toeslagen, verrekenen: De uitleg noemt niet dat je de beslagvrije voet kunt laten herberekenen en dat een persoonlijke regeling het verrekenen stopt. | Deels klaar: bij de persoonlijke betalingsregeling staat nu dat maandelijkse toeslagen dan niet worden verrekend (Belastingdienst, gelezen op 30-12-2026). Herberekenen va |
| REC-18 | P2 | nog te doen | Toeslagen, hardheid: Matiging van een terugvordering staat niet op de site en is niet onderzocht. | P2; buiten deze zuinige ronde gehouden. |
| EER-09 | P3 | geblokkeerd | Engelse teksten: De Engelse pagina's zijn niet nagelezen door een moedertaalspreker | Vraagt een persoon |
| EER-04 | P3 | uitgesteld | Helder in het Engels: Helder kent alleen Nederlands; Engelse pagina's hebben daarom geen knop | Geen bewezen behoefte |
| EER-05 | P3 | uitgesteld | Gemeentepagina's: Kwijtschelding en bijzondere bijstand staan nog niet per gemeente op een eigen pagina | Wacht op de meting van de huidige gemeentepagina's |
| EER-06 | P3 | uitgesteld | Radar voor organisaties: Organisaties kunnen de Radar niet in hun eigen huisstijl gebruiken | Nog geen aanvragen |
| EER-07 | P3 | uitgesteld | Abonnementen en licenties: Betaalde diensten vereisen een inschrijving bij de KvK, die de eigenaar bewust niet wil | Besluit van de eigenaar: geen KvK |
| RAD-22 | P3 | uitgesteld | Snelcheck op andere sites: Vanuit de ingebouwde Snelcheck opent de Radar leeg. | Eerst afwegen of antwoorden in een adres op een andere website gewenst zijn; ze blijven daar in de browsergeschiedenis. |
| SEO-17 | P3 | uitgesteld | Gemeentepagina's: 57 pagina's hebben dezelfde opbouw en lijken voor 52 tot 81% op elkaar. | loopt al als experiment, zie docs/bezoekerswerving.md |
| SEO-18 | P3 | uitgesteld | Gidsenoverzicht ouders en zorg: /familie/gids/ is kort en lijkt voor een groot deel op /familie/. | geen fout |
| TEC-11 | P3 | uitgesteld | Typecontrole: Typecontrole ontbreekt. | Vraagt een pakket en typebestanden voor alle rekenregels. De rekentests vangen hetzelfde beter af. |
| BUD-13 | P3 | nog te doen | Helder: vragen zonder tekst op de site: Er was geen goede tekst voor ‘toeslag stopzetten’. Voor ‘zorgtoeslag in het buitenland’ is er nog geen; Helder zegt dan dat hij het niet weet. | inhoud met bron nodig |

## 6. Alle P0- en P1-punten

| Punt | Prioriteit | Status | Onderdeel | Bewijs of reden |
|---|---|---|---|---|
| AAN-01 | P0 | klaar | Zorgverzekering overstappen | Bouw van 2 en 20 januari 2027 nagelezen, schermbeeld op de telefoon bekeken |
| AAN-02 | P0 | klaar | Eigen bijdrage verpleeghuis (SEO-16) | Grenzen 2027 op 30 december 2026 nagelezen bij het CAK (Wlz en beschermd wonen: wat verandert er in 2027) |
| BRF-04 | P0 | klaar | Onbekende brief met eigen termijn | test/brieflezer.test.js |
| BRF-05 | P0 | klaar | Tegenstrijdige datums en twee brieven | test/brieflezer.test.js, test/e2e/brief-uitleggen.e2e.js |
| BRF-06 | P0 | klaar | Dagvaarding | test/brieflezer.test.js |
| BRF-10 | P0 | klaar | Afscherming vóór het AI-model | test/brief-ai.test.js, test/e2e/brief-maken.e2e.js |
| BUD-01 | P0 | klaar | Helder in nood | 49 van 49 en 12 van 12; belknop getest op 390 px |
| BUD-02 | P0 | klaar | Nummer van 113 | rijksoverheid.nl contactgids, 29-12-2026 |
| INH-01 | P0 | klaar | huurtoeslag | docs/optimalisatie/feiten-toeslagen.md |
| INH-02 | P0 | klaar | toeslagpartner | docs/optimalisatie/feiten-toeslagen.md |
| PLAN-01a | P0 | in test | Bedragen, grenzen en jaarovergang | Nagekeken en verbeterd (zie INH-punten); wat nog wacht op een bron staat daar apart. Volledige browsertest volgt |
| PLAN-01b | P0 | in test | Juridische juistheid | Nagekeken en verbeterd (zie REC-punten). Volledige browsertest volgt |
| PLAN-12a | P0 | nog te doen | Integrale eindcontrole | Gepland; er loopt één onderdeel tegelijk omdat de credits te snel opgingen. Volgorde: 12 |
| RAD-01 | P0 | klaar | Rekenhulp naar Radar | 34 situaties, elk in beide richtingen vergeleken |
| RAD-02 | P0 | klaar | Radar en rekenhulpen: bedragen lezen | Test met komma, punt, spatie, euroteken en streepje |
| RAD-03 | P0 | klaar | Radar: spaargeld | Vergeleken met feiten-toeslagen.md |
| RAD-06 | P0 | klaar | Rekenhulp naar Radar: aangepaste woning | Test met € 900 huur en een aangepaste woning |
| REC-01 | P0 | klaar | BriefBuddy, CJIB | docs/optimalisatie/feiten-recht.md |
| REC-02 | P0 | klaar | BriefBuddy, CAK | docs/optimalisatie/feiten-recht.md |
| REC-03 | P0 | klaar | BriefBuddy, UWV | docs/optimalisatie/feiten-recht.md |
| REC-04 | P0 | klaar | BriefBuddy, termijn | docs/optimalisatie/feiten-recht.md |
| REC-05 | P0 | klaar | BriefBuddy, CJIB | docs/optimalisatie/feiten-recht.md |
| REC-06 | P0 | klaar | Briefmaker, Belastingdienst | docs/optimalisatie/feiten-recht.md |
| AAN-03 | P1 | geblokkeerd | Eigen bijdrage verpleeghuis | De rekenpagina's van het CAK noemden op 30 december 2026 nog alleen 2026. De wekelijkse bronnencontrole ziet het als ze wijzigen. |
| AAN-04 | P1 | klaar | Vergelijkers energie, internet en mobiel | Twee browsertests geslaagd met een nagebootste vergelijker Na nakijken: een geblokkeerd bijscript of een trage vergelijker haalt het venster niet meer weg (test/e2e/vergelijkers.e2e.js). |
| AAN-05 | P1 | klaar | Vergelijkers | Op 30 december 2026 laadden energie, internet, mobiel en boekhouden op telefoonformaat binnen 1,5 seconde, en de nieuwe melding haalde ze niet weg. |
| AAN-06 | P1 | klaar | /besparen/ | Schermbeeld telefoon bekeken; alle acht kaarten en drie partnerkaarten staan er nog |
| AAN-07 | P1 | klaar | Partnerlinks | Test geslaagd |
| AAN-08 | P1 | klaar | Einde salderen, energiesubsidie, stadsverwarming | Zinnen met jaartallen op 18 pagina's en alle pagina's van ouders en zorg nagelezen |
| AAN-09 | P1 | klaar | /voor-organisaties/ | Schermbeeld telefoon bekeken |
| AAN-10 | P1 | klaar | /hulpverleners/ | Schermbeeld telefoon bekeken. Geen klanten, aantallen of resultaten gevonden die niet kloppen |
| AAN-11 | P1 | klaar | Ouders en zorg, zzp en gemeente | Vijf pagina's ouders en zorg en drie schuldpagina's: 0 partnerlinks, 0 advertenties |
| AAN-12 | P1 | nog te doen | Advertenties en partnerlinks bij geldzorgen | Keuze voor de eigenaar: het kan inkomsten schelen, en het is niet zeker of hij deze pagina's tot schulden rekent. |
| BRF-01 | P1 | klaar | Brief begrijpen, eerste scherm | schermbeeld voor en na; metingen in de browsertest |
| BRF-02 | P1 | klaar | Brief begrijpen, uitleg | test/e2e/brief-uitleggen.e2e.js |
| BRF-03 | P1 | klaar | Onbekende brief | test/e2e/brief-uitleggen.e2e.js |
| BRF-07 | P1 | klaar | Dreigen met een deurwaarder | test/brieflezer.test.js |
| BRF-08 | P1 | klaar | Brief van een verhuurder (REC-20) | test/brieflezer.test.js, test/briefbuddy.test.js |
| BRF-09 | P1 | klaar | Onzin, Engels, reclame en nepbericht | test/brieflezer.test.js, test/e2e/brief-uitleggen.e2e.js |
| BRF-11 | P1 | klaar | AI-model valt uit of weigert | 400, 429 en verzonnen bedrag getest; het afbreken na 60 seconden is niet met een test nagespeeld |
| BRF-12 | P1 | klaar | Antwoord als concept | test/e2e/brief-maken.e2e.js |
| BRF-13 | P1 | klaar | Brief maken, afzender | test/e2e/brief-maken.e2e.js |
| BRF-14 | P1 | klaar | Privacytekst en code | test/brieflezer.test.js, test/e2e/brief-uitleggen.e2e.js |
| BRF-15 | P1 | klaar | Opdracht of code in een brief | test/e2e/brief-uitleggen.e2e.js, test/brief-ai.test.js |
| BRF-16 | P1 | geblokkeerd | Nieuwe afscherming op de server | Site staat live sinds 29-12-2026. Op de server zetten mislukte: het toegangstoken van Supabase in GitHub is niet meer geldig. De eigenaar maakt een nieuw token. |
| BUD-03 | P1 | klaar | Helder eerlijk bij onbekende vragen | 25 van 25; vraagbaaktest 157 van 160, andere woorden 18 van 20 |
| BUD-04 | P1 | klaar | BSN in een vraag | geslaagd |
| BUD-05 | P1 | klaar | Tikfouten, dialect, Engels en boosheid | geslaagd |
| BUD-06 | P1 | klaar | Formulierresten in antwoorden | voor en na bekeken |
| BUD-07 | P1 | klaar | Mijn Buddy: eerste scherm | geslaagd; voor- en nabeeld bekeken |
| BUD-08 | P1 | klaar | Uiterste datums verdwenen te vroeg | geslaagd |
| BUD-09 | P1 | klaar | Opslag dicht, vol of kapot | geslaagd, met nagebootste opslagfouten |
| BUD-14 | P1 | klaar | Samenwonen is niet meteen toeslagpartner | geslaagd |
| EER-03 | P1 | geblokkeerd | BriefBuddy, foto | Kan alleen met een echte telefoon |
| INH-03 | P1 | klaar | kinderopvangtoeslag | docs/optimalisatie/feiten-toeslagen.md |
| INH-04 | P1 | klaar | zzp en snelcheck | docs/optimalisatie/feiten-toeslagen.md |
| INH-05 | P1 | klaar | zorgtoeslag | docs/optimalisatie/feiten-toeslagen.md |
| INH-06 | P1 | klaar | huurtoeslag | docs/optimalisatie/feiten-toeslagen.md |
| INH-07 | P1 | klaar | vermogensgrenzen | docs/optimalisatie/feiten-toeslagen.md |
| INH-08 | P1 | klaar | kindgebonden budget en kinderbijslag | docs/optimalisatie/feiten-toeslagen.md |
| INH-09 | P1 | klaar | jaarovergang | docs/optimalisatie/feiten-toeslagen.md |
| INH-10 | P1 | geblokkeerd | kinderbijslag 2027 | Wacht op publicatie. svb.nl weigerde onze lezer (403), niet omzeild. De site zegt dat er met juli 2026 wordt gerekend. |
| INH-11 | P1 | klaar | combinatiekorting en AOW-bedragen | Tabellen van de Belastingdienst op 30 december 2026 opnieuw gelezen: tarieven, algemene heffingskorting, arbeidskorting en combinatiekorting 2027 zijn gelijk. |
| INH-12 | P1 | geblokkeerd | zzp | Nog geen officiële bron voor 2027 (gezocht op 30 december 2026). De pagina zegt nu dat 12,7% van 2026 is. |
| INH-13 | P1 | klaar | buddy | geslaagd; zie BUD-14 |
| INH-14 | P1 | klaar | overstappen | Site gebouwd met de klok op 2 januari 2027: overal 31 december 2027 |
| INH-15 | P1 | klaar | terugbetalen | bevestigd in docs/optimalisatie/feiten-recht.md |
| PLAN-00a | P1 | klaar | Inventaris van functies en architectuur | docs/TOESLAGBUDDY_FUNCTIONALITY_INVENTORY.md (29 functies), _ARCHITECTURE.md en _ASSET_INVENTORY.md |
| PLAN-00b | P1 | klaar | Inventaris van beeld en adressen | 4 van 4 tests geslaagd; 199 adressen en 663 mediabestanden vastgelegd |
| PLAN-02 | P1 | in test | Navigatie | Gebouwd in f66058e; de volledige browsertest volgt bij het samenvoegen |
| PLAN-03 | P1 | in test | Startpagina | Gebouwd in f66058e; de volledige browsertest volgt bij het samenvoegen |
| PLAN-04 | P1 | in test | ToeslagenRadar | Gebouwd en getest (zie RAD-punten). Volledige browsertest volgt; niet met echte bezoekers getest |
| PLAN-05 | P1 | in test | BriefBuddy | Gebouwd en getest (zie BRF-punten). Volledige browsertest volgt; het echte AI-model en echte foto’s zijn niet getest |
| PLAN-06a | P1 | in test | Mijn Buddy | Gebouwd en getest (zie BUD-punten); niet met echte bezoekers getest |
| PLAN-06b | P1 | in test | Helder | Gebouwd en getest (zie BUD-punten); niet met echte bezoekers getest |
| PLAN-08 | P1 | klaar | SEO en content | docs/optimalisatie/seo-controle.md: 0 bevindingen op 146 pagina’s en 41 doorverwijzingen |
| PLAN-10 | P1 | in test | Toegankelijkheid en vormgeving | Gebouwd en getest op de hoofdroutes (zie TOE-punten). Schermlezers en Safari op echte toestellen zijn niet getest |
| PLAN-11 | P1 | in test | Techniek en beveiliging | Gebouwd en getest (zie TEC-punten). De controle op de server volgt zodra het token van Supabase is vernieuwd |
| PLAN-12b | P1 | nog te doen | Eindrapport | Gepland; er loopt één onderdeel tegelijk omdat de credits te snel opgingen. Volgorde: 13 |
| PLAN-12c | P1 | klaar | Publicatie | De eigenaar gaf op 30-12-2026 toestemming om afgeronde en geteste delen zelf live te zetten; elk deel kreeg een herstelpunt. |
| RAD-04 | P1 | klaar | Checks: totaalbedrag | 34 situaties |
| RAD-05 | P1 | klaar | Rekenhulp: AOW | Situaties met 67, 69, 71 en 74 jaar |
| RAD-07 | P1 | klaar | Vier checks, één route | Schermafbeeldingen 390 en 1366 breed bekeken |
| RAD-08 | P1 | klaar | Radar: dubbele vragen | Browsertest van Snelcheck tot rekenhulp en terug |
| RAD-09 | P1 | klaar | Radar: eerste scherm | Browsertest meet de plek van het tweede antwoord |
| RAD-10 | P1 | klaar | Radar: uitslag per regeling | Vier aanvraagpagina’s en de gemeentezoeker geopend op 29 december 2026 |
| RAD-11 | P1 | klaar | Radar: onvolledige invoer | Test met leeg formulier en vier halve formulieren |
| RAD-12 | P1 | klaar | Radar: indicatie | Test zoekt in elke regel naar beloftes |
| RAD-13 | P1 | klaar | Radar: terugbetalen voorkomen | Drie situaties getest |
| RAD-14 | P1 | klaar | Radar: weggaan en terugkomen | Browsertest |
| RAD-15 | P1 | klaar | Radar: lijst op elk scherm | Schermafbeelding voor en na, en een test die de plek meet |
| RAD-17 | P1 | klaar | Rekenhulp toetsingsinkomen | Browsertest met nieuwe knop en oude link |
| REC-07 | P1 | klaar | Briefmaker, voorlopige aanslag | docs/optimalisatie/feiten-recht.md |
| REC-08 | P1 | klaar | Briefmaker, laatste dag | docs/optimalisatie/feiten-recht.md |
| REC-09 | P1 | klaar | Briefmaker, versturen | docs/optimalisatie/feiten-recht.md |
| REC-10 | P1 | klaar | BriefBuddy, eigen bijdrage | docs/optimalisatie/feiten-recht.md |
| REC-11 | P1 | klaar | Belastingdienst, betalen | docs/optimalisatie/feiten-recht.md |
| REC-12 | P1 | klaar | Incasso | docs/optimalisatie/feiten-recht.md |
| REC-13 | P1 | klaar | Gemeente | docs/optimalisatie/feiten-recht.md |
| REC-14 | P1 | klaar | Gemeente, energie | docs/optimalisatie/feiten-recht.md |
| REC-15 | P1 | klaar | Invorderingsrente | docs/optimalisatie/feiten-recht.md |
| REC-19 | P1 | klaar | Stem | 30-12-2026: alle 28 briefsoorten hebben op de live site een opname bij elke zin; drie bestanden opgevraagd, alle drie aanwezig. |
| SEO-01 | P1 | klaar | Doorverwijzingen | seo-controle: van 113 bevindingen naar 0 |
| SEO-02 | P1 | klaar | Titels en omschrijvingen | 146 van 146 pagina's |
| SEO-03 | P1 | klaar | Twee pagina's voor dezelfde zoekvraag | test "één hoofdpagina per zoekvraag" |
| SEO-04 | P1 | klaar | Hoofdpagina's en interne links | 0 bevindingen |
| SEO-05 | P1 | klaar | Toeslag over vorig jaar alsnog aanvragen | gecontroleerd bij Dienst Toeslagen op 30 december 2026: tot wanneer kan ik een toeslag aanvragen |
| SEO-06 | P1 | klaar | Overgang naar januari 2027 | gebouwd met TB_KLOK=2027-01-02: 0 bevindingen |
| SEO-07 | P1 | klaar | Betaaldata | seo-controle |
| SEO-08 | P1 | klaar | Nieuwsthema | test met vier koppen |
| SEO-09 | P1 | klaar | llms.txt | 78 pagina's in acht groepen |
| SEO-10 | P1 | klaar | Bron van de kinderbijslag | gelezen op 30 december 2026 |
| SEO-12 | P1 | klaar | Bewaking | 9 tests |
| SEO-14 | P1 | geblokkeerd | Kinderbijslag 2027 | op 30 december 2026 stonden er bij de SVB alleen bedragen van 2026 |
| TEC-01 | P1 | klaar | Invoer van bezoekers | De nieuwe browsertest faalt met de oude code en slaagt met de nieuwe |
| TEC-02 | P1 | klaar | Invoer van bezoekers | 7 van 7 |
| TEC-05 | P1 | klaar | Database | 77 van 77 databasetests; geen migratie nodig |
| TEC-06 | P1 | klaar | Edge Functions | Gelezen en lokaal getest; niet aangeroepen in productie |
| TEC-07 | P1 | klaar | Jaarcheck | KLOK |
| TEC-08 | P1 | klaar | Helder | 14 van 14 |
| TEC-09 | P1 | klaar | Codecontrole | 16 ongebruikte namen opgeruimd. ESLint eenmalig ernaast gedraaid, buiten de repository: geen onbekende namen |
| TEC-12 | P1 | klaar | Dependabot #11 (pglite) | 77 van 77. Na samenvoegen: npm ci in de hoofdmap |
| TEC-14 | P1 | klaar | Kwetsbare pakketten | found 0 vulnerabilities |
| TEC-15 | P1 | klaar | Geheimen | Geen sleutel en geen mailadres van een persoon gevonden |
| TEC-19 | P1 | klaar | Automatische tests | Proef met een tabblad dat echt vastloopt: één keer vast gaat door in een vers tabblad, altijd vast geeft een fout met pagina en maat. Elke test stopt na 7 minuten, de hele controle na 30. |
| TEC-20 | P1 | klaar | Rustig laden | Alle pagina’s op de telefoon en acht hulpmiddelen op de laptop onder 0,1; de test draait bij elke publicatie. |
| TOE-01 | P1 | klaar | Menu op de telefoon | Meting voor de wijziging: onderkant menu op 1.264 px bij schermhoogte 844. De test loopt nu alle links na. |
| TOE-02 | P1 | klaar | Menu op de telefoon | Test slaagt. |
| TOE-03 | P1 | klaar | Alle pagina's | Schermafbeelding voor en na, en de test. |
| TOE-04 | P1 | klaar | Alle pagina's | Test slaagt op 390 en 1366 px. |
| TOE-05 | P1 | klaar | Knop van Helder | Test slaagt; beelden voor-knop.jpg en na-knop.jpg bekeken. Tijdens het scrollen zelf kan hij kort ergens overheen gaan; na 0,12 seconde stilstand staat hij goed. Een randje van een kaart kan wel bedek |
| TOE-06 | P1 | klaar | Chat met Helder | Test slaagt; test/e2e/chat.e2e.js en helder.e2e.js ook. |
| TOE-07 | P1 | klaar | BriefBuddy: brief begrijpen | Test slaagt. |
| TOE-09 | P1 | klaar | Hoog contrast | Test in Chromium met nagebootste geforceerde kleuren op de Radar; niet in Windows zelf bekeken. |
| TOE-10 | P1 | klaar | Raakvlakken | Test op het beginscherm van elke route; uitslagen van Radar, BriefBuddy, Snelcheck, rekenhulp en de chat zijn los nagemeten. Uitzondering: het lipje van Helder is 34 px breed en 48 px hoog; de minimal |
| TOE-13 | P1 | klaar | Vergroten | Test slaagt met en zonder grote letters. Gemeten met een venster van 320 px, niet met de zoomfunctie van een browser. |
| TOE-14 | P1 | geblokkeerd | Handmatige toetsing | Hiervoor zijn echte toestellen en een mens nodig; die zijn hier niet. |

## 7. De batches

| Batch | Onderwerp | Klaar | Geblokkeerd | Uitgesteld | Nog te doen |
|---|---|---|---|---|---|
| 0 | Nulmeting en inventaris | 2 | 0 | 0 | 0 |
| 1 | Juistheid van bedragen en regels | 28 | 3 | 1 | 2 |
| 2 | Navigatie en juridische restpunten | 2 | 2 | 0 | 3 |
| 3 | Startpagina | 0 | 0 | 0 | 1 |
| 4 | ToeslagenRadar en de andere checks | 21 | 1 | 2 | 1 |
| 5 | BriefBuddy | 18 | 3 | 0 | 1 |
| 6 | Mijn Buddy en Helder | 12 | 0 | 2 | 5 |
| 7 | Vaste lasten, gemeente, zzp, ouders en zorg, hulpverleners | 13 | 2 | 4 | 1 |
| 8 | SEO en content | 16 | 2 | 2 | 0 |
| 9 | Conversie en meten | 1 | 1 | 0 | 0 |
| 10 | Toegankelijkheid en vormgeving | 13 | 2 | 2 | 1 |
| 11 | Techniek en beveiliging | 19 | 0 | 1 | 1 |
| 12 | Eindcontrole, rapport en publicatie | 1 | 0 | 0 | 2 |

## 8. Gewijzigde bestanden

De volledige lijst staat in de bijlage onderaan.

## 9. Testresultaten

| Test | Uitkomst |
|---|---|
| Gewone tests (rekenregels, teksten, links, codecontrole) | 727 geslaagd, 0 mislukt |
| Database, op een nagebootste database | 77 geslaagd, 0 mislukt |
| Browsertests, 37 bestanden | alle geslaagd op de eindstand; ze draaien opnieuw bij elke publicatie |
| Site met de klok op 2 en 20 januari 2027 | geslaagd |
| Vergelijkers van Daisycon, echte versie | 4 van 4 laden, binnen 1,5 seconde |
| Laden op een middelmatige telefoon (echte site, zes hoofdpagina's) | grootste onderdeel in beeld na 1,2 tot 1,6 seconde; 89 tot 180 kB |
| Verspringen tijdens het laden | was op zes pagina's storend (tot 0,52); nu overal onder 0,1, met een vaste test |

Twee dingen gingen onderweg mis. Een publicatie bleef op 30 december 45 minuten hangen op een vastgelopen testtabblad;
tests hebben nu een tijdslimiet. En het verspringen werd pas bij de eindcontrole gevonden, omdat geen test ernaar keek.

**Niet getest:** Safari en Firefox, echte telefoons, een schermlezer, echte brieven op de foto, het AI-model met de
nieuwe afscherming op de server, en echte bezoekers.

## 10. Belangrijkste open risico's

1. Mensen kunnen een indicatie als toezegging lezen. Er staat overal bij dat het een schatting is.
2. De fotolezer kan een echte brief verkeerd lezen. Bij twijfel neemt hij niets over.
3. Helder herkent vaste woorden en kan een noodzin missen. Bij twijfel zegt hij dat hij het niet weet.
4. Vier juridische punten konden niet bij de bron zelf worden gelezen. De tekst zegt daar ‘meestal’ en wijst naar de brief.
5. Bedragen van 2027 die nog niet officieel zijn, zoals de kinderbijslag, staan er nog met 2026 bij.

## 11. Instellingen in productie die aandacht vragen

| Wat | Gevolg | Wie |
|---|---|---|
| Toegangssleutel voor installaties op Supabase wordt geweigerd | De nieuwste afscherming van BriefBuddy staat al in de browser, maar nog niet op de server. Ook de bezoekcijfers per mail liggen stil | eigenaar |
| Advertenties: wacht op goedkeuring van Google | Nog geen inkomsten uit advertenties | Google |
| Partners voor zorgverzekering, laadpaal en verhuizen | Nog geen partnerlink bij deze onderwerpen | netwerken |
| Eigen veiligheidskoppen kunnen niet op GitHub Pages | De regels staan in de pagina zelf | geaccepteerd |

## 12. Functies, voor en na

29 functies in kaart, 29 behouden. Elke functie heeft minstens één automatische test. Zes zijn ook op de echte site
bekeken. Zie het [overzicht](TOESLAGBUDDY_FUNCTIONALITY_INVENTORY.md).

## 13. Beeld en geluid, voor en na

663 bestanden bij de start. Geen foto of video is verdwenen. Er kwamen 58 geluidsbestanden bij en drie opnames zijn vervangen, omdat
hun zin was verbeterd. Alle 28 briefsoorten hebben een ingesproken uitleg.

## 14. Adressen, voor en na

199 pagina's bij de start, 199 nu. Geen adres is vervallen en geen pagina is onvindbaar geworden. 41 oude adressen
verwijzen door.

## 15. Kritische eindbeoordeling

De cijfers zijn een eigen inschatting, geen meting bij bezoekers. ‘Voor’ staat er alleen als het toen is beoordeeld.

| Onderdeel | Voor | Nu | Waarom |
|---|---|---|---|
| Productstrategie | – | 7 | Twee heldere hoofdvragen en alles daaromheen is ondersteuning. Maar 29 functies is veel voor één site, en nog niet bewezen dat bezoekers de samenhang zien |
| Homepage | – | 8 | Doel, foto en de eerste vraag staan in het eerste scherm, op telefoon en laptop. Niet met echte mensen getest |
| Navigatie | – | 8 | Namen die een nieuwe bezoeker begrijpt, en brieven hebben een eigen ingang. De tweede balk loopt op kleine schermen buiten beeld |
| ToeslagenRadar | 7 | 8 | Eerste vraag direct in beeld, volledige uitslag, gelijk aan de rekenhulpen in 34 situaties |
| BriefBuddy | 6 | 8 | Meldt twijfel, juiste termijnen, en bereikbaar vanaf 53 van de 85 bekeken pagina's (was 22). Nog geen echte brief op een echte telefoon |
| Mijn Buddy | 6 | 7 | Doel meteen duidelijk en verbonden met de rest. Op de telefoon te lang, en de gegevens staan maar in één browser |
| Helder | 5 | 8 | Goede noodhulp, eerlijk bij twijfel, 157 van 160 vragen goed. Het blijft herkenning van vaste woorden |
| SEO | 7 | 7 | Technisch op orde: 0 bevindingen op 146 pagina's. De site is jong en heeft weinig links van anderen, dus hogere plekken zijn niet te beloven |
| Conversie | – | 6 | Elke route heeft een volgende stap en een meting. Er is nog geen bewijs dat het werkt |
| Privacy | 8 | 8 | Berekeningen en brieven blijven op het apparaat; AI alleen na toestemming. De server loopt nog één versie achter |
| Toegankelijkheid | 6 | 7 | Automatisch schoon en bruikbaar met het toetsenbord. Zonder test met een schermlezer is meer niet eerlijk |
| Technische kwaliteit | 8 | 8 | Ruim 800 tests en snel op de telefoon. Wel vonden we het verspringen en de hangende test pas laat |
| Commerciële potentie | – | 4 | De techniek om te verdienen staat er. Er zijn nog weinig goedgekeurde partners, advertenties wachten op Google, en bereik moet nog groeien |

**Wat het meeste oplevert vanaf nu** is geen nieuwe functie. Het is: meer bezoekers, goedgekeurde partners en vijf mensen
die de site gebruiken terwijl iemand meekijkt.


## Bijlage: alle gewijzigde bestanden (270)

Ten opzichte van commit `4b3eec1` van 29 december 2026. A = nieuw, M = gewijzigd, D = weg.

<details><summary>Toon de lijst</summary>

```
M  .github/workflows/foto-maken.yml
M  .github/workflows/instagram.yml
M  .github/workflows/jaarcheck.yml
M  .github/workflows/pages.yml
M  build.js
M  data/agents/functies.json
M  data/foto-opdrachten.json
M  data/monitor.json
M  data/nieuws.json
M  data/partners/daisycon.token.enc
A  data/video/stem/brief-036bc9fed3.json
A  data/video/stem/brief-036bc9fed3.mp3
A  data/video/stem/brief-068a221893.json
A  data/video/stem/brief-068a221893.mp3
A  data/video/stem/brief-14116b76ef.json
A  data/video/stem/brief-14116b76ef.mp3
A  data/video/stem/brief-1b849af062.json
A  data/video/stem/brief-1b849af062.mp3
A  data/video/stem/brief-1c775d597a.json
A  data/video/stem/brief-1c775d597a.mp3
A  data/video/stem/brief-257afa2b64.json
A  data/video/stem/brief-257afa2b64.mp3
A  data/video/stem/brief-29e737dea2.json
A  data/video/stem/brief-29e737dea2.mp3
A  data/video/stem/brief-2c19251d41.json
A  data/video/stem/brief-2c19251d41.mp3
A  data/video/stem/brief-2d1ece0361.json
A  data/video/stem/brief-2d1ece0361.mp3
A  data/video/stem/brief-2f502306d7.json
A  data/video/stem/brief-2f502306d7.mp3
A  data/video/stem/brief-42589ae78c.json
A  data/video/stem/brief-42589ae78c.mp3
A  data/video/stem/brief-47e3dd9bfc.json
A  data/video/stem/brief-47e3dd9bfc.mp3
A  data/video/stem/brief-5931c29f8d.json
A  data/video/stem/brief-5931c29f8d.mp3
A  data/video/stem/brief-5a316ee8b3.json
A  data/video/stem/brief-5a316ee8b3.mp3
A  data/video/stem/brief-6323660a06.json
A  data/video/stem/brief-6323660a06.mp3
A  data/video/stem/brief-6f862b273e.json
A  data/video/stem/brief-6f862b273e.mp3
A  data/video/stem/brief-757920667a.json
A  data/video/stem/brief-757920667a.mp3
A  data/video/stem/brief-79a5bddf9f.json
A  data/video/stem/brief-79a5bddf9f.mp3
A  data/video/stem/brief-85b462b899.json
A  data/video/stem/brief-85b462b899.mp3
A  data/video/stem/brief-8a8c5076ba.json
A  data/video/stem/brief-8a8c5076ba.mp3
A  data/video/stem/brief-aa1ac253fc.json
A  data/video/stem/brief-aa1ac253fc.mp3
A  data/video/stem/brief-aa83726d2c.json
A  data/video/stem/brief-aa83726d2c.mp3
A  data/video/stem/brief-c1a940f29e.json
A  data/video/stem/brief-c1a940f29e.mp3
A  data/video/stem/brief-c5621d576f.json
A  data/video/stem/brief-c5621d576f.mp3
A  data/video/stem/brief-dd0f6988c3.json
A  data/video/stem/brief-dd0f6988c3.mp3
A  data/video/stem/brief-e8b8b6d731.json
A  data/video/stem/brief-e8b8b6d731.mp3
A  data/video/stem/brief-eee78b72f0.json
A  data/video/stem/brief-eee78b72f0.mp3
A  data/video/stem/brief-f488083a52.json
A  data/video/stem/brief-f488083a52.mp3
A  data/video/stem/brief-f807c6af7c.json
A  data/video/stem/brief-f807c6af7c.mp3
A  docs/TOESLAGBUDDY_ARCHITECTURE.md
A  docs/TOESLAGBUDDY_ASSET_INVENTORY.md
A  docs/TOESLAGBUDDY_BACKLOG.md
A  docs/TOESLAGBUDDY_CHANGELOG.md
A  docs/TOESLAGBUDDY_FUNCTIONALITY_INVENTORY.md
A  docs/TOESLAGBUDDY_MEETPLAN.md
A  docs/TOESLAGBUDDY_RISKREGISTER.md
A  docs/TOESLAGBUDDY_TESTREPORT.md
M  docs/briefbuddy.md
A  docs/optimalisatie/aanvullend.json
A  docs/optimalisatie/briefbuddy.json
A  docs/optimalisatie/buddy.json
A  docs/optimalisatie/eerder.json
A  docs/optimalisatie/feiten-recht.md
A  docs/optimalisatie/feiten-toeslagen.md
A  docs/optimalisatie/inhoud.json
A  docs/optimalisatie/nulmeting.json
A  docs/optimalisatie/plan.json
A  docs/optimalisatie/radar.json
A  docs/optimalisatie/recht.json
A  docs/optimalisatie/seo-controle.md
A  docs/optimalisatie/seo.json
A  docs/optimalisatie/techniek.json
A  docs/optimalisatie/toegankelijk.json
M  docs/toeslagenradar.md
M  package-lock.json
M  package.json
M  public/js/app.js
M  public/js/brief-ai-app.js
M  public/js/brief-maken.js
M  public/js/brief-uitleggen.js
A  public/js/buddy-opslag.js
M  public/js/chat.js
M  public/js/familie-rekenhulp.js
M  public/js/formulier.js
M  public/js/gids-ui.js
M  public/js/helder.js
M  public/js/hulp-gedeeld.js
M  public/js/kansen-app.js
M  public/js/kluis-app.js
M  public/js/mijn-buddy.js
M  public/js/partnerkaart.js
M  public/js/persona.js
M  public/js/radar-app.js
M  public/js/site.js
M  public/js/snelcheck.js
M  public/js/teller.js
M  public/js/vergelijker-venster.js
M  public/js/vergelijker.js
M  public/js/widget-kinderopvang.js
M  public/js/zzp-dashboard.js
A  public/stem/0a36910712fe.mp3
A  public/stem/2481fe00b3d8.mp3
A  public/stem/2e09aa5a68a0.mp3
A  public/stem/2f494d64109a.mp3
A  public/stem/367ed1f97f88.mp3
A  public/stem/410967eed376.mp3
A  public/stem/43b23f483930.mp3
A  public/stem/44bcf0d78945.mp3
A  public/stem/5b50e99786f6.mp3
A  public/stem/5f849d943f19.mp3
D  public/stem/6bc0a6e12208.mp3
D  public/stem/6d338a477a05.mp3
A  public/stem/6fa4e87317ad.mp3
A  public/stem/758794890673.mp3
A  public/stem/7a901ab51951.mp3
A  public/stem/83ed662db64c.mp3
A  public/stem/8dd607aa2334.mp3
D  public/stem/a2281e4bb5ba.mp3
A  public/stem/a3b4a649d915.mp3
A  public/stem/b1b011ce4114.mp3
A  public/stem/ba606dbfc251.mp3
A  public/stem/c6a058bb028b.mp3
A  public/stem/c8063ab0b0c8.mp3
A  public/stem/cfb4493d3491.mp3
A  public/stem/de6dcedc486a.mp3
A  public/stem/e21111c67adf.mp3
A  public/stem/e515db9bfdc4.mp3
A  public/stem/e7e1d77ba524.mp3
A  public/stem/ee47090b4edd.mp3
A  public/stem/f657a0d1385e.mp3
A  public/stem/fade6879440e.mp3
A  public/stem/fddc8f1ff97a.mp3
M  public/stem/opnames.json
A  scripts/backlog.js
A  scripts/functies.js
A  scripts/inventaris.js
A  scripts/lint.js
A  scripts/nulmeting.js
A  scripts/seo-controle.js
A  scripts/seo-extern.js
M  site.config.js
A  src/calc/aanvraag.js
M  src/calc/brief-ai.js
M  src/calc/briefbuddy.js
M  src/calc/brieflezer.js
M  src/calc/brieven.js
M  src/calc/buddy.js
M  src/calc/helder-gids.js
A  src/calc/helder-nood.js
M  src/calc/nieuwsthemas.js
M  src/calc/params.js
M  src/calc/pro.js
A  src/calc/radar-route.js
M  src/calc/radar.js
M  src/calc/samen.js
M  src/calc/snelcheck-motor.js
M  src/calc/terugbetalen.js
M  src/calc/toeslagen.js
M  src/calc/validatie.js
M  src/calc/vraagbaak.js
M  src/calc/zzp.js
M  src/deals/deals-weergave.js
M  src/deals/grafiek.js
M  src/deals/vluchten.js
M  src/i18n/en.js
M  src/i18n/nl.js
M  src/site/beelden.js
M  src/site/belasting-pages.js
M  src/site/brief-soorten.js
M  src/site/briefbuddy-blok.js
A  src/site/css/beoordelingen.css
A  src/site/css/buddy.css
M  src/site/css/familie.css
A  src/site/css/hulpverleners.css
A  src/site/css/organisaties.css
A  src/site/css/radar.css
A  src/site/css/thuis.css
A  src/site/css/vergelijker-blok.css
A  src/site/css/verhuizen.css
M  src/site/familie-pages.js
M  src/site/fotos.js
M  src/site/gemeente-pages.js
M  src/site/hulpmiddelen.js
M  src/site/hulpverleners.js
M  src/site/juridisch.js
M  src/site/kansen-pages.js
M  src/site/layout.js
M  src/site/moment-pages.js
A  src/site/naar-brief.js
M  src/site/onbenut-pages.js
M  src/site/ontwerp.css
M  src/site/organisaties.js
A  src/site/overstap.js
M  src/site/pages-en.js
M  src/site/pages.js
M  src/site/radar-pages.js
M  src/site/seizoen.js
M  src/site/stappen.js
M  src/site/styles.css
M  src/site/tabellen.js
M  src/site/thuis.js
M  src/site/vergelijkers.js
M  src/site/vindbaar.js
M  src/site/vraagbaak-index.js
M  supabase/functions/brief-ai/brief-ai.js
A  test/backlog.test.js
M  test/beelden.test.js
A  test/behoud.test.js
M  test/brief-ai.test.js
M  test/briefbuddy-site.test.js
M  test/briefbuddy.test.js
M  test/brieflezer.test.js
M  test/buddy.test.js
M  test/db/rechten.test.js
M  test/e2e/apparaten.e2e.js
M  test/e2e/brief-foto.e2e.js
M  test/e2e/brief-maken.e2e.js
M  test/e2e/brief-uitleggen.e2e.js
M  test/e2e/familie.e2e.js
M  test/e2e/helder.e2e.js
A  test/e2e/huurtoeslag-vermogen.e2e.js
A  test/e2e/invoer-veilig.e2e.js
A  test/e2e/mijn-buddy.e2e.js
M  test/e2e/radar.e2e.js
A  test/e2e/rustig.e2e.js
M  test/e2e/site.e2e.js
A  test/e2e/toegankelijk.e2e.js
M  test/e2e/vergelijkers.e2e.js
M  test/familie-checklist.test.js
A  test/feiten-toeslagen.test.js
A  test/fixtures/helder-nood.js
M  test/fixtures/helder-vragen.js
A  test/fixtures/officieel/heffingskortingen-2027.json
A  test/heffingskortingen-2027.test.js
M  test/helder-gids.test.js
A  test/helder-nood.test.js
M  test/hulpmiddelen.test.js
M  test/i18n.test.js
A  test/lint.test.js
A  test/meetplan.test.js
A  test/naar-brief.test.js
A  test/overstap.test.js
M  test/partnerkaart.test.js
M  test/pro-zzp.test.js
A  test/radar-matrix.test.js
M  test/radar.test.js
A  test/recht.test.js
M  test/seizoen.test.js
A  test/seo-regels.test.js
M  test/vindbaar.test.js
M  test/vraagbaak.test.js
```

</details>
