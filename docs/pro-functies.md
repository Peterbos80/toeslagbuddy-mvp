# Pro: alle functies naast de markt

Stand 30 december 2026. In de kolom “Gezien bij” staan alleen pakketten waarvan we de functie op een openbare pagina lazen (OnView, WARDN, Aigor, Fineaid, Fyrra; zie `docs/pro-concurrentieanalyse.md`). Staat een naam er niet bij, dan weten we het niet: het pakket kan de functie wel hebben.
“Ja” betekent: gebouwd en getest (`test/e2e/crm-dossier.e2e.js`, `invullen.e2e.js`, `crm.e2e.js`, `crm-kantoor.e2e.js`, `test/dossier.test.js`). Nog geen enkel kantoor heeft ermee gewerkt.

## Wat de markt heeft

| Functie | Gezien bij | Wij | Waar |
|---|---|---|---|
| Dossier per cliënt met notities en acties | OnView | ja | CRM |
| Lijst inlezen, ook uit een ander pakket | niet gelezen | ja, met herkenning van kolommen | Cliënten |
| Budgetplan met signaal bij een tekort | OnView, WARDN, Aigor, Fineaid | ja | Dossier, Geld |
| Schuldenoverzicht met status en aflossing | OnView, WARDN, Fineaid | ja | Dossier, Schulden |
| Termijnen van de rechtbank bewaken | WARDN | ja, met bron per termijn, ook naar de eigen agenda | Dossier, Termijnen |
| Startplan bij een nieuw bewind | WARDN | ja | Dossier, Termijnen |
| Standaardbrieven | OnView | ja, vijf soorten | Dossier, Brieven |
| Inkomende post herkennen | Aigor, Fyrra (AI) | ja, foto of pdf, met vaste regels op het apparaat | Dossier, Brieven |
| Rekening en verantwoording | WARDN | optelling uit bankbestanden tot de posten van het formulier | Dossier, Verantwoording |
| Boedelbeschrijving, plan van aanpak, machtiging | WARDN | concept om over te nemen | Dossier, Stukken |
| Klachtenregister | WARDN | ja | Dossier, Klachten |
| Cliënt kijkt mee of levert gegevens aan | OnView, WARDN, Fineaid (portaal of app met inlog) | een link zonder inlog om vragen in te vullen, en een overzicht in gewone taal | Toeslagen en Stukken |
| Inloggen in twee stappen en een logboek | WARDN | ja, en versleuteld op het apparaat zelf | Kantoor |
| Eerdere dag terugzetten na een fout | niet gelezen | ja, 14 dagen, versleuteld. Geen kopie op een andere plek: het kantoor downloadt zelf | Kantoor beheren |
| Beloning innen | WARDN | nee, vraagt betaaldiensten | – |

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
| Betalingen doen en een rechtstreekse bankkoppeling | kost geld en vraagt een contract met een bank of betaaldienst |
| Rechtstreeks indienen bij Mijn CBM | er is geen openbare koppeling |
| E-facturen verwerken, bellen vanuit het CRM | alleen via betaalde diensten |
| Bestanden bewaren | past niet in de gratis versleutelde opslag. Bijlagen staan daarom uit: anders raken ze kwijt |
| Eigen inlog voor de cliënt | vraagt een aparte beveiligde omgeving. De cliënt vult nu in met een link die één keer werkt. Meer pas als kantoren erom vragen |

## Regels

- Hoe de koppelingen werken en waarom juist deze: `docs/koppelingen.md`.
- Bankbestanden en ontvangen brieven blijven op het apparaat. In het dossier komen alleen totalen per post.
- Een burgerservicenummer wordt nooit opgeslagen.
- Stukken zijn een concept. De gebruiker leest na en is verantwoordelijk.
- Verandert een termijn of grens van de rechtbank, pas dan `src/calc/dossier.js` aan. De test `test/dossier.test.js` controleert de uitkomsten.
