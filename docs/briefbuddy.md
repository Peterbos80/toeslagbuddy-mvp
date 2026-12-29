# BriefBuddy: van brief naar antwoord

Onderzoek, vergelijking en volgorde van verbeteren: [briefbuddy-plan.md](briefbuddy-plan.md).

## Onderzoek: hoe het was (24 december 2026)

| Wat | Hoe het was |
|---|---|
| Namen | zes door elkaar: BriefBuddy, brievenmaker, Brief maken, Bezwaarbrief maken, Brief uitleggen, Brief van Toeslagen |
| Links | 26 pagina's noemden een brief, 4 noemden BriefBuddy, 7 hadden geen enkele link |
| Uitleggen | brieven van 13 afzenders |
| Antwoord maken | alleen voor Dienst Toeslagen, en een losse brief voor het warmtebedrijf |
| Overnemen | kenmerk en bedrag moest je opnieuw typen |
| AI-model | geen; je eigen verhaal kwam letterlijk in de brief |

## Hoe het nu is

Eén naam en één route: **1 Begrijp je brief → 2 Maak je antwoord → 3 Verstuur op tijd.**
De drie stappen staan op elke BriefBuddy-pagina. Het invulscherm staat voorop: op `/brief-uitleggen/` en
`/brief-maken/` komen de stappen en de foto er direct onder (`<!--na-hulp-->`).

| Onderdeel | Waar |
|---|---|
| Begrijpen, 14 afzenders | `/brief-uitleggen/`, `src/calc/brieflezer.js`. Volgorde op het scherm: foto of tekst, dan de uitleg met datum, dan pas ‘Wat wil je nu doen?’ |
| Twijfel eerlijk zeggen | `twijfels()` in `src/calc/brieflezer.js`: geen brief, Engels, reclame, mogelijk nep, twee briefdatums, meer uiterste datums (dan telt de vroegste). De zinnen staan in `public/js/brief-uitleggen.js` |
| Beginnen vanuit je situatie, 5 keuzes (na de uitleg, of zonder brief onder het formulier) | `DOELEN` en `stapVoor` in `src/calc/briefbuddy.js`; een aanmaning telt niet als begin van de 6 weken |
| Foto van een brief lezen | `public/js/brief-foto.js` met Tesseract van onze eigen site (`dist/lezer/`, uit `node_modules`). Zekerheid onder 60: niets overnemen |
| Geen code van een advertentiebedrijf waar een brief staat | `zonderAdvertenties` in `src/site/layout.js` |
| Antwoord maken, 16 ontvangers | `/brief-maken/`, `src/calc/briefbuddy.js` (Dienst Toeslagen: `src/calc/brieven.js`) |
| Dezelfde BriefBuddy op een andere pagina | `<section data-brief-maken data-van="warmte" data-wat="betalen">` |
| Verwijzing op andere pagina's | `briefBuddyBlok()` in `src/site/briefbuddy-blok.js` |
| Overnemen van datum, kenmerk en bedrag | `sessionStorage` `tb-brief`; nooit in het webadres |
| Bewaking van naam en links | `test/briefbuddy-site.test.js` (blokkeert publiceren) |

## Het AI-model

Het model doet één ding: iemands eigen verhaal omzetten in een nette alinea. Termijnen,
adressen, rechten en vaste zinnen komen uit onze gecontroleerde teksten.

1. **Afschermen** op het apparaat (`schermAf`): naam, adres, postcode, telefoon, mail, IBAN, BSN en kenmerken worden codes.
2. **Laten zien** wat er weggaat. Pas na "Ja, verstuur" gaat het één keer naar de server.
3. **Server** (`supabase/functions/brief-ai`): weigert persoonsgegevens, telt per uur, bewaart en logt geen tekst.
4. **Model**: Gemma 4 26B, met Mistral Small als reserve, bij Cloudflare Workers AI.
5. **Controleren** (`keur`), op de server én in de browser: een bedrag, datum, naam of juridische term die niet in het verhaal staat = afgekeurd. Dan blijft de eigen tekst staan.
6. **Nalezen**: de tekst is aan te passen en met één tik terug te draaien.

**Kosten: € 0.** Het gratis pakket geeft 10.000 neurons per dag; een brief kost er ongeveer 22 (dus zo'n 450 per dag).
Is dat op, dan weigert Cloudflare. Er komt geen rekening, want er staat geen betaalmethode in het account.

### Aanzetten (eenmalig, ongeveer 5 minuten) – ✅ gedaan op 27 december 2026

Proef op die dag met twaalf verzonnen verhalen: Gemma 12 van 12 goed (eerder die dag 11), Mistral als reserve 9 van 12.
Bij de drie andere liet Mistral een feit weg; er werd niets verzonnen. De bezoeker leest de tekst altijd zelf na.

1. Maak een gratis account op https://dash.cloudflare.com/sign-up. Kies het gratis pakket en vul geen betaalgegevens in.
2. Open **Workers AI** en kies **Use REST API**. Klik op **Create a Workers AI API Token** en maak hem aan. Kopieer het token en de **Account ID**.
3. Zet ze op https://github.com/Peterbos80/toeslagbuddy-mvp/settings/secrets/actions als `CLOUDFLARE_AI_TOKEN` en `CLOUDFLARE_ACCOUNT_ID`.
4. Start de workflow **Supabase installeren (één klik)**.

De rest gaat vanzelf: de sleutel gaat naar de server, een rooktest schrijft één verzonnen verhaal op, en de site
wordt opnieuw gepubliceerd met de knop, de uitleg en de privacytekst (`briefAi` in `site.config.js`).
Zonder sleutel werkt BriefBuddy volledig, maar dan zonder AI-knop.

### Proef

`.github/workflows/briefbuddy-proef.yml` laat het model twaalf verzonnen verhalen opschrijven en telt hoeveel
er door de controle komen. Zonder sleutel draait de workflow zelf een kleinere versie van hetzelfde open model.
