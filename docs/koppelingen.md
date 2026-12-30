# Koppelingen: minder overtypen voor een kantoor

Stand 30 december 2026. Vraag van de eigenaar: welke koppelingen verbeteren de propositie met de helft? Dit is de keuze, het ontwerp en de meting.

## Doel en eerlijke stand

Doel: **minstens de helft minder handelingen** om een nieuwe cliënt goed in het CRM te krijgen. Een handeling is een veld invullen of een knop gebruiken.
Dit is een eigen telling in de demo. Het is geen tijdmeting en geen ervaring van een kantoor. Die komt pas als het eerste kantoor meedoet. Op de site noemen we daarom geen percentage.

| Werk voor één nieuwe cliënt | Eerst | Nu | Hoe |
|---|---|---|---|
| Nummer, voornaam, achternaam, gemeente, e-mail, telefoon, begindatum | 7 velden | 3 klikken voor de hele lijst | lijst uit een ander pakket |
| Vragen voor de toeslagen | 14 velden, na een gesprek | 3 klikken: link maken, versturen, overnemen | cliënt vult zelf in |
| Eén brief van een schuldeiser | 4 velden bij schulden, 2 bij taken | 4: bestand kiezen, bij schulden, toevoegen, bij taken | foto of pdf |
| Termijnen in de agenda (5 bij de start) | 5 afspraken van 2 velden (titel en datum) | 1 klik | agendabestand |
| **Samen** | **37** | **11** | 70% minder, dus boven het doel van de helft |

## De keuze

| Koppeling | Waarde voor het kantoor | Kosten | Besluit |
|---|---|---|---|
| Cliënt vult zelf in via een link | hoog: de meeste velden, en de cliënt weet het antwoord | geen | gebouwd |
| Foto of pdf van een brief | hoog: komt elke week terug | geen | gebouwd |
| Bankbestanden (CAMT.053, MT940, CSV) | hoog: elk jaar per cliënt | geen | gebouwd |
| Lijst uit een ander pakket | hoog bij de start: de drempel om te beginnen | geen | gebouwd |
| Agenda en mailprogramma | middel | geen | gebouwd |
| Regels van gemeenten (CVDR) | middel | geen | bestond al |
| Rechtstreekse bankkoppeling (PSD2) | hoog | contract en maandbedrag | niet: kost geld en vraagt een KvK-nummer |
| Mijn CBM | hoog | – | niet: er is geen openbare koppeling |
| API van een ander pakket | middel | overleg met de maker | niet: de API die we lazen, laat geen verkeer van andere websites toe. Een export werkt altijd |
| Online betalen (iDEAL) | nodig voor omzet | contract, KvK | wacht op de eigenaar |

## Technisch ontwerp

**Uitgangspunt.** De server ziet nooit leesbare gegevens van een cliënt. Dat gold al voor het CRM en geldt ook voor elke koppeling.

### Cliënt vult zelf in (`/invullen/`)

1. Het CRM maakt per vraag een nieuw sleutelpaar (ECDH P-256) en een code. De geheime helft komt in het dossier, dat zelf versleuteld is. De server krijgt een nummer en de afdruk van de code.
2. De link is `/invullen/#nummer.code.openbare-sleutel`. Alles na `#` blijft in de browser en komt niet in serverlogboeken.
3. De pagina vraagt de naam van het kantoor aan de server. Die naam komt dus niet uit de link: een vervalste link kan geen andere naam tonen.
4. De browser van de cliënt maakt een eigen eenmalig sleutelpaar, leidt een AES-256-GCM-sleutel af (HKDF-SHA-256) en verstuurt alleen onleesbare tekst. Het nummer van de link hoort bij de versleuteling: antwoorden verwisselen kan niet.
5. Het CRM haalt de antwoorden op, opent ze met de geheime helft en toont wat er verandert. Pas na “Neem over” staat het in het dossier en is het van de server gewist.

Grenzen: één keer invullen, 14 dagen geldig, 30 dagen bewaard als niemand het overneemt, 1000 open links per kantoor. Een BSN in de opmerking wordt geweigerd.
Bestanden: `src/calc/invullen.js`, `public/js/invullen-app.js`, `src/site/invullen.js`, `crm/laag/verzoek.ts`, `crm/laag/Verzoek.tsx`, `supabase/migrations/20270108_crm_formulieren.sql`.
Wat dit niet oplost: wie de link onderschept vóór de cliënt hem gebruikt, kan zelf iets invullen. Het kantoor ziet daarom altijd eerst wat er verandert.

### Foto of pdf

`public/js/brief-foto.js` leest beide, voor BriefBuddy en voor het CRM. Een gewone pdf bevat tekst (Pdf.js). Een scan of foto gaat door de fotolezer (Tesseract). Alles draait op het apparaat en komt van onze eigen site. Onder een zekerheid van 60 nemen we niets over.

### Lijst uit een ander pakket

`src/calc/kolommen.js` zoekt de rij met kolomnamen en raadt per kolom wat het is. De gebruiker kan elke keuze aanpassen. BSN en rekeningnummer kunnen niet worden gekozen. Van een geboortedatum bewaren we de leeftijd, van een postcode de gemeente. Bestaat een cliënt al, dan vullen we aan en wissen we niets.

### Agenda en mail

Een agendabestand (.ics) met vaste nummers per termijn: opnieuw inlezen werkt afspraken bij. In de titel staat het dossiernummer en geen naam. Een brief opent in het eigen mailprogramma; is hij te lang voor een maillink, dan staat hij klaar om te plakken.

## Wanneer herzien

Na het eerste kantoor dat een maand meedoet: klopt de telling, en welke koppeling wordt gebruikt? Wordt een koppeling door drie kantoren niet gebruikt, dan halen we hem uit het zicht.
