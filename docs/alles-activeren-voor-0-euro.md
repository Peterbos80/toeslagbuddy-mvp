# Alles activeren voor € 0: het volledige implementatieplan

*Geschreven op 29 november 2026, voor de eigenaar. Uitgangspunten: geen KvK (particulier initiatief), geen vaste kosten, maximaal 1 uur per week na de opstart. De domeinnaam bij TransIP betaal je al; verder kost niets in dit plan geld.*

**De techniek is klaar.** Elke functie hieronder is gebouwd en getest. Wat ontbreekt zijn accounts op jouw naam: alleen jij kunt ze aanmaken. Per stap staat precies wat je invult en waar.

**Twee soorten instellingen:**
- **Niet geheim** (codes, links, je Instagram-naam): in `site.config.js`, of stuur ze naar Claude in een sessie.
- **Geheim** (wachtwoorden, API-sleutels, tokens): alleen als GitHub-secret (Settings → Secrets and variables → Actions → *Secrets*) of als Supabase-secret. **Nooit in de chat, nooit in de repo.**
- **GitHub-variabelen** (aan/uit-schakelaars): Settings → Secrets and variables → Actions → *Variables*.

---

## Overzicht

| Fase | Wat | Tijd | Kosten | Levert op |
|---|---|---|---|---|
| 1 | E-mailadres info@toeslagbuddy.nl | 20 min | € 0 | Bereikbaar, nodig voor alle accounts hieronder |
| 2 | Gevonden worden: Search Console, Bing, statistieken, je naam | 25 min | € 0 | Bezoekers en cijfers |
| 3 | Geld: partnerlinks (zorgverzekering, energie) | 30 min | € 0 | De eerste inkomsten |
| 4 | Instagram en Facebook automatisch | 30 min | € 0 | Bezoekers via social media |
| 5 | Supabase + Brevo: formulieren, accounts, beheer | 60 min | € 0 | Contactformulier, nieuwsbrief, inloggen |
| 6 | Besparen: echte deals, deal-jagers en prijsalarmen | 45 min | € 0 | Productlinks, terugkerende bezoekers |
| 7 | Familie en Pro als gratis bèta | 10 min | € 0 | Gebruikers en feedback (geen betalingen) |
| 8 | Optioneel: AdSense, gratis AI-video's | 30 min | € 0 | Kleine extra's |

Doe ze in deze volgorde: elke fase heeft het e-mailadres uit fase 1 nodig.

---

## Fase 1. E-mailadres info@toeslagbuddy.nl (20 minuten)

Je hebt één adres nodig waarmee je je overal aanmeldt (Google, Meta, Daisycon, Supabase, Brevo). Gebruik daarvoor **nooit** je privé-adres: dat mag nergens op de site komen.

**Aanbevolen: Zoho Mail, gratis plan (een echte mailbox op je eigen domein, met app voor je telefoon).**
1. Ga naar zoho.com/mail → *Forever Free* plan. Kies het **EU-datacentrum** (zoho.eu) als je dat gevraagd wordt.
2. Voeg het domein `toeslagbuddy.nl` toe en maak de mailbox **info@toeslagbuddy.nl**.
3. Zoho laat zien welke DNS-records je moet toevoegen (een TXT-record om je domein te bevestigen, daarna MX-, SPF- en DKIM-records). Zet ze bij **TransIP → Domeinen → toeslagbuddy.nl → DNS**. Laat de records van de website (A en CNAME) staan.
4. Maak **privacy@** en **security@** aan als alias (of doorsturing) van info@. Die adressen staan op de site.
5. Installeer de Zoho Mail-app op je telefoon. Stuur een testmail naar info@ en antwoord erop.

**Alternatief:** alleen doorsturen naar je privé-adres met ImprovMX (gratis). Dat staat in [email.md](email.md). Nadeel: antwoorden vanaf info@ vraagt dan een extra koppeling via Brevo.

Let op: er mag maar **één SPF-record** zijn. Gebruik je later ook Brevo (fase 5), dan voeg je Brevo toe aan hetzelfde SPF-record: `v=spf1 include:zoho.eu include:spf.brevo.com ~all` (gebruik de exacte waarden die Zoho en Brevo tonen).

---

## Fase 2. Gevonden worden (25 minuten)

| Stap | Waar | Wat invullen |
|---|---|---|
| 2a. Google Search Console | search.google.com/search-console → *URL-prefix* `https://www.toeslagbuddy.nl` → methode *HTML-tag* | De code achter `content="…"` in `vindbaar.google`. Na publicatie op *Verifiëren* klikken en de sitemap `https://www.toeslagbuddy.nl/sitemap.xml` indienen. |
| 2b. Bing Webmaster Tools | bing.com/webmasters → *Importeren uit Google Search Console* | Niets: importeren is genoeg. Anders de code in `vindbaar.bing`. Bing voedt ook ChatGPT-zoeken, Copilot en DuckDuckGo. |
| 2c. Statistieken zonder cookies | goatcounter.com (gratis voor kleine sites; lees hun voorwaarden voor commercieel gebruik) | De code (het deel vóór `.goatcounter.com`) in `analytics.goatcounterCode`. |
| 2d. Je naam als beheerder | — | Je naam in `bedrijf.naam`. Alleen je naam: nooit je adres. Nodig voor de privacyverklaring (AVG). |

Wat al automatisch gebeurt: na elke publicatie meldt de site gewijzigde pagina's bij Bing en Yandex (IndexNow), en alle pagina's hebben gestructureerde gegevens en video-gegevens.

---

## Fase 3. Geld: partnerlinks (30 minuten, nu het belangrijkst)

Volgens hun eigen informatie nemen deze netwerken ook particulieren aan. Controleer dat bij het aanmelden, en vraag hoe het met btw gaat bij een particulier.

1. Meld je aan bij **Daisycon** (daisycon.com → *Publisher*) of **TradeTracker** (tradetracker.com → *Affiliate*). Geef `https://www.toeslagbuddy.nl` op als site; beschrijf hem als "onafhankelijke toeslagen-rekenhulp met uitleg".
2. Vraag deelname aan bij campagnes die passen. Elk partnerblok verschijnt pas als de link is ingevuld:

| Campagne (soort) | Instelling in `site.config.js` | Waar het blok staat |
|---|---|---|
| Zorgverzekering vergelijken | `partners.zorgverzekering.url` | /zorgverzekering-overstappen/, AOW, toeslagen 2027, na een zorgtoeslag-berekening |
| Energie vergelijken | `partners.energie.url` | Regelingen bij een laag inkomen, na huurtoeslag |
| Internet vergelijken | `partners.internet.url` | Toeslagen voor studenten |
| Hulp bij aangifte | `partners.belastinghulp.url` | Terugbetalen, toetsingsinkomen |
| Boekhoudprogramma | `partners.boekhouden.url` | Zzp |
| Kinderopvang vergelijken | `partners.kinderopvang.url` | Alleenstaande ouders, kinderopvangtoeslag |

3. Stuur de links naar Claude, of zet ze zelf in `site.config.js`. Partnerlinks zijn altijd gemarkeerd als *Partnerlink* en hebben `rel="sponsored"`: dat is eerlijk voor bezoekers en wat Google vraagt.

**Inkomsten opgeven:** als particulier bij je aangifte inkomstenbelasting, als *resultaat uit overige werkzaamheden*.

---

## Fase 4. Instagram en Facebook automatisch (30 minuten)

Alles staat klaar: 4 posts per week om 19:00, een doorlopende kalender die het seizoen volgt, de uitlegvideo's als Reels, en elke maandag een AI-agent die nieuwe posts voor de week erna schrijft.

De stappen (Facebook-pagina, Instagram zakelijk, Meta-app, paginatoken, vier GitHub-secrets) staan bovenaan [instagram.md](instagram.md). Daarna nog `instagram.account` in `site.config.js` invullen.

**Nooit automatisch** (dat zien Meta en anderen als spam): reageren, volgen, liken, DM's sturen of in groepen posten.

---

## Fase 5. Supabase + Brevo: formulieren, inloggen en beheer (60 minuten)

Hiermee gaan aan: het contactformulier, de wachtlijsten, inloggen met een code per mail, `/beheer/`, de jachten met een account (fase 6) en het delen van een Familie-regelkamer (fase 7).

1. **Brevo** (brevo.com, EU, gratis 300 mails per dag): account aanmaken met info@, domein `toeslagbuddy.nl` toevoegen, de DKIM- en DMARC-records bij TransIP zetten en Brevo aan het SPF-record toevoegen (zie fase 1). Maak een API-sleutel.
2. **Supabase** (supabase.com, gratis plan): volg [pro-accounts.md](pro-accounts.md) stap 1 tot en met 7, met deze twee verschillen:
   - Kies het **gratis plan** in plaats van Pro. Het gratis plan pauzeert na 7 dagen zonder activiteit; daarom draait elke nacht de workflow *Supabase wakker houden*. Die gebruikt alleen de openbare sleutel en doet niets zolang Supabase niet is ingesteld.
   - Het gratis plan maakt geen downloadbare back-ups. Bewaar daarom geen gegevens die je niet kwijt mag raken. Pro bewaart sowieso geen cliëntgegevens (alleen tellingen), en Familie bewaart standaard alles op het apparaat van de gebruiker.
3. Zet `pro.supabaseUrl` en `pro.supabaseAnonKey` in `site.config.js` (die zijn openbaar). Zet de **service_role key nooit in de site, de repo of de chat**: alleen als GitHub-secret `SUPABASE_SERVICE_ROLE_KEY` en Supabase-secret.
4. **Nieuwsbrief:** maak in Brevo een aanmeldformulier (*Contacts → Forms*), kopieer de form-action-url naar `nieuwsbrief.formAction`. Gratis tot 300 mails per dag.

---

## Fase 6. Besparen: echte deals, deal-jagers en prijsalarmen (45 minuten)

Nu draait Besparen op **demo-gegevens** (verzonnen winkels, overal het label *demo*). Zo zet je het echt aan. De repository is openbaar, dus de GitHub Actions-minuten zijn onbeperkt en gratis.

| Stap | Wat | Instelling |
|---|---|---|
| 6a. Productfeeds | Vraag in Daisycon/TradeTracker productfeeds aan van winkels die passen (parfum, elektronica, huishouden). Kopieer de feed-url's. | GitHub-secrets `DAISYCON_FEED_URLS` en/of `TRADETRACKER_FEED_URLS` (meerdere url's op aparte regels). |
| 6b. Vluchten | Gratis account bij **Travelpayouts**, API-token kopiëren. | Secret `TRAVELPAYOUTS_TOKEN`, variabele `TRAVELPAYOUTS_MARKER` (je partner-ID). |
| 6c. De deal-jager | De jager bezoekt de winkels uit `data/deals/winkels.json` en houdt zich altijd aan hun robots.txt. | Variabele `DEALS_JAGER` = `aan`. |
| 6d. Echte gegevens tonen | Pas als er feeds of de jager draaien. | Variabele `DEALS_DEMO` = `uit`. |
| 6e. Bewijsmail aan jou | Je krijgt een mail als een deal echt goed is (minstens 30 dagen prijsgeschiedenis, 2 winkels). | Secrets `BREVO_API_KEY` en `DEALS_EMAIL` (= info@toeslagbuddy.nl). |
| 6f. Persoonlijke jagers voor bezoekers | Bezoekers maken een prijsalarm met een account (/deals/jagers/). | Fase 5 klaar, plus secrets `SUPABASE_URL` en `SUPABASE_SERVICE_ROLE_KEY`. |
| 6g. Live zoeken | Edge Function `deals-zoek` in Supabase deployen (zie [deals-techniek.md](deals-techniek.md)). | Valt binnen het gratis plan. |

**Eerlijk:** een echte deal heeft minstens 30 dagen prijsgeschiedenis nodig. De eerste maand verzamelt de jager vooral; daarna verschijnen de echte deals. Productfeeds via een netwerk zijn de nette route (afgesproken met de winkel); de jager is een aanvulling en slaat winkels over die bots weigeren.

---

## Fase 7. Familie en Pro als gratis bèta (10 minuten)

Zonder KvK kun je geen abonnementen laten betalen: een betaaldienst als Mollie vraagt een KvK-nummer. Wat wel kan:

- **Familie:** werkt nu al gratis op het apparaat van de gebruiker. Na fase 5 kunnen families ook samen in één regelkamer werken. Laat de betaalknoppen uit (zo staan ze nu: `betalenActief` is uit) en noem het "gratis bèta".
- **Pro (bewindvoerders):** de demo werkt. Na fase 5 kunnen kantoren een gratis proefaccount maken. Gebruik dat om feedback en interesse te verzamelen; betaald wordt het pas met een KvK-inschrijving.
- **Familie-partners (uitvaartondernemers, € 99 per maand):** kan niet zonder KvK (je factureert aan bedrijven). Blijft uit.

---

## Fase 8. Optioneel

- **Google AdSense:** kan als particulier (account type *Individueel*), gratis. Levert weinig op (ongeveer € 3–10 per 1.000 bezoekers) en maakt de site drukker. Verplicht in de EU: zet in AdSense onder *Privacy en berichten* de Europese toestemmingsmelding aan. Code in `adsense.client` en de twee blokken in `adsense.slotInhoud` / `adsense.slotOnder`. Familie en Pro tonen nooit advertenties.
- **AI-video's met echte mensen, gratis:** via Kaggle (Wan 2.1), zie [ai-video-gratis.md](ai-video-gratis.md). Secrets `KAGGLE_USERNAME` en `KAGGLE_KEY`. Nu draaien de video's op gratis stockbeelden (Pixabay); dat blijft werken.

---

## Wat bewust uit blijft (kost geld of vraagt een KvK)

| Wat | Waarom |
|---|---|
| Betaalde abonnementen (Pro, Familie, Familie-partners) | Betaaldienst vraagt een KvK-nummer |
| Supabase Pro (back-ups, nooit pauzeren) | Ongeveer $ 25 per maand |
| Veo-video's (Google) | Betaald per video |
| HeyGen-presentatoren | Betaald |
| Google Ads | Een klik kost vaak meer dan een overstap oplevert |

---

## Wat automatisch doorloopt zodra alles aan staat

| Wanneer | Wat | Door |
|---|---|---|
| Elke ochtend | Nieuws ophalen, site bouwen, alle tests, publiceren, zoekmachines seinen | GitHub Actions |
| Elke ochtend | Seizoensbalk en kalender wisselen vanzelf met de datum | Site |
| Elke nacht | Supabase wakker houden | GitHub Actions |
| Elk uur | Prijzen verzamelen, deal-jager, alarmen, bewijsmail | GitHub Actions |
| 4× per week, 19:00 | Post op Instagram en Facebook | GitHub Actions |
| Elke maandag | Nieuwe social-posts voor volgende week | AI-agent (Claude) |
| Elke dinsdag | Bedragen voor het nieuwe jaar controleren en bijwerken | AI-agent (Claude) |
| Elke week | Jaarcheck en bronnencontrole (issue bij wijzigingen) | GitHub Actions |
| 29 december | Nieuwe verdienschatting met echte cijfers | Claude |

**Jouw vaste uur per week:** de mail van info@ lezen, de pushmeldingen van de AI-agents bekijken, en eens per maand Search Console en de partnercijfers openen.

---

## Checklist

- [ ] Fase 1: info@toeslagbuddy.nl werkt (testmail heen en terug)
- [ ] Fase 2: Search Console, Bing, GoatCounter, je naam
- [ ] Fase 3: zorgverzekering-partnerlink (en de andere)
- [ ] Fase 4: Facebook-pagina, Instagram zakelijk, vier secrets
- [ ] Fase 5: Brevo, Supabase gratis, sleutels, nieuwsbrief
- [ ] Fase 6: feeds, Travelpayouts, `DEALS_JAGER`, `DEALS_DEMO`, bewijsmail
- [ ] Fase 7: Familie en Pro als gratis bèta
- [ ] Fase 8: optioneel AdSense en Kaggle
