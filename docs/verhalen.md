# Korte verhalen op /verhalen/

Elke week komen er twee bij, in `data/verhalen.json`. De eerste tien staan in `src/site/verhalen.js`.
De weektaak (maandag) schrijft ze. Doel: mensen herkennen hun situatie, lezen het uit en weten wat ze moeten doen.

## De grens: fictie mag, doen alsof niet

- Bij elk verhaal staat het woord **Fictie** achter de naam, in de kleinste letter van de site (.8rem, goed leesbare kleur), en in de inleiding van de pagina dat de personages fictie zijn. Dat is het minimum.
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

## Schrijven

- Drie alinea's, samen 110 tot 230 woorden, gewone taal (B1), derde persoon.
- Begin in een moment, niet met uitleg. Eén klein detail dat blijft hangen. Mensen praten zoals ze echt praten. Lichte humor mag, zielig doen niet.
- De persoon is nooit dom. De regels zijn ingewikkeld.
- Geen echte bedrijven, merken, gemeenten of bekende mensen. Wissel leeftijd, werk, achtergrond en gezin af.
- Daarna: `gevolg` (wat het kostte of opleverde), `les` (wat je doet, met de uiterste datum), `link` (één pagina van de site).
- `les` en regels alleen met feiten die al op de gelinkte pagina staan.

## Bedragen

- Toeslag: `{nu.maand}`, `{nu.jaar-straks.jaar}` of `{nu.jaar-straks.jaar/24}`, met de invoer onder `reken` (zelfde invoer als `allesCheck`).
  Velden: `maand`, `jaar`, `zorg`, `zorgJaar`, `huur`.
- Elk ander bedrag met een € staat onder `vast`: `"verzonnen"` (een rekening in het verhaal) of de pagina waar het staat.

## Controle

`npm run build:test && node scripts/verhaal-keuring.js && npm test && npm run keuring`. Alles groen, anders niets plaatsen. Liever een week zonder verhaal dan een slecht verhaal.
