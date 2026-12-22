# Alles activeren voor € 0: stap voor stap, in logische volgorde

*Bijgewerkt op 29 november 2026. Uitgangspunten: geen KvK (particulier initiatief), geen vaste kosten. De domeinnaam bij TransIP betaal je al; verder kost niets hier geld. De techniek is klaar: jij maakt alleen accounts aan en vult codes in.*

## Drie soorten gegevens: waar laat je ze?

| Soort | Voorbeelden | Waar |
|---|---|---|
| **Niet geheim** | verificatiecodes, GoatCounter-code, partnerlinks, je naam, Instagram-naam | Stuur ze naar Claude in een sessie. Claude zet ze in `site.config.js` en controleert de site. |
| **Geheim** | wachtwoorden, API-sleutels, tokens | **Alleen** als GitHub-secret: https://github.com/Peterbos80/toeslagbuddy-mvp/settings/secrets/actions → *New repository secret* → naam en waarde precies zoals hieronder. **Nooit in de chat.** |
| **Schakelaar** | `DEALS_JAGER` = `aan` | GitHub-variabele: https://github.com/Peterbos80/toeslagbuddy-mvp/settings/variables/actions → *New repository variable*. |

Je privé-adres en je huisadres komen nergens: niet op de site, niet in de chat, niet in GitHub.

---

## Deel A. Basis (dag 1, ongeveer 1 uur)

### Stap 1. E-mailadres info@toeslagbuddy.nl (20 min)

Dit adres gebruik je voor alle accounts hieronder.

1. Ga naar **zoho.com/mail** → *Pricing* → *Forever Free* → *Sign up*. Kies het **EU-datacentrum** (zoho.eu) als dat gevraagd wordt.
2. Kies *Sign up with a domain I already own* → vul `toeslagbuddy.nl` in.
3. Maak de gebruiker **info** aan (dus info@toeslagbuddy.nl) met een sterk wachtwoord. Zet het wachtwoord in een wachtwoordkluis.
4. Zoho toont een **TXT-record** om het domein te bevestigen. Open in een tweede tabblad **TransIP → Domeinen → toeslagbuddy.nl → DNS** → *Record toevoegen*: naam `@`, type `TXT`, waarde = de code van Zoho. Opslaan. Klik in Zoho op *Verify* (soms 5–30 minuten wachten).
5. Zoho toont daarna **MX-records** (meestal `mx.zoho.eu` prioriteit 10, `mx2.zoho.eu` 20, `mx3.zoho.eu` 50), een **SPF-record** en een **DKIM-record**. Zet ze allemaal bij TransIP onder DNS, precies zoals Zoho ze toont. Laat de records van de website (A en CNAME) staan.
6. Maak in Zoho onder *Settings → Mail Accounts → Email Address* de aliassen **privacy@** en **security@** aan.
7. Installeer de **Zoho Mail-app** op je telefoon en log in. Stuur vanaf een ander adres een testmail naar info@ en antwoord erop.

**Klaar als:** je mail ontvangt en verstuurt als info@toeslagbuddy.nl.

### Stap 2. Google Search Console (10 min)

1. Ga naar **search.google.com/search-console** en log in met een Google-account (maak er eventueel een met info@).
2. Kies *Property toevoegen* → **URL-voorvoegsel** → `https://www.toeslagbuddy.nl` → *Doorgaan*.
3. Kies bij de methoden **HTML-tag**. Kopieer alleen de code tussen de aanhalingstekens bij `content="…"`.
4. **Stuur die code naar Claude** (niet geheim). Klik nog niet op Verifiëren.
5. Na het bericht van Claude dat het live staat: klik op **Verifiëren**.
6. Ga links naar **Sitemaps** → vul `sitemap.xml` in → *Indienen*.

### Stap 3. Bing Webmaster Tools (5 min)

1. Ga naar **bing.com/webmasters** → log in.
2. Kies **Importeren uit Google Search Console** en volg de stappen (kan pas na stap 2).
3. Klaar. Bing levert ook de resultaten voor ChatGPT-zoeken, Copilot en DuckDuckGo.

### Stap 4. GoatCounter: bezoekers tellen zonder cookies (5 min)

1. Ga naar **goatcounter.com** → *Sign up*.
2. Code: **toeslagbuddy** (bezet? dan bijv. `toeslagbuddynl`). E-mail: info@toeslagbuddy.nl.
3. Lees de voorwaarden over commercieel gebruik (de site krijgt partnerlinks).
4. **Stuur de gekozen code naar Claude.**

### Stap 5. Je naam als beheerder (1 min)

**Stuur je naam naar Claude** (voor- en achternaam, of voorletter en achternaam). Alleen je naam, nooit je adres. De privacyverklaring moet zeggen wie verantwoordelijk is (AVG).

> **Na stap 2, 4 en 5:** stuur de drie gegevens in één bericht. Claude zet ze erin, controleert de site en publiceert. Daarna doe je stap 2.5 en 2.6.

---

## Deel B. Geld verdienen (dag 2, ongeveer 30 min)

### Stap 6. Partnerlinks via Daisycon (of TradeTracker)

1. Ga naar **daisycon.com** → *Aanmelden als publisher*. E-mail: info@toeslagbuddy.nl.
2. Kies dat je **particulier** bent als dat gevraagd wordt (Daisycon en TradeTracker nemen volgens hun eigen informatie particulieren aan; vraag hoe het met btw gaat).
3. Media toevoegen: `https://www.toeslagbuddy.nl`, omschrijving "Onafhankelijke rekenhulp voor toeslagen met uitleg in gewone taal". Wacht op goedkeuring (meestal 1–3 werkdagen).
4. Zoek campagnes en vraag deelname aan, in deze volgorde:
   1. **zorgverzekering vergelijken** (nu het belangrijkst, tot 31 december);
   2. **energie vergelijken**;
   3. **internet vergelijken**;
   4. **kinderopvang**, **boekhoudprogramma**, **hulp bij aangifte** (als die er zijn).
5. Kopieer per goedgekeurde campagne de **tracking-link** (deeplink naar de vergelijkingspagina).
6. **Stuur de links naar Claude**, met erbij voor welk onderwerp ze zijn.

---

### Stap 6b. TradeTracker automatisch laten werken (5 min, na goedkeuring van je site)

Vanaf dan kiest de **partneragent** elke ochtend zelf passende campagnes (zorgverzekering, energie, internet, kinderopvang, boekhouden, aangifte), meldt de site aan en zet de links van goedgekeurde campagnes in de site. Nooit campagnes over leningen, gokken, crypto of beleggen. Productfeeds van goedgekeurde winkels gaan automatisch naar Besparen.

1. Log in op **https://affiliate.tradetracker.com** → menu **Account** (of **Tools**) → **Web Services** (in het Engels: *Web Services*).
2. Daar staat je **Customer ID** (een getal) → GitHub-secret **`TRADETRACKER_CUSTOMER_ID`**.
3. Klik op *Creëer sleutel / Create passphrase* en kopieer de **passphrase** → GitHub-secret **`TRADETRACKER_PASSPHRASE`**. Deze is geheim.
4. Optioneel: het **ID van je site** (Account → Mijn sites) → GitHub-secret **`TRADETRACKER_SITE_ID`**. Zonder neemt de agent de eerste goedgekeurde site.
5. GitHub → Actions → **TradeTracker koppelen (test en eerste ronde)** → *Run workflow* (https://github.com/Peterbos80/toeslagbuddy-mvp/actions/workflows/tradetracker-koppelen.yml). De samenvatting van de run laat zien of de koppeling werkt. Daarna draait de partneragent elke ochtend vanzelf.

Adverteerders beoordelen elke aanmelding zelf; dat duurt een paar dagen. Pas na goedkeuring verschijnt de link op de site. Een link die je zelf in `site.config.js` zet, gaat altijd voor.

### Stap 6c. Daisycon automatisch laten werken (10 min, eenmalig koppelen)

Dezelfde partneragent werkt ook met Daisycon: passende programma's kiezen, aanmelden, links in de site, productfeeds naar Besparen.

1. **OAuth-app aanmaken** bij Daisycon (uitleg: https://www.daisycon.com/en/developers/api/authentication/create-app/). Redirect-URI: `https://login.daisycon.com/oauth/cli`. Noteer de **client-id** (en de client secret als je die krijgt).
2. GitHub → Settings → Secrets and variables → Actions → tab **Variables** → **`DAISYCON_CLIENT_ID`** = de client-id (een variabele, géén secret).
3. Tab **Secrets**: **`DAISYCON_SLEUTEL`** = een zelfgekozen lang wachtwoord (minimaal 16 tekens; bewaar het in je wachtwoordkluis). Eventueel **`DAISYCON_CLIENT_SECRET`**.
4. GitHub → Actions → **Daisycon koppelen (eenmalig)** → *Run workflow* met het veld **code leeg**. Open de run en tik op de inloglink in de samenvatting (op de telefoon zo nodig de desktopweergave van GitHub gebruiken).
5. Log in bij Daisycon, geef toestemming en kopieer de **code** die Daisycon toont.
6. Binnen een paar minuten: opnieuw *Run workflow*, nu met die code in het veld. Klaar: daarna loopt alles elke ochtend vanzelf.

Opnieuw koppelen (stap 4–6) is alleen nodig als de dagelijkse run langer dan 30 dagen niet gelukt is, of als je `DAISYCON_SLEUTEL` verandert. De koppeling staat alleen versleuteld in de repo.

### Stap 6d. bol.com partnerprogramma (15 min, voor Besparen)

1. Meld je aan als particulier op **https://partner.bol.com** (het partnerprogramma, níet "verkopen bij bol"). Site: `https://www.toeslagbuddy.nl`. Vraagt bol toch om een KvK-nummer: stop en laat het Claude weten.
2. Je **site-ID** (getal bij Account) → GitHub-**variabele** **`BOL_SITE_ID`** (niet geheim).
3. Maak in het partnerdashboard onder *API / Open API* sleutels aan → **secret** **`BOL_CLIENT_ID`** en **secret** **`BOL_CLIENT_SECRET`**.
4. Draai daarna *Supabase installeren* nog één keer (dan krijgt live zoeken de sleutels ook). DealBuddy haalt elk uur zelf bol-prijzen op.
5. Controle: open één partnerlink uit je bol-dashboard en vergelijk die met een link op /deals/. Wijkt het formaat af, laat het Claude weten.

### Stap 6e. Awin (20 min, borg van ongeveer € 1–5 die je terugkrijgt; o.a. Coolblue)

1. Aanmelden als particulier: **https://ui.awin.com/publisher-signup/nl/awin/step1**. Zelfde site en omschrijving als bij Daisycon.
2. Na goedkeuring: vraag deelname aan bij Coolblue en vergelijkers voor zorg, energie en internet (*Advertisers → Join*). Via de API kan aanmelden niet; de partneragent noemt elke ochtend nieuwe kandidaten in de log.
3. Token maken op **https://ui.awin.com/awin-api** → **secret** **`AWIN_API_TOKEN`**.
4. Optioneel: publisher-ID (getal in de url van ui.awin.com) → **variabele** **`AWIN_PUBLISHER_ID`**; feed-sleutel (*Toolbox → Create-a-Feed*) → **secret** **`AWIN_FEED_SLEUTEL`**.

---

## Deel C. Mail en accounts op de site (dag 3, ongeveer 45 min)

### Stap 7. Brevo: mail versturen vanaf de site (20 min)

1. Ga naar **brevo.com** → *Sign up free* met info@toeslagbuddy.nl. Zet daarna MFA aan (*Settings → Security*).
2. *Senders, Domains & Dedicated IPs* → **Domains** → *Add a domain* → `toeslagbuddy.nl`.
3. Brevo toont DNS-records. Zet ze bij **TransIP → DNS**:
   - de **brevo-code** (TXT op `@`);
   - de **DKIM**-records (zoals Brevo ze toont);
   - **SPF:** er mag maar één SPF-record zijn. Pas het bestaande SPF-record van Zoho aan, zodat Brevo erbij staat, bijvoorbeeld `v=spf1 include:zoho.eu include:spf.brevo.com ~all` (neem de exacte waarden van Zoho en Brevo over);
   - **DMARC:** naam `_dmarc`, type TXT, waarde `v=DMARC1; p=none; rua=mailto:info@toeslagbuddy.nl`.
4. Klik op *Authenticate*. Voeg onder **Senders** het adres info@toeslagbuddy.nl toe en bevestig het.
5. *SMTP & API*:
   - tab **API Keys** → *Generate a new API key* → zet hem als GitHub-secret **`BREVO_API_KEY`**;
   - tab **SMTP** → noteer de *Login* → GitHub-secret **`BREVO_SMTP_USER`**; *Generate a new SMTP key* → GitHub-secret **`BREVO_SMTP_KEY`**.
6. GitHub-secret **`DOORSTUUR_EMAIL`** = `info@toeslagbuddy.nl` (formulierberichten komen in je Zoho-mailbox).
7. GitHub-secret **`DEALS_EMAIL`** = `info@toeslagbuddy.nl` (bewijsmails van de deal-jager).

### Stap 8. Supabase: formulieren, inloggen, beheer en delen (20 min, één klik)

1. Ga naar **supabase.com** → *Start your project* → registreer met info@toeslagbuddy.nl. Zet MFA aan (*Account → Security*).
2. *New project*: naam `toeslagbuddy`, regio **Frankfurt (eu-central-1)**, plan **Free**. Bewaar het databasewachtwoord in je kluis.
3. Kopieer de **projectcode**: de letters in de projecturl `https://<projectcode>.supabase.co` (ook te zien bij *Project Settings → General → Reference ID*) → GitHub-secret **`SUPABASE_PROJECT_REF`**.
4. *Account → Access Tokens* (supabase.com/dashboard/account/tokens) → *Generate new token*, naam "GitHub installatie" → GitHub-secret **`SUPABASE_ACCESS_TOKEN`**.
5. Ga naar **GitHub → Actions → "Supabase installeren (één klik)" → Run workflow**: https://github.com/Peterbos80/toeslagbuddy-mvp/actions/workflows/supabase-installeren.yml
   - Dit zet de database klaar, stelt inloggen met een code per mail in (via Brevo), zet de geheimen, zet de functies live en zet de openbare sleutels in de site.
   - Duurt ongeveer 3 minuten. Groen vinkje = klaar. Rood kruis: stuur Claude de naam van de stap die rood is.
6. Voor de prijsalarmen met account (stap 11): Supabase → *Project Settings → API Keys* → kopieer de **service_role** key → GitHub-secret **`SUPABASE_SERVICE_ROLE_KEY`**, en GitHub-secret **`SUPABASE_URL`** = `https://<projectcode>.supabase.co`. Deze sleutel is zeer geheim: alleen hier, nergens anders.
7. Laat Claude daarna je beheerdersaccount met MFA instellen (zie [pro-accounts.md](pro-accounts.md), stap 7).

Het gratis plan pauzeert na 7 dagen zonder activiteit; de workflow *Supabase wakker houden* voorkomt dat elke nacht. Het gratis plan maakt geen downloadbare back-ups: Pro bewaart geen cliëntgegevens en Familie bewaart standaard alles op het apparaat van de gebruiker.

### Stap 9. Nieuwsbrief (5 min)

1. Brevo → *Contacts* → *Lists* → maak de lijst "Nieuwsbrief".
2. Brevo → *Contacts* → *Forms* → *Create a subscription form* → koppel de lijst, zet *double opt-in* aan.
3. Kies *Share* → *HTML* en kopieer de url achter `action="…"`. **Stuur die naar Claude.**

---

## Deel D. Social media (dag 4, ongeveer 30 min)

### Stap 10. Instagram en Facebook automatisch

1. **Facebook-pagina:** facebook.com → *Pagina's* → *Nieuwe pagina maken* → naam "ToeslagBuddy", categorie "Website" of "Financiële dienst". Profielfoto: het logo (vraag Claude om een bestand).
2. **Instagram zakelijk:** maak (of gebruik) een Instagram-account "toeslagbuddy" → *Instellingen → Accounttype en tools → Overstappen naar professioneel account → Zakelijk*. Koppel het aan de Facebook-pagina (*Accountcentrum* of in de pagina-instellingen *Gekoppelde accounts*).
3. **Meta-app:** developers.facebook.com → *My Apps → Create App* → type *Business* (of *Other → Business*). Voeg de producten *Instagram* (Graph API) en *Facebook Login for Business* toe. Keuring is niet nodig: jij bent beheerder en post alleen op je eigen pagina.
4. **Token:** open de *Graph API Explorer* → kies je app → *Add permissions*: `pages_show_list`, `pages_read_engagement`, `pages_manage_posts`, `instagram_basic`, `instagram_content_publish` → *Generate Access Token* → inloggen en toestaan.
5. **Langlevend maken:** *Access Token Debugger* (developers.facebook.com/tools/debug/accesstoken) → plak het token → *Extend Access Token* → kopieer het nieuwe token. Zet het terug in de Explorer en vraag `me/accounts` op.
6. In het antwoord staat je pagina met een `id` en een `access_token` (dat paginatoken verloopt niet):
   - GitHub-secret **`FB_PAGE_ID`** = het `id`;
   - GitHub-secret **`FB_PAGE_TOKEN`** = het `access_token` van de pagina.
7. Vraag in de Explorer `<FB_PAGE_ID>?fields=instagram_business_account` op:
   - GitHub-secret **`IG_USER_ID`** = het `id` daarin;
   - GitHub-secret **`IG_ACCESS_TOKEN`** = hetzelfde paginatoken als bij FB_PAGE_TOKEN.
8. **Stuur je Instagram-naam naar Claude** (zonder @) voor de link in de footer.

Vanaf dan: elke week 4 posts om 19:00, en elke maandag schrijft een AI-agent nieuwe posts voor de week erna. Testen kan direct: GitHub → Actions → *Instagram- en Facebook-post van vandaag* → *Run workflow*.

---

## Deel E. Besparen: echte deals en deal-jagers (dag 5, ongeveer 30 min)

### Stap 11. Echte prijzen, jagers en alarmen

1. **Vluchten:** registreer gratis bij **travelpayouts.com** → *Profile → API token* → GitHub-secret **`TRAVELPAYOUTS_TOKEN`**. Je partner-ID (*marker*) → GitHub-variabele **`TRAVELPAYOUTS_MARKER`**. Draai daarna stap 8.5 nog één keer (dan krijgt ook live zoeken de sleutel).
2. **Productfeeds:** vraag in Daisycon/TradeTracker bij winkels in parfum, elektronica en huishouden de **productfeed** aan. Kopieer de feed-url's (één per regel):
   - Daisycon → GitHub-secret **`DAISYCON_FEED_URLS`**;
   - TradeTracker → GitHub-secret **`TRADETRACKER_FEED_URLS`**.
3. **Deal-jager:** staat sinds 22 december standaard aan. Hij bezoekt elk uur de winkels uit `data/deals/winkels.json` en houdt zich altijd aan hun robots.txt. Uitzetten kan met GitHub-variabele **`DEALS_JAGER`** = `uit`.
4. **Demo:** gaat vanzelf uit zodra de jager of een feed echte prijzen levert.
5. **Prijsalarmen met account** werken vanzelf zodra stap 8 (incl. 8.6) klaar is.

Eerlijk: een echte deal heeft minstens 30 dagen prijsgeschiedenis nodig. De eerste maand verzamelt de jager vooral; daarna verschijnen de echte deals op de site.

---

## Deel F. Familie en Pro (niets te doen)

Na stap 8 werken vanzelf:
- **Familie:** samen in één regelkamer werken, gratis (betalen staat uit).
- **Pro:** kantoren kunnen een gratis proefaccount maken. Gebruik dat om interesse te verzamelen.

Betaalde abonnementen, en Familie-partners voor uitvaartondernemers, kunnen pas met een KvK-inschrijving.

---

## Deel G. Optioneel

### Stap 12. Google AdSense (alleen als je het wilt)

Levert weinig op (ongeveer € 3–10 per 1.000 bezoekers) en maakt de site drukker. Familie en Pro tonen nooit advertenties.
1. adsense.google.com → aanmelden als **Individueel** met info@ → site `toeslagbuddy.nl` toevoegen.
2. Zet onder *Privacy en berichten* de **Europese toestemmingsmelding** aan (verplicht in de EU).
3. Na goedkeuring: **stuur Claude je `ca-pub-…`-code** en twee advertentieblok-codes (*Advertenties → Per advertentieblok*).

---

## Na afloop: wat vanzelf doorloopt

| Wanneer | Wat |
|---|---|
| Elke ochtend | Nieuws, site bouwen, alle tests, publiceren, zoekmachines seinen; seizoensbalk en kalender wisselen mee |
| Elke nacht | Supabase wakker houden |
| Elk uur | Prijzen verzamelen, deal-jager, alarmen, bewijsmail |
| 4× per week, 19:00 | Post op Instagram en Facebook |
| Elke maandag | AI-agent schrijft nieuwe social-posts (pushmelding) |
| Elke dinsdag | AI-agent controleert de bedragen voor het nieuwe jaar (pushmelding) |
| 29 december | Nieuwe verdienschatting met echte cijfers |

**Jouw vaste uur per week:** de mail van info@ lezen, de pushmeldingen van de AI-agents bekijken, en eens per maand Search Console, GoatCounter en de partnercijfers openen.

## Checklist

- [ ] 1. info@toeslagbuddy.nl (Zoho)
- [ ] 2. Google Search Console (code naar Claude, daarna verifiëren en sitemap)
- [ ] 3. Bing (importeren uit Google)
- [ ] 4. GoatCounter (code naar Claude)
- [ ] 5. Je naam (naar Claude)
- [ ] 6. Daisycon/TradeTracker, partnerlinks (naar Claude)
- [ ] 7. Brevo + 5 secrets
- [ ] 8. Supabase + 2 secrets + *Run workflow* (+ 2 secrets voor alarmen)
- [ ] 9. Nieuwsbrief-url (naar Claude)
- [ ] 10. Facebook + Instagram + 4 secrets + Instagram-naam (naar Claude)
- [ ] 11. Travelpayouts, feeds, `DEALS_JAGER`, `DEALS_DEMO`
- [ ] 12. Optioneel: AdSense
