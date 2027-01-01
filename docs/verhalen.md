# Verhalen op /verhalen/

Elke week komen er twee bij, onderaan in `data/verhalen.json`. De weektaak (maandag) schrijft ze.
Het voorbeeld zijn de geldrubrieken in kranten en weekbladen: een citaat als kop, namen met leeftijd, echte
bedragen per maand, en mensen die vertellen hoe het ging. Nooit tekst, foto's of personen uit zulke artikelen overnemen: alleen de vorm.

## De grens: fictie mag, doen alsof niet

- In de inleiding boven de verhalen staat in gewone letters 'De personen zijn fictie'. Bij de verhalen zelf staat het niet (keuze van de
  eigenaar, 1-1-2027). Daarom mag die zin nooit weg, kleiner of vager, ook niet vervangen door een woord dat mensen niet kennen. Links vanaf
  andere pagina's gaan naar de bovenkant van /verhalen/, zodat iedereen de zin eerst ziet. Een verhaal los delen of ergens anders plaatsen
  kan alleen met die zin erbij.
- 'De situaties komen echt voor' mag, want daar kiezen we ze op. 'De verhalen zijn echt' mag niet: de gesprekken zijn verzonnen.
- Nooit: 'bekend bij de redactie', 'waargebeurd', 'namen gefingeerd', of een vage melding in de voorwaarden. Belangrijke informatie
  verbergen of dubbelzinnig opschrijven is een misleidende omissie (artikel 6:193d lid 3 BW). De regels van Google voor sites met
  advertenties verbieden verbergen wat de inhoud is.
- Onderaan de pagina staat dat de verhalen en foto's met AI zijn gemaakt (AI-verordening, artikel 50).
- Geen personage prijst ToeslagBuddy aan. Dat zou een nepbeoordeling zijn.
- Echt verhaal van een echt mens? Dan pas 'naam gefingeerd, bekend bij de redactie', en alleen als die persoon ja zei. Dat verhaal
  plaatst de weektaak niet zelf.

## Onderwerp kiezen: wat willen mensen nú lezen?

1. Wat speelt er: `data/nieuws.json`, `src/site/seizoen.js` en de lijst hieronder.
2. Waar komen bezoekers en zoekers op af: `node scripts/bezoek-ophalen.js gedrag` als dat lukt. Die cijfers nooit in een bestand of commit zetten.
3. Nog niet gedaan: kies twee verschillende onderwerpen die niet in de laatste zes verhalen zaten.

| Maand | Onderwerpen die dan spelen |
|---|---|
| januari | hoger pensioen of loon doorgeven, nieuwe huur, eigen risico begint opnieuw, einde salderen |
| februari | aanslag van de gemeente, WOZ-waarde, kwijtschelding |
| maart, april | belastingaangifte, geld terug na een bijbaan, aftrek van zorgkosten |
| mei, juni | vakantiegeld en toeslag, verhuizen, samenwonen |
| juli, augustus | huur omhoog, 18 worden, op kamers, kinderopvang na de zomer |
| september, oktober | plannen voor volgend jaar, zzp-schatting, energiecontract |
| november, december | zorgverzekering, laatste kans op toeslag over vorig jaar, cadeaus en schulden |

## Vorm

- `kop`: een citaat tussen ‘ ’ dat iemand echt zou zeggen. Geen woordspeling.
- `onder`: één zin met naam, leeftijd en het bedrag of de situatie. 'Nadia (36) ging een dag meer werken en moest {..} terugbetalen'.
- `vorm`: `gesprek` (korte vraag, antwoord in de ik-vorm tussen ‘ ’, bij een stel 'Ans: ‘…’ Rob: ‘…’') of `dagboek` (dag als kop, ik-vorm zonder aanhalingstekens). Van elke twee verhalen mag er één een dagboek zijn.
- `gesprek`: 3 tot 6 stukjes, samen 110 tot 300 woorden.
- `citaat`: de zin die blijft hangen, letterlijk uit het gesprek, hoogstens 110 tekens. Die staat groot in het verhaal.
- `onderwerp`: zoals mensen het in Google typen ('zorgtoeslag met een koophuis'). Het staat op de kaart boven aan de pagina. Ook in `onder` staan de woorden waarop mensen zoeken.
- Alles blijft op één pagina. Twaalf losse pagina's van 150 woorden zijn voor Google dunne inhoud; samen zijn ze één rijke pagina.
- `feit`: één echt cijfer over hetzelfde onderwerp, met jaartal en link naar de bron (Rijksoverheid, CBS, CPB, ACM, Rekenkamer). Het staat groot
  boven het gesprek, zoals in een nieuwsbericht. Alleen gebruiken als je het getal zelf op de pagina van de bron hebt gelezen. Geen goed cijfer?
  Laat `feit` dan weg. Een cijfer zegt iets over veel mensen, nooit over de persoon in het verhaal.
- `vraag`: de vraag waarmee de lezer zelf aan zet is ('Ga jij binnenkort meer werken?'). Kop boven `les`.
- `maand`: het huishoudboekje. Bedragen netto per maand, passend bij loon, huur en gezin. Wat overblijft rekent de site uit en moet passen bij het verhaal.
- `les`: wat de lezer doet, met de uiterste datum. `link`: één pagina van de site. Alleen feiten die daar al staan.

## Zo klinkt het als een mens, niet als een schrijver

- Schrijf op hoe iemand praat. 'Nee dus.' 'Dat vond ik verschrikkelijk.' Korte en lange antwoorden door elkaar.
- Begin met iets dat gebeurt, niet met uitleg. Het eerste antwoord maakt benieuwd naar het tweede.
- Mensen geven niet precies antwoord, zijn het oneens, schamen zich een beetje of weten iets niet meer.
- Laat gewone details staan: in de wacht hangen, het formulier kwijt zijn, geld lenen van je moeder.
- Weg ermee: mooie slotzinnen bij elke alinea, beeldspraak, alles in drieën, levenslessen, iedereen die 'opgelucht ademhaalt'.
- De uitkomst is niet altijd goed. Soms is het geld gewoon weg.
- De persoon is nooit dom. De regels zijn ingewikkeld.
- Geen echte bedrijven, merken of bekende mensen. Wissel leeftijd, werk, achtergrond, streek en gezin af.
- Lees het hardop. Zou je oom dit zo zeggen? Anders opnieuw.

## Bedragen

- Toeslag: `{nu.maand}`, `{nu.jaar-straks.jaar}` of `{nu.jaar-straks.jaar/24}`, met de invoer onder `reken` (zelfde invoer als `allesCheck`;
  `vorigJaar: true` voor vorig jaar, `zzp: true` voor `zzpCheck`). Velden: `maand`, `jaar`, `zorg`, `zorgJaar`, `huur`, `kinderbijslag`, bij zzp `inkomen`, `verschil`, `maand`.
  In `maand.in` en `maand.uit` staat zo'n som zonder accolades.
- Elk ander bedrag met een € staat onder `vast`: `"verzonnen"` (hoort bij de persoon) of de pagina waar het staat (een regel).

## Foto: eerst de persoon, dan het verhaal

Elk verhaal heeft een eigen portret dat past bij naam, leeftijd en situatie. Ze staan in `data/portretten.json`; de foto's zijn met een open AI-model
gemaakt op de gratis computers van GitHub. Een foto maken duurt ruim een uur, daarom is er een voorraad.

1. `node scripts/verhaal-keuring.js --voorraad` laat zien welke personen nog geen verhaal hebben. Kies er een die past bij het onderwerp van deze week
   en schrijf het verhaal bij die persoon. Neem naam en leeftijd precies over, zet `foto` op het id, en vul in de portrettenlijst `voor` in.
2. Zijn er minder dan acht personen over? Zet er dan vier nieuwe bij in `data/portretten.json` (zelfde velden, zonder `gekozen`) en start na het pushen
   `foto-maken.yml` met `lijst=portretten` en hun id's. Zorg voor variatie: leeftijd, achtergrond, werk, gezin, binnen en buiten. Nooit een bestaand persoon,
   een bekend gezicht of een kind als hoofdpersoon.
3. Foto's van vorige week die klaar zijn: `git fetch origin foto-gemaakt-<run> && git archive FETCH_HEAD | tar -x -C <lege map>`, en bekijk ze echt. Kies per persoon de
   foto die lijkt op een krantenfoto. Afkeuren: vreemde handen of ogen, een pop-achtig gezicht, letters, een leeftijd die niet klopt. Zet `gekozen` op het zaad en draai
   `CHROMIUM_PATH=/opt/pw-browsers/chromium node scripts/foto-ophalen.js <map> --lijst data/portretten.json`. Niets goed? Ander zaad en opnieuw laten maken.

## Controle

`npm run build:test && node scripts/verhaal-keuring.js && npm test && npm run keuring`. Alles groen, anders niets plaatsen. Liever een week zonder verhaal dan een slecht verhaal.
