# Risicoregister

_Gemaakt met `node scripts/backlog.js` uit `docs/optimalisatie/*.json`. Pas de lijsten aan, niet dit bestand._

Open zwakke plekken in de beveiliging staan hier bewust niet: de repository is openbaar. Melden: zie [beveiligingsbeleid.md](beveiligingsbeleid.md).

| Risico | Kans | Gevolg | Maatregel | Status | Onderdeel |
|---|---|---|---|---|---|
| Een naam of adres wordt niet herkend en gaat mee naar het AI-model | middel | middel | bezoeker ziet de tekst eerst en kiest zelf; de tekst zegt dat we iets kunnen missen | open | briefbuddy |
| Een echt bericht krijgt de melding ‘mogelijk nep’, of een nepbericht niet | middel | middel | melding vraagt alleen om zelf de afzender op te zoeken; de uitleg blijft staan | open | briefbuddy |
| Foto wordt verkeerd gelezen | middel | hoog | onder zekerheid 60 niets overnemen, en altijd vragen om te vergelijken | open | briefbuddy |
| Een noodzin in woorden die Helder niet kent, wordt gemist | middel | hoog | Nieuwe zinnen toevoegen aan test/fixtures/helder-nood.js; bij twijfel zegt Helder dat hij het niet weet en noemt hij wie je kunt bellen | open | Mijn Buddy en Helder |
| Kinderbijslag 2027 verschijnt en wordt niet overgenomen | middel | laag | Bij de uitkomst staat welk jaar is gebruikt | open | inhoud: bedragen, grenzen en rekenregels |
| De adressen van de aanvraagpagina’s bij Dienst Toeslagen veranderen | middel | middel | Staan op één plek: src/calc/aanvraag.js | open | ToeslagenRadar, Snelcheck, Kansencheck en uitslagen van de rekenhulpen |
| Regels over strafbeschikking en Ziektewet zijn alleen via zoekresultaten van officiële sites gelezen. | laag | hoog | Tekst zegt ‘meestal’ en ‘vaak’, wijst naar de brief en Het Juridisch Loket. Pagina’s een keer zelf openen. | open | recht |
| De invorderingsrente verandert in 2027. | laag | middel | Begin 2027 en in het najaar opnieuw kijken. | open | recht |
| Nieuwe titels schommelen eerst in de zoekresultaten | middel | laag | de agent cijfers.zoekdata volgt het; terugdraaien kan per titel | open | Vindbaarheid |
| Kinderbijslag 2027 verschijnt en de titel blijft op 2026 | middel | middel | SEO-14 | open | Vindbaarheid |
| De knop van Helder valt als lipje minder op, dus minder mensen openen de chat | middel | laag | Het aantal geopende chats voor en na vergelijken (chat-open wordt al geteld) | open | Toegankelijkheid en bediening op de telefoon (doel WCAG 2.2 AA, geen claim van volledige conformiteit) |
| Iemand leest "getoetst op WCAG" als volledige conformiteit | laag | middel | Nergens geclaimd; TOE-14 blijft open tot het met echte hulpmiddelen is getest | open | Toegankelijkheid en bediening op de telefoon (doel WCAG 2.2 AA, geen claim van volledige conformiteit) |
| De melding "laadt nu niet" verschijnt onterecht als de vergelijker langer dan 15 seconden nodig heeft of zijn inhoud anders opbouwt | laag | middel | Het venster blijft staan als de melding verschijnt, en de melding verdwijnt zodra het alsnog laadt; de vier echte vergelijkers zijn op 30-12-2026 bekeken | beheerst | Aanvullende producten en doelgroepen (batch 7) |
| Teksten wisselen alleen als de site die ochtend opnieuw is gebouwd | laag | middel | De dagelijkse bouw draait al en de monitor kijkt ernaar | beheerst | Aanvullende producten en doelgroepen (batch 7) |
| Mensen lezen de bijdrage van 2026 als die van 2027 | laag | middel | Waarschuwing, grenzen van 2027 en knop naar het CAK staan boven het bedrag | beheerst | Aanvullende producten en doelgroepen (batch 7) |
| Nummer of openingstijd van 113 klopt niet meer | laag | hoog | Nagekeken op 29-12-2026 in de contactgids van rijksoverheid.nl; bron en datum staan in src/calc/helder-nood.js | beheerst | Mijn Buddy en Helder |
| Mijn Buddy staat alleen in één browser | middel | middel | Kopie maken en terugzetten, datums in de eigen agenda, meldingen bij opslagproblemen | beheerst | Mijn Buddy en Helder |
| Los huurtoeslagformulier vraagt niet naar een toeslagpartner | middel | middel | Melding bij de uitkomst zodra het verschil maakt | beheerst | inhoud: bedragen, grenzen en rekenregels |
| Een bezoeker leest het bedrag als toezegging | middel | hoog | ‘Misschien’ in de kop, indicatie direct eronder, en een test op beloftes | beheerst | ToeslagenRadar, Snelcheck, Kansencheck en uitslagen van de rekenhulpen |
| Op een gedeelde computer blijven antwoorden in het open tabblad staan | laag | middel | Weg bij sluiten van het tabblad, knop ‘Begin opnieuw’, en het staat onder de vragen | beheerst | ToeslagenRadar, Snelcheck, Kansencheck en uitslagen van de rekenhulpen |
| De datum in de brief of de soort wordt verkeerd gelezen, waardoor de termijn niet klopt. | middel | hoog | Een kortere termijn uit de brief gaat voor, de strengste datum staat eerst en de uitleg zegt dat je op de brief kijkt. | beheerst | recht |
| De database is lokaal nagebootst; de rechten in productie zijn niet uitgelezen | laag | hoog | Na elke installatie draait de rooktest van supabase-installeren | beheerst | Techniek en veiligheid |
| GitHub Pages stuurt geen eigen veiligheidskoppen | laag | middel | Regels staan in de pagina zelf en een script houdt afgeschermde pagina’s uit een venster van een ander | beheerst | Techniek en veiligheid |
