# Wijzigingen in de optimalisatie van 2027

_Gemaakt met `node scripts/backlog.js` uit `docs/optimalisatie/*.json`. Pas de lijsten aan, niet dit bestand._

## Aanvullende producten en doelgroepen (batch 7)

| Wat | Waarom | Bestanden | Commit |
|---|---|---|---|
| Drie perioden die elke ochtend vanzelf wisselen: open (12 november t/m 31 december), januari en wachten. Titel, intro, een blok bovenaan, de veelgestelde vraag, de kaart en de tabel op /besparen/ gebruiken dezelfde tekst. Bron: Rijksoverheid, overstappen naar een andere zorgverzekeraar. | Vanaf 1 januari 2027 stond er "Overstappen kan tot en met 31 december 2027", terwijl het voor 2027 dan te laat is. Wie zelf had opgezegd, zag pas onderaan dat hij tot en met 31 januari een nieuwe verzekering moet kiezen. | src/site/overstap.js, src/site/pages.js, src/site/stappen.js, src/site/fotos.js | d46c923, 1e36a93 |
| Na 1 januari: titel en intro met de grenzen van 2027. De uitkomst zet eerst de grenzen van 2027 en een knop naar de rekenhulp van het CAK, daarna de berekening met "Let op: dit is de bijdrage van 2026". | Titel en tekst gingen na 1 januari nog over 2026 en zeiden dat de bedragen "omhoog gaan". De rekenhulp liet mensen zes velden invullen en rekende daarna niet. | src/site/familie-pages.js, public/js/familie-rekenhulp.js, test/e2e/familie.e2e.js | d46c923, 1e36a93 |
| Bij elke vergelijker en op /besparen/: wie vergelijkt, verdienen wij eraan, kloppen de prijzen, en waar je gegevens heen gaan. Laadt hij niet, dan komt er een melding met "Probeer opnieuw" en een link naar de ACM. | Niet duidelijk wie vergelijkt en of de prijzen kloppen. Laadde de vergelijker niet, dan zag je een leeg vlak zonder uitleg. | src/site/vergelijkers.js, public/js/vergelijker.js, public/js/vergelijker-venster.js, src/site/ontwerp.css | d46c923 |
| Twee groepen: vergelijken en overstappen, en hulp bij hoge energiekosten. De uitleg over Daisycon en onze vergoeding staat boven de partnerkaarten. De omschrijving noemt dat wij soms verdienen. | De intro sprak over drie vaste lasten, eronder stonden acht kaarten door elkaar. Uitleg over onze verdiensten stond pas onder de partnerkaarten, en de omschrijving zei "Onafhankelijk uitgelegd". | src/site/stappen.js | d46c923 |
| Aangepast naar "wij krijgen een vergoeding als je iets afsluit", zonder volgorde en zonder "alle". Label Partnerlink blijft. | Beweringen die we niet kunnen waarmaken: "kleine vergoeding", "de goedkoopste eerst" en, zodra er een partner voor zorgverzekeringen komt, "vergelijk alle zorgverzekeringen". | public/js/partnerkaart.js, src/site/vergelijkers.js, site.config.js | d46c923 |
| De zinnen wisselen op de dag zelf. | Zinnen die na 1 of 5 januari niet meer kloppen, zoals "Wat verandert er op 1 januari 2027?" en "Aanvragen vanaf 5 januari". | src/site/stappen.js, src/site/kansen-pages.js | d46c923 |
| Zes kaarten met de vraag van de bezoeker en de link. Bij het formulier staat dat de mail meestal binnen een werkdag komt en dat je de code ook meteen kunt kopiëren. | Op de telefoon viel de kolom met de links buiten beeld. De tekst zei dat de code per mail komt, niet dat dat even duurt, en noemde een verkeerde bestandsgrootte. | src/site/organisaties.js, src/site/css/organisaties.css | d46c923 |
| Knop "Controleer een cliënt" zichtbaar op de telefoon, sociaal raadslieden genoemd, en bij de pilot staat dat de controle nu al werkt. | Op de telefoon stond er op het eerste scherm geen knop. Sociaal raadslieden werden niet genoemd en het verschil tussen de werkende controle en de pilot was onduidelijk. | src/site/hulpverleners.js, src/site/css/hulpverleners.css | d46c923 |

## briefbuddy

| Wat | Waarom | Bestanden | Commit |
|---|---|---|---|
| Eerst foto of tekst, dan uitleg, dan keuze | Iemand met een lastige brief ziet meteen wat hij moet doen | src/site/hulpmiddelen.js, public/js/brief-uitleggen.js, src/site/ontwerp.css | aef3e62 |
| Twijfel eerlijk melden | Geen stellige uitleg bij onbekend, nep, reclame, Engels of twee brieven | src/calc/brieflezer.js, public/js/brief-uitleggen.js | aef3e62 |
| Herkenning van verhuurder, dagvaarding en dreigbrieven | Verkeerde uitleg over een deurwaarder maakt mensen onnodig bang | src/calc/brieflezer.js | aef3e62 |
| Afscherming voor het AI-model verbreed | Namen en adressen konden door de afscherming glippen | src/calc/brief-ai.js, supabase/functions/brief-ai/brief-ai.js | aef3e62 |
| Antwoord heet een concept, met open plekken gemarkeerd | Voorkomt dat iemand een brief met gaten verstuurt | public/js/brief-maken.js | aef3e62 |
| Geen datum uit een brief in het webadres | De privacytekst klopt nu met de code | src/calc/brieflezer.js | aef3e62 |

## Mijn Buddy en Helder

| Wat | Waarom | Bestanden | Commit |
|---|---|---|---|
| Helder geeft in nood eerst hulp van mensen, zegt eerlijk dat hij iets niet weet en haalt een BSN uit beeld | Een bezoeker in nood kreeg een antwoord over toeslagen of overlijden | src/calc/helder-nood.js, src/calc/vraagbaak.js, public/js/helder.js, src/site/vraagbaak-index.js | 217c15e |
| Helder vraagt bij samenwonen of jullie toeslagpartners zijn | De stille aanname gaf een verkeerd bedrag | src/calc/vraagbaak.js, src/calc/helder-gids.js | 217c15e |
| Mijn Buddy begint met je eerste datum en drie stappen; uiterste datums blijven staan | Een nieuwe bezoeker zag niet wat het was, en datums verdwenen terwijl het nog kon | public/js/mijn-buddy.js, src/calc/buddy.js, build.js, src/site/stappen.js, src/site/ontwerp.css | cd7ca67 |
| Datum uit BriefBuddy en antwoorden uit de Radar met één klik in Mijn Buddy; geen stil verlies van gegevens | Opnieuw invullen en stil overschrijven | public/js/buddy-opslag.js, public/js/brief-uitleggen.js, public/js/mijn-buddy.js | cd7ca67 |

## inhoud: bedragen, grenzen en rekenregels

| Wat | Waarom | Bestanden | Commit |
|---|---|---|---|
| Vermogensgrens huurtoeslag geldt per persoon; meldingen bij de uitkomst. | Mensen met een huisgenoot kregen ten onrechte te horen dat ze recht hebben. | src/calc/toeslagen.js, public/js/app.js, src/i18n/nl.js, src/i18n/en.js | ca928e1 |
| Uitleg toeslagpartner in formulieren verbeterd. | Verkeerd invullen leidt tot terugbetalen of te weinig toeslag. | src/i18n/nl.js, src/i18n/en.js | ca928e1 |
| Volledige tabel kinderopvangtoeslag 2026, officiële inkomensgrenzen zorgtoeslag 2027, rekenjaar voor zzp en snelcheck. | Uitkomsten gelijk aan de bron. | src/calc/params.js, src/calc/zzp.js, src/calc/snelcheck-motor.js, src/site/tabellen.js | ca928e1 |
| Teksten in Nederlands en Engels verbeterd en klaar voor 1 januari 2027. | Tegenspraak en verouderde zinnen. | src/site/pages.js, src/site/pages-en.js, src/site/juridisch.js | ca928e1 |
| Feitentabel en een zzp-test die niet meer van de datum afhangt. | Naslag; de test zou op 1 januari 2027 zijn mislukt. | docs/optimalisatie/feiten-toeslagen.md, test/pro-zzp.test.js | 9b40abf |

## Planning van de masterprompt

| Wat | Waarom | Bestanden | Commit |
|---|---|---|---|
| Twee ingangen boven de Snelcheck en een blok Zo werkt het | Een nieuwe bezoeker ziet meteen het doel, waar hij moet zijn en hoe het werkt | build.js, src/site/thuis.js, src/site/ontwerp.css, src/site/pages.js | f66058e |
| Menu met namen die zeggen wat je er doet, hulpverleners apart | Productnamen zeggen een nieuwe bezoeker niets | src/i18n/nl.js, src/site/layout.js | f66058e |
| Drie stappen heten nu drie manieren om meer over te houden | Het zijn soorten hulp, geen volgorde | src/site/stappen.js, src/site/thuis.js, src/site/familie-pages.js | f66058e |
| Nulmeting en test op behoud | Niets mag stil verdwijnen | scripts/nulmeting.js, test/behoud.test.js | c9a500a |

## ToeslagenRadar, Snelcheck, Kansencheck en uitslagen van de rekenhulpen

| Wat | Waarom | Bestanden | Commit |
|---|---|---|---|
| Eén route: Snelcheck, Radar, precies narekenen; Kansencheck sluit aan | Vier checks leken op elkaar en vroegen hetzelfde opnieuw | src/calc/radar-route.js, public/js/radar-app.js, public/js/app.js, public/js/snelcheck.js, public/js/kansen-app.js, src/site/radar-pages.js, src/site/kansen-pages.js | 9e2ce70 |
| Eerste vraag van de Radar in het eerste scherm; foto eronder | Op de telefoon moest je eerst scrollen | src/site/radar-pages.js, src/site/css/radar.css | 9e2ce70 |
| Uitslag met waarom, wat ontbreekt, volgende stap, officiële aanvraagpagina en wanneer opnieuw | Dan weet je wat je moet doen en blijft het een indicatie | src/calc/radar.js, src/calc/aanvraag.js, public/js/radar-app.js | a007da3 |
| 34 situaties vastgelegd waarin alle checks hetzelfde zeggen | Tegenspraak kost vertrouwen en geld | test/radar-matrix.test.js | a007da3 |
| Terugknop, herladen en foute invoer kosten geen antwoorden | Wie per ongeluk wegging, moest opnieuw beginnen | public/js/radar-app.js | 9e2ce70 |

## recht

| Wat | Waarom | Bestanden | Commit |
|---|---|---|---|
| Eigen soort met 14 dagen, eerst gratis advies, geen brief van ons; waarschuwing bij het beroepschrift. | Een strafbeschikking werd als verkeersboete gelezen: 6 weken en een beroepschrift. In het echt is het verzet bij het OM, meestal 14 dagen, en betalen is akkoord gaan. | src/calc/brieflezer.js, src/calc/briefbuddy.js | 4139b20 |
| Verwijzing en knop naar de zorgverzekeraar, geen bezwaartermijn meer. | Bij de hogere zorgpremie stond ‘maak binnen 6 weken bezwaar’ en ging de betalingsregeling naar het CAK. Beide kan niet. | src/calc/brieflezer.js, src/calc/briefbuddy.js, src/site/brief-soorten.js | 4139b20 |
| Extra zin, kortere datum bij zo’n brief en waarschuwing in de briefmaker. | Stopt de Ziektewet omdat je weer kunt werken, dan is de termijn vaak 2 weken; de site zei 6. | src/calc/brieflezer.js, src/calc/briefbuddy.js | 4139b20 |
| De kortere termijn uit de brief gaat voor, ook in de briefmaker. Nooit een latere datum dan 6 weken. | Noemt een brief zelf een kortere termijn, dan toonde de site toch 6 weken. | src/calc/brieflezer.js, src/calc/briefbuddy.js, public/js/brief-maken.js, public/js/brief-uitleggen.js | 4139b20 |
| Zin verbeterd met voorbeeld. | De verhoging bij de tweede aanmaning stond te laag: een boete van € 100 wordt € 300, niet € 200. | src/calc/brieflezer.js | 4139b20 |
| Dan komt er een verzoek om ambtshalve vermindering, met de termijn van 5 jaar. | Na de 6 weken maakte de briefmaker een bezwaarbrief die te laat was. | src/calc/briefbuddy.js, public/js/brief-maken.js | ec14bf4 |
| Waarschuwing boven de brief en uitleg over wijzigen. | Geen waarschuwing dat bezwaar en een betalingsregeling niet kunnen bij een voorlopige aanslag van dit jaar. | src/calc/briefbuddy.js, public/js/brief-maken.js | 4139b20 |
| De eerstvolgende werkdag telt nog; eerst tonen we de strengste datum. | Een termijn die in het weekend of op een feestdag eindigt, heette een of meer dagen te vroeg voorbij. | src/calc/terugbetalen.js, src/calc/brieven.js, src/calc/briefbuddy.js | 4139b20 |
| ‘Verstuur je brief uiterlijk X’, met het advies eerder en aangetekend. Bij herziening blijft ‘binnen zijn’ staan. | ‘Moet uiterlijk X binnen zijn’ was strenger dan de regel en kon iemand laten afhaken. | public/js/brief-maken.js, src/site/hulpmiddelen.js | 4139b20 |
| Wmo en Wlz uit elkaar gehaald. | De Wmo-bijdrage heette afhankelijk van inkomen en vermogen. Het is meestal een vast bedrag. | src/calc/brieflezer.js | 4139b20 |
| 12 maanden, 4 maanden uitstel, telefoonnummer en de juiste pagina als bron. | Er stond niet hoe lang een regeling duurt en dat kort uitstel bestaat. | src/calc/briefbuddy.js | 4139b20 |
| 2 jaar en 5 jaar genoemd, met de uitzondering en Het Juridisch Loket. | Verjaring van oude rekeningen ontbrak op de pagina over incasso. | src/site/brief-soorten.js | 4139b20 |
| Twee eigen soorten met bezwaartermijn en verwijzing naar gratis hulp. | Brieven over bijstand werden niet herkend en een parkeernaheffing kreeg de uitleg van de gewone aanslag. | src/calc/brieflezer.js | 4139b20 |
| Teksten genuanceerd en aangevuld uit de officiële bron. | Kwijtschelding ‘meestal binnen 3 maanden’ was niet te bevestigen; bij WOZ en energie ontbrak een voorwaarde. | src/site/pages.js, src/site/brief-soorten.js, src/site/kansen-pages.js | 4139b20 |

## Vindbaarheid

| Wat | Waarom | Bestanden | Commit |
|---|---|---|---|
| Regels voor vindbaarheid op alle pagina's en doorverwijzingen, met één controle en test | fouten vallen nu op vóór publicatie | scripts/seo-controle.js, test/seo-regels.test.js, build.js, src/site/layout.js | a1391a5 |
| Eén hoofdpagina per zoekvraag en meer links ertussen | eigen pagina's zaten elkaar in de weg | build.js, src/site/kansen-pages.js, src/site/stappen.js, src/site/hulpmiddelen.js | a1391a5 |
| Teksten kloppen ook na de jaarwisseling; antwoord op toeslag over vorig jaar | mensen zoeken hier nu en in januari op | src/site/pages.js, src/calc/nieuwsthemas.js, src/i18n/nl.js, src/i18n/en.js | a1391a5 |
| llms.txt met twee ingangen en BriefBuddy | de helft van de site ontbrak | src/site/vindbaar.js | a1391a5 |

## Techniek en veiligheid

| Wat | Waarom | Bestanden | Commit |
|---|---|---|---|
| Ingelezen bestanden en oude opslag: alleen eigen soorten gegevens | Tekst uit een bestand mag nooit als HTML op de pagina komen | src/calc/zzp.js, public/js/zzp-dashboard.js, public/js/kluis-app.js, public/js/kansen-app.js | 9de998c |
| Helder herkent pensioen, ‘kinder bijslag’ en ‘nog over vorig jaar’; jaarcheck hersteld | De proef twee weken vooruit mislukte op 28 december | src/calc/vraagbaak.js, .github/workflows/jaarcheck.yml | ea9f536 |
| Tests op invoer en databaserechten | Een nieuwe pagina of migratie kan niet ongemerkt iets openzetten | test/e2e/invoer-veilig.e2e.js, test/db/rechten.test.js | e270c33 |
| Workflows met minder rechten en veilige invoer | Een workflow krijgt niet meer dan hij nodig heeft | .github/workflows/instagram.yml, .github/workflows/foto-maken.yml | 8fc22b1 |
| Codecontrole in npm test, ongebruikte code weg, pglite 0.6.4 | Fouten in imports vallen op vóór publicatie | scripts/lint.js, test/lint.test.js, package.json, package-lock.json | fb6b9a8 |
| Ongebruikte stijl weg | Hoorde bij een functie die nergens werd gebruikt | src/site/css/familie.css | 912d6bd |

## Toegankelijkheid en bediening op de telefoon (doel WCAG 2.2 AA, geen claim van volledige conformiteit)

| Wat | Waarom | Bestanden | Commit |
|---|---|---|---|
| Menu op de telefoon schuift, sluit met Escape en gaat dicht als je verder gaat | De onderste helft van het menu was niet te bereiken | src/site/ontwerp.css, public/js/site.js | 46887e9 |
| De knop van Helder wijkt uit als smal lipje aan de rand | Hij lag over vragen, velden en antwoorden | public/js/site.js, src/site/ontwerp.css | 46887e9 |
| Focus overal zichtbaar, "Naar de inhoud" boven de kop, focus na fout en na sluiten op de juiste plek | Wie zonder muis werkt, raakte de plek kwijt | src/site/ontwerp.css, src/site/styles.css, public/js/chat.js, public/js/brief-uitleggen.js | 46887e9 |
| Keuzes zichtbaar bij hoog contrast, geen vloeiend scrollen bij minder beweging, raakvlakken van 44 px | Instellingen van het apparaat werden niet overal gevolgd | src/site/ontwerp.css, public/js/app.js, public/js/helder.js, public/js/gids-ui.js | 46887e9 |
| Kopniveaus lopen door tot in de uitslag | Een schermlezer sprong van h1 naar h3 | build.js, src/site/hulpmiddelen.js, public/js/radar-app.js | 09ac914 |

