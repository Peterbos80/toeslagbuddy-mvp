# Beeldstrategie: beeld dat iemand helpt beginnen

Opgesteld 27 december 2026. Uitgangspunt: een foto of plaatje is er om de juiste persoon te bereiken en één stap verder te brengen. Heeft een beeld geen doelgroep, vraag en vervolgstap, dan komt het er niet.

Woorden in dit stuk: **aanname** (nog niet gemeten), **verwacht** (berekend uit aannames), **getest** (werkt technisch), **bewezen** (gemeten bij bezoekers). Op 27 december is nog niets bewezen: het meten begint bij publicatie.

## 1. Wat er was (audit van 154 pagina's)

| Onderdeel | Gevonden | Gevolg |
|---|---|---|
| Beeld in de tekst van pagina's | 124 pagina's hadden alleen het icoontje van Helder, 28 helemaal niets | Niets te vinden voor Google Afbeeldingen, geen herkenning |
| Foto's van mensen | Geen | Bezoekers zien niet dat een pagina over hen gaat |
| Deelplaatjes (og) | Ongeveer 150, één per pagina, alleen tekst en bijna gelijk | Netjes, maar vallen niet op in WhatsApp of op Facebook. Google raadt af om plaatjes met veel tekst als voorkeursbeeld te geven |
| Grote voorbeelden in Google | Niet aangezet | Google mocht alleen een klein plaatje tonen |
| Voorkeursbeeld voor Google | Niet opgegeven | Google koos zelf, of koos niets |
| Uitlegvideo's | 7, met beelden van Pixabay | Blijven, ze werken |
| Sociale kanalen | Planning en plaatjes worden gemaakt, plaatsen staat in proefmodus | Sleutels van Meta ontbreken |
| Meten per beeld | Niet | We wisten niet welk beeld iets doet |

## 2. Wat we gebruiken en wat ontbreekt

| Koppeling | Status | Gratis |
|---|---|---|
| Eigen rekenregels als bron voor bedragen in plaatjes | Werkt | Ja |
| Eigen teller en overzicht in Beheer | Werkt, telt nu ook per beeld | Ja |
| GitHub Actions: plaatjes tekenen en foto's maken | Werkt | Ja, de repository is openbaar |
| Open beeldmodel Z-Image-Turbo (Apache 2.0, nagekeken in de log van `foto-maken.yml`) | Werkt op de gratis computers van GitHub, ongeveer een uur tot vijf kwartier per foto, 16 tegelijk | Ja |
| Pixabay | Sleutel aanwezig, 235 foto's bekeken, niets gekozen (zie 5) | Ja |
| Pexels | Geen sleutel | Ja, account nodig. Niet nodig zolang eigen foto's voldoen |
| Facebook | Werkt sinds 27 december: IFTTT plaatst elk bericht uit `/social/facebook.xml` met foto | Ja, tot ongeveer 16 berichten per maand |
| Instagram | Ontbreekt nog: account en koppeling | Ja |
| Pinterest | Feed klaar sinds 27 december (`/social/pinterest.xml`); account en domein claimen ontbreken nog | Ja |
| Google Search Console-cijfers | Gekoppeld op 27 december, nog geen cijfers | Ja. Daarmee zien we straks vertoningen in Google Afbeeldingen en Discover |

## 3. Doelgroepen, in volgorde van kans

Score van 1 tot 5. Alles is een aanname tot de teller genoeg heeft geteld.

| Doelgroep | Bereik | Past bij onze hulp | Omzetkans | Totaal | Herkent zich in | Vraag die speelt |
|---|---|---|---|---|---|---|
| Gezinnen met kinderen | 5 | 5 | 4 | 14 | Samen aan de keukentafel met brieven en laptop | Krijgen we alles waar we recht op hebben? |
| Huurders en alleenstaanden | 5 | 5 | 4 | 14 | Thuis op de bank, brief bij het raam | Hoeveel huur krijg ik terug? Wat staat er in deze brief? |
| Werkenden met wisselend inkomen | 4 | 5 | 4 | 13 | Pauze op het werk, loonstrook na de dienst | Klopt mijn bedrag nog? |
| Alleenstaande ouders | 3 | 5 | 4 | 12 | Kind naast je, telefoon in de hand | Wat krijg ik als ik er alleen voor sta? |
| Jongeren en starters | 4 | 4 | 3 | 11 | Verhuisdozen, eerste kamer | Wat verandert er als we samenwonen? |
| Ouderen met AOW | 3 | 4 | 2 | 9 | Samen aan tafel met een tablet | Missen we nog iets? |

## 4. Drie concepten, niet meer

1. **Herken je dit?** Foto's van gewone situaties thuis en op het werk, met één vraag en één knop. Op de startpagina en op de pagina voor die situatie.
2. **Het antwoord in één plaatje.** Bedragen per inkomen, betaaldagen, voorbeelden per gezin. Gemaakt uit onze rekenregels, dus altijd juist. Voor Google Afbeeldingen, WhatsApp en websites van organisaties.
3. **Feit om door te sturen.** Eén op de acht mensen mist zorgtoeslag. Officieel cijfer met bron, zonder angst of schaamte.

| Concept | Bereik | Zoekvraag | Klik | Omzet | Werk | Onderhoud | Keuze |
|---|---|---|---|---|---|---|---|
| Herken je dit? | 4 | 3 | 5 | 4 | Eenmalig | Laag | 1 |
| Antwoord in één plaatje | 4 | 5 | 3 | 3 | Eenmalig | Geen, ververst zichzelf | 2 |
| Feit om door te sturen | 3 | 2 | 3 | 2 | Klein | Eén keer per jaar | 3 |
| Getekende huizen of figuren | 2 | 1 | 2 | 1 | Groot | Hoog | Niet, op verzoek van de eigenaar |

## 5. Waarom eigen foto's en geen fotobank

- **Inhoud.** 235 foto's van Pixabay bekeken op 30 zoekvragen. Vooral kantoren, munten, poserende modellen en buitenlandse bonnen. Geen enkele met een Nederlands huis en een situatie van onze doelgroep.
- **Rechten.** Fotobanken geven geen garantie dat herkenbare mensen toestemming gaven. Een echt gezicht naast "kun je je rekening niet betalen?" zet iemand neer als arm. Dat willen we niet.
- **Keuze.** Foto's gemaakt met een open AI-model. Deze mensen bestaan niet. Dat staat in kleine letters in de disclaimer, in het colofon en in de gegevens voor zoekmachines, en op verzoek van de eigenaar (27 december) niet bij de foto zelf. **Open punt:** de Europese AI-wet vraagt bij een "deepfake" een duidelijk label op de plek waar iemand het beeld ziet. De wet noemt dat beeld dat op bestaande personen lijkt. Of een verzonnen gezicht daaronder valt, konden we niet bevestigen. Geldt de regel wel, dan is een vermelding in de disclaimer niet genoeg. De tekst van de Commissie staat in EUR-Lex, C/2026/6005.

### Andere gratis bronnen (uitgezocht 27 december)
Uit zoekresultaten, dus de voorwaarden eerst op de site zelf nalezen voordat we er iets van gebruiken.

| Bron | Soort | Oordeel |
|---|---|---|
| StockCake, Lummi | Kant-en-klare AI-foto's | Reserve als eigen foto's niet goed genoeg zijn. Ook dan in de disclaimer vermelden |
| Gemini van Google, Adobe Firefly | Zelf maken met een beschrijving, beperkt per dag | Handwerk. De eigenaar kan foto's in de chat aanleveren |
| Bing Image Creator | Zelf maken | Niet: onduidelijk of zakelijk gebruik mag |
| Centre for Ageing Better | Echte ouderen, CC0 | Reserve voor ouderen, wel Brits |
| Vecteezy | Echte mensen, bron noemen verplicht | Alleen met toestemming van de mensen op de foto |
| Pexels, Burst | Echte mensen | Alleen zonder herkenbare gezichten |
| Unsplash | Echte mensen | Niet voor mensen: de voorwaarden geven geen recht op herkenbare gezichten |

### Stijl
Gewone Nederlandse huizen, daglicht, gewone kleren, echte aandacht voor elkaar. Niemand kijkt in de camera. Rust, geen wanhoop en geen overdreven lach. Geen leesbare tekst op papier of schermen.

### Keuring vóór plaatsing
Elke foto wordt op volledige grootte bekeken. Afkeuren bij: rare handen of vingers, onleesbare letters, buitenlandse stopcontacten of borden, gezichten die te glad zijn, iemand die er zielig bij zit, of een cliché. Pas na goedkeuring krijgt de opdracht het veld `gekozen`.

## 6. De bibliotheek

Alle opdrachten staan in `data/foto-opdrachten.json`, met doelgroep, levensfase, situatie, vraag, functie, pagina, knop en alt-tekst.

| Serie | Foto | Pagina | Knop |
|---|---|---|---|
| A. Gezinnen | Samen de rekeningen en brieven doornemen aan de keukentafel | `/toeslagen-met-kinderen/` | Controleer wat bij jouw gezin past |
| A. Gezinnen | De jas aan, op weg naar de opvang | `/kinderopvangtoeslag-berekenen/` | Reken je opvang uit |
| B. Eenoudergezinnen | Op de telefoon opzoeken wat je krijgt, met je kind naast je | `/toeslagen-alleenstaande-ouder/` | Controleer jouw toeslagen |
| B. Eenoudergezinnen | De administratie opnieuw regelen in een nieuwe woning | `/uit-elkaar-toeslagen/` | Kijk wat je nu krijgt |
| C. Jongeren en starters | Net verhuisd, samen uitzoeken wat er verandert | `/samenwonen-toeslagen/` | Reken uit wat het scheelt |
| C. Jongeren en starters | Op je kamer voor het eerst je geldzaken regelen | `/toeslagen-student/` | Controleer jouw mogelijkheden |
| D. Alleenstaanden en huurders | Een brief over je toeslag lezen | `/brief-uitleggen/` | Plak je brief hieronder |
| D. Alleenstaanden en huurders | Thuis op de bank opzoeken of je huurtoeslag krijgt | `/huurtoeslag-berekenen/` | Controleer jouw huurtoeslag |
| D. Alleenstaanden en huurders | De verwarming en de rekening nakijken | `/noodfonds-energie/` | Kijk welke hulp er is |
| E. Werkenden, wisselend inkomen | De loonstrook bekijken na een verandering in je uren | `/hoger-inkomen-toeslag/` | Bekijk wat het voor jou betekent |
| E. Werkenden, wisselend inkomen | In de pauze je inkomen narekenen | `/toetsingsinkomen/` | Bereken je jaarinkomen |
| E. Werkenden, wisselend inkomen | De administratie doen tussen het werk door | `/zzp-toeslagen/` | Controleer je toeslag |
| F. Ouderen (extra) | Samen uitzoeken of je nog iets mist | `/toeslagen-aow/` | Controleer of je iets mist |

## 7. Hoe het werkt

1. **Plaatjes met bedragen:** `src/site/beelden.js` en `scripts/beelden.js`. Verandert een officieel bedrag, dan tekent `pages.yml` het plaatje opnieuw bij de volgende publicatie.
2. **Foto's:** een opdracht toevoegen, `foto-maken.yml` starten, foto's bekijken, `gekozen` invullen, `scripts/foto-ophalen.js` draaien. Dat doet Claude in de dagelijkse sessie als er een taak voor is.
3. **Plek:** naast de titel op de pagina voor die situatie, en vijf foto's op de startpagina. Staat er een rekenhulp op de pagina, dan blijft de foto op de telefoon weg: invullen gaat voor.
4. **Zoekmachines:** gewone afbeelding met alt-tekst, voorkeursbeeld (`primaryImageOfPage` en `og:image`, 1200 breed), grote voorbeelden toegestaan (`max-image-preview:large`) en plaatjes in de sitemap.
5. **Andere sites:** onder elk plaatje met bedragen staat gratis code. De link naar ToeslagBuddy blijft staan en het plaatje ververst zichzelf.

## 8. Meten en bijsturen

| Wat | Naam in de teller |
|---|---|
| Beeld gezien (half in beeld) | `beeld-gezien-<naam>` |
| Knop gebruikt | `beeld-klik-<naam>` |
| Gedeeld | `beeld-deel-<naam>`, bezoek komt terug als kanaal `plaatje` |
| Code overgenomen | `beeld-code-<naam>` |

- Overzicht: Beheer, blok "Welke beelden werken", en een regel in het rapport per mail.
- Percentage pas vanaf 100 keer gezien. Eerder zegt het niets.
- Is een foto 300 keer gezien en werkt hij minder dan half zo goed als de beste, dan komt er vanzelf een taak om de foto of de vraag te vervangen. Eén tegelijk.
- Twee experimenten in `data/agents/experimenten.json`: `foto-vraagt-actie` (6% gebruikt de knop) en `plaatje-wordt-gedeeld` (1% deelt of neemt over).
- Geen test met twee foto's naast elkaar zolang een pagina minder dan 1.000 bezoeken per maand heeft. De uitkomst zou toeval zijn.

## 9. Verwachte bijdrage

Rekenvoorbeeld, geen belofte. Uitgangspunt is het doel in `economie.json`.

| Route | Aanname | Uitkomst bij 10.000 bezoeken per maand |
|---|---|---|
| Meer mensen beginnen aan een check | 6% van wie een foto ziet, klikt; de helft was anders niet begonnen | 150 tot 300 extra checks per maand |
| Google Afbeeldingen en Discover | Vijf plaatjes en dertien foto's, samen 2% tot 5% extra bezoek | 200 tot 500 bezoeken per maand |
| Overgenomen plaatjes | 5 tot 15 websites per jaar | Vooral sterkere positie in Google |

Samen verwacht: 3% tot 8% extra omzet, dus € 600 tot € 1.600 per jaar **als** het doel van € 20.000 met bezoek wordt gehaald. Beeld alleen haalt het doel niet. Bij het huidige bezoek is het effect nog bijna nul.

## 10. Wat alleen de eigenaar kan

- Google Search Console: ✅ gekoppeld op 27 december.
- Accounts voor Pinterest en Instagram maken; daarna gaan plaatjes en foto's vanzelf mee. Stappen: [vindbaarheid-doe-dit-zelf.md](vindbaarheid-doe-dit-zelf.md), stap 5.

## Bronnen
- [Google over afbeeldingen](https://developers.google.com/search/docs/appearance/google-images), [Discover](https://developers.google.com/search/docs/appearance/google-discover) en [grote voorbeelden](https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag)
- [Pixabay over herkenbare mensen](https://pixabay.com/en/service/faq/), [Pexels](https://help.pexels.com/hc/en-us/articles/360042332714-What-are-the-rules-for-using-Pexels-photos-or-videos)
- [AI-verordening, artikel 50](https://artificialintelligenceact.eu/transparency-rules-article-50/)

## Waar wel en waar geen foto van een mens (27 december 2026)

Vraag van de eigenaar: veel meer foto's van mensen, omdat dat vertrouwen geeft, maar kritisch en consistent. Alle pagina's zijn langsgelopen met drie vragen:

1. **Herkent iemand zich in een situatie?** Een pagina over een gebeurtenis of een groep wel, een pagina met alleen regels of een tabel niet.
2. **Leidt de foto naar de volgende stap?** Elke foto heeft één vraag en één knop, naar de rekenhulp op de pagina of naar de pagina die erop volgt.
3. **Zit hij niet in de weg?** Waar je meteen iets invult, is de foto op de telefoon een smalle kaart zonder knop.

Dat vertrouwen toeneemt, is een aanname. We meten per foto hoe vaak hij is gezien en hoe vaak de knop is gebruikt.

**Vaste vorm, overal gelijk:** één foto per pagina, naast de titel, dezelfde fotostijl, dezelfde kaart, geen tekst over AI bij de foto (die staat in de disclaimer), en nergens twee keer dezelfde persoon.

### Wel een foto (41 pagina's, plus de rij op de startpagina)

| Pagina | Situatie | Vraag bij de foto | Stand op 27 december |
|---|---|---|---|
| /toeslagen-met-kinderen/ | Samen de rekeningen en brieven doornemen aan de keukentafel | Krijgen jullie alles waar je met kinderen recht op hebt? | gekozen |
| /kinderopvangtoeslag-berekenen/ | De jas aan, op weg naar de opvang | Wat kost de opvang jullie echt? | gekozen |
| /toeslagen-alleenstaande-ouder/ | Op de telefoon opzoeken wat je krijgt, met je kind naast je | Wat krijg je als je er alleen voor staat? | gekozen |
| /uit-elkaar-toeslagen/ | De administratie opnieuw regelen in een nieuwe woning | Uit elkaar? Dan kan je toeslag veranderen. | gekozen |
| /samenwonen-toeslagen/ | Net verhuisd, samen uitzoeken wat er verandert | Gaan jullie samenwonen? Dan kan je toeslag veranderen. | gekozen |
| /toeslagen-student/ | Op je kamer voor het eerst je geldzaken regelen | Net 18, of op kamers? Er is vaak zorgtoeslag voor je. | gekozen |
| /brief-uitleggen/ | Een brief over je toeslag lezen | Brief gekregen? Je hoeft hem niet alleen uit te zoeken. | gekozen |
| /huurtoeslag-berekenen/ | Thuis op de bank opzoeken of je huurtoeslag krijgt | Hoeveel van je huur krijg je terug? | gekozen |
| /noodfonds-energie/ | De verwarming en de rekening nakijken | Is je energierekening te hoog? Er is hulp. | gekozen |
| /hoger-inkomen-toeslag/ | De loonstrook bekijken na een verandering in je uren | Ga je meer of juist minder verdienen? Dan kan je toeslag veranderen. | gekozen |
| /toetsingsinkomen/ | In de pauze je inkomen narekenen | Wisselen je uren? Kijk of je bedrag nog klopt. | gekozen |
| /zzp-toeslagen/ | De administratie doen tussen het werk door | Weet je niet wat je dit jaar verdient? Zo schat je het. | gekozen |
| /toeslagen-aow/ | Samen uitzoeken of je nog iets mist | Ook met AOW en een klein pensioen is er vaak toeslag. | gekozen |
| /toeslagen-mislopen/ | Thuiskomen van het werk en de post doorkijken | Al jaren niets aangevraagd? Kijk of het nu wel kan. | gekozen |
| /besparen/ | Samen contracten vergelijken op de laptop | Betaal je meer dan nodig is? | gekozen |
| /zorgtoeslag-berekenen/ | Voor het werk nog even iets nakijken op de telefoon | Betaal jij je zorgverzekering zelf? Kijk of je iets terugkrijgt. | gekozen |
| /kindgebonden-budget-berekenen/ | Tussen de bedrijven door iets regelen | Heb je kinderen onder de 18? Kijk wat er bij kan komen. | ✅ live |
| /kinderbijslag-berekenen/ | Samen op de bank met de baby | Net een kind gekregen? Dit krijg je elk kwartaal. | gekozen |
| /toeslag-terugbetalen/ | Rustig bellen en aantekeningen maken | Klopt je inkomen nog? Dan voorkom je een verrassing. | gekozen |
| /brief-van-toeslagen/ | Samen een brief van Dienst Toeslagen lezen | Brief van Dienst Toeslagen? Zoek hem hier op. | ✅ live |
| /warmterekening-niet-betalen/ | Samen kijken wat een normaal bedrag is | Is je warmterekening ineens hoger? Kijk eerst of hij klopt. | gekozen |
| /energie-besparen/ | Zelf iets kleins doen aan de tocht | Wanneer keek je voor het laatst naar je energiecontract? | gekozen |
| /zorgverzekering-overstappen/ | Op een rustige avond vergelijken | Overstappen of blijven? Bepaal eerst je eigen risico. | gekozen |
| /internet-en-mobiel-besparen/ | Iedereen online op de bank | Betaal je nog voor snelheid die je niet gebruikt? | gekozen |
| /einde-salderen-thuisbatterij/ | Kijken wat de panelen straks opleveren | Heb je zonnepanelen? Reken uit wat er voor jou verandert. | gekozen |
| /laadpaal-vergoeding/ | Thuiskomen en de auto aansluiten | Laad je thuis je auto? Er kan geld terugkomen. | gekozen |
| /energiesubsidie/ | Met een vakman bekijken wat er kan | Wil je isoleren? Kijk eerst welke subsidie er is. | gekozen |
| /verhuizen-checklist/ | Met hulp van een vriend de dozen naar boven dragen | Ga je verhuizen? Zie wat je wanneer regelt. | gekozen |
| /hulpverleners/ | Samen met een cliënt de inkomsten doornemen | Mist je cliënt geld? Controleer het tijdens het gesprek. | gekozen |
| /voor-organisaties/ | Een bezoeker op weg helpen | Krijgen jullie vaak vragen over toeslagen? | gekozen |
| /regelingen-gemeente/ | Een kind dat mee kan doen met sport | Sport, cultuur of school: veel gemeenten betalen mee. | gekozen |
| /belasting-terugvragen/ | Oude papieren erbij pakken | Vijf jaar geleden een bijbaan? Misschien krijg je nog belasting terug. | gekozen |
| /combinatiekorting-berekenen/ | Op de fiets van de opvang naar het werk | Werk je en heb je een kind onder de 12? Dan betaal je vaak minder belasting. | ✅ live |
| /toeslagpartner/ | Samen koken in een gedeeld huis | Woon je samen met iemand? Dat maakt je niet altijd toeslagpartner. | gekozen |
| /toeslagen-aanvragen/ | Samen met een kleinkind iets aanvragen op de laptop | Wil je iets aanvragen? Kijk eerst wat bij je past. | gekozen |
| /familie/ | Samen aan tafel uitzoeken wat er geregeld moet worden | Help je je vader of moeder? Hier begin je. | gekozen |
| /familie/gids/administratie-ouders-regelen/ | De papieren op stapels leggen | Neem je de papieren van je ouders over? Doe het stap voor stap. | gekozen |
| /familie/gids/wat-kost-een-verpleeghuis/ | Op bezoek in de nieuwe kamer | Gaat je vader of moeder naar een verpleeghuis? Zie wat het kost. | gekozen |
| /familie/rekenhulp/wmo/ | Hulp in huis van de gemeente | Krijg je hulp thuis? Zie wat je zelf betaalt. | gekozen |
| /familie/gids/toeslagen-na-overlijden-partner/ | Met hulp van een kind de eerste dingen op een rij zetten | Je partner is overleden. Dit verandert er aan je toeslagen. | ✅ live |
| /toeslagenradar/ | Op de telefoon ontdekken dat er meer mogelijk is | Zes korte vragen. Dan weet je waar je misschien recht op hebt. | ✅ live (op verzoek van de eigenaar) |

### Bewust geen foto

| Pagina's | Waarom niet |
|---|---|
| Over ToeslagBuddy, colofon, contact, disclaimer, privacy, toegankelijkheid, bronnen | Een door AI gemaakt mens lijkt hier een medewerker of de eigenaar. Dat is misleidend |
| Kansen, Vraag het Helder, Mijn Buddy, documentenkluis, herinneringen, brief maken, eigen risico, abonnementen | Hulpmiddelen waar je meteen begint. Een foto schuift de eerste vraag naar beneden |
| Betaaldagen en toeslagen per inkomen | Hebben al een eigen plaatje met datums en bedragen. Dat beantwoordt de vraag, een foto niet |
| Inkomensgrenzen, vermogensgrens, toeslagen 2027, alle regelingen, regelingen bij een laag inkomen, individuele inkomenstoeslag | Opzoekpagina's: mensen komen voor een getal of een lijst |
| De pagina's per gemeente | Dezelfde foto op tientallen pagina's voegt niets toe, en een foto die op die plaats lijkt maar het niet is, misleidt |
| Nieuws, beoordelingen, widget | Een verzonnen mens naast een nieuwsbericht of een beoordeling wekt de indruk dat die persoon echt is |
| Engelse pagina's | Eerst meten of de foto's op de Nederlandse pagina's iets opleveren |
| Overige pagina's bij Ouders en zorg: checklist na overlijden, zorgkosten aftrekken, rekenhulp verpleeghuis, overzicht van de gidsen, geld verantwoorden, bronnen | De overzichtspagina en drie gidsen laten de situatie al zien; hier vul je iets in of zoek je iets op |
| Rekenhulp voor kinderopvangorganisaties | De pagina voor organisaties ervoor heeft al een foto |

## Portretten bij de verhalen (1 januari 2027)

Elk verhaal op `/verhalen/` heeft een eigen portret dat past bij naam, leeftijd en situatie. De lijst met personen, opdrachten en gekozen foto's staat in
`data/portretten.json`; de werkwijze staat in `docs/verhalen.md`. De stijl is een krantenfoto: gewone mensen, geen modellen, echte huid, daglicht.
Portretten worden minder sterk samengeperst dan andere foto's (`VORMEN_PORTRET`), want een gladde huid oogt nep.
