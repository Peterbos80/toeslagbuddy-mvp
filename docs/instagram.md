# Doorlopend posten op Instagram en Facebook (sinds 28 november 2026)

> **Stand 27 december 2026:** Facebook loopt automatisch via IFTTT en heeft **geen sleutel** nodig. Instagram is nog niet gekoppeld.

**Wat er vanzelf gebeurt (na de sleutels)**
- **Elke week 4 posts om 19:00:** maandag en zaterdag een rekenvoorbeeld van een persona, woensdag een feit of (om de week, in het seizoen) een seizoenspost, vrijdag een uitlegvideo als Reel.
- **De kalender stopt nooit:** hij loopt rond en past zich aan het seizoen aan (overstappen zorgverzekering, nieuwe bedragen in januari, aangifte in het voorjaar, 1 september).
- **Elke maandag schrijft een AI-agent** 1–2 nieuwe posts voor de week erna in `social/extra.json` (actueel, met bedragen uit de rekenmotor) en controleert ze met de tests. Die gaan voor op hun datum.
- **Bedragen** komen altijd uit de rekenmotor van de site; persona's staan als *fictief* gemarkeerd; nooit logo's of huisstijl van de overheid.

**Facebook loopt via een feed (sinds 27 december 2026).** Meta laat de eigen app pas openbaar gaan na een verificatie als bedrijf of persoon. Daarom zet `social/render.js` elke dag het bericht van die dag in `https://www.toeslagbuddy.nl/social/facebook.xml` (`social/feed.js`), en plaatst de gratis dienst IFTTT het op de pagina: *RSS Feed → New feed item* en dan *Facebook Pages → Upload a photo from URL*, met `EntryImageUrl` als foto en `EntryTitle` als tekst. Een bericht kost 60 van de 1.000 gratis punten per maand; daarom staan er hoogstens 16 per maand in de feed (de uitlegvideo om de week). Wordt de app later wel openbaar, zet dan de GitHub-variabele `FACEBOOK_DIRECT` op `ja` en schakel IFTTT uit, anders komt alles dubbel.

**Doorklikken naar de site (27 december 2026).** Een klik op een foto op Facebook opent alleen de foto. Daarom:
- Bovenaan elk bericht staat een link naar de pagina over dat onderwerp (`social/pagina-bij.js`), met https zodat hij aanklikbaar is, en vóór het punt waar Facebook de tekst inklapt.
- Beter nog is een linkbericht: dan is de hele kaart aanklikbaar. In IFTTT is dat de actie *Create a link post* met `Link URL` = `EntryUrl` en `Message` = `EntryTitle`. Het beeld komt dan van de pagina zelf (`og:image`). `EntryUrl` heeft `ref=facebook`, dus de teller ziet het bezoek ook als Facebook geen verwijzer meestuurt.
- Berichten in `social/extra.json` mogen zelf `pagina` en `knop` meegeven. Een extra bericht op een dag zonder vast bericht komt erbij.
- Let op bij het rekenen: zonder volgers komt er bijna niemand. Beoordeel Facebook pas als er volgers zijn, op bezoeken met bron `facebook`.

**Zo weten we dat een bericht echt is opgepikt.** Een item komt pas in de feed als zijn tijdstip voorbij is (05:00 UTC, vlak voor de dagelijkse publicatie); een datum in de toekomst komt nooit voor. Elk bericht heeft een vaste guid en een eigen adres, dus IFTTT plaatst het hoogstens één keer. Elke avond controleert `instagram.yml` zonder sleutel of elk bericht in de echte feed staat en of de foto binnen 8 seconden op te halen is; zo niet, dan wordt de run rood. Alleen met een werkende `FB_PAGE_TOKEN` vergelijkt hij ook met de pagina zelf. Komt er niets op de pagina terwijl de feed klopt: kijk op https://ifttt.com/activity. Dezelfde feed werkt ook in Make.com (gratis).

**Zonder sleutel (besluit van de eigenaar, 27 december 2026: niet steeds een nieuwe sleutel).** Vraag de eigenaar niet om `FB_PAGE_TOKEN` te vernieuwen. `instagram.yml` controleert elke avond of elk bericht in de echte feed staat en of de foto op te halen is, en wordt rood als dat niet zo is. Wat we zonder sleutel niet zien: of Facebook het bericht heeft geplaatst en hoeveel volgers er zijn. Dat staat in de app van IFTTT en op de pagina zelf.

**Alleen voor wie later toch rechtstreeks wil plaatsen (Instagram): een sleutel van Meta**
1. Maak een **Facebook-pagina** "ToeslagBuddy" (✅ 27 december 2026).
2. Meld je aan als ontwikkelaar op <https://developers.facebook.com/async/registration/>.
3. Maak een app op <https://developers.facebook.com/apps/creation/>. Kies het gebruik *Manage everything on your Page* en later ook *Manage messaging & content on Instagram*. Koppel geen zakelijke portfolio.
4. Maak in de Graph API Explorer (<https://developers.facebook.com/tools/explorer/>) een token met `pages_show_list`, `pages_read_engagement` en `pages_manage_posts` (voor Instagram later ook `instagram_basic` en `instagram_content_publish`).
5. Verleng het in de Access Token Debugger (*Extend Access Token*), zet het verlengde token terug in de Explorer en vraag `me/accounts` op. Het `access_token` bij de pagina verloopt niet.
6. Zet dat token in GitHub als secret **`FB_PAGE_TOKEN`**. De nummers van de pagina en van Instagram zoekt `social/meta.js` zelf op.
   - **Let op:** een token vers uit de Graph API Explorer verloopt al na één of twee uur (zo ging het op 27 december 2026 om 18:00 uur mis). Eerst verlengen: plak het in https://developers.facebook.com/tools/debug/accesstoken/ en klik onderaan op *Extend Access Token*. Plak het verlengde token in de Explorer, vraag `me/accounts` op en zet dat hele antwoord in GitHub: `social/meta.js` pakt er het token van de pagina uit. Dat verloopt volgens ervaringen van anderen niet, zolang je je wachtwoord niet wijzigt en beheerder blijft; controleer bij *Expires* of er *Never* staat.
   - Is het token verlopen, dan gaat alles gewoon door via IFTTT. Het dagverslag laat dan zien wat er is klaargezet en wat er hierna komt.
7. Zet de app op *Live / Published*. Zolang de app in ontwikkeling staat, ziet alleen de eigenaar de berichten. Vraagt Meta om een beoordeling (App Review), dan beslist de eigenaar.

Controleren zonder iets te plaatsen: workflow *Instagram- en Facebook-post van vandaag* → *controle*.

Tokens zijn geheim: **nooit** in de chat of in `site.config.js`, alleen als GitHub-secret. Ontbreekt een kanaal, dan slaat de workflow dat kanaal over; er gaat niets mis.

**Niet automatisch (bewust):** reageren op berichten, volgen, liken, DM's sturen of posten in groepen. Dat zien Instagram en Facebook als spam en kost je account.

---

# Instagram-aanpak ToeslagBuddy

## Hoe het werkt

1. **Persona's** (`social/personas.js`) beschrijven vijf doelgroepen: wie ze zijn, waar ze mee zitten, welke toon werkt en welke openingszinnen (hooks).
2. **De contentgenerator** (`social/content.js`) maakt uit die persona's carrousels met echte bedragen uit de rekenmotor. De cijfers op Instagram zijn dus altijd dezelfde als op de site.
3. **`social/render.js`** tekent alle slides als JPEG van 1080×1350 in `dist/social/`. Ze komen met de site mee online. Een overzicht van alle posts met teksten staat op `/social/` van je site; die pagina wordt niet door Google gevonden.
4. **`.github/workflows/instagram.yml`** plaatst elke dag rond 19:00 de post van die dag via de officiële Instagram Graph API.

Kalender: **3 posts per week**.

| Dag | Soort post |
|---|---|
| Maandag | Rekenvoorbeeld van een persona |
| Woensdag | Feit of tip |
| Zaterdag | Rekenvoorbeeld van een persona |

De eerste post staat op maandag 5 oktober 2026 en de kalender loopt 6 weken. Je past dit aan in `site.config.js` bij `instagram.startDatum` en `instagram.weken`.

## De 5 persona's

| Persona | Doelgroep | Belangrijkste invalshoek |
|---|---|---|
| **Sanne, 20** – student in een studio | 18–25 jaar, bijbaan | Zorgtoeslag bijna maximaal; studiefinanciering telt niet mee |
| **Ilse, 34** – alleenstaande moeder van 2 | Alleenstaande ouders, parttime | € 3.505 alleenstaande-ouderkop (2027); kinderalimentatie telt niet mee |
| **Mo & Lisa, 31** – tweeverdieners met opvang | Jonge gezinnen | "Wij verdienen te veel" klopt vaak niet; opvang tot 96% vergoed |
| **Henk, 71** – AOW'er in een huurwoning | Ouderen, én hun (klein)kinderen | "Check dit samen met je opa of oma" |
| **Dani, 27** – flexwerker, huurt samen | Flex/zzp, vrije-sectorhuur | Huur boven € 932 geeft sinds 2026 tóch recht; terugbetalen voorkomen |

## Waarom deze posts werken

Deze technieken werken en zijn eerlijk. Gebruik ze zoals hieronder beschreven.

| Techniek | In de praktijk |
|---|---|
| **Herkenning** | De eerste slide noemt de doelgroep bij naam ("Student?", "Alleenstaande ouder?"). Mensen stoppen met scrollen als ze zichzelf zien. |
| **Concreet bedrag** | "€ 454 per maand" werkt beter dan "je kunt misschien toeslag krijgen". Het bedrag klopt altijd, want het komt uit de rekenmotor. |
| **Geld laten liggen** (verliesaversie) | Mensen vinden het erger om geld mis te lopen dan om geld te winnen. Gebruik dit alleen als vraag ("Laat jij dit liggen?"), nooit als dreiging. |
| **Nieuwsgierigheid** | "Swipe voor het rekenvoorbeeld →" op slide 1, de uitkomst pas op slide 3 en 4. |
| **Doorsturen** | "Stuur dit naar je opa/oma". Delen via DM is een sterk signaal voor het algoritme. |
| **Opslaan** | Tips en checklists krijgen "📌 Bewaar deze post". Opgeslagen posts worden vaker getoond. |
| **Echte deadlines** | 1 januari (vermogen), 31 december (overstappen van zorgverzekering), 1 september (aanvragen met terugwerkende kracht). |
| **Lage drempel** | "Gratis, anoniem, zonder DigiD, in 2 minuten". Na de toeslagenaffaire is vertrouwen belangrijker dan wat ook. |

### Wat we bewust níet doen

Dit is ook zakelijk verstandig: de doelgroep is kwetsbaar en wantrouwig, en één nep-post kan het vertrouwen in het hele merk kosten.

- **Geen nep-accounts of nep-reviews.** Geen accounts die zich voordoen als echte mensen, geen nep-klantverhalen, geen gekochte volgers of likes. Dit is ook in strijd met de regels van Instagram en kan je account laten blokkeren.
- **Persona's zijn altijd herkenbaar fictief.** Op de slide staat altijd "Rekenvoorbeeld · fictief".
- **Geen bangmakerij** over terugvorderingen of de Belastingdienst. Geen nep-deadlines.
- **Partnerlinks herkenbaar maken** in posts: #ad of "partnerlink". Dat is wettelijk verplicht (Reclamecode Social Media).

## Eenmalig instellen (ongeveer 30 minuten)

1. **Instagram-account.** Maak een Instagram-account aan (bijvoorbeeld @toeslagbuddy) en zet het om naar een **zakelijk account**: Instellingen → Accounttype. Zet in je bio de link `https://www.toeslagbuddy.nl/instagram/`. Die pagina bestaat al en telt bezoekers via de UTM-tags in de links.
2. **Facebook-pagina.** Maak een Facebook-pagina "ToeslagBuddy" en koppel het Instagram-account eraan. Die koppeling heeft de API nodig.
3. **App bij Meta.** Ga naar [developers.facebook.com](https://developers.facebook.com), maak een app van het type "Zakelijk" en voeg het product **Instagram** (Instagram API met Facebook Login) toe.
4. **Toegangstoken.** Maak in Meta Business Suite onder Bedrijfsinstellingen → Systeemgebruikers een systeemgebruiker aan. Geef die toegang tot de pagina en het Instagram-account, en genereer een token met deze rechten:
   - `instagram_basic`
   - `instagram_content_publish`
   - `pages_show_list`
   - `pages_read_engagement`

   Een token van een systeemgebruiker verloopt niet.
5. **Instagram-ID opzoeken** met de Graph API Explorer: `GET /me/accounts?fields=instagram_business_account`.
6. **Secrets in GitHub.** Ga in je repo naar *Settings → Secrets and variables → Actions* en voeg toe:
   - `IG_USER_ID`
   - `IG_ACCESS_TOKEN`
7. **Account in de site.** Vul in `site.config.js` bij `instagram.account` je gebruikersnaam in. Er komt dan een Instagram-link in de footer van de site.
8. **Testen.** Ga naar *Actions → Instagram-post van vandaag → Run workflow* en vul een datum uit de kalender in.

Zonder `IG_USER_ID` en `IG_ACCESS_TOKEN` draait alles in proefmodus: er wordt niets geplaatst, je ziet alleen wat er geplaatst zou worden.

## Wat je zelf blijft doen (niet te automatiseren)

- **Reacties en DM's beantwoorden**, het liefst binnen een uur na het plaatsen. Dat is ook het moment waarop Instagram bepaalt of een post meer mensen bereikt. Vraag nooit om persoonsgegevens; verwijs naar de anonieme check.
- **Reels van 15–30 seconden**, 1 à 2 per week. Een eenvoudig format: gezicht of scherm-opname van de rekenhulp, met tekst uit de hook van een persona. De teksten uit `dist/social/kalender.json` kun je hergebruiken.
- **Stories** met een link naar de site, vooral van 12 november tot 31 december (overstappen van zorgverzekering) en in januari (nieuwe bedragen).
- **Samenwerken.** Stuur geldbesparende en mama-accounts een DM met de vraag of ze de check willen delen. Een eerlijke partnerschap levert meer op dan advertenties.

## Nieuwe content toevoegen

- **Nieuwe persona:** voeg een object toe aan `social/personas.js`.
- **Nieuw feit:** voeg een item toe aan `feiten()` in `social/content.js`.

Draai daarna `npm run social` en open `dist/social/index.html` om alles te controleren voordat je pusht.

## Reels en TikTok (video)

Bij elke publicatie maakt de site van elke carrousel automatisch een verticale video (1080×1920, 15 seconden, MP4). Die video's staan op `/social/` met een downloadknop.

- **Instagram Reels automatisch.** Zet in GitHub bij *Settings → Secrets and variables → Actions → Variables* de variabele `IG_FORMAT` op `reel`. Staat hij op `carrousel` (de standaard), dan worden carrousels geplaatst.
- **TikTok.** Via de officiële Content Posting API kan een nog niet goedgekeurde app de video alleen als **concept in je TikTok-inbox** zetten. Openbaar plaatsen vanuit de app kan pas na een controle (audit) door TikTok. Werkwijze:
  1. Maak op developers.tiktok.com een app aan en voeg het product *Content Posting API* toe (scope `video.upload`).
  2. Verifieer bij *URL properties* het domein `www.toeslagbuddy.nl`. TikTok haalt de video daar zelf op.
  3. Log eenmalig in met je TikTok-account om een refresh token te krijgen.
  4. Zet in GitHub de secrets `TIKTOK_CLIENT_KEY`, `TIKTOK_CLIENT_SECRET` en `TIKTOK_REFRESH_TOKEN`.
  5. Elke dag staat de video van die dag in je TikTok-inbox. Open de app, tik op de melding, plak de tekst en plaats. Dat kost ongeveer 1 minuut.
- **Zonder API.** Download de video en tekst op `toeslagbuddy.nl/social/` en upload ze met de hand. Dat werkt meteen.

## Toon: een duidelijk standpunt, zakelijk en niet polariserend

Op 27 december 2026 vroeg de eigenaar eerst om uitdagender berichten, en zag daarna de eerste teksten ("Den Haag weet dat het stuk is"): niet professioneel, en het mag niet polariseren. Dit is dus de grens. Elke week staat er één bericht met een standpunt tussen (`social/meningen.js`), met een foto en het label *Onze mening*. Dezelfde regels gelden voor `social/extra.json`.

- **Eén helder standpunt met een reden.** Wij vinden dat toeslagen eenvoudiger mogen, dat brieven leesbaar moeten zijn en dat niemand geld hoort te missen.
- **Geen schuldige en geen kampen.** Niet Den Haag, het kabinet, een partij, een politicus of ambtenaren aanwijzen. Geen groepen tegenover elkaar zetten. Geen spot, geen straattaal, geen boze of lachende gezichtjes.
- **Vraag naar ervaringen of ideeën,** niet naar voor of tegen.
- **Elk getal en elk citaat klopt letterlijk** en heeft een officiële bron in het bericht. Een schatting heet een schatting, een plan heet een plan.
- **Altijd iets om te doen** waar de lezer vandaag iets aan heeft. Geen angst of schaamte.
- Meten: vergelijk na acht weken bezoek vanuit Facebook op deze berichten met dat op rekenvoorbeelden. Werkt het niet, dan minder.
