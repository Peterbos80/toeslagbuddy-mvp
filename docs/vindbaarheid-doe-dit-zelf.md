# Wat alleen jij kunt doen voor vindbaarheid

Alles hieronder is gratis en eenmalig. Samen ongeveer een kwartier voor stap 1 tot en met 3. Doe ze in deze volgorde.
Zet een sleutel nooit in de chat, in een mail of in de code: alleen in GitHub, op de plek die erbij staat.

## Stap 1. Zet “Enforce HTTPS” aan (1 minuut, P0) – ✅ gedaan op 27 december 2026

1. Open <https://github.com/Peterbos80/toeslagbuddy-mvp/settings/pages>.
2. Zet onder *Custom domain* een vinkje bij **Enforce HTTPS**.

**Waarom:** nu bestaat elke pagina twee keer, met http en met https. Google kan de score verdelen.
**Klaar als:** <http://www.toeslagbuddy.nl> vanzelf https wordt. De agent controleert het elke dag; in /beheer/ verdwijnt de melding.

## Stap 2. Koppel Bing (3 minuten, P0) – ✅ gedaan op 27 december 2026

1. Open <https://www.bing.com/webmasters/> en log in.
2. Klik rechtsboven op het **tandwiel**, dan op **API access** (API-toegang).
3. Ga akkoord met de voorwaarden, klik op **API Key** en dan **Generate API Key**. Kopieer de sleutel.
4. Open <https://github.com/Peterbos80/toeslagbuddy-mvp/settings/secrets/actions/new>.
5. *Name*: `BING_API_KEY`. *Secret*: plak de sleutel. Klik **Add secret**.

## Stap 3. Koppel Google Search Console (10 minuten, P0) – ✅ gedaan op 27 december 2026; Google verzamelt nu de eerste cijfers

**A. Maak een lezer in Google Cloud** (gratis; vul geen betaalgegevens in)

1. Open <https://console.cloud.google.com/projectcreate>. Naam: `ToeslagBuddy`. Klik **Maken**. Heb je al een project, dan mag je dat gebruiken.
2. Open <https://console.cloud.google.com/apis/library/searchconsole.googleapis.com> en klik **Inschakelen**.
3. Open <https://console.cloud.google.com/projectselector2/iam-admin/serviceaccounts>. Je ziet eerst een lijst met projecten: klik op **ToeslagBuddy**. Klik daarna bovenaan op **Serviceaccount maken**. Naam: `zoekcijfers`. Klik **Maken en doorgaan**, sla de rollen over en klik **Klaar**.
4. Klik op het nieuwe account, dan **Sleutels**, **Sleutel toevoegen**, **Nieuwe sleutel maken**, **JSON**, **Maken**. Er wordt een bestand gedownload.
5. Kopieer het e-mailadres van het serviceaccount (het eindigt op `iam.gserviceaccount.com`).

**B. Geef die lezer toegang**

6. Open <https://search.google.com/search-console/users> en kies toeslagbuddy.nl.
7. Klik **Gebruiker toevoegen**, plak het e-mailadres, kies **Volledig** en klik **Toevoegen**. Onze code vraagt alleen leesrecht.

   > Zegt Google “e-mailadres niet gevonden”? Dat is een bekende fout bij nieuwe serviceaccounts (sinds mei 2026). Dan bewijst het account zelf dat de site van jou is: zet de [Site Verification API](https://console.cloud.google.com/apis/library/siteverification.googleapis.com?project=toeslagbuddy) aan en vraag Claude om de code op de site te zetten (`vindbaar.verificatie.extra` in `site.config.js`). Zo is het op 27 december 2026 gedaan.

**C. Zet de sleutel in GitHub**

8. Open het gedownloade bestand met Kladblok, kopieer **alles**.
9. Open <https://github.com/Peterbos80/toeslagbuddy-mvp/settings/secrets/actions/new>. *Name*: `GSC_SERVICE_ACCOUNT`. *Secret*: plak alles. Klik **Add secret**.
10. Verwijder het bestand van je computer.

**Klaar als:** in /beheer/ bij *Groei* cijfers staan bij “Getoond in Google en Bing”. Dat duurt hoogstens een dag. Wil je het meteen zien: <https://github.com/Peterbos80/toeslagbuddy-mvp/actions/workflows/agents.yml>, **Run workflow**.

## Stap 4. Kijk één keer of de sitemap goed staat (1 minuut, P0)

Open <https://search.google.com/search-console/sitemaps>. Achter `sitemap.xml` hoort **Geslaagd** te staan. Zo niet: vul `sitemap.xml` in en klik **Indienen**. Daarna controleert de agent het zelf.

## Stap 5. Sociale kanalen (één keer instellen, daarna vanzelf)

- **Facebook** – ✅ aan sinds 27 december 2026, via IFTTT en zonder sleutel. Zet de actie één keer om naar *Create a link post*: zie [instagram.md](instagram.md).
- **Pinterest** (10 minuten): maak een gratis bedrijfsaccount op https://www.pinterest.com/business/create/, claim in de instellingen de website `www.toeslagbuddy.nl` en geef de code die je krijgt aan Claude (die code is openbaar, geen geheim). Zet daarna bij automatisch publiceren (*Auto-publish*) het adres `https://www.toeslagbuddy.nl/social/pinterest.xml`.
- **Instagram** (10 minuten): maak het account `toeslagbuddy`, kies *professioneel account* en dan *bedrijf*. De rest doet Claude daarna.

Wat het oplevert, staat vanaf half februari in `/beheer/`. Zie ook [integratie-audit-2027.md](integratie-audit-2027.md).

## Stap 6. Links van andere websites (P1, alleen als je wilt)

Dit helpt het meest voor je plek in Google, en juist dit mag niet automatisch. Bel of spreek één organisatie per week uit de lijst in [vindbaarheid-audit.md](vindbaarheid-audit.md#links-van-andere-websites). De tekst staat klaar in [outreach.md](outreach.md).

## Wat je niet hoeft te doen

- Google Analytics of Tag Manager: de eigen teller meet al wat nodig is, zonder cookies en zonder toestemmingsbalk.
- Een GoatCounter-token: zou alleen dubbel tellen.
- Betaalde advertenties, linkpakketten of SEO-abonnementen.
