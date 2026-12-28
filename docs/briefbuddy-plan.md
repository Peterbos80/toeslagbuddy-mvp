# BriefBuddy: onderzoek en verbeterplan (27 december 2026)

Opdracht van de eigenaar: maak van BriefBuddy een onderscheidende, laagdrempelige dienst die geld kan opleveren.
Belofte: **"Van een ingewikkelde brief naar een begrijpelijke volgende stap."**
Werkafspraak: eerst dit onderzoek en de volgorde, dan pas grote wijzigingen. Hoe BriefBuddy technisch werkt, staat in [briefbuddy.md](briefbuddy.md).

## 1. Wat er is

A = staat in de code, B = getest, C = gekoppeld aan een externe dienst, D = staat live, E = bestaat nog niet.

| Onderdeel | Status | Bewijs of opmerking |
|---|---|---|
| Brief begrijpen: 13 afzenders, 31 soorten brieven | A B D | `test/brieflezer.test.js`, `test/e2e/brief-uitleggen.e2e.js` |
| Uiterste datum uitrekenen en in de agenda zetten | A B D | bezwaar: 6 weken; betalen: datum in de brief |
| Antwoord maken: 15 ontvangers | A B D | klopt niet, betalingsregeling, schuldhulp, te laat beslissen |
| Eigen verhaal netjes opschrijven met AI | A B C D | Cloudflare; laatste proef: hoofdmodel 12 van 12, reserve 9 van 12 (liet een feit weg, verzon niets) |
| Persoonsgegevens afschermen vóór versturen | A B D | op het apparaat, en de server weigert nog een keer |
| Verzonnen feiten tegenhouden | A B D | bedragen, datums, namen en juridische termen moeten in het eigen verhaal staan |
| Opdracht in een verhaal verandert de taak niet (prompt injection) | A B D | `test/brief-ai.test.js` |
| Herinnering per e-mail | A B C D | dubbele bevestiging; het adres staat alleen bij Brevo |
| Beoordeling vragen | A B D | stond alleen bij brieven aan Dienst Toeslagen; nu bij elke brief |
| Meten waar mensen afhaken | A B | nieuw, met vaste namen; nooit wat iemand typt |
| Foto van een brief lezen op de telefoon | E | haalbaar gebleken, zie hoofdstuk 5 |
| Beginnen vanuit je situatie ("ik wil meer tijd") | E | nu begin je met plakken of met een afzender |
| "Ik wil meer tijd" en "ik wil mijn situatie uitleggen" bij andere ontvangers dan Toeslagen | E | |
| Uitleg beluisteren met een echte stem | E | gebouwd 28-12 met de vaste stem ([ontwerp.md](ontwerp.md), regel 13) |

### Wat er niet goed ging

1. **Papier is het grootste obstakel.** De meeste brieven komen op papier. Nu moet iemand zelf met de camera tekst kopiëren en plakken.
2. **Het begin vraagt kennis.** "Van wie is je brief?" is lastig als je de brief niet begrijpt.
3. **De pagina's zijn lang op een telefoon:** 10.000 tot 11.600 beeldpunten, met tot 1.100 woorden. Het eerste invoerveld staat 750 tot 820 beeldpunten naar beneden.
4. **Een incassobureau dat dreigt met een deurwaarder werd gezien als deurwaarder.** Hersteld op 27-12.
5. **"Betaal binnen 14 dagen" gaf geen datum.** Hersteld op 27-12: we tellen vanaf de briefdatum, dan ben je zeker op tijd.
6. **De vraag of iemand wil betalen staat direct onder het invulveld**, nog vóór de uitleg. Dat kost vertrouwen.

## 2. Vergelijking

Bron: zoekresultaten en eigen teksten van de aanbieders (27-12-2026). De winkelpagina's konden we niet zelf openen; controleer prijzen opnieuw voordat je ze ergens gebruikt.

| Aanbieder | Brief uitleggen | Antwoord maken | Datum bewaken | Waar gaat de brief heen? | Prijs |
|---|---|---|---|---|---|
| [Lees Simpel](https://www.leessimpel.nl/) (stichting) | foto, samenvatting in eenvoudige taal, voorlezen, 5 talen | nee | niet gevonden | naar een server | gratis |
| [BriefKlar](https://play.google.com/store/apps/details?id=com.briefklar.app) | foto, uitleg, waarschuwing voor fraude | ja | herinnering | servers in Europa | 3 per maand gratis, daarna € 4,99 per maand |
| [Letrin](https://play.google.com/store/apps/details?id=com.letrin.app) | foto, uitleg in het Engels en 18 andere talen | alleen betaald | agenda, alleen betaald | foto blijft op de telefoon, tekst zonder persoonsgegevens gaat weg | 3 keer gratis |
| [Het Juridisch Loket](https://www.juridischloket.nl/voorbeeldbrieven/voorbeeld-bezwaarschrift/) | nee | voorbeeldbrieven | uitleg over de termijn | nergens heen | gratis |
| [Rocket Lawyer](https://www.rocketlawyer.com/nl/nl/particulier/bezwaar-en-beroep/document/bezwaarschrift) | nee | invulformulier | nee | naar een server | "gratis"; voorwaarden niet gecontroleerd |
| **BriefBuddy** | plakken, uitleg per soort brief | ja, met vaste gecontroleerde regels | agenda en e-mail | **de brief gaat nergens heen** | gratis |

**Waar we van winnen:** niemand anders in dit rijtje heeft uitleg, antwoord, datum en een bronvermelding per soort brief in één gratis route, terwijl de brief op het apparaat blijft.
**Waar we van verliezen:** foto maken, andere talen en voorlezen.

Ook van belang: [gemeenten krijgen steeds meer bezwaren die met AI zijn geschreven](https://www.binnenlandsbestuur.nl/digitaal/ai-bezwaarschriften-bezorgen-gemeenten-extra-werk) en zijn er meer tijd aan kwijt. Korte brieven met alleen echte feiten zijn dus ook voor de ontvanger beter.
Dat is precies wat onze controle afdwingt, en het is een argument richting gemeenten en hulporganisaties.

## 3. Strategie

- **Eerste doelgroep:** mensen met een brief over geld waar een datum op staat (Toeslagen, Belastingdienst, CJIB, gemeente, incasso). Daar is de nood het hoogst en onze kennis het best.
- **Tweede doelgroep:** wie een ander helpt: familie, vrijwilligers, bibliotheek, sociaal raadslieden.
- **Omvang van de behoefte:** [Stichting Lezen en Schrijven](https://www.lezenenschrijven.nl/) rekent met 3 miljoen laaggeletterden van 16 tot en met 75 jaar; andere bronnen noemen 2,5 tot [3,3 miljoen](https://www.binnenlandsbestuur.nl/digitaal/stop-met-digitale-brieven). Hoeveel daarvan een hulpmiddel zoeken, is niet bekend. Dat meten we.
- **Eén zin die ons onderscheidt:** "Je snapt je brief, je weet wat je moet doen en je antwoord ligt klaar. Je brief blijft bij jou."

### Niet bouwen

Eigen app in de winkels, account met brievenarchief op een server, AI die vrij uitlegt wat een brief betekent, brieven automatisch versturen, betaalde AI-credits.
Dat kost geld of vertrouwen, of het geeft juridisch risico, en niets laat zien dat bezoekers het missen.

## 4. Nieuwe route en pagina

```
Heb je een lastige brief?
[ Maak een foto ]   [ Plak de tekst ]   Ik heb geen brief bij de hand

Wat wil je?
( Ik begrijp hem niet )  ( Ik ben het er niet mee eens )  ( Ik kan niet betalen )
( Ik wil meer tijd )     ( Ik wil mijn situatie uitleggen )

→ Dit staat er   → Dit moet je doen, vóór 23 januari   → Je antwoord   → In je agenda of herinnering
```

- De foto of tekst en de vijf keuzes staan in het eerste scherm. De rest van de pagina blijft bestaan, maar staat ingeklapt.
- Eén vraag per scherm, woorden op taalniveau B1, elke uitleg te beluisteren.
- Onderaan pas: beoordeling, en daarna de vraag of iemand voor extra's zou betalen.

## 5. Volgorde

Score 1 (laag) tot 5 (hoog). Werk = 5 is weinig werk. Risico = 5 is weinig risico.

| Nr. | Verbetering | Gebruiker | Geld | Werk | Risico | Onderhoud | Totaal |
|---|---|---|---|---|---|---|---|
| 1 | Beginnen vanuit je situatie, met vijf keuzes | 5 | 4 | 4 | 5 | 5 | **23** |
| 2 | Foto lezen op je eigen telefoon | 5 | 5 | 3 | 4 | 4 | **21** |
| 3 | "Meer tijd" en "mijn situatie uitleggen" voor alle ontvangers | 4 | 3 | 4 | 4 | 5 | **20** |
| 4 | Kortere pagina's op de telefoon; de betaalvraag naar onderen | 4 | 3 | 4 | 5 | 5 | **21** |
| 5 | Uitleg van brieven beluisteren met de echte stem (gebouwd 28-12 voor alle 31) | 4 | 3 | 3 | 5 | 4 | **19** |
| 6 | Vijf pagina's voor vaak gezochte brieven, elk met officiële bron | 3 | 5 | 3 | 4 | 3 | **18** |
| 7 | Tegenstrijdige bedragen of datums in een verhaal melden (gebouwd 27-12: `src/calc/verhaal-check.js`, stelt alleen een vraag) | 3 | 2 | 4 | 4 | 5 | **18** |
| 8 | Blad voor hulpverleners: de uitleg op één A4 (gebouwd 27-12; de brief zelf blijft een los blad, want die gaat naar de afzender) | 3 | 4 | 3 | 5 | 4 | **19** |

Uitvoering: 1 en 4 samen (dezelfde pagina), dan 2, 3, 5, 8, 6, 7.

### Foto lezen: haalbaarheidsproef

Drie verzonnen brieven, elk als scan en als schuine, licht onscherpe nagebootste foto, gelezen met Tesseract.js (open, Apache 2.0), volledig op het apparaat:
afzender, briefdatum, alle bedragen en alle kenmerken waren in 6 van de 6 gevallen goed. Er moet eenmalig ongeveer 5 MB worden geladen, alleen na een tik op de knop.
Tweede proef op 27 december met twintig nagemaakte foto's van vijf brieven, met schaduw, scheve hoek, ruis en vouwen:

| Foto | Goed gelezen | Zekerheid |
|---|---|---|
| Goed licht | 5 van 5 | 93-94 |
| Gewoon: scheef, schaduw | 5 van 5 | 79-88 |
| Twee keer gevouwen, scheef, schaduw | 5 van 5 | 62-76 |
| Donker, wazig, erg scheef | 0 van 5: datum of bedrag fout | 27-43 |

Daarom ligt de grens op 60: daaronder nemen we niets over. Op een nagebootste trage telefoon duurde lezen ongeveer 5 seconden, zonder het laden.
We zetten het live omdat het bij twijfel niets invult en altijd vraagt om datum en bedragen te vergelijken. Nog niet bewezen: echte brieven op echte telefoons. We volgen `briefbuddy-foto-gelezen`, `-onscherp` en `-fout`; lukt minder dan de helft, dan gaan de knoppen eraf tot het beter is.

## 6. Bezoekers

- **Zoeken:** brieven hebben eigen zoekwoorden per afzender ("aanmaning CJIB", "brief deurwaarder wat nu", "bezwaar WOZ voorbeeld"). Eén goede pagina per soort brief, met de echte regels, de datum en de knop. We beginnen met vijf en gaan door op cijfers uit Search Console.
- **Delen:** uitleg van een veelvoorkomende brief als Facebook-bericht (voorschotbrieven in december, definitieve berekeningen, WOZ in februari, jaarafrekening).
- **Verwijzen:** bibliotheken en sociaal raadslieden mogen het gratis blad gebruiken. Geen ongevraagde mails in bulk.

## 7. Geld

BriefBuddy blijft gratis. Er zijn vier routes, van snel naar langzaam:

1. **Passende partnerlink na de uitleg,** altijd gelabeld: na een energiejaarafrekening naar energie vergelijken (goedgekeurd), na een nieuwe zorgpolis naar zorgverzekering (wacht op goedkeuring). Nooit bij schulden, aanmaningen, incasso of deurwaarders.
2. **Advertenties** op de tekstpagina's per brief als AdSense goedkeurt, nooit naast het invulveld.
3. **Betaalbereidheid** meten met de vraag die er al staat. Er wordt niets verkocht.
4. **Versie in eigen huisstijl** voor organisaties, pas na drie serieuze aanvragen en met akkoord van de eigenaar.

We noemen hier geen verwachte omzet: er is nog geen enkele verkoop of klik die een schatting onderbouwt.

## 8. Meten

Alle namen zijn vast; inhoud van een brief wordt nooit gemeten.

| Stap | Teller | Eerste doel (4 weken) |
|---|---|---|
| Brief uitgelegd | `briefbuddy-<afzender>-<soort>` | 20% van de bezoekers van de pagina |
| Foto gelezen, onscherp of mislukt | `briefbuddy-foto-gelezen`, `-onscherp`, `-fout` | gelezen boven 70% |
| Gekozen situatie | `briefbuddy-doel-<begrijpen, klopt, betalen, tijd of situatie>` | zien wat mensen het meest nodig hebben |
| Doorgegaan naar antwoord | `briefbuddy-stap-naar-antwoord` | meten, dan doel kiezen |
| Afzender, vraag, invullen | `briefbuddy-stap-afzender`, `-vraag`, `-invullen` | zien waar mensen stoppen |
| Brief gemaakt | `brief-gemaakt` | 15% van de bezoekers van de pagina |
| In de agenda, naar de officiële site | `briefbuddy-stap-agenda`, `-officieel` | meten |
| AI gebruikt, afgekeurd, teruggezet | `briefbuddy-ai-*` | afgekeurd onder 15% |
| Tevreden | beoordeling | gemiddeld 4 of hoger bij minstens 20 beoordelingen |

De agents lezen deze tellers en zetten een verbetering op het bord als een functie onder de drempel blijft. Publiceren gebeurt alleen na alle tests.

## 9. Risico's en privacy

| Risico | Maatregel | Status |
|---|---|---|
| Brief of BSN lekt | brief blijft op het apparaat; alleen het eigen verhaal kan weg, na toestemming en afgeschermd | getest |
| AI verzint iets | controle op server en in de browser; anders blijft de eigen tekst staan | getest |
| AI laat iets weg | getallen die ontbreken, worden gemeld; een weggelaten gebeurtenis niet | deels; bezoeker leest na |
| Verkeerde datum | bij twijfel geen datum, maar vragen om te kijken | getest |
| Foto wordt verkeerd gelezen | bezoeker ziet de gelezen tekst en controleert datum en bedrag | voorgesteld |
| Bezoeker denkt dat dit juridisch advies is | staat bij elke uitkomst, met gratis hulp in de buurt | live |
| Gevoelige gegevens naar adverteerders | geen inhoud in tellers, geen advertenties naast het invulveld | live |
| Gratis ruimte van het AI-model is op | melding; alles werkt door zonder AI | getest |

## 10. Stand

| | |
|---|---|
| **Gerealiseerd en getest op 27-12** | incasso en deurwaarder uit elkaar gehouden, "binnen 14 dagen" wordt een datum, beoordeling bij elke brief, tellers per stap |
| **Voorgesteld** | de acht punten uit hoofdstuk 5 |
| **Niet uitgevoerd** | foto lezen met echte foto's, onderzoek met echte gebruikers, controle van de prijzen van anderen op hun eigen pagina |
