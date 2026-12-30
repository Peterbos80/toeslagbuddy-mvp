# Pro: alle functies naast de markt

Stand 30 december 2026. De kolom “Markt” komt van de openbare pagina's van OnView, WARDN, Aigor, Fineaid en Fyrra (zie `docs/pro-concurrentieanalyse.md`).
“Ja” betekent: gebouwd en getest (`test/e2e/crm-dossier.e2e.js`, `crm.e2e.js`, `crm-kantoor.e2e.js`, `test/dossier.test.js`). Nog geen enkel kantoor heeft ermee gewerkt.

## Wat de markt heeft

| Functie | Markt | Wij | Waar |
|---|---|---|---|
| Dossier per cliënt, notities, taken, collega's | alle | ja | CRM |
| Zoeken, filteren, lijst inlezen uit Excel | meeste | ja | Cliënten |
| Budgetplan met signaal bij een tekort | alle | ja | Dossier, Geld |
| Schuldenoverzicht met status en aflossing | alle | ja | Dossier, Schulden |
| Termijnen van de rechtbank bewaken | WARDN, OnView | ja, met bron per termijn | Dossier, Termijnen |
| Standaardbrieven | alle | ja, vijf soorten | Dossier, Brieven |
| Inkomende post herkennen | Aigor, Fyrra (AI) | ja, met vaste regels op het apparaat | Dossier, Brieven |
| Rekening en verantwoording | alle | optelling uit bankbestanden tot de posten van het formulier | Dossier, Verantwoording |
| Boedelbeschrijving, plan van aanpak, machtiging | WARDN, OnView | concept om over te nemen | Dossier, Stukken |
| Inzage voor de cliënt | meeste, eigen inlog | overzicht in gewone taal om mee te geven | Dossier, Stukken |
| Inloggen in twee stappen, logboek | meeste | ja, en versleuteld op het apparaat zelf | Kantoor |
| Alles downloaden | wisselend | ja | Kantoor beheren |

## Waar behoefte aan is, maar wat we nergens vonden

| Behoefte | Bewijs | Wij |
|---|---|---|
| Toeslagen narekenen voor alle cliënten tegelijk | op geen van de gelezen pagina's genoemd | ja |
| Een toeslag die mist, meteen in het budget zien | zelfde | ja, Dossier, Geld |
| Regelingen van de gemeente per cliënt | gemeentelijke rekenhulpen doen één inwoner tegelijk | ja, uit de officiële verordeningen |
| Wie heeft vandaag aandacht nodig, over alle cliënten | “signalering” wordt genoemd, zonder uitleg | ja, Overzicht |
| Heb ik toestemming nodig voor deze uitgave? | aanbevelingen B.D1 tot en met B.D3 | ja, Dossier, Termijnen |
| Minder werk bij een overdracht | kantoren stoppen en dragen dossiers over | ja, Dossier, Stukken |

## Wat er niet in zit, en waarom

| Functie | Waarom niet |
|---|---|
| Betalingen doen en een bankkoppeling | kost geld en vraagt een contract met een bank of betaaldienst |
| Rechtstreeks indienen bij Mijn CBM | er is geen openbare koppeling |
| E-facturen verwerken, bellen vanuit het CRM | alleen via betaalde diensten |
| Bestanden bewaren | past niet in de gratis versleutelde opslag. Bijlagen staan daarom uit: anders raken ze kwijt |
| Eigen inlog voor de cliënt | vraagt een aparte beveiligde omgeving. Pas als kantoren erom vragen |

## Regels

- Bankbestanden en ontvangen brieven blijven op het apparaat. In het dossier komen alleen totalen per post.
- Een burgerservicenummer wordt nooit opgeslagen.
- Stukken zijn een concept. De gebruiker leest na en is verantwoordelijk.
- Verandert een termijn of grens van de rechtbank, pas dan `src/calc/dossier.js` aan. De test `test/dossier.test.js` controleert de uitkomsten.
