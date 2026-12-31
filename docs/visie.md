# Visie: meer overhouden van je maand

*Vastgelegd op 22 december 2026.*

## In één zin

**ToeslagBuddy helpt huishoudens met een laag of middeninkomen meer over te houden van hun maand: geld erbij én kosten omlaag. Onafhankelijk, in gewone taal, en je gegevens blijven van jou.**

## Twee knoppen, één doel

| | Geld erbij | Kosten omlaag |
|---|---|---|
| Wat | Toeslagen en regelingen die je laat liggen | Vaste lasten verlagen en slim kopen |
| Waar | Snelcheck, rekenhulpen, voorschotcheck, jaarstrook | Besparen: zorgverzekering/energie/internet vergelijken, echte prijzen, jagers |
| Belofte | "Je krijgt waarschijnlijk € X per maand" | "Dit kost je normaal € Y; nu is het echt goedkoper (of niet)" |
| Eerlijkheid | Altijd met de gratis route (Mijn toeslagen), nooit DigiD of BSN | Totaalprijs incl. verzending, nep-korting ontmaskerd, partnerlinks gemarkeerd |

Beide kanten rekenen met dezelfde eerlijkheid: echte regels en echte prijzen, en we zeggen het als we iets nog niet zeker weten ("nieuw gevolgd: na een week zie je of dit een echte deal is").

## Hoe dat terugkomt op de site

- **Startpagina:** onder de snelcheck het blok *Meer overhouden van je maand* met de twee pijlers.
- **Na elke uitkomst:** *Meer overhouden van je maand*: geld erbij (je uitkomst), kosten omlaag (zorgverzekering) en slim kopen (Besparen, met de categorie die past: kinderen → speelgoed).
- **Zijbalk van de rekenhulpen:** *Ook: kosten omlaag*.
- **Besparen:** "Kosten omlaag, eerlijk berekend", met drie wegen (vaste lasten, slim kopen, laat zoeken) en een brug terug: "Eerst geld erbij" (snelcheck), bij speelgoed "kindgebonden budget".
- **Eén huisstijl:** Besparen gebruikt dezelfde kleuren, letters en kaarten als de rest; geen aparte donkere wereld.
- **Seizoen:** de seizoensbalk wijst steeds op het moment dat geld oplevert (overstappen, nieuwe bedragen, aangifte, 1 september).

## Samen regelen: B2C en B2B in één verhaal

*Vastgelegd op 31 december 2026, op vraag van de eigenaar: het deel voor hulpverleners moet centraler staan en logisch aansluiten.*

**Wat er niet klopte.** De site had twee werelden. Een bezoeker vulde de ToeslagenRadar in en kon zijn hulpverlener vragen om mee te kijken, maar die begon met een leeg formulier. Het CRM was alleen te vinden vanaf drie pagina's. Niets liet zien dat het om dezelfde persoon en dezelfde toeslagen gaat.

**Het idee.** Er is één dossier met twee kanten. Bezoeker en hulpverlener doorlopen dezelfde vier stappen, met dezelfde namen op elke pagina:

| Stap | De bezoeker | De hulpverlener |
|---|---|---|
| 1. Invullen | ToeslagenRadar | Vraagt het de cliënt, of vult het zelf in |
| 2. Controleren | Ziet zijn kansen en deelt zijn antwoorden | Opent de link: alles staat ingevuld in de controle |
| 3. Regelen | BriefBuddy legt een brief uit | BriefBuddy maakt bezwaar of een betalingsregeling |
| 4. Bijhouden | Mijn Buddy | Vier momenten per jaar, of het CRM voor een heel kantoor |

**Eén link verbindt ze.** De antwoorden staan in de link zelf, achter het #. Dat deel gaat nooit naar een server. De bezoeker leest eerst wat erin staat en verstuurt hem zelf. Naam, adres, BSN en alles over schulden of gezondheid gaan niet mee. Daardoor werkt dit zonder account en zonder verwerkersovereenkomst. In het CRM werkt dezelfde stap met een versleuteld formulier dat vanzelf in het dossier komt (`/invullen/`).

**Waarom dit ook commercieel helpt.** Elke bezoeker met een hulpverlener kan die hulpverlener binnenbrengen, met een echte cliënt die al klaarstaat. En elke hulpverlener brengt cliënten naar de Radar. Zo groeien beide kanten door elkaar, zonder ongevraagde mail. Of dat gebeurt, is nog niet gemeten; zie B101 in de [backlog](backlog.md).

**Regels voor wat er nog bij komt**
1. Een nieuwe functie hoort bij één van de vier stappen. Past hij nergens, dan komt hij er niet.
2. Dezelfde stap heet overal hetzelfde: Invullen, Controleren, Regelen, Bijhouden.
3. Hetzelfde voorbeeld met hetzelfde bedrag op de startpagina, `/samen-regelen/` en `/hulpverleners/` (`VOORBEELD` in `src/site/hulpverleners.js`).
4. Vooraan staat alleen wat nu echt werkt. Het CRM staat bij stap 4, met de demo als eerste stap.

## Wat we níet doen

- Geen producten die huishoudens met krappe beurs schaden: geen leningen, krediet, gokken, crypto of beleggen (ook niet via partnerlinks).
- Geen betaalde plaatsen in de volgorde van deals.
- Geen beloftes over bedragen die we niet kunnen waarmaken.

## Volgende stappen (uit deze visie)

1. Een persoonlijk **maandplaatje** waarin je toeslagen en vaste lasten samen ziet (zonder account, op je eigen apparaat).
2. Besparen breder maken met huishoudelijke basisbehoeften (school, baby, huishouden) zodra er bronnen voor zijn.
3. Energie- en internetvergelijkers als partner, zodat "kosten omlaag" ook buiten het overstapseizoen werkt.
